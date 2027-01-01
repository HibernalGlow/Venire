import { expect, test } from "nsh/test";
import {
  clearPersistentCache,
  invalidatePersistentCache,
  readPersistentCache,
  setNativeCacheForTests,
  withPersistentCache,
  writePersistentCache,
} from "./rpcCache";
import { shaftRankSources } from "./shaftRankSources";

function createFakeNativeCache() {
  const store = new Map<
    string,
    { scope: string; key: string; savedAtMs: number; ttlMs: number; staleTtlMs: number; payload: string }
  >();
  let now = 1_700_000_000_000;
  return {
    advance(ms: number) {
      now += ms;
    },
    size() {
      return store.size;
    },
    mock: {
      cacheGet(scope: string, key: string, maxAgeMs: number): string {
        const entry = store.get(`${scope}::${key}`);
        if (!entry) return JSON.stringify({ ok: true, hit: false });
        const age = Math.max(0, now - entry.savedAtMs);
        const maxAllowed = maxAgeMs > 0 ? maxAgeMs : entry.staleTtlMs;
        if (age > maxAllowed) {
          store.delete(`${scope}::${key}`);
          return JSON.stringify({ ok: true, hit: false });
        }
        return JSON.stringify({
          ok: true,
          hit: true,
          stale: age > entry.ttlMs,
          savedAtMs: entry.savedAtMs,
          payload: entry.payload,
        });
      },
      cachePut(
        scope: string,
        key: string,
        payloadJson: string,
        ttlMs: number,
        staleTtlMs: number,
      ): string {
        store.set(`${scope}::${key}`, {
          scope,
          key,
          savedAtMs: now,
          ttlMs,
          staleTtlMs: Math.max(ttlMs, staleTtlMs),
          payload: payloadJson,
        });
        return JSON.stringify({ ok: true });
      },
      cacheInvalidate(scopePrefix: string): string {
        let removed = 0;
        for (const [k, v] of store.entries()) {
          if (!scopePrefix || v.scope.startsWith(scopePrefix)) {
            store.delete(k);
            removed++;
          }
        }
        return JSON.stringify({ ok: true, removed });
      },
      cacheClear(): string {
        const removed = store.size;
        store.clear();
        return JSON.stringify({ ok: true, removed });
      },
    },
  };
}

test("withPersistentCache serves fresh hits, deduplicates inflight, handles SWR and forceRefresh", async () => {
  const fake = createFakeNativeCache();
  setNativeCacheForTests(fake.mock);
  try {
    let calls = 0;
    const fetcher = async () => {
      calls++;
      return { count: calls, items: ["a", "b"] };
    };

    const [r1, r2] = await Promise.all([
      withPersistentCache({ scope: "rossi.home", key: "p1", ttlMs: 1000, staleTtlMs: 10_000 }, fetcher),
      withPersistentCache({ scope: "rossi.home", key: "p1", ttlMs: 1000, staleTtlMs: 10_000 }, fetcher),
    ]);
    expect(calls).toBe(1);
    expect(r1.count).toBe(1);
    expect(r2.count).toBe(1);

    const r3 = await withPersistentCache(
      { scope: "rossi.home", key: "p1", ttlMs: 1000, staleTtlMs: 10_000 },
      fetcher,
    );
    expect(calls).toBe(1);
    expect(r3.count).toBe(1);

    fake.advance(2000);
    const r4 = await withPersistentCache(
      { scope: "rossi.home", key: "p1", ttlMs: 1000, staleTtlMs: 10_000 },
      fetcher,
    );
    expect(r4.count).toBe(1);
    await Promise.resolve();
    expect(calls).toBe(2);

    const r5 = await withPersistentCache(
      { scope: "rossi.home", key: "p1", ttlMs: 1000, staleTtlMs: 10_000 },
      fetcher,
    );
    expect(r5.count).toBe(2);

    const r6 = await withPersistentCache(
      { scope: "rossi.home", key: "p1", ttlMs: 1000, staleTtlMs: 10_000, forceRefresh: true },
      async () => {
        throw new Error("offline");
      },
    );
    expect(r6.count).toBe(2);

    writePersistentCache("other.scope", "k1", { ok: true }, 1000, 10_000);
    invalidatePersistentCache("rossi.");
    expect(readPersistentCache("rossi.home", "p1").hit).toBe(false);
    expect(readPersistentCache("other.scope", "k1").hit).toBe(true);
    clearPersistentCache();
    expect(fake.size()).toBe(0);
  } finally {
    setNativeCacheForTests(undefined);
  }
});

test("shaftRankSources propagates forceRefresh only on explicit refresh", async () => {
  const seen: Array<{ method: string; params?: Record<string, unknown> }> = [];
  const rpc = async <T,>(method: string, params?: Record<string, unknown>): Promise<T> => {
    seen.push({ method, params });
    return { items: [] } as T;
  };
  const api = shaftRankSources(rpc, async () => "");
  await api.facets("era", false);
  await api.facets("era", true);
  await api.series(true);
  await api.works("wallpaper", undefined, true);

  expect(seen[0].method).toBe("shaft_discover.years");
  expect(seen[0].params?.forceRefresh).toBeUndefined();
  expect(seen[1].params?.forceRefresh).toBe(true);
  expect(seen[2].method).toBe("shaft_discover.series");
  expect(seen[2].params?.forceRefresh).toBe(true);
  expect(seen[3].method).toBe("shaft_discover.works");
  expect(seen[3].params?.forceRefresh).toBe(true);
});

test("memory fallback serves persistent cache cleanly when native module is absent", async () => {
  setNativeCacheForTests(null);
  try {
    expect(writePersistentCache("startup", "shell.v2", { version: 2, tabs: ["discover", "following"] })).toBe(true);
    const hit = readPersistentCache<{ version: number; tabs: string[] }>("startup", "shell.v2");
    expect(hit.hit).toBe(true);
    if (hit.hit) {
      expect(hit.stale).toBe(false);
      expect(hit.value.tabs).toEqual(["discover", "following"]);
    }
    invalidatePersistentCache("startup");
    expect(readPersistentCache("startup", "shell.v2").hit).toBe(false);
  } finally {
    setNativeCacheForTests(undefined);
  }
});
