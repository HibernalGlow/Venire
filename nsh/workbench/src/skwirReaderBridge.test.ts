import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  dispatchSkwirEvent,
  parseBookNavigation,
  resolveInitialPageIndex,
} from "./skwirOpenContract";
import {
  SkwirReaderSessionController,
  buildRossiReaderPages,
  buildSiblingBookNavigation,
  formatSkwirReaderSubtitle,
  resolveReturnRestorePlan,
  resolveSkwirEntryClickAction,
  stepBookNavigation,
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

describe("resolveSkwirEntryClickAction (image / archive / folder routing)", () => {
  const siblings: readonly WulfperlFileEntry[] = [
    makeEntry({ path: "/books/ch01", name: "ch01", isDir: true, hasChildren: true }),
    makeEntry({ path: "/books/ch02", name: "ch02", isDir: true, hasChildren: true }),
    makeEntry({ path: "/books/vol01.cbz", name: "vol01.cbz", isArchive: true }),
    makeEntry({ path: "/books/vol02.zip", name: "vol02.zip", isArchive: true }),
    makeEntry({ path: "/books/vol03.cbr", name: "vol03.cbr", isArchive: true }),
    makeEntry({ path: "/books/001.png", name: "001.png", isImage: true }),
    makeEntry({ path: "/books/002.webp", name: "002.webp", isImage: true }),
    makeEntry({ path: "/books/clip.mp4", name: "clip.mp4", isVideo: true }),
  ];

  test("clicking an archive launches NSH Reader with sibling archive bookNavigation", () => {
    const action = resolveSkwirEntryClickAction(siblings[3]!, "/books", siblings);
    expect(action).toEqual({
      action: "open_reader",
      source: "/books/vol02.zip",
      bookNavigation: {
        items: ["/books/vol01.cbz", "/books/vol02.zip", "/books/vol03.cbr"],
        currentIndex: 1,
      },
    });
  });

  test("clicking an image launches NSH Reader on parent directory with initialPageName", () => {
    const action = resolveSkwirEntryClickAction(siblings[6]!, "/books", siblings);
    expect(action).toEqual({
      action: "open_reader",
      source: "/books",
      initialPageName: "002.webp",
      bookNavigation: null,
    });
  });

  test("clicking a folder browses by default, and opens in Reader when openFolderAsComic or penetrationEnabled", () => {
    expect(resolveSkwirEntryClickAction(siblings[0]!, "/books", siblings)).toEqual({
      action: "browse_directory",
      path: "/books/ch01",
    });

    expect(
      resolveSkwirEntryClickAction(siblings[0]!, "/books", siblings, {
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
      resolveSkwirEntryClickAction(siblings[1]!, "/books", siblings, {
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
      resolveSkwirEntryClickAction(siblings[1]!, "/books", siblings, {
        penetrationEnabled: true,
        forceEnter: true,
      }),
    ).toEqual({
      action: "browse_directory",
      path: "/books/ch02",
    });
  });

  test("unsupported media returns unsupported action", () => {
    expect(resolveSkwirEntryClickAction(siblings[7]!, "/books", siblings)).toEqual({
      action: "unsupported",
      path: "/books/clip.mp4",
    });
  });
});

describe("SkwirReaderSessionController end-to-end call chain & return context", () => {
  test("native Skwir open event -> NSH Reader pages & tags -> prev/next book -> restore native mode & location", () => {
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

  test("browser origin restores directory, tag filter, search query, and list view mode", () => {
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

  test("virtual query: native location does not clobber currentDir or emit invalid navigate", () => {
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

  test("stepBookNavigation respects boundaries and sibling navigation requires >1 item", () => {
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
});

describe("SkwirReaderSessionController edge cases & metadata completeness", () => {
  test("beginOpen rejects empty source and failOpen respects epoch isolation", () => {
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

  test("setPageIndex clamps bounds and buildRossiReaderPages handles unrendered pages & missing extensions", () => {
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
});

describe("Android / Ptilo zero-Skwir isolation guard", () => {
  test("pure Skwir contract and reader bridge modules contain zero native macOS/Skwir imports", () => {
    const contractSrc = readFileSync(join(import.meta.dir, "skwirOpenContract.ts"), "utf8");
    const bridgeSrc = readFileSync(join(import.meta.dir, "skwirReaderBridge.ts"), "utf8");
    for (const src of [contractSrc, bridgeSrc]) {
      expect(src).not.toMatch(/from\s+["']venire-skwir-native["']/);
      expect(src).not.toMatch(/from\s+["']nsh-platform-macos["']/);
      expect(src).not.toMatch(/from\s+["']nsh["']/);
      expect(src).not.toMatch(/dlopen|dlsym/);
    }
  });
});
