/**
 * TypeScript bridge to Rust's physically isolated L1/L2 persistent cache
 * (`<freya_home>/projects/ptilo/cache/nsh_rpc_cache/`).
 *
 * Used for startup snapshots, Rossi/Breeze plugin responses, and UI-level
 * cross-remount caches without bloating `ptilo_settings_kv` (cloud sync).
 * Falls back cleanly to a bounded in-memory map in headless tests where the
 * native extension is mocked or absent.
 */

// Native backend is registered by `ptiloBackend.ts` on linked native targets
// so headless `nsh test` suites importing `rossiBackend.ts` or `rpcCache.ts`
// never fail due to unlinked native modules.

export interface PersistentCacheHit<T> {
  readonly hit: true;
  readonly stale: boolean;
  readonly savedAtMs: number;
  readonly value: T;
}

export type PersistentCacheLookup<T> = PersistentCacheHit<T> | { readonly hit: false };

export interface PersistentCacheStats {
  readonly ok: boolean;
  readonly cacheDir?: string;
  readonly l1Entries: number;
  readonly diskEntries: number;
  readonly diskBytes: number;
  readonly hitsL1: number;
  readonly hitsL2: number;
  readonly staleHits: number;
  readonly misses: number;
  readonly writes: number;
}

interface NativeCacheMethods {
  cacheGet?(scope: string, key: string, maxAgeMs: number): string;
  cachePut?(
    scope: string,
    key: string,
    payloadJson: string,
    ttlMs: number,
    staleTtlMs: number,
  ): string;
  cacheInvalidate?(scopePrefix: string): string;
  cacheClear?(): string;
  cacheStats?(): string;
}

interface MemoryCacheEntry {
  readonly scope: string;
  readonly savedAtMs: number;
  readonly ttlMs: number;
  readonly staleTtlMs: number;
  readonly payload: string;
}

const DEFAULT_TTL_MS = 15 * 60_000;
const DEFAULT_STALE_TTL_MS = 7 * 24 * 60 * 60_000;
const MAX_MEMORY_ENTRIES = 256;

const memoryFallback = new Map<string, MemoryCacheEntry>();
const inflightRequests = new Map<string, Promise<unknown>>();
const inflightSwr = new Set<string>();

let registeredNative: NativeCacheMethods | null = null;
let nativeOverride: NativeCacheMethods | null | undefined;

export function registerNativeRpcCache(backend: NativeCacheMethods | null): void {
  registeredNative = backend;
}

export function setNativeCacheForTests(mock: NativeCacheMethods | null | undefined): void {
  nativeOverride = mock;
  memoryFallback.clear();
  inflightRequests.clear();
  inflightSwr.clear();
}

function getNativeCache(): NativeCacheMethods | null {
  if (nativeOverride !== undefined) return nativeOverride;
  const backend =
    registeredNative ??
    ((globalThis as Record<string, unknown>).__VENIRE_PTILO_CACHE__ as
      | NativeCacheMethods
      | undefined);
  if (backend && typeof backend.cacheGet === "function" && typeof backend.cachePut === "function") {
    return backend;
  }
  return null;
}

function fullKeyOf(scope: string, key: string): string {
  return `${scope}::${key}`;
}

function readMemoryFallback<T>(
  scope: string,
  key: string,
  maxAgeMs?: number,
): PersistentCacheLookup<T> {
  const fk = fullKeyOf(scope, key);
  const entry = memoryFallback.get(fk);
  if (!entry) return { hit: false };
  const age = Math.max(0, Date.now() - entry.savedAtMs);
  const maxAllowed = maxAgeMs && maxAgeMs > 0 ? maxAgeMs : entry.staleTtlMs;
  if (age > maxAllowed) {
    memoryFallback.delete(fk);
    return { hit: false };
  }
  // Refresh LRU order.
  memoryFallback.delete(fk);
  memoryFallback.set(fk, entry);
  try {
    const value = JSON.parse(entry.payload) as T;
    return {
      hit: true,
      stale: age > entry.ttlMs,
      savedAtMs: entry.savedAtMs,
      value,
    };
  } catch {
    memoryFallback.delete(fk);
    return { hit: false };
  }
}

function writeMemoryFallback(
  scope: string,
  key: string,
  payload: string,
  ttlMs: number,
  staleTtlMs: number,
): void {
  const fk = fullKeyOf(scope, key);
  memoryFallback.delete(fk);
  memoryFallback.set(fk, {
    scope,
    savedAtMs: Date.now(),
    ttlMs,
    staleTtlMs: Math.max(ttlMs, staleTtlMs),
    payload,
  });
  while (memoryFallback.size > MAX_MEMORY_ENTRIES) {
    const oldest = memoryFallback.keys().next().value;
    if (oldest === undefined) break;
    memoryFallback.delete(oldest);
  }
}

export function readPersistentCache<T>(
  scope: string,
  key: string,
  maxAgeMs = 0,
): PersistentCacheLookup<T> {
  const native = getNativeCache();
  if (native?.cacheGet) {
    try {
      const raw = native.cacheGet(scope, key, maxAgeMs);
      const parsed = JSON.parse(raw) as {
        ok?: boolean;
        hit?: boolean;
        stale?: boolean;
        savedAtMs?: number;
        payload?: string;
      };
      if (parsed?.ok && parsed.hit && typeof parsed.payload === "string") {
        const value = JSON.parse(parsed.payload) as T;
        return {
          hit: true,
          stale: Boolean(parsed.stale),
          savedAtMs: typeof parsed.savedAtMs === "number" ? parsed.savedAtMs : 0,
          value,
        };
      }
      if (parsed?.ok && parsed.hit === false) {
        return { hit: false };
      }
    } catch {
      // Fall through to memory cache on malformed/unavailable native reply.
    }
  }
  return readMemoryFallback<T>(scope, key, maxAgeMs);
}

export function writePersistentCache<T>(
  scope: string,
  key: string,
  value: T,
  ttlMs = DEFAULT_TTL_MS,
  staleTtlMs = DEFAULT_STALE_TTL_MS,
): boolean {
  let payload: string;
  try {
    payload = JSON.stringify(value);
  } catch {
    return false;
  }
  const effectiveStale = Math.max(ttlMs, staleTtlMs);
  writeMemoryFallback(scope, key, payload, ttlMs, effectiveStale);
  const native = getNativeCache();
  if (native?.cachePut) {
    try {
      const raw = native.cachePut(scope, key, payload, ttlMs, effectiveStale);
      const parsed = JSON.parse(raw) as { ok?: boolean };
      return Boolean(parsed?.ok);
    } catch {
      return false;
    }
  }
  return true;
}

export function invalidatePersistentCache(scopePrefix: string): void {
  const prefix = scopePrefix.trim();
  if (!prefix) {
    memoryFallback.clear();
  } else {
    for (const [fk, entry] of memoryFallback.entries()) {
      if (entry.scope.startsWith(prefix)) memoryFallback.delete(fk);
    }
  }
  const native = getNativeCache();
  try {
    if (!prefix) {
      native?.cacheClear?.();
    } else {
      native?.cacheInvalidate?.(prefix);
    }
  } catch {
    // Ignore native error in fallback mode.
  }
}

export function removePersistentCacheKey(scope: string, key: string): void {
  memoryFallback.delete(fullKeyOf(scope, key));
  const native = getNativeCache();
  try {
    native?.cacheInvalidate?.(`${scope}::${key}`);
  } catch {
    // Ignore native error in fallback mode.
  }
}

export function clearPersistentCache(): void {
  invalidatePersistentCache("");
}

export function getPersistentCacheStats(): PersistentCacheStats {
  const native = getNativeCache();
  if (native?.cacheStats) {
    try {
      const parsed = JSON.parse(native.cacheStats()) as Partial<PersistentCacheStats>;
      if (parsed?.ok) {
        return {
          ok: true,
          cacheDir: parsed.cacheDir,
          l1Entries: parsed.l1Entries ?? 0,
          diskEntries: parsed.diskEntries ?? 0,
          diskBytes: parsed.diskBytes ?? 0,
          hitsL1: parsed.hitsL1 ?? 0,
          hitsL2: parsed.hitsL2 ?? 0,
          staleHits: parsed.staleHits ?? 0,
          misses: parsed.misses ?? 0,
          writes: parsed.writes ?? 0,
        };
      }
    } catch {
      // Fall through to memory stats.
    }
  }
  return {
    ok: true,
    l1Entries: memoryFallback.size,
    diskEntries: 0,
    diskBytes: 0,
    hitsL1: 0,
    hitsL2: 0,
    staleHits: 0,
    misses: 0,
    writes: memoryFallback.size,
  };
}

/**
 * Singleflight + L1/L2 persistent cache wrapper with stale-while-revalidate
 * and offline stale fallback.
 */
export async function withPersistentCache<T>(
  opts: {
    readonly scope: string;
    readonly key: string;
    readonly ttlMs?: number;
    readonly staleTtlMs?: number;
    readonly forceRefresh?: boolean;
    readonly shouldCache?: (value: T) => boolean;
  },
  fetcher: () => Promise<T>,
): Promise<T> {
  const ttlMs = opts.ttlMs ?? DEFAULT_TTL_MS;
  const staleTtlMs = opts.staleTtlMs ?? DEFAULT_STALE_TTL_MS;
  const fk = fullKeyOf(opts.scope, opts.key);

  let staleValue: T | undefined;
  let hasStale = false;

  if (!opts.forceRefresh) {
    const cached = readPersistentCache<T>(opts.scope, opts.key);
    if (cached.hit) {
      if (!cached.stale) {
        return cached.value;
      }
      staleValue = cached.value;
      hasStale = true;
      // Trigger one background refresh per key without blocking the caller.
      if (!inflightSwr.has(fk)) {
        inflightSwr.add(fk);
        void fetcher()
          .then((fresh) => {
            if (!opts.shouldCache || opts.shouldCache(fresh)) {
              writePersistentCache(opts.scope, opts.key, fresh, ttlMs, staleTtlMs);
            }
          })
          .catch(() => {})
          .finally(() => {
            inflightSwr.delete(fk);
          });
      }
      return cached.value;
    }
  } else {
    const existing = readPersistentCache<T>(opts.scope, opts.key);
    if (existing.hit) {
      staleValue = existing.value;
      hasStale = true;
    }
  }

  const pending = inflightRequests.get(fk);
  if (pending) return pending as Promise<T>;

  const task = (async () => {
    try {
      const fresh = await fetcher();
      if (!opts.shouldCache || opts.shouldCache(fresh)) {
        writePersistentCache(opts.scope, opts.key, fresh, ttlMs, staleTtlMs);
      }
      return fresh;
    } catch (err) {
      if (hasStale) {
        return staleValue as T;
      }
      throw err;
    } finally {
      inflightRequests.delete(fk);
    }
  })();

  inflightRequests.set(fk, task);
  return task;
}
