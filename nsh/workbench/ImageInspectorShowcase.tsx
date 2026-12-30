// Exercises the production host, session, Crux projection and page with local images.
import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloDetailViewHost } from "./src/DesktopDetailSidebarHost";
import { createImageDetail } from "./src/ptilo/imageDetail";
import { buildBaseDetailData, mapIllustSummary } from "./src/ptiloBackendCodec";
import cover from "./FeedCardsShowcase_cover_main.png";
import second from "./FeedCardsShowcase_tag_a.png";
import third from "./FeedCardsShowcase_tag_b.png";

function ImageInspectorShowcase() {
  const session = createImageDetail();
  const work = mapIllustSummary({
    id: 42, authorId: 7, authorName: "小行星", title: "红之森",
    width: 3000, height: 1379, pageCount: 3,
    tags: ["原创", "风景", "日落"], totalViews: 12724, totalBookmarks: 1926,
  }, cover);
  session.open(work, false, {
    ...buildBaseDetailData(work),
    pageImages: [cover, second, third],
    comments: [{id: "1", author: "Nao", text: "美丽的风景。", timestamp: "2026-12-26"}],
  });
  const width = signal(390);
  const bookmarks = signal<string[]>([]);
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
      <View class="flex-1" onLayout={e => width.set(e.bounds.size.width)}>
        {session.art() ? (
          <PtiloDetailViewHost
            artwork={session.art} detailData={session.data} inspector={session}
            activePage={session.page} selectedTags={session.tags}
            bookmarkedIds={bookmarks} followedArtists={() => []} keptIds={() => []}
            isDark={() => true} wideLayout={() => width() >= 640}
            onSelectPage={session.select} onToggleTag={session.toggleTag}
            onToggleBookmark={id => bookmarks.set(bookmarks().length ? [] : [id])}
            onToggleFollow={() => {}} onToggleKeep={() => {}} onClose={session.close}
          />
        ) : <Text>closed</Text>}
      </View>
    </VenireExpressiveThemeProvider>
  );
}
mount(ImageInspectorShowcase);
