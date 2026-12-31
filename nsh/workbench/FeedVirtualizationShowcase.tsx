import { mount, signal, Text, View } from "nsh";
import cover from "./FeedCardsShowcase_cover_main.png";
import second from "./FeedCardsShowcase_tag_a.png";
import third from "./FeedCardsShowcase_tag_b.png";
import { PtiloRecommendPage } from "./pages/PtiloRecommendPage";
import { PtiloFollowingPage } from "./pages/PtiloFollowingPage";
import { PtiloLibraryPage } from "./pages/PtiloLibraryPage";
import type { LivePtiloArtwork } from "./src/ptiloBackend";

// Local covers keep network and provider availability out of the scroll tests.
const works: LivePtiloArtwork[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `illust:${index + 1}`, illustId: index + 1, title: `cover-${index + 1}`,
  artistName: "Artist", authorId: 42, authorFollowed: true, artistRelation: "followed",
  cover, width: 200, height: 200 + 25 * (index % 5),
  previewUrl: "", pageUrls: [], pageCount: index === 0 ? 3 : 1,
  pagePreviewUrls: index === 0 ? [cover.url, second.url, third.url] : [],
  bookmarkCount: index, isBookmarked: false, totalViews: 2000,
  createDate: "2026-12-28T12:00:00Z", sourceLabel: "Pixiv",
}));

function FeedVirtualizationShowcase() {
  const page = signal("recommend");
  const opened = signal("");
  const openDetail = (art: LivePtiloArtwork, page = 0) => opened.set(page ? `${art.id}@${page}` : art.id);
  const rail = signal(0);
  const detail = signal(false);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", height: 40, gap: 24 }}>
        {["recommend", "stream", "library", "artists", "following"].map((name) => (
          <View testID={name} onPress={() => page.set(name)}><Text>{name}</Text></View>
        ))}
        <View testID="rail" onPress={() => rail.set(rail() === 64 ? 220 : 64)}><Text>Rail</Text></View>
        <View testID="detail" onPress={() => detail.set(!detail())}><Text>Detail</Text></View>
        <Text>{opened()}</Text>
      </View>
      <View testID="page" style={{ flex: 1, marginLeft: rail(), marginRight: detail() ? 360 : 0 }}>
        {page() === "recommend" ? (
          <PtiloRecommendPage
            viewportWidth={1100}
            initialWorks={works}
            onOpenDetail={openDetail}
          />
        ) : page() === "library" ? (
          <PtiloLibraryPage viewportWidth={1100} bookmarks={works} loadState="ready" />
        ) : (
          <PtiloFollowingPage
            onOpenDetail={openDetail}
            viewportWidth={() => 1100} items={works} initialLayoutMode={page() === "following" ? "masonry" : "stream"}
            initialGroupByArtist={page() === "artists"} initialShowRecommended={false} nowIso="2026-12-28"
          />
        )}
      </View>
    </View>
  );
}

mount(FeedVirtualizationShowcase);
