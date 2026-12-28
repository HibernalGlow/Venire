import assert from "node:assert/strict";
import test from "node:test";
import {
  ADVANCED_BOUNDS,
  DEFAULT_ADVANCED_SETTINGS,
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
} from "./PtiloLocalRankingAdvancedSettingsModel.ts";
import { DEFAULT_LOCAL_RANKING_CONFIG } from "./PtiloLocalRankingSettingsModel.ts";

test("default advanced settings have zero validation issues", () => {
  const issues = validateAdvancedSettings(DEFAULT_ADVANCED_SETTINGS);
  assert.deepEqual(issues, []);
});

test("source scope normalization trims, deduplicates, strips all_prisma, and falls back to pixiv", () => {
  assert.deepEqual(
    normalizeSourceIds([" Pixiv ", "danbooru", "PIXIV", "all_prisma", "", 42]),
    ["pixiv", "danbooru"],
  );
  assert.deepEqual(normalizeSourceIds([]), ["pixiv"]);
  assert.deepEqual(normalizeSourceIds(["all_prisma", "   "]), ["pixiv"]);
  assert.deepEqual(normalizeSourceIds(null), ["pixiv"]);
});

test("normalize clamps every numeric field across all 7 sections and ignores invalid values", () => {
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

test("ISO date validation detects malformed and non-existent calendar dates", () => {
  assert.equal(isValidIsoDate("2026-12-28"), true);
  assert.equal(isValidIsoDate("2024-02-29"), true);
  assert.equal(isValidIsoDate("2026-02-29"), false);
  assert.equal(isValidIsoDate("2026-13-01"), false);
  assert.equal(isValidIsoDate("2026/12/28"), false);
  assert.equal(isValidIsoDate(""), false);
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

test("weight ratios and retry backoff match expected math and Rust formula", () => {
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

  const policy = DEFAULT_ADVANCED_SETTINGS.retryPolicy;
  assert.equal(computeAdvancedBackoffMs(policy, 0), 30_000);
  assert.equal(computeAdvancedBackoffMs(policy, 1), 60_000);
  assert.equal(computeAdvancedBackoffMs(policy, 99), 480_000);
  assert.equal(computeAdvancedBackoffMs(policy, 0, 90_000), 90_000);
  assert.equal(
    computeAdvancedBackoffMs({ ...policy, respectRetryAfter: false }, 0, 90_000),
    30_000,
  );
  assert.equal(clampBound(50, ADVANCED_BOUNDS.maxPages), 50);
  assert.equal(stepBound(200, ADVANCED_BOUNDS.maxPages, 1), 200);
});

test("toCollectionConfigPatch emits strictly 13 Rust keys and toListQueryParams matches list_query.rs", () => {
  const cfg = toCollectionConfigPatch(DEFAULT_ADVANCED_SETTINGS, {
    ...DEFAULT_LOCAL_RANKING_CONFIG,
    automatic: true,
  });
  assert.deepEqual(Object.keys(cfg).sort(), [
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
  assert.equal(cfg.automatic, true);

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
  assert.equal(params.minBookmarks, 500);
  assert.equal(params.mediaType, "illust");
  assert.equal(params.limit, 120);
});
