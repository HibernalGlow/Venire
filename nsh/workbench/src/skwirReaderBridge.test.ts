import { expect, test } from "nsh/test";
import {
  dispatchSkwirEvent,
  parseBookNavigation,
  resolveInitialPageIndex,
} from "./skwirOpenContract";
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
} from "./skwirReaderBridge";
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
    size: 1024,
    modifiedSecs: 1_700_000_000,
    hasChildren: false,
    tags: [],
    ...overrides,
  };
}

function makeSource(
  path: string,
  name: string,
  kind: string,
  pageNames: readonly string[],
): WulfperlSourceInfo {
  return {
    path,
    name,
    kind,
    pageCount: pageNames.length,
    totalBytes: pageNames.length * 1024,
    pages: pageNames.map((n, index) => ({ index, name: n, size: 1024 })),
    tags: [
      { raw: "artist:wlop", text: "artist:wlop", short: "wlop", inSidecar: true },
      { raw: "comic", text: "comic", short: "comic", inSidecar: false },
    ],
  };
}

// resolveSkwirEntryClickAction (image / archive / folder routing)
const ENTRY_CLICK_SIBLINGS: readonly WulfperlFileEntry[] = [
  makeEntry({ path: "/books/ch01", name: "ch01", isDir: true, hasChildren: true }),
  makeEntry({ path: "/books/ch02", name: "ch02", isDir: true, hasChildren: true }),
  makeEntry({ path: "/books/vol01.cbz", name: "vol01.cbz", isArchive: true }),
  makeEntry({ path: "/books/vol02.zip", name: "vol02.zip", isArchive: true }),
  makeEntry({ path: "/books/vol03.cbr", name: "vol03.cbr", isArchive: true }),
  makeEntry({ path: "/books/001.png", name: "001.png", isImage: true }),
  makeEntry({ path: "/books/002.webp", name: "002.webp", isImage: true }),
  makeEntry({ path: "/books/clip.mp4", name: "clip.mp4", isVideo: true }),
];

test("resolveSkwirEntryClickAction: clicking an archive launches NSH Reader with sibling archive bookNavigation", () => {
  const action = resolveSkwirEntryClickAction(
    ENTRY_CLICK_SIBLINGS[3]!,
    "/books",
    ENTRY_CLICK_SIBLINGS,
  );
  expect(action).toEqual({
    action: "open_reader",
    source: "/books/vol02.zip",
    bookNavigation: {
      items: ["/books/vol01.cbz", "/books/vol02.zip", "/books/vol03.cbr"],
      currentIndex: 1,
    },
  });
});

test("resolveSkwirEntryClickAction: clicking an image launches NSH Reader on parent directory with initialPageName", () => {
  const action = resolveSkwirEntryClickAction(
    ENTRY_CLICK_SIBLINGS[6]!,
    "/books",
    ENTRY_CLICK_SIBLINGS,
  );
  expect(action).toEqual({
    action: "open_reader",
    source: "/books",
    initialPageName: "002.webp",
    bookNavigation: null,
  });
});

test("resolveSkwirEntryClickAction: clicking a folder browses by default, and opens in Reader when openFolderAsComic or penetrationEnabled", () => {
  expect(
    resolveSkwirEntryClickAction(ENTRY_CLICK_SIBLINGS[0]!, "/books", ENTRY_CLICK_SIBLINGS),
  ).toEqual({
    action: "browse_directory",
    path: "/books/ch01",
  });

  expect(
    resolveSkwirEntryClickAction(ENTRY_CLICK_SIBLINGS[0]!, "/books", ENTRY_CLICK_SIBLINGS, {
      openFolderAsComic: true,
    }),
  ).toEqual({
    action: "open_reader",
    source: "/books/ch01",
    bookNavigation: {
      items: ["/books/ch01", "/books/ch02"],
      currentIndex: 0,
    },
  });

  expect(
    resolveSkwirEntryClickAction(ENTRY_CLICK_SIBLINGS[1]!, "/books", ENTRY_CLICK_SIBLINGS, {
      penetrationEnabled: true,
    }),
  ).toEqual({
    action: "open_reader",
    source: "/books/ch02",
    bookNavigation: {
      items: ["/books/ch01", "/books/ch02"],
      currentIndex: 1,
    },
  });

  expect(
    resolveSkwirEntryClickAction(ENTRY_CLICK_SIBLINGS[1]!, "/books", ENTRY_CLICK_SIBLINGS, {
      penetrationEnabled: true,
      forceEnter: true,
    }),
  ).toEqual({
    action: "browse_directory",
    path: "/books/ch02",
  });
});

test("resolveSkwirEntryClickAction: video opens its own file without archive navigation", () => {
  expect(
    resolveSkwirEntryClickAction(ENTRY_CLICK_SIBLINGS[7]!, "/books", ENTRY_CLICK_SIBLINGS),
  ).toEqual({
    action: "open_reader",
    source: "/books/clip.mp4",
    bookNavigation: null,
  });
});

// SkwirReaderSessionController end-to-end call chain & return context
test("SkwirReaderSessionController: native Skwir open event -> NSH Reader pages & tags -> prev/next book -> restore native mode & location", () => {
  const controller = new SkwirReaderSessionController();
  let lastNativeLoc = "/Volumes/Books/Manga";

  let launched = null as ReturnType<SkwirReaderSessionController["beginOpen"]>;
  dispatchSkwirEvent(
    {
      type: "open",
      source: "/Volumes/Books/Manga/vol02.cbz",
      initialPageName: "002.JPG",
      bookNavigationJson:
        '{"items":["/Volumes/Books/Manga/vol01.cbz","/Volumes/Books/Manga/vol02.cbz","/Volumes/Books/Manga/vol03.cbz"],"current_index":1}',
    },
    {
      onOpen: (source, initialPageName, bookNavigationJson) => {
        launched = controller.beginOpen({
          source,
          initialPageName,
          bookNavigationJson,
          origin: "native",
          location: lastNativeLoc,
          selectedTag: null,
          searchQuery: "",
          viewMode: "grid",
        });
      },
    },
  );

  expect(launched).not.toBeNull();
  expect(launched!.epoch).toBe(1);
  expect(launched!.returnContext.origin).toBe("native");
  expect(launched!.returnContext.location).toBe("/Volumes/Books/Manga");

  // Re-entrant duplicate click on same source while opening is ignored
  const dup = controller.beginOpen({
    source: "/Volumes/Books/Manga/vol02.cbz",
    origin: "native",
    location: lastNativeLoc,
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  expect(dup).toBeNull();

  const vol2 = makeSource("/Volumes/Books/Manga/vol02.cbz", "vol02.cbz", "archive", [
    "pages/001.png",
    "pages/002.jpg",
    "pages/003.webp",
  ]);
  const completed = controller.completeOpen(launched!.epoch, vol2, launched!.initialPageName);
  expect(completed).toEqual({ initialPageIndex: 1 });
  expect(controller.snapshot.currentPageIndex).toBe(1);

  // Record decoded page and build RossiReaderPageMeta[]
  expect(
    controller.recordRenderedPage(launched!.epoch, {
      uri: "file:///tmp/page2.png",
      width: 1200,
      height: 1800,
      pageName: "pages/002.jpg",
      pageIndex: 1,
      pageCount: 3,
    }),
  ).toBe(true);

  const rossiPages = buildRossiReaderPages(vol2, controller.snapshot.renderedPages);
  expect(rossiPages).toHaveLength(3);
  expect(rossiPages[1]).toMatchObject({
    id: "/Volumes/Books/Manga/vol02.cbz#1",
    fileName: "pages/002.jpg",
    src: "file:///tmp/page2.png",
    width: 1200,
    height: 1800,
    format: "JPG",
    tags: ["wlop", "comic"],
  });

  expect(
    formatSkwirReaderSubtitle(
      vol2,
      1,
      controller.snapshot.bookNavigation,
      controller.snapshot.renderedPages[1],
    ),
  ).toBe("Wulfperl ARCHIVE · 第 2 / 3 页 · 第 2/3 本 · 1200×1800");

  // Step to next book: preserves original native return context and increments epoch
  const nextLaunch = controller.prepareBookStep(1);
  expect(nextLaunch).not.toBeNull();
  expect(nextLaunch!.epoch).toBe(2);
  expect(nextLaunch!.source).toBe("/Volumes/Books/Manga/vol03.cbz");
  expect(nextLaunch!.bookNavigation?.currentIndex).toBe(2);
  expect(nextLaunch!.returnContext.origin).toBe("native");
  expect(nextLaunch!.returnContext.location).toBe("/Volumes/Books/Manga");

  // Stale render result from epoch 1 is discarded
  expect(
    controller.recordRenderedPage(1, {
      uri: "file:///tmp/stale.png",
      width: 800,
      height: 1000,
      pageName: "pages/001.png",
      pageIndex: 0,
      pageCount: 3,
    }),
  ).toBe(false);

  const vol3 = makeSource("/Volumes/Books/Manga/vol03.cbz", "vol03.cbz", "archive", [
    "001.png",
    "002.png",
  ]);
  expect(controller.completeOpen(nextLaunch!.epoch, vol3)).toEqual({ initialPageIndex: 0 });
  expect(controller.setPageIndex(1)).toBe(1);

  // Close Reader -> restores native Skwir mode and original location
  const plan = controller.closeAndBuildRestorePlan(true);
  expect(plan).not.toBeNull();
  expect(plan!.nativeMode).toBe(true);
  expect(plan!.syncNativeLocation).toBe("/Volumes/Books/Manga");
  expect(plan!.currentDir).toBe("/Volumes/Books/Manga");
  expect(plan!.returnContext.lastPageIndex).toBe(1);
  expect(plan!.returnContext.sourcePath).toBe("/Volumes/Books/Manga/vol03.cbz");
  expect(controller.snapshot.phase).toBe("idle");
});

test("SkwirReaderSessionController: browser origin restores directory, tag filter, search query, and list view mode", () => {
  const controller = new SkwirReaderSessionController();
  const launch = controller.beginOpen({
    source: "/Users/demo/Gallery",
    initialPageName: "03.png",
    origin: "browser",
    location: "/Users/demo/Gallery",
    selectedTag: "artist:wlop",
    searchQuery: "wlop",
    viewMode: "list",
  });
  expect(launch).not.toBeNull();

  const dirSrc = makeSource("/Users/demo/Gallery", "Gallery", "folder", [
    "01.png",
    "02.png",
    "03.png",
  ]);
  expect(controller.completeOpen(launch!.epoch, dirSrc, "03.png")).toEqual({
    initialPageIndex: 2,
  });

  const plan = controller.closeAndBuildRestorePlan(true);
  expect(plan).not.toBeNull();
  expect(plan!.nativeMode).toBe(false);
  expect(plan!.syncNativeLocation).toBeNull();
  expect(plan!.currentDir).toBe("/Users/demo/Gallery");
  expect(plan!.selectedTag).toBe("artist:wlop");
  expect(plan!.searchQuery).toBe("wlop");
  expect(plan!.viewMode).toBe("list");
  expect(plan!.returnContext.lastPageIndex).toBe(2);
});

test("SkwirReaderSessionController: virtual query native location does not clobber currentDir or emit invalid navigate", () => {
  const plan = resolveReturnRestorePlan(
    {
      origin: "native",
      location: "query:tag:wlop in:/Volumes/Books",
      selectedTag: null,
      searchQuery: "",
      viewMode: "grid",
      sourcePath: "/Volumes/Books/a.cbz",
      lastPageIndex: 4,
      bookNavigation: null,
    },
    true,
  );
  expect(plan.nativeMode).toBe(true);
  expect(plan.currentDir).toBeNull();
  expect(plan.syncNativeLocation).toBeNull();

  const fallbackPlan = resolveReturnRestorePlan(plan.returnContext, false);
  expect(fallbackPlan.nativeMode).toBe(false);
});

test("SkwirReaderSessionController: stepBookNavigation respects boundaries and sibling navigation requires >1 item", () => {
  const single = buildSiblingBookNavigation(
    [makeEntry({ path: "/a.cbz", name: "a.cbz", isArchive: true })],
    "/a.cbz",
    "archive",
  );
  expect(single).toBeNull();

  const nav = parseBookNavigation('{"items":["/a.cbz","/b.cbz"],"current_index":0}');
  expect(stepBookNavigation(nav, -1)).toBeNull();
  expect(stepBookNavigation(nav, 1)).toEqual({
    nextPath: "/b.cbz",
    nextNavigation: { items: ["/a.cbz", "/b.cbz"], currentIndex: 1 },
  });
  expect(resolveInitialPageIndex([{ name: "a/1.png" }, { name: "a/2.png" }], "2.PNG")).toBe(1);
});

// SkwirReaderSessionController edge cases & metadata completeness
test("SkwirReaderSessionController edge cases: beginOpen rejects empty source and failOpen respects epoch isolation", () => {
  const controller = new SkwirReaderSessionController();
  expect(
    controller.beginOpen({
      source: "",
      origin: "browser",
      location: "/books",
      selectedTag: null,
      searchQuery: "",
      viewMode: "grid",
    }),
  ).toBeNull();

  const first = controller.beginOpen({
    source: "/books/a.cbz",
    origin: "browser",
    location: "/books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  expect(first).not.toBeNull();

  // Stale epoch failOpen is ignored
  expect(controller.failOpen(first!.epoch + 99)).toBe(false);
  expect(controller.snapshot.phase).toBe("opening");

  // Matching epoch transitions back to idle while preserving returnContext for error-banner close
  expect(controller.failOpen(first!.epoch)).toBe(true);
  expect(controller.snapshot.phase).toBe("idle");
  const errorClosePlan = controller.closeAndBuildRestorePlan(true);
  expect(errorClosePlan?.currentDir).toBe("/books");
  expect(errorClosePlan?.nativeMode).toBe(false);
  // Subsequent close when already cleared returns null
  expect(controller.closeAndBuildRestorePlan(true)).toBeNull();
});

test("SkwirReaderSessionController edge cases: setPageIndex clamps bounds and buildRossiReaderPages handles unrendered pages & missing extensions", () => {
  const controller = new SkwirReaderSessionController();
  const launch = controller.beginOpen({
    source: "/books/raw",
    origin: "browser",
    location: "/books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  const src: WulfperlSourceInfo = {
    path: "/books/raw",
    name: "raw",
    kind: "folder",
    pageCount: 2,
    totalBytes: 0,
    pages: [
      { index: 0, name: "cover", size: 0 },
      { index: 1, name: "002.avif", size: 2048 },
    ],
    tags: [{ raw: "", text: "", short: "", inSidecar: false }],
  };
  controller.completeOpen(launch!.epoch, src);
  expect(controller.setPageIndex(-5)).toBe(0);
  expect(controller.setPageIndex(99)).toBe(1);
  expect(controller.prepareBookStep(1)).toBeNull();

  const pages = buildRossiReaderPages(src);
  expect(pages[0]).toEqual({
    id: "/books/raw#0",
    index: 0,
    title: "cover",
    fileName: "cover",
    caption: "cover",
    src: undefined,
    thumbnailUrl: undefined,
    width: undefined,
    height: undefined,
    fileSizeBytes: undefined,
    format: undefined,
    tags: [],
    sourceUrl: "/books/raw",
  });
  expect(pages[1]).toMatchObject({
    format: "AVIF",
    fileSizeBytes: 2048,
    sourceUrl: "/books/raw",
  });
});

test("createSkwirReturnContext: clamps empty-page, out-of-bounds, negative, non-finite pages and sanitizes metadata", () => {
  const base = {
    origin: "browser" as const,
    location: "/books",
    selectedTag: "artist:wlop",
    searchQuery: "wlop",
    viewMode: "grid" as const,
    sourcePath: "/books/vol01.cbz",
  };

  // Negative and non-finite page indices normalize to 0
  expect(createSkwirReturnContext({ ...base, lastPageIndex: -7 }).lastPageIndex).toBe(0);
  expect(createSkwirReturnContext({ ...base, lastPageIndex: -0.5 }).lastPageIndex).toBe(0);
  expect(createSkwirReturnContext({ ...base, lastPageIndex: Number.NaN }).lastPageIndex).toBe(0);
  expect(createSkwirReturnContext({ ...base, lastPageIndex: Number.POSITIVE_INFINITY }).lastPageIndex).toBe(0);
  expect(createSkwirReturnContext({ ...base, lastPageIndex: Number.NEGATIVE_INFINITY }).lastPageIndex).toBe(0);

  // Empty pageCount (0 or negative) forces lastPageIndex to 0
  expect(createSkwirReturnContext({ ...base, lastPageIndex: 5, pageCount: 0 }).lastPageIndex).toBe(0);
  expect(createSkwirReturnContext({ ...base, lastPageIndex: 5, pageCount: -3 }).lastPageIndex).toBe(0);

  // Out-of-bounds pageIndex clamps to pageCount - 1 and floors fractional values
  expect(createSkwirReturnContext({ ...base, lastPageIndex: 12, pageCount: 3 }).lastPageIndex).toBe(2);
  expect(createSkwirReturnContext({ ...base, lastPageIndex: 2.9, pageCount: 5 }).lastPageIndex).toBe(2);

  // Blank initialPageName becomes undefined; out-of-bounds/empty bookNavigation is normalized
  const blankMeta = createSkwirReturnContext({
    ...base,
    initialPageName: "   ",
    bookNavigation: { items: [], currentIndex: 2 },
  });
  expect(blankMeta.initialPageName).toBeUndefined();
  expect(blankMeta.bookNavigation).toBeNull();

  const clampedNav = createSkwirReturnContext({
    ...base,
    initialPageName: "001.png",
    bookNavigation: { items: ["/books/a.cbz", "", "/books/b.cbz"], currentIndex: 9 },
  });
  expect(clampedNav.initialPageName).toBe("001.png");
  expect(clampedNav.bookNavigation).toEqual({
    items: ["/books/a.cbz", "/books/b.cbz"],
    currentIndex: 1,
  });
});

test("updateReturnContextPage: handles null ctx, empty pages, out-of-bounds/negative/NaN pages, and empty sourcePath", () => {
  expect(updateReturnContextPage(null, 3)).toBeNull();

  const initial = createSkwirReturnContext({
    origin: "native",
    location: "/Volumes/Books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
    sourcePath: "/Volumes/Books/vol01.cbz",
    lastPageIndex: 2,
    bookNavigation: { items: ["/Volumes/Books/vol01.cbz", "/Volumes/Books/vol02.cbz"], currentIndex: 0 },
  });

  // Empty pageCount resets page index to 0 and empty sourcePath preserves existing path
  const emptyUpdated = updateReturnContextPage(initial, 4, "", undefined, 0);
  expect(emptyUpdated?.lastPageIndex).toBe(0);
  expect(emptyUpdated?.sourcePath).toBe("/Volumes/Books/vol01.cbz");
  expect(emptyUpdated?.bookNavigation).toEqual(initial.bookNavigation);

  // Negative & NaN & Infinity normalize to 0; out-of-bounds clamps to pageCount - 1
  expect(updateReturnContextPage(initial, -4, undefined, undefined, 5)?.lastPageIndex).toBe(0);
  expect(updateReturnContextPage(initial, Number.NaN, undefined, undefined, 5)?.lastPageIndex).toBe(0);
  expect(updateReturnContextPage(initial, Number.POSITIVE_INFINITY, undefined, undefined, 5)?.lastPageIndex).toBe(0);
  expect(updateReturnContextPage(initial, 99, undefined, undefined, 4)?.lastPageIndex).toBe(3);

  // Negative bookNavigation index clamps to 0; explicit null clears navigation
  const navUpdated = updateReturnContextPage(
    initial,
    1,
    "/Volumes/Books/vol02.cbz",
    { items: ["/Volumes/Books/vol01.cbz", "/Volumes/Books/vol02.cbz"], currentIndex: -3 },
    4,
  );
  expect(navUpdated?.sourcePath).toBe("/Volumes/Books/vol02.cbz");
  expect(navUpdated?.bookNavigation?.currentIndex).toBe(0);
  expect(updateReturnContextPage(navUpdated, 1, undefined, null, 4)?.bookNavigation).toBeNull();
});

test("resolveReturnRestorePlan: sanitizes empty/out-of-bounds/negative pages, blank locations, and empty-source controller close", () => {
  const rawCtx = {
    origin: "native" as const,
    location: "   ",
    selectedTag: "comic",
    searchQuery: "test",
    viewMode: "list" as const,
    sourcePath: "/books/empty.cbz",
    initialPageName: "",
    lastPageIndex: -9,
    bookNavigation: { items: ["/books/a.cbz"], currentIndex: 4 },
  };

  const negativePlan = resolveReturnRestorePlan(rawCtx, true, 3);
  expect(negativePlan.nativeMode).toBe(true);
  expect(negativePlan.currentDir).toBeNull();
  expect(negativePlan.syncNativeLocation).toBeNull();
  expect(negativePlan.returnContext.lastPageIndex).toBe(0);
  expect(negativePlan.returnContext.initialPageName).toBeUndefined();
  expect(negativePlan.returnContext.bookNavigation).toEqual({
    items: ["/books/a.cbz"],
    currentIndex: 0,
  });

  // Out-of-bounds & empty pageCount clamping on restore
  expect(resolveReturnRestorePlan({ ...rawCtx, lastPageIndex: 15 }, true, 4).returnContext.lastPageIndex).toBe(3);
  expect(resolveReturnRestorePlan({ ...rawCtx, lastPageIndex: 15 }, true, 0).returnContext.lastPageIndex).toBe(0);
  expect(resolveReturnRestorePlan({ ...rawCtx, lastPageIndex: Number.NaN }, false, 4).returnContext.lastPageIndex).toBe(0);

  // Empty-source controller lifecycle keeps lastPageIndex === 0 across NaN/negative/overflow setPageIndex & close
  const controller = new SkwirReaderSessionController();
  const launch = controller.beginOpen({
    source: "/books/empty.cbz",
    origin: "native",
    location: "/books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  const emptySrc = makeSource("/books/empty.cbz", "empty.cbz", "archive", []);
  expect(controller.completeOpen(launch!.epoch, emptySrc)).toEqual({ initialPageIndex: 0 });
  expect(controller.setPageIndex(5)).toBe(0);
  expect(controller.setPageIndex(-2)).toBe(0);
  expect(controller.setPageIndex(Number.NaN)).toBe(0);
  const closePlan = controller.closeAndBuildRestorePlan(true);
  expect(closePlan?.nativeMode).toBe(true);
  expect(closePlan?.currentDir).toBe("/books");
  expect(closePlan?.returnContext.lastPageIndex).toBe(0);
});

// Android / Ptilo zero-Skwir isolation guard (moved out of pure nsh/test unit suite):
// The previous readFileSync/join regex scan over `skwirOpenContract.ts` and
// `skwirReaderBridge.ts` (asserting no `venire-skwir-native`, `nsh-platform-macos`,
// `nsh` imports, and no `dlopen|dlsym` references) requires filesystem access and
// is handed off to CI / static lint scripts so this file stays strictly pure `nsh/test`.
