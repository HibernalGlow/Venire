import { expect, test } from "nsh/test";
import {
  buildSkwirThemePalette,
  isNavigableSkwirPath,
  normalizeSkwirEvent,
  parseBookNavigation,
  resolveInitialPageIndex,
} from "./src/skwirOpenContract";
import {
  SkwirReaderSessionController,
  buildRossiReaderPages,
  buildSiblingBookNavigation,
  createSkwirReturnContext,
  formatSkwirReaderSubtitle,
  resolveReturnRestorePlan,
  resolveSkwirEntryClickAction,
  stepBookNavigation,
  updateReturnContextPage,
} from "./src/skwirReaderBridge";
import type { WulfperlFileEntry, WulfperlSourceInfo } from "./src/wulfperlBackend";

function makeEntry(
  overrides: Partial<WulfperlFileEntry> & Pick<WulfperlFileEntry, "path" | "name">,
): WulfperlFileEntry {
  return {
    isDir: false,
    isArchive: false,
    isImage: false,
    isVideo: false,
    isAudio: false,
    size: 512,
    modifiedSecs: 1_700_000_000,
    hasChildren: false,
    tags: [],
    ...overrides,
  };
}

function makeSource(overrides: Partial<WulfperlSourceInfo> = {}): WulfperlSourceInfo {
  return {
    path: "/books/vol01.cbz",
    name: "vol01.cbz",
    kind: "archive",
    pageCount: 3,
    totalBytes: 3072,
    pages: [
      { index: 0, name: "001.png", size: 1024 },
      { index: 1, name: "002.jpg", size: 1024 },
      { index: 2, name: "003.avif", size: 1024 },
    ],
    tags: [],
    ...overrides,
  };
}

// --- Entry click & sibling navigation boundaries ---

test("NSH-63 slice1: archive flag takes precedence over image and dir flags", () => {
  const dual = makeEntry({
    path: "/books/hybrid.cbz",
    name: "hybrid.cbz",
    isArchive: true,
    isImage: true,
    isDir: true,
  });
  expect(resolveSkwirEntryClickAction(dual, "/books", [dual])).toEqual({
    action: "open_reader",
    source: "/books/hybrid.cbz",
    bookNavigation: null,
  });
});

test("NSH-63 slice1: image click falls back to entry.path when currentDir is empty", () => {
  const img = makeEntry({
    path: "/solo/cover.webp",
    name: "cover.webp",
    isImage: true,
  });
  expect(resolveSkwirEntryClickAction(img, "")).toEqual({
    action: "open_reader",
    source: "/solo/cover.webp",
    initialPageName: "cover.webp",
    bookNavigation: null,
  });
});

test("NSH-63 slice1: openFolderAsComic still opens reader even when forceEnter is true", () => {
  const dirA = makeEntry({ path: "/books/ch1", name: "ch1", isDir: true });
  const dirB = makeEntry({ path: "/books/ch2", name: "ch2", isDir: true });
  expect(
    resolveSkwirEntryClickAction(dirA, "/books", [dirA, dirB], {
      openFolderAsComic: true,
      penetrationEnabled: true,
      forceEnter: true,
    }),
  ).toEqual({
    action: "open_reader",
    source: "/books/ch1",
    bookNavigation: {
      items: ["/books/ch1", "/books/ch2"],
      currentIndex: 0,
    },
  });
});

test("NSH-63 slice1: buildSiblingBookNavigation filters empty paths and requires membership and >1 items", () => {
  const entries = [
    makeEntry({ path: "", name: "empty.cbz", isArchive: true }),
    makeEntry({ path: "/books/a.cbz", name: "a.cbz", isArchive: true }),
    makeEntry({ path: "/books/b.cbz", name: "b.cbz", isArchive: true }),
  ];
  expect(buildSiblingBookNavigation(entries, "", "archive")).toBeNull();
  expect(buildSiblingBookNavigation(entries, "/books/missing.cbz", "archive")).toBeNull();
  expect(buildSiblingBookNavigation(entries, "/books/b.cbz", "archive")).toEqual({
    items: ["/books/a.cbz", "/books/b.cbz"],
    currentIndex: 1,
  });
});

// --- bookNavigation, initial page, and return-context boundaries ---

test("NSH-63 slice1: parseBookNavigation supports camelCase currentIndex, truncates floats, and filters invalid items", () => {
  expect(
    parseBookNavigation('{"items":["",123,"/a.cbz","/b.cbz","/c.cbz"],"currentIndex":1.9}'),
  ).toEqual({
    items: ["/a.cbz", "/b.cbz", "/c.cbz"],
    currentIndex: 1,
  });
  expect(parseBookNavigation('{"items":["/a.cbz","/b.cbz"],"current_index":"bad"}')).toEqual({
    items: ["/a.cbz", "/b.cbz"],
    currentIndex: 0,
  });
});

test("NSH-63 slice1: stepBookNavigation guards null, single-item, and both ends", () => {
  expect(stepBookNavigation(null, 1)).toBeNull();
  expect(stepBookNavigation(undefined, -1)).toBeNull();
  expect(stepBookNavigation({ items: ["/only.cbz"], currentIndex: 0 }, 1)).toBeNull();
  expect(stepBookNavigation({ items: ["/a.cbz", "/b.cbz"], currentIndex: 1 }, 1)).toBeNull();
  expect(stepBookNavigation({ items: ["/a.cbz", "/b.cbz"], currentIndex: 0 }, -1)).toBeNull();
});

test("NSH-63 slice1: resolveInitialPageIndex handles Windows backslashes and basename fallback", () => {
  const pages = [{ name: "dir\\001.png" }, { name: "dir/002.WEBP" }];
  expect(resolveInitialPageIndex(pages, "001.png")).toBe(0);
  expect(resolveInitialPageIndex(pages, "other/002.webp")).toBe(1);
  expect(resolveInitialPageIndex(pages, "")).toBe(0);
});

test("NSH-63 slice1: createSkwirReturnContext and updateReturnContextPage normalize pageIndex and bookNavigation", () => {
  expect(updateReturnContextPage(null, 3)).toBeNull();

  const nav = { items: ["/a.cbz", "/b.cbz"], currentIndex: 0 };
  const ctx = createSkwirReturnContext({
    origin: "native",
    location: "/Volumes/Manga",
    selectedTag: "artist:demo",
    searchQuery: "demo",
    viewMode: "list",
    sourcePath: "/a.cbz",
    lastPageIndex: -3.7,
    bookNavigation: nav,
  });
  expect(ctx.lastPageIndex).toBe(0);

  const preserved = updateReturnContextPage(ctx, 4.9);
  expect(preserved?.lastPageIndex).toBe(4);
  expect(preserved?.bookNavigation).toEqual(nav);

  const cleared = updateReturnContextPage(preserved, -1, "/b.cbz", null);
  expect(cleared?.sourcePath).toBe("/b.cbz");
  expect(cleared?.lastPageIndex).toBe(0);
  expect(cleared?.bookNavigation).toBeNull();
});

test("NSH-63 slice1: resolveReturnRestorePlan respects native availability and virtual query paths", () => {
  const nativeCtx = createSkwirReturnContext({
    origin: "native",
    location: "/Volumes/Manga",
    selectedTag: "series:x",
    searchQuery: "x",
    viewMode: "grid",
    sourcePath: "/Volumes/Manga/01.cbz",
  });

  const fallbackPlan = resolveReturnRestorePlan(nativeCtx, false);
  expect(fallbackPlan.nativeMode).toBe(false);
  expect(fallbackPlan.currentDir).toBe("/Volumes/Manga");
  expect(fallbackPlan.syncNativeLocation).toBeNull();
  expect(fallbackPlan.selectedTag).toBe("series:x");
  expect(fallbackPlan.searchQuery).toBe("x");
  expect(fallbackPlan.viewMode).toBe("grid");

  expect(isNavigableSkwirPath("")).toBe(false);
  expect(isNavigableSkwirPath("query:tag:abc")).toBe(false);
  expect(isNavigableSkwirPath("/Volumes/Manga")).toBe(true);

  const emptyLocPlan = resolveReturnRestorePlan(
    { ...nativeCtx, location: "" },
    true,
  );
  expect(emptyLocPlan.nativeMode).toBe(true);
  expect(emptyLocPlan.currentDir).toBeNull();
  expect(emptyLocPlan.syncNativeLocation).toBeNull();
});

// --- Page mapping, subtitle, and event contract boundaries ---

test("NSH-63 slice1: buildRossiReaderPages applies tag fallback short -> text -> raw and handles edge extensions", () => {
  const src = makeSource({
    path: "/books/edge",
    kind: "folder",
    pages: [
      { index: 0, name: "trailing.", size: 10 },
      { index: 1, name: "a.b.jxl", size: 2048 },
    ],
    tags: [
      { raw: "ns:raw_only", text: "", short: "", inSidecar: false },
      { raw: "ns:text_fb", text: "text_fb", short: "", inSidecar: true },
      { raw: "ns:short_win", text: "text_lose", short: "short_win", inSidecar: true },
    ],
  });
  const pages = buildRossiReaderPages(src, {
    0: {
      uri: "file:///tmp/0.png",
      width: 0,
      height: 0,
      pageName: "trailing.",
      pageIndex: 0,
      pageCount: 2,
    },
    1: {
      uri: "file:///tmp/1.jxl",
      width: 900,
      height: 1200,
      pageName: "a.b.jxl",
      pageIndex: 1,
      pageCount: 2,
    },
  });
  expect(pages[0]?.format).toBe(undefined);
  expect(pages[0]?.width).toBe(undefined);
  expect(pages[0]?.height).toBe(undefined);
  expect(pages[0]?.tags).toEqual(["ns:raw_only", "text_fb", "short_win"]);
  expect(pages[1]?.format).toBe("JXL");
  expect(pages[1]?.width).toBe(900);
  expect(pages[1]?.height).toBe(1200);
});

test("NSH-63 slice1: formatSkwirReaderSubtitle clamps bounds and omits single-book and zero-dimension segments", () => {
  expect(
    formatSkwirReaderSubtitle(
      { kind: "folder", pageCount: 0 },
      -4,
      { items: ["/only"], currentIndex: 0 },
      { width: 0, height: 100 },
    ),
  ).toBe("Wulfperl FOLDER · 第 1 / 1 页");

  expect(
    formatSkwirReaderSubtitle(
      { kind: "archive", pageCount: 3 },
      99,
      { items: ["/1.cbz", "/2.cbz"], currentIndex: 1 },
      { width: 1440, height: 2160 },
    ),
  ).toBe("Wulfperl ARCHIVE · 第 3 / 3 页 · 第 2/2 本 · 1440×2160");
});

test("NSH-63 slice1: normalizeSkwirEvent rejects empty optionChanged and buildSkwirThemePalette emits #RRGGBB hex", () => {
  expect(normalizeSkwirEvent({ type: "optionChanged" })).toBeNull();
  expect(
    normalizeSkwirEvent({ type: "toggleFavorite", path: "/a/b/c", isDirectory: true }),
  ).toEqual({
    type: "toggleFavorite",
    path: "/a/b/c",
    name: "c",
    isDirectory: true,
  });
  const darkPalette = buildSkwirThemePalette(true);
  const lightPalette = buildSkwirThemePalette(false);
  expect(darkPalette.bg).toMatch(/^#[0-9A-Fa-f]{6}$/);
  expect(lightPalette.bg).toMatch(/^#[0-9A-Fa-f]{6}$/);
});

// --- SkwirReaderSessionController concurrency & failure recovery ---

test("NSH-63 slice1: allows switching to a different source while opening, and rejects stale completeOpen", () => {
  const controller = new SkwirReaderSessionController();
  const first = controller.beginOpen({
    source: "/books/a.cbz",
    origin: "browser",
    location: "/books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  const second = controller.beginOpen({
    source: "/books/b.cbz",
    origin: "browser",
    location: "/books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  expect(first?.epoch).toBe(1);
  expect(second?.epoch).toBe(2);

  expect(controller.completeOpen(first!.epoch, makeSource({ path: "/books/a.cbz" }))).toBeNull();
  expect(controller.snapshot.phase).toBe("opening");

  expect(controller.completeOpen(second!.epoch, makeSource({ path: "/books/b.cbz" }))).toEqual({
    initialPageIndex: 0,
  });
  expect(controller.snapshot.phase).toBe("reading");
});

test("NSH-63 slice1: failOpen during a book-step switch restores reading phase, and close invalidates epoch", () => {
  const controller = new SkwirReaderSessionController();
  const launch = controller.beginOpen({
    source: "/books/vol01.cbz",
    bookNavigation: { items: ["/books/vol01.cbz", "/books/vol02.cbz"], currentIndex: 0 },
    origin: "native",
    location: "/books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  controller.completeOpen(launch!.epoch, makeSource());

  const stepReq = controller.prepareBookStep(1);
  expect(stepReq?.epoch).toBe(2);
  expect(controller.snapshot.phase).toBe("opening");

  expect(controller.failOpen(stepReq!.epoch)).toBe(true);
  expect(controller.snapshot.phase).toBe("reading");

  const restore = controller.closeAndBuildRestorePlan(true);
  expect(restore?.nativeMode).toBe(true);
  expect(controller.snapshot.epoch).toBe(3);
  expect(
    controller.recordRenderedPage(stepReq!.epoch, {
      uri: "file:///tmp/late.png",
      width: 800,
      height: 1200,
      pageName: "001.png",
      pageIndex: 0,
      pageCount: 3,
    }),
  ).toBe(false);
  expect(controller.setPageIndex(5)).toBe(0);
  expect(controller.prepareBookStep(1)).toBeNull();
});

// Note: Static filesystem audits using node:fs/node:path (Cargo.toml, lib.rs,
// AppWorkspacePages.tsx, and source import scans) were removed here because
// the NSH test runtime does not expose node:* modules or import.meta.dir.
// Keep those checks in host-side / bun:test suites (e.g. src/skwirReaderBridge.test.ts).

test("Skwir keeps RGB channels of M3 CSS colors when stripping trailing alpha", () => {
  const palette = buildSkwirThemePalette(true, {
    bg: "#1b1111ff", sidebar: "#271d1dff", surface: "#000000ff",
    text: "#f0dedeff", border: "#52434380", accent: "#ffaabb",
  });
  expect(palette.bg).toBe("#1B1111");
  expect(palette.sidebar).toBe("#271D1D");
  expect(palette.surface).toBe("#000000");
  expect(palette.text).toBe("#F0DEDE");
  expect(palette.border).toBe("#524343");
  expect(palette.accent).toBe("#FFAABB");
});
