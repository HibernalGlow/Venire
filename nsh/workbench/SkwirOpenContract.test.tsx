import { expect, test } from "nsh/test";
import {
  buildSkwirSetOptionsCommand,
  classifySkwirOpenTarget,
  dispatchSkwirEvent,
  isNavigableSkwirPath,
  normalizeSkwirEvent,
  parseBookNavigation,
  resolveInitialPageIndex,
} from "./src/skwirOpenContract";
import {
  SkwirReaderSessionController,
  buildRossiReaderPages,
  resolveSkwirEntryClickAction,
  stepBookNavigation,
} from "./src/skwirReaderBridge";

test("parseBookNavigation parses Rossi current_index JSON and clamps bounds", () => {
  const nav = parseBookNavigation(
    '{"items":["/books/a.cbz","/books/b.cbz","/books/c.cbz"],"current_index":1}',
  );
  expect(nav).toEqual({
    items: ["/books/a.cbz", "/books/b.cbz", "/books/c.cbz"],
    currentIndex: 1,
  });

  const clampedHigh = parseBookNavigation(
    '{"items":["/books/a.cbz","/books/b.cbz"],"current_index":9}',
  );
  expect(clampedHigh?.currentIndex).toBe(1);

  const clampedLow = parseBookNavigation(
    '{"items":["/books/a.cbz"],"current_index":-3}',
  );
  expect(clampedLow?.currentIndex).toBe(0);

  expect(parseBookNavigation("")).toBeNull();
  expect(parseBookNavigation("{bad json")).toBeNull();
  expect(parseBookNavigation('{"items":[]}')).toBeNull();
});

test("resolveInitialPageIndex matches exact, basename, and case-insensitive names", () => {
  const pages = [
    { name: "pages/001.png" },
    { name: "pages/002.JPG" },
    { name: "pages/003.webp" },
  ];
  expect(resolveInitialPageIndex(pages, "pages/002.JPG")).toBe(1);
  expect(resolveInitialPageIndex(pages, "003.webp")).toBe(2);
  expect(resolveInitialPageIndex(pages, "002.jpg")).toBe(1);
  expect(resolveInitialPageIndex(pages, "missing.png")).toBe(0);
  expect(resolveInitialPageIndex(pages, undefined)).toBe(0);
  expect(resolveInitialPageIndex([], "001.png")).toBe(0);
});

test("classifySkwirOpenTarget routes archives, images, and directories cleanly", () => {
  expect(
    classifySkwirOpenTarget({ isDir: false, isArchive: true, isImage: false }),
  ).toBe("archive");
  expect(
    classifySkwirOpenTarget({ isDir: false, isArchive: false, isImage: true }),
  ).toBe("image");
  expect(
    classifySkwirOpenTarget({ isDir: true, isArchive: false, isImage: false }),
  ).toBe("folder");
  expect(
    classifySkwirOpenTarget({ isDir: false, isArchive: false, isImage: false }),
  ).toBe("unsupported");
});

test("dispatchSkwirEvent mirrors Rossi skwir_file_view event contract", () => {
  const opened: Array<[string, string | undefined, string | undefined]> = [];
  const locations: string[] = [];
  const favorites: Array<[string, string, boolean]> = [];
  const options: Array<{
    penetrationEnabled?: boolean;
    openFolderInNewTab?: boolean;
    archiveAction?: string;
  }> = [];
  let readyCount = 0;
  let closeCount = 0;
  const failures: string[] = [];

  const handlers = {
    onReady: () => {
      readyCount += 1;
    },
    onLocation: (loc: string) => {
      locations.push(loc);
    },
    onOpen: (src: string, page?: string, nav?: string) => {
      opened.push([src, page, nav]);
    },
    onToggleFavorite: (path: string, name: string, isDir: boolean) => {
      favorites.push([path, name, isDir]);
    },
    onOptionChanged: (opts: {
      penetrationEnabled?: boolean;
      openFolderInNewTab?: boolean;
      archiveAction?: string;
    }) => {
      options.push(opts);
    },
    onClose: () => {
      closeCount += 1;
    },
    onFailed: (reason: string) => {
      failures.push(reason);
    },
  };

  dispatchSkwirEvent({ type: "ready", location: "/Volumes/Books" }, handlers);
  dispatchSkwirEvent(
    { type: "location", location: "query:ext:cbz in:/Volumes/Books" },
    handlers,
  );
  dispatchSkwirEvent(
    {
      type: "open",
      source: "/Volumes/Books/vol1.cbz",
      initialPageName: "03.png",
      bookNavigationJson: '{"items":["/a.cbz","/Volumes/Books/vol1.cbz"],"current_index":1}',
    },
    handlers,
  );
  dispatchSkwirEvent(
    {
      type: "toggleFavorite",
      path: "/Volumes/Books/fav",
      name: "fav",
      isDirectory: true,
    },
    handlers,
  );
  dispatchSkwirEvent(
    {
      type: "optionChanged",
      penetrationEnabled: false,
      openFolderInNewTab: true,
      archiveAction: "browse_virtual",
    },
    handlers,
  );
  dispatchSkwirEvent({ type: "close" }, handlers);
  dispatchSkwirEvent({ type: "failed", reason: "missing dylib" }, handlers);

  expect(readyCount).toBe(1);
  expect(locations).toEqual(["/Volumes/Books", "query:ext:cbz in:/Volumes/Books"]);
  expect(isNavigableSkwirPath(locations[0]!)).toBe(true);
  expect(isNavigableSkwirPath(locations[1]!)).toBe(false);
  expect(opened).toEqual([
    [
      "/Volumes/Books/vol1.cbz",
      "03.png",
      '{"items":["/a.cbz","/Volumes/Books/vol1.cbz"],"current_index":1}',
    ],
  ]);
  expect(favorites).toEqual([["/Volumes/Books/fav", "fav", true]]);
  expect(options).toEqual([
    {
      penetrationEnabled: false,
      openFolderInNewTab: true,
      archiveAction: "browse_virtual",
    },
  ]);
  expect(closeCount).toBe(1);
  expect(failures).toEqual(["missing dylib"]);

  expect(normalizeSkwirEvent({ type: "open" })).toBeNull();
  expect(normalizeSkwirEvent({ type: "unknown" })).toBeNull();
  expect(normalizeSkwirEvent(null)).toBeNull();
});

test("buildSkwirSetOptionsCommand omits unset fields and keeps theme palette", () => {
  expect(
    buildSkwirSetOptionsCommand({
      locale: "zh-CN",
      penetrationEnabled: true,
      openFolderInNewTab: false,
      theme: { dark: true, bg: "#0B0C0E" },
    }),
  ).toEqual({
    locale: "zh-CN",
    penetrationEnabled: true,
    openFolderInNewTab: false,
    theme: { dark: true, bg: "#0B0C0E" },
  });

  expect(buildSkwirSetOptionsCommand({})).toEqual({});
  expect(
    buildSkwirSetOptionsCommand({
      matchedPagesOnly: true,
    }),
  ).toEqual({
    matchedPagesOnly: true,
  });

  const matchedOpen = normalizeSkwirEvent({
    type: "open",
    source: "/Volumes/Books/vol1.cbz",
    initialPageName: "03.png",
    matchedPages: ["03.png", "07.png"],
  });
  expect(matchedOpen).toEqual({
    type: "open",
    source: "/Volumes/Books/vol1.cbz",
    initialPageName: "03.png",
    bookNavigationJson: undefined,
    matchedOnly: true,
    matchedPages: ["03.png", "07.png"],
  });

  const matchedToggle = normalizeSkwirEvent({
    type: "optionChanged",
    matchedPagesOnly: true,
  });
  expect(matchedToggle).toEqual({
    type: "optionChanged",
    penetrationEnabled: undefined,
    openFolderInNewTab: undefined,
    archiveAction: undefined,
    matchedPagesOnly: true,
  });
});

test("SkwirReaderSessionController wires click -> RossiReaderView pages -> return context", () => {
  const siblings = [
    { path: "/books/v1.cbz", name: "v1.cbz", isDir: false, isArchive: true, isImage: false },
    { path: "/books/v2.cbz", name: "v2.cbz", isDir: false, isArchive: true, isImage: false },
  ];
  const click = resolveSkwirEntryClickAction(siblings[0]!, "/books", siblings);
  expect(click.action).toBe("open_reader");

  const session = new SkwirReaderSessionController();
  const launch = session.beginOpen({
    source: "/books/v1.cbz",
    bookNavigation: click.action === "open_reader" ? click.bookNavigation : null,
    origin: "native",
    location: "/books",
    selectedTag: null,
    searchQuery: "",
    viewMode: "grid",
  });
  expect(launch).not.toBeNull();
  const src = {
    path: "/books/v1.cbz",
    name: "v1.cbz",
    kind: "archive",
    pageCount: 2,
    totalBytes: 2048,
    pages: [
      { index: 0, name: "01.png", size: 1024 },
      { index: 1, name: "02.png", size: 1024 },
    ],
    tags: [{ raw: "tag:a", text: "tag:a", short: "a", inSidecar: true }],
  };
  expect(session.completeOpen(launch!.epoch, src)).toEqual({ initialPageIndex: 0 });
  expect(buildRossiReaderPages(src)[0]?.tags).toEqual(["a"]);
  expect(stepBookNavigation(session.snapshot.bookNavigation, 1)?.nextPath).toBe("/books/v2.cbz");

  const restore = session.closeAndBuildRestorePlan(true);
  expect(restore?.nativeMode).toBe(true);
  expect(restore?.syncNativeLocation).toBe("/books");
});
