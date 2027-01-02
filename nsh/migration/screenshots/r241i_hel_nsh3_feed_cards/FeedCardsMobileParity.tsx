import { mount, signal, Text, View } from "nsh";
import {
  PtiloOverlayArtworkCard,
  PtiloTrendingTagCard,
  type PtiloOverlayArtworkData,
} from "../../../packages/venire-ui/src/components/cards";

import artworkCoverMain from "./assets/FeedCardsShowcase_cover_main.png";
import tagTileA from "./assets/FeedCardsShowcase_tag_a.png";
import tagTileB from "./assets/FeedCardsShowcase_tag_b.png";
import tagTileC from "./assets/FeedCardsShowcase_tag_c.png";

const MOBILE_CARDS: PtiloOverlayArtworkData[] = [
  {
    id: "m-art-01",
    title: "暮色海平线",
    artistName: "星野凛",
    artistRelation: "followed",
    bookmarkCount: 2840,
    cover: artworkCoverMain,
    pageCount: 4,
    isAnimatedGif: true,
    isR18: false,
    tags: [
      { name: "风景", kind: "favorite" },
      { name: "插画", kind: "normal" },
    ],
    maxVisibleTags: 2,
  },
  {
    id: "m-art-02",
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
  },
  {
    id: "m-art-03",
    title: "雪国列车",
    artistName: "太郎酱",
    artistRelation: "neutral",
    bookmarkCount: 642,
    cover: tagTileB,
    pageCount: 7,
    isAi: true,
    tags: [{ name: "场景", kind: "normal" }],
    maxVisibleTags: 1,
  },
  {
    id: "m-art-04",
    title: "午后茶会",
    artistName: "白银城",
    artistRelation: "followed",
    bookmarkCount: 4320,
    cover: tagTileC,
    pageCount: 1,
    tags: [{ name: "角色", kind: "favorite" }],
    maxVisibleTags: 1,
  },
];

function FeedCardsMobileParity() {
  const isDark = signal(true);
  const bookmarked = signal<Record<string, boolean>>({
    "m-art-02": true,
  });

  const toggle = (id: string) => {
    bookmarked.update((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <View
      testID="feed-cards-mobile-root"
      style={{
        width: 585,
        height: 1209,
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 24,
        backgroundColor: isDark() ? "#111317" : "#FFFFFF",
        flexDirection: "column",
        rowGap: 18,
      }}
    >
      <Text
        style={{
          fontSize: 18,
          fontWeight: "600",
          color: isDark() ? "#E8ECE7" : "#1B1E1B",
        }}
      >
        热度标签
      </Text>

      <View style={{ flexDirection: "row", columnGap: 12 }}>
        <PtiloTrendingTagCard
          testID="mobile-tag-1"
          zh="星海幻境"
          jp="星海ファンタジー"
          previews={[tagTileA, tagTileB, tagTileC]}
          accentFamily="blue"
          width={176}
          height={118}
          isDark={isDark}
          hoverProgress={() => 0}
        />
        <PtiloTrendingTagCard
          testID="mobile-tag-2"
          zh="光影构图"
          jp="ライティング"
          previews={[tagTileB, tagTileC]}
          accentFamily="green"
          width={176}
          height={118}
          isDark={isDark}
          hoverProgress={() => 0}
        />
        <PtiloTrendingTagCard
          testID="mobile-tag-3"
          zh="白银幻想"
          jp="白銀の城"
          previews={[tagTileC]}
          accentFamily="yellow"
          width={176}
          height={118}
          isDark={isDark}
          hoverProgress={() => 0}
        />
      </View>

      <Text
        style={{
          fontSize: 18,
          fontWeight: "600",
          color: isDark() ? "#E8ECE7" : "#1B1E1B",
        }}
      >
        最新投稿
      </Text>

      <View style={{ flexDirection: "row", columnGap: 13 }}>
        <View style={{ flexDirection: "column", rowGap: 13 }}>
          <PtiloOverlayArtworkCard
            testID="mobile-card-01"
            artwork={MOBILE_CARDS[0]}
            bookmarked={() => !!bookmarked()["m-art-01"]}
            onToggleBookmark={() => toggle("m-art-01")}
            width={270}
            height={330}
            isDark={isDark}
            hoverProgress={() => 0}
            heartScaleOverride={() => 1.0}
          />
          <PtiloOverlayArtworkCard
            testID="mobile-card-03"
            artwork={MOBILE_CARDS[2]}
            bookmarked={() => !!bookmarked()["m-art-03"]}
            onToggleBookmark={() => toggle("m-art-03")}
            width={270}
            height={330}
            isDark={isDark}
            hoverProgress={() => 0}
            heartScaleOverride={() => 1.0}
          />
        </View>
        <View style={{ flexDirection: "column", rowGap: 13 }}>
          <PtiloOverlayArtworkCard
            testID="mobile-card-02"
            artwork={MOBILE_CARDS[1]}
            bookmarked={() => !!bookmarked()["m-art-02"]}
            onToggleBookmark={() => toggle("m-art-02")}
            width={270}
            height={330}
            isDark={isDark}
            hoverProgress={() => 0}
            heartScaleOverride={() => 1.0}
          />
          <PtiloOverlayArtworkCard
            testID="mobile-card-04"
            artwork={MOBILE_CARDS[3]}
            bookmarked={() => !!bookmarked()["m-art-04"]}
            onToggleBookmark={() => toggle("m-art-04")}
            width={270}
            height={330}
            isDark={isDark}
            hoverProgress={() => 0}
            heartScaleOverride={() => 1.0}
          />
        </View>
      </View>
    </View>
  );
}

mount(FeedCardsMobileParity);
