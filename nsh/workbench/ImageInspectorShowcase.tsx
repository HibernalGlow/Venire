// Exercises the production host, session, Crux projection and page with local images.
import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { DesktopDetailSidebarHost, PtiloDetailViewHost } from "./src/DesktopDetailSidebarHost";
import { createImageDetail } from "./src/ptilo/imageDetail";
import { buildBaseDetailData, mapIllustSummary, type LivePtiloArtwork } from "./src/ptiloBackendCodec";
import cover from "./FeedCardsShowcase_cover_main.png";
import second from "./FeedCardsShowcase_tag_a.png";
import third from "./FeedCardsShowcase_tag_b.png";

function ImageInspectorShowcase() {
  const work = mapIllustSummary({
    id: 42, authorId: 7, authorName: "小行星", title: "红之森",
    width: 3000, height: 1379, pageCount: 3,
    createDate: "2026-12-26", tags: ["原创", "风景", "日落"], totalViews: 12724, totalBookmarks: 1926,
  }, cover);
  const moon = mapIllustSummary({id: 43, authorId: 7, authorName: "小行星", title: "月升", width: 720, height: 900}, second);
  const dawn = mapIllustSummary({id: 44, authorId: 8, authorName: "小岛", title: "朝霞", width: 720, height: 900}, third);
  const session = createImageDetail({
    detail: async art => ({
      data: {
        ...buildBaseDetailData(art),
        pageImages: art === work ? [cover, second, third] : [art.cover],
      },
      slots: [],
    }),
    image: async () => null,
    comments: async () => [{id: "1", author: "Nao", text: "美丽的风景。", timestamp: "2026-12-26"}],
    shelf: async (art, kind) => art !== work ? [] : kind === "artistWorks" ? [moon] : [dawn],
  });
  const open = (_id: string, item?: LivePtiloArtwork) => {
    if (item) session.open(item, true);
  };
  session.open(work, true);
  const width = signal(390);
  const bookmarks = signal<string[]>([]);
  const mode = signal<"dockedRight" | "dockedLeft" | "floatingCenter" | "fullFloating">("dockedRight");
  const expanded = signal(true);
  const host = {
    artwork: session.art, detailData: session.data, inspector: session,
    onOpenLinkedArtwork: open, onSelectArtworkId: open,
    activePage: session.page, selectedTags: session.tags,
    bookmarkedIds: bookmarks, followedArtists: () => [], keptIds: () => [],
    isDark: () => true, onSelectPage: session.select, onToggleTag: session.toggleTag,
    onToggleBookmark: (id: string) => bookmarks.set(bookmarks().length ? [] : [id]),
    onToggleFollow: () => {}, onToggleKeep: () => {}, onClose: session.close,
  };
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
      <View class="flex-1" onLayout={e => width.set(e.bounds.size.width)}>
        {width() >= 1200 ? (
            <View class="flex-1 flex-row">
              <View class="flex-1">{session.art() ? null : <Text>closed</Text>}</View>
              <DesktopDetailSidebarHost {...host} viewportWidth={width} viewportHeight={() => 800}
                mode={mode} expanded={expanded} sidebarWidth={() => 470}
                onChangeMode={next => mode.set(next)} onToggleExpanded={() => expanded.update(value => !value)} />
            </View>
          ) : session.art() ? <PtiloDetailViewHost {...host} wideLayout={() => width() >= 640} />
            : <Text>closed</Text>}
      </View>
    </VenireExpressiveThemeProvider>
  );
}
mount(ImageInspectorShowcase);
