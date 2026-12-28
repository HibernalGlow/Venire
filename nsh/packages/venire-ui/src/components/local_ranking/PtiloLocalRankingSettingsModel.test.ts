import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_LOCAL_RANKING_CONFIG,
  LOCAL_RANKING_NUMBER_FIELDS,
  LOCAL_RANKING_TOGGLE_FIELDS,
  applyCollectionControlAction,
  clampLocalRankingNumber,
  computeCollectionBackoffMs,
  isCollectionRunAutoResumable,
  isCollectionRunControllable,
  normalizeLocalRankingConfig,
  patchLocalRankingConfig,
  resolveCollectionPrimaryLabel,
  stepLocalRankingNumber,
  type CollectionRunRecord,
} from "./PtiloLocalRankingSettingsModel.ts";

test("default config matches Rust default_collection_config() 13 fields", () => {
  assert.deepEqual(Object.keys(DEFAULT_LOCAL_RANKING_CONFIG).sort(), [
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
  assert.equal(LOCAL_RANKING_TOGGLE_FIELDS.length, 6);
  assert.equal(LOCAL_RANKING_NUMBER_FIELDS.length, 7);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.automatic, false);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.onOpen, false);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.onStartup, true);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.onNetworkRestored, true);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.captureSnapshots, true);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.unrestrictedTimeRange, false);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.incrementalMinutes, 360);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.refreshMinutes, 1440);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.maxPages, 40);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.maxDetailsPerRun, 220);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.newestMinutes, 360);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.recentMinutes, 2880);
  assert.equal(DEFAULT_LOCAL_RANKING_CONFIG.olderMinutes, 43200);
});

test("normalize strips unknown keys, rejects bad types, and clamps numeric bounds", () => {
  const normalized = normalizeLocalRankingConfig({
    automatic: true,
    onStartup: "yes",
    incrementalMinutes: 1,
    refreshMinutes: 99999,
    maxPages: 999,
    maxDetailsPerRun: 0,
    newestMinutes: Number.NaN,
    recentMinutes: 2500.9,
    olderMinutes: 50000,
    bogus: 1,
  });
  assert.equal(normalized.automatic, true);
  assert.equal(normalized.onStartup, true);
  assert.equal(normalized.incrementalMinutes, 15);
  assert.equal(normalized.refreshMinutes, 43200);
  assert.equal(normalized.maxPages, 200);
  assert.equal(normalized.maxDetailsPerRun, 1);
  assert.equal(normalized.newestMinutes, 360);
  assert.equal(normalized.recentMinutes, 2500);
  assert.equal(normalized.olderMinutes, 43200);
  assert.equal("bogus" in normalized, false);
});

test("patch and step preserve bounds and unmodified fields", () => {
  const patched = patchLocalRankingConfig(DEFAULT_LOCAL_RANKING_CONFIG, {
    automatic: true,
    maxPages: 198,
  });
  assert.equal(patched.automatic, true);
  assert.equal(patched.maxPages, 198);
  assert.equal(patched.recentMinutes, 2880);
  assert.equal(stepLocalRankingNumber("maxPages", patched.maxPages, 1), 200);
  assert.equal(stepLocalRankingNumber("incrementalMinutes", 15, -1), 15);
  assert.equal(clampLocalRankingNumber("maxDetailsPerRun", 250), 220);
});

test("backoff matches Rust 30s * 2^clamp(attempts,0,8) with retryAfter override", () => {
  assert.equal(computeCollectionBackoffMs(0), 30_000);
  assert.equal(computeCollectionBackoffMs(1), 60_000);
  assert.equal(computeCollectionBackoffMs(2), 120_000);
  assert.equal(computeCollectionBackoffMs(8), 7_680_000);
  assert.equal(computeCollectionBackoffMs(99), 7_680_000);
  assert.equal(computeCollectionBackoffMs(0, 90_000), 90_000);
  assert.equal(computeCollectionBackoffMs(2, 10_000), 120_000);
});

test("run control state machine matches collection_runs.rs", () => {
  const base: CollectionRunRecord = {
    id: "run_p_pixiv_1",
    presetId: "p",
    sourceId: "pixiv",
    mode: "INCREMENTAL",
    status: "UPDATING",
    pages: 2,
    newWorks: 60,
    updatedWorks: 0,
    nextOffset: 60,
    attempts: 0,
    startedAt: 1,
    updatedAt: 2,
  };

  assert.equal(isCollectionRunAutoResumable(base), true);
  assert.equal(isCollectionRunControllable(base), true);
  assert.equal(resolveCollectionPrimaryLabel({ busy: true, run: base, totalCount: 60 }), "暂停");

  const paused = applyCollectionControlAction(base, "pause", 10);
  assert.equal(paused.changed, true);
  assert.equal(paused.run?.status, "PAUSED");
  assert.equal(paused.run?.autoResume, false);
  assert.equal(isCollectionRunControllable(paused.run), true);
  assert.equal(
    resolveCollectionPrimaryLabel({ busy: false, run: paused.run, totalCount: 60 }),
    "继续采集",
  );

  const resumed = applyCollectionControlAction(paused.run, "resume", 11);
  assert.equal(resumed.changed, true);
  assert.equal(resumed.run?.status, "QUEUED");
  assert.equal(resumed.run?.autoResume, true);

  const cancelled = applyCollectionControlAction(resumed.run, "cancel", 12);
  assert.equal(cancelled.changed, true);
  assert.equal(cancelled.run?.status, "CANCELLED");
  assert.equal(isCollectionRunControllable(cancelled.run), false);
  assert.equal(
    applyCollectionControlAction(cancelled.run, "pause", 13).changed,
    false,
  );
  assert.equal(
    resolveCollectionPrimaryLabel({ busy: false, run: cancelled.run, totalCount: 60 }),
    "立即更新",
  );
  assert.equal(
    resolveCollectionPrimaryLabel({ busy: false, run: null, totalCount: 0 }),
    "首次补采",
  );

  assert.equal(
    isCollectionRunAutoResumable({
      status: "PAUSED",
      reason: "network",
      retryAt: 30_002,
    }),
    true,
  );
  assert.equal(
    isCollectionRunAutoResumable({
      status: "PAUSED",
      reason: "check_account",
      retryAt: null,
    }),
    false,
  );
  assert.equal(
    isCollectionRunAutoResumable({
      status: "PARTIAL",
      reason: "page_budget",
      retryAt: null,
    }),
    true,
  );
  assert.equal(
    isCollectionRunControllable({
      status: "PARTIAL",
      reason: "coverage_incomplete",
      retryAt: null,
    }),
    false,
  );
});
