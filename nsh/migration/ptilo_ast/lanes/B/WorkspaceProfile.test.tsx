import { expect, open, test } from "nsh/test";
import {
  collectMangaSeriesWorks,
  parseRemoteSeriesId,
  resolveMangaSegmentRadii,
} from "../../../../packages/venire-ui/src/components/detail/PtiloMangaSeriesWorkspaceAdapter";
import {
  buildArtistProfileFields,
  buildArtistProfileMetrics,
  type PtiloArtistProfileData,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter";
import type { PtiloArtistMangaWorkItem } from "../../../../packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter";

const desktop = { platform: "macos", width: 920, height: 1120 } as const;

const baseWork = (
  id: string,
  extra?: Partial<PtiloArtistMangaWorkItem>,
): PtiloArtistMangaWorkItem => ({
  id,
  title: `话 ${id}`,
  artistId: "artist:99",
  artistName: "漫画画师",
  previewUrl: "",
  pageCount: 10,
  bookmarkCount: 100,
  mediaType: "manga",
  seriesId: 42,
  seriesTitle: "海风连载",
  ...extra,
});

test("manga series workspace pure helpers deduplicate, exclude novels, and compute radii", () => {
  expect(parseRemoteSeriesId("42")).toBe(42);
  expect(parseRemoteSeriesId("0")).toBeNull();
  expect(parseRemoteSeriesId("-5")).toBeNull();
  expect(parseRemoteSeriesId("abc")).toBeNull();
  expect(parseRemoteSeriesId(null)).toBeNull();

  const merged = collectMangaSeriesWorks({
    remoteWorks: [baseWork("1", { title: "remote-1" })],
    initialWorks: [baseWork("1", { title: "initial-dup" }), baseWork("2")],
    artistMangaCache: [baseWork("3"), baseWork("n1", { mediaType: "novel" }), baseWork("x", { seriesId: 99, seriesTitle: "别的" })],
    artistIllustsCache: [baseWork("4", { seriesId: null, seriesTitle: "海风连载" })],
    knownPool: [baseWork("5")],
    seriesId: "42",
    seriesTitle: "海风连载",
  });
  expect(merged.map((w) => w.id)).toEqual(["1", "2", "3", "4", "5"]);
  expect(merged[0]?.title).toBe("remote-1");

  expect(resolveMangaSegmentRadii(0, 1)).toEqual({
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  });
  expect(resolveMangaSegmentRadii(0, 3)).toEqual({
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  });
  expect(resolveMangaSegmentRadii(1, 3)).toEqual({
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  });
  expect(resolveMangaSegmentRadii(2, 3)).toEqual({
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  });
});

test("artist profile pure helpers omit empty fields, dedupe @ prefix, and filter zero counts", () => {
  const sample: PtiloArtistProfileData = {
    id: 99,
    name: "海风画师",
    account: "umikaze",
    comment: "简介",
    region: "",
    twitterAccount: "@umikaze_art",
    webpage: "   ",
    avatarUrl: "",
    backgroundImageUrl: "",
    isPremium: true,
    totalIllusts: 120,
    totalManga: 0,
    totalNovels: 3,
    totalFollowUsers: 50,
    totalIllustBookmarksPublic: 4200,
  };
  expect(buildArtistProfileFields(sample)).toEqual([
    ["UID", "99"],
    ["账号", "@umikaze"],
    ["X", "@umikaze_art"],
  ]);
  expect(buildArtistProfileMetrics(sample)).toEqual([
    { label: "插画", count: 120, highlighted: true },
    { label: "小说", count: 3, highlighted: false },
    { label: "关注", count: 50, highlighted: false },
    { label: "公开收藏", count: 4200, highlighted: false },
  ]);
});

test("manga workspace host covers order toggle, non-bubbling read pill, handoff, batch guard, error retry, and empty state", async () => {
  const app = await open("./WorkspaceProfileTestHost.tsx", desktop);
  expect(app.shows("共 2 话")).toBe(true);
  expect(app.shows("共 36 页")).toBe(true);
  expect(app.shows("Series #42")).toBe(true);
  expect(app.shows("当前")).toBe(true);

  // Toggle order reverses handoff sequence
  await app.press("id:manga_series_toggle_order_btn");
  expect(app.shows("倒序")).toBe(true);
  await app.press("id:manga_series_handoff_rossi_btn");
  expect(app.texts("id:ws_handoff_log")).toEqual(["海风连载:5002,5001"]);

  // Trailing read pill triggers preferReader=true without firing row detail
  await app.press("id:manga_series_read_5002");
  expect(app.texts("id:ws_work_log")).toEqual(["5002:reader"]);

  // Row body triggers preferReader=false
  await app.press("id:manga_series_item_5002");
  expect(app.texts("id:ws_work_log")).toEqual(["5002:detail"]);

  // First & latest quick actions
  await app.press("id:manga_series_read_first_btn");
  expect(app.texts("id:ws_work_log")).toEqual(["5001:reader"]);
  await app.press("id:manga_series_read_latest_btn");
  expect(app.texts("id:ws_work_log")).toEqual(["5002:reader"]);

  // Batch download single-shot busy guard
  await app.press("id:toggle_hold_batch");
  await app.press("id:manga_series_batch_download_btn");
  await app.waitFor("正在加入队列…");
  expect(app.accessibility("id:manga_series_batch_download_btn")?.disabled).toBe(true);
  expect(app.texts("id:ws_batch_count")).toEqual(["1"]);
  await app.press("id:resolve_batch");
  await app.waitFor("批量下载系列");

  // Author pill disables when artistId empty and no onOpenArtist
  await app.press("id:toggle_can_open_artist");
  expect(app.accessibility("id:manga_series_open_artist_btn")?.disabled).toBe(true);

  // Error banner retry fires onRefreshRemote
  await app.press("id:toggle_remote_error");
  await app.waitFor("远程目录拉取失败：超时");
  await app.press("id:manga_series_retry_btn");
  expect(app.texts("id:ws_refresh_count")).toEqual(["1"]);

  // Single episode hides latest button; invalid seriesId hides refresh button
  await app.press("id:toggle_single_manga");
  expect(app.shows("id:manga_series_read_latest_btn")).toBe(false);
  await app.press("id:toggle_invalid_series_id");
  expect(app.shows("id:manga_series_refresh_btn")).toBe(false);

  // Light <-> Dark theme updates workspace and profile headings reactively
  const wsLight = app.spanStyle("text:系列目录 (1)").color;
  const profLight = app.spanStyle("text:基本信息").color;
  await app.keyboard.press("t");
  expect(app.spanStyle("text:系列目录 (1)").color).not.toBe(wsLight);
  expect(app.spanStyle("text:基本信息").color).not.toBe(profLight);

  // Empty state
  await app.press("id:toggle_manga_empty");
  expect(app.shows("暂无系列作品记录，打开同系列任一作品后将自动收录至此。")).toBe(true);
});

test("artist workspace profile covers Premium header, bio toggle, mute switch gating, and null fallback", async () => {
  const app = await open("./WorkspaceProfileTestHost.tsx", desktop);
  expect(app.shows("Premium")).toBe(true);
  expect(app.shows("基本信息")).toBe(true);
  expect(app.shows("id:ptilo_artist_mute_switch")).toBe(true);

  // Bio expand/collapse
  await app.press("id:ptilo_artist_bio_toggle_btn");
  await app.waitFor("收起");
  await app.press("id:ptilo_artist_bio_toggle_btn");
  await app.waitFor("展开");

  // Mute switch toggles once per press
  await app.press("id:ptilo_artist_mute_switch");
  expect(app.texts("id:prof_muted")).toEqual(["true"]);
  expect(app.texts("id:prof_mute_count")).toEqual(["1"]);

  // Hidden when not live backend
  await app.press("id:toggle_live_backend");
  expect(app.shows("id:ptilo_artist_mute_switch")).toBe(false);

  // Null profile shows external fallback with openPixiv button
  await app.press("id:toggle_null_profile");
  expect(app.shows("id:ptilo_artist_external_bio_fallback")).toBe(true);
  await app.press("id:ptilo_artist_open_pixiv_btn");
  expect(app.texts("id:prof_pixiv_count")).toEqual(["1"]);
});
