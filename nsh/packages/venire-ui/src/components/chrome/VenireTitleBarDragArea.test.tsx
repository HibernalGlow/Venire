import { describe, expect, test } from "nsh/testing";
import {
  dispatchTitlebarPress,
  type TitlebarGestureBridge,
  type TitlebarGestureSnapshot,
} from "./venire_window_chrome_parity";

/**
 * Deterministic in-memory test double matching the Rust Crux
 * `venire_state_core::domain::titlebar_gesture` wire contract so we can verify
 * TSX dispatch, `press_id` deduplication, region claiming, timeout (300 ms),
 * and spatial slop (18 px) without duplicating production state in TSX.
 */
function createContractBridge(): TitlebarGestureBridge {
  let nextHandle = 1;
  const sessions = new Map<
    number,
    {
      claimedPressId: number | null;
      lastTap: { x: number; y: number; timeMs: number } | null;
      actionCount: number;
      revision: number;
    }
  >();

  return {
    create() {
      const id = nextHandle++;
      sessions.set(id, {
        claimedPressId: null,
        lastTap: null,
        actionCount: 0,
        revision: 0,
      });
      return id;
    },
    dispose(handle: number) {
      sessions.delete(handle);
    },
    dispatch(handle: number, requestJson: string): string {
      const s = sessions.get(handle);
      if (!s) return "";
      const ev = JSON.parse(requestJson) as {
        op: string;
        press_id: number;
        x: number;
        y: number;
        time_ms: number;
        primary: boolean;
        region: "title_bar" | "tab_strip" | "content" | "control";
        double_tap_enabled: boolean;
      };
      if (ev.op !== "direct_press" || !ev.primary) return "";
      if (s.claimedPressId === ev.press_id) return "";
      s.claimedPressId = ev.press_id;

      let action: "move" | "double_click" | "keep_click" = "keep_click";
      if (ev.region === "title_bar" && ev.double_tap_enabled) {
        const prev = s.lastTap;
        const dt = prev ? ev.time_ms - prev.timeMs : Infinity;
        const dist = prev ? Math.hypot(ev.x - prev.x, ev.y - prev.y) : Infinity;
        if (prev && dt >= 0 && dt <= 300 && dist <= 18) {
          s.lastTap = null;
          s.actionCount += 1;
          action = "double_click";
        } else {
          s.lastTap = { x: ev.x, y: ev.y, timeMs: ev.time_ms };
          action = "move";
        }
      } else {
        s.lastTap = null;
        action = "keep_click";
      }

      s.revision += 1;
      const snap: TitlebarGestureSnapshot = {
        revision: s.revision,
        data: {
          claimed_press_id: s.claimedPressId,
          awaiting_second_tap: s.lastTap !== null,
          last_tap_time_ms: s.lastTap ? s.lastTap.timeMs : null,
          action,
          action_count: s.actionCount,
        },
      };
      return JSON.stringify(snap);
    },
  };
}

describe("VenireTitleBarDragArea Rust Core bridge contract", () => {
  test("overlapping titlebar regions sharing press_id trigger double_click once", () => {
    const bridge = createContractBridge();
    const handle = bridge.create();

    const tap1 = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 1,
      x: 120,
      y: 16,
      timeMs: 1000,
      region: "title_bar",
    });
    expect(tap1?.data.action).toBe("move");

    const tap2First = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 2,
      x: 122,
      y: 16,
      timeMs: 1180,
      region: "title_bar",
    });
    const tap2Duplicate = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 2,
      x: 122,
      y: 16,
      timeMs: 1180,
      region: "title_bar",
    });
    expect(tap2First?.data.action).toBe("double_click");
    expect(tap2First?.data.action_count).toBe(1);
    expect(tap2Duplicate).toBeNull();

    // Third tap resets cleanly and never re-triggers zoom.
    const tap3 = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 3,
      x: 122,
      y: 16,
      timeMs: 1280,
      region: "title_bar",
    });
    expect(tap3?.data.action).toBe("move");
    bridge.dispose(handle);
  });

  test("tab_strip and doubleTapEnabled=false block ancestor title_bar zoom", () => {
    const bridge = createContractBridge();
    const handle = bridge.create();

    const strip = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 10,
      x: 60,
      y: 14,
      timeMs: 0,
      region: "tab_strip",
    });
    expect(strip?.data.action).toBe("keep_click");
    const outer = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 10,
      x: 60,
      y: 14,
      timeMs: 0,
      region: "title_bar",
    });
    expect(outer).toBeNull();

    const disabled = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 11,
      x: 60,
      y: 14,
      timeMs: 120,
      region: "title_bar",
      doubleTapEnabled: false,
    });
    expect(disabled?.data.action).toBe("keep_click");
    bridge.dispose(handle);
  });
});
