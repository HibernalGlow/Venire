/**
 * V29-R83 / NSH-55 Slice 1 — Standalone Pure Unit Tests (read-only against source).
 *
 * Follows up on `nsh/migration/handoffs/20261229-r81_hel-nsh55-ranking-audit.md`:
 * - Cross-checks `LOCAL_RANKING_RPC` against `src/ptilo/catalog.gen.ts` (`local_ranking.*` methods)
 * - Locks down 13-key canonical `collectionConfig` contract & clamping parity with Rust `collection_runs.rs`
 * - Locks down run-control state machine, `autoResume`, and exponential backoff contracts
 * - Locks down 7-group advanced settings validation, `toCollectionConfigPatch()`, and `toListQueryParams()`
 * - Locks down preset CRUD, `rawJsonExtra` preservation, and export/import schema v1 conflict handling
 * - Locks down pagination throttle guard and footer state contracts
 *
 * Note: zero source modifications, zero `vendor/` edits, zero hotspot edits.
 * Uses `nsh/test` (`expect` / `test`) with zero `node:*` imports so it runs directly
 * under `nsh test`. Mirrors `Nsh50GestureContract.test.ts` by keeping the canonical
 * `catalog.gen.ts` snapshot inline (type-checked via `import type { RpcMethod }`).
 */

import { expect, test } from "nsh/test";
import type { RpcMethod } from "./src/ptilo/catalog.gen";

import {
  ACTIVE_COLLECTION_STATUSES,
  DEFAULT_LOCAL_RANKING_CONFIG,
  LOCAL_RANKING_NUMBER_FIELDS,
  LOCAL_RANKING_RPC,
  LOCAL_RANKING_TOGGLE_FIELDS,
  applyCollectionControlAction,
  clampLocalRankingNumber,
  computeCollectionBackoffMs,
  isCollectionRunActive,
  isCollectionRunAutoResumable,
  isCollectionRunControllable,
  normalizeLocalRankingConfig,
  patchLocalRankingConfig,
  resolveCollectionPrimaryLabel,
  stepLocalRankingNumber,
  type CollectionRunRecord,
  type CollectionRunStatus,
} from "../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel";

import {
  ADVANCED_BOUNDS,
  DEFAULT_ADVANCED_SETTINGS,
  computeAdvancedBackoffMs,
  computeWeightRatios,
  isValidIsoDate,
  normalizeAdvancedSettings,
  normalizeSourceIds,
  toCollectionConfigPatch,
  toListQueryParams,
  validateAdvancedSettings,
} from "../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel";

import {
  LOCAL_RANKING_PRESET_EXPORT_KIND,
  LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION,
  MAX_LOCAL_RANKING_PRESET_NAME_LENGTH,
  createLocalRankingPreset,
  deleteLocalRankingPreset,
  duplicateLocalRankingPreset,
  exportLocalRankingPresets,
  importLocalRankingPresets,
  renameLocalRankingPreset,
  resetLocalRankingPresetToDefault,
} from "../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud";

import {
  DEFAULT_LOAD_MORE_THROTTLE_MS,
  createLoadMoreThrottleGuard,
  formatPaginationEndLabel,
  resolvePaginationFooterMode,
} from "../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPagination";

/**
 * Canonical 8 `local_ranking.*` methods from `nsh/workbench/src/ptilo/catalog.gen.ts`.
 * Verified at compile time against `RpcMethod` without runtime `node:fs` or native imports.
 */
const EXPECTED_CATALOG_METHODS = [
  "local_ranking.clear",
  "local_ranking.collect",
  "local_ranking.config.get",
  "local_ranking.config.set",
  "local_ranking.list",
  "local_ranking.revisions.list",
  "local_ranking.run.control",
  "local_ranking.run.status",
] as const satisfies readonly RpcMethod[];

const CANONICAL_13_KEYS = [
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
] as const;

test("NSH-55 Slice1 #1: LOCAL_RANKING_RPC vs catalog.gen.ts contract drift snapshot", () => {
  const catalogMethods = new Set<string>(EXPECTED_CATALOG_METHODS);
  expect([...catalogMethods].sort()).toEqual([...EXPECTED_CATALOG_METHODS]);

  const modelMethods = new Set<string>(Object.values(LOCAL_RANKING_RPC));
  expect(modelMethods.size).toBe(10);

  const shared = [...modelMethods].filter((m) => catalogMethods.has(m)).sort();
  const onlyInModel = [...modelMethods].filter((m) => !catalogMethods.has(m)).sort();
  const onlyInCatalog = [...catalogMethods].filter((m) => !modelMethods.has(m)).sort();

  expect(shared).toEqual([
    "local_ranking.config.get",
    "local_ranking.config.set",
    "local_ranking.revisions.list",
    "local_ranking.run.control",
    "local_ranking.run.status",
  ]);
  // Engine-internal methods present in Rust `collection_runs.rs` but not generated in `catalog.gen.ts`.
  expect(onlyInModel).toEqual([
    "local_ranking.run.begin",
    "local_ranking.run.checkpoint",
    "local_ranking.run.finish",
    "local_ranking.run.page",
    "local_ranking.run.pause_retry",
  ]);
  // Top-level RPCs in `catalog.gen.ts` not listed in `LOCAL_RANKING_RPC`.
  expect(onlyInCatalog).toEqual([
    "local_ranking.clear",
    "local_ranking.collect",
    "local_ranking.list",
  ]);
});

test("NSH-55 Slice1 #2: 13-key canonical config partition, defaults, normalize, patch, and step", () => {
  expect(Object.keys(DEFAULT_LOCAL_RANKING_CONFIG).sort()).toEqual([...CANONICAL_13_KEYS]);

  const toggleKeys = LOCAL_RANKING_TOGGLE_FIELDS.map((f) => f.key);
  const numberKeys = LOCAL_RANKING_NUMBER_FIELDS.map((f) => f.key);
  expect(toggleKeys.length).toBe(6);
  expect(numberKeys.length).toBe(7);
  expect([...toggleKeys, ...numberKeys].sort()).toEqual([...CANONICAL_13_KEYS]);

  // Handles null/undefined/invalid inputs without mutating defaults.
  expect(normalizeLocalRankingConfig(null)).toEqual(DEFAULT_LOCAL_RANKING_CONFIG);
  expect(normalizeLocalRankingConfig(undefined)).toEqual(DEFAULT_LOCAL_RANKING_CONFIG);

  const normalized = normalizeLocalRankingConfig({
    automatic: true,
    onOpen: "true",
    incrementalMinutes: -10,
    refreshMinutes: Number.POSITIVE_INFINITY,
    maxPages: 40.9,
    maxDetailsPerRun: 999,
    newestMinutes: 0,
    recentMinutes: 50_000,
    olderMinutes: Number.NaN,
    unknownLegacyKey: "stripped",
  });
  expect(normalized.automatic).toBe(true);
  expect(normalized.onOpen).toBe(false);
  expect(normalized.incrementalMinutes).toBe(15);
  expect(normalized.refreshMinutes).toBe(1440);
  expect(normalized.maxPages).toBe(40);
  expect(normalized.maxDetailsPerRun).toBe(220);
  expect(normalized.newestMinutes).toBe(1);
  expect(normalized.recentMinutes).toBe(43_200);
  expect(normalized.olderMinutes).toBe(43_200);
  expect("unknownLegacyKey" in normalized).toBe(false);

  const patched = patchLocalRankingConfig(DEFAULT_LOCAL_RANKING_CONFIG, {
    maxPages: 199,
    bogus: 123,
  });
  expect(patched.maxPages).toBe(199);
  expect(DEFAULT_LOCAL_RANKING_CONFIG.maxPages).toBe(40);
  expect("bogus" in patched).toBe(false);
  expect(stepLocalRankingNumber("maxPages", 199, 1)).toBe(200);
  expect(stepLocalRankingNumber("maxPages", 1, -1)).toBe(1);
  expect(clampLocalRankingNumber("incrementalMinutes", 10_500)).toBe(10_080);
});

test("NSH-55 Slice1 #3: run-control state machine, autoResume matrix, and backoff parity", () => {
  const active: CollectionRunStatus[] = [
    "QUEUED",
    "DISCOVERING",
    "UPDATING",
    "PAUSED",
    "PARTIAL",
  ];
  const terminal: CollectionRunStatus[] = ["COMPLETED", "FAILED", "CANCELLED"];

  expect(ACTIVE_COLLECTION_STATUSES.size).toBe(5);
  for (const s of active) expect(isCollectionRunActive(s)).toBe(true);
  for (const s of terminal) expect(isCollectionRunActive(s)).toBe(false);
  expect(isCollectionRunActive(null)).toBe(false);

  // autoResume rules mirroring Rust `last_run_for`
  expect(isCollectionRunAutoResumable(null)).toBe(false);
  expect(isCollectionRunAutoResumable({ status: "QUEUED" })).toBe(true);
  expect(isCollectionRunAutoResumable({ status: "DISCOVERING" })).toBe(true);
  expect(isCollectionRunAutoResumable({ status: "UPDATING" })).toBe(true);
  expect(
    isCollectionRunAutoResumable({ status: "PAUSED", reason: "network", retryAt: 50_000 }),
  ).toBe(true);
  expect(
    isCollectionRunAutoResumable({ status: "PAUSED", reason: "rate_limit", retryAt: 50_000 }),
  ).toBe(true);
  expect(
    isCollectionRunAutoResumable({ status: "PAUSED", reason: "network", retryAt: Number.NaN }),
  ).toBe(false);
  expect(
    isCollectionRunAutoResumable({ status: "PAUSED", reason: "manual", retryAt: 50_000 }),
  ).toBe(false);
  expect(isCollectionRunAutoResumable({ status: "PARTIAL", reason: "page_budget" })).toBe(true);
  expect(
    isCollectionRunAutoResumable({ status: "PARTIAL", reason: "coverage_incomplete" }),
  ).toBe(false);
  expect(
    isCollectionRunControllable({ status: "PARTIAL", reason: "coverage_incomplete" }),
  ).toBe(false);

  // Backoff formula: max(retryAfterMs, 30s * 2^clamp(attempts, 0, 8))
  expect(computeCollectionBackoffMs(-3)).toBe(30_000);
  expect(computeCollectionBackoffMs(0)).toBe(30_000);
  expect(computeCollectionBackoffMs(3)).toBe(240_000);
  expect(computeCollectionBackoffMs(8)).toBe(7_680_000);
  expect(computeCollectionBackoffMs(42)).toBe(7_680_000);
  expect(computeCollectionBackoffMs(1, 120_000)).toBe(120_000);
  expect(computeCollectionBackoffMs(2, Number.NaN)).toBe(120_000);

  const run: CollectionRunRecord = {
    id: "run_1",
    presetId: "preset_1",
    sourceId: "pixiv",
    mode: "INCREMENTAL",
    status: "UPDATING",
    pages: 3,
    newWorks: 90,
    updatedWorks: 10,
    nextOffset: 90,
    reason: "network",
    attempts: 2,
    retryAt: 99_999,
    startedAt: 100,
    updatedAt: 500,
  };

  const paused = applyCollectionControlAction(run, "pause", 400);
  expect(paused.changed).toBe(true);
  expect(paused.run?.status).toBe("PAUSED");
  expect(paused.run?.reason).toBe(null);
  expect(paused.run?.retryAt).toBe(null);
  expect(paused.run?.updatedAt).toBe(500);
  expect(paused.run?.autoResume).toBe(false);
  expect(resolveCollectionPrimaryLabel({ busy: false, run: paused.run, totalCount: 90 })).toBe(
    "继续采集",
  );

  const cancelled = applyCollectionControlAction(paused.run, "cancel", 900);
  expect(cancelled.changed).toBe(true);
  expect(cancelled.run?.status).toBe("CANCELLED");
  expect(cancelled.run?.updatedAt).toBe(900);
  expect(applyCollectionControlAction(cancelled.run, "resume", 1000).changed).toBe(false);
  expect(
    resolveCollectionPrimaryLabel({ busy: false, run: cancelled.run, totalCount: 0 }),
  ).toBe("首次补采");
});

test("NSH-55 Slice1 #4: 7-group advanced settings bounds, validation, and Rust projections", () => {
  expect(Object.keys(ADVANCED_BOUNDS).length).toBe(17);
  expect(validateAdvancedSettings(DEFAULT_ADVANCED_SETTINGS)).toEqual([]);

  expect(isValidIsoDate("2024-02-29")).toBe(true);
  expect(isValidIsoDate("2025-02-29")).toBe(false);
  expect(isValidIsoDate("2026-13-01")).toBe(false);
  expect(isValidIsoDate("2026-12-29")).toBe(true);
  expect(isValidIsoDate(null)).toBe(false);

  expect(normalizeSourceIds(["Pixiv", "all_prisma", "pixiv", " Danbooru ", ""])).toEqual([
    "pixiv",
    "danbooru",
  ]);
  expect(normalizeSourceIds([])).toEqual(["pixiv"]);

  const badSettings = normalizeAdvancedSettings({
    sourceScope: { sourceIds: ["pixiv"], includeAllPrisma: false },
    timeWindow: {
      unrestrictedTimeRange: false,
      preset: "custom",
      startDate: "2026-12-30",
      endDate: "2026-01-01",
      newestMinutes: 5000,
      recentMinutes: 2000,
      olderMinutes: 1000,
    },
    rankingWeights: {
      bookmarks: 0,
      views: 0,
      bookmarkRate: 0,
      recency: 0,
      sortRules: [{ field: "bookmarks", descending: true }],
    },
    concurrencyThrottle: {
      incrementalMinutes: 2000,
      refreshMinutes: 1000,
    },
    retryPolicy: {
      maxAttempts: 0,
      retryOnNetwork: true,
      retryOnRateLimit: false,
      respectRetryAfter: false,
      baseBackoffMs: 10_000,
    },
    resultLimits: {
      maxPages: 20,
      windowPageLimit: 40,
      pageLimit: 999,
      maxDetailsPerRun: 999,
      captureSnapshots: false,
    },
  });

  const issues = validateAdvancedSettings(badSettings);
  const fields = issues.map((i) => i.field);
  expect(fields.includes("timeWindow.startDate")).toBe(true);
  expect(fields.includes("timeWindow.newestMinutes")).toBe(true);
  expect(fields.includes("timeWindow.recentMinutes")).toBe(true);
  expect(fields.includes("rankingWeights")).toBe(true);
  expect(fields.includes("concurrencyThrottle.incrementalMinutes")).toBe(true);
  expect(fields.includes("retryPolicy.maxAttempts")).toBe(true);
  expect(fields.includes("resultLimits.windowPageLimit")).toBe(true);
  expect(computeWeightRatios(badSettings.rankingWeights).total).toBe(0);
  expect(computeAdvancedBackoffMs(badSettings.retryPolicy, 5, 600_000)).toBe(10_000);

  // `toCollectionConfigPatch` emits strictly the 13 canonical keys & preserves base trigger flags.
  const patch = toCollectionConfigPatch(badSettings, {
    ...DEFAULT_LOCAL_RANKING_CONFIG,
    automatic: true,
    onOpen: true,
  });
  expect(Object.keys(patch).sort()).toEqual([...CANONICAL_13_KEYS]);
  expect(patch.automatic).toBe(true);
  expect(patch.onOpen).toBe(true);
  expect(patch.captureSnapshots).toBe(false);
  expect(patch.maxDetailsPerRun).toBe(220);

  // `toListQueryParams` handles custom date windows, all_prisma, and unrestricted override.
  const customQuery = toListQueryParams(
    normalizeAdvancedSettings({
      sourceScope: { sourceIds: ["danbooru"], includeAllPrisma: true },
      timeWindow: {
        unrestrictedTimeRange: false,
        preset: "custom",
        startDate: "2026-01-01",
        endDate: "2026-06-30",
      },
      resultLimits: { pageLimit: 999 },
    }),
  );
  expect(customQuery.sourceId).toBe("all_prisma");
  expect(customQuery.timeRange).toBe("custom");
  expect(customQuery.startDate).toBe("2026-01-01");
  expect(customQuery.endDate).toBe("2026-06-30");
  expect(customQuery.limit).toBe(500);

  const unrestrictedQuery = toListQueryParams(
    normalizeAdvancedSettings({
      timeWindow: {
        unrestrictedTimeRange: true,
        preset: "custom",
        startDate: "2026-01-01",
        endDate: "2026-06-30",
      },
    }),
  );
  expect(unrestrictedQuery.timeRange).toBe("all");
  expect("startDate" in unrestrictedQuery).toBe(false);
});

test("NSH-55 Slice1 #5: preset CRUD, rawJsonExtra survival, and export/import schema v1", () => {
  const c1 = createLocalRankingPreset(
    [],
    {
      id: "default_hot",
      name: "默认热度",
      isDefault: true,
      collectionConfig: { automatic: true, maxPages: 999, bogus: "drop" },
      rawJsonExtra: { flutterLegacyFlag: 42 },
    },
    { nowMs: 1000 },
  );
  expect(c1.ok).toBe(true);
  if (!c1.ok) return;
  expect(c1.preset.collectionConfig.maxPages).toBe(200);
  expect("bogus" in c1.preset.collectionConfig).toBe(false);
  expect(c1.preset.rawJsonExtra).toEqual({ flutterLegacyFlag: 42 });

  // Reject over-length name & default delete.
  const badName = createLocalRankingPreset(c1.presets, {
    name: "x".repeat(MAX_LOCAL_RANKING_PRESET_NAME_LENGTH + 1),
  });
  expect(badName.ok).toBe(false);
  if (!badName.ok) expect(badName.code).toBe("INVALID_NAME");

  const delDefault = deleteLocalRankingPreset(c1.presets, "default_hot");
  expect(delDefault.ok).toBe(false);
  if (!delDefault.ok) expect(delDefault.code).toBe("CANNOT_DELETE_DEFAULT");

  // Duplicate preserves rawJsonExtra and clears isDefault.
  const dup = duplicateLocalRankingPreset(c1.presets, "default_hot", { nowMs: 2000 });
  expect(dup.ok).toBe(true);
  if (!dup.ok) return;
  expect(dup.preset.isDefault).toBe(undefined);
  expect(dup.preset.rawJsonExtra).toEqual({ flutterLegacyFlag: 42 });

  const ren = renameLocalRankingPreset(dup.presets, dup.preset.id, "二次元周榜", 3000);
  expect(ren.ok).toBe(true);
  if (!ren.ok) return;

  const rst = resetLocalRankingPresetToDefault(ren.presets, dup.preset.id, 4000);
  expect(rst.ok).toBe(true);
  if (!rst.ok) return;
  expect(rst.preset.collectionConfig).toEqual(DEFAULT_LOCAL_RANKING_CONFIG);
  expect(rst.preset.rawJsonExtra).toEqual({ flutterLegacyFlag: 42 });

  // Export/import validation + conflict strategies.
  const exported = exportLocalRankingPresets(rst.presets, 5000);
  const parsed = JSON.parse(exported) as Record<string, unknown>;
  expect(parsed.kind).toBe(LOCAL_RANKING_PRESET_EXPORT_KIND);
  expect(parsed.schemaVersion).toBe(LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION);

  const badJson = importLocalRankingPresets(rst.presets, "{broken");
  expect(badJson.ok).toBe(false);
  if (!badJson.ok) expect(badJson.code).toBe("INVALID_JSON");

  const badSchema = importLocalRankingPresets(
    rst.presets,
    JSON.stringify({ kind: "other", schemaVersion: 1, presets: [] }),
  );
  expect(badSchema.ok).toBe(false);
  if (!badSchema.ok) expect(badSchema.code).toBe("INVALID_SCHEMA");

  const skipRes = importLocalRankingPresets(rst.presets, exported, {
    conflictStrategy: "skip",
    nowMs: 6000,
  });
  expect(skipRes.ok).toBe(true);
  if (!skipRes.ok) return;
  expect(skipRes.skippedCount).toBe(2);
  expect(skipRes.importedCount).toBe(0);

  const renameRes = importLocalRankingPresets(rst.presets, exported, {
    conflictStrategy: "rename",
    nowMs: 7000,
  });
  expect(renameRes.ok).toBe(true);
  if (!renameRes.ok) return;
  expect(renameRes.importedCount).toBe(2);
  expect(renameRes.presets.length).toBe(4);

  const overwriteRes = importLocalRankingPresets(rst.presets, exported, {
    conflictStrategy: "overwrite",
    nowMs: 8000,
  });
  expect(overwriteRes.ok).toBe(true);
  if (!overwriteRes.ok) return;
  expect(overwriteRes.overwrittenCount).toBe(2);
});

test("NSH-55 Slice1 #6: pagination throttle guard and footer mode contracts", () => {
  expect(DEFAULT_LOAD_MORE_THROTTLE_MS).toBe(400);
  const guard = createLoadMoreThrottleGuard(400);
  expect(guard.remainingMs(1000)).toBe(0);
  expect(guard.tryAcquire(1000)).toBe(true);
  expect(guard.tryAcquire(1200)).toBe(false);
  expect(guard.remainingMs(1200)).toBe(200);
  expect(guard.tryAcquire(1400)).toBe(true);
  guard.reset();
  expect(guard.remainingMs(1400)).toBe(0);

  expect(
    resolvePaginationFooterMode({
      searching: true,
      hasError: false,
      loadingMore: false,
      hasMore: true,
      itemCount: 10,
    }),
  ).toBe("hidden");
  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: true,
      hasMore: true,
      itemCount: 10,
    }),
  ).toBe("loading_more");
  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: false,
      hasMore: true,
      itemCount: 10,
    }),
  ).toBe("load_more");
  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: false,
      hasMore: false,
      itemCount: 10,
    }),
  ).toBe("end");
  expect(formatPaginationEndLabel(12, "件")).toBe("已显示全部 12 件");
  expect(formatPaginationEndLabel(0)).toBe("已显示全部结果");
});
