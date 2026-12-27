/**
 * Isolated Ptilo Tag Cluster & Spotlight Article Cards 1:1 parity & motion
 * harness (`540×380`).
 * - Top row: `PtiloHotTagClusterCard` (3-tile collage + single cover)
 * - Bottom row: `PtiloSpotlightArticleCard` (resting + hover lift)
 */

import { mount, signal, Text, View } from "nsh";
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

function TagArticleCardsShowcase() {
  const isDark = signal(true);
  const motionStep = signal(-1);

  const rightHoverP = () => {
    const idx = motionStep();
    if (idx >= 0) return evalArticleHoverLift(KEYFRAME_MS[idx], 180);
    return 0;
  };

  return (
    <View
      testID="tag-article-root"
      style={{
        width: 540,
        height: 380,
        padding: 16,
        backgroundColor: isDark() ? "#111317" : "#FFFFFF",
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
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="step-motion"
          onPress={() =>
            motionStep.update((idx) =>
              idx + 1 >= KEYFRAME_MS.length ? -1 : idx + 1,
            )
          }
        >
          <Text>step-motion</Text>
        </View>
      </View>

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
          isDark={isDark}
        />
        <PtiloHotTagClusterCard
          testID="tag-cluster-single"
          zh="薄暮光影"
          jp="トワイライト"
          previews={[tagTileA]}
          accentFamily="green"
          width={248}
          height={124}
          isDark={isDark}
        />
      </View>

      {/* Bottom Row: Spotlight Article Cards (248px each, 12px gap) */}
      <View style={{ flexDirection: "row", columnGap: 12 }}>
        <PtiloSpotlightArticleCard
          testID="article-card-left"
          article={ARTICLE_LEFT}
          width={248}
          isDark={isDark}
        />
        <PtiloSpotlightArticleCard
          testID="article-card-right"
          article={ARTICLE_RIGHT}
          width={248}
          isDark={isDark}
          hoverProgress={rightHoverP}
        />
      </View>
    </View>
  );
}

mount(TagArticleCardsShowcase);
