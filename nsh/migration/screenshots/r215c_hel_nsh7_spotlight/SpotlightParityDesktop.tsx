import { mount, signal, Text, View } from "nsh";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  evalArticleHoverLift,
  PtiloSpotlightArticleCard,
  type PtiloSpotlightArticleData,
} from "../../../packages/venire-ui/src/components/tag_article_cards";

import work1 from "./assets/work_1.png";
import coverMain from "./assets/cover_main.png";

const KEYFRAME_MS = [0, 80, 160, 240] as const;

const ARTICLE_PRIMARY: PtiloSpotlightArticleData = {
  id: "art-pixivision-1",
  title: "轻盈飘落的纯白——雪之插画特辑——",
  categoryLabel: "插画",
  publishDate: "2026-12-27T10:00:00Z",
  thumbnail: work1,
};

const ARTICLE_SECONDARY: PtiloSpotlightArticleData = {
  id: "art-pixivision-2",
  title: "满满的可爱元素♡ -粉色主题插画特辑-",
  categoryLabel: "插画",
  publishDate: "2026-12-27T08:30:00Z",
  thumbnail: coverMain,
};

function SpotlightDesktopStage(props: {
  readonly isDark: () => boolean;
  readonly preset: () => "ptiloSage" | "energy";
  readonly onToggleTheme: () => void;
  readonly onTogglePreset: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const motionStep = signal(-1);

  const hoverP = () => {
    const idx = motionStep();
    if (idx >= 0) return evalArticleHoverLift(KEYFRAME_MS[idx], 180);
    return 0;
  };

  return (
    <View
      testID="spotlight-desktop-root"
      style={{
        width: 1920,
        height: 1209,
        padding: 32,
        backgroundColor: theme().colors.surface,
        flexDirection: "column",
        rowGap: 24,
      }}
    >
      {/* Hidden test-driver controls */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          flexDirection: "row",
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel={props.isDark() ? "theme:dark" : "theme:light"}
          onPress={props.onToggleTheme}
        >
          <Text>{props.isDark() ? "theme:dark" : "theme:light"}</Text>
        </View>
        <View
          role="button"
          testID="toggle-preset"
          accessibilityLabel={
            props.preset() === "ptiloSage" ? "preset:expressive" : "preset:energy"
          }
          onPress={props.onTogglePreset}
        >
          <Text>
            {props.preset() === "ptiloSage" ? "preset:expressive" : "preset:energy"}
          </Text>
        </View>
        <View
          role="button"
          testID="step-motion"
          accessibilityLabel="步进悬停动画关键帧"
          onPress={() =>
            motionStep.update((idx) =>
              idx + 1 >= KEYFRAME_MS.length ? -1 : idx + 1,
            )
          }
        >
          <Text>step-motion</Text>
        </View>
      </View>

      <Text
        style={{
          fontSize: 18,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        PIXIVISION 特辑（NSH-7 PtiloSpotlightArticleCard 真实导入验收）
      </Text>

      <View
        style={{
          padding: 20,
          borderRadius: 24,
          backgroundColor: theme().colors.surfaceContainerLow,
          flexDirection: "row",
          columnGap: 16,
          alignSelf: "flex-start",
        }}
      >
        <PtiloSpotlightArticleCard
          testID="spotlight-card-primary"
          article={ARTICLE_PRIMARY}
          width={248}
          isDark={props.isDark}
        />
        <PtiloSpotlightArticleCard
          testID="spotlight-card-secondary"
          article={ARTICLE_SECONDARY}
          width={248}
          isDark={props.isDark}
          hoverProgress={hoverP}
        />
      </View>
    </View>
  );
}

export function SpotlightParityDesktop() {
  const isDark = signal(true);
  const preset = signal<"ptiloSage" | "energy">("ptiloSage");

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <SpotlightDesktopStage
        isDark={isDark}
        preset={preset}
        onToggleTheme={() => isDark.update((v) => !v)}
        onTogglePreset={() =>
          preset.update((p) => (p === "ptiloSage" ? "energy" : "ptiloSage"))
        }
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(SpotlightParityDesktop);
