import { mount, signal, Text, View } from "nsh";
import {
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_DURATIONS,
  VenireMotionScope,
  evaluateVenireSpringCurve,
  resolveVenireMotionSpec,
} from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSegmentedBar,
  sampleSegmentedMotionProgress,
} from "../../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import { PtiloBookmarkHeartButton } from "../../../packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton";
import { evalBookmarkHeartScale } from "../../../packages/venire-ui/src/components/cards/PtiloCardMotion";
import { VenireGlobalCarousel } from "../../../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";

const KEYFRAMES = [0, 40, 80, 120, 200, 300] as const;

export default function Nsh68MotionFilmstripStage() {
  const frameIdx = signal(0);
  const reduced = signal(false);

  const tMs = () => KEYFRAMES[frameIdx()] ?? 0;
  const spec = () => resolveVenireMotionSpec("navTab", reduced() ? "off" : "rich", reduced());
  const segProgress = () =>
    sampleSegmentedMotionProgress(
      tMs(),
      VENIRE_MOTION_DURATIONS.defaultEffects,
      VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness,
      VENIRE_CRITICAL_SPRINGS.defaultSpatial.damping,
      spec(),
    );
  const heartScale = () =>
    evalBookmarkHeartScale(
      tMs(),
      resolveVenireMotionSpec("surfaceCard", reduced() ? "off" : "rich", reduced()),
    );
  const sidebarProgress = () =>
    reduced()
      ? (tMs() > 0 ? 1 : 0)
      : evaluateVenireSpringCurve(
          VENIRE_CRITICAL_SPRINGS.defaultSpatial,
          Math.min(1, tMs() / VENIRE_MOTION_DURATIONS.sidebarTransition),
        );
  const barWidth = () => Math.round(64 + (220 - 64) * sidebarProgress());

  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
      <VenireMotionScope tier={reduced() ? "off" : "rich"}>
        <View
          class="w-full h-full flex-col p-[14px] gap-[12px]"
          style={{ backgroundColor: "#11140E" }}
        >
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px] font-bold" style={{ color: "#E2E4DB" }}>
              {`NSH-68 Keyframe t=${tMs()}ms`}
            </Text>
            <View class="flex-row items-center gap-[6px]">
              <View
                role="button"
                testID="next-frame"
                accessibilityLabel="下一关键帧"
                onPress={() => frameIdx.set((frameIdx() + 1) % KEYFRAMES.length)}
                style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: "#282C24" }}
              >
                <Text class="text-[10px]" style={{ color: "#A3D38D" }}>
                  {`seg=${segProgress().toFixed(2)} rail=${barWidth()}px`}
                </Text>
              </View>
              <View
                role="button"
                testID="toggle-reduced"
                accessibilityLabel="切换减弱动效"
                onPress={() => reduced.set(!reduced())}
                style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: "#275019" }}
              >
                <Text class="text-[10px]" style={{ color: "#BEEFA7" }}>
                  {reduced() ? "reduced=ON" : "tier=rich"}
                </Text>
              </View>
            </View>
          </View>

          <VenireSegmentedBar
            options={[
              { value: "discover", label: "发现", glyph: "hub", family: "green" },
              { value: "ranking", label: "排行", glyph: "list", family: "yellow" },
              { value: "search", label: "搜索", glyph: "search", family: "blue" },
            ]}
            selected={() => (tMs() > 0 ? "ranking" : "discover")}
            onChanged={() => {}}
            isDark={() => true}
            themeMode={() => "calm_m3e"}
            animatedIndexOverride={segProgress}
            reducedMotion={reduced}
          />

          <View class="flex-row items-center gap-[12px]">
            <View
              style={{
                width: barWidth(),
                height: 32,
                borderRadius: 16,
                backgroundColor: "#275019",
                justifyContent: "center",
                paddingHorizontal: 12,
              }}
            >
              <Text class="text-[11px] font-semibold" style={{ color: "#BEEFA7" }}>
                {`Sidebar ${barWidth()}px`}
              </Text>
            </View>
            <PtiloBookmarkHeartButton
              bookmarked={() => tMs() > 0}
              onToggle={() => {}}
              scaleOverride={heartScale}
              reducedMotion={reduced}
            />
          </View>

          <VenireGlobalCarousel
            items={[
              { id: "k1", title: `t=${tMs()}ms · mediaStage`, subtitle: "critically-damped zero-overshoot", badge: "M3E" },
              { id: "k2", title: "Next Slide", subtitle: "slowSpatial · 300ms" },
            ]}
            aspectHeight={116}
            showArrows={false}
            reducedMotion={reduced}
          />
        </View>
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

mount(Nsh68MotionFilmstripStage);
