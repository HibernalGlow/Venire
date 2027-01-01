/**
 * Thin Crux Rust bridge for RPC Cache Stats & One-Click Clear
 * (`core/venire_state_core::domain::rpc_cache`).
 *
 * Architectural contract (ADR-0028):
 * - Authoritative cache status, hit-rate basis points, last-clear metadata,
 *   and error state live inside Crux Rust (`StateFacade.dispatch({ domain: "rpc_cache", ... })`).
 * - This module only holds a reactive projection signal and executes the
 *   declarative `refresh_rpc_cache_stats` / `clear_rpc_cache` host effects
 *   against `rpcCache.ts` and session caches.
 */

declare function require(id: "nsh"): unknown;

import {
  clearPersistentCache,
  getPersistentCacheStats,
  invalidatePersistentCache,
  type PersistentCacheStats,
} from "./rpcCache";

interface SignalBox<T> {
  (): T;
  set(value: T): void;
  update(fn: (prev: T) => T): void;
}

function createSignal<T>(initial: T): SignalBox<T> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nshMod = require("nsh") as { signal?: <V>(v: V) => SignalBox<V> };
    if (typeof nshMod?.signal === "function") {
      return nshMod.signal(initial);
    }
  } catch {
    // Headless test runtime without NSH native signal host.
  }
  let current = initial;
  const getter = (() => current) as SignalBox<T>;
  getter.set = (next: T) => {
    current = next;
  };
  getter.update = (fn: (prev: T) => T) => {
    current = fn(current);
  };
  return getter;
}

export type RpcCacheStatus = "idle" | "refreshing" | "clearing" | "unavailable";

export interface RpcCacheViewModel {
  readonly status: RpcCacheStatus;
  readonly available: boolean;
  readonly cache_dir: string;
  readonly l1_entries: number;
  readonly l2_entries: number;
  readonly l2_bytes: number;
  readonly hits_l1: number;
  readonly hits_l2: number;
  readonly stale_hits: number;
  readonly misses: number;
  readonly evictions: number;
  readonly writes: number;
  /** Hit rate in basis points (0..=10000, where 10000 represents 100.00%). */
  readonly hit_rate_bps: number;
  readonly snapshot_at_ms: number | null;
  readonly last_cleared_count: number | null;
  readonly last_cleared_scope: string | null;
  readonly last_cleared_at_ms: number | null;
  readonly last_error: string | null;
}

export interface RpcCacheStateFacadePort {
  dispatch(eventJson: string): string;
  getDomain?(key: string): string;
  getViewModel(): string;
}

export interface RpcCacheCruxOptions {
  readonly facade?: RpcCacheStateFacadePort | null;
  readonly readStats?: () => PersistentCacheStats;
  readonly clearAll?: () => void;
  readonly invalidateScope?: (scopePrefix: string) => void;
  readonly clearSessionCaches?: () => void;
  readonly nowMs?: () => number;
}

interface CruxDispatchResponse {
  readonly ok: boolean;
  readonly changed: boolean;
  readonly revision: number;
  readonly effects?: readonly Record<string, unknown>[];
  readonly error?: string;
}

interface CruxViewModelEnvelope {
  readonly revision: number;
  readonly data?: {
    readonly rpc_cache?: RpcCacheViewModel;
  };
}

let registeredFacade: RpcCacheStateFacadePort | null = null;
let registeredSessionClearer: (() => void) | null = null;

export function registerRpcCacheStateFacade(facade: RpcCacheStateFacadePort | null): void {
  registeredFacade = facade;
}

export function getRegisteredRpcCacheStateFacade(): RpcCacheStateFacadePort | null {
  return registeredFacade;
}

export function registerRpcCacheSessionClearer(clearer: (() => void) | null): void {
  registeredSessionClearer = clearer;
}

export const DEFAULT_RPC_CACHE_VIEW: RpcCacheViewModel = {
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

function parseJsonSafe<T>(raw: string): T | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function computeHitRateBps(
  hitsL1: number,
  hitsL2: number,
  staleHits: number,
  misses: number,
): number {
  const hits = Math.max(0, hitsL1) + Math.max(0, hitsL2) + Math.max(0, staleHits);
  const total = hits + Math.max(0, misses);
  if (total <= 0) return 0;
  return Math.min(10_000, Math.round((hits * 10_000) / total));
}

export function formatCacheBytes(bytes: number): string {
  const n = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatHitRatePercent(hitRateBps: number): string {
  const clamped = Math.max(0, Math.min(10_000, Math.round(hitRateBps || 0)));
  return `${(clamped / 100).toFixed(1)}%`;
}

function statsToCruxPayload(stats: PersistentCacheStats, nowMs: number) {
  return {
    available: Boolean(stats.ok),
    cache_dir: stats.cacheDir ?? "",
    l1_entries: Math.max(0, Math.round(stats.l1Entries || 0)),
    l2_entries: Math.max(0, Math.round(stats.diskEntries || 0)),
    l2_bytes: Math.max(0, Math.round(stats.diskBytes || 0)),
    hits_l1: Math.max(0, Math.round(stats.hitsL1 || 0)),
    hits_l2: Math.max(0, Math.round(stats.hitsL2 || 0)),
    stale_hits: Math.max(0, Math.round(stats.staleHits || 0)),
    misses: Math.max(0, Math.round(stats.misses || 0)),
    evictions: 0,
    writes: Math.max(0, Math.round(stats.writes || 0)),
    snapshot_at_ms: nowMs,
  };
}

function shouldClearDiscoverSession(scopePrefix: string | null): boolean {
  if (!scopePrefix) return true;
  const normalized = scopePrefix.toLowerCase();
  return (
    normalized.startsWith("discover") ||
    normalized.startsWith("ranking") ||
    normalized.startsWith("shaft")
  );
}

export function createRpcCacheCruxController(options: RpcCacheCruxOptions = {}) {
  const readStats = options.readStats ?? getPersistentCacheStats;
  const clearAll = options.clearAll ?? clearPersistentCache;
  const invalidateScope = options.invalidateScope ?? invalidatePersistentCache;
  const clearSessionCaches = options.clearSessionCaches ?? (() => registeredSessionClearer?.());
  const nowMs = options.nowMs ?? (() => Date.now());
  const resolveFacade = (): RpcCacheStateFacadePort | null =>
    options.facade !== undefined ? options.facade : registeredFacade;

  const view = createSignal<RpcCacheViewModel>(DEFAULT_RPC_CACHE_VIEW);
  const lastRevision = createSignal(0);
  const cruxActive = createSignal(false);

  const syncFromFacade = (): boolean => {
    const facade = resolveFacade();
    if (!facade) return false;
    try {
      const env = parseJsonSafe<CruxViewModelEnvelope>(facade.getDomain?.("rpc_cache") ?? facade.getViewModel());
      if (env?.data?.rpc_cache) {
        view.set(env.data.rpc_cache);
        lastRevision.set(env.revision);
        cruxActive.set(true);
        return true;
      }
    } catch {
      cruxActive.set(false);
    }
    return false;
  };

  const dispatchCrux = (payload: Record<string, unknown>): CruxDispatchResponse | null => {
    const facade = resolveFacade();
    if (!facade) return null;
    try {
      const res = parseJsonSafe<CruxDispatchResponse>(
        facade.dispatch(JSON.stringify({ domain: "rpc_cache", payload })),
      );
      if (res && res.ok) {
        cruxActive.set(true);
        lastRevision.set(res.revision);
        syncFromFacade();
        return res;
      }
    } catch {
      cruxActive.set(false);
    }
    return null;
  };

  const applyFallbackStats = (stats: PersistentCacheStats, timestamp: number) => {
    const p = statsToCruxPayload(stats, timestamp);
    view.update((prev) => ({
      ...prev,
      status: p.available ? "idle" : "unavailable",
      available: p.available,
      cache_dir: p.cache_dir,
      l1_entries: p.l1_entries,
      l2_entries: p.l2_entries,
      l2_bytes: p.l2_bytes,
      hits_l1: p.hits_l1,
      hits_l2: p.hits_l2,
      stale_hits: p.stale_hits,
      misses: p.misses,
      evictions: p.evictions,
      writes: p.writes,
      hit_rate_bps: computeHitRateBps(p.hits_l1, p.hits_l2, p.stale_hits, p.misses),
      snapshot_at_ms: p.snapshot_at_ms,
      last_error: p.available ? null : prev.last_error,
    }));
  };

  const executeRefreshHost = () => {
    const timestamp = nowMs();
    try {
      const stats = readStats();
      const payload = statsToCruxPayload(stats, timestamp);
      if (!dispatchCrux({ type: "apply_stats", stats: payload })) {
        applyFallbackStats(stats, timestamp);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!dispatchCrux({ type: "mark_unavailable", message })) {
        view.update((prev) => ({
          ...prev,
          status: "unavailable",
          available: false,
          last_error: message,
        }));
      }
    }
  };

  const executeClearHost = (scopePrefix: string | null) => {
    const timestamp = nowMs();
    try {
      const before = readStats();
      const beforeCount = Math.max(0, before.l1Entries) + Math.max(0, before.diskEntries);
      if (scopePrefix) {
        invalidateScope(scopePrefix);
      } else {
        clearAll();
      }
      if (shouldClearDiscoverSession(scopePrefix)) {
        clearSessionCaches();
      }
      const after = readStats();
      const afterCount = Math.max(0, after.l1Entries) + Math.max(0, after.diskEntries);
      const removedEntries = Math.max(0, beforeCount - afterCount);
      if (
        !dispatchCrux({
          type: "clear_succeeded",
          removed_entries: removedEntries,
          scope_prefix: scopePrefix,
          cleared_at_ms: timestamp,
        })
      ) {
        view.update((prev) => ({
          ...prev,
          status: "idle",
          last_cleared_count: removedEntries,
          last_cleared_scope: scopePrefix,
          last_cleared_at_ms: timestamp,
          last_error: null,
        }));
      }
      const statsPayload = statsToCruxPayload(after, timestamp);
      if (!dispatchCrux({ type: "apply_stats", stats: statsPayload })) {
        applyFallbackStats(after, timestamp);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!dispatchCrux({ type: "clear_failed", message })) {
        view.update((prev) => ({
          ...prev,
          status: "idle",
          last_error: message,
        }));
      }
    }
  };

  const refreshStats = (): void => {
    const res = dispatchCrux({ type: "request_refresh" });
    if (res) {
      const hasEffect = (res.effects ?? []).some((e) => e.op === "refresh_rpc_cache_stats");
      if (hasEffect || (res.effects ?? []).length === 0) {
        executeRefreshHost();
      }
      return;
    }
    view.update((prev) => ({ ...prev, status: "refreshing", last_error: null }));
    executeRefreshHost();
  };

  const clearCache = (scopePrefix?: string | null): void => {
    const normalized = scopePrefix?.trim() ? scopePrefix.trim() : null;
    const res = dispatchCrux({ type: "request_clear", scope_prefix: normalized });
    if (res) {
      const clearEff = (res.effects ?? []).find((e) => e.op === "clear_rpc_cache");
      const effScope =
        clearEff && typeof clearEff.scope_prefix === "string"
          ? clearEff.scope_prefix.trim() || null
          : normalized;
      executeClearHost(effScope);
      return;
    }
    view.update((prev) => ({ ...prev, status: "clearing", last_error: null }));
    executeClearHost(normalized);
  };

  return {
    view,
    lastRevision,
    cruxActive,
    syncFromFacade,
    refreshStats,
    clearCache,
  };
}

export type RpcCacheCruxController = ReturnType<typeof createRpcCacheCruxController>;
