import { expect, open, test } from "nsh/test";
import {
  collectAllValidNovelSeriesIds,
  filterSameNovelSeries,
  formatNovelTileTags,
  groupPtiloArtistNovelSeries,
  resolveNovelSeriesCoverUrl,
  resolveNovelSeriesId,
  type PtiloArtistNovelItem,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter";
import {
  groupPtiloArtistMangaSeries,
  type PtiloArtistMangaWorkItem,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter";

const desktop = { platform: "macos", width: 920, height: 760 } as const;

const NOVELS: PtiloArtistNovelItem[] = [
  {
    id: "novel:1001",
    title: "第一章 黄昏",
    artistName: "灯塔作者",
    previewUrl: "https://offline.invalid/c1.jpg",
    seriesId: 10,
    seriesTitle: "防波堤物语",
    tags: ["日常", "短篇", "灯塔", "海边", "多余标签"],
  },
  {
    id: "novel:1002",
    title: "第二章 潮汐",
    artistName: "",
    previewUrl: "",
    seriesId: 10,
    seriesTitle: "防波堤物语",
    tags: [],
  },
  {
    id: "novel:2001",
    title: "雨夜番外",
    artistName: "灯塔作者",
    previewUrl: "",
    seriesId: null,
    seriesTitle: " 雨夜物语 ",
    tags: ["雨夜"],
  },
  {
    id: "novel:3001",
    title: "无系列短篇",
    artistName: "灯塔作者",
    previewUrl: "",
    seriesId: 99,
    seriesTitle: "   ",
    tags: [],
  },
];

const MANGA_WORKS: PtiloArtistMangaWorkItem[] = [
  {
    id: "5001",
    title: "第 1 话 启程",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "https://offline.invalid/m1.jpg",
    pageCount: 16,
    bookmarkCount: 320,
    mediaType: "manga",
    seriesTitle: "海风连载",
  },
  {
    id: "5002",
    title: "第 2 话 归航",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "",
    pageCount: 20,
    bookmarkCount: 180,
    mediaType: "manga",
    seriesTitle: " 海风连载 ",
  },
  {
    id: "5003",
    title: "无封面短篇",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "",
    pageCount: 0,
    bookmarkCount: 50,
    mediaType: "illust",
    seriesTitle: "灯下草稿",
  },
  {
    id: "5004",
    title: "应被过滤的小说",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "",
    pageCount: 100,
    bookmarkCount: 10,
    mediaType: "novel",
    seriesTitle: "海风连载",
  },
];

test("novel series pure grouping and helpers match Dart", () => {
  const groups = groupPtiloArtistNovelSeries(NOVELS);
  expect(groups.length).toBe(2);
  expect(groups[0]?.title).toBe("防波堤物语");
  expect(groups[0]?.chapters.map((c) => c.id)).toEqual(["novel:1001", "novel:1002"]);
  expect(groups[1]?.title).toBe("雨夜物语");
  expect(groups[1]?.chapters.map((c) => c.id)).toEqual(["novel:2001"]);
  expect(resolveNovelSeriesId(groups[0]!.chapters)).toBe(10);
  expect(resolveNovelSeriesId(groups[0]!.chapters, 77)).toBe(77);
  expect(resolveNovelSeriesId(groups[1]!.chapters)).toBeNull();
  expect(resolveNovelSeriesCoverUrl(groups[0]!.chapters)).toBe(
    "https://offline.invalid/c1.jpg",
  );
  expect(collectAllValidNovelSeriesIds(groups)).toEqual([10]);
  expect(filterSameNovelSeries(NOVELS, NOVELS[0]!).map((n) => n.id)).toEqual([
    "novel:1001",
    "novel:1002",
  ]);
  expect(formatNovelTileTags(NOVELS[0]!.tags)).toBe("日常 · 短篇 · 灯塔 · 海边");
  expect(formatNovelTileTags([])).toBe("");
});

test("manga series pure grouping excludes novels and empty titles", () => {
  const groups = groupPtiloArtistMangaSeries(MANGA_WORKS);
  expect(groups.length).toBe(2);
  expect(groups[0]?.title).toBe("海风连载");
  expect(groups[0]?.works.map((w) => w.id)).toEqual(["5001", "5002"]);
  expect(groups[0]?.totalPages).toBe(36);
  expect(groups[0]?.coverUrl).toBe("https://offline.invalid/m1.jpg");
  expect(groups[1]?.title).toBe("灯下草稿");
  expect(groups[1]?.totalPages).toBe(0);
  expect(groups[1]?.coverUrl).toBe("");
});

test("novel and manga series shelves handle single-shot callbacks, empty hide, and non-bubbling pill", async () => {
  const app = await open("./SeriesTestHost.tsx", desktop);
  expect(app.shows("小说系列")).toBe(true);
  expect(app.shows("2 个系列")).toBe(true);
  expect(app.shows("跨系列合并下载")).toBe(true);
  expect(app.shows("漫画系列")).toBe(true);
  expect(app.shows("共 2 话")).toBe(true);
  expect(app.shows("36P")).toBe(true);
  expect(app.shows("id:ptilo_artist_manga_cover_0")).toBe(true);
  expect(app.shows("id:ptilo_artist_manga_badge_1")).toBe(true);

  await app.press("id:ptilo_artist_cross_series_download_btn");
  expect(app.texts("id:merge_log")).toEqual(["mergePerSeries:3:10"]);

  await app.press("id:ptilo_artist_novel_series_0");
  expect(app.texts("id:series_log")).toEqual(["novel:防波堤物语:10:2"]);

  // Series pill on novel tile fires ONLY onOpenSeries (not onOpenNovel)
  await app.press("id:ptilo_artist_novel_series_pill_novel:1001");
  expect(app.texts("id:series_log")).toEqual(["novel:防波堤物语:10:2"]);
  expect(app.texts("id:novel_open_count")).toEqual(["0"]);

  // Novel title/body opens ONLY onOpenNovel
  await app.press("id:ptilo_artist_novel_novel:1001");
  expect(app.texts("id:novel_open_count")).toEqual(["1"]);

  // Manga shelf card fires onOpenSeries once
  await app.press("id:ptilo_artist_manga_series_0");
  expect(app.texts("id:manga_log")).toEqual(["海风连载:2"]);

  // Manga series with totalPages=0 omits "0P"
  expect(app.shows("0P")).toBe(false);

  // Single novel series switches label to "合并下载" and mode to "merge"
  await app.press("id:toggle_single_novel");
  await app.waitFor("合并下载");
  await app.press("id:ptilo_artist_cross_series_download_btn");
  expect(app.texts("id:merge_log")).toEqual(["merge:2:10"]);

  // Disabled gates block merge and manga card buttons
  await app.press("id:toggle_merge_disabled");
  expect(app.accessibility("id:ptilo_artist_cross_series_download_btn")?.disabled).toBe(true);
  await app.press("id:toggle_manga_disabled");
  expect(app.accessibility("id:ptilo_artist_manga_series_0")?.disabled).toBe(true);

  // Light <-> Dark theme updates section titles reactively
  const novelLight = app.spanStyle("text:小说系列").color;
  const mangaLight = app.spanStyle("text:漫画系列").color;
  await app.keyboard.press("t");
  expect(app.spanStyle("text:小说系列").color).not.toBe(novelLight);
  expect(app.spanStyle("text:漫画系列").color).not.toBe(mangaLight);

  // Empty mode hides both shelves
  await app.press("id:toggle_empty");
  expect(app.shows("小说系列")).toBe(false);
  expect(app.shows("漫画系列")).toBe(false);
});
