import { expect, open, test } from "nsh/test";
import {
  fetchBreezeChapterPages,
  recordBreezeReadingProgress,
  setBreezeFacadeForRuntime,
} from "./src/rossiBackend";
import { breezeComicReaderLaunch, openReaderProgress } from "./src/ptilo/readerLaunch";

test("NSH-93: PtiloImageDetailPage mounts PtiloComicChaptersModule and preserves Pixiv detail mode", async () => {
  const app = await open("./Nsh93BreezeComicDetailShowcase.tsx", {
    width: 1024,
    height: 760,
  });

  const comicTexts = app.texts();
  expect(comicTexts).toContain("NSH-93 测试漫画");
  expect(comicTexts).toContain("章节与分卷");
  expect(comicTexts).toContain("共 3 话");
  expect(comicTexts.some((t) => t.includes("继续阅读：第 2 话 零拷贝 · P.5"))).toBe(true);
  expect(comicTexts).toContain("OPENED:none");

  // Tap resume-reading button -> opens ch-2 at page index 4
  await app.press("继续阅读：第 2 话 零拷贝 · P.5");
  expect(app.texts()).toContain("OPENED:ch-2@4");

  // Tap chapter 3 directly via its label text -> opens ch-3 at page index 0
  await app.press("第 3 话 续读");
  expect(app.texts()).toContain("OPENED:ch-3@0");

  // Switch to Pixiv mode: comic chapters module must unmount with zero breakage
  await app.press("SWITCH_MODE");
  const pixivTexts = app.texts();
  expect(pixivTexts).toContain("Pixiv 常规插画");
  expect(pixivTexts).not.toContain("章节与分卷");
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
      title: "NSH-93 测试漫画",
      artist: "Rossi Lab",
      pluginId: "jm",
      comicId: "93001",
      chapterId: "ch-2",
      chapterTitle: "第 2 话 零拷贝",
      chapterOrder: 2,
      chapters: [
        { chapterId: "ch-1", title: "第 1 话 序章", order: 1 },
        { chapterId: "ch-2", title: "第 2 话 零拷贝", order: 2 },
        { chapterId: "ch-3", title: "第 3 话 续读", order: 3 },
      ],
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
      title: "NSH-93 测试漫画",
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
