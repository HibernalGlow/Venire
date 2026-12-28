/**
 * Isolated Ptilo Tag Cluster & Spotlight Article Cards 1:1 parity & motion
 * harness (`540×380`).
 * - Wrapped with `VenireExpressiveThemeProvider` (no hardcoded surface hex)
 * - Supports Dark / Light / Energy / Expressive (`ptiloSage`) theme switching
 * - Supports Normal / Empty / Error state switching with `nsh-m3` recovery cards
 * - Top row: `PtiloHotTagClusterCard` (3-tile collage + single cover)
 * - Bottom row: `PtiloSpotlightArticleCard` (resting + hover lift)
 */

import { mount, signal, Text, View } from "nsh";
import { Button, Card, Shape } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  evalArticleHoverLift,
  PtiloHotTagClusterCard,
  PtiloSpotlightArticleCard,
  type PtiloSpotlightArticleData,
} from "../packages/venire-ui/src/components/tag_article_cards";

import artworkCoverMain from "./FeedCardsShowcase_cover_main.png";
import tagTileA from "./FeedCardsShowcase_tag_a.png";
import tagTileB from "./FeedCardsShowcase_tag_b.png";
import tagTileC from "./FeedCardsShowcase_tag_c.png";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;
type ShowcaseViewState = "normal" | "empty" | "error";

const ARTICLE_LEFT: PtiloSpotlightArticleData = {
  id: "art-1",
  title: "晨光里的色彩层次：如何用冷暖对比营造通透空气感",
  categoryLabel: "精选特辑",
  publishDate: "2026-12-20T10:00:00Z",
  thumbnail: artworkCoverMain,
};

const ARTICLE_RIGHT: PtiloSpotlightArticleData = {
  id: "art-2",
  title: "星海与薄暮：广角插画的构图节奏解析",
  categoryLabel: "画师访谈",
  publishDate: "2026-12-24T08:30:00Z",
  thumbnail: artworkCoverMain,
};

function TagArticleCardsStage(props: {
  readonly isDark: () => boolean;
  readonly preset: () => "energy" | "ptiloSage";
  readonly onToggleTheme: () => void;
  readonly onTogglePreset: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const motionStep = signal(-1);
  const viewState = signal<ShowcaseViewState>("normal");

  const rightHoverP = () => {
    const idx = motionStep();
    if (idx >= 0) return evalArticleHoverLift(KEYFRAME_MS[idx], 180);
    return 0;
  };

  const cycleState = () => {
    viewState.update((s) =>
      s === "normal" ? "empty" : s === "empty" ? "error" : "normal",
    );
  };

  const stateLabel = () => `state:${viewState()}`;
  const presetLabel = () =>
    props.preset() === "energy" ? "preset:energy" : "preset:expressive";

  return (
    <View
      testID="tag-article-root"
      style={{
        width: 540,
        height: 380,
        padding: 16,
        backgroundColor: theme().colors.surface,
        flexDirection: "column",
        rowGap: 16,
      }}
    >
      {/* Invisible test-driver strip */}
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
          accessibilityLabel={presetLabel()}
          onPress={props.onTogglePreset}
        >
          <Text>{presetLabel()}</Text>
        </View>
        <View
          role="button"
          testID="cycle-state"
          accessibilityLabel={stateLabel()}
          onPress={cycleState}
        >
          <Text>{stateLabel()}</Text>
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

      {() => {
        const s = viewState();
        if (s === "empty") {
          return (
            <Card
              testID="tag-article-empty-card"
              variant="filled"
              style={{
                flex: 1,
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                rowGap: 14,
                padding: 24,
              }}
            >
              <Shape
                shape="cookie12Sided"
                size={64}
                containerColor="secondaryContainer"
              />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: theme().colors.onSurface,
                }}
              >
                暂无热门标签与特辑
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: theme().colors.onSurfaceVariant,
                }}
              >
                当前频道还没有可展示的标签聚合或专栏文章
              </Text>
              <Button
                testID="tag-article-empty-refresh-btn"
                variant="filled"
                accessibilityLabel="刷新热门标签与特辑推荐"
                onPress={() => viewState.set("normal")}
              >
                刷新推荐
              </Button>
            </Card>
          );
        }

        if (s === "error") {
          return (
            <Card
              testID="tag-article-error-card"
              variant="filled"
              style={{
                flex: 1,
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                rowGap: 14,
                padding: 24,
              }}
            >
              <Shape
                shape="burst"
                size={64}
                containerColor="errorContainer"
              />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: theme().colors.error,
                }}
              >
                特辑加载失败
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: theme().colors.onSurfaceVariant,
                }}
              >
                数据拉取异常，请检查网络后重试
              </Text>
              <Button
                testID="tag-article-error-retry-btn"
                variant="tonal"
                accessibilityLabel="重试加载特辑"
                onPress={() => viewState.set("normal")}
              >
                重试
              </Button>
            </Card>
          );
        }

        return (
          <View style={{ flexDirection: "column", rowGap: 16 }}>
            {/* Top Row: Hot Tag Cluster Cards (248×124 each, 12px gap) */}
            <View style={{ flexDirection: "row", columnGap: 12 }}>
              <PtiloHotTagClusterCard
                testID="tag-cluster-collage"
                zh="星海幻境"
                jp="星海ファンタジー"
                previews={[tagTileA, tagTileB, tagTileC]}
                accentFamily="blue"
                width={248}
                height={124}
                isDark={props.isDark}
              />
              <PtiloHotTagClusterCard
                testID="tag-cluster-single"
                zh="薄暮光影"
                jp="トワイライト"
                previews={[tagTileA]}
                accentFamily="green"
                width={248}
                height={124}
                isDark={props.isDark}
              />
            </View>

            {/* Bottom Row: Spotlight Article Cards (248px each, 12px gap) */}
            <View style={{ flexDirection: "row", columnGap: 12 }}>
              <PtiloSpotlightArticleCard
                testID="article-card-left"
                article={ARTICLE_LEFT}
                width={248}
                isDark={props.isDark}
              />
              <PtiloSpotlightArticleCard
                testID="article-card-right"
                article={ARTICLE_RIGHT}
                width={248}
                isDark={props.isDark}
                hoverProgress={rightHoverP}
              />
            </View>
          </View>
        );
      }}
    </View>
  );
}

function TagArticleCardsShowcase() {
  const isDark = signal(true);
  const preset = signal<"energy" | "ptiloSage">("energy");

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <TagArticleCardsStage
        isDark={isDark}
        preset={preset}
        onToggleTheme={() => isDark.update((v) => !v)}
        onTogglePreset={() =>
          preset.update((p) => (p === "energy" ? "ptiloSage" : "energy"))
        }
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(TagArticleCardsShowcase);
