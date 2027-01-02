import { EMPTY_VENIRE_VIEW_MODEL } from "../../../workbench/src/stateContracts/initial";
import {
  DEFAULT_FOLLOWING_WIDGET_PLACEMENTS,
  DEFAULT_SEARCH_WIDGET_PLACEMENTS,
  placementToJson,
} from "../../../packages/venire-ui/src/components/widget_board";

const emptyBoard = {
  items: [],
  version: 1,
};

function packLinear(items: readonly Record<string, unknown>[], maxCols: number) {
  let row = 0;
  let col = 0;
  return items.map((item, idx) => {
    const span = item.span as { cols?: number; rows?: number } | undefined;
    const rawCols = Number(span?.cols ?? maxCols);
    const colSpan = Math.max(1, Math.min(maxCols, rawCols));
    const rowSpan = Math.max(1, Number(span?.rows ?? 1));
    if (col + colSpan > maxCols) {
      row += 1;
      col = 0;
    }
    const rect = { col, row, colSpan, rowSpan, members: [idx] };
    col += colSpan;
    if (col >= maxCols) {
      row += 1;
      col = 0;
    }
    return rect;
  });
}

export const StateFacade = {
  dispatch: (_eventJson: string) =>
    JSON.stringify({ ok: true, changed: false, revision: 1, effects: [] }),
  subscribe: (_sinceRevision: number) =>
    JSON.stringify({ revision: 1, changed: false }),
  subscribeDelta: (_cursor: string) =>
    JSON.stringify({
      kind: "snapshot",
      cursor: "mock-v1",
      revision: 1,
      snapshot: EMPTY_VENIRE_VIEW_MODEL,
    }),
  getDomain: (key: string) =>
    JSON.stringify({
      revision: 1,
      data: {
        [key]: (EMPTY_VENIRE_VIEW_MODEL.data as Record<string, unknown>)[key] ?? {},
      },
    }),
  getViewModel: () => JSON.stringify(EMPTY_VENIRE_VIEW_MODEL),
  execute: async (commandJson: string) => {
    let kind = "unknown";
    try {
      kind = (JSON.parse(commandJson) as { kind?: string }).kind ?? "unknown";
    } catch {
      // ignore
    }
    return JSON.stringify({ ok: true, command: kind, revision: 1, effects: [] });
  },
  rossiQuery: (_requestJson: string) => JSON.stringify({ ok: true, items: [] }),
  widgetBoard: (commandJson: string) => {
    try {
      const cmd = JSON.parse(commandJson) as {
        op?: string;
        key?: string;
        defaults?: Record<string, unknown>[];
        document?: Record<string, unknown>;
      };
      if (cmd.op === "merge") {
        return JSON.stringify(cmd.document ?? { boards: {} });
      }
      const builtinItems =
        cmd.key === "search"
          ? (DEFAULT_SEARCH_WIDGET_PLACEMENTS.map(placementToJson) as Record<string, unknown>[])
          : cmd.key === "following"
            ? (DEFAULT_FOLLOWING_WIDGET_PLACEMENTS.map(placementToJson) as Record<string, unknown>[])
            : [];
      const items =
        Array.isArray(cmd.defaults) && cmd.defaults.length > 0 ? cmd.defaults : builtinItems;
      return JSON.stringify({
        changed: false,
        board: { ...emptyBoard, items },
        narrow: packLinear(items, 2),
        wide: packLinear(items, 4),
      });
    } catch {
      return JSON.stringify({
        changed: false,
        board: emptyBoard,
        narrow: [],
        wide: [],
      });
    }
  },
  snapshot: () => JSON.stringify({ ok: true, revision: 1, data: {} }),
  readSlice: () => JSON.stringify({ ok: true, revision: 1, data: {} }),
  subscribeLegacy: () => () => {},
};
