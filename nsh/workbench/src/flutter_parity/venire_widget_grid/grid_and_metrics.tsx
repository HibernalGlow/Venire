/**
 * 1:1 Flutter -> NSH parity implementation for `venire_widget_grid` layout & geometry.
 * Sources: `card_layout_scope.dart`, `grid.dart`, `motion_grid.dart`,
 * `workspace_card_metrics.dart`, `venire_widget_board.dart` (`VenireAsyncSlotPacker`).
 */
import { cleanup, context, effect, signal, View, type Accessor, type JSX } from "nsh";

const clampNumber = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);
const PRECISION_ERROR_TOLERANCE = 1e-10;

export type Axis = "horizontal" | "vertical";
export type AxisDirection = "up" | "right" | "down" | "left";
export type TextDirection = "ltr" | "rtl";
export const Axis = { horizontal: "horizontal" as Axis, vertical: "vertical" as Axis } as const;
export const AxisDirection = { up: "up" as AxisDirection, right: "right" as AxisDirection, down: "down" as AxisDirection, left: "left" as AxisDirection } as const;
export const TextDirection = { ltr: "ltr" as TextDirection, rtl: "rtl" as TextDirection } as const;

export function axisDirectionToAxis(direction: AxisDirection): Axis {
  return direction === "left" || direction === "right" ? "horizontal" : "vertical";
}
export function axisDirectionIsReversed(direction: AxisDirection): boolean {
  return direction === "up" || direction === "left";
}

export interface Offset { readonly dx: number; readonly dy: number; }
export const OffsetZero: Offset = { dx: 0, dy: 0 };
export interface Size { readonly width: number; readonly height: number; }
export const SizeZero: Size = { width: 0, height: 0 };
export interface BoxConstraints { readonly minWidth?: number; readonly maxWidth: number; readonly minHeight?: number; readonly maxHeight: number; }

function constrainSize(c: BoxConstraints, s: Size): Size {
  const minW = c.minWidth ?? 0;
  const minH = c.minHeight ?? 0;
  const maxW = Number.isFinite(c.maxWidth) ? Math.max(minW, c.maxWidth) : s.width;
  const maxH = Number.isFinite(c.maxHeight) ? Math.max(minH, c.maxHeight) : s.height;
  return { width: clampNumber(s.width, minW, maxW), height: clampNumber(s.height, minH, maxH) };
}

export type WidgetSurfaceStyle = "card" | "tinted" | "borderless" | "transparent" | "expressiveShape";
export type WidgetChromeMode = "ambient" | "minimal" | "header";
export type WidgetPresentation = "widget" | "native";

export class WidgetSpan {
  readonly cols: number;
  readonly rows: number;
  constructor(params: { readonly cols: number; readonly rows: number }) {
    this.cols = params.cols;
    this.rows = params.rows;
  }
  static readonly compact1x1 = new WidgetSpan({ cols: 1, rows: 1 });
  static readonly wide2x1 = new WidgetSpan({ cols: 2, rows: 1 });
  static readonly medium2x2 = new WidgetSpan({ cols: 2, rows: 2 });
  static readonly full4x1 = new WidgetSpan({ cols: 4, rows: 1 });
  static readonly expanded4x2 = new WidgetSpan({ cols: 4, rows: 2 });
  equals(other: unknown): boolean { return other instanceof WidgetSpan && other.cols === this.cols && other.rows === this.rows; }
  toString(): string { return `${this.cols}x${this.rows}`; }
}

export interface WidgetSlotRect { readonly id: string; readonly index: number; readonly col: number; readonly row: number; readonly colSpan: number; readonly rowSpan: number; }
export interface WidgetPackResult { readonly rects: readonly WidgetSlotRect[]; readonly totalRows: number; readonly columns: number; }
export interface VenireWidgetPlacement {
  readonly id: string; readonly span: WidgetSpan; readonly visible?: boolean;
  readonly surfaceStyle?: WidgetSurfaceStyle; readonly chromeMode?: WidgetChromeMode; readonly presentation?: WidgetPresentation;
  readonly shapeToken?: string | null; readonly groupId?: string | null; readonly customHeightDp?: number | null;
  readonly extra?: Readonly<Record<string, unknown>>;
}

export type VenireAsyncSlotPacker = (visiblePlacements: readonly VenireWidgetPlacement[], columns: number) => Promise<WidgetPackResult | null>;
export interface ResponsiveWidgetBoardMetrics { readonly columns: number; readonly cellHeight: number; readonly spacing: number; readonly cellWidth: number; }

export function resolveResponsiveBoardMetrics(params: {
  readonly availableWidth: number; readonly preferredColumns?: number | null; readonly maxColumns?: number | null; readonly baseCellHeight?: number | null;
  readonly spacing?: number | null; readonly minCellHeight?: number; readonly maxCellHeight?: number; readonly targetAspectRatio?: number;
}): ResponsiveWidgetBoardMetrics {
  const { availableWidth, preferredColumns, maxColumns, baseCellHeight, spacing, minCellHeight = 128.0, maxCellHeight = 224.0, targetAspectRatio = 1.48 } = params;
  const safeWidth = Number.isFinite(availableWidth) && availableWidth > 0 ? availableWidth : 360.0;
  const resolvedSpacing = spacing ?? (safeWidth < 560 ? 10.0 : 12.0);
  const maxReasonableCols = maxColumns != null && maxColumns > 0 ? maxColumns : (safeWidth < 680 ? 2 : 4);
  const cols = preferredColumns != null ? clampNumber(preferredColumns, 1, maxReasonableCols) : maxReasonableCols;
  const cellW = clampNumber((safeWidth - resolvedSpacing * (cols - 1)) / cols, 112.0, 480.0);
  const effMaxH = baseCellHeight != null && baseCellHeight > maxCellHeight ? baseCellHeight : maxCellHeight;
  const effMinH = baseCellHeight != null && baseCellHeight < minCellHeight ? baseCellHeight : minCellHeight;
  const aspectDerived = cellW / targetAspectRatio;
  const cellHeight = baseCellHeight != null
    ? clampNumber(baseCellHeight * 0.62 + aspectDerived * 0.38, effMinH, effMaxH)
    : clampNumber(aspectDerived, effMinH, effMaxH);
  return { columns: cols, cellHeight, spacing: resolvedSpacing, cellWidth: cellW };
}

export interface GridSlot { readonly crossAxisIndex: number; readonly mainAxisOffset: number; }
export interface GridGeometry { readonly stride: number; readonly slots: readonly GridSlot[]; readonly mainAxisExtent: number; }

export function gridStride(params: { readonly crossAxisExtent: number; readonly crossAxisCount: number; readonly crossAxisSpacing: number }): number {
  return (params.crossAxisExtent + params.crossAxisSpacing) / Math.max(1, params.crossAxisCount);
}

export function packGridSlots(params: {
  readonly crossAxisCellCounts: readonly number[]; readonly mainAxisExtents: readonly number[];
  readonly crossAxisCount: number; readonly crossAxisExtent: number; readonly crossAxisSpacing: number; readonly mainAxisSpacing: number;
}): GridGeometry {
  const { crossAxisCellCounts, mainAxisExtents, crossAxisCount, crossAxisExtent, crossAxisSpacing, mainAxisSpacing } = params;
  const safeCount = Math.max(1, crossAxisCount);
  const stride = gridStride({ crossAxisExtent, crossAxisCount: safeCount, crossAxisSpacing });
  const frontiers = new Array<number>(safeCount).fill(0.0);
  const slots: GridSlot[] = [];
  for (let i = 0; i < crossAxisCellCounts.length; i++) {
    const cellCount = clampNumber(crossAxisCellCounts[i], 1, safeCount);
    let bestCol = 0;
    let minOffset = Infinity;
    for (let col = 0; col <= safeCount - cellCount; col++) {
      let currentOffset = 0.0;
      for (let k = 0; k < cellCount; k++) if (frontiers[col + k] > currentOffset) currentOffset = frontiers[col + k];
      if (currentOffset < minOffset - 0.001) { minOffset = currentOffset; bestCol = col; }
    }
    const slot: GridSlot = { crossAxisIndex: bestCol, mainAxisOffset: Number.isFinite(minOffset) ? minOffset : 0.0 };
    slots.push(slot);
    const nextOffset = slot.mainAxisOffset + (mainAxisExtents[i] ?? 0) + mainAxisSpacing;
    for (let j = 0; j < cellCount; j++) frontiers[slot.crossAxisIndex + j] = nextOffset;
  }
  const maxOffset = slots.length === 0 ? 0.0 : Math.max(...frontiers);
  return { stride, slots, mainAxisExtent: slots.length === 0 ? 0.0 : Math.max(0.0, maxOffset - mainAxisSpacing) };
}

export function packWidgetSlots(params: {
  readonly items: readonly { readonly id: string; readonly span: WidgetSpan }[];
  readonly columns: number; readonly maxRows?: number;
}): WidgetPackResult {
  const safeCols = Math.max(1, params.columns);
  const safeMaxRows = Math.max(1, params.maxRows ?? 4);
  if (params.items.length === 0) return { rects: [], totalRows: 0, columns: safeCols };
  const occupied: boolean[][] = [];
  const ensureRows = (n: number): void => { while (occupied.length < n) occupied.push(new Array<boolean>(safeCols).fill(false)); };
  const canPlace = (row: number, col: number, colSpan: number, rowSpan: number): boolean => {
    if (col + colSpan > safeCols) return false;
    ensureRows(row + rowSpan);
    for (let r = row; r < row + rowSpan; r++) for (let c = col; c < col + colSpan; c++) if (occupied[r][c]) return false;
    return true;
  };
  const rects: WidgetSlotRect[] = [];
  let cursorRow = 0; let cursorCol = 0; let maxRowUsed = 0;
  for (let i = 0; i < params.items.length; i++) {
    const item = params.items[i];
    const colSpan = clampNumber(item.span.cols, 1, safeCols);
    const rowSpan = clampNumber(item.span.rows, 1, safeMaxRows);
    let r = cursorRow; let c = cursorCol;
    while (!canPlace(r, c, colSpan, rowSpan)) { c++; if (c + colSpan > safeCols) { r++; c = 0; } }
    ensureRows(r + rowSpan);
    for (let rr = r; rr < r + rowSpan; rr++) for (let cc = c; cc < c + colSpan; cc++) occupied[rr][cc] = true;
    rects.push({ id: item.id, index: i, col: c, row: r, colSpan, rowSpan });
    maxRowUsed = Math.max(maxRowUsed, r + rowSpan);
    cursorRow = r; cursorCol = c + colSpan;
    if (cursorCol >= safeCols) { cursorRow++; cursorCol = 0; }
  }
  return { rects, totalRows: maxRowUsed, columns: safeCols };
}

export type WorkspaceGridBand = "compact" | "medium" | "expanded";
export const WorkspaceGridBand = {
  compact: "compact" as WorkspaceGridBand,
  medium: "medium" as WorkspaceGridBand,
  expanded: "expanded" as WorkspaceGridBand,
  columnsOf: (band: WorkspaceGridBand): number => (band === "compact" ? 4 : band === "medium" ? 8 : 12),
  of: (width: number): WorkspaceGridBand => (width < 480 ? "compact" : width <= 840 ? "medium" : "expanded"),
} as const;

export const workspaceDefaultUnitHeight = 96.0;
export const workspaceCollapsedHeight = 44.0;
export interface WorkspaceCardMetricsSnapshot { readonly unitHeight: number; readonly collapsedHeight: number; readonly crossAxisCount: number; readonly band: WorkspaceGridBand; }
export interface WorkspaceCardMetricsProps {
  readonly unitHeight?: number; readonly collapsedHeight?: number; readonly crossAxisCount?: number;
  readonly band?: WorkspaceGridBand; readonly child?: JSX.Element; readonly children?: JSX.Element;
}

const WorkspaceCardMetricsContext = context<Accessor<WorkspaceCardMetricsSnapshot | null>>(() => null);
function WorkspaceCardMetricsBase(props: WorkspaceCardMetricsProps): JSX.Element {
  const snapshot = (): WorkspaceCardMetricsSnapshot => ({
    unitHeight: props.unitHeight ?? workspaceDefaultUnitHeight,
    collapsedHeight: props.collapsedHeight ?? workspaceCollapsedHeight,
    crossAxisCount: props.crossAxisCount ?? 4,
    band: props.band ?? WorkspaceGridBand.compact,
  });
  return <WorkspaceCardMetricsContext.Provider value={snapshot}>{props.child ?? props.children ?? null}</WorkspaceCardMetricsContext.Provider>;
}

export const WorkspaceCardMetrics = Object.assign(WorkspaceCardMetricsBase, {
  context: WorkspaceCardMetricsContext,
  maybeOf: (): WorkspaceCardMetricsSnapshot | null => WorkspaceCardMetricsContext()(),
  of(): WorkspaceCardMetricsSnapshot {
    const metrics = WorkspaceCardMetricsContext()();
    if (!metrics) throw new Error("WorkspaceCardMetrics not found in context.");
    return metrics;
  },
  heightOf(params: { readonly heightSpan: number; readonly isExpanded?: boolean }): number {
    const metrics = WorkspaceCardMetricsContext()();
    if (params.isExpanded === false) return metrics?.collapsedHeight ?? workspaceCollapsedHeight;
    return (metrics?.unitHeight ?? workspaceDefaultUnitHeight) * clampNumber(params.heightSpan, 1, 4);
  },
  updateShouldNotify: (a: WorkspaceCardMetricsSnapshot, b: WorkspaceCardMetricsSnapshot): boolean =>
    a.unitHeight !== b.unitHeight || a.collapsedHeight !== b.collapsedHeight || a.crossAxisCount !== b.crossAxisCount || a.band !== b.band,
});

export interface HiddenCardEntry { readonly id: string; readonly title: string; readonly icon: string; }
export interface CardLayoutScopeValue {
  readonly editing: boolean; readonly resizing: boolean; readonly previewSize?: Size | null; readonly dragging: boolean;
  readonly wrapHeader: (header: JSX.Element, opts?: { readonly dragLabel?: string | null }) => JSX.Element;
  readonly resizeHandle: JSX.Element | null; readonly onResize: ((width: number, height: number) => void) | null;
  readonly widthSpan: number; readonly heightSpan: number; readonly onHide?: (() => void) | null;
  readonly onToggleEditing?: (() => void) | null; readonly hiddenCards: readonly HiddenCardEntry[];
  readonly onRestoreCard?: ((id: string) => void) | null; readonly fillRemainingHeight: boolean;
  readonly onFillRemainingHeight?: (() => void) | null;
}
export interface CardLayoutScopeProps extends Omit<CardLayoutScopeValue, "hiddenCards" | "fillRemainingHeight"> {
  readonly hiddenCards?: readonly HiddenCardEntry[]; readonly fillRemainingHeight?: boolean;
  readonly child?: JSX.Element; readonly children?: JSX.Element;
}

const CardLayoutScopeContext = context<Accessor<CardLayoutScopeValue | null>>(() => null);
function CardLayoutScopeBase(props: CardLayoutScopeProps): JSX.Element {
  const value = (): CardLayoutScopeValue => ({
    editing: props.editing, resizing: props.resizing, previewSize: props.previewSize ?? null, dragging: props.dragging,
    wrapHeader: props.wrapHeader, resizeHandle: props.resizeHandle, onResize: props.onResize,
    widthSpan: props.widthSpan, heightSpan: props.heightSpan, onHide: props.onHide ?? null,
    onToggleEditing: props.onToggleEditing ?? null, hiddenCards: props.hiddenCards ?? [],
    onRestoreCard: props.onRestoreCard ?? null, fillRemainingHeight: props.fillRemainingHeight === true,
    onFillRemainingHeight: props.onFillRemainingHeight ?? null,
  });
  return <CardLayoutScopeContext.Provider value={value}>{props.child ?? props.children ?? null}</CardLayoutScopeContext.Provider>;
}

export const CardLayoutScope = Object.assign(CardLayoutScopeBase, {
  context: CardLayoutScopeContext,
  maybeOf: (): CardLayoutScopeValue | null => CardLayoutScopeContext()(),
  updateShouldNotify: (a: CardLayoutScopeValue, b: CardLayoutScopeValue): boolean =>
    a.editing !== b.editing || a.resizing !== b.resizing ||
    a.previewSize?.width !== b.previewSize?.width || a.previewSize?.height !== b.previewSize?.height ||
    a.dragging !== b.dragging || a.widthSpan !== b.widthSpan || a.heightSpan !== b.heightSpan ||
    a.resizeHandle !== b.resizeHandle || a.wrapHeader !== b.wrapHeader || a.onResize !== b.onResize ||
    a.onHide !== b.onHide || a.onToggleEditing !== b.onToggleEditing || a.hiddenCards !== b.hiddenCards ||
    a.onRestoreCard !== b.onRestoreCard || a.fillRemainingHeight !== b.fillRemainingHeight ||
    a.onFillRemainingHeight !== b.onFillRemainingHeight,
});

export type WrapBuilder = (child: JSX.Element) => JSX.Element;

export class GridParentData {
  crossAxisCellCount: number | null = null;
  mainAxisCellCount: number | null = null;
  logicalWidthSpan: number | null = null;
  crossAxisExtentOverride: number | null = null;
  realMainAxisExtent: number | null = null;
  offset: Offset = OffsetZero;
  toString(): string { return `crossAxisCellCount=${this.crossAxisCellCount}; mainAxisCellCount=${this.mainAxisCellCount};`; }
}

export interface GridItemConfig {
  readonly key?: string; readonly child: JSX.Element; readonly mainAxisCellCount?: number | null;
  readonly crossAxisCellCount?: number; readonly logicalWidthSpan?: number | null;
  readonly crossAxisExtentOverride?: number | null; readonly measuredMainAxisExtent?: number | null;
}
export interface GridItemHandle extends GridItemConfig {
  readonly crossAxisCellCount: number;
  applyParentData(parentData: GridParentData): boolean;
  wrap(params: { readonly builder: WrapBuilder }): GridItemHandle;
}

export function GridItem(config: GridItemConfig): GridItemHandle {
  const crossAxisCellCount = config.crossAxisCellCount ?? 1;
  return {
    key: config.key, child: config.child, mainAxisCellCount: config.mainAxisCellCount ?? null,
    crossAxisCellCount, logicalWidthSpan: config.logicalWidthSpan ?? null,
    crossAxisExtentOverride: config.crossAxisExtentOverride ?? null,
    measuredMainAxisExtent: config.measuredMainAxisExtent ?? null,
    applyParentData(parentData: GridParentData): boolean {
      let needsLayout = false;
      if (parentData.crossAxisCellCount !== crossAxisCellCount) { parentData.crossAxisCellCount = crossAxisCellCount; needsLayout = true; }
      if (parentData.mainAxisCellCount !== (config.mainAxisCellCount ?? null)) { parentData.mainAxisCellCount = config.mainAxisCellCount ?? null; needsLayout = true; }
      if (parentData.logicalWidthSpan !== (config.logicalWidthSpan ?? null)) { parentData.logicalWidthSpan = config.logicalWidthSpan ?? null; }
      if (parentData.crossAxisExtentOverride !== (config.crossAxisExtentOverride ?? null)) { parentData.crossAxisExtentOverride = config.crossAxisExtentOverride ?? null; needsLayout = true; }
      return needsLayout;
    },
    wrap(params: { readonly builder: WrapBuilder }): GridItemHandle {
      return GridItem({ ...config, crossAxisCellCount, child: params.builder(config.child) });
    },
  };
}

export interface GridPlacedChild { readonly item: GridItemHandle; readonly parentData: GridParentData; readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
export interface GridLayoutOutput { readonly size: Size; readonly hasOverflow: boolean; readonly placements: readonly GridPlacedChild[]; }

export class RenderGrid {
  crossAxisCount: number; mainAxisExtent: number | null; mainAxisSpacing: number; crossAxisSpacing: number;
  axisDirection: AxisDirection; textDirection: TextDirection; hasOverflow = false; size: Size = SizeZero;

  constructor(params: {
    readonly mainAxisSpacing?: number; readonly crossAxisSpacing?: number; readonly crossAxisCount?: number;
    readonly axisDirection?: AxisDirection; readonly textDirection?: TextDirection; readonly mainAxisExtent?: number | null;
  }) {
    this.mainAxisSpacing = params.mainAxisSpacing ?? 0;
    this.crossAxisSpacing = params.crossAxisSpacing ?? 0;
    this.crossAxisCount = Math.max(1, params.crossAxisCount ?? 1);
    this.axisDirection = params.axisDirection ?? AxisDirection.down;
    this.textDirection = params.textDirection ?? TextDirection.ltr;
    this.mainAxisExtent = params.mainAxisExtent ?? null;
  }

  get mainAxis(): Axis { return axisDirectionToAxis(this.axisDirection); }
  participatesInLayout(_item: GridItemHandle): boolean { return true; }

  performLayout(items: readonly GridItemHandle[], constraints: BoxConstraints): GridLayoutOutput {
    const isVertical = this.mainAxis === "vertical";
    const rawCross = isVertical ? constraints.maxWidth : constraints.maxHeight;
    const crossAxisExtent = Number.isFinite(rawCross) && rawCross > 0 ? rawCross : 0.0;
    const stride = gridStride({ crossAxisExtent, crossAxisCount: this.crossAxisCount, crossAxisSpacing: this.crossAxisSpacing });
    const activeItems: GridItemHandle[] = [];
    const parentDatas: GridParentData[] = [];
    const crossCounts: number[] = [];
    const crossExtents: number[] = [];
    const mainExtents: number[] = [];

    for (const item of items) {
      if (!this.participatesInLayout(item)) continue;
      const pd = new GridParentData();
      item.applyParentData(pd);
      const cellCount = Math.min(pd.crossAxisCellCount ?? 1, this.crossAxisCount);
      const rawChildCross = pd.crossAxisExtentOverride ?? stride * cellCount - this.crossAxisSpacing;
      const childCross = Number.isFinite(rawChildCross) ? Math.max(0.0, rawChildCross) : 0.0;
      const rawMain = pd.mainAxisCellCount == null
        ? item.measuredMainAxisExtent ?? (this.mainAxisExtent ?? stride)
        : (this.mainAxisExtent ?? stride) * pd.mainAxisCellCount - this.mainAxisSpacing;
      const childMain = Number.isFinite(rawMain) ? Math.max(0.0, rawMain) : 0.0;
      pd.realMainAxisExtent = childMain;
      activeItems.push(item); parentDatas.push(pd); crossCounts.push(cellCount); crossExtents.push(childCross); mainExtents.push(childMain);
    }

    const geometry = packGridSlots({
      crossAxisCellCounts: crossCounts, mainAxisExtents: mainExtents, crossAxisCount: this.crossAxisCount,
      crossAxisExtent, crossAxisSpacing: this.crossAxisSpacing, mainAxisSpacing: this.mainAxisSpacing,
    });
    const totalMain = geometry.mainAxisExtent;
    const reversed = axisDirectionIsReversed(this.axisDirection);
    const placements: GridPlacedChild[] = [];
    for (let i = 0; i < activeItems.length; i++) {
      let crossOffset = geometry.slots[i].crossAxisIndex * stride;
      let mainOffset = geometry.slots[i].mainAxisOffset;
      if (reversed) mainOffset = totalMain - mainOffset - mainExtents[i];
      if (isVertical && this.textDirection === "rtl") crossOffset = crossAxisExtent - crossOffset - crossExtents[i];
      const offset: Offset = isVertical ? { dx: crossOffset, dy: mainOffset } : { dx: mainOffset, dy: crossOffset };
      parentDatas[i].offset = offset;
      placements.push({
        item: activeItems[i], parentData: parentDatas[i], x: offset.dx, y: offset.dy,
        width: isVertical ? crossExtents[i] : mainExtents[i], height: isVertical ? mainExtents[i] : crossExtents[i],
      });
    }
    const requested: Size = isVertical ? { width: crossAxisExtent, height: totalMain } : { width: totalMain, height: crossAxisExtent };
    this.size = constrainSize(constraints, requested);
    this.hasOverflow = Math.abs(this.size.width - requested.width) > PRECISION_ERROR_TOLERANCE || Math.abs(this.size.height - requested.height) > PRECISION_ERROR_TOLERANCE;
    return { size: this.size, hasOverflow: this.hasOverflow, placements };
  }
}

export interface GridProps {
  readonly mainAxisSpacing?: number; readonly crossAxisSpacing?: number; readonly crossAxisCount?: number;
  readonly axisDirection?: AxisDirection; readonly textDirection?: TextDirection; readonly mainAxisExtent?: number | null;
  readonly initialWidth?: number; readonly initialHeight?: number; readonly children?: readonly GridItemHandle[];
}

export function Grid(props: GridProps): JSX.Element {
  const measuredW = signal(props.initialWidth ?? 360);
  const measuredH = signal(props.initialHeight ?? 600);
  const engine = new RenderGrid({
    mainAxisSpacing: props.mainAxisSpacing ?? 0, crossAxisSpacing: props.crossAxisSpacing ?? 0,
    crossAxisCount: props.crossAxisCount ?? 1, axisDirection: props.axisDirection ?? AxisDirection.down,
    textDirection: props.textDirection ?? TextDirection.ltr, mainAxisExtent: props.mainAxisExtent ?? null,
  });
  const isVertical = engine.mainAxis === "vertical";
  const layout = engine.performLayout(props.children ?? [], {
    maxWidth: isVertical ? measuredW() : Infinity,
    maxHeight: isVertical ? Infinity : measuredH(),
  });
  return (
    <View
      class="relative overflow-hidden"
      style={{ width: isVertical ? undefined : layout.size.width, height: isVertical ? layout.size.height : undefined }}
      onLayout={(e) => {
        const w = e.bounds.size.width; const h = e.bounds.size.height;
        if (w > 0 && Math.abs(w - measuredW()) > 0.5) measuredW.set(w);
        if (h > 0 && Math.abs(h - measuredH()) > 0.5) measuredH.set(h);
      }}
    >
      {layout.placements.map((p, idx) => (
        <View class="absolute" style={{ left: p.x, top: p.y, width: p.width, height: p.height }}>
          {p.item.child}
        </View>
      ))}
    </View>
  );
}

export interface MotionGridProps {
  readonly children: readonly GridItemHandle[]; readonly crossAxisCount?: number; readonly mainAxisSpacing?: number;
  readonly crossAxisSpacing?: number; readonly mainAxisExtent?: number | null; readonly durationMs?: number;
  readonly reduceMotion?: boolean; readonly initialWidth?: number;
}

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const easeInQuad = (t: number): number => t * t;

export function MotionGrid(props: MotionGridProps): JSX.Element {
  const measuredW = signal(props.initialWidth ?? 360);
  const progress = signal(1);
  const prevPositions = new Map<string, Offset>();
  let prevItems: readonly GridItemHandle[] = [];
  let prevExtent = 0;
  let timer: ReturnType<typeof setInterval> | null = null;
  const exiting = signal<readonly { item: GridItemHandle; x: number; y: number }[]>([]);
  const stopAnim = (): void => { if (timer !== null) { clearInterval(timer); timer = null; } };
  cleanup(stopAnim);

  effect(() => {
    const items = props.children;
    const keys = new Set(items.map((it, i) => it.key ?? `idx_${i}`));
    const removed = prevItems.map((it, i) => ({ it, k: it.key ?? `idx_${i}` }))
      .filter((entry) => !keys.has(entry.k))
      .map((entry) => { const pos = prevPositions.get(entry.k) ?? OffsetZero; return { item: entry.it, x: pos.dx, y: pos.dy }; });
    prevItems = items;
    if (props.reduceMotion || (props.durationMs ?? 280) <= 0) { exiting.set([]); progress.set(1); return; }
    if (removed.length > 0) exiting.set(removed);
    stopAnim();
    const duration = props.durationMs ?? 280;
    const start = Date.now();
    progress.set(0);
    timer = setInterval(() => {
      const t = clampNumber((Date.now() - start) / duration, 0, 1);
      progress.set(t);
      if (t >= 1) { stopAnim(); exiting.set([]); }
    }, 16);
  });

  const engine = new RenderGrid({
    crossAxisCount: props.crossAxisCount ?? 1, mainAxisSpacing: props.mainAxisSpacing ?? 0,
    crossAxisSpacing: props.crossAxisSpacing ?? 0, mainAxisExtent: props.mainAxisExtent ?? null,
  });
  const layout = engine.performLayout(props.children, { maxWidth: measuredW(), maxHeight: Infinity });
  const t = progress();
  const remaining = 1 - easeOutCubic(t);
  const exitProgress = easeInQuad(t);
  const targetH = layout.size.height;
  const displayH = prevExtent > targetH ? targetH + (prevExtent - targetH) * remaining : targetH;
  prevExtent = targetH;

  return (
    <View
      class="relative overflow-hidden"
      style={{ height: displayH }}
      onLayout={(e) => { const w = e.bounds.size.width; if (w > 0 && Math.abs(w - measuredW()) > 0.5) measuredW.set(w); }}
    >
      {exiting().map((ex, i) => (
        <View class="absolute" style={{ left: ex.x, top: ex.y, opacity: 1 - exitProgress, transform: [{ scale: 1 - 0.6 * exitProgress }] }}>
          {ex.item.child}
        </View>
      ))}
      {layout.placements.map((p, i) => {
        const k = p.item.key ?? `idx_${i}`;
        const before = prevPositions.get(k);
        const dx = before ? (before.dx - p.x) * remaining : 0;
        const dy = before ? (before.dy - p.y) * remaining : 0;
        prevPositions.set(k, { dx: p.x, dy: p.y });
        return (
          <View class="absolute" style={{ left: p.x + dx, top: p.y + dy, width: p.width, height: p.height }}>
            {p.item.child}
          </View>
        );
      })}
    </View>
  );
}
