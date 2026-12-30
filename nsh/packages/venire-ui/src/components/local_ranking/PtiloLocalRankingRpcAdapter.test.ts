import assert from "node:assert/strict";
import test from "node:test";
import {
  LOCAL_RANKING_ADAPTER_RPC,
  createLocalRankingRpcClient,
  unwrapLocalRankingEnvelope,
} from "./PtiloLocalRankingRpcAdapter.ts";
import {
  DEFAULT_LOCAL_RANKING_CONFIG,
} from "./PtiloLocalRankingSettingsModel.ts";
import {
  DEFAULT_ADVANCED_SETTINGS,
} from "./PtiloLocalRankingAdvancedSettingsModel.ts";

test("unwrapLocalRankingEnvelope handles ok/error envelopes, bare JSON, and corrupt payloads", () => {
  assert.deepEqual(
    unwrapLocalRankingEnvelope(JSON.stringify({ ok: true, data: { total: 42 } })),
    { ok: true, data: { total: 42 } },
  );
  assert.deepEqual(
    unwrapLocalRankingEnvelope(JSON.stringify({ ok: false, error: { code: "RATE_LIMIT", message: "慢一点" } })),
    { ok: false, error: "慢一点", code: "RATE_LIMIT" },
  );
  assert.deepEqual(
    unwrapLocalRankingEnvelope(JSON.stringify({ maxPages: 40 })),
    { ok: true, data: { maxPages: 40 } },
  );
  const bad = unwrapLocalRankingEnvelope("{not-json");
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.code, "INVALID_JSON");
});

test("getConfig / setConfig round-trip 13 canonical keys and preserve legacy rawJsonExtra", async () => {
  const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
  const client = createLocalRankingRpcClient(async (method, paramsJson) => {
    const params = JSON.parse(paramsJson) as Record<string, unknown>;
    calls.push({ method, params });
    if (method === LOCAL_RANKING_ADAPTER_RPC.configGet) {
      return JSON.stringify({
        ok: true,
        data: {
          config: {
            ...DEFAULT_LOCAL_RANKING_CONFIG,
            maxPages: 999, // should be clamped to 200
            legacyFlutterFlag: "keep-me",
            nestedLegacy: { v: 2 },
          },
        },
      });
    }
    return JSON.stringify({ ok: true, data: { config: params.config } });
  });

  const got = await client.getConfig("preset-alpha");
  assert.equal(got.ok, true);
  if (!got.ok) return;
  assert.equal(got.data.config.maxPages, 200);
  assert.deepEqual(got.data.rawJsonExtra, {
    legacyFlutterFlag: "keep-me",
    nestedLegacy: { v: 2 },
  });

  const saved = await client.setConfig(
    "preset-alpha",
    { ...got.data.config, automatic: true, maxPages: 80 },
    got.data.rawJsonExtra,
  );
  assert.equal(saved.ok, true);
  assert.equal(calls.length, 2);
  const sentConfig = calls[1].params.config as Record<string, unknown>;
  assert.equal(sentConfig.automatic, true);
  assert.equal(sentConfig.maxPages, 80);
  assert.equal(sentConfig.legacyFlutterFlag, "keep-me");
  assert.deepEqual(sentConfig.nestedLegacy, { v: 2 });
});

test("saveAdvancedSettings projects only 13 canonical keys plus preserved rawJsonExtra", async () => {
  let sentConfig: Record<string, unknown> | null = null;
  const client = createLocalRankingRpcClient(async (method, paramsJson) => {
    const params = JSON.parse(paramsJson) as Record<string, unknown>;
    if (method === LOCAL_RANKING_ADAPTER_RPC.configSet) {
      sentConfig = params.config as Record<string, unknown>;
    }
    return JSON.stringify({ ok: true, data: { config: params.config } });
  });

  const advanced = {
    ...DEFAULT_ADVANCED_SETTINGS,
    resultLimits: {
      ...DEFAULT_ADVANCED_SETTINGS.resultLimits,
      maxPages: 120,
      captureSnapshots: false,
    },
  };
  const res = await client.saveAdvancedSettings(
    "preset-beta",
    advanced,
    { ...DEFAULT_LOCAL_RANKING_CONFIG, automatic: true },
    { oldFlutterKey: 7 },
  );
  assert.equal(res.ok, true);
  assert.ok(sentConfig !== null);
  assert.equal(sentConfig.maxPages, 120);
  assert.equal(sentConfig.captureSnapshots, false);
  assert.equal(sentConfig.automatic, true);
  assert.equal(sentConfig.oldFlutterKey, 7);
  assert.equal("rankingWeights" in sentConfig, false);
});

test("run status, control, list items, revisions, and dispatch errors work end-to-end", async () => {
  const client = createLocalRankingRpcClient(async (method, paramsJson) => {
    const params = JSON.parse(paramsJson) as Record<string, unknown>;
    if (method === LOCAL_RANKING_ADAPTER_RPC.runStatus) {
      return JSON.stringify({
        ok: true,
        data: {
          run: {
            id: "run-1",
            presetId: params.presetId,
            mode: "INCREMENTAL",
            status: "PAUSED",
            reason: "rate_limit",
            retryAt: 1700000000000,
            pages: 3,
            newWorks: 24,
            updatedWorks: 5,
            nextOffset: 90,
            attempts: 1,
            startedAt: 1699999900000,
            updatedAt: 1699999990000,
          },
        },
      });
    }
    if (method === LOCAL_RANKING_ADAPTER_RPC.runControl) {
      return JSON.stringify({
        ok: true,
        data: {
          run: {
            id: "run-1",
            presetId: params.presetId,
            mode: "INCREMENTAL",
            status: "QUEUED",
            pages: 3,
            newWorks: 24,
            updatedWorks: 5,
            nextOffset: 90,
            attempts: 1,
            startedAt: 1699999900000,
            updatedAt: 1700000001000,
          },
        },
      });
    }
    if (method === LOCAL_RANKING_ADAPTER_RPC.list) {
      assert.equal(params.presetId, "preset-1");
      assert.equal(params.offset, 30);
      return JSON.stringify({ ok: true, data: { items: [{ id: 1 }], total: 50 } });
    }
    if (method === LOCAL_RANKING_ADAPTER_RPC.revisionsList) {
      return JSON.stringify({
        ok: true,
        data: {
          revisions: [
            { id: "rev-2", presetId: "preset-1", createdAt: 200, totalWorks: 50, newWorks: 10, updatedWorks: 2 },
            { bad: true },
          ],
        },
      });
    }
    throw new Error("bridge offline");
  });

  const status = await client.getRunStatus("preset-1");
  assert.equal(status.ok, true);
  if (status.ok) {
    assert.equal(status.data.run?.autoResume, true);
    assert.equal(status.data.controllable, true);
  }

  const resumed = await client.controlRun("preset-1", "resume");
  assert.equal(resumed.ok, true);
  if (resumed.ok) {
    assert.equal(resumed.data.run?.status, "QUEUED");
  }

  const list = await client.listItems("preset-1", DEFAULT_ADVANCED_SETTINGS, { offset: 30 });
  assert.equal(list.ok, true);
  if (list.ok) {
    assert.equal(list.data.items.length, 1);
    assert.equal(list.data.hasMore, true);
  }

  const revs = await client.listRevisions("preset-1");
  assert.equal(revs.ok, true);
  if (revs.ok) {
    assert.equal(revs.data.length, 1);
    assert.equal(revs.data[0].id, "rev-2");
  }

  const cleared = await client.clearPreset("preset-1");
  assert.equal(cleared.ok, false);
  if (!cleared.ok) assert.equal(cleared.code, "DISPATCH_ERROR");
});

test("listItems and listRevisions match Rust list_query.rs and collection_runs.rs response shapes", async () => {
  const client = createLocalRankingRpcClient(async (method, paramsJson) => {
    const params = JSON.parse(paramsJson) as Record<string, unknown>;
    if (method === LOCAL_RANKING_ADAPTER_RPC.list) {
      return JSON.stringify({
        ok: true,
        data: {
          presetId: params.presetId,
          collectedCount: 120,
          totalCount: 80,
          items: [{ id: 101 }, { id: 102 }],
        },
      });
    }
    if (method === LOCAL_RANKING_ADAPTER_RPC.revisionsList) {
      return JSON.stringify({
        ok: true,
        data: {
          presetId: params.presetId,
          items: [
            {
              id: "rev_p_pixiv_100",
              fingerprint: "q1|popular_desc|0|partial_match_for_tags",
              createdAt: 100,
              archivedAt: null,
              seenAt: 105,
            },
            {
              id: "rev_p_pixiv_50",
              fingerprint: "q0|popular_desc|0|partial_match_for_tags",
              createdAt: 50,
              archivedAt: 100,
              seenAt: 99,
            },
          ],
        },
      });
    }
    return JSON.stringify({ ok: false, error: "unexpected" });
  });

  const list = await client.listItems("preset-rust", DEFAULT_ADVANCED_SETTINGS, { offset: 0 });
  assert.equal(list.ok, true);
  if (list.ok) {
    assert.equal(list.data.total, 80);
    assert.equal(list.data.collectedCount, 120);
    assert.equal(list.data.hasMore, true);
    assert.equal(list.data.items.length, 2);
  }

  const revs = await client.listRevisions("preset-rust");
  assert.equal(revs.ok, true);
  if (revs.ok) {
    assert.equal(revs.data.length, 2);
    assert.equal(revs.data[0].presetId, "preset-rust");
    assert.equal(revs.data[0].fingerprint, "q1|popular_desc|0|partial_match_for_tags");
    assert.equal(revs.data[0].archivedAt, null);
    assert.equal(revs.data[0].seenAt, 105);
    assert.equal(revs.data[1].archivedAt, 100);
  }
});
