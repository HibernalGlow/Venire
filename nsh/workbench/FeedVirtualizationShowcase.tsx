import { mount, signal, Text, View } from "nsh";
import cover from "./FeedCardsShowcase_cover_main.png";
import { PtiloRecommendPage } from "./pages/PtiloRecommendPage";
import { PtiloFollowingPage } from "./pages/PtiloFollowingPage";
import { PtiloLibraryPage } from "./pages/PtiloLibraryPage";
import type { LivePtiloArtwork } from "./src/ptiloBackend";

// One local image keeps network and provider availability out of the scroll tests.
const works: LivePtiloArtwork[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `illust:${index + 1}`, illustId: index + 1, title: `cover-${index + 1}`,
  artistName: "Artist", authorId: 42, authorFollowed: true, artistRelation: "followed",
  cover, width: 200, height: 200 + 25 * (index % 5),
  previewUrl: "", pageUrls: [], pagePreviewUrls: [], pageCount: 1,
  bookmarkCount: index, isBookmarked: false, totalViews: 2000,
  createDate: "2026-12-28T12:00:00Z", sourceLabel: "Pixiv",
}));

function FeedVirtualizationShowcase() {
  const page = signal("recommend");
  const opened = signal("");
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", height: 40, gap: 24 }}>
        {["recommend", "stream", "library", "artists"].map((name) => (
          <View testID={name} onPress={() => page.set(name)}><Text>{name}</Text></View>
        ))}
        <Text>{opened()}</Text>
      </View>
      <View testID="page" style={{ flex: 1 }}>
        {page() === "recommend" ? (
          <PtiloRecommendPage
            viewportWidth={1100}
            initialWorks={works}
            onOpenDetail={(art) => opened.set(art.id)}
          />
        ) : page() === "library" ? (
          <PtiloLibraryPage viewportWidth={1100} bookmarks={works} loadState="ready" />
        ) : (
          <PtiloFollowingPage
            viewportWidth={() => 1100} items={works} initialLayoutMode="stream"
            initialGroupByArtist={page() === "artists"} initialShowRecommended={false} nowIso="2026-12-28"
          />
        )}
      </View>
    </View>
  );
}

mount(FeedVirtualizationShowcase);
