import { cleanup, context, signal } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { configureVenireLayoutSpring, useVenireMotion } from "../../packages/venire-ui/src/components/expressive";
import { dispatchRpc } from "./ptiloBackend";
import {
  placementFromJson, placementToJson,
  type BoardPort, type BoardProjection, type VenireWidgetPlacement,
} from "../../packages/venire-ui/src/components/widget_board";

export interface BoardTransport {
  read(): Promise<unknown>;
  write(document: unknown): Promise<void>;
}

export const freyaBoards: BoardTransport = {
  async read() {
    const result = await dispatchRpc<{json: string}>("sync.widget_boards.export");
    if (typeof result?.json !== "string") throw new Error("Invalid widget board export");
    return JSON.parse(result.json);
  },
  async write(document) {
    const result = await dispatchRpc<{widgetBoardCount: number}>("sync.widget_boards.import", {
      json: JSON.stringify(document),
    });
    if (typeof result?.widgetBoardCount !== "number") throw new Error("Missing widget board acknowledgement");
  },
};

export const BoardProfile = context<BoardTransport>(freyaBoards);

// Flutter's API replaces the whole document. Serialize the read/merge/write
// pairs across all pages, including when a page unmounts during an import.
let io: Promise<void> = Promise.resolve();
function enqueue(work: () => Promise<void>, failed: (reason: unknown) => void) {
  io = io.then(work).catch(failed);
}

export function useWidgetBoard(
  key: string, defaults: readonly VenireWidgetPlacement[], transport: BoardTransport = BoardProfile(),
) {
  const motion = useVenireMotion();
  const view = signal<BoardProjection | null>(null);
  const error = signal<string | null>(null);
  let disposed = false;
  cleanup(() => { disposed = true; });

  function request(command: Record<string, unknown>) {
    const result = JSON.parse(StateFacade.widgetBoard(JSON.stringify({ key, ...command })));
    if (result.error) throw new Error(result.error);
    return result;
  }

  function project(command: Record<string, unknown>) {
    const result = request(command);
    const { board, narrow, wide } = result;
    if (!Array.isArray(board?.items) || !Array.isArray(narrow) || !Array.isArray(wide)) {
      throw new Error("Invalid widget board projection");
    }
    if (command.op !== "open" && result.changed) {
      configureVenireLayoutSpring("surfaceCard", motion().tier, motion().systemReducedMotion);
    }
    view.set({ ...board, items: board.items.map(placementFromJson), narrow, wide });
    return result.changed;
  }

  function fail(reason: unknown) {
    if (!disposed) error.set(reason instanceof Error ? reason.message : String(reason));
  }
  function open() {
    enqueue(async () => {
      const document = await transport.read();
      if (disposed) return;
      const builtin = ["discover", "me", "search", "following", "stats"].includes(key);
      project({ op: "open", document, defaults: builtin ? undefined : defaults.map(placementToJson) });
      error.set(null);
    }, fail);
  }
  function save() {
    enqueue(async () => {
      const document = await transport.read();
      await transport.write(request({ op: "merge", document }));
      if (!disposed) error.set(null);
    }, fail);
  }
  const dispatch: BoardPort["dispatch"] = (event) => {
    if (!view()) return;
    try {
      if (project("item" in event ? { ...event, item: placementToJson(event.item) } : event)) save();
    } catch (err) { fail(err); }
  };
  open();
  return { view, dispatch, error, retry: () => view() ? save() : open() };
}
