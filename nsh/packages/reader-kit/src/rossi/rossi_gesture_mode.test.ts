import { describe, expect, test } from "bun:test";
import {
  canTransitionGestureMode,
  createGestureModeCoordinator,
  parseGestureMode,
  syncReaderGestureMode,
} from "./rossi_gesture_mode";
import { hitTestRadialSlot, type OperationBindingBridge } from "./rossi_operation_binding";

describe("rossi_gesture_mode", () => {
  test("parseGestureMode handles valid and invalid names", () => {
    expect(parseGestureMode("idle")).toBe("idle");
    expect(parseGestureMode(" LOUPE ")).toBe("loupe");
    expect(parseGestureMode("Radial")).toBe("radial");
    expect(parseGestureMode("pan")).toBe("pan");
    expect(parseGestureMode("pinch")).toBe("pinch");
    expect(parseGestureMode("unknown")).toBeNull();
  });

  test("canTransitionGestureMode enforces mutual exclusion via idle", () => {
    expect(canTransitionGestureMode("idle", "loupe")).toBe(true);
    expect(canTransitionGestureMode("loupe", "loupe")).toBe(true);
    expect(canTransitionGestureMode("loupe", "idle")).toBe(true);

    expect(canTransitionGestureMode("loupe", "pan")).toBe(false);
    expect(canTransitionGestureMode("loupe", "pinch")).toBe(false);
    expect(canTransitionGestureMode("loupe", "radial")).toBe(false);
    expect(canTransitionGestureMode("radial", "loupe")).toBe(false);
    expect(canTransitionGestureMode("pan", "pinch")).toBe(false);
  });

  test("syncReaderGestureMode prefers setGestureMode, falls back to snake_case and dispatch", () => {
    const calls: string[] = [];

    const camel = syncReaderGestureMode(
      {
        setGestureMode(mode) {
          calls.push(`camel:${mode}`);
          return "ok";
        },
        set_gesture_mode(mode) {
          calls.push(`snake:${mode}`);
          return "ok";
        },
      },
      "loupe",
    );
    expect(camel).toEqual({ ok: true, mode: "loupe", via: "setGestureMode" });
    expect(calls).toEqual(["camel:loupe"]);

    const snake = syncReaderGestureMode(
      {
        set_gesture_mode(mode) {
          calls.push(`snake:${mode}`);
          return mode === "radial" ? "ok" : "rejected";
        },
      },
      "radial",
    );
    expect(snake).toEqual({ ok: true, mode: "radial", via: "set_gesture_mode" });

    const dispatched: string[] = [];
    const viaDispatch = syncReaderGestureMode(
      {
        dispatch(eventJson) {
          dispatched.push(eventJson);
          return JSON.stringify({ ok: true, changed: true, revision: 2, session: 1 });
        },
      },
      "pan",
    );
    expect(viaDispatch).toEqual({ ok: true, mode: "pan", via: "dispatch" });
    expect(JSON.parse(dispatched[0])).toEqual({ type: "set_gesture_mode", mode: "pan" });

    const missing = syncReaderGestureMode({}, "idle");
    expect(missing.ok).toBe(false);
    expect(missing.via).toBe("none");
  });

  test("createGestureModeCoordinator releases through idle when switching active modes", () => {
    const log: string[] = [];
    const coord = createGestureModeCoordinator({
      setGestureMode(mode) {
        log.push(mode);
        return "ok";
      },
    });

    expect(coord.current()).toBe("idle");
    expect(coord.syncOverlay(true, false).ok).toBe(true);
    expect(coord.current()).toBe("loupe");

    // Idempotent call does not emit duplicate native transition.
    coord.syncOverlay(true, false);
    expect(log).toEqual(["loupe"]);

    // Switching directly from loupe to radial releases idle first.
    coord.syncOverlay(true, true);
    expect(coord.current()).toBe("radial");
    expect(log).toEqual(["loupe", "idle", "radial"]);

    // Closing radial falls back to loupe via idle.
    coord.syncOverlay(true, false);
    expect(coord.current()).toBe("loupe");
    expect(log).toEqual(["loupe", "idle", "radial", "idle", "loupe"]);

    // Closing both returns to idle.
    coord.syncOverlay(false, false);
    expect(coord.current()).toBe("idle");
    expect(log).toEqual(["loupe", "idle", "radial", "idle", "loupe", "idle"]);
  });

  test("syncReaderGestureMode reports Rust arbitration errors without crashing", () => {
    const res = syncReaderGestureMode(
      {
        setGestureMode() {
          return "gesture_mode_conflict: active=Loupe requested=Pan";
        },
      },
      "pan",
    );
    expect(res).toEqual({
      ok: false,
      mode: "pan",
      via: "setGestureMode",
      error: "gesture_mode_conflict: active=Loupe requested=Pan",
    });

    const thrown = syncReaderGestureMode(
      {
        dispatch() {
          throw new Error("bridge_down");
        },
      },
      "loupe",
    );
    expect(thrown.ok).toBe(false);
    expect(thrown.error).toBe("bridge_down");
  });
});

describe("hitTestRadialSlot", () => {
  const mockBridge = (response: string): OperationBindingBridge => ({
    actionCatalog: () => "{}",
    defaultConfig: () => "{}",
    presetBindings: () => "{}",
    resolveNineGridCell: () => "{}",
    resolveInput: () => "{}",
    checkConflicts: () => "{}",
    validateAndMigrateBundle: () => "{}",
    radialLayout: () => "{}",
    radialHitTest: () => response,
  });

  test("returns hit sector coordinates from Rust bridge", () => {
    const hit = hitTestRadialSlot(
      mockBridge(JSON.stringify({ ok: true, data: { hit: { level: 0, index: 3 } } })),
      "{}",
      42,
      -18,
    );
    expect(hit).toEqual({ level: 0, index: 3 });
  });

  test("returns null for non-finite coordinates, miss, or malformed JSON", () => {
    const bridge = mockBridge(JSON.stringify({ ok: true, data: { hit: { level: 0, index: 1 } } }));
    expect(hitTestRadialSlot(bridge, "{}", Number.NaN, 10)).toBeNull();
    expect(hitTestRadialSlot(bridge, "{}", 10, Number.POSITIVE_INFINITY)).toBeNull();
    expect(
      hitTestRadialSlot(mockBridge(JSON.stringify({ ok: true, data: { hit: null } })), "{}", 0, 0),
    ).toBeNull();
    expect(hitTestRadialSlot(mockBridge("not-json"), "{}", 10, 10)).toBeNull();
  });
});
