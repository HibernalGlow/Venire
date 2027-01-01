import { describe, expect, test } from "bun:test";
import {
  WULFPERL_HISTORY_PLUGIN_ID,
  extractWulfperlProgressItems,
  extractWulfperlTitle,
  formatWulfperlChapterTitle,
  isWulfperlHistoryComic,
  parseWulfperlPageCount,
} from "./wulfperlHistorySync";

describe("wulfperlHistorySync", () => {
  test("extracts display title from local path", () => {
    expect(extractWulfperlTitle("/Volumes/BOX/books/Vol01.cbz")).toBe("Vol01.cbz");
    expect(extractWulfperlTitle("/Volumes/BOX/books/Folder/")).toBe("Folder");
  });

  test("formats chapter title with and without page count", () => {
    expect(formatWulfperlChapterTitle(0, 40)).toBe("第 1/40 页");
    expect(formatWulfperlChapterTitle(11, 40)).toBe("第 12/40 页");
    expect(formatWulfperlChapterTitle(5)).toBe("第 6 页");
  });

  test("parses page count from numeric column or chapter title", () => {
    expect(parseWulfperlPageCount({ pageCount: 32 })).toBe(32);
    expect(parseWulfperlPageCount({ page_count: 18 })).toBe(18);
    expect(parseWulfperlPageCount({ chapterTitle: "第 5/24 页" })).toBe(24);
    expect(parseWulfperlPageCount({ chapterTitle: "第 5 页" })).toBeUndefined();
  });

  test("filters and deduplicates wulfperl history rows for Skwir sync", () => {
    const items = extractWulfperlProgressItems([
      {
        pluginId: "jm",
        comicId: "123456",
        pageIndex: 4,
        chapterTitle: "第 5/20 页",
      },
      {
        pluginId: WULFPERL_HISTORY_PLUGIN_ID,
        comicId: "/tmp/gallery/book_a.cbz",
        pageIndex: 9,
        chapterTitle: "第 10/40 页",
      },
      {
        source: WULFPERL_HISTORY_PLUGIN_ID,
        comic_id: "/tmp/gallery/book_a.cbz",
        page_index: 3,
      },
      {
        source: "local",
        comicId: "/tmp/gallery/cover.avif",
        pageIndex: 0,
      },
    ]);

    expect(items).toEqual([
      { path: "/tmp/gallery/book_a.cbz", pageIndex: 9, pageCount: 40 },
      { path: "/tmp/gallery/cover.avif", pageIndex: 0 },
    ]);
  });

  test("identifies wulfperl local history comics", () => {
    expect(isWulfperlHistoryComic({ pluginId: "wulfperl", comicId: "/tmp/a.cbz" })).toBe(true);
    expect(isWulfperlHistoryComic({ pluginId: "other", comicId: "/tmp/a.cbz" })).toBe(true);
    expect(isWulfperlHistoryComic({ pluginId: "jm", comicId: "42100" })).toBe(false);
  });
});
