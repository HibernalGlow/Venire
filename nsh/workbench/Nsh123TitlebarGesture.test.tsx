import { describe, expect, test } from "nsh/test";
import {
  dispatchTitlebarPress,
  type TitlebarGestureBridge,
  type TitlebarGestureSnapshot,
} from "../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";

/**
 * Deterministic test double matching the Rust Crux
 * `venire_state_core::domain::titlebar_gesture` wire contract.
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

describe("NSH-123 VenireTitleBarDragArea Rust Core bridge contract", () => {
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

  test("tab_strip, content, control, and doubleTapEnabled=false block ancestor zoom", () => {
    const bridge = createContractBridge();
    const handle = bridge.create();

    for (const [idx, region] of (["tab_strip", "content", "control"] as const).entries()) {
      const id = 10 + idx;
      const first = dispatchTitlebarPress({
        bridge,
        handle,
        pressId: id,
        x: 60,
        y: 14,
        timeMs: idx * 50,
        region,
      });
      expect(first?.data.action).toBe("keep_click");
      const outer = dispatchTitlebarPress({
        bridge,
        handle,
        pressId: id,
        x: 60,
        y: 14,
        timeMs: idx * 50,
        region: "title_bar",
      });
      expect(outer).toBeNull();
    }

    const disabled = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 20,
      x: 60,
      y: 14,
      timeMs: 250,
      region: "title_bar",
      doubleTapEnabled: false,
    });
    expect(disabled?.data.action).toBe("keep_click");
    bridge.dispose(handle);
  });

  test("enforces 300ms timeout and 18px spatial slop boundaries", () => {
    const bridge = createContractBridge();
    const handle = bridge.create();

    dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 1,
      x: 10,
      y: 10,
      timeMs: 0,
      region: "title_bar",
    });
    const tooFar = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 2,
      x: 29,
      y: 10,
      timeMs: 100,
      region: "title_bar",
    });
    expect(tooFar?.data.action).toBe("move");

    const tooLate = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 3,
      x: 29,
      y: 10,
      timeMs: 401,
      region: "title_bar",
    });
    expect(tooLate?.data.action).toBe("move");

    const exact = dispatchTitlebarPress({
      bridge,
      handle,
      pressId: 4,
      x: 47,
      y: 10,
      timeMs: 701,
      region: "title_bar",
    });
    expect(exact?.data.action).toBe("double_click");
    expect(exact?.data.action_count).toBe(1);
    bridge.dispose(handle);
  });
});
