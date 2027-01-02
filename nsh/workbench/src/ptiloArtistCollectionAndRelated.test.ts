import { readFileSync } from "node:fs";
import { expect, test } from "nsh/test";
import {
  isRenderableArtistImage,
} from "../../packages/venire-ui/src/components/cards/VenireRecommendedArtistCard";
import {
  EMPTY_PTILO_REACTION_FILTER,
  EMPTY_PTILO_UNIFIED_FILTER,
  buildCollectionFilterRpcParams,
  buildUnifiedFilterSummaryChips,
  clearUnifiedFilterDimension,
  encodePersistedCollectionFiltersMap,
  isUnifiedFilterActive,
  parsePersistedCollectionFiltersMap,
  parseUnifiedFilter,
  serializeUnifiedFilter,
  type PtiloUnifiedFilter,
} from "../../packages/venire-ui/src/components/dialogs/ptilo_unified_filter_model";
import { deriveArtistTagFacets } from "./ptiloArtistClient";
import type { LivePtiloArtwork } from "./ptiloBackend";
import {
  filterCollectionViaRustRpc,
  loadScopedCollectionFilter,
  saveScopedCollectionFilter,
} from "./ptiloCollectionFilterClient";

function readRepoText(relPath: string): string {
  return readFileSync(decodeURIComponent(new URL(relPath, import.meta.url).pathname), "utf8");
}

function makeArtwork(overrides: Partial<LivePtiloArtwork> & { id: string; illustId: number }): LivePtiloArtwork {
  return {
    authorId: 42,
    title: overrides.id,
    artistName: "gulcasa",
    artistRelation: "neutral",
    bookmarkCount: 100,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    isR18: false,
    isAi: false,
    hasSeries: false,
    tags: [{ name: "原创", label: "Original" }],
    width: 1200,
    height: 1600,
    totalViews: 1000,
    createDate: "2026-12-01",
    sourceId: "pixiv",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    ...overrides,
  };
}

test("ptilo_unified_filter_model: full Flutter schema round-trip serialization", () => {
  const full: PtiloUnifiedFilter = {
    query: "cat -ai OR dog",
    tag: "原创",
    sort: "default",
    sortRules: [
      { field: "bookmarks", descending: true },
      { field: "formula", descending: false },
    ],
    formulaWeights: { bookmarks: 2.5, views: 0.05, rate: 180 },
    usersThreshold: "10000",
    minBookmarks: 120,
    maxBookmarks: 5000,
    timeRange: "custom",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    ratioPattern: "portrait",
    resolutionBucket: "gt3000",
    workType: "manga",
    aiMode: "hide_ai",
    r18Mode: "safe",
    hideBookmarked: true,
    applyMutes: true,
    reactionFilter: {
      artworkEmojiIds: ["fire", "heart"],
      artworkMatchMode: "all",
      artistEmojiIds: ["sparkle"],
      artistMatchMode: "exclude",
      keepScope: "kept_only",
      ratingScope: "rated_only",
      minRating: 7.5,
      maxRating: 9.5,
    },
  };

  const json = serializeUnifiedFilter(full);
  const parsed = parseUnifiedFilter(json);
  expect(parsed).toEqual(full);
  expect(isUnifiedFilterActive(parsed)).toBe(true);

  const legacy = parseUnifiedFilter({ aiMode: "EXCLUDE_AI", r18Mode: "SAFE" });
  expect(legacy.aiMode).toBe("hide_ai");
  expect(legacy.r18Mode).toBe("safe");
});

test("ptilo_unified_filter_model: all 17 summary chips emit and clear cleanly", () => {
  const activeAll: PtiloUnifiedFilter = {
    query: "sky",
    tag: "blue",
    sort: "default",
    sortRules: [{ field: "bookmarks", descending: true }],
    formulaWeights: EMPTY_PTILO_UNIFIED_FILTER.formulaWeights,
    usersThreshold: "5000",
    minBookmarks: 100,
    maxBookmarks: 900,
    timeRange: "7d",
    startDate: null,
    endDate: null,
    ratioPattern: "landscape",
    resolutionBucket: "1k_3k",
    workType: "illust",
    aiMode: "hide_ai",
    r18Mode: "r18",
    hideBookmarked: true,
    applyMutes: true,
    reactionFilter: {
      artworkEmojiIds: ["fire"],
      artworkMatchMode: "any",
      artistEmojiIds: ["art"],
      artistMatchMode: "all",
      keepScope: "reacted_only",
      ratingScope: "rated_only",
      minRating: 8,
      maxRating: null,
    },
  };

  const chips = buildUnifiedFilterSummaryChips(activeAll);
  const expectedDims = [
    "query",
    "tag",
    "sort",
    "users",
    "bookmarks",
    "time",
    "ratio",
    "resolution",
    "workType",
    "ai",
    "r18",
    "bookmarked",
    "mutes",
    "reaction_artwork",
    "reaction_artist",
    "reaction_keep_scope",
    "reaction_rating",
  ] as const;

  expect(chips.map((c) => c.dimKey)).toEqual([...expectedDims]);

  let current = activeAll;
  for (const dim of expectedDims) {
    current = clearUnifiedFilterDimension(current, dim);
  }
  expect(isUnifiedFilterActive(current)).toBe(false);
  expect(buildUnifiedFilterSummaryChips(current)).toEqual([]);
});

test("ptilo_unified_filter_model: persisted map drops empties and caps at 64 scopes", () => {
  const rawMap: Record<string, PtiloUnifiedFilter> = {
    emptyScope: EMPTY_PTILO_UNIFIED_FILTER,
  };
  for (let i = 0; i < 70; i += 1) {
    rawMap[`artist:${i}`] = { ...EMPTY_PTILO_UNIFIED_FILTER, query: `q${i}` };
  }
  const encoded = encodePersistedCollectionFiltersMap(rawMap);
  const decoded = parsePersistedCollectionFiltersMap(encoded);
  const keys = Object.keys(decoded);
  expect(keys.length).toBe(64);
  expect(decoded.emptyScope).toBeUndefined();
  expect(decoded["artist:0"]).toBeUndefined();
  expect(decoded["artist:69"]?.query).toBe("q69");
});

test("ptilo_unified_filter_model: buildCollectionFilterRpcParams matches Rust contract", () => {
  const params = buildCollectionFilterRpcParams({
    scope: "artist",
    items: [{ id: "illust:1" }],
    filter: {
      ...EMPTY_PTILO_UNIFIED_FILTER,
      query: "portrait -sketch",
      tag: "原创",
      workType: "novel",
      usersThreshold: "1000",
      minBookmarks: 50,
      hideBookmarked: true,
      applyMutes: true,
      sortRules: [{ field: "formula", descending: true }],
      formulaWeights: { bookmarks: 1.5, views: 0.02, rate: 120 },
      reactionFilter: {
        ...EMPTY_PTILO_REACTION_FILTER,
        artworkEmojiIds: ["fire"],
        keepScope: "kept_only",
        minRating: 7.5,
      },
    },
    accountId: 9,
    bookmarkedIds: [123],
    mutedTags: ["spam"],
  });

  expect(params.scope).toBe("artist");
  expect(params.query).toBe("portrait -sketch");
  expect(params.tag).toBe("原创");
  expect(params.mediaType).toBe("novel");
  expect(params.usersThreshold).toBe("1000");
  expect(params.minBookmarks).toBe(50);
  expect(params.hideBookmarked).toBe(true);
  expect(params.bookmarkedIds).toEqual([123]);
  expect(params.applyMutes).toBe(true);
  expect(params.mutedTags).toEqual(["spam"]);
  expect(params.sortRules).toEqual([{ field: "formula", descending: true }]);
  expect(params.formulaWeights).toEqual({ bookmarks: 1.5, views: 0.02, rate: 120 });
  expect(params.reactionFilter).toEqual({
    artworkEmojiIds: ["fire"],
    keepScope: "kept_only",
    minRating: 7.5,
  });
  expect(params.accountId).toBe(9);
});

test("ptiloCollectionFilterClient: calls Rust collection.filter, keeps sort order, and handles fallback", async () => {
  const artA = makeArtwork({ id: "illust:10", illustId: 10, bookmarkCount: 50 });
  const artB = makeArtwork({ id: "illust:20", illustId: 20, bookmarkCount: 500 });
  const novel = { id: "30", title: "Short Story", tags: ["科幻"], totalBookmarks: 200 };

  let capturedMethod = "";
  let capturedParams: Record<string, unknown> = {};
  const result = await filterCollectionViaRustRpc({
    scope: "artist",
    works: [artA, artB],
    novels: [novel],
    authorId: 42,
    authorName: "gulcasa",
    filter: {
      ...EMPTY_PTILO_UNIFIED_FILTER,
      query: "short",
      sortRules: [{ field: "bookmarks", descending: true }],
    },
    bookmarkedIds: ["illust:10"],
    rpc: async <T,>(method: string, params?: Record<string, unknown>) => {
      capturedMethod = method;
      capturedParams = params ?? {};
      return {
        items: [{ id: "illust:20" }, { id: "novel:30" }],
      } as T;
    },
  });

  expect(capturedMethod).toBe("collection.filter");
  expect(result.usedFallback).toBe(false);
  expect(result.works.map((w) => w.id)).toEqual(["illust:20"]);
  expect(result.novels.map((n) => n.id)).toEqual(["30"]);
  expect((capturedParams.items as unknown[]).length).toBe(3);

  const fallbackResult = await filterCollectionViaRustRpc({
    scope: "artist",
    works: [artA, artB],
    novels: [novel],
    filter: { ...EMPTY_PTILO_UNIFIED_FILTER, query: "x" },
    rpc: async () => {
      throw new Error("offline");
    },
  });
  expect(fallbackResult.usedFallback).toBe(true);
  expect(fallbackResult.works.length).toBe(2);
  expect(fallbackResult.novels.length).toBe(1);
});

test("ptiloCollectionFilterClient: persists and reads scoped filters with legacy fallback", async () => {
  const backing: Record<string, string> = {};
  const store = {
    stringValue: (key: string, fallback: string) => backing[key] ?? fallback,
    setSettingValue: async (key: string, value: unknown) => {
      backing[key] = String(value);
    },
  };

  await saveScopedCollectionFilter(store, "artist:42", {
    ...EMPTY_PTILO_UNIFIED_FILTER,
    query: "legacy",
  });
  const loaded = loadScopedCollectionFilter(store, "artist:artist:42", ["artist:42"]);
  expect(loaded.query).toBe("legacy");

  await saveScopedCollectionFilter(
    store,
    "artist:artist:42",
    EMPTY_PTILO_UNIFIED_FILTER,
    ["artist:42"],
  );
  const afterClear = loadScopedCollectionFilter(store, "artist:artist:42", ["artist:42"]);
  expect(isUnifiedFilterActive(afterClear)).toBe(false);
});

test("VenireRecommendedArtistCard: rejects raw pximg URLs and is reused by Following and Related", () => {
  expect(isRenderableArtistImage("https://i.pximg.net/user-profile/img/a.jpg")).toBe(false);
  expect(isRenderableArtistImage("http://i.pximg.net/c/540x540/1_p0.jpg")).toBe(false);
  expect(isRenderableArtistImage("   ")).toBe(false);
  expect(isRenderableArtistImage(null)).toBe(false);
  expect(isRenderableArtistImage("file:///tmp/cached.jpg")).toBe(true);
  expect(isRenderableArtistImage("asset:avatar")).toBe(true);
  expect(isRenderableArtistImage("https://example.com/ok.jpg")).toBe(true);

  const followingSrc = readRepoText("../pages/ptilo_following_page_sections_parts.tsx");
  const relatedSrc = readRepoText(
    "../../packages/venire-ui/src/components/detail/ptilo_artist_related_sheet.tsx",
  );
  expect(followingSrc).toContain("VenireRecommendedArtistCard");
  expect(followingSrc).toContain('testIDPrefix="following"');
  expect(relatedSrc).toContain("VenireRecommendedArtistCard");
  expect(relatedSrc).toContain('emptyPreviewLabel="点击进入画师主页浏览作品"');
});

test("PtiloArtistBubbleHost and ptiloArtistClient wire local filter and related image hydration", () => {
  const hostSrc = readRepoText("./PtiloArtistBubbleHost.tsx");
  const clientSrc = readRepoText("./ptiloArtistClient.ts");

  expect(hostSrc).not.toContain("b.openTag(");
  expect(hostSrc).toContain("PtiloUnifiedCollectionFilterSheet");
  expect(hostSrc).toContain("filterCollectionViaRustRpc");
  expect(hostSrc).toContain("resolveCachedImageUrl");
  expect(hostSrc).toContain("relatedPreviewCount");
  expect(hostSrc).toContain("openCollectionFilter(true)");

  expect(clientSrc).toContain("sampleIllustUrls");
  expect(clientSrc).toContain("u.works");
  expect(clientSrc).toContain("u.illusts");

  const facets = deriveArtistTagFacets(
    [makeArtwork({ id: "illust:1", illustId: 1, tags: [{ name: "原创", label: "Original" }] })],
    [{ id: "9", title: "Story", tags: ["原创", "科幻"] }],
  );
  expect(facets[0]).toEqual({ name: "原创", translatedName: "Original", count: 2 });
  expect(facets[1]).toEqual({ name: "科幻", count: 1 });
});
