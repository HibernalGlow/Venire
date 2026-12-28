import { mount, signal, View } from "nsh";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../../../packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard";

import coverMain from "./assets/FeedCardsShowcase_cover_main.png";
import tagA from "./assets/FeedCardsShowcase_tag_a.png";
import tagB from "./assets/FeedCardsShowcase_tag_b.png";

const MULTI_PAGE_ART: PtiloOverlayArtworkData = {
  id: "peek-1",
  title: "多图轮播预览",
  artistName: "星野凛",
  artistRelation: "followed",
  bookmarkCount: 12500,
  cover: coverMain,
  pagePreviewUrls: [coverMain, tagA, tagB],
  pageCount: 3,
  isAnimatedGif: true,
  tags: [{ name: "风景", kind: "favorite" }, { name: "原创", kind: "normal" }],
};

const SINGLE_PAGE_NARROW_ART: PtiloOverlayArtworkData = {
  id: "narrow-1",
  title: "窄卡收藏隐藏",
  artistName: "苍羽",
  artistRelation: "neutral",
  bookmarkCount: 9876,
  cover: tagA,
  pageCount: 3,
  tags: [{ name: "插画", kind: "normal" }, { name: "厚涂", kind: "normal" }],
};

export function PtiloFeedParityHarness() {
  const isDark = signal(true);
  const bookmarked = signal(false);

  return (
    <View
      testID="parity-root"
      style={{
        width: 560,
        height: 300,
        padding: 12,
        backgroundColor: "#11140E",
        flexDirection: "row",
        columnGap: 12,
        alignItems: "flex-start",
      }}
    >
      <PtiloOverlayArtworkCard
        testID="card-peek-default"
        artwork={MULTI_PAGE_ART}
        bookmarked={bookmarked}
        onToggleBookmark={() => bookmarked.update((v) => !v)}
        width={186}
        height={248}
        activePage={0}
        isDark={isDark}
      />
      <PtiloOverlayArtworkCard
        testID="card-peek-explicit"
        artwork={MULTI_PAGE_ART}
        bookmarked={bookmarked}
        onToggleBookmark={() => bookmarked.update((v) => !v)}
        width={186}
        height={150}
        peekWidth={42}
        activePage={1}
        isDark={isDark}
      />
      <PtiloOverlayArtworkCard
        testID="card-narrow-single"
        artwork={SINGLE_PAGE_NARROW_ART}
        bookmarked={bookmarked}
        onToggleBookmark={() => bookmarked.update((v) => !v)}
        width={130}
        height={180}
        isDark={isDark}
      />
    </View>
  );
}

mount(PtiloFeedParityHarness);
