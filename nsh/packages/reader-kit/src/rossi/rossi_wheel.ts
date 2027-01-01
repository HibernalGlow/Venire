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

const DEFAULT_THRESHOLD = 24;
const DEFAULT_INTERVAL_MS = 280;
const DEFAULT_REVERSE_MS = 120;
const GESTURE_GAP_MS = 90;

// JS fallback matching core/venire_state_core/src/domain/reader_wheel.rs when
// an older host binary predates OperationBinding.acceptWheelPage.
function createFallbackWheelGate(now: () => number) {
  let activeSession = 0;
  let accumulated = 0;
  let lastSampleAt = 0;
  let lastTurnAt = 0;
  let lastTurnDir = 0;

  return (
    session: number,
    delta: number,
    lines: boolean,
    threshold: number,
    intervalMs: number,
    reverseMs: number,
  ): boolean => {
    if (!Number.isFinite(delta) || delta === 0) return false;
    const t = now();
    if (session !== activeSession) {
      activeSession = session;
      accumulated = 0;
      lastSampleAt = 0;
      lastTurnAt = 0;
      lastTurnDir = 0;
    }
    const dir = delta > 0 ? 1 : -1;
    const effThreshold = threshold > 0 ? threshold : DEFAULT_THRESHOLD;
    const effInterval = intervalMs > 0 ? intervalMs : DEFAULT_INTERVAL_MS;
    const effReverse = reverseMs > 0 ? reverseMs : DEFAULT_REVERSE_MS;
    const cooldown = lastTurnDir === dir ? effInterval : effReverse;

    if (lines) {
      accumulated = 0;
      lastSampleAt = t;
      if (lastTurnAt > 0 && t - lastTurnAt < cooldown) return false;
      lastTurnAt = t;
      lastTurnDir = dir;
      return true;
    }

    if (lastSampleAt > 0 && t - lastSampleAt >= GESTURE_GAP_MS) {
      accumulated = 0;
    }
    if (accumulated !== 0 && Math.sign(accumulated) !== dir) {
      accumulated = 0;
    }
    accumulated += delta;
    lastSampleAt = t;
    if (Math.abs(accumulated) < effThreshold) return false;
    accumulated = 0;
    if (lastTurnAt > 0 && t - lastTurnAt < cooldown) return false;
    lastTurnAt = t;
    lastTurnDir = dir;
    return true;
  };
}

// Bindings are immutable snapshots. Cache only the last lookup, so a trackpad
// burst doesn't serialize and parse the entire binding table for each sample.
export function createWheelDispatcher(now: () => number = Date.now) {
  let last: {
    bridge: OperationBindingBridge;
    bindings: readonly OperationBindingEntry[];
    key: string;
    match: ResolvedBindingMatch;
  } | undefined;
  const fallbackGate = createFallbackWheelGate(now);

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
    if (match.pageTurn) {
      const signed = match.pageTurn === "next" ? distance : -distance;
      const lines = event.deltaMode === "lines";
      const accepted = typeof bridge.acceptWheelPage === "function"
        ? bridge.acceptWheelPage(
          session, signed, lines,
          paging?.threshold ?? 0, paging?.intervalMs ?? 0, paging?.reverseMs ?? 0,
        )
        : fallbackGate(
          session, signed, lines,
          paging?.threshold ?? 0, paging?.intervalMs ?? 0, paging?.reverseMs ?? 0,
        );
      if (!accepted) return false;
    }
    return dispatchResolvedAction(match, handlers());
  };
}
