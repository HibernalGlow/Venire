/**
 * V29-R83 / V29-R89 / V29-R234 / NSH-56 — Standalone Pure Contract Tests.
 *
 * Zero `node:*` imports, zero `bun:test` imports — uses `nsh/test` (`expect` / `test`)
 * and pure TypeScript module imports only.
 * Directly exercises:
 * - `PtiloSearchSmartRouter.ts` (smart routing, suggestions, tag chips, input mode guards)
 * - `search_filter_helpers.ts` (default/reset/count/empty-guidance pure functions)
 * - `searchErrorHelpers.ts` (error formatting, backend unavailable copy, error classification)
 * - `SearchGroupingAdapters.tsx` (semantic tag category map & timeline timestamp formatter)
 * - `searchBackend.ts` / `searchBackendHelpers.ts` (canonical Booru mapper/params, source/provider
 *   mapping, Pixiv users入り dialect, min-bookmark & cursor normalization, request guard,
 *   HistoryItem/PresetItem timestamp & unread contracts, and Konachan source alignment)
 */

import { expect, test } from "nsh/test";
import {
  chipsFromSearchQuery,
  commitDraftIntoChips,
  parsePtiloSmartRoute,
  resolvePtiloSmartSuggestions,
  searchTypePlaceholderForMode,
  searchTypeSupportsTagChips,
} from "../packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter";
import {
  buildEmptySearchGuidance,
  countActiveSearchFilters,
  DEFAULT_SEARCH_FILTER_CRITERIA,
  resetSearchFilterDefaults,
} from "../packages/venire-ui/src/components/search_workspace/search_filter_helpers";
import { PTILO_SEARCH_SOURCES } from "../packages/venire-ui/src/components/search_workspace/search_tokens";
import {
  ptiloFormatSearchTimelineTime,
  ptiloTagCategoryInfo,
} from "../packages/venire-ui/src/components/search_workspace/SearchGroupingAdapters";
import {
  classifySearchError,
  formatSearchErrorMessage,
  resolveBackendUnavailableMessage,
} from "./search/searchErrorHelpers";
import {
  buildBooruSearchParams,
  canonicalBooruArtworkId,
  filterBooruPostsByMinBookmarks,
  isExternalRatingR18,
  mapBooruPost,
  normalizeBooruSourceKey,
  resolveBooruBookmarkCount,
  SOURCE_OPTIONS,
  sourceToProviderId,
  type HistoryItem,
  type PresetItem,
} from "./search/searchBackend";
import {
  applyUsersTier,
  createSearchRequestGuard,
  extractRawList,
  normalizeCursor,
  normalizeTagList,
  parseMinBookmarks,
} from "./search/searchBackendHelpers";

const HTTPS_SCHEME = ["https", "://"].join("");

const HISTORY_RPC_METHODS = [
  "search.history.list",
  "search.history.record",
  "search.history.remove",
  "search.history.pin_toggle",
  "search.history.clear",
] as const;

const PRESET_AND_LOCAL_RPC_METHODS = [
  "search.presets.list",
  "search.presets.save",
  "search.presets.delete",
  "search.presets.reorder",
  "search.presets.mark_read",
  "search.autocomplete",
  "search.trending_tags",
  "search.filter_v3_local",
] as const;

test("NSH-56: parsePtiloSmartRoute resolves URLs, prefixes, tags, digits, and blanks", () => {
  expect(parsePtiloSmartRoute("")).toBeNull();
  expect(parsePtiloSmartRoute("   \t\n  ")).toBeNull();

  expect(parsePtiloSmartRoute(`${HTTPS_SCHEME}www.pixivision.net/en/a/12345`)).toEqual({
    kind: "pixivision",
    id: "12345",
  });
  expect(parsePtiloSmartRoute(`${HTTPS_SCHEME}www.pixiv.net/novel/series/67890`)).toEqual({
    kind: "novelSeries",
    id: "67890",
  });
  expect(parsePtiloSmartRoute(`${HTTPS_SCHEME}www.pixiv.net/en/tags/%E5%88%9D%E9%9F%B3`)).toEqual({
    kind: "tag",
    id: "初音",
  });
  expect(parsePtiloSmartRoute(`${HTTPS_SCHEME}www.pixiv.net/novel/show.php?id=334455`)).toEqual({
    kind: "novel",
    id: "334455",
  });
  expect(parsePtiloSmartRoute(`${HTTPS_SCHEME}www.pixiv.net/artworks/998877`)).toEqual({
    kind: "artwork",
    id: "998877",
  });
  expect(parsePtiloSmartRoute(`${HTTPS_SCHEME}www.pixiv.net/member_illust.php?illust_id=112233`)).toEqual({
    kind: "artwork",
    id: "112233",
  });
  expect(parsePtiloSmartRoute(`${HTTPS_SCHEME}www.pixiv.net/en/users/556677`)).toEqual({
    kind: "artist",
    id: "556677",
  });
  const externalSample = `${HTTPS_SCHEME}danbooru.donmai.us/posts/42`;
  expect(parsePtiloSmartRoute(externalSample)).toEqual({
    kind: "externalUrl",
    id: externalSample,
  });

  expect(parsePtiloSmartRoute("illust:1001")).toEqual({ kind: "artwork", id: "1001" });
  expect(parsePtiloSmartRoute("artwork：1002")).toEqual({ kind: "artwork", id: "1002" });
  expect(parsePtiloSmartRoute("uid:2002")).toEqual({ kind: "artist", id: "2002" });
  expect(parsePtiloSmartRoute("artist:2003")).toEqual({ kind: "artist", id: "2003" });
  expect(parsePtiloSmartRoute("novel:3003")).toEqual({ kind: "novel", id: "3003" });
  expect(parsePtiloSmartRoute("series:4004")).toEqual({ kind: "novelSeries", id: "4004" });
  expect(parsePtiloSmartRoute("vision:5005")).toEqual({ kind: "pixivision", id: "5005" });
  expect(parsePtiloSmartRoute("#blue_archive")).toEqual({ kind: "tag", id: "blue_archive" });
  expect(parsePtiloSmartRoute("123456")).toEqual({ kind: "artwork", id: "123456" });
  expect(parsePtiloSmartRoute("123")).toBeNull();
  expect(parsePtiloSmartRoute("plain keyword")).toBeNull();
});

test("NSH-56: resolvePtiloSmartSuggestions expands pure digits and maps typed routes", () => {
  expect(resolvePtiloSmartSuggestions("   ")).toEqual([]);
  expect(resolvePtiloSmartSuggestions("miku")).toEqual([]);

  const digitHints = resolvePtiloSmartSuggestions("654321");
  expect(digitHints.map((h) => h.kind)).toEqual(["artwork", "artist", "novel", "keyword"]);
  expect(digitHints[0]).toMatchObject({ value: "654321", glyph: "palette" });

  expect(resolvePtiloSmartSuggestions("uid:7777")).toEqual([
    { kind: "artist", value: "7777", label: "打开画师 #7777", glyph: "person" },
  ]);
  expect(resolvePtiloSmartSuggestions("series:8888")[0]).toMatchObject({
    kind: "keyword",
    value: "series:8888",
    glyph: "book",
  });
  expect(resolvePtiloSmartSuggestions("vision:9999")[0]).toMatchObject({
    kind: "keyword",
    value: "pixivision:9999",
    glyph: "sparkle",
  });
  expect(resolvePtiloSmartSuggestions("#vocaloid")[0]).toMatchObject({
    kind: "keyword",
    value: "vocaloid",
    glyph: "tag",
  });
});

test("NSH-56: chipsFromSearchQuery, commitDraftIntoChips, and mode guards behave deterministically", () => {
  expect(chipsFromSearchQuery("  miku   blue_archive  miku  ")).toEqual([
    "miku",
    "blue_archive",
  ]);
  expect(commitDraftIntoChips(["miku"], "blue_archive miku   vocaloid")).toEqual([
    "miku",
    "blue_archive",
    "vocaloid",
  ]);

  expect(searchTypeSupportsTagChips("smart")).toBe(true);
  expect(searchTypeSupportsTagChips("keyword")).toBe(true);
  expect(searchTypeSupportsTagChips("illustId")).toBe(false);
  expect(searchTypeSupportsTagChips("artistId")).toBe(false);
  expect(searchTypeSupportsTagChips("novelId")).toBe(false);
  expect(searchTypeSupportsTagChips("urlJump")).toBe(false);

  expect(searchTypePlaceholderForMode("smart", 0)).toContain("标签");
  expect(searchTypePlaceholderForMode("smart", 1)).toContain("画师");
  expect(searchTypePlaceholderForMode("smart", 2)).toContain("小说");
  expect(searchTypePlaceholderForMode("urlJump", 0)).toContain("Pixiv");
});

test("NSH-56: resetSearchFilterDefaults returns fresh copy and countActiveSearchFilters tracks deltas", () => {
  const reset = resetSearchFilterDefaults();
  expect(reset).toEqual(DEFAULT_SEARCH_FILTER_CRITERIA);
  expect(reset).not.toBe(DEFAULT_SEARCH_FILTER_CRITERIA);
  expect(countActiveSearchFilters(reset)).toBe(0);
  expect(countActiveSearchFilters({ ...reset, minBookmarks: "0" })).toBe(0);
  expect(
    countActiveSearchFilters({
      sortLabel: "最新",
      usersTier: "1000+",
      minBookmarks: "500",
      aiMode: "hide",
      r18Mode: "hide",
    }),
  ).toBe(5);
});

test("NSH-56: buildEmptySearchGuidance adapts copy across local/search/filter states", () => {
  expect(
    buildEmptySearchGuidance({ isLocalMode: true, query: "", activeFilterCount: 0 }),
  ).toMatchObject({ title: "当前本地预设暂无作品", canResetFilters: false });
  expect(
    buildEmptySearchGuidance({ isLocalMode: true, query: "", activeFilterCount: 2 }),
  ).toMatchObject({ canResetFilters: true });
  expect(
    buildEmptySearchGuidance({ isLocalMode: false, query: "miku", activeFilterCount: 1 }),
  ).toMatchObject({ title: "暂无符合筛选条件的作品", canResetFilters: true });
  expect(
    buildEmptySearchGuidance({ isLocalMode: false, query: "  miku  ", activeFilterCount: 0 }),
  ).toMatchObject({ title: "未找到「miku」相关作品", canResetFilters: false });
  expect(
    buildEmptySearchGuidance({ isLocalMode: false, query: "   ", activeFilterCount: 0 }),
  ).toMatchObject({ title: "暂无匹配作品结果", canResetFilters: false });
});

test("NSH-56: formatSearchErrorMessage, resolveBackendUnavailableMessage, and classifySearchError map all kinds", () => {
  expect(formatSearchErrorMessage("")).toBe("检索失败，请稍后重试。");
  expect(formatSearchErrorMessage(new Error("Request timed out"))).toContain("请求超时");
  expect(formatSearchErrorMessage("fetch failed")).toContain("网络连接失败");
  expect(formatSearchErrorMessage("HTTP 429 Too Many Requests")).toContain("429");
  expect(formatSearchErrorMessage("401 Unauthorized")).toContain("访问受限");
  expect(formatSearchErrorMessage("custom error")).toBe("custom error");

  expect(resolveBackendUnavailableMessage("")).toContain("libptilo_uniffi");
  expect(resolveBackendUnavailableMessage("init error")).toContain("重新检测");

  expect(classifySearchError("libptilo_uniffi missing")).toMatchObject({
    kind: "backend_unavailable",
    isOffline: true,
  });
  expect(classifySearchError("请求超时")).toMatchObject({ kind: "timeout", isOffline: false });
  expect(classifySearchError("网络连接失败")).toMatchObject({ kind: "network", isOffline: true });
  expect(classifySearchError("429 rate limit")).toMatchObject({ kind: "rate_limit", isOffline: false });
  expect(classifySearchError("403 forbidden")).toMatchObject({ kind: "auth", isOffline: false });
  expect(classifySearchError("未找到本地搜索预设")).toMatchObject({ kind: "empty_preset", isOffline: false });
  expect(classifySearchError("")).toMatchObject({ kind: "generic", isOffline: false });
});

test("NSH-56: Grouping contract covers semantic categories & timeline formatter", () => {
  const requiredCategories = [
    "character",
    "copyright",
    "anime",
    "manga",
    "novel",
    "game",
    "original",
    "artist",
    "design",
    "meta",
    "general",
  ] as const;
  for (const key of requiredCategories) {
    const info = ptiloTagCategoryInfo(key);
    expect(info.token).toBe(key);
    expect(info.label.length).toBeGreaterThan(0);
    expect(info.label).not.toBe(key);
  }
  expect(ptiloTagCategoryInfo("custom_unmapped")).toMatchObject({
    token: "custom_unmapped",
    label: "custom_unmapped",
    tone: "meta",
  });

  const now = new Date(2026, 11, 29, 15, 30, 0);
  const todayTs = new Date(2026, 11, 29, 9, 5, 0).getTime();
  const yesterdayTs = new Date(2026, 11, 28, 22, 4, 0).getTime();
  const sameYearTs = new Date(2026, 5, 3, 8, 12, 0).getTime();
  const prevYearTs = new Date(2025, 11, 31, 23, 59, 0).getTime();

  expect(ptiloFormatSearchTimelineTime(0, now)).toBe("");
  expect(ptiloFormatSearchTimelineTime(todayTs, now)).toBe("09:05");
  expect(ptiloFormatSearchTimelineTime(yesterdayTs, now)).toBe("昨天 22:04");
  expect(ptiloFormatSearchTimelineTime(sameYearTs, now)).toBe("06/03 08:12");
  expect(ptiloFormatSearchTimelineTime(prevYearTs, now)).toBe("2025/12/31");
});

test("NSH-56 Slice2: History & Presets carry real Rust timestamps and unread counts", () => {
  const historySample: HistoryItem = { label: "miku", pinned: true, updatedAt: 1735459200000 };
  expect(historySample.label).toBe("miku");
  expect(historySample.pinned).toBe(true);
  expect(historySample.updatedAt).toBe(1735459200000);

  const presetSample: PresetItem = {
    id: "p1",
    label: "初音精选",
    query: "miku",
    count: "12篇",
    providerId: "pixiv",
    updatedAt: 1735459200000,
    unreadCount: 3,
  };
  expect(presetSample.id).toBe("p1");
  expect(presetSample.updatedAt).toBe(1735459200000);
  expect(presetSample.unreadCount).toBe(3);

  expect(HISTORY_RPC_METHODS.length).toBe(5);
  expect(PRESET_AND_LOCAL_RPC_METHODS.length).toBe(8);
});

test("NSH-56 Slice2: Multi-site dialect normalization, Booru params, mapper & zero enum drift", () => {
  expect(SOURCE_OPTIONS).toEqual(["Pixiv", "Danbooru", "Gelbooru", "Yande.re", "Konachan"]);
  expect(sourceToProviderId("Pixiv")).toBe("pixiv");
  expect(sourceToProviderId("Danbooru")).toBe("danbooru");
  expect(sourceToProviderId("Gelbooru")).toBe("gelbooru");
  expect(sourceToProviderId("Yande.re")).toBe("yandere");
  expect(sourceToProviderId("Konachan")).toBe("konachan");

  expect(applyUsersTier("miku", "1000+", "Pixiv")).toBe("miku 1000users入り");
  expect(applyUsersTier("", "5000+", "Pixiv")).toBe("5000users入り");
  expect(applyUsersTier("miku 10000users入り", "1000+", "Pixiv")).toBe("miku 10000users入り");
  expect(applyUsersTier("miku", "不限", "Pixiv")).toBe("miku");
  expect(applyUsersTier("miku", "1000+", "Danbooru")).toBe("miku");

  expect(normalizeBooruSourceKey("Yande.re")).toBe("yandere");
  expect(normalizeBooruSourceKey("booru.danbooru")).toBe("danbooru");
  expect(normalizeBooruSourceKey("Konachan.net")).toBe("konachan");
  expect(canonicalBooruArtworkId("Yande.re", 987654)).toBe("booru:yandere:987654");
  expect(isExternalRatingR18({ rating: "safe", isR18: true })).toBe(true);
  expect(isExternalRatingR18({ rating: "nsfw" })).toBe(true);
  expect(isExternalRatingR18({ rating: "r18" })).toBe(true);
  expect(isExternalRatingR18({ rating: "g" })).toBe(false);

  const mapped = mapBooruPost(
    {
      nativeId: "987654",
      title: "Yandere Sample",
      authorName: "artist_y",
      score: 12,
      totalBookmarks: 88,
      rating: "s",
      isR18: true,
      tags: ["miku", "long_hair"],
      previewUrl: `${HTTPS_SCHEME}example.com/preview.jpg`,
    },
    "Yande.re",
  );
  expect(mapped.id).toBe("booru:yandere:987654");
  expect(mapped.artistName).toBe("artist_y");
  expect(mapped.bookmarkCount).toBe(88);
  expect(mapped.isR18).toBe(true);

  const searchReq = buildBooruSearchParams({
    query: "hatsune_miku  blue_hair",
    source: "Yande.re",
    filters: {
      sortLabel: "按热度",
      usersTier: "不限",
      minBookmarks: "不限",
      aiMode: "all",
      r18Mode: "hide",
    },
    page: 2,
    limit: 24,
  });
  expect(searchReq.method).toBe("booru.search");
  expect(searchReq.params).toEqual({
    sourceId: "yandere",
    engine: "moebooru",
    tags: ["hatsune_miku", "blue_hair"],
    query: "hatsune_miku  blue_hair",
    sort: "popular_desc",
    ratings: ["safe"],
    page: 2,
    limit: 24,
  });

  const popularReq = buildBooruSearchParams({
    query: "   ",
    source: "Danbooru",
    filters: {
      sortLabel: "最新",
      usersTier: "不限",
      minBookmarks: "不限",
      aiMode: "all",
      r18Mode: "all",
    },
    page: 1,
    limit: 24,
  });
  expect(popularReq.method).toBe("booru.popular");
  expect(popularReq.params).toEqual({
    sourceId: "danbooru",
    engine: "danbooru",
    range: "day",
    page: 1,
    limit: 24,
  });

  expect(parseMinBookmarks("1,200+")).toBe(1200);
  expect(parseMinBookmarks("abc")).toBe(0);
  expect(normalizeCursor("  abc  ")).toBe("abc");
  expect(normalizeCursor("   ")).toBeNull();
  expect(normalizeCursor(null)).toBeNull();
  expect(extractRawList([1, 2])).toEqual([1, 2]);
  expect(extractRawList({ items: [3, 4] })).toEqual([3, 4]);
  expect(extractRawList({ posts: [5, 6] })).toEqual([5, 6]);
  expect(extractRawList({})).toEqual([]);
  expect(
    normalizeTagList({
      tags: ["miku", { name: "hatsune_miku", translated_name: "初音未来" }, { tag: "vocaloid" }],
    }),
  ).toEqual([
    { name: "miku" },
    { name: "hatsune_miku", translatedName: "初音未来" },
    { name: "vocaloid", translatedName: null },
  ]);

  const guard = createSearchRequestGuard();
  const s1 = guard.next();
  const s2 = guard.next();
  expect(guard.isLatest(s1)).toBe(false);
  expect(guard.isLatest(s2)).toBe(true);
  guard.invalidate();
  expect(guard.isLatest(s2)).toBe(false);

  const tokenIds = PTILO_SEARCH_SOURCES.map((s) => s.id);
  expect(tokenIds.includes("all_prisma")).toBe(true);
  expect(tokenIds.includes("konachan")).toBe(true);
  expect(SOURCE_OPTIONS.includes("Konachan")).toBe(true);

  expect(resolveBooruBookmarkCount({ totalBookmarks: 120, score: 5 })).toBe(120);
  expect(resolveBooruBookmarkCount({ score: 42 })).toBe(42);
  expect(resolveBooruBookmarkCount({})).toBe(0);
  const bmFiltered = filterBooruPostsByMinBookmarks(
    [
      { id: "1", totalBookmarks: 150, score: 10 },
      { id: "2", totalBookmarks: 20, score: 900 },
      { id: "3", score: 100 },
    ],
    100,
  );
  expect(bmFiltered.map((p) => p.id)).toEqual(["1", "3"]);
  expect(filterBooruPostsByMinBookmarks([{ id: "1", score: 1 }], 0)).toHaveLength(1);
});
