import {
  dispatchResolvedAction,
  resolveBindingForInput,
  wheelEventToInputDescriptor,
  type OperationBindingBridge,
  type OperationBindingEntry,
  type ReaderBindingActionHandlers,
  type ReadingDirection,
  type ResolvedBindingMatch,
} from "./rossi_operation_binding";

export interface WheelPaging {
  readonly threshold: number;
  readonly intervalMs: number;
  readonly reverseMs: number;
}

export interface WheelPagingControls {
  readonly defaults: WheelPaging;
  readonly min: WheelPaging;
  readonly max: WheelPaging;
}

type WheelInput = Parameters<typeof wheelEventToInputDescriptor>[0] & {
  readonly deltaMode?: "points" | "lines";
};

// Bindings are immutable snapshots. Cache only the last lookup, so a trackpad
// burst doesn't serialize and parse the entire binding table for each sample.
export function createWheelDispatcher() {
  let last: {
    bridge: OperationBindingBridge;
    bindings: readonly OperationBindingEntry[];
    key: string;
    match: ResolvedBindingMatch;
  } | undefined;

  return (
    event: WheelInput,
    session: number,
    bridge: OperationBindingBridge | null,
    bindings: readonly OperationBindingEntry[],
    contexts: readonly string[],
    readingDirection: ReadingDirection,
    invert: boolean | undefined,
    paging: WheelPaging | undefined,
    handlers: () => ReaderBindingActionHandlers,
  ): boolean => {
    if (!session || !bridge || !bindings.length) return false;
    const distance = Math.max(Math.abs(event.delta?.x ?? 0), Math.abs(event.delta?.y ?? 0));
    if (!Number.isFinite(distance) || !distance) return false;
    const input = wheelEventToInputDescriptor(event, invert);
    if (!input) return false;
    const modifiers = Number(input.ctrl) | Number(input.alt) << 1 | Number(input.shift) << 2 | Number(input.meta) << 3;
    const key = `${input.direction}:${modifiers}:${readingDirection}:${contexts.join(",")}`;
    if (!last || last.bridge !== bridge || last.bindings !== bindings || last.key !== key) {
      const match = resolveBindingForInput(bridge, bindings, input, contexts, readingDirection);
      last = { bridge, bindings, key, match };
    }
    const match = last.match;
    // Rust resolves physical left/right, inverted and custom mappings first.
    if (match.pageTurn && !bridge.acceptWheelPage?.(
      session, match.pageTurn === "next" ? distance : -distance, event.deltaMode === "lines",
      paging?.threshold ?? 0, paging?.intervalMs ?? 0, paging?.reverseMs ?? 0,
    )) return false;
    return dispatchResolvedAction(match, handlers());
  };
}
