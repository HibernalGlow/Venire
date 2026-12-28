/**
 * Pure placement mutations, stacking slot builder, and undo/redo edit history
 * for `VenireWidgetBoard`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_widget_grid/lib/src/venire_widget_board.dart`
 * - `flutter/packages/venire_undo` (`VenireEditHistory`)
 */

import { assignUniqueRandomShapeTokens, VENIRE_RANDOM_SHAPE_TOKEN } from "../expressive";
import {
  clampWidgetSpan,
  updatePlacement,
  WIDGET_SPANS,
  widgetSpanEquals,
  type VenireWidgetPlacement,
  type WidgetSpan,
} from "./widget_contract";

export const DEFAULT_WIDGET_CYCLE_SPANS: readonly WidgetSpan[] = [
  WIDGET_SPANS.compact1x1,
  WIDGET_SPANS.wide2x1,
  WIDGET_SPANS.medium2x2,
  WIDGET_SPANS.full4x1,
  WIDGET_SPANS.expanded4x2,
];

export interface BoardSlot {
  readonly slotId: string;
  readonly members: readonly VenireWidgetPlacement[];
  readonly groupId?: string;
  readonly leader: VenireWidgetPlacement;
  readonly isStacked: boolean;
}

/** Groups visible placements sharing the same `groupId` (when count > 1) into stacked slots. */
export function buildBoardSlots(visible: readonly VenireWidgetPlacement[]): BoardSlot[] {
  const buckets = new Map<string, VenireWidgetPlacement[]>();
  for (const p of visible) {
    if (p.groupId && p.groupId.length > 0) {
      const list = buckets.get(p.groupId);
      if (list) list.push(p);
      else buckets.set(p.groupId, [p]);
    }
  }
  const consumed = new Set<string>();
  const slots: BoardSlot[] = [];
  for (const p of visible) {
    if (p.groupId && p.groupId.length > 0) {
      const members = buckets.get(p.groupId) ?? [];
      if (members.length > 1) {
        if (!consumed.has(p.groupId)) {
          consumed.add(p.groupId);
          slots.push({
            slotId: members[0].id,
            members: [...members],
            groupId: p.groupId,
            leader: members[0],
            isStacked: true,
          });
        }
        continue;
      }
    }
    slots.push({
      slotId: p.id,
      members: [p],
      leader: p,
      isStacked: false,
    });
  }
  return slots;
}

/** Clears dangling `groupId` values left on singleton members after unstack/remove. */
export function cleanupSingletonGroups(
  list: readonly VenireWidgetPlacement[],
): VenireWidgetPlacement[] {
  const counts = new Map<string, number>();
  for (const p of list) {
    if (p.groupId && p.groupId.length > 0) {
      counts.set(p.groupId, (counts.get(p.groupId) ?? 0) + 1);
    }
  }
  return list.map((p) => {
    if (p.groupId && (counts.get(p.groupId) ?? 0) <= 1) {
      return updatePlacement(p, { clearGroupId: true });
    }
    return p;
  });
}

export function isDynamicWidgetId(id: string): boolean {
  return id.startsWith("setting:") || id === "settings:recent" || id === "settings:frequent";
}

/** Assigns non-repeating random M3E shape tokens across all board widgets. */
export function assignUniqueRandomShapes(
  placements: readonly VenireWidgetPlacement[],
  seed: number,
): VenireWidgetPlacement[] {
  const tokens = assignUniqueRandomShapeTokens(
    placements.map((p) => p.id),
    seed,
  );
  return placements.map((p) =>
    updatePlacement(p, { shapeToken: tokens[p.id] ?? VENIRE_RANDOM_SHAPE_TOKEN }),
  );
}

export function cycleWidgetSpan(
  placements: readonly VenireWidgetPlacement[],
  id: string,
  cycleSpans: readonly WidgetSpan[] = DEFAULT_WIDGET_CYCLE_SPANS,
): VenireWidgetPlacement[] {
  if (cycleSpans.length === 0) return [...placements];
  return placements.map((p) => {
    if (p.id !== id) return p;
    const idx = cycleSpans.findIndex((s) => widgetSpanEquals(s, p.span));
    const nextSpan = cycleSpans[(idx + 1) % cycleSpans.length];
    return updatePlacement(p, { span: nextSpan, clearCustomHeight: true });
  });
}

export function updateSinglePlacement(
  placements: readonly VenireWidgetPlacement[],
  updated: VenireWidgetPlacement,
): VenireWidgetPlacement[] {
  const gid = updated.groupId;
  return placements.map((p) => {
    if (p.id === updated.id) return updated;
    if (gid && gid.length > 0 && p.groupId === gid) {
      return updatePlacement(p, {
        span: updated.span,
        customHeightDp: updated.customHeightDp,
        clearCustomHeight: updated.customHeightDp === undefined,
      });
    }
    return p;
  });
}

export function moveWidgetPlacement(
  placements: readonly VenireWidgetPlacement[],
  id: string,
  delta: number,
): VenireWidgetPlacement[] {
  const list = [...placements];
  const idx = list.findIndex((p) => p.id === id);
  if (idx === -1) return list;
  const target = Math.min(list.length - 1, Math.max(0, idx + delta));
  if (target === idx) return list;
  const [item] = list.splice(idx, 1);
  list.splice(target, 0, item);
  return list;
}

export function stackWidgets(
  placements: readonly VenireWidgetPlacement[],
  sourceId: string,
  targetId: string,
): VenireWidgetPlacement[] {
  if (sourceId === targetId) return [...placements];
  const target = placements.find((p) => p.id === targetId);
  if (!target) return [...placements];
  const groupId =
    target.groupId && target.groupId.length > 0 ? target.groupId : `stack_${targetId}`;
  const next = placements.map((p) => {
    if (p.id === targetId) return updatePlacement(p, { groupId });
    if (p.id === sourceId) {
      return updatePlacement(p, {
        groupId,
        span: target.span,
        customHeightDp: target.customHeightDp,
        clearCustomHeight: target.customHeightDp === undefined,
      });
    }
    return p;
  });
  return cleanupSingletonGroups(next);
}

export function unstackWidget(
  placements: readonly VenireWidgetPlacement[],
  id: string,
): VenireWidgetPlacement[] {
  return cleanupSingletonGroups(
    placements.map((p) => (p.id === id ? updatePlacement(p, { clearGroupId: true }) : p)),
  );
}

export function removeWidgetPlacement(
  placements: readonly VenireWidgetPlacement[],
  id: string,
  deletePlacement = false,
): VenireWidgetPlacement[] {
  if (deletePlacement || isDynamicWidgetId(id)) {
    return cleanupSingletonGroups(placements.filter((p) => p.id !== id));
  }
  return cleanupSingletonGroups(
    placements.map((p) =>
      p.id === id ? updatePlacement(p, { visible: false, clearGroupId: true }) : p,
    ),
  );
}

export function restoreWidgetPlacement(
  placements: readonly VenireWidgetPlacement[],
  id: string,
): VenireWidgetPlacement[] {
  return placements.map((p) => (p.id === id ? updatePlacement(p, { visible: true }) : p));
}

export function resizeWidgetPlacement(
  placements: readonly VenireWidgetPlacement[],
  slotId: string,
  widthSpan: number,
  heightSpan: number,
  maxHeightSpan = 6,
  slots?: readonly BoardSlot[],
): VenireWidgetPlacement[] {
  const slot = slots?.find((s) => s.slotId === slotId);
  const memberIds = new Set<string>(slot ? slot.members.map((m) => m.id) : [slotId]);
  const nextSpan = clampWidgetSpan({ cols: widthSpan, rows: heightSpan }, 4, maxHeightSpan);
  return placements.map((p) =>
    memberIds.has(p.id) ? updatePlacement(p, { span: nextSpan, clearCustomHeight: true }) : p,
  );
}

export function resizeWidgetPlacementFree(
  placements: readonly VenireWidgetPlacement[],
  slotId: string,
  widthSpan: number,
  heightSpan: number,
  heightDp: number,
  stackNavReserveHeight = 36,
  maxHeightSpan = 6,
  slots?: readonly BoardSlot[],
): VenireWidgetPlacement[] {
  const slot = slots?.find((s) => s.slotId === slotId);
  const memberIds = new Set<string>(slot ? slot.members.map((m) => m.id) : [slotId]);
  const nextSpan = clampWidgetSpan({ cols: widthSpan, rows: heightSpan }, 4, maxHeightSpan);
  const adjusted = slot?.isStacked ? heightDp - stackNavReserveHeight : heightDp;
  const contentHeightDp = Math.min(720, Math.max(96, adjusted));
  return placements.map((p) =>
    memberIds.has(p.id)
      ? updatePlacement(p, { span: nextSpan, customHeightDp: contentHeightDp })
      : p,
  );
}

export function reorderPlacementsFromSlotIds(
  placements: readonly VenireWidgetPlacement[],
  orderedSlotIds: readonly string[],
  slots: readonly BoardSlot[],
): VenireWidgetPlacement[] {
  const slotById = new Map(slots.map((s) => [s.slotId, s]));
  const orderedIds: string[] = [];
  for (const slotId of orderedSlotIds) {
    const slot = slotById.get(slotId);
    if (slot) {
      for (const m of slot.members) orderedIds.push(m.id);
    } else {
      orderedIds.push(slotId);
    }
  }
  const byId = new Map(placements.map((p) => [p.id, p]));
  const seen = new Set(orderedIds);
  const next: VenireWidgetPlacement[] = [];
  for (const id of orderedIds) {
    const found = byId.get(id);
    if (found) next.push(found);
  }
  for (const p of placements) {
    if (!seen.has(p.id)) next.push(p);
  }
  return next;
}

/** Bounded snapshot undo/redo stack (max 40 snapshots). */
export class BoardEditHistory<T> {
  private readonly maxSnapshots: number;
  private undoStack: T[] = [];
  private redoStack: T[] = [];

  constructor(maxSnapshots = 40) {
    this.maxSnapshots = Math.max(1, maxSnapshots);
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  get size(): number {
    return this.undoStack.length;
  }

  push(before: T): void {
    this.undoStack.push(before);
    if (this.undoStack.length > this.maxSnapshots) {
      this.undoStack.splice(0, this.undoStack.length - this.maxSnapshots);
    }
    this.redoStack = [];
  }

  undo(current: T): T | undefined {
    const prev = this.undoStack.pop();
    if (prev === undefined) return undefined;
    this.redoStack.push(current);
    return prev;
  }

  redo(current: T): T | undefined {
    const next = this.redoStack.pop();
    if (next === undefined) return undefined;
    this.undoStack.push(current);
    return next;
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }
}
