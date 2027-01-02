import { signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive";
import { PtiloDetailUgoiraPlayerLayout } from "../../../packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player";
import { PtiloAiCompareViewer } from "../../../packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer";

const DESKTOP_SAMPLE_URL =
  "file:///Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-ugoira.png";
const MOBILE_SAMPLE_URL =
  "file:///Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-ugoira.png";

const SAMPLE_FRAMES = [
  { file: "000000.jpg", delay: 80 },
  { file: "000001.jpg", delay: 80 },
  { file: "000002.jpg", delay: 100 },
  { file: "000003.jpg", delay: 80 },
  { file: "000004.jpg", delay: 120 },
  { file: "000005.jpg", delay: 80 },
];

export function Nsh73DesktopParityApp() {
  const isDark = signal(true);
  const preset = signal<"ptiloSage" | "energy">("ptiloSage");
  const overlayMode = signal(false);

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        style={{
          flex: 1,
          padding: 24,
          gap: 16,
          backgroundColor: isDark() ? "#11140E" : "#F8FAF1",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              fontSize: 20,
              fontWeight: "800",
              color: isDark() ? "#E2E4DB" : "#191D17",
            }}
          >
            {`NSH-73 Ptilo Media Parity · ${preset()} · ${isDark() ? "Dark" : "Light"}`}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View
              testID="toggle-theme"
              role="button"
              accessibilityLabel="切换深浅主题"
              onPress={() => isDark.set(!isDark())}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: isDark() ? "#275019" : "#BEEFA7",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: isDark() ? "#BEEFA7" : "#082100",
                }}
              >
                {isDark() ? "切换浅色" : "切换深色"}
              </Text>
            </View>
            <View
              testID="toggle-preset"
              role="button"
              accessibilityLabel="切换主题预设"
              onPress={() =>
                preset.set(preset() === "ptiloSage" ? "energy" : "ptiloSage")
              }
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: isDark() ? "#282C24" : "#E6E9E0",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: isDark() ? "#E2E4DB" : "#191D17",
                }}
              >
                {preset()}
              </Text>
            </View>
            <View
              testID="toggle-overlay"
              role="button"
              accessibilityLabel="切换动图控制栏布局"
              onPress={() => overlayMode.set(!overlayMode())}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: isDark() ? "#282C24" : "#E6E9E0",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: isDark() ? "#E2E4DB" : "#191D17",
                }}
              >
                {overlayMode() ? "控制栏: 叠加" : "控制栏: 下方"}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flex: 1, flexDirection: "row", gap: 20 }}>
          <View style={{ flex: 1, gap: 10 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: isDark() ? "#C3C8BB" : "#43493E",
              }}
            >
              Ugoira Player（可控帧动画播放器）
            </Text>
            <PtiloDetailUgoiraPlayerLayout
              illustId={12345678}
              gifPath={DESKTOP_SAMPLE_URL}
              frames={SAMPLE_FRAMES}
              initialPlaying={false}
              initialFrame={1}
              initialSpeed={1}
              overlay={overlayMode()}
            />
          </View>

          <View style={{ flex: 1, gap: 10 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: isDark() ? "#C3C8BB" : "#43493E",
              }}
            >
              AI Compare Viewer（双图分界拖动对比器）
            </Text>
            <PtiloAiCompareViewer
              title="Shaft Ugoira Frame"
              taskLabel="Real-ESRGAN 4×"
              originalUrl={DESKTOP_SAMPLE_URL}
              enhancedUrl={DESKTOP_SAMPLE_URL}
              initialSplit={0.5}
              onClose={() => {}}
            />
          </View>
        </View>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export function Nsh73MobileParityApp() {
  const isDark = signal(true);
  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        style={{
          flex: 1,
          padding: 16,
          gap: 14,
          backgroundColor: isDark() ? "#11140E" : "#F8FAF1",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: isDark() ? "#E2E4DB" : "#191D17",
            }}
          >
            {`NSH-73 Mobile · ${isDark() ? "Dark" : "Light"}`}
          </Text>
          <View
            testID="toggle-theme"
            role="button"
            accessibilityLabel="切换深浅主题"
            onPress={() => isDark.set(!isDark())}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: isDark() ? "#275019" : "#BEEFA7",
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: isDark() ? "#BEEFA7" : "#082100",
              }}
            >
              {isDark() ? "浅色" : "深色"}
            </Text>
          </View>
        </View>

        <PtiloDetailUgoiraPlayerLayout
          illustId={12345678}
          gifPath={MOBILE_SAMPLE_URL}
          frames={SAMPLE_FRAMES}
          initialPlaying={false}
          initialFrame={0}
          initialSpeed={1}
          overlay={false}
        />

        <PtiloAiCompareViewer
          title="Shaft Ugoira"
          taskLabel="4×"
          originalUrl={MOBILE_SAMPLE_URL}
          enhancedUrl={MOBILE_SAMPLE_URL}
          initialSplit={0.5}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export default Nsh73DesktopParityApp;
