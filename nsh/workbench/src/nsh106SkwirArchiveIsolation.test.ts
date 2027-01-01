import { expect, mock, test } from "bun:test";

mock.module("venire-wulfperl-native", () => ({
  WulfperlBridge: {},
}));

const {
  classifySkwirOpenTarget,
  isSkwirArchivePath,
} = await import("./skwirOpenContract");
const {
  SkwirReaderSessionController,
  buildSiblingBookNavigation,
  resolveSkwirEntryClickAction,
} = await import("./skwirReaderBridge");
const { canMountSkwirNativeView } = await import("./wulfperlTabViewHelpers");
import type { WulfperlFileEntry, WulfperlSourceInfo } from "./wulfperlBackend";

function makeEntry(
  overrides: Partial<WulfperlFileEntry> & Pick<WulfperlFileEntry, "path" | "name">,
): WulfperlFileEntry {
  return {
    isDir: false,
    isArchive: false,
    isImage: false,
    isVideo: false,
    isAudio: false,
    size: 2048,
    modifiedSecs: 1_700_000_000,
    hasChildren: false,
    tags: [],
    ...overrides,
  };
}

function makeSource(path: string, pages: readonly string[]): WulfperlSourceInfo {
  return {
    path,
    name: path.split("/").pop() ?? path,
    kind: "archive",
    pageCount: pages.length,
    totalBytes: pages.length * 1024,
    pages: pages.map((name, index) => ({ index, name, size: 1024 })),
    tags: [],
  };
}

test("isSkwirArchivePath matches CBZ/ZIP/CBR/RAR case-insensitively and rejects others", () => {
  expect(isSkwirArchivePath("/books/vol01.cbz")).toBe(true);
  expect(isSkwirArchivePath("/books/vol02.ZIP")).toBe(true);
  expect(isSkwirArchivePath("/books/vol03.cbr")).toBe(true);
  expect(isSkwirArchivePath("/books/vol04.Rar")).toBe(true);
  expect(isSkwirArchivePath("/books/page01.png")).toBe(false);
  expect(isSkwirArchivePath("/books/clip.mp4")).toBe(false);
  expect(isSkwirArchivePath("/books/readme.txt")).toBe(false);
  expect(isSkwirArchivePath("/books/vol05.cbz.bak")).toBe(false);
});

test("classifySkwirOpenTarget and buildSiblingBookNavigation detect CBZ/ZIP/CBR/RAR even without isArchive flag", () => {
  const siblings: readonly WulfperlFileEntry[] = [
    makeEntry({ path: "/books/v1.cbz", name: "v1.cbz", isArchive: false }),
    makeEntry({ path: "/books/v2.ZIP", name: "v2.ZIP", isArchive: false }),
    makeEntry({ path: "/books/v3.cbr", name: "v3.cbr", isArchive: false }),
    makeEntry({ path: "/books/v4.RAR", name: "v4.RAR", isArchive: false }),
    makeEntry({ path: "/books/folder.zip", name: "folder.zip", isDir: true }),
    makeEntry({ path: "/books/cover.png", name: "cover.png", isImage: true }),
  ];

  expect(classifySkwirOpenTarget(siblings[0]!)).toBe("archive");
  expect(classifySkwirOpenTarget(siblings[1]!)).toBe("archive");
  expect(classifySkwirOpenTarget(siblings[2]!)).toBe("archive");
  expect(classifySkwirOpenTarget(siblings[3]!)).toBe("archive");
  expect(classifySkwirOpenTarget(siblings[4]!)).toBe("folder");
  expect(classifySkwirOpenTarget(siblings[5]!)).toBe("image");

  expect(buildSiblingBookNavigation(siblings, "/books/v2.ZIP", "archive")).toEqual({
    items: ["/books/v1.cbz", "/books/v2.ZIP", "/books/v3.cbr", "/books/v4.RAR"],
    currentIndex: 1,
  });

  expect(resolveSkwirEntryClickAction(siblings[3]!, "/books", siblings)).toEqual({
    action: "open_reader",
    source: "/books/v4.RAR",
    bookNavigation: {
      items: ["/books/v1.cbz", "/books/v2.ZIP", "/books/v3.cbr", "/books/v4.RAR"],
      currentIndex: 3,
    },
  });
});

test("canMountSkwirNativeView allows only macOS AppKit backend and falls back everywhere else", () => {
  expect(canMountSkwirNativeView({ os: "macos", name: "macos" }, true)).toBe(true);
  expect(canMountSkwirNativeView({ os: "macos", name: "macos" }, false)).toBe(false);
  expect(canMountSkwirNativeView({ os: "macos", name: "gpui" }, true)).toBe(false);
  expect(canMountSkwirNativeView({ os: "macos", name: "macos-gpui" }, true)).toBe(false);
  expect(canMountSkwirNativeView({ os: "macos", name: "macos", idiom: "terminal" }, true)).toBe(false);
  expect(canMountSkwirNativeView({ os: "linux", name: "gtk" }, true)).toBe(false);
  expect(canMountSkwirNativeView({ os: "android", name: "android" }, true)).toBe(false);
  expect(canMountSkwirNativeView({ os: "web", name: "web" }, true)).toBe(false);
});

test("SkwirReaderSessionController: double-click guard, bad archive retry/exit, and stale epoch isolation", () => {
  const controller = new SkwirReaderSessionController();

  // First launch opens bad archive
  const first = controller.beginOpen({
    source: "/books/corrupt.cbz",
    origin: "browser",
    location: "/books",
    selectedTag: "comic",
    searchQuery: "corrupt",
    viewMode: "grid",
  });
  expect(first).not.toBeNull();
  expect(controller.snapshot.phase).toBe("opening");

  // Duplicate double-click while opening the same archive is ignored
  expect(
    controller.beginOpen({
      source: "/books/corrupt.cbz",
      origin: "browser",
      location: "/books",
      selectedTag: "comic",
      searchQuery: "corrupt",
      viewMode: "grid",
    }),
  ).toBeNull();

  // Bad archive fails -> stays in idle with return context intact for retry/exit
  expect(controller.failOpen(first!.epoch)).toBe(true);
  expect(controller.snapshot.phase).toBe("idle");

  // Retry succeeds on new epoch and rejects stale page from first epoch
  const retry = controller.beginOpen({
    source: "/books/good.rar",
    origin: "browser",
    location: "/books",
    selectedTag: "comic",
    searchQuery: "corrupt",
    viewMode: "grid",
  });
  expect(retry).not.toBeNull();
  expect(retry!.epoch).toBeGreaterThan(first!.epoch);

  expect(controller.acceptNativePage(first!.epoch, 2)).toBe(false);
  expect(controller.completeOpen(first!.epoch, makeSource("/books/corrupt.cbz", ["old.png"]))).toBeNull();
  expect(controller.completeOpen(retry!.epoch, makeSource("/books/good.rar", ["01.avif", "02.avif"]))).toEqual({
    initialPageIndex: 0,
  });
  expect(controller.acceptNativePage(retry!.epoch, 1)).toBe(true);

  const restore = controller.closeAndBuildRestorePlan(false);
  expect(restore).not.toBeNull();
  expect(restore!.nativeMode).toBe(false);
  expect(restore!.currentDir).toBe("/books");
  expect(restore!.selectedTag).toBe("comic");
  expect(restore!.searchQuery).toBe("corrupt");
  expect(restore!.returnContext.lastPageIndex).toBe(1);
});
