/**
 * Isolated Ptilo Discover Feed Cards 1:1 parity & motion harness (`420×420`):
 * - Wrapped with `VenireExpressiveThemeProvider` (providing `nsh-m3` `ThemeProvider`)
 * - Row 1: `PtiloTrendingTagCard` (3-tile collage + single cover)
 * - Row 2: `PtiloOverlayArtworkCard` (resting badges R-18/GIF/4P + hover/bookmarked active)
 * - Supports Dark/Light switching and deterministic motion keyframe stepping (`t = 0..240ms`).
 */

import { mount, signal, Text, View } from "nsh";
import {
  evalBookmarkHeartScale,
  evalHoverLiftProgress,
  PtiloOverlayArtworkCard,
  PtiloTrendingTagCard,
  type PtiloOverlayArtworkData,
} from "../packages/venire-ui/src/components/cards";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";

import artworkCoverMain from "./FeedCardsShowcase_cover_main.png";
import tagTileA from "./FeedCardsShowcase_tag_a.png";
import tagTileB from "./FeedCardsShowcase_tag_b.png";
import tagTileC from "./FeedCardsShowcase_tag_c.png";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;

const ARTWORK_RESTING: PtiloOverlayArtworkData = {
  id: "art-101",
  title: "暮色海平线",
  artistName: "星野凛",
  artistRelation: "followed",
  bookmarkCount: 2840,
  cover: artworkCoverMain,
  pageCount: 4,
  isAnimatedGif: true,
  isR18: true,
  tags: [
    { name: "风景", kind: "favorite" },
    { name: "插画", kind: "normal" },
    { name: "光影", kind: "normal" },
  ],
  maxVisibleTags: 2,
};

const ARTWORK_ACTIVE: PtiloOverlayArtworkData = {
  id: "art-102",
  title: "晨曦云海",
  artistName: "苍羽",
  artistRelation: "neutral",
  bookmarkCount: 12500,
  cover: artworkCoverMain,
  rankBadge: 1,
  pageCount: 8,
  isAi: true,
  tags: [
    { name: "原创", kind: "favorite" },
    { name: "厚涂", kind: "normal" },
  ],
  maxVisibleTags: 2,
};

function FeedCardsStage(props: {
  readonly isDark: () => boolean;
  readonly onToggleTheme: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const leftBookmarked = signal(false);
  const rightBookmarked = signal(true);
  const rightHovered = signal(true);
  // -1 = static parity mode; 0..6 = keyframe filmstrip index into KEYFRAME_MS
  const motionStep = signal(-1);

  const motionElapsedMs = () => {
    const idx = motionStep();
    return idx >= 0 ? KEYFRAME_MS[idx] : -1;
  };

  const rightHoverP = () => {
    const t = motionElapsedMs();
    if (t >= 0) return evalHoverLiftProgress(t, 180);
    return rightHovered() ? 1 : 0;
  };

  const rightHeartScale = () => {
    const t = motionElapsedMs();
    if (t >= 0) return evalBookmarkHeartScale(t);
    return 1.0;
  };

  return (
    <View
      testID="feed-cards-root"
      style={{
        width: 420,
        height: 420,
        padding: 16,
        backgroundColor: theme().colors.surface,
        flexDirection: "column",
        rowGap: 16,
      }}
    >
      {/* Invisible 1px test-driver strip (zero visual footprint) */}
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
          testID="step-motion"
          onPress={() =>
            motionStep.update((idx) =>
              idx + 1 >= KEYFRAME_MS.length ? -1 : idx + 1,
            )
          }
        >
          <Text>step-motion</Text>
        </View>
        <View
          role="button"
          testID="toggle-hover"
          onPress={() => rightHovered.update((v) => !v)}
        >
          <Text>toggle-hover</Text>
        </View>
      </View>

      {/* Row 1: Trending Tag Cards (186×116 each, 16px gap) */}
      <View style={{ flexDirection: "row", columnGap: 16 }}>
        <PtiloTrendingTagCard
          testID="trending-tag-collage"
          zh="星海幻境"
          jp="星海ファンタジー"
          previews={[tagTileA, tagTileB, tagTileC]}
          accentFamily="blue"
          width={186}
          height={116}
          isDark={props.isDark}
          hoverProgress={() => 0}
        />
        <PtiloTrendingTagCard
          testID="trending-tag-single"
          zh="光影构图"
          jp="ライティング"
          previews={[tagTileA]}
          accentFamily="green"
          width={186}
          height={116}
          isDark={props.isDark}
          hoverProgress={rightHoverP}
        />
      </View>

      {/* Row 2: Overlay Artwork Cards (186×248 each, 16px gap) */}
      <View style={{ flexDirection: "row", columnGap: 16 }}>
        <PtiloOverlayArtworkCard
          testID="artwork-card-resting"
          artwork={ARTWORK_RESTING}
          bookmarked={leftBookmarked}
          onToggleBookmark={() => leftBookmarked.update((v) => !v)}
          width={186}
          height={248}
          isDark={props.isDark}
          hoverProgress={() => 0}
        />
        <PtiloOverlayArtworkCard
          testID="artwork-card-active"
          artwork={ARTWORK_ACTIVE}
          bookmarked={rightBookmarked}
          onToggleBookmark={() => rightBookmarked.update((v) => !v)}
          width={186}
          height={248}
          isDark={props.isDark}
          hoverProgress={rightHoverP}
          heartScaleOverride={rightHeartScale}
        />
      </View>
    </View>
  );
}

function FeedCardsShowcase() {
  const isDark = signal(true);

  return (
    <VenireExpressiveThemeProvider
      preset="energy"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <FeedCardsStage
        isDark={isDark}
        onToggleTheme={() => isDark.update((v) => !v)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(FeedCardsShowcase);
