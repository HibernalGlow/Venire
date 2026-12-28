import assert from "node:assert/strict";
import test from "node:test";
import {
  ADVANCED_BOUNDS,
  DEFAULT_ADVANCED_SETTINGS,
  DEFAULT_SOURCE_OPTIONS,
  VALID_MEDIA_TYPES,
  VALID_SORT_FIELDS,
  VALID_TIME_WINDOW_PRESETS,
  clampBound,
  computeAdvancedBackoffMs,
  computeWeightRatios,
  isValidIsoDate,
  normalizeAdvancedSettings,
  normalizeSourceIds,
  stepBound,
  toCollectionConfigPatch,
  toListQueryParams,
  validateAdvancedSettings,
  type PtiloLocalRankingAdvancedSettings,
} from "./PtiloLocalRankingAdvancedSettingsModel.ts";
import {
  DEFAULT_LOCAL_RANKING_CONFIG,
  normalizeLocalRankingConfig,
} from "./PtiloLocalRankingSettingsModel.ts";

// ---------------------------------------------------------------------------
// Defaults & round-trip
// ---------------------------------------------------------------------------

test("default advanced settings have zero validation issues", () => {
  const issues = validateAdvancedSettings(DEFAULT_ADVANCED_SETTINGS);
  assert.deepEqual(issues, []);
});

test("defaults round-trip through normalize, null/undefined/empty, and JSON", () => {
  assert.deepEqual(normalizeAdvancedSettings(undefined), DEFAULT_ADVANCED_SETTINGS);
  assert.deepEqual(normalizeAdvancedSettings(null), DEFAULT_ADVANCED_SETTINGS);
  assert.deepEqual(normalizeAdvancedSettings({}), DEFAULT_ADVANCED_SETTINGS);
  assert.deepEqual(
    normalizeAdvancedSettings(DEFAULT_ADVANCED_SETTINGS as unknown as Record<string, unknown>),
    DEFAULT_ADVANCED_SETTINGS,
  );
  const jsonRoundTripped = normalizeAdvancedSettings(
    JSON.parse(JSON.stringify(DEFAULT_ADVANCED_SETTINGS)) as Record<string, unknown>,
  );
  assert.deepEqual(jsonRoundTripped, DEFAULT_ADVANCED_SETTINGS);
});

// ---------------------------------------------------------------------------
// Section 1: 数据源范围 (sourceScope)
// ---------------------------------------------------------------------------

test("section 1 (sourceScope): normalization trims, deduplicates, strips all_prisma, and falls back to pixiv", () => {
  assert.ok(DEFAULT_SOURCE_OPTIONS.includes("pixiv"));
  assert.deepEqual(
    normalizeSourceIds([" Pixiv ", "danbooru", "PIXIV", "all_prisma", "", 42, "  \t  "]),
    ["pixiv", "danbooru"],
  );
  assert.deepEqual(normalizeSourceIds(["yandere", "sankaku", "YANDERE"]), [
    "yandere",
    "sankaku",
  ]);
  assert.deepEqual(normalizeSourceIds([]), ["pixiv"]);
  assert.deepEqual(normalizeSourceIds(["all_prisma", "   "]), ["pixiv"]);
  assert.deepEqual(normalizeSourceIds(null), ["pixiv"]);
});

test("section 1 (sourceScope): validateAdvancedSettings reports error when sourceIds is empty", () => {
  const emptyScope: PtiloLocalRankingAdvancedSettings = {
    ...DEFAULT_ADVANCED_SETTINGS,
    sourceScope: { sourceIds: [], includeAllPrisma: false },
  };
  const issues = validateAdvancedSettings(emptyScope);
  assert.ok(
    issues.some((i) => i.severity === "error" && i.field === "sourceScope.sourceIds"),
  );
});

// ---------------------------------------------------------------------------
// Section 2: 时间窗 (timeWindow)
// ---------------------------------------------------------------------------

test("section 2 (timeWindow): all valid presets round-trip and invalid dates normalize", () => {
  for (const preset of VALID_TIME_WINDOW_PRESETS) {
    const normalized = normalizeAdvancedSettings({
      timeWindow: { preset, startDate: "  2026-12-01  ", endDate: "   " },
    });
    assert.equal(normalized.timeWindow.preset, preset);
    assert.equal(normalized.timeWindow.startDate, "2026-12-01");
    assert.equal(normalized.timeWindow.endDate, null);
  }
  const badDateField = normalizeAdvancedSettings({
    timeWindow: { startDate: 12345, endDate: "" },
  });
  assert.equal(badDateField.timeWindow.startDate, null);
  assert.equal(badDateField.timeWindow.endDate, null);
});

test("section 2 (timeWindow): ISO date validation detects malformed and non-existent calendar dates", () => {
  assert.equal(isValidIsoDate("2026-12-28"), true);
  assert.equal(isValidIsoDate("2024-02-29"), true);
  assert.equal(isValidIsoDate("2026-02-29"), false);
  assert.equal(isValidIsoDate("2026-13-01"), false);
  assert.equal(isValidIsoDate("2026-00-10"), false);
  assert.equal(isValidIsoDate("2026-04-31"), false);
  assert.equal(isValidIsoDate("2026/12/28"), false);
  assert.equal(isValidIsoDate(""), false);
  assert.equal(isValidIsoDate(null), false);
});

test("section 2 (timeWindow): custom date validation respects unrestrictedTimeRange and preset", () => {
  // Unrestricted skips custom date errors
  const unrestricted = normalizeAdvancedSettings({
    timeWindow: {
      unrestrictedTimeRange: true,
      preset: "custom",
      startDate: "bad-start",
      endDate: "bad-end",
    },
  });
  assert.equal(
    validateAdvancedSettings(unrestricted).filter((i) => i.severity === "error").length,
    0,
  );

  // Non-custom preset skips custom date errors
  const preset7d = normalizeAdvancedSettings({
    timeWindow: {
      unrestrictedTimeRange: false,
      preset: "7d",
      startDate: "bad-start",
      endDate: "bad-end",
    },
  });
  assert.equal(
    validateAdvancedSettings(preset7d).filter((i) => i.severity === "error").length,
    0,
  );

  // Individual malformed start/end errors
  const badStart = normalizeAdvancedSettings({
    timeWindow: {
      unrestrictedTimeRange: false,
      preset: "custom",
      startDate: "2026-02-29",
      endDate: "2026-12-31",
    },
  });
  assert.ok(
    validateAdvancedSettings(badStart).some(
      (i) => i.severity === "error" && i.field === "timeWindow.startDate",
    ),
  );

  const badEnd = normalizeAdvancedSettings({
    timeWindow: {
      unrestrictedTimeRange: false,
      preset: "custom",
      startDate: "2026-12-01",
      endDate: "2026-13-01",
    },
  });
  assert.ok(
    validateAdvancedSettings(badEnd).some(
      (i) => i.severity === "error" && i.field === "timeWindow.endDate",
    ),
  );

  // Equal dates and equal window minutes produce zero issues
  const equalBounds = normalizeAdvancedSettings({
    timeWindow: {
      unrestrictedTimeRange: false,
      preset: "custom",
      startDate: "2026-12-28",
      endDate: "2026-12-28",
      newestMinutes: 1000,
      recentMinutes: 1000,
      olderMinutes: 1000,
    },
  });
  assert.deepEqual(validateAdvancedSettings(equalBounds), []);
});

// ---------------------------------------------------------------------------
// Section 3: 排序权重 (rankingWeights)
// ---------------------------------------------------------------------------

test("section 3 (rankingWeights): sortRules accept all valid fields, deduplicate, default descending=true", () => {
  const normalized = normalizeAdvancedSettings({
    rankingWeights: {
      sortRules: VALID_SORT_FIELDS.map((field) => ({ field })),
    },
  });
  assert.deepEqual(
    normalized.rankingWeights.sortRules,
    VALID_SORT_FIELDS.map((field) => ({ field, descending: true })),
  );

  const fallbackEmpty = normalizeAdvancedSettings({
    rankingWeights: { sortRules: [{ field: "invalid" }, null, "bad"] },
  });
  assert.deepEqual(
    fallbackEmpty.rankingWeights.sortRules,
    DEFAULT_ADVANCED_SETTINGS.rankingWeights.sortRules,
  );
});

test("section 3 (rankingWeights): computeWeightRatios handles zero total and rounding", () => {
  const zero = computeWeightRatios({
    bookmarks: 0,
    views: 0,
    bookmarkRate: 0,
    recency: 0,
    sortRules: [{ field: "bookmarks", descending: true }],
  });
  assert.deepEqual(zero, {
    total: 0,
    bookmarksPct: 0,
    viewsPct: 0,
    bookmarkRatePct: 0,
    recencyPct: 0,
  });

  const ratios = computeWeightRatios({
    bookmarks: 50,
    views: 25,
    bookmarkRate: 25,
    recency: 0,
    sortRules: [{ field: "bookmarks", descending: true }],
  });
  assert.equal(ratios.total, 100);
  assert.equal(ratios.bookmarksPct, 50);
  assert.equal(ratios.viewsPct, 25);
  assert.equal(ratios.bookmarkRatePct, 25);
  assert.equal(ratios.recencyPct, 0);
});

// ---------------------------------------------------------------------------
// Section 4: 去重与过滤 (dedupAndFilter)
// ---------------------------------------------------------------------------

test("section 4 (dedupAndFilter): all media types round-trip and invalid toggles fall back", () => {
  for (const mediaType of VALID_MEDIA_TYPES) {
    const normalized = normalizeAdvancedSettings({
      dedupAndFilter: { mediaType },
    });
    assert.equal(normalized.dedupAndFilter.mediaType, mediaType);
  }
  const fallback = normalizeAdvancedSettings({
    dedupAndFilter: {
      dedupByWorkId: "no",
      hideAi: 1,
      hideR18: null,
      mediaType: "gif",
      minBookmarks: -50,
      knownTailStopCount: 99,
    },
  });
  assert.equal(fallback.dedupAndFilter.dedupByWorkId, true);
  assert.equal(fallback.dedupAndFilter.hideAi, false);
  assert.equal(fallback.dedupAndFilter.hideR18, false);
  assert.equal(fallback.dedupAndFilter.mediaType, "all");
  assert.equal(fallback.dedupAndFilter.minBookmarks, 0);
  assert.equal(fallback.dedupAndFilter.knownTailStopCount, 20);
});

// ---------------------------------------------------------------------------
// Section 5: 并发与节流 (concurrencyThrottle)
// ---------------------------------------------------------------------------

test("section 5 (concurrencyThrottle): equal intervals do not warn; incremental > refresh warns", () => {
  const equal = normalizeAdvancedSettings({
    concurrencyThrottle: { incrementalMinutes: 1440, refreshMinutes: 1440 },
  });
  assert.deepEqual(validateAdvancedSettings(equal), []);

  const inverted = normalizeAdvancedSettings({
    concurrencyThrottle: { incrementalMinutes: 1500, refreshMinutes: 1440 },
  });
  assert.ok(
    validateAdvancedSettings(inverted).some(
      (i) => i.severity === "warning" && i.field === "concurrencyThrottle.incrementalMinutes",
    ),
  );
});

// ---------------------------------------------------------------------------
// Section 6: 重试与退避 (retryPolicy)
// ---------------------------------------------------------------------------

test("section 6 (retryPolicy): maxAttempts=0 only warns when auto-retry toggles are enabled", () => {
  const quiet = normalizeAdvancedSettings({
    retryPolicy: {
      maxAttempts: 0,
      retryOnNetwork: false,
      retryOnRateLimit: false,
    },
  });
  assert.deepEqual(validateAdvancedSettings(quiet), []);

  const rateLimitOnly = normalizeAdvancedSettings({
    retryPolicy: {
      maxAttempts: 0,
      retryOnNetwork: false,
      retryOnRateLimit: true,
    },
  });
  assert.ok(
    validateAdvancedSettings(rateLimitOnly).some(
      (i) => i.severity === "warning" && i.field === "retryPolicy.maxAttempts",
    ),
  );
});

test("section 6 (retryPolicy): exponential backoff matches Rust formula and edge inputs", () => {
  const policy = DEFAULT_ADVANCED_SETTINGS.retryPolicy;
  assert.equal(computeAdvancedBackoffMs(policy, 0), 30_000);
  assert.equal(computeAdvancedBackoffMs(policy, -3), 30_000);
  assert.equal(computeAdvancedBackoffMs(policy, 1.9), 60_000);
  assert.equal(computeAdvancedBackoffMs(policy, 99), 480_000);
  assert.equal(computeAdvancedBackoffMs(policy, 0, 90_000), 90_000);
  assert.equal(computeAdvancedBackoffMs(policy, 1, 10_000), 60_000);
  assert.equal(computeAdvancedBackoffMs(policy, 0, Number.NaN), 30_000);
  assert.equal(computeAdvancedBackoffMs(policy, 0, Number.POSITIVE_INFINITY), 30_000);
  assert.equal(computeAdvancedBackoffMs(policy, 0, null), 30_000);
  assert.equal(
    computeAdvancedBackoffMs({ ...policy, respectRetryAfter: false }, 0, 90_000),
    30_000,
  );
});

// ---------------------------------------------------------------------------
// Section 7: 结果上限 (resultLimits) & all-section numeric bounds
// ---------------------------------------------------------------------------

test("section 7 (resultLimits): windowPageLimit == maxPages does not warn; > maxPages warns", () => {
  const equal = normalizeAdvancedSettings({
    resultLimits: { maxPages: 40, windowPageLimit: 40 },
  });
  assert.deepEqual(validateAdvancedSettings(equal), []);

  const exceeding = normalizeAdvancedSettings({
    resultLimits: { maxPages: 20, windowPageLimit: 25 },
  });
  assert.ok(
    validateAdvancedSettings(exceeding).some(
      (i) => i.severity === "warning" && i.field === "resultLimits.windowPageLimit",
    ),
  );
});

test("all 17 ADVANCED_BOUNDS clamp and step strictly within [min, max]", () => {
  for (const [, bound] of Object.entries(ADVANCED_BOUNDS)) {
    assert.equal(clampBound(bound.min - 1000, bound), bound.min);
    assert.equal(clampBound(bound.max + 1000, bound), bound.max);
    assert.equal(clampBound(bound.min + 0.9, bound), bound.min);
    assert.equal(stepBound(bound.min, bound, -1), bound.min);
    assert.equal(stepBound(bound.max, bound, 1), bound.max);
    assert.equal(
      stepBound(bound.min, bound, 1),
      Math.min(bound.max, bound.min + bound.step),
    );
  }
});

// ---------------------------------------------------------------------------
// Full 7-section normalize & cross-field validation
// ---------------------------------------------------------------------------

test("normalize clamps every numeric field across all 7 sections and drops unknown keys", () => {
  const normalized = normalizeAdvancedSettings({
    sourceScope: { sourceIds: ["Gelbooru", "gelbooru"], includeAllPrisma: "yes" },
    timeWindow: {
      unrestrictedTimeRange: true,
      preset: "invalid_preset",
      startDate: "2026-12-01",
      endDate: "2026-12-31",
      newestMinutes: 0,
      recentMinutes: 99_999,
      olderMinutes: Number.NaN,
    },
    rankingWeights: {
      bookmarks: -10,
      views: 150,
      bookmarkRate: 45.9,
      recency: Number.POSITIVE_INFINITY,
      sortRules: [
        { field: "rate", descending: true },
        { field: "rate", descending: false },
        { field: "bogus", descending: true },
      ],
    },
    dedupAndFilter: {
      dedupByWorkId: false,
      hideAi: true,
      hideR18: true,
      mediaType: "video",
      minBookmarks: 9_999_999,
      knownTailStopCount: 0,
    },
    concurrencyThrottle: {
      maxConcurrentPages: 99,
      requestIntervalMs: -5,
      loadMoreThrottleMs: 99_999,
      incrementalMinutes: 1,
      refreshMinutes: 99_999,
    },
    retryPolicy: {
      maxAttempts: 20,
      baseBackoffMs: 100,
      respectRetryAfter: false,
      retryOnNetwork: false,
      retryOnRateLimit: true,
    },
    resultLimits: {
      maxPages: 999,
      maxDetailsPerRun: 999,
      pageLimit: 9_999,
      windowPageLimit: 500,
      captureSnapshots: false,
    },
    unknownTopLevel: "dropped",
  });

  assert.deepEqual(normalized.sourceScope.sourceIds, ["gelbooru"]);
  assert.equal(normalized.sourceScope.includeAllPrisma, false);
  assert.equal(normalized.timeWindow.unrestrictedTimeRange, true);
  assert.equal(normalized.timeWindow.preset, "all");
  assert.equal(normalized.timeWindow.newestMinutes, 1);
  assert.equal(normalized.timeWindow.recentMinutes, 43_200);
  assert.equal(normalized.timeWindow.olderMinutes, 43_200);

  assert.equal(normalized.rankingWeights.bookmarks, 0);
  assert.equal(normalized.rankingWeights.views, 100);
  assert.equal(normalized.rankingWeights.bookmarkRate, 45);
  assert.equal(normalized.rankingWeights.recency, 10);
  assert.deepEqual(normalized.rankingWeights.sortRules, [
    { field: "rate", descending: true },
  ]);

  assert.equal(normalized.dedupAndFilter.dedupByWorkId, false);
  assert.equal(normalized.dedupAndFilter.hideAi, true);
  assert.equal(normalized.dedupAndFilter.hideR18, true);
  assert.equal(normalized.dedupAndFilter.mediaType, "all");
  assert.equal(normalized.dedupAndFilter.minBookmarks, 1_000_000);
  assert.equal(normalized.dedupAndFilter.knownTailStopCount, 1);

  assert.equal(normalized.concurrencyThrottle.maxConcurrentPages, 8);
  assert.equal(normalized.concurrencyThrottle.requestIntervalMs, 0);
  assert.equal(normalized.concurrencyThrottle.loadMoreThrottleMs, 5_000);
  assert.equal(normalized.concurrencyThrottle.incrementalMinutes, 15);
  assert.equal(normalized.concurrencyThrottle.refreshMinutes, 43_200);

  assert.equal(normalized.retryPolicy.maxAttempts, 8);
  assert.equal(normalized.retryPolicy.baseBackoffMs, 1_000);
  assert.equal(normalized.retryPolicy.respectRetryAfter, false);
  assert.equal(normalized.retryPolicy.retryOnNetwork, false);
  assert.equal(normalized.retryPolicy.retryOnRateLimit, true);

  assert.equal(normalized.resultLimits.maxPages, 200);
  assert.equal(normalized.resultLimits.maxDetailsPerRun, 220);
  assert.equal(normalized.resultLimits.pageLimit, 500);
  assert.equal(normalized.resultLimits.windowPageLimit, 50);
  assert.equal(normalized.resultLimits.captureSnapshots, false);
  assert.equal("unknownTopLevel" in normalized, false);
});

test("validateAdvancedSettings catches inverted dates, ordering warnings, zero weights, and retry edge cases", () => {
  const problematic = normalizeAdvancedSettings({
    timeWindow: {
      unrestrictedTimeRange: false,
      preset: "custom",
      startDate: "2026-12-20",
      endDate: "2026-12-01",
      newestMinutes: 5000,
      recentMinutes: 2000,
      olderMinutes: 1000,
    },
    rankingWeights: {
      bookmarks: 0,
      views: 0,
      bookmarkRate: 0,
      recency: 0,
    },
    concurrencyThrottle: {
      incrementalMinutes: 2000,
      refreshMinutes: 1000,
    },
    retryPolicy: {
      maxAttempts: 0,
      retryOnNetwork: true,
      retryOnRateLimit: false,
    },
    resultLimits: {
      maxPages: 10,
      windowPageLimit: 50,
    },
  });

  const issues = validateAdvancedSettings(problematic);
  const fields = issues.map((i) => `${i.severity}:${i.field}`);
  assert.ok(fields.includes("error:timeWindow.startDate"));
  assert.ok(fields.includes("warning:timeWindow.newestMinutes"));
  assert.ok(fields.includes("warning:timeWindow.recentMinutes"));
  assert.ok(fields.includes("warning:rankingWeights"));
  assert.ok(fields.includes("warning:concurrencyThrottle.incrementalMinutes"));
  assert.ok(fields.includes("warning:retryPolicy.maxAttempts"));
  assert.ok(fields.includes("warning:resultLimits.windowPageLimit"));
});

// ---------------------------------------------------------------------------
// Projection: toCollectionConfigPatch & toListQueryParams
// ---------------------------------------------------------------------------

test("toCollectionConfigPatch round-trips defaults, preserves trigger flags, and clamps unnormalized inputs", () => {
  // Exact 1:1 default projection to Rust collectionConfig
  assert.deepEqual(
    toCollectionConfigPatch(DEFAULT_ADVANCED_SETTINGS),
    DEFAULT_LOCAL_RANKING_CONFIG,
  );

  // Preserves base trigger flags while projecting all 9 advanced-owned fields
  const customBase = {
    ...DEFAULT_LOCAL_RANKING_CONFIG,
    automatic: true,
    onOpen: true,
    onStartup: false,
    onNetworkRestored: false,
  };
  const customAdvanced: PtiloLocalRankingAdvancedSettings = {
    ...DEFAULT_ADVANCED_SETTINGS,
    timeWindow: {
      ...DEFAULT_ADVANCED_SETTINGS.timeWindow,
      unrestrictedTimeRange: true,
      newestMinutes: 0, // out-of-range on purpose
      recentMinutes: 999_999,
      olderMinutes: 1200,
    },
    concurrencyThrottle: {
      ...DEFAULT_ADVANCED_SETTINGS.concurrencyThrottle,
      incrementalMinutes: 5,
      refreshMinutes: 50_000,
    },
    resultLimits: {
      ...DEFAULT_ADVANCED_SETTINGS.resultLimits,
      maxPages: 999,
      maxDetailsPerRun: 0,
      captureSnapshots: false,
    },
  };
  const patch = toCollectionConfigPatch(customAdvanced, customBase);
  assert.deepEqual(Object.keys(patch).sort(), [
    "automatic",
    "captureSnapshots",
    "incrementalMinutes",
    "maxDetailsPerRun",
    "maxPages",
    "newestMinutes",
    "olderMinutes",
    "onNetworkRestored",
    "onOpen",
    "onStartup",
    "recentMinutes",
    "refreshMinutes",
    "unrestrictedTimeRange",
  ]);
  assert.equal(patch.automatic, true);
  assert.equal(patch.onOpen, true);
  assert.equal(patch.onStartup, false);
  assert.equal(patch.onNetworkRestored, false);
  assert.equal(patch.captureSnapshots, false);
  assert.equal(patch.unrestrictedTimeRange, true);
  assert.equal(patch.incrementalMinutes, 15);
  assert.equal(patch.refreshMinutes, 43_200);
  assert.equal(patch.maxPages, 200);
  assert.equal(patch.maxDetailsPerRun, 1);
  assert.equal(patch.newestMinutes, 1);
  assert.equal(patch.recentMinutes, 43_200);
  assert.equal(patch.olderMinutes, 1200);

  // Round-trips cleanly through normalizeLocalRankingConfig
  assert.deepEqual(
    normalizeLocalRankingConfig(patch as unknown as Record<string, unknown>),
    patch,
  );
});

test("toListQueryParams maps single-site, all_prisma, unrestricted override, and clamps pageLimit", () => {
  const custom = normalizeAdvancedSettings({
    sourceScope: { sourceIds: ["pixiv", "danbooru"], includeAllPrisma: true },
    timeWindow: {
      unrestrictedTimeRange: false,
      preset: "custom",
      startDate: "2026-01-01",
      endDate: "bad-date",
    },
    dedupAndFilter: {
      hideAi: true,
      hideR18: false,
      minBookmarks: 500,
      mediaType: "illust",
    },
    resultLimits: { pageLimit: 120 },
  });
  const params = toListQueryParams(custom);
  assert.equal(params.sourceId, "all_prisma");
  assert.equal(params.timeRange, "custom");
  assert.equal(params.startDate, "2026-01-01");
  assert.equal("endDate" in params, false);
  assert.equal(params.hideAi, true);
  assert.equal(params.hideR18, false);
  assert.equal(params.minBookmarks, 500);
  assert.equal(params.mediaType, "illust");
  assert.equal(params.limit, 120);

  // Single-site, unrestricted overrides custom preset and omits dates, clamps unnormalized pageLimit
  const singleSite: PtiloLocalRankingAdvancedSettings = {
    ...DEFAULT_ADVANCED_SETTINGS,
    sourceScope: { sourceIds: ["danbooru", "pixiv"], includeAllPrisma: false },
    timeWindow: {
      ...DEFAULT_ADVANCED_SETTINGS.timeWindow,
      unrestrictedTimeRange: true,
      preset: "custom",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
    },
    resultLimits: { ...DEFAULT_ADVANCED_SETTINGS.resultLimits, pageLimit: 9999 },
  };
  const p2 = toListQueryParams(singleSite);
  assert.equal(p2.sourceId, "danbooru");
  assert.equal(p2.timeRange, "all");
  assert.equal("startDate" in p2, false);
  assert.equal("endDate" in p2, false);
  assert.equal(p2.limit, 500);
});
