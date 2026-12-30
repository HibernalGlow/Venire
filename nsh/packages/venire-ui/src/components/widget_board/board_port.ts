import type { VenireWidgetPlacement } from "./widget_contract";

export type BoardCommand =
  | { op: "undo" | "redo" | "reset" }
  | { op: "move"; id: string; delta: number }
  | { op: "drop" | "stack"; id: string; target: string }
  | { op: "remove" | "restore" | "unstack"; id: string }
  | { op: "shuffle"; tokens: readonly string[]; seed: number }
  | { op: "update" | "add"; item: VenireWidgetPlacement };

export interface PackedSlot {
  members: number[];
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}
export interface BoardProjection {
  items: readonly VenireWidgetPlacement[];
  undo: number;
  redo: number;
  narrow: readonly PackedSlot[];
  wide: readonly PackedSlot[];
}
export interface BoardPort {
  view: () => BoardProjection | null;
  dispatch: (event: BoardCommand) => void;
}
