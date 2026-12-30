import { expect, test } from "nsh/test";
import type { WulfperlFileEntry } from "./src/wulfperlBackend";
import {
  buildWulfperlClearTagFilterA11yLabel,
  buildWulfperlEntryCardA11yLabel,
  buildWulfperlModeSwitchA11yLabel,
  buildWulfperlOpenDirAsComicA11yLabel,
  buildWulfperlRootItemA11yLabel,
  buildWulfperlTagFacetA11yLabel,
  buildWulfperlThemeToggleA11yLabel,
  buildWulfperlToolbarActionA11yLabel,
  buildWulfperlViewSwitchA11yLabel,
  canMountSkwirNativeView,
  computeWulfperlThumbPrefetchWindow,
  createWulfperlThumbCacheController,
  filterWulfperlEntries,
  formatWulfperlBytes,
  formatWulfperlCardTitle,
  formatWulfperlDirectoryStatus,
  formatWulfperlEntryStatus,
  formatWulfperlListTrailingStatus,
  formatWulfperlNativeFailureBanner,
  formatWulfperlSidebarTagStatus,
  formatWulfperlTagChipText,
  getWulfperlEntryBadgeMeta,
  isSafeWulfperlPreviewUri,
  normalizeWulfperlSafeUrl,
  planWulfperlVisibleThumbnails,
  resolveWulfperlEntryBadgeKind,
  resolveWulfperlThumbSide,
  type WulfperlThumbCacheAdapter,
} from "./src/wulfperlTabViewHelpers";

const DOUBLE_SLASH = "/" + "/";

function joinScheme(scheme: string, body: string): string {
  return `${scheme}:${body}`;
}

function joinAuthorityUri(scheme: string, authorityAndPath: string): string {
  return `${scheme}:${DOUBLE_SLASH}${authorityAndPath}`;
}

function makeEntry(
  overrides: Partial<WulfperlFileEntry> = {},
): WulfperlFileEntry {
  return {
    path: "/Users/glow/Manga/sample.webp",
    name: "sample.webp",
    isDir: false,
    isArchive: false,
    isImage: true,
    isVideo: false,
    isAudio: false,
    size: 2048,
    modifiedSecs: 1700000000,
    hasChildren: false,
    previewUri: null,
    tags: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// 1. Thumbnail prefetch window, side resolution & cache planning
// ---------------------------------------------------------------------------

test("resolveWulfperlThumbSide returns layout-specific cache sides", () => {
  expect(resolveWulfperlThumbSide(false, "grid")).toBe(256);
  expect(resolveWulfperlThumbSide(true, "grid")).toBe(184);
  expect(resolveWulfperlThumbSide(false, "list")).toBe(96);
  expect(resolveWulfperlThumbSide(true, "list")).toBe(96);
});

test("computeWulfperlThumbPrefetchWindow handles empty and non-positive bounds", () => {
  expect(
    computeWulfperlThumbPrefetchWindow({
      totalItems: 0,
      startIndex: 0,
      visibleCount: 8,
    }),
  ).toEqual({
    visible: [],
    ahead: [],
    startIndex: 0,
    endIndex: 0,
    clampedTotal: 0,
  });

  expect(
    computeWulfperlThumbPrefetchWindow({
      totalItems: -10,
      startIndex: 2,
      visibleCount: 6,
    }),
  ).toEqual({
    visible: [],
    ahead: [],
    startIndex: 0,
    endIndex: 0,
    clampedTotal: 0,
  });

  expect(
    computeWulfperlThumbPrefetchWindow({
      totalItems: Number.NaN,
      startIndex: 0,
      visibleCount: 4,
    }),
  ).toEqual({
    visible: [],
    ahead: [],
    startIndex: 0,
    endIndex: 0,
    clampedTotal: 0,
  });

  expect(
    computeWulfperlThumbPrefetchWindow({
      totalItems: 20,
      startIndex: 0,
      visibleCount: 4,
      maxItems: 0,
    }),
  ).toEqual({
    visible: [],
    ahead: [],
    startIndex: 0,
    endIndex: 0,
    clampedTotal: 0,
  });
});

test("computeWulfperlThumbPrefetchWindow computes default forward and backward prefetch", () => {
  const win = computeWulfperlThumbPrefetchWindow({
    totalItems: 40,
    startIndex: 6,
    visibleCount: 4,
  });

  expect(win.startIndex).toBe(6);
  expect(win.endIndex).toBe(10);
  expect(win.clampedTotal).toBe(40);
  expect(win.visible).toEqual([6, 7, 8, 9]);
  // Default aheadCount=12 (10..21) followed by behindCount=4 descending (5,4,3,2)
  expect(win.ahead).toEqual([
    10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 5, 4, 3, 2,
  ]);
});

test("computeWulfperlThumbPrefetchWindow clips startIndex, visibleCount, maxItems, and floats", () => {
  const clipped = computeWulfperlThumbPrefetchWindow({
    totalItems: 100,
    startIndex: 5.9,
    visibleCount: 10.7,
    aheadCount: 5,
    behindCount: 3,
    maxItems: 8.4,
  });

  expect(clipped.clampedTotal).toBe(8);
  expect(clipped.startIndex).toBe(5);
  expect(clipped.endIndex).toBe(8);
  expect(clipped.visible).toEqual([5, 6, 7]);
  expect(clipped.ahead).toEqual([4, 3, 2]);

  const pastEnd = computeWulfperlThumbPrefetchWindow({
    totalItems: 6,
    startIndex: 20,
    visibleCount: 4,
    aheadCount: 3,
    behindCount: 2,
  });

  expect(pastEnd.clampedTotal).toBe(6);
  expect(pastEnd.startIndex).toBe(6);
  expect(pastEnd.endIndex).toBe(6);
  expect(pastEnd.visible).toEqual([]);
  expect(pastEnd.ahead).toEqual([5, 4]);

  const negativeStart = computeWulfperlThumbPrefetchWindow({
    totalItems: 5,
    startIndex: -3,
    visibleCount: 2,
    aheadCount: 0,
    behindCount: 0,
  });

  expect(negativeStart.startIndex).toBe(0);
  expect(negativeStart.endIndex).toBe(2);
  expect(negativeStart.visible).toEqual([0, 1]);
  expect(negativeStart.ahead).toEqual([]);
});

test("planWulfperlVisibleThumbnails forwards computed window to thumb cache controller", () => {
  const calls: Array<{
    side: number;
    visible: readonly number[];
    ahead: readonly number[];
  }> = [];

  const adapter: WulfperlThumbCacheAdapter = {
    isAvailable: () => true,
    plan: (side, visible, ahead) => {
      calls.push({ side, visible, ahead });
      return {
        tiles: [...visible, ...ahead],
        side,
        epoch: 1,
        results: visible.length,
        capacity: 32,
        dropped: [],
      };
    },
    finish: () => ({ used: true, evicted: [] }),
    setSmall: (small) => ({ small, capacity: small ? 16 : 32, evicted: [] }),
    clear: () => ({ epoch: 2, dropped: [] }),
  };

  const controller = createWulfperlThumbCacheController(adapter);
  const result = planWulfperlVisibleThumbnails(controller, {
    sourceKey: "/Users/glow/Manga",
    side: 184.9,
    totalItems: 10,
    startIndex: 2,
    visibleCount: 3,
    aheadCount: 2,
    behindCount: 1,
  });

  expect(result.window.visible).toEqual([2, 3, 4]);
  expect(result.window.ahead).toEqual([5, 6, 1]);
  expect(result.outcome.deduped).toBe(false);
  expect(result.outcome.sourceKey).toBe("/Users/glow/Manga");
  expect(calls.length).toBe(1);
  expect(calls[0].side).toBe(184);
  expect(calls[0].visible).toEqual([2, 3, 4]);
  expect(calls[0].ahead).toEqual([5, 6, 1]);
});

// ---------------------------------------------------------------------------
// 2. Safe URL normalization & preview URI validation
// ---------------------------------------------------------------------------

test("normalizeWulfperlSafeUrl allows POSIX paths, file URLs, http(s), and raster data URIs", () => {
  expect(
    normalizeWulfperlSafeUrl(
      "/Users/glow/My Manga/ch #1?v=2%20ok%ZZ/./sub/../page 01.webp",
    ),
  ).toBe(
    joinAuthorityUri(
      "file",
      "/Users/glow/My%20Manga/ch%20%231%3Fv=2%20ok%25ZZ/page%2001.webp",
    ),
  );

  expect(
    normalizeWulfperlSafeUrl("/Users/glow/cover.png", {
      convertPosixPathToFileUrl: false,
    }),
  ).toBe(null);

  expect(
    normalizeWulfperlSafeUrl(
      joinAuthorityUri("file", "/Users/glow/a b.png?size=256#top"),
    ),
  ).toBe(joinAuthorityUri("file", "/Users/glow/a%20b.png"));

  expect(
    normalizeWulfperlSafeUrl(
      joinAuthorityUri("file", "localhost/Users/glow/comic 1.avif"),
    ),
  ).toBe(joinAuthorityUri("file", "/Users/glow/comic%201.avif"));

  const httpsUri = joinAuthorityUri(
    "https",
    "thumbs.local.test/pages/page 1.jpg",
  );
  const httpsEncoded = joinAuthorityUri(
    "https",
    "thumbs.local.test/pages/page%201.jpg",
  );
  expect(normalizeWulfperlSafeUrl(httpsUri)).toBe(httpsEncoded);

  const httpUri = joinAuthorityUri("http", "127.0.0.1:8080/thumb.png");
  expect(normalizeWulfperlSafeUrl(httpUri)).toBe(httpUri);
  expect(normalizeWulfperlSafeUrl(httpUri, { allowHttp: false })).toBe(null);

  const pngData = joinScheme("data", "image/png;base64,iVBORw0KGgo=");
  const webpData = joinScheme("data", "image/WEBP;base64,UklGRh4AAABXRUJQ");
  const avifData = joinScheme("data", "image/avif;base64,AAAAIGZ0eXBhdmlm");
  const jpegData = joinScheme("data", "image/jpeg;base64,/9j/4AAQ");
  const gifData = joinScheme("data", "image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");

  expect(normalizeWulfperlSafeUrl(pngData)).toBe(pngData);
  expect(normalizeWulfperlSafeUrl(webpData)).toBe(webpData);
  expect(normalizeWulfperlSafeUrl(avifData)).toBe(avifData);
  expect(normalizeWulfperlSafeUrl(jpegData)).toBe(jpegData);
  expect(normalizeWulfperlSafeUrl(gifData)).toBe(gifData);

  expect(isSafeWulfperlPreviewUri("/Users/glow/cover.jpg")).toBe(true);
  expect(isSafeWulfperlPreviewUri(httpsUri)).toBe(true);
  expect(isSafeWulfperlPreviewUri(pngData)).toBe(true);
});

test("normalizeWulfperlSafeUrl and isSafeWulfperlPreviewUri block unsafe schemes, SVG data, and control chars", () => {
  const blocked: ReadonlyArray<string | null | undefined> = [
    null,
    undefined,
    "",
    "   ",
    "relative/path/page.png",
    `${DOUBLE_SLASH}unc-host/share/page.png`,
    joinScheme("javascript", "alert(1)"),
    joinScheme("JAVASCRIPT", "void(0)"),
    joinScheme("vbscript", "msgbox(1)"),
    joinScheme("data", "image/svg+xml;base64,PHN2Zz48L3N2Zz4="),
    joinScheme("data", "text/html;base64,PGh0bWw+"),
    joinScheme("data", "image/png,not-base64"),
    joinAuthorityUri("file", "remote.test/Users/glow/a.png"),
    joinScheme("file", "/Users/glow/a.png"),
    joinAuthorityUri("https", "user:pass@local.test/a.png"),
    joinAuthorityUri("https", ""),
    joinAuthorityUri("ftp", "local.test/a.png"),
    joinScheme("blob", joinAuthorityUri("https", "local.test/1234")),
    "/Users/glow/bad\u0000name.png",
    joinAuthorityUri("https", "local.test/a\nb.png"),
    joinAuthorityUri("https", "local.test/a\rb.png"),
    joinAuthorityUri("https", "local.test/a\tb.png"),
    "/Users/glow/del\u007F.png",
  ];

  for (const uri of blocked) {
    expect(normalizeWulfperlSafeUrl(uri)).toBe(null);
    expect(isSafeWulfperlPreviewUri(uri)).toBe(false);
  }
});

// ---------------------------------------------------------------------------
// 3. Localized status, badges, titles, failure banners & entry filtering
// ---------------------------------------------------------------------------

test("formatWulfperlBytes formats non-positive, B, KB, MB, and GB values", () => {
  expect(formatWulfperlBytes(0)).toBe("—");
  expect(formatWulfperlBytes(-12)).toBe("—");
  expect(formatWulfperlBytes(Number.NaN)).toBe("—");
  expect(formatWulfperlBytes(512.8)).toBe("512 B");
  expect(formatWulfperlBytes(1536)).toBe("1.5 KB");
  expect(formatWulfperlBytes(2 * 1024 * 1024)).toBe("2.0 MB");
  expect(formatWulfperlBytes(3 * 1024 * 1024 * 1024)).toBe("3.00 GB");
});

test("resolveWulfperlEntryBadgeKind and getWulfperlEntryBadgeMeta map all entry kinds", () => {
  const folder = makeEntry({ isDir: true, isImage: false });
  const archive = makeEntry({ isArchive: true, isImage: false });
  const image = makeEntry({ isImage: true });
  const video = makeEntry({ isVideo: true, isImage: false });
  const audio = makeEntry({ isAudio: true, isImage: false });

  expect(resolveWulfperlEntryBadgeKind(folder)).toBe("folder");
  expect(resolveWulfperlEntryBadgeKind(archive)).toBe("archive");
  expect(resolveWulfperlEntryBadgeKind(image)).toBe("image");
  expect(resolveWulfperlEntryBadgeKind(video)).toBe("video");
  expect(resolveWulfperlEntryBadgeKind(audio)).toBe("audio");

  expect(getWulfperlEntryBadgeMeta(folder, "#123456")).toEqual({
    kind: "folder",
    label: "目录",
    color: "#3186FF",
    glyph: "folder",
  });
  expect(getWulfperlEntryBadgeMeta(archive, "#123456")).toEqual({
    kind: "archive",
    label: "归档",
    color: "#FF9F1C",
    glyph: "book",
  });
  expect(getWulfperlEntryBadgeMeta(image, "#123456")).toEqual({
    kind: "image",
    label: "图像",
    color: "#123456",
    glyph: "apps",
  });
  expect(getWulfperlEntryBadgeMeta(video, "#123456")).toEqual({
    kind: "video",
    label: "视频",
    color: "#A259FF",
    glyph: "apps",
  });
  expect(getWulfperlEntryBadgeMeta(audio, "#123456")).toEqual({
    kind: "audio",
    label: "音频",
    color: "#FF5E7E",
    glyph: "apps",
  });
});

test("formatWulfperlCardTitle cleans control chars, handles empty names, and ellipsizes", () => {
  expect(formatWulfperlCardTitle(null)).toBe("未命名条目");
  expect(formatWulfperlCardTitle(undefined)).toBe("未命名条目");
  expect(formatWulfperlCardTitle("  \t\n  ")).toBe("未命名条目");
  expect(formatWulfperlCardTitle("第01话\n封面\t图")).toBe("第01话 封面 图");
  expect(formatWulfperlCardTitle("ABCDEFGH", 5)).toBe("ABCD…");
  expect(formatWulfperlCardTitle("ABCD EFGH", 6)).toBe("ABCD…");
  expect(formatWulfperlCardTitle("ABCDEF", 1)).toBe("…");
  expect(formatWulfperlCardTitle("超长标题不截断", 0)).toBe("超长标题不截断");
});

test("localized entry, list, sidebar tag, and directory status formatters work", () => {
  const dirWithKids = makeEntry({ isDir: true, hasChildren: true, isImage: false });
  const emptyDir = makeEntry({ isDir: true, hasChildren: false, isImage: false });
  const file = makeEntry({ size: 2048 });

  expect(formatWulfperlEntryStatus(dirWithKids)).toBe("包含子项");
  expect(formatWulfperlEntryStatus(emptyDir)).toBe("空目录");
  expect(formatWulfperlEntryStatus(file)).toBe("2.0 KB");
  expect(formatWulfperlEntryStatus(file, (b) => `${b}b`)).toBe("2048b");

  expect(formatWulfperlListTrailingStatus(dirWithKids)).toBe("目录");
  expect(formatWulfperlListTrailingStatus(file)).toBe("2.0 KB");

  expect(
    formatWulfperlSidebarTagStatus({ source: "tsi", uniqueTags: 12 }, true),
  ).toBe("TagSpaces 索引 · 12");
  expect(
    formatWulfperlSidebarTagStatus({ source: "scan", uniqueTags: 5.9 }, true),
  ).toBe("实时扫描 · 5");
  expect(
    formatWulfperlSidebarTagStatus({ source: "scan", uniqueTags: -4 }, true),
  ).toBe("实时扫描 · 0");
  expect(formatWulfperlSidebarTagStatus(null, true)).toBe("Skwir 就绪");
  expect(formatWulfperlSidebarTagStatus(null, false)).toBe("仅名称");

  expect(formatWulfperlDirectoryStatus(true, 99)).toBe("扫描中…");
  expect(formatWulfperlDirectoryStatus(false, 18)).toBe("18 项");
  expect(formatWulfperlDirectoryStatus(false, -5)).toBe("0 项");
});

test("formatWulfperlNativeFailureBanner localizes blank and unknown reasons to 未知原因", () => {
  const expectedUnknown = "原版 Skwir 原生视图不可用：未知原因";
  expect(formatWulfperlNativeFailureBanner()).toBe(expectedUnknown);
  expect(formatWulfperlNativeFailureBanner(null)).toBe(expectedUnknown);
  expect(formatWulfperlNativeFailureBanner("")).toBe(expectedUnknown);
  expect(formatWulfperlNativeFailureBanner("   ")).toBe(expectedUnknown);
  expect(formatWulfperlNativeFailureBanner("unknown")).toBe(expectedUnknown);
  expect(formatWulfperlNativeFailureBanner("UNKNOWN")).toBe(expectedUnknown);
  expect(formatWulfperlNativeFailureBanner("  UnKnOwN  ")).toBe(expectedUnknown);

  expect(formatWulfperlNativeFailureBanner("  桥接初始化超时  ")).toBe(
    "原版 Skwir 原生视图不可用：桥接初始化超时",
  );
});

test("formatWulfperlTagChipText and filterWulfperlEntries handle tag and query matching", () => {
  expect(formatWulfperlTagChipText({ short: "彩漫", text: "彩色漫画" })).toBe(
    "#彩漫",
  );
  expect(formatWulfperlTagChipText({ short: "", text: " 精校 " })).toBe("#精校");
  expect(formatWulfperlTagChipText({ short: " ", text: "" })).toBe("");

  const e1 = makeEntry({
    name: "Vol01.cbz",
    isArchive: true,
    isImage: false,
    tags: [{ raw: "genre:color", text: "彩色漫画", short: "彩漫", inSidecar: true }],
  });
  const e2 = makeEntry({
    name: "Bonus_Art.webp",
    tags: [{ raw: "misc:sketch", text: "线稿", short: "草图", inSidecar: false }],
  });
  const all = [e1, e2];

  expect(filterWulfperlEntries(all, "", null)).toBe(all);
  expect(filterWulfperlEntries(all, "bonus", null)).toEqual([e2]);
  expect(filterWulfperlEntries(all, "彩漫", null)).toEqual([e1]);
  expect(filterWulfperlEntries(all, "", "genre:color")).toEqual([e1]);
  expect(filterWulfperlEntries(all, "vol01", "彩漫")).toEqual([e1]);
  expect(filterWulfperlEntries(all, "bonus", "彩漫")).toEqual([]);
});

// ---------------------------------------------------------------------------
// 4. Localized accessibility (`accessibilityLabel`) builders
// ---------------------------------------------------------------------------

test("all Wulfperl accessibility label builders produce expected Chinese labels", () => {
  expect(buildWulfperlModeSwitchA11yLabel("nativeSkwir")).toBe(
    "切换为原版 Skwir视图",
  );
  expect(buildWulfperlModeSwitchA11yLabel("wulfperlReader")).toBe(
    "切换为Wulfperl 阅读器视图",
  );

  expect(
    buildWulfperlRootItemA11yLabel({ kind: "archive", label: "Demo.cbz" }),
  ).toBe("打开归档 Demo.cbz");
  expect(
    buildWulfperlRootItemA11yLabel({ kind: "folder", label: "   " }),
  ).toBe("打开目录 未命名条目");

  expect(
    buildWulfperlTagFacetA11yLabel(
      { short: "彩漫", text: "彩色漫画", count: 8 },
      false,
    ),
  ).toBe("标签筛选 #彩漫，8 项");
  expect(
    buildWulfperlTagFacetA11yLabel(
      { short: "", text: "黑白", count: 3 },
      true,
    ),
  ).toBe("标签筛选 #黑白，3 项，已选中");
  expect(
    buildWulfperlTagFacetA11yLabel(
      { short: " ", text: "", count: -2 },
      false,
    ),
  ).toBe("标签筛选 #未命名条目，0 项");

  expect(buildWulfperlClearTagFilterA11yLabel(" 彩漫 ")).toBe(
    "清除标签筛选 #彩漫",
  );
  expect(buildWulfperlClearTagFilterA11yLabel("   ")).toBe("清除标签筛选");

  expect(buildWulfperlViewSwitchA11yLabel(true)).toBe("切换为列表视图");
  expect(buildWulfperlViewSwitchA11yLabel(false)).toBe("切换为网格视图");

  expect(buildWulfperlThemeToggleA11yLabel(true)).toBe("切换为浅色主题");
  expect(buildWulfperlThemeToggleA11yLabel(false)).toBe("切换为深色主题");

  expect(
    buildWulfperlEntryCardA11yLabel(
      makeEntry({
        name: "第一卷",
        isDir: true,
        isImage: false,
        hasChildren: true,
      }),
    ),
  ).toBe("目录 第一卷，包含子项");

  expect(
    buildWulfperlEntryCardA11yLabel(
      makeEntry({
        name: "空夹",
        isDir: true,
        isImage: false,
        hasChildren: false,
      }),
    ),
  ).toBe("目录 空夹，空目录");

  expect(
    buildWulfperlEntryCardA11yLabel(
      makeEntry({
        name: "demo.cbz",
        isArchive: true,
        isImage: false,
        size: 1536,
      }),
    ),
  ).toBe("归档 demo.cbz，1.5 KB");

  expect(
    buildWulfperlEntryCardA11yLabel(
      makeEntry({ name: "cover\n01.webp", size: 42 }),
      (b) => `custom:${b}`,
    ),
  ).toBe("图像 cover 01.webp，custom:42");

  expect(buildWulfperlOpenDirAsComicA11yLabel("第 01 话")).toBe(
    "直接阅读目录 第 01 话",
  );
  expect(buildWulfperlOpenDirAsComicA11yLabel("   ")).toBe(
    "直接阅读目录 未命名条目",
  );

  expect(buildWulfperlToolbarActionA11yLabel("goParent")).toBe("返回上级目录");
  expect(buildWulfperlToolbarActionA11yLabel("readCurrentDir")).toBe(
    "阅读当前目录",
  );
  expect(buildWulfperlToolbarActionA11yLabel("openDemoCbz")).toBe(
    "打开示例 CBZ 归档",
  );
  expect(buildWulfperlToolbarActionA11yLabel("searchInput")).toBe(
    "过滤文件名或 Skwir 标签",
  );
  expect(buildWulfperlToolbarActionA11yLabel("switchFallback")).toBe(
    "切回回退视图",
  );
});

test("canMountSkwirNativeView allows only macOS AppKit backend when dylib is available", () => {
  expect(
    canMountSkwirNativeView({ os: "macos", name: "macos", idiom: "desktop" }, true),
  ).toBe(true);
  expect(
    canMountSkwirNativeView({ os: "macos", name: "macos", idiom: "desktop" }, false),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "macos", name: "gpui", idiom: "desktop" }, true),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "macos", name: "gpui-fast", idiom: "desktop" }, true),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "macos", name: "macos", idiom: "terminal" }, true),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "macos", name: "web", idiom: "desktop" }, true),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "linux", name: "linux", idiom: "desktop" }, true),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "windows", name: "windows", idiom: "desktop" }, true),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "android", name: "android", idiom: "phone" }, true),
  ).toBe(false);
  expect(
    canMountSkwirNativeView({ os: "ios", name: "ios", idiom: "phone" }, true),
  ).toBe(false);
});
