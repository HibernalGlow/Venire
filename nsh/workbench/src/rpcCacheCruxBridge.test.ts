import { describe, expect, test } from "nsh/test";
import {
  computeHitRateBps,
  createRpcCacheCruxController,
  formatCacheBytes,
  formatHitRatePercent,
  type RpcCacheStateFacadePort,
  type RpcCacheViewModel,
} from "./rpcCacheCruxBridge";
import type { PersistentCacheStats } from "./rpcCache";

function createFakeFacade() {
  let revision = 0;
  let vm: RpcCacheViewModel = {
    status: "idle",
    available: false,
    cache_dir: "",
    l1_entries: 0,
    l2_entries: 0,
    l2_bytes: 0,
    hits_l1: 0,
    hits_l2: 0,
    stale_hits: 0,
    misses: 0,
    evictions: 0,
    writes: 0,
    hit_rate_bps: 0,
    snapshot_at_ms: null,
    last_cleared_count: null,
    last_cleared_scope: null,
    last_cleared_at_ms: null,
    last_error: null,
  };
  const dispatched: Record<string, unknown>[] = [];

  const facade: RpcCacheStateFacadePort = {
    dispatch(eventJson: string): string {
      const event = JSON.parse(eventJson) as {
        domain: string;
        payload: Record<string, unknown>;
      };
      dispatched.push(event);
      if (event.domain !== "rpc_cache") {
        return JSON.stringify({ ok: false, changed: false, revision, error: "wrong_domain" });
      }
      revision += 1;
      const p = event.payload;
      if (p.type === "request_refresh") {
        vm = { ...vm, status: "refreshing", last_error: null };
        return JSON.stringify({
          ok: true,
          changed: true,
          revision,
          effects: [{ op: "refresh_rpc_cache_stats" }],
        });
      }
      if (p.type === "apply_stats") {
        const stats = p.stats as Record<string, number | boolean | string | null>;
        const hitsL1 = Number(stats.hits_l1 ?? 0);
        const hitsL2 = Number(stats.hits_l2 ?? 0);
        const staleHits = Number(stats.stale_hits ?? 0);
        const misses = Number(stats.misses ?? 0);
        vm = {
          ...vm,
          status: stats.available ? "idle" : "unavailable",
          available: Boolean(stats.available),
          cache_dir: String(stats.cache_dir ?? ""),
          l1_entries: Number(stats.l1_entries ?? 0),
          l2_entries: Number(stats.l2_entries ?? 0),
          l2_bytes: Number(stats.l2_bytes ?? 0),
          hits_l1: hitsL1,
          hits_l2: hitsL2,
          stale_hits: staleHits,
          misses,
          writes: Number(stats.writes ?? 0),
          hit_rate_bps: computeHitRateBps(hitsL1, hitsL2, staleHits, misses),
          snapshot_at_ms: typeof stats.snapshot_at_ms === "number" ? stats.snapshot_at_ms : null,
        };
        return JSON.stringify({ ok: true, changed: true, revision, effects: [] });
      }
      if (p.type === "request_clear") {
        const scopePrefix = typeof p.scope_prefix === "string" ? p.scope_prefix.trim() || null : null;
        vm = { ...vm, status: "clearing", last_error: null };
        return JSON.stringify({
          ok: true,
          changed: true,
          revision,
          effects: [{ op: "clear_rpc_cache", scope_prefix: scopePrefix }],
        });
      }
      if (p.type === "clear_succeeded") {
        vm = {
          ...vm,
          status: "idle",
          last_cleared_count: Number(p.removed_entries ?? 0),
          last_cleared_scope: typeof p.scope_prefix === "string" ? p.scope_prefix : null,
          last_cleared_at_ms: Number(p.cleared_at_ms ?? 0),
          last_error: null,
        };
        return JSON.stringify({ ok: true, changed: true, revision, effects: [] });
      }
      if (p.type === "clear_failed") {
        vm = {
          ...vm,
          status: "idle",
          last_error: String(p.message ?? "failed"),
        };
        return JSON.stringify({ ok: true, changed: true, revision, effects: [] });
      }
      if (p.type === "mark_unavailable") {
        vm = {
          ...vm,
          status: "unavailable",
          available: false,
          last_error: String(p.message ?? "unavailable"),
        };
        return JSON.stringify({ ok: true, changed: true, revision, effects: [] });
      }
      return JSON.stringify({ ok: false, changed: false, revision, error: "unknown_event" });
    },
    getViewModel(): string {
      return JSON.stringify({ revision, data: { rpc_cache: vm } });
    },
  };

  return { facade, dispatched };
}

describe("rpcCacheCruxBridge", () => {
  test("formats byte sizes and hit rate percentages", () => {
    expect(formatCacheBytes(0)).toBe("0 B");
    expect(formatCacheBytes(512)).toBe("512 B");
    expect(formatCacheBytes(2048)).toBe("2.0 KB");
    expect(formatCacheBytes(3 * 1024 * 1024)).toBe("3.00 MB");
    expect(formatHitRatePercent(0)).toBe("0.0%");
    expect(formatHitRatePercent(8750)).toBe("87.5%");
    expect(formatHitRatePercent(10000)).toBe("100.0%");
  });

  test("dispatches refresh and clear effects through Crux facade", () => {
    const { facade, dispatched } = createFakeFacade();
    let stats: PersistentCacheStats = {
      ok: true,
      cacheDir: "/tmp/nsh_rpc_cache",
      l1Entries: 10,
      diskEntries: 25,
      diskBytes: 4096,
      hitsL1: 30,
      hitsL2: 10,
      staleHits: 5,
      misses: 5,
      writes: 40,
    };
    let clearedAll = 0;
    let sessionCleared = 0;
    const invalidated: string[] = [];

    const ctrl = createRpcCacheCruxController({
      facade,
      readStats: () => stats,
      clearAll: () => {
        clearedAll += 1;
        stats = { ...stats, l1Entries: 0, diskEntries: 0, diskBytes: 0 };
      },
      invalidateScope: (prefix) => {
        invalidated.push(prefix);
        stats = { ...stats, l1Entries: 7, diskEntries: 18, diskBytes: 2048 };
      },
      clearSessionCaches: () => {
        sessionCleared += 1;
      },
      nowMs: () => 1_700_000_000_123,
    });

    ctrl.refreshStats();
    expect(ctrl.cruxActive()).toBe(true);
    expect(ctrl.view().l1_entries).toBe(10);
    expect(ctrl.view().l2_entries).toBe(25);
    expect(ctrl.view().hit_rate_bps).toBe(9000);

    ctrl.clearCache("ranking");
    expect(invalidated).toEqual(["ranking"]);
    expect(sessionCleared).toBe(1);
    expect(ctrl.view().last_cleared_count).toBe(10);
    expect(ctrl.view().last_cleared_scope).toBe("ranking");
    expect(ctrl.view().l2_entries).toBe(18);

    ctrl.clearCache(null);
    expect(clearedAll).toBe(1);
    expect(sessionCleared).toBe(2);
    expect(ctrl.view().last_cleared_count).toBe(25);
    expect(ctrl.view().last_cleared_scope).toBe(null);
    expect(ctrl.view().l2_entries).toBe(0);
    expect(ctrl.lastRevision()).toBe(dispatched.length);
  });

  test("records error state when clear fails", () => {
    const { facade } = createFakeFacade();
    const ctrl = createRpcCacheCruxController({
      facade,
      readStats: () => ({
        ok: true,
        l1Entries: 1,
        diskEntries: 1,
        diskBytes: 128,
        hitsL1: 1,
        hitsL2: 0,
        staleHits: 0,
        misses: 0,
        writes: 1,
      }),
      clearAll: () => {
        throw new Error("permission denied");
      },
      clearSessionCaches: () => {},
      nowMs: () => 1000,
    });

    ctrl.clearCache(null);
    expect(ctrl.view().status).toBe("idle");
    expect(ctrl.view().last_error).toBe("permission denied");
  });
});
