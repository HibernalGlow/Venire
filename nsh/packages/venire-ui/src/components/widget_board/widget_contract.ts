/**
 * Unified Venire Widget Board contract (pure TypeScript).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_widget_board/lib/src/widget_contract.dart`
 *
 * Covers spans, size classes, accent/surface/chrome/presentation modes, lossless JSON
 * serialization (preserving unknown `extra` fields), Freya `__widget_boards__` helpers,
 * widget scope/metadata contracts, and responsive 2/4-column metrics.
 */

/** Widget grid span (`cols x rows`). */
export interface WidgetSpan {
  readonly cols: number;
  readonly rows: number;
}

export const WIDGET_SPANS = {
  compact1x1: { cols: 1, rows: 1 } as WidgetSpan,
  wide2x1: { cols: 2, rows: 1 } as WidgetSpan,
  medium2x2: { cols: 2, rows: 2 } as WidgetSpan,
  full4x1: { cols: 4, rows: 1 } as WidgetSpan,
  expanded4x2: { cols: 4, rows: 2 } as WidgetSpan,
} as const;

export function widgetSpanEquals(a: WidgetSpan, b: WidgetSpan): boolean {
  return a.cols === b.cols && a.rows === b.rows;
}

export function formatWidgetSpan(span: WidgetSpan): string {
  return `${span.cols}x${span.rows}`;
}

export function clampWidgetSpan(span: WidgetSpan, maxCols = 4, maxRows = 6): WidgetSpan {
  return {
    cols: Math.min(Math.max(1, Math.round(span.cols)), Math.max(1, maxCols)),
    rows: Math.min(Math.max(1, Math.round(span.rows)), Math.max(1, maxRows)),
  };
}

/** Adaptive density class derived from effective span. */
export type WidgetSizeClass = "compact" | "wide" | "medium" | "expanded";

/** Semantic M3E accent role mapped to theme container/onContainer tokens. */
export type WidgetAccentRole = "primary" | "secondary" | "tertiary" | "neutral";

/** Layer 1 container surface style (ADR-0027). */
export type WidgetSurfaceStyle =
  | "card"
  | "tinted"
  | "borderless"
  | "transparent"
  | "expressiveShape";

/** Layer 1 header chrome density (ADR-0027). */
export type WidgetChromeMode = "ambient" | "minimal" | "header";

/** Widget presentation mode for pinned setting widgets (ADR-0029). */
export type WidgetPresentation = "widget" | "native";

const SURFACE_STYLES: readonly WidgetSurfaceStyle[] = [
  "card",
  "tinted",
  "borderless",
  "transparent",
  "expressiveShape",
];

const CHROME_MODES: readonly WidgetChromeMode[] = ["ambient", "minimal", "header"];

const PRESENTATIONS: readonly WidgetPresentation[] = ["widget", "native"];

const KNOWN_PLACEMENT_KEYS = new Set<string>([
  "id",
  "cols",
  "rows",
  "visible",
  "surfaceStyle",
  "chromeMode",
  "presentation",
  "shapeToken",
  "groupId",
  "customHeightDp",
]);

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function asSurfaceStyle(raw: unknown): WidgetSurfaceStyle {
  return typeof raw === "string" && SURFACE_STYLES.includes(raw as WidgetSurfaceStyle)
    ? (raw as WidgetSurfaceStyle)
    : "card";
}

function asChromeMode(raw: unknown): WidgetChromeMode {
  return typeof raw === "string" && CHROME_MODES.includes(raw as WidgetChromeMode)
    ? (raw as WidgetChromeMode)
    : "header";
}

function asPresentation(raw: unknown): WidgetPresentation {
  return typeof raw === "string" && PRESENTATIONS.includes(raw as WidgetPresentation)
    ? (raw as WidgetPresentation)
    : "widget";
}

export function resolveWidgetSizeClass(effectiveSpan: WidgetSpan): WidgetSizeClass {
  if (effectiveSpan.cols >= 4 && effectiveSpan.rows >= 2) return "expanded";
  if (effectiveSpan.cols >= 2 && effectiveSpan.rows >= 2) return "medium";
  if (effectiveSpan.cols >= 2) return "wide";
  return "compact";
}

/** Filters and sorts valid spans for the active column budget (phone 2 / desktop 4). */
export function availableSpansForColumns(
  supportedSpans: readonly WidgetSpan[],
  columns: number,
): WidgetSpan[] {
  const safeCols = Math.max(1, Math.round(columns));
  const filtered = supportedSpans.filter((s) => s.cols <= safeCols);
  const source =
    filtered.length > 0
      ? filtered
      : supportedSpans.map((s) => ({
          cols: clampNumber(s.cols, 1, safeCols),
          rows: s.rows,
        }));
  const seen = new Set<string>();
  const unique: WidgetSpan[] = [];
  for (const s of source) {
    const key = formatWidgetSpan(s);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push({ cols: s.cols, rows: s.rows });
    }
  }
  unique.sort((a, b) => {
    const areaCmp = a.cols * a.rows - b.cols * b.rows;
    return areaCmp !== 0 ? areaCmp : a.cols - b.cols;
  });
  return unique;
}

/** Responsive board metrics computed from container width. */
export interface ResponsiveWidgetBoardMetrics {
  readonly columns: number;
  readonly cellHeight: number;
  readonly spacing: number;
  readonly cellWidth: number;
}

export interface ResolveResponsiveBoardMetricsOptions {
  readonly availableWidth: number;
  readonly preferredColumns?: number;
  readonly baseCellHeight?: number;
  readonly spacing?: number;
  readonly minCellHeight?: number;
  readonly maxCellHeight?: number;
  readonly targetAspectRatio?: number;
}

/**
 * Matches Flutter `resolveResponsiveBoardMetrics`:
 * - `< 680px` -> max 2 columns; `>= 680px` -> max 4 columns (avoids odd 3-col dead zones).
 */
export function resolveResponsiveBoardMetrics(
  options: ResolveResponsiveBoardMetricsOptions,
): ResponsiveWidgetBoardMetrics {
  const minCellHeight = options.minCellHeight ?? 128.0;
  const maxCellHeight = options.maxCellHeight ?? 224.0;
  const targetAspectRatio = options.targetAspectRatio ?? 1.48;
  const safeWidth =
    Number.isFinite(options.availableWidth) && options.availableWidth > 0
      ? options.availableWidth
      : 360.0;
  const resolvedSpacing = options.spacing ?? (safeWidth < 560 ? 10.0 : 12.0);
  const maxReasonableCols = safeWidth < 680 ? 2 : 4;
  const columns =
    options.preferredColumns !== undefined
      ? clampNumber(Math.round(options.preferredColumns), 1, maxReasonableCols)
      : maxReasonableCols;
  const rawCellW = (safeWidth - resolvedSpacing * (columns - 1)) / columns;
  const cellWidth = clampNumber(rawCellW, 112.0, 480.0);
  const effectiveMaxH =
    options.baseCellHeight !== undefined && options.baseCellHeight > maxCellHeight
      ? options.baseCellHeight
      : maxCellHeight;
  const effectiveMinH =
    options.baseCellHeight !== undefined && options.baseCellHeight < minCellHeight
      ? options.baseCellHeight
      : minCellHeight;
  const aspectDerived = cellWidth / targetAspectRatio;
  const cellHeight =
    options.baseCellHeight !== undefined
      ? clampNumber(
          options.baseCellHeight * 0.62 + aspectDerived * 0.38,
          effectiveMinH,
          effectiveMaxH,
        )
      : clampNumber(aspectDerived, effectiveMinH, effectiveMaxH);
  return { columns, cellHeight, spacing: resolvedSpacing, cellWidth };
}

/** Persisted layout record for one widget inside a Venire board. */
export interface VenireWidgetPlacement {
  readonly id: string;
  readonly span: WidgetSpan;
  readonly visible: boolean;
  readonly surfaceStyle: WidgetSurfaceStyle;
  readonly chromeMode: WidgetChromeMode;
  readonly presentation: WidgetPresentation;
  readonly shapeToken?: string;
  readonly groupId?: string;
  readonly customHeightDp?: number;
  readonly extra?: Readonly<Record<string, unknown>>;
}

export interface VenireWidgetPlacementPatch {
  readonly span?: WidgetSpan;
  readonly visible?: boolean;
  readonly surfaceStyle?: WidgetSurfaceStyle;
  readonly chromeMode?: WidgetChromeMode;
  readonly presentation?: WidgetPresentation;
  readonly shapeToken?: string | undefined;
  readonly clearShapeToken?: boolean;
  readonly groupId?: string | undefined;
  readonly clearGroupId?: boolean;
  readonly customHeightDp?: number | undefined;
  readonly clearCustomHeight?: boolean;
  readonly extra?: Readonly<Record<string, unknown>>;
}

export function createWidgetPlacement(
  input: Pick<VenireWidgetPlacement, "id" | "span"> &
    Partial<Omit<VenireWidgetPlacement, "id" | "span">>,
): VenireWidgetPlacement {
  const extra = input.extra && Object.keys(input.extra).length > 0 ? { ...input.extra } : undefined;
  return {
    id: input.id,
    span: { cols: input.span.cols, rows: input.span.rows },
    visible: input.visible ?? true,
    surfaceStyle: input.surfaceStyle ?? "card",
    chromeMode: input.chromeMode ?? "header",
    presentation: input.presentation ?? "widget",
    ...(input.shapeToken ? { shapeToken: input.shapeToken } : {}),
    ...(input.groupId ? { groupId: input.groupId } : {}),
    ...(input.customHeightDp !== undefined
      ? { customHeightDp: clampNumber(input.customHeightDp, 96, 720) }
      : {}),
    ...(extra ? { extra } : {}),
  };
}

export function updatePlacement(
  placement: VenireWidgetPlacement,
  patch: VenireWidgetPlacementPatch,
): VenireWidgetPlacement {
  const shapeToken = patch.clearShapeToken
    ? undefined
    : patch.shapeToken !== undefined
      ? patch.shapeToken
      : placement.shapeToken;
  const groupId = patch.clearGroupId
    ? undefined
    : patch.groupId !== undefined
      ? patch.groupId
      : placement.groupId;
  const rawHeight = patch.clearCustomHeight
    ? undefined
    : patch.customHeightDp !== undefined
      ? patch.customHeightDp
      : placement.customHeightDp;
  const customHeightDp = rawHeight !== undefined ? clampNumber(rawHeight, 96, 720) : undefined;
  const extra = patch.extra !== undefined ? patch.extra : placement.extra;
  const hasExtra = extra !== undefined && Object.keys(extra).length > 0;
  return {
    id: placement.id,
    span: patch.span ?? placement.span,
    visible: patch.visible ?? placement.visible,
    surfaceStyle: patch.surfaceStyle ?? placement.surfaceStyle,
    chromeMode: patch.chromeMode ?? placement.chromeMode,
    presentation: patch.presentation ?? placement.presentation,
    ...(shapeToken ? { shapeToken } : {}),
    ...(groupId ? { groupId } : {}),
    ...(customHeightDp !== undefined ? { customHeightDp } : {}),
    ...(hasExtra ? { extra } : {}),
  };
}

function shallowRecordEquals(
  a: Readonly<Record<string, unknown>> | undefined,
  b: Readonly<Record<string, unknown>> | undefined,
): boolean {
  const aKeys = a ? Object.keys(a) : [];
  const bKeys = b ? Object.keys(b) : [];
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (!b || !(key in b) || !Object.is(a![key], b[key])) return false;
  }
  return true;
}

export function placementEquals(a: VenireWidgetPlacement, b: VenireWidgetPlacement): boolean {
  return (
    a.id === b.id &&
    widgetSpanEquals(a.span, b.span) &&
    a.visible === b.visible &&
    a.surfaceStyle === b.surfaceStyle &&
    a.chromeMode === b.chromeMode &&
    a.presentation === b.presentation &&
    (a.shapeToken ?? undefined) === (b.shapeToken ?? undefined) &&
    (a.groupId ?? undefined) === (b.groupId ?? undefined) &&
    a.customHeightDp === b.customHeightDp &&
    shallowRecordEquals(a.extra, b.extra)
  );
}

export function placementsEqual(
  a: readonly VenireWidgetPlacement[],
  b: readonly VenireWidgetPlacement[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!placementEquals(a[i], b[i])) return false;
  }
  return true;
}

export function placementToJson(placement: VenireWidgetPlacement): Record<string, unknown> {
  const out: Record<string, unknown> = {
    ...(placement.extra ?? {}),
    id: placement.id,
    cols: placement.span.cols,
    rows: placement.span.rows,
    visible: placement.visible,
    surfaceStyle: placement.surfaceStyle,
    chromeMode: placement.chromeMode,
  };
  if (placement.presentation !== "widget") {
    out.presentation = placement.presentation;
  }
  if (placement.shapeToken && placement.shapeToken.length > 0) {
    out.shapeToken = placement.shapeToken;
  }
  if (placement.groupId && placement.groupId.length > 0) {
    out.groupId = placement.groupId;
  }
  if (placement.customHeightDp !== undefined) {
    out.customHeightDp = placement.customHeightDp;
  }
  return out;
}

export function placementFromJson(json: Record<string, unknown>): VenireWidgetPlacement {
  const extra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(json)) {
    if (!KNOWN_PLACEMENT_KEYS.has(key)) extra[key] = value;
  }
  const rawCols = typeof json.cols === "number" && Number.isFinite(json.cols) ? json.cols : 2;
  const rawRows = typeof json.rows === "number" && Number.isFinite(json.rows) ? json.rows : 1;
  const rawHeight =
    typeof json.customHeightDp === "number" && Number.isFinite(json.customHeightDp)
      ? clampNumber(json.customHeightDp, 96, 720)
      : undefined;
  const rawShape =
    typeof json.shapeToken === "string" && json.shapeToken.length > 0 ? json.shapeToken : undefined;
  const rawGroup =
    typeof json.groupId === "string" && json.groupId.length > 0 ? json.groupId : undefined;
  return {
    id: typeof json.id === "string" ? json.id : "",
    span: {
      cols: clampNumber(Math.trunc(rawCols), 1, 4),
      rows: clampNumber(Math.trunc(rawRows), 1, 6),
    },
    visible: typeof json.visible === "boolean" ? json.visible : true,
    surfaceStyle: asSurfaceStyle(json.surfaceStyle),
    chromeMode: asChromeMode(json.chromeMode),
    presentation: asPresentation(json.presentation),
    ...(rawShape ? { shapeToken: rawShape } : {}),
    ...(rawGroup ? { groupId: rawGroup } : {}),
    ...(rawHeight !== undefined ? { customHeightDp: rawHeight } : {}),
    ...(Object.keys(extra).length > 0 ? { extra } : {}),
  };
}

/** Freya `__widget_boards__` JSON schema (`widgetBoards.<boardKey>.items`). */
export interface FreyaWidgetBoardPayload {
  readonly widgetBoards?: Readonly<
    Record<
      string,
      {
        readonly items?: readonly Record<string, unknown>[];
        readonly [key: string]: unknown;
      }
    >
  >;
  readonly [key: string]: unknown;
}

export function boardPlacementsFromFreyaJson(
  payload: FreyaWidgetBoardPayload | null | undefined,
  boardKey: string,
): VenireWidgetPlacement[] | null {
  const rawItems = payload?.widgetBoards?.[boardKey]?.items;
  if (!Array.isArray(rawItems)) return null;
  return rawItems
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object")
    .map(placementFromJson);
}

export function boardPlacementsToFreyaJson(
  existing: FreyaWidgetBoardPayload | null | undefined,
  boardKey: string,
  placements: readonly VenireWidgetPlacement[],
): FreyaWidgetBoardPayload {
  const prevBoards = existing?.widgetBoards ?? {};
  const prevBoard = prevBoards[boardKey] ?? {};
  return {
    ...(existing ?? {}),
    widgetBoards: {
      ...prevBoards,
      [boardKey]: {
        ...prevBoard,
        items: placements.map(placementToJson),
      },
    },
  };
}

/** Unified responsive widget context passed to item renderers. */
export interface VenireWidgetScope {
  readonly id: string;
  readonly effectiveSpan: WidgetSpan;
  readonly declaredSpan: WidgetSpan;
  readonly widthDp: number;
  readonly heightDp: number;
  readonly isEditing: boolean;
  readonly expanded: boolean;
  readonly standalone: boolean;
  readonly supported: boolean;
  readonly unsupportedHint?: string;
  readonly surfaceStyle: WidgetSurfaceStyle;
  readonly chromeMode: WidgetChromeMode;
  readonly presentation: WidgetPresentation;
  readonly shapeToken?: string;
  readonly groupId?: string;
  readonly customHeightDp?: number;
  readonly isStacked: boolean;
  readonly stackIndex: number;
  readonly stackCount: number;
  readonly sizeClass: WidgetSizeClass;
  readonly isCompact: boolean;
  readonly isWide: boolean;
  readonly isMedium: boolean;
  readonly isExpanded: boolean;
  readonly isAmbient: boolean;
  readonly isMinimalChrome: boolean;
  readonly supportsRichControls: boolean;
}

export function createWidgetScope(
  input: Pick<
    VenireWidgetScope,
    "id" | "effectiveSpan" | "declaredSpan" | "widthDp" | "heightDp"
  > &
    Partial<
      Pick<
        VenireWidgetScope,
        | "isEditing"
        | "expanded"
        | "standalone"
        | "supported"
        | "unsupportedHint"
        | "surfaceStyle"
        | "chromeMode"
        | "presentation"
        | "shapeToken"
        | "groupId"
        | "customHeightDp"
        | "isStacked"
        | "stackIndex"
        | "stackCount"
      >
    >,
): VenireWidgetScope {
  const sizeClass = resolveWidgetSizeClass(input.effectiveSpan);
  const chromeMode = input.chromeMode ?? "header";
  return {
    id: input.id,
    effectiveSpan: input.effectiveSpan,
    declaredSpan: input.declaredSpan,
    widthDp: input.widthDp,
    heightDp: input.heightDp,
    isEditing: input.isEditing ?? false,
    expanded: input.expanded ?? true,
    standalone: input.standalone ?? false,
    supported: input.supported ?? true,
    ...(input.unsupportedHint !== undefined ? { unsupportedHint: input.unsupportedHint } : {}),
    surfaceStyle: input.surfaceStyle ?? "card",
    chromeMode,
    presentation: input.presentation ?? "widget",
    ...(input.shapeToken ? { shapeToken: input.shapeToken } : {}),
    ...(input.groupId ? { groupId: input.groupId } : {}),
    ...(input.customHeightDp !== undefined ? { customHeightDp: input.customHeightDp } : {}),
    isStacked: input.isStacked ?? false,
    stackIndex: input.stackIndex ?? 0,
    stackCount: input.stackCount ?? 1,
    sizeClass,
    isCompact: sizeClass === "compact",
    isWide: sizeClass === "wide",
    isMedium: sizeClass === "medium",
    isExpanded: sizeClass === "expanded",
    isAmbient: chromeMode === "ambient",
    isMinimalChrome: chromeMode === "minimal",
    supportsRichControls: input.effectiveSpan.cols >= 2 || input.effectiveSpan.rows >= 2,
  };
}

/** Shared widget metadata definition for registry consumers. */
export interface VenireWidgetMetadata {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly defaultPanelId: string;
  readonly defaultOrder: number;
  readonly defaultSpan?: WidgetSpan;
  readonly supportedSpans?: readonly WidgetSpan[];
  readonly accentRole?: WidgetAccentRole;
  readonly defaultVisible?: boolean;
  readonly defaultExpanded?: boolean;
  readonly minimumWidth?: number;
  readonly headerless?: boolean;
  readonly fillRemainingHeight?: boolean;
  readonly compactMainAxisExtent?: number;
  readonly canHide?: boolean;
  readonly supportedHere?: () => boolean;
  readonly unsupportedHint?: string;
}

export function isWidgetMetadataSupported(meta: VenireWidgetMetadata): boolean {
  return meta.supportedHere ? meta.supportedHere() : true;
}
