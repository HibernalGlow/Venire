import { mount, signal, Text, View } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { Button } from "nsh-m3";
import { PtiloImageDetailPage } from "../packages/venire-ui/src/components/detail/PtiloImageDetailPage";
import type { PtiloArtworkDetailData } from "../packages/venire-ui/src/components/detail/detail_tokens";
import type { ComicChapterItem } from "../packages/venire-ui/src/components/detail/PtiloComicChaptersModule";
import { buildComicDetailData } from "./src/rossiBackend";

const SAMPLE_CHAPTERS: readonly ComicChapterItem[] = [
  { chapterId: "ch-1", title: "第 1 话 序章", order: 1, updatedAt: "2026-12-01" },
  { chapterId: "ch-2", title: "第 2 话 零拷贝", order: 2, updatedAt: "2026-12-10" },
  { chapterId: "ch-3", title: "第 3 话 续读", order: 3, updatedAt: "2026-12-20" },
];

const COMIC_DETAIL: PtiloArtworkDetailData = buildComicDetailData(
  {
    pluginId: "jm",
    comicId: "93001",
    title: "NSH-93 测试漫画",
    author: "Rossi Lab",
    description: "验证详情页漫画模式与 Breeze 章节链路。",
    coverUrl: "",
    tags: ["科幻", "短篇"],
    updatedAt: "2026-12-20",
    raw: {},
  },
  SAMPLE_CHAPTERS,
  {
    lastReadChapterId: "ch-2",
    lastReadPageIndex: 4,
    readChapterIds: ["ch-1"],
    downloadedChapterIds: ["ch-1"],
    isFollowedComic: true,
  },
);

const PIXIV_DETAIL: PtiloArtworkDetailData = {
  id: "pixiv:93002",
  title: "Pixiv 常规插画",
  artistName: "Pixiv Author",
  artistInitial: "P",
  description: "常规 Pixiv 详情页回归检查",
  sourceLabel: "Pixiv",
  pageCount: 2,
  bookmarks: 120,
  views: 880,
  resolution: "1200×1600",
  publishDate: "2026-12-20",
  pageImages: [],
  tags: [{ label: "风景" }],
};

function Nsh93BreezeComicDetailShowcase() {
  const mode = signal<"comic" | "pixiv">("comic");
  const activePage = signal(0);
  const lastOpened = signal("none");

  return (
    <View class="flex-1 flex-col">
      <View class="flex-row items-center gap-2 px-3 py-2">
        <Button
          label="SWITCH_MODE"
          size="small"
          onPress={() => mode.set(mode() === "comic" ? "pixiv" : "comic")}
        />
        <Text>{`OPENED:${lastOpened()}`}</Text>
      </View>
      <View class="flex-1">
        {mode() === "comic" ? (
          <PtiloImageDetailPage
            gestureBridge={StateFacade}
            artwork={COMIC_DETAIL}
            activePage={activePage}
            isBookmarked={() => false}
            isFollowed={() => true}
            isDark={() => true}
            preset="ptiloSage"
            wideLayout={true}
            viewportWidth={1024}
            onSelectPage={(i) => activePage.set(i)}
            onToggleBookmark={() => {}}
            onToggleFollow={() => {}}
            onOpenComicChapter={(ch, pageIndex) =>
              lastOpened.set(`${ch.chapterId}@${pageIndex ?? 0}`)
            }
            onClose={() => {}}
          />
        ) : (
          <PtiloImageDetailPage
            gestureBridge={StateFacade}
            artwork={PIXIV_DETAIL}
            activePage={activePage}
            isBookmarked={() => false}
            isFollowed={() => false}
            isDark={() => false}
            preset="ptiloSage"
            wideLayout={true}
            viewportWidth={1024}
            onSelectPage={(i) => activePage.set(i)}
            onToggleBookmark={() => {}}
            onToggleFollow={() => {}}
            onClose={() => {}}
          />
        )}
      </View>
    </View>
  );
}

mount(Nsh93BreezeComicDetailShowcase);
