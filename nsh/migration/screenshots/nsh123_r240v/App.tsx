import { mount, signal, Text, View } from "nsh";
import {
  VenireTitleBarDragArea,
  VenireTrafficLightsSpacer,
  VenireWindowChromeMetrics,
  VenireWindowChromeScope,
  type TitlebarGestureBridge,
} from "../../../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";

function createDemoBridge(): TitlebarGestureBridge {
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
      sessions.set(id, { claimedPressId: null, lastTap: null, actionCount: 0, revision: 0 });
      return id;
    },
    dispose(handle: number) {
      sessions.delete(handle);
    },
    dispatch(handle: number, raw: string) {
      const s = sessions.get(handle);
      if (!s) return "";
      const ev = JSON.parse(raw) as {
        op: string;
        press_id: number;
        x: number;
        y: number;
        time_ms: number;
        primary: boolean;
        region: "title_bar" | "tab_strip" | "content" | "control";
        double_tap_enabled: boolean;
      };
      if (ev.op !== "direct_press" || !ev.primary || s.claimedPressId === ev.press_id) return "";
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
      }
      s.revision += 1;
      return JSON.stringify({
        revision: s.revision,
        data: {
          claimed_press_id: s.claimedPressId,
          awaiting_second_tap: s.lastTap !== null,
          last_tap_time_ms: s.lastTap ? s.lastTap.timeMs : null,
          action,
          action_count: s.actionCount,
        },
      });
    },
  };
}

function Harness() {
  const bridge = createDemoBridge();
  const handle = bridge.create();
  const zoomCount = signal(0);
  const lastEvent = signal("ready");

  return (
    <VenireWindowChromeScope
      style="fused"
      topInset={VenireWindowChromeMetrics.titleBarHeight}
      trafficLightsArea={VenireWindowChromeMetrics.trafficLightsArea}
      gestureBridge={bridge}
      gestureHandle={handle}
    >
      <View style={{ flex: 1, backgroundColor: "#14161A", flexDirection: "column" }}>
        <VenireTrafficLightsSpacer height={32} platform="macos">
          <VenireTitleBarDragArea
            platform="macos"
            region="title_bar"
            onDoubleTap={() => {
              zoomCount.set(zoomCount() + 1);
              lastEvent.set("titlebar_double_click");
            }}
          >
            <View
              style={{
                height: 32,
                width: "100%",
                paddingLeft: 84,
                paddingRight: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#1D2026",
              }}
            >
              <Text style={{ color: "#E6E8ED", fontSize: 13 }}>
                Skwir Titlebar (NSH-123)
              </Text>
              <Text style={{ color: "#9AA2B1", fontSize: 12 }}>
                {`zooms=${zoomCount()} · ${lastEvent()}`}
              </Text>
            </View>
          </VenireTitleBarDragArea>
        </VenireTrafficLightsSpacer>
      </View>
    </VenireWindowChromeScope>
  );
}

mount(Harness);
