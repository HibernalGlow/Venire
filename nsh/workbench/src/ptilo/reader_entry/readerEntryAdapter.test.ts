import { expect, test } from "nsh/test";
import type { PtiloArtworkDetailData } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import type { LivePtiloArtwork } from "../../ptiloBackend";
import {
  PTILO_READER_ENTRY_INVENTORY,
  clampRequestedPageIndex,
  normalizeEntryTags,
  resolveOnlineArtworkWithFallback,
  resolveUnifiedReaderLaunch,
  summarizeReaderEntryInventory,
} from "./index";

const PX_HOST = ["https:", "", "img.example.test"].join("/");
const CDN_HOST = ["https:", "", "cdn.example.test"].join("/");

const basePixivArt = {
  id: "pixiv:10001",
  illustId: 10001,
  title: "Night Sky",
  artistName: "Artist A",
  pageCount: 3,
  pageUrls: [`${PX_HOST}/img-master/p0_master1200.jpg`],
  pagePreviewUrls: [`${PX_HOST}/c/600x600/img-master/p0.jpg`],
  sourceLabel: "Pixiv",
  tags: [{ name: "landscape" }, { name: "  night  " }, { name: "landscape" }],
} as unknown as LivePtiloArtwork;

const fullPixivDetail = {
  title: "Night Sky Full",
  pageCount: 3,
  readerSlots: [
    `${PX_HOST}/img-original/10001_p0.jpg`,
    `${PX_HOST}/img-original/10001_p1.jpg`,
    `${PX_HOST}/img-original/10001_p2.png`,
  ],
  tags: [{ label: "landscape" }, { label: "starlight" }],
} as unknown as PtiloArtworkDetailData;

test("inventory audits all 12 Ptilo NSH point-image surfaces accurately", () => {
  const summary = summarizeReaderEntryInventory();
  expect(summary.total).toBe(12);
  expect(summary.wired).toBe(12);
  expect(summary.adapterReady).toBe(0);
  const surfaces = new Set(PTILO_READER_ENTRY_INVENTORY.map((item) => item.surface));
  expect(surfaces.size).toBe(12);
  expect(surfaces.has("detail")).toBe(true);
  expect(surfaces.has("recommend")).toBe(true);
  expect(surfaces.has("discover")).toBe(true);
  expect(surfaces.has("following")).toBe(true);
  expect(surfaces.has("search")).toBe(true);
  expect(surfaces.has("library")).toBe(true);
  expect(surfaces.has("downloads_center")).toBe(true);
  expect(surfaces.has("quick_review")).toBe(true);
  expect(surfaces.has("skwir_browser")).toBe(true);
});

test("clampRequestedPageIndex and normalizeEntryTags guard edge cases", () => {
  expect(clampRequestedPageIndex(undefined, 3)).toBe(undefined);
  expect(clampRequestedPageIndex(Number.NaN, 3)).toBe(undefined);
  expect(clampRequestedPageIndex(-4, 3)).toBe(0);
  expect(clampRequestedPageIndex(1.9, 3)).toBe(1);
  expect(clampRequestedPageIndex(99, 3)).toBe(2);
  expect(normalizeEntryTags(["  sky ", "", "sky"], ["night", "SKY"])).toEqual([
    "sky",
    "night",
    "SKY",
  ]);
  expect(normalizeEntryTags(["  "], [])).toBe(undefined);
});

test("online_artwork preserves ordered original pages, clamped index, and merged tags", () => {
  const res = resolveUnifiedReaderLaunch({
    kind: "online_artwork",
    surface: "detail",
    artwork: basePixivArt,
    detailData: fullPixivDetail,
    requestedIndex: 99,
    extraTags: ["starlight", "featured"],
  });
  expect(res.ok).toBe(true);
  if (!res.ok) return;
  expect(res.launch.title).toBe("Night Sky Full");
  expect(res.launch.requested).toBe(2);
  expect(res.launch.count).toBe(3);
  expect(res.launch.tags).toEqual(["landscape", "starlight", "featured"]);
  expect(res.launch.source).toEqual({
    kind: "ptilo",
    artworkId: "pixiv:10001",
    sourceId: "pixiv",
    pages: [
      { src: `${PX_HOST}/img-original/10001_p0.jpg`, thumbnailUrl: `${PX_HOST}/c/600x600/img-master/p0.jpg` },
      { src: `${PX_HOST}/img-original/10001_p1.jpg` },
      { src: `${PX_HOST}/img-original/10001_p2.png` },
    ],
  });
});

test("online_artwork rejects missing/master Pixiv URLs and accepts external originalFileUrls", () => {
  const rejected = resolveUnifiedReaderLaunch({
    kind: "online_artwork",
    surface: "search",
    artwork: basePixivArt,
  });
  expect(rejected).toEqual({
    ok: false,
    surface: "search",
    reason: "missing_original",
    fallbackToDetail: true,
  });

  const externalArt = {
    ...basePixivArt,
    id: "danbooru:42",
    illustId: 42,
    sourceLabel: "Danbooru",
    pagePreviewUrls: [`${CDN_HOST}/preview/42.jpg`],
    pageCount: 1,
    originalFileUrls: [`${CDN_HOST}/original/42.png`],
  } as unknown as LivePtiloArtwork;
  const externalRes = resolveUnifiedReaderLaunch({
    kind: "online_artwork",
    surface: "following",
    artwork: externalArt,
    requestedIndex: -2,
  });
  expect(externalRes.ok).toBe(true);
  if (!externalRes.ok) return;
  expect(externalRes.launch.requested).toBe(0);
  expect(externalRes.launch.tags).toEqual(["landscape", "night"]);
  expect(externalRes.launch.source).toEqual({
    kind: "ptilo",
    artworkId: "danbooru:42",
    sourceId: "danbooru",
    pages: [{ src: `${CDN_HOST}/original/42.png`, thumbnailUrl: `${CDN_HOST}/preview/42.jpg` }],
  });
});

test("resolveOnlineArtworkWithFallback fetches detail, handles failure, and drops stale responses", async () => {
  const fetched = await resolveOnlineArtworkWithFallback({
    surface: "library",
    artwork: basePixivArt,
    requestedIndex: 1,
    fetchDetail: async () => fullPixivDetail,
  });
  expect(fetched.ok).toBe(true);
  if (fetched.ok) {
    expect(fetched.launch.requested).toBe(1);
    expect(fetched.launch.count).toBe(3);
  }

  let active = true;
  const stale = await resolveOnlineArtworkWithFallback({
    surface: "recommend",
    artwork: basePixivArt,
    fetchDetail: async () => {
      active = false;
      return fullPixivDetail;
    },
    isActive: () => active,
  });
  expect(stale).toEqual({
    ok: false,
    surface: "recommend",
    reason: "stale_request",
    fallbackToDetail: false,
  });

  const failed = await resolveOnlineArtworkWithFallback({
    surface: "discover",
    artwork: basePixivArt,
    fetchDetail: async () => {
      throw new Error("network down");
    },
  });
  expect(failed).toEqual({
    ok: false,
    surface: "discover",
    reason: "detail_fetch_failed",
    fallbackToDetail: true,
  });
});

test("completed_download, local_skwir, and breeze_comic routes validate cleanly", () => {
  expect(
    resolveUnifiedReaderLaunch({
      kind: "completed_download",
      surface: "downloads_center",
      title: "vol1",
      status: "completed",
      targetPath: "file:///books/vol1.cbz",
    }),
  ).toEqual({
    ok: true,
    surface: "downloads_center",
    launch: { title: "vol1", source: { kind: "local", path: "/books/vol1.cbz" } },
  });

  expect(
    resolveUnifiedReaderLaunch({
      kind: "completed_download",
      surface: "downloads_center",
      title: "queued",
      status: "queued",
      targetPath: "/books/vol1.cbz",
    }),
  ).toEqual({
    ok: false,
    surface: "downloads_center",
    reason: "unsupported_download",
    fallbackToDetail: false,
  });

  const skwir = resolveUnifiedReaderLaunch({
    kind: "local_skwir",
    surface: "skwir_browser",
    title: "folder",
    path: "file:///books/ch1",
    initialPageName: "  003.png ",
    tags: ["color", "color"],
  });
  expect(skwir).toEqual({
    ok: true,
    surface: "skwir_browser",
    launch: {
      title: "folder",
      tags: ["color"],
      source: { kind: "local", path: "/books/ch1", initialPageName: "003.png" },
    },
  });

  expect(
    resolveUnifiedReaderLaunch({
      kind: "local_skwir",
      surface: "skwir_browser",
      title: "bad",
      path: "   ",
    }),
  ).toEqual({
    ok: false,
    surface: "skwir_browser",
    reason: "empty_path",
    fallbackToDetail: false,
  });

  const breeze = resolveUnifiedReaderLaunch({
    kind: "breeze_comic",
    surface: "breeze_comic",
    title: "Comic",
    pluginId: "jm",
    comicId: "42",
    chapterId: "c1",
    chapterTitle: "第 1 话",
    chapterOrder: 1,
    chapters: [{ chapterId: "c1", title: "第 1 话", order: 1 }],
    pages: ["venire-breeze://pic?d=abc", `${CDN_HOST}/2.jpg`],
    requestedIndex: 5,
  });
  expect(breeze.ok).toBe(true);
  if (breeze.ok) {
    expect(breeze.launch.requested).toBe(1);
    expect(breeze.launch.count).toBe(2);
  }
});
