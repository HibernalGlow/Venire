/**
 * Thin TypeScript adapter for Rust `ReaderGestureMode` arbitration (`NSH-72`).
 *
 * Mirrors `nsh/workbench/ext/venire-reader/src/reader_core.rs::ReaderGestureMode`
 * so the TSX shell never invents parallel gesture arbitration state: all active
 * modes (`pan`, `pinch`, `loupe`, `radial`) are mutually exclusive and must
 * release through `"idle"` before switching to another active mode.
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero reactive signals.
 */

export type ReaderGestureMode = "idle" | "pan" | "pinch" | "loupe" | "radial";

export const READER_GESTURE_MODES: readonly ReaderGestureMode[] = [
  "idle",
  "pan",
  "pinch",
  "loupe",
  "radial",
];

export interface ReaderGestureBridge {
  readonly setGestureMode?: (mode: string) => string;
  readonly set_gesture_mode?: (mode: string) => string;
  readonly dispatch?: (eventJson: string) => string;
}

export interface GestureModeSyncResult {
  readonly ok: boolean;
  readonly mode: ReaderGestureMode;
  readonly via: "setGestureMode" | "set_gesture_mode" | "dispatch" | "none";
  readonly error?: string;
}

export function parseGestureMode(raw: string): ReaderGestureMode | null {
  switch (raw.trim().toLowerCase()) {
    case "idle":
      return "idle";
    case "pan":
      return "pan";
    case "pinch":
      return "pinch";
    case "loupe":
      return "loupe";
    case "radial":
      return "radial";
    default:
      return null;
  }
}

/**
 * Matches Rust `ReaderGestureMode::can_transition_to`:
 * - Idempotent transitions (`from === to`) are allowed.
 * - Entering `"idle"` from any mode is always allowed.
 * - Entering any active mode is only allowed from `"idle"`.
 */
export function canTransitionGestureMode(
  from: ReaderGestureMode,
  to: ReaderGestureMode,
): boolean {
  return from === to || to === "idle" || from === "idle";
}

/**
 * Forwards a single gesture mode transition to the native `Reader` facade.
 * Prefers `setGestureMode`, then snake_case `set_gesture_mode`, then Crux
 * `dispatch({ type: "set_gesture_mode", mode })`.
 */
export function syncReaderGestureMode(
  reader: ReaderGestureBridge | null | undefined,
  mode: ReaderGestureMode,
): GestureModeSyncResult {
  if (!reader) {
    return { ok: false, mode, via: "none", error: "reader_bridge_unavailable" };
  }
  try {
    if (typeof reader.setGestureMode === "function") {
      const res = reader.setGestureMode(mode);
      return res === "ok"
        ? { ok: true, mode, via: "setGestureMode" }
        : { ok: false, mode, via: "setGestureMode", error: res };
    }
    if (typeof reader.set_gesture_mode === "function") {
      const res = reader.set_gesture_mode(mode);
      return res === "ok"
        ? { ok: true, mode, via: "set_gesture_mode" }
        : { ok: false, mode, via: "set_gesture_mode", error: res };
    }
    if (typeof reader.dispatch === "function") {
      const raw = reader.dispatch(JSON.stringify({ type: "set_gesture_mode", mode }));
      const parsed = JSON.parse(raw) as { ok?: boolean; error?: string | null };
      if (parsed?.ok === true) {
        return { ok: true, mode, via: "dispatch" };
      }
      return {
        ok: false,
        mode,
        via: "dispatch",
        error: parsed?.error ?? "dispatch_rejected",
      };
    }
  } catch (err) {
    return {
      ok: false,
      mode,
      via: "none",
      error: err instanceof Error ? err.message : String(err),
    };
  }
  return { ok: false, mode, via: "none", error: "set_gesture_mode_unavailable" };
}

/**
 * Coordinates gesture mode transitions against the native Rust `Reader` lock.
 * When switching directly between two active modes (e.g. `loupe` -> `radial`),
 * releases `"idle"` first so Rust's mutually exclusive arbitration succeeds.
 */
export function createGestureModeCoordinator(
  reader: ReaderGestureBridge | null | undefined,
  initial: ReaderGestureMode = "idle",
) {
  let current: ReaderGestureMode = initial;

  const set = (next: ReaderGestureMode): GestureModeSyncResult => {
    if (current === next) {
      return { ok: true, mode: current, via: "none" };
    }
    if (!canTransitionGestureMode(current, next)) {
      syncReaderGestureMode(reader, "idle");
      current = "idle";
    }
    const res = syncReaderGestureMode(reader, next);
    if (res.ok || res.via === "none") {
      current = next;
    }
    return res;
  };

  return {
    current: () => current,
    set,
    release: () => set("idle"),
    syncOverlay: (loupeOpen: boolean, radialOpen: boolean): GestureModeSyncResult => {
      if (radialOpen) return set("radial");
      if (loupeOpen) return set("loupe");
      return set("idle");
    },
  };
}
