import { expect, render, test } from "nsh/test";
import { signal } from "nsh";
import { PtiloImageDetailPage } from "../packages/venire-ui/src/components/detail/PtiloImageDetailPage";
import type { PtiloArtworkDetailData } from "../packages/venire-ui/src/components/detail/detail_tokens";
import type { ComicChapterItem } from "../packages/venire-ui/src/components/detail/PtiloComicChaptersModule";
import {
  buildComicDetailData,
  fetchBreezeChapterPages,
  recordBreezeReadingProgress,
  setBreezeFacadeForRuntime,
} from "./src/rossiBackend";
import { breezeComicReaderLaunch, openReaderProgress } from "./src/ptilo/readerLaunch";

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

test("NSH-93: PtiloImageDetailPage mounts PtiloComicChaptersModule and dispatches chapter selection", async () => {
  const opened: Array<{ chapterId: string; pageIndex?: number }> = [];
  const activePage = signal(0);
  const screen = await render(
    () => (
      <PtiloImageDetailPage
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
        onOpenComicChapter={(ch, pageIndex) => opened.push({ chapterId: ch.chapterId, pageIndex })}
        onClose={() => {}}
      />
    ),
    { width: 1024, height: 760 },
  );

  expect(screen.findByTestId("ptilo-comic-chapters-module")).not.toBeNull();
  const resumeBtn = screen.findByTestId("comic-resume-reading-btn");
  expect(resumeBtn).not.toBeNull();
  await screen.tap(resumeBtn!);
  expect(opened).toEqual([{ chapterId: "ch-2", pageIndex: 4 }]);

  const ch3Btn = screen.findByTestId("comic-chapter-item-ch-3");
  expect(ch3Btn).not.toBeNull();
  await screen.tap(ch3Btn!);
  expect(opened).toEqual([
    { chapterId: "ch-2", pageIndex: 4 },
    { chapterId: "ch-3", pageIndex: 0 },
  ]);
});

test("NSH-93: Pixiv/Booru detail mode remains unaffected without chapters", async () => {
  const activePage = signal(0);
  const screen = await render(
    () => (
      <PtiloImageDetailPage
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
    ),
    { width: 1024, height: 760 },
  );

  expect(screen.findByTestId("detail-page-root")).not.toBeNull();
  expect(screen.findByTestId("ptilo-comic-chapters-module")).toBeNull();
});

test("NSH-93: fetchBreezeChapterPages + breezeComicReaderLaunch + recordBreezeReadingProgress round-trip", async () => {
  const mutations: Array<{ op: string; payload: Record<string, unknown> }> = [];
  setBreezeFacadeForRuntime({
    initStorage: () => JSON.stringify({ ok: true, data: {} }),
    configureNetwork: () => JSON.stringify({ ok: true, data: {} }),
    listPlugins: () => JSON.stringify({ ok: true, data: { items: [] } }),
    installPlugin: async () => JSON.stringify({ ok: true, data: {} }),
    setPluginEnabled: () => JSON.stringify({ ok: true, data: {} }),
    reorderPlugins: () => JSON.stringify({ ok: true, data: {} }),
    deletePlugin: async () => JSON.stringify({ ok: true, data: {} }),
    callPlugin: async (pluginId, fnPath) => {
      expect(pluginId).toBe("jm");
      expect(fnPath).toBe("getChapter");
      return JSON.stringify({
        ok: true,
        data: {
          data: {
            docs: [
              { url: "https://cdn.example.com/1.jpg", path: "1.jpg" },
              { url: "https://cdn.example.com/2.jpg", path: "2.jpg" },
            ],
          },
        },
      });
    },
    cancelTaskGroup: async () => JSON.stringify({ ok: true, data: {} }),
    getPluginConfig: () => JSON.stringify({ ok: true, data: {} }),
    setPluginConfig: () => JSON.stringify({ ok: true, data: {} }),
    aggregateSearch: async () => JSON.stringify({ ok: true, data: { outcomes: [] } }),
    bookshelfQuery: () => JSON.stringify({ ok: true, data: [] }),
    bookshelfMutate: (op, payloadJson) => {
      mutations.push({ op, payload: JSON.parse(payloadJson) });
      return JSON.stringify({ ok: true, data: {} });
    },
    resolvePictureFile: async () => JSON.stringify({ ok: true, data: {} }),
    validateCloudSync: () => JSON.stringify({ ok: true, data: {} }),
    testCloudSync: async () => JSON.stringify({ ok: true, data: {} }),
    runCloudSync: async () => JSON.stringify({ ok: true, data: {} }),
  });

  try {
    const pagesRes = await fetchBreezeChapterPages({
      pluginId: "jm",
      comicId: "93001",
      chapterId: "ch-2",
    });
    expect(pagesRes.ok).toBe(true);
    if (!pagesRes.ok) return;
    expect(pagesRes.pages.length).toBe(2);
    expect(pagesRes.pages[0].startsWith("venire-breeze://pic?d=")).toBe(true);

    const launch = breezeComicReaderLaunch({
      title: COMIC_DETAIL.title,
      artist: COMIC_DETAIL.artistName,
      pluginId: "jm",
      comicId: "93001",
      chapterId: "ch-2",
      chapterTitle: "第 2 话 零拷贝",
      chapterOrder: 2,
      chapters: SAMPLE_CHAPTERS.map((c) => ({ chapterId: c.chapterId, title: c.title, order: c.order })),
      pages: pagesRes.pages,
      requested: 1,
    })!;
    expect(launch.source.kind).toBe("breezeComic");

    const progress = openReaderProgress(
      {
        dispatch: () => '{"ok":true}',
        getViewModel: () => '{"data":{"reader_progress":{"key":"breeze:jm:93001:ch-2","page":1,"bookmarks":[]}}}',
      },
      launch,
    );
    expect(progress.descriptor.kind).toBe("breezeComic");
    expect(progress.descriptor.page).toBe(1);

    const wrote = recordBreezeReadingProgress({
      pluginId: "jm",
      comicId: "93001",
      title: COMIC_DETAIL.title,
      chapterId: "ch-2",
      chapterTitle: "第 2 话 零拷贝",
      chapterOrder: 2,
      pageIndex: 1,
      pageCount: 2,
    });
    expect(wrote).toBe(true);
    expect(mutations.map((m) => m.op)).toEqual(["histories.put", "reader.chapter_put"]);
    expect(mutations[0].payload.uniqueKey).toBe("jm:93001");
    expect(mutations[1].payload.uniqueKey).toBe("jm:93001:ch-2");
  } finally {
    setBreezeFacadeForRuntime(null);
  }
});
