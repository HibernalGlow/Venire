/**
 * Pure TypeScript 2D grid packing and lane-board layout bookkeeping.
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_widget_board/lib/src/grid_layout.dart`
 * - `flutter/packages/venire_widget_board/lib/src/board_layout.dart`
 */

import type { WidgetSpan } from "./widget_contract";

/** MD3 grid breakpoint classification (matching Rossi `WorkspaceGridBand`). */
export type WorkspaceGridBand = "compact" | "medium" | "expanded";

export function resolveWorkspaceGridBand(width: number): WorkspaceGridBand {
  if (width < 480) return "compact";
  if (width <= 840) return "medium";
  return "expanded";
}

export function workspaceGridBandColumns(band: WorkspaceGridBand): number {
  switch (band) {
    case "compact":
      return 4;
    case "medium":
      return 8;
    case "expanded":
      return 12;
  }
}

/** Resolves column span for a band, promoting span when below `minimumWidth`. */
export function resolveCrossAxisCellCount(options: {
  readonly widthSpan: number;
  readonly band: WorkspaceGridBand;
  readonly availableWidth?: number;
  readonly minimumWidth?: number;
  readonly spacing?: number;
}): number {
  const { band, availableWidth, minimumWidth = 0, spacing = 8 } = options;
  let span = Math.min(4, Math.max(1, Math.round(options.widthSpan)));
  const cols = workspaceGridBandColumns(band);
  if (availableWidth !== undefined && minimumWidth > 0) {
    while (span < 4) {
      const cells = resolveCrossAxisCellCount({ widthSpan: span, band });
      const width = ((availableWidth + spacing) * cells) / cols - spacing;
      if (width >= minimumWidth) break;
      span++;
    }
  }
  switch (band) {
    case "compact":
      return span <= 2 ? 2 : 4;
    case "medium":
      if (span === 1) return 2;
      if (span === 2) return 4;
      if (span === 3) return 6;
      return 8;
    case "expanded":
      if (span === 1) return 3;
      if (span === 2) return 6;
      if (span === 3) return 8;
      return 12;
  }
}

export const WORKSPACE_DEFAULT_UNIT_HEIGHT = 96.0;
export const WORKSPACE_COLLAPSED_HEIGHT = 44.0;

export function gridStride(
  crossAxisExtent: number,
  crossAxisCount: number,
  crossAxisSpacing: number,
): number {
  return (crossAxisExtent + crossAxisSpacing) / Math.max(1, crossAxisCount);
}

export interface GridSlot {
  readonly crossAxisIndex: number;
  readonly mainAxisOffset: number;
}

export interface GridGeometry {
  readonly stride: number;
  readonly slots: readonly GridSlot[];
  readonly mainAxisExtent: number;
}

/** Compact 2D greedy frontier packer (Rossi lane panel placement). */
export function packGridSlots(options: {
  readonly crossAxisCellCounts: readonly number[];
  readonly mainAxisExtents: readonly number[];
  readonly crossAxisCount: number;
  readonly crossAxisExtent: number;
  readonly crossAxisSpacing: number;
  readonly mainAxisSpacing: number;
}): GridGeometry {
  const {
    crossAxisCellCounts,
    mainAxisExtents,
    crossAxisCount,
    crossAxisExtent,
    crossAxisSpacing,
    mainAxisSpacing,
  } = options;
  const count = Math.max(1, crossAxisCount);
  const stride = gridStride(crossAxisExtent, count, crossAxisSpacing);
  const frontiers = new Array<number>(count).fill(0);
  const slots: GridSlot[] = [];

  const n = Math.min(crossAxisCellCounts.length, mainAxisExtents.length);
  for (let i = 0; i < n; i++) {
    const cellCount = Math.min(count, Math.max(1, Math.round(crossAxisCellCounts[i])));
    let bestCol = 0;
    let minOffset = Number.POSITIVE_INFINITY;
    for (let col = 0; col <= count - cellCount; col++) {
      let currentOffset = 0;
      for (let k = 0; k < cellCount; k++) {
        if (frontiers[col + k] > currentOffset) currentOffset = frontiers[col + k];
      }
      if (currentOffset < minOffset - 0.001) {
        minOffset = currentOffset;
        bestCol = col;
      }
    }
    const slot: GridSlot = {
      crossAxisIndex: bestCol,
      mainAxisOffset: Number.isFinite(minOffset) ? minOffset : 0,
    };
    slots.push(slot);
    const nextOffset = slot.mainAxisOffset + mainAxisExtents[i] + mainAxisSpacing;
    for (let j = 0; j < cellCount; j++) {
      frontiers[slot.crossAxisIndex + j] = nextOffset;
    }
  }

  let maxOffset = 0;
  for (const f of frontiers) {
    if (f > maxOffset) maxOffset = f;
  }
  return {
    stride,
    slots,
    mainAxisExtent: slots.length === 0 ? 0 : Math.max(0, maxOffset - mainAxisSpacing),
  };
}

/** Monotonic reading-order slot rectangle (Ptilo `packWidgetSlots`). */
export interface WidgetSlotRect {
  readonly id: string;
  readonly index: number;
  readonly col: number;
  readonly row: number;
  readonly colSpan: number;
  readonly rowSpan: number;
}

export interface WidgetPackResult {
  readonly rects: readonly WidgetSlotRect[];
  readonly totalRows: number;
  readonly columns: number;
}

export interface WidgetPackItem {
  readonly id: string;
  readonly span: WidgetSpan;
}

export function packWidgetSlots(
  items: readonly WidgetPackItem[],
  columns: number,
  maxRows = 6,
): WidgetPackResult {
  const safeCols = Math.max(1, Math.round(columns));
  const safeMaxRows = Math.max(1, Math.round(maxRows));
  if (items.length === 0) {
    return { rects: [], totalRows: 0, columns: safeCols };
  }

  const occupied: boolean[][] = [];
  const ensureRows = (needed: number) => {
    while (occupied.length < needed) {
      occupied.push(new Array<boolean>(safeCols).fill(false));
    }
  };
  const canPlace = (row: number, col: number, colSpan: number, rowSpan: number): boolean => {
    if (col + colSpan > safeCols) return false;
    ensureRows(row + rowSpan);
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = col; c < col + colSpan; c++) {
        if (occupied[r][c]) return false;
      }
    }
    return true;
  };
  const markOccupied = (row: number, col: number, colSpan: number, rowSpan: number) => {
    ensureRows(row + rowSpan);
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = col; c < col + colSpan; c++) {
        occupied[r][c] = true;
      }
    }
  };

  const rects: WidgetSlotRect[] = [];
  let cursorRow = 0;
  let cursorCol = 0;
  let maxRowUsed = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const colSpan = Math.min(safeCols, Math.max(1, Math.round(item.span.cols)));
    const rowSpan = Math.min(safeMaxRows, Math.max(1, Math.round(item.span.rows)));

    let r = cursorRow;
    let c = cursorCol;
    while (!canPlace(r, c, colSpan, rowSpan)) {
      c++;
      if (c + colSpan > safeCols) {
        r++;
        c = 0;
      }
    }

    markOccupied(r, c, colSpan, rowSpan);
    rects.push({ id: item.id, index: i, col: c, row: r, colSpan, rowSpan });
    if (r + rowSpan > maxRowUsed) maxRowUsed = r + rowSpan;
    cursorRow = r;
    cursorCol = c + colSpan;
    if (cursorCol >= safeCols) {
      cursorRow++;
      cursorCol = 0;
    }
  }

  return { rects, totalRows: maxRowUsed, columns: safeCols };
}

export function resolveWidgetDragTargetIndex(options: {
  readonly dragCenterX: number;
  readonly dragCenterY: number;
  readonly rects: readonly WidgetSlotRect[];
  readonly cellWidthPx: number;
  readonly cellHeightPx: number;
  readonly spacingPx: number;
  readonly currentIndex: number;
}): number {
  const { dragCenterX, dragCenterY, rects, cellWidthPx, cellHeightPx, spacingPx, currentIndex } =
    options;
  if (rects.length === 0 || cellWidthPx <= 0 || cellHeightPx <= 0) return currentIndex;

  let bestIndex = currentIndex;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const rect of rects) {
    const left = rect.col * (cellWidthPx + spacingPx);
    const top = rect.row * (cellHeightPx + spacingPx);
    const width = rect.colSpan * cellWidthPx + (rect.colSpan - 1) * spacingPx;
    const height = rect.rowSpan * cellHeightPx + (rect.rowSpan - 1) * spacingPx;
    if (
      dragCenterX >= left &&
      dragCenterX <= left + width &&
      dragCenterY >= top &&
      dragCenterY <= top + height
    ) {
      return rect.index;
    }
    const dx = dragCenterX - (left + width * 0.5);
    const dy = dragCenterY - (top + height * 0.5);
    const dist = Math.hypot(dx, dy);
    if (dist < bestDistance) {
      bestDistance = dist;
      bestIndex = rect.index;
    }
  }
  return bestIndex;
}

/** Rossi lane panel side (`board_layout.dart`). */
export type WorkspacePanelSide = "left" | "right";

export function parseWorkspacePanelSide(value: unknown): WorkspacePanelSide | null {
  return value === "left" || value === "right" ? value : null;
}

export interface PanelLayout {
  readonly visible: boolean;
  readonly order: number;
  readonly side: WorkspacePanelSide;
}

export interface CardLayout {
  readonly panelId: string;
  readonly visible: boolean;
  readonly order: number;
  readonly expanded: boolean;
  readonly widthSpan?: number;
  readonly heightSpan?: number;
}

export interface WorkspaceBoardLayout {
  readonly panels: Readonly<Record<string, PanelLayout>>;
  readonly cards: Readonly<Record<string, CardLayout>>;
}

export function createEmptyWorkspaceBoardLayout(): WorkspaceBoardLayout {
  return { panels: {}, cards: {} };
}

export function withPanel(
  board: WorkspaceBoardLayout,
  panelId: string,
  layout: PanelLayout,
): WorkspaceBoardLayout {
  return { panels: { ...board.panels, [panelId]: layout }, cards: board.cards };
}

export function withCard(
  board: WorkspaceBoardLayout,
  cardId: string,
  layout: CardLayout,
): WorkspaceBoardLayout {
  return { panels: board.panels, cards: { ...board.cards, [cardId]: layout } };
}

export function placePanel(
  board: WorkspaceBoardLayout,
  options: {
    readonly panelId: string;
    readonly side: WorkspacePanelSide;
    readonly siblingIds: readonly string[];
    readonly insertIndex: number;
  },
): WorkspaceBoardLayout {
  const ordered = [...options.siblingIds];
  const idx = Math.min(Math.max(0, options.insertIndex), ordered.length);
  ordered.splice(idx, 0, options.panelId);
  const panels: Record<string, PanelLayout> = { ...board.panels };
  for (let i = 0; i < ordered.length; i++) {
    const id = ordered[i];
    const current = panels[id];
    panels[id] = current
      ? { ...current, order: i, side: options.side, visible: true }
      : { visible: true, order: i, side: options.side };
  }
  return { panels, cards: board.cards };
}

export function placeCard(
  board: WorkspaceBoardLayout,
  options: {
    readonly cardId: string;
    readonly panelId: string;
    readonly siblingCardIds: readonly string[];
    readonly insertIndex: number;
    readonly fallbackFor: (cardId: string) => CardLayout;
  },
): WorkspaceBoardLayout {
  const ordered = [...options.siblingCardIds];
  const idx = Math.min(Math.max(0, options.insertIndex), ordered.length);
  ordered.splice(idx, 0, options.cardId);
  const cards: Record<string, CardLayout> = { ...board.cards };
  for (let i = 0; i < ordered.length; i++) {
    const id = ordered[i];
    const existing = cards[id] ?? options.fallbackFor(id);
    cards[id] = { ...existing, order: i, panelId: options.panelId, visible: true };
  }
  return { panels: board.panels, cards };
}

export function moveCard(
  board: WorkspaceBoardLayout,
  cardId: string,
  direction: number,
  orderedCardIds: readonly string[],
): WorkspaceBoardLayout | null {
  const currentIndex = orderedCardIds.indexOf(cardId);
  if (currentIndex < 0) return null;
  const destIndex = currentIndex + direction;
  if (destIndex < 0 || destIndex >= orderedCardIds.length) return null;
  const next = [...orderedCardIds];
  const tmp = next[currentIndex];
  next[currentIndex] = next[destIndex];
  next[destIndex] = tmp;
  const cards: Record<string, CardLayout> = { ...board.cards };
  for (let i = 0; i < next.length; i++) {
    const id = next[i];
    const existing = cards[id] ?? { panelId: "", visible: true, order: 0, expanded: true };
    cards[id] = { ...existing, order: i };
  }
  return { panels: board.panels, cards };
}

export function setCardVisible(
  board: WorkspaceBoardLayout,
  cardId: string,
  panelId: string,
  order: number,
  visible: boolean,
): WorkspaceBoardLayout {
  const existing = board.cards[cardId] ?? { panelId, visible, order, expanded: true };
  return withCard(board, cardId, { ...existing, visible, panelId, order });
}

export function setCardExpanded(
  board: WorkspaceBoardLayout,
  cardId: string,
  panelId: string,
  order: number,
  expanded: boolean,
): WorkspaceBoardLayout {
  const existing = board.cards[cardId] ?? { panelId, visible: true, order, expanded };
  return withCard(board, cardId, { ...existing, expanded });
}

export function resizeCard(
  board: WorkspaceBoardLayout,
  cardId: string,
  panelId: string,
  order: number,
  widthSpan: number,
  heightSpan: number,
): WorkspaceBoardLayout {
  const existing = board.cards[cardId] ?? { panelId, visible: true, order, expanded: true };
  return withCard(board, cardId, { ...existing, widthSpan, heightSpan });
}

export function workspaceBoardLayoutToJson(board: WorkspaceBoardLayout): Record<string, unknown> {
  const panels: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(board.panels)) {
    panels[key] = { visible: value.visible, order: value.order, side: value.side };
  }
  const cards: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(board.cards)) {
    cards[key] = {
      panelId: value.panelId,
      visible: value.visible,
      order: value.order,
      expanded: value.expanded,
      ...(value.widthSpan !== undefined ? { widthSpan: value.widthSpan } : {}),
      ...(value.heightSpan !== undefined ? { heightSpan: value.heightSpan } : {}),
    };
  }
  return { panels, cards };
}

export function workspaceBoardLayoutFromJson(json: Record<string, unknown>): WorkspaceBoardLayout {
  const panels: Record<string, PanelLayout> = {};
  const rawPanels = json.panels;
  if (rawPanels && typeof rawPanels === "object" && !Array.isArray(rawPanels)) {
    for (const [key, value] of Object.entries(rawPanels as Record<string, unknown>)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const rec = value as Record<string, unknown>;
      const side = parseWorkspacePanelSide(rec.side);
      if (typeof rec.visible !== "boolean" || typeof rec.order !== "number" || !side) continue;
      panels[key] = { visible: rec.visible, order: rec.order, side };
    }
  }
  const cards: Record<string, CardLayout> = {};
  const rawCards = json.cards;
  if (rawCards && typeof rawCards === "object" && !Array.isArray(rawCards)) {
    for (const [key, value] of Object.entries(rawCards as Record<string, unknown>)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const rec = value as Record<string, unknown>;
      if (
        typeof rec.panelId !== "string" ||
        typeof rec.visible !== "boolean" ||
        typeof rec.order !== "number"
      ) {
        continue;
      }
      cards[key] = {
        panelId: rec.panelId,
        visible: rec.visible,
        order: rec.order,
        expanded: typeof rec.expanded === "boolean" ? rec.expanded : true,
        ...(typeof rec.widthSpan === "number" ? { widthSpan: rec.widthSpan } : {}),
        ...(typeof rec.heightSpan === "number" ? { heightSpan: rec.heightSpan } : {}),
      };
    }
  }
  return { panels, cards };
}

export function sortByOrder(
  ids: readonly string[],
  orderOf: (id: string) => number,
): string[] {
  return [...ids].sort((a, b) => {
    const byOrder = orderOf(a) - orderOf(b);
    return byOrder !== 0 ? byOrder : a.localeCompare(b);
  });
}
