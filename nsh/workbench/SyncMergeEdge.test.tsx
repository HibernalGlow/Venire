/**
 * NSH-58 (R60) Boundary & Edge-Case Unit Tests for `src/syncCompat.ts`.
 *
 * Covers four required compatibility boundaries without modifying existing R51 tests:
 * 1. Original v2 payloads (PUSH when remote=null, NO_OP when equal, PULL/PUSH deltas,
 *    per-key `settingsUpdatedAt`, `widgetBoardsUpdatedAt`, internal/cloudSync key stripping).
 * 2. Extended payloads with unknown extra fields (all JSON types, deeply nested objects,
 *    unknown `settings` keys, credential stripping across nested objects & arrays,
 *    config normalization & `intervalMinutes` clamping).
 * 3. Bidirectional conflict merges with zero dropped fields (`MERGE_THREE_WAY`,
 *    `PREFER_LOCAL`, `PREFER_REMOTE`, explicit deletion vs modification, anti-clobber
 *    guards, non-mutation of inputs, disjoint addition commutativity).
 * 4. Single `~/.freya/` data root validation (all `FREYA_SHARED_PATHS`, trailing slashes,
 *    Windows separators, whitespace, and rejection of lookalike/parallel NSH roots).
 */

import { expect, test } from "nsh/test";
import {
  CANONICAL_SYNC_DOMAINS,
  CANONICAL_SYNC_META_KEYS,
  DEFAULT_CANONICAL_SYNC_CONFIG,
  FREYA_CANONICAL_ROOT_NAME,
  FREYA_SHARED_PATHS,
  SYNC_INCLUDE_KEYS,
  clampSyncIntervalMinutes,
  isInternalSyncKey,
  isPlainObject,
  isSensitiveSyncKey,
  mergeSyncSnapshotsCompat,
  normalizeSyncConfig,
  stripSyncCredentials,
  syncIncludeKvKey,
  validateSingleFreyaDataRoot,
} from "./src/syncCompat";

test("R60-NSH58 #1a: original v2 payload PUSH (remote=null) and NO_OP (identical snapshots)", () => {
  const local = {
    version: 2,
    timestamp: 1000,
    settings: {
      "appearance.themeMode": "dark",
      "browsing.safeMode": "true",
    },
    settingsUpdatedAt: {
      "appearance.themeMode": 1000,
      "browsing.safeMode": 1000,
    },
    searchPresets: [{ id: "p1", query: "landscape" }],
    widgetBoards: [{ id: "wb1", cards: [] }],
    widgetBoardsUpdatedAt: 1200,
    customTopExt: { ok: true },
    __internalTemp: "should-not-count",
  };

  const pushed = mergeSyncSnapshotsCompat({ local, remote: null, nowMs: 2000 });
  expect(pushed.direction).toBe("PUSH");
  expect(pushed.merged.version).toBe(2);
  expect(pushed.merged.timestamp).toBe(2000);
  expect(pushed.remoteChanged).toBe(0);
  expect(pushed.conflictsResolved).toBe(0);
  expect(pushed.localChanged).toBe(3); // 2 settings + 1 unknown key
  expect(pushed.preservedUnknownKeys).toEqual(["customTopExt"]);
  expect(pushed.merged.searchPresets).toEqual([{ id: "p1", query: "landscape" }]);
  expect(pushed.merged.widgetBoardsUpdatedAt).toBe(1200);

  const remoteSame = {
    version: 2,
    timestamp: 1000,
    settings: {
      "appearance.themeMode": "dark",
      "browsing.safeMode": "true",
    },
    settingsUpdatedAt: {
      "appearance.themeMode": 1000,
      "browsing.safeMode": 1000,
    },
    searchPresets: [{ id: "p1", query: "landscape" }],
    widgetBoards: [{ id: "wb1", cards: [] }],
    widgetBoardsUpdatedAt: 1200,
    customTopExt: { ok: true },
  };
  const noop = mergeSyncSnapshotsCompat({ base: local, local, remote: remoteSame, nowMs: 3000 });
  expect(noop.direction).toBe("NO_OP");
  expect(noop.localChanged).toBe(0);
  expect(noop.remoteChanged).toBe(0);
  expect(noop.conflictsResolved).toBe(0);
  expect(noop.preservedUnknownKeys).toEqual(["customTopExt"]);
});

test("R60-NSH58 #1b: canonical domain set has 23 unique keys disjoint from meta keys", () => {
  expect(CANONICAL_SYNC_DOMAINS.length).toBe(23);
  const unique = new Set<string>(CANONICAL_SYNC_DOMAINS);
  expect(unique.size).toBe(23);
  for (const domain of CANONICAL_SYNC_DOMAINS) {
    expect(CANONICAL_SYNC_META_KEYS.has(domain)).toBe(false);
  }
});

test("R60-NSH58 #1c: single-side PULL/PUSH, settingsUpdatedAt tie-break, and internal/cloudSync stripping", () => {
  const base = {
    version: 2,
    timestamp: 1000,
    settings: {
      "a.onlyRemoteChanged": "v1",
      "b.onlyLocalChanged": "v1",
      "c.tieBreak": "v1",
      "d.remoteNewer": "v1",
      "__ephemeral": "drop-me",
      "cloudSync.provider": "WEBDAV",
    },
    settingsUpdatedAt: {
      "a.onlyRemoteChanged": 1000,
      "b.onlyLocalChanged": 1000,
      "c.tieBreak": 1000,
      "d.remoteNewer": 1000,
    },
  };
  const local = {
    ...base,
    timestamp: 2000,
    settings: {
      ...base.settings,
      "b.onlyLocalChanged": "local-v2",
      "c.tieBreak": "local-tie",
      "d.remoteNewer": "local-old",
    },
    settingsUpdatedAt: {
      ...base.settingsUpdatedAt,
      "b.onlyLocalChanged": 2000,
      "c.tieBreak": 2500,
      "d.remoteNewer": 2100,
    },
  };
  const remote = {
    ...base,
    timestamp: 2500,
    settings: {
      ...base.settings,
      "a.onlyRemoteChanged": "remote-v2",
      "c.tieBreak": "remote-tie",
      "d.remoteNewer": "remote-new",
    },
    settingsUpdatedAt: {
      ...base.settingsUpdatedAt,
      "a.onlyRemoteChanged": 2200,
      "c.tieBreak": 2500, // exact tie -> local wins
      "d.remoteNewer": 2800, // strictly newer -> remote wins
    },
  };

  const res = mergeSyncSnapshotsCompat({ base, local, remote, nowMs: 3000 });
  expect(res.direction).toBe("MERGE");
  expect(res.conflictsResolved).toBe(2);
  const s = res.merged.settings as Record<string, unknown>;
  expect(s["a.onlyRemoteChanged"]).toBe("remote-v2");
  expect(s["b.onlyLocalChanged"]).toBe("local-v2");
  expect(s["c.tieBreak"]).toBe("local-tie");
  expect(s["d.remoteNewer"]).toBe("remote-new");
  expect("__ephemeral" in s).toBe(false);
  expect("cloudSync.provider" in s).toBe(false);

  // Pull-only direction
  const pullOnly = mergeSyncSnapshotsCompat({ base, local: base, remote, nowMs: 3000 });
  expect(pullOnly.direction).toBe("PULL");
  expect(pullOnly.localChanged).toBe(0);
  expect(pullOnly.remoteChanged).toBeGreaterThan(0);

  // widgetBoardsUpdatedAt omitted when widgetBoards is absent
  expect(res.merged.widgetBoardsUpdatedAt).toBeUndefined();
});

test("R60-NSH58 #2a: extended payloads preserve all JSON types and deep unknown nesting", () => {
  const local = {
    version: 2,
    timestamp: 2000,
    settings: {
      "appearance.themeMode": "dark",
      "ext.nested": { level1: { level2: [1, "two", { three: true }], flag: null } },
    },
    extNull: null,
    extBool: false,
    extNum: 0,
    extStr: "hello",
    extArr: [{ id: 1, meta: { ok: true } }, "raw"],
    extDeep: {
      shared: { keep: "same", localLeaf: 10 },
      localBranch: { a: 1 },
    },
  };
  const remote = {
    version: 2,
    timestamp: 2100,
    settings: {
      "appearance.themeMode": "dark",
      "ext.nested": { level1: { level2: [1, "two", { three: true }], flag: null } },
      "ext.remoteOnly": { enabled: true },
    },
    extRemoteZero: 0,
    extDeep: {
      shared: { keep: "same", remoteLeaf: 20 },
      remoteBranch: { b: 2 },
    },
  };

  const res = mergeSyncSnapshotsCompat({ local, remote, nowMs: 3000 });
  expect(res.merged.extNull).toBeNull();
  expect(res.merged.extBool).toBe(false);
  expect(res.merged.extNum).toBe(0);
  expect(res.merged.extStr).toBe("hello");
  expect(res.merged.extArr).toEqual([{ id: 1, meta: { ok: true } }, "raw"]);
  expect(res.merged.extRemoteZero).toBe(0);
  expect(res.merged.extDeep).toEqual({
    shared: { keep: "same", localLeaf: 10, remoteLeaf: 20 },
    localBranch: { a: 1 },
    remoteBranch: { b: 2 },
  });
  const s = res.merged.settings as Record<string, unknown>;
  expect(s["ext.nested"]).toEqual({ level1: { level2: [1, "two", { three: true }], flag: null } });
  expect(s["ext.remoteOnly"]).toEqual({ enabled: true });
  expect(res.preservedUnknownKeys).toEqual([
    "extArr",
    "extBool",
    "extDeep",
    "extNull",
    "extNum",
    "extRemoteZero",
    "extStr",
  ]);
});

test("R60-NSH58 #2b: recursive credential stripping covers nested objects & arrays while keeping flags", () => {
  expect(isSensitiveSyncKey("hasWebDavPassword")).toBe(false);
  expect(isSensitiveSyncKey("hasGithubToken")).toBe(false);
  expect(isSensitiveSyncKey("webDavPassword")).toBe(true);
  expect(isSensitiveSyncKey("api_key")).toBe(true);
  expect(isSensitiveSyncKey("refreshToken")).toBe(true);
  expect(isSensitiveSyncKey("Authorization")).toBe(true);
  expect(isSensitiveSyncKey("sessionCookie")).toBe(true);
  expect(isSensitiveSyncKey("clientSecret")).toBe(true);
  expect(isSensitiveSyncKey("themeMode")).toBe(false);

  expect(isInternalSyncKey("__sync_config__")).toBe(true);
  expect(isInternalSyncKey("searchPresets")).toBe(false);
  expect(isPlainObject({})).toBe(true);
  expect(isPlainObject([])).toBe(false);
  expect(isPlainObject(null)).toBe(false);

  const dirty = {
    hasWebDavPassword: true,
    hasGithubToken: false,
    nested: {
      safe: "keep",
      passwd: "drop",
      items: [
        { name: "ok", accessToken: "drop-1", apiKey: "drop-2" },
        { name: "also-ok", secretValue: "drop-3" },
      ],
    },
  };
  expect(stripSyncCredentials(dirty)).toEqual({
    hasWebDavPassword: true,
    hasGithubToken: false,
    nested: {
      safe: "keep",
      items: [{ name: "ok" }, { name: "also-ok" }],
    },
  });
});

test("R60-NSH58 #2c: normalizeSyncConfig clamping, boolean coercion, and unknown config preservation", () => {
  expect(clampSyncIntervalMinutes(-10)).toBe(15);
  expect(clampSyncIntervalMinutes(0)).toBe(15);
  expect(clampSyncIntervalMinutes(14.9)).toBe(15);
  expect(clampSyncIntervalMinutes(15)).toBe(15);
  expect(clampSyncIntervalMinutes(120.7)).toBe(120);
  expect(clampSyncIntervalMinutes(360)).toBe(360);
  expect(clampSyncIntervalMinutes(361)).toBe(360);
  expect(clampSyncIntervalMinutes(Number.NaN)).toBe(60);
  expect(clampSyncIntervalMinutes(Number.POSITIVE_INFINITY)).toBe(60);
  expect(clampSyncIntervalMinutes("30")).toBe(60);

  const normalized = normalizeSyncConfig({
    webDavPassword: "secret",
    githubToken: "ghp_123",
    intervalMinutes: 999,
    githubUseCli: "yes",
    githubUseVault: 1,
    syncIncludeSettings: "true",
    unknownFutureCfg: { version: 7 },
  });
  expect("webDavPassword" in normalized).toBe(false);
  expect("githubToken" in normalized).toBe(false);
  expect(normalized.intervalMinutes).toBe(360);
  expect(normalized.githubUseCli).toBe(DEFAULT_CANONICAL_SYNC_CONFIG.githubUseCli);
  expect(normalized.githubUseVault).toBe(DEFAULT_CANONICAL_SYNC_CONFIG.githubUseVault);
  expect(normalized.syncIncludeSettings).toBe(true);
  expect(normalized.unknownFutureCfg).toEqual({ version: 7 });
  for (const k of SYNC_INCLUDE_KEYS) {
    expect(syncIncludeKvKey(k)).toBe(`cloudSync.${k}`);
  }
});

test("R60-NSH58 #3a: explicit deletion vs modification and scalar conflict tie-breaking on unknown fields", () => {
  const base = {
    version: 2,
    timestamp: 1000,
    settings: { "appearance.themeMode": "dark" },
    deletedByRemote: { v: 1 },
    deletedByLocal: { v: 2 },
    deletedRemoteModifiedLocal: { count: 1 },
    scalarConflict: "base",
    nestedConflict: { a: "base-a", deletedOnRemote: "old", keepMe: true },
  };
  const local = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "dark" },
    deletedByRemote: { v: 1 }, // unchanged locally -> remote deletion honored
    deletedRemoteModifiedLocal: { count: 99 }, // modified locally -> kept!
    scalarConflict: "local",
    nestedConflict: { a: "local-a", deletedOnRemote: "old", keepMe: true },
  };
  const remote = {
    version: 2,
    timestamp: 2500,
    settings: { "appearance.themeMode": "dark" },
    deletedByLocal: { v: 2 }, // unchanged remotely -> local deletion honored
    scalarConflict: "remote",
    nestedConflict: { a: "remote-a", keepMe: true },
  };

  const res = mergeSyncSnapshotsCompat({ base, local, remote, nowMs: 3000 });
  expect("deletedByRemote" in res.merged).toBe(false);
  expect("deletedByLocal" in res.merged).toBe(false);
  expect(res.merged.deletedRemoteModifiedLocal).toEqual({ count: 99 });
  // remote.timestamp (2500) > local.timestamp (2000) -> remote wins scalar conflict
  expect(res.merged.scalarConflict).toBe("remote");
  expect(res.merged.nestedConflict).toEqual({ a: "remote-a", keepMe: true });
  expect(res.conflictsResolved).toBe(2);
});

test("R60-NSH58 #3b: PREFER_LOCAL and PREFER_REMOTE conflict policies keep disjoint unknown top-level keys", () => {
  const base = {
    version: 2,
    timestamp: 1000,
    settings: { "appearance.themeMode": "dark" },
    sharedExt: { mode: "base" },
  };
  const local = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "light" },
    sharedExt: { mode: "local" },
    localOnlyExt: { from: "local" },
  };
  const remote = {
    version: 2,
    timestamp: 3000,
    settings: { "appearance.themeMode": "system" },
    sharedExt: { mode: "remote" },
    remoteOnlyExt: { from: "remote" },
  };

  const preferLocal = mergeSyncSnapshotsCompat({
    base,
    local,
    remote,
    policy: "PREFER_LOCAL",
    nowMs: 4000,
  });
  expect((preferLocal.merged.settings as Record<string, unknown>)["appearance.themeMode"]).toBe("light");
  expect(preferLocal.merged.sharedExt).toEqual({ mode: "local" });
  expect(preferLocal.merged.localOnlyExt).toEqual({ from: "local" });
  expect(preferLocal.merged.remoteOnlyExt).toEqual({ from: "remote" });
  expect(preferLocal.conflictsResolved).toBeGreaterThanOrEqual(2);

  const preferRemote = mergeSyncSnapshotsCompat({
    base,
    local,
    remote,
    policy: "PREFER_REMOTE",
    nowMs: 4000,
  });
  expect((preferRemote.merged.settings as Record<string, unknown>)["appearance.themeMode"]).toBe("system");
  expect(preferRemote.merged.sharedExt).toEqual({ mode: "remote" });
  expect(preferRemote.merged.localOnlyExt).toEqual({ from: "local" });
  expect(preferRemote.merged.remoteOnlyExt).toEqual({ from: "remote" });
  expect(preferRemote.conflictsResolved).toBeGreaterThanOrEqual(2);
});

test("R60-NSH58 #3c: anti-clobber guard on omitted domains, empty-domain no-op, and immutability", () => {
  const local = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "dark" },
    searchPresets: [{ id: "p1", query: "sci-fi" }],
    watchLater: [],
    history: {},
    extObj: { tags: ["a", "b"] },
  };
  const remote = {
    version: 2,
    timestamp: 2500,
    settings: {}, // empty settings must never wipe local
  };

  const localSnapBefore = JSON.stringify(local);
  const remoteSnapBefore = JSON.stringify(remote);

  const res = mergeSyncSnapshotsCompat({ local, remote, nowMs: 3000 });
  expect((res.merged.settings as Record<string, unknown>)["appearance.themeMode"]).toBe("dark");
  expect(res.merged.searchPresets).toEqual([{ id: "p1", query: "sci-fi" }]);
  expect(res.merged.watchLater).toEqual([]);
  expect(res.merged.history).toEqual({});

  // Mutating merged output must not affect original inputs
  ((res.merged.extObj as Record<string, unknown>).tags as string[]).push("mutated");
  expect(JSON.stringify(local)).toBe(localSnapBefore);
  expect(JSON.stringify(remote)).toBe(remoteSnapBefore);
});

test("R60-NSH58 #3d: disjoint bidirectional merge is commutative with zero dropped fields", () => {
  const base = {
    version: 2,
    timestamp: 1000,
    settings: { "appearance.themeMode": "dark" },
    sharedExt: { keep: 1 },
  };
  const sideA = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "dark", "a.setting": true },
    sharedExt: { keep: 1, aKey: "A" },
    onlyA: [1, 2],
  };
  const sideB = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "dark", "b.setting": "yes" },
    sharedExt: { keep: 1, bKey: "B" },
    onlyB: { nested: true },
  };

  const ab = mergeSyncSnapshotsCompat({ base, local: sideA, remote: sideB, nowMs: 3000 });
  const ba = mergeSyncSnapshotsCompat({ base, local: sideB, remote: sideA, nowMs: 3000 });
  expect(ab.merged).toEqual(ba.merged);
  expect(ab.preservedUnknownKeys).toEqual(["onlyA", "onlyB", "sharedExt"]);
  expect(ba.preservedUnknownKeys).toEqual(["onlyA", "onlyB", "sharedExt"]);
  expect(ab.conflictsResolved).toBe(0);
  expect(ba.conflictsResolved).toBe(0);
});

test("R60-NSH58 #4: single ~/.freya/ data root validator accepts canonical forms and rejects lookalikes", () => {
  expect(FREYA_CANONICAL_ROOT_NAME).toBe(".freya");
  for (const p of Object.values(FREYA_SHARED_PATHS)) {
    expect(p.startsWith("~/.freya")).toBe(true);
    expect(validateSingleFreyaDataRoot(p).valid).toBe(true);
  }

  expect(validateSingleFreyaDataRoot("  ~/.freya/  ").valid).toBe(true);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya").valid).toBe(true);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya/").valid).toBe(true);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya/projects/rossi/db.sqlite").valid).toBe(true);
  expect(validateSingleFreyaDataRoot("C:\\Users\\glow\\.freya\\projects\\ptilo").valid).toBe(true);

  const rejectedPaths = [
    "",
    "   ",
    "/Users/glow/.venire-nsh",
    "/Users/glow/.nsh-data",
    "~/.ptilo-nsh",
    "/Users/glow/.freya-nsh",
    "/Users/glow/.freya2",
    "/Users/glow/not-freya/.freya-backup",
  ];
  for (const bad of rejectedPaths) {
    const res = validateSingleFreyaDataRoot(bad);
    expect(res.valid).toBe(false);
    expect(typeof res.reason).toBe("string");
  }
});
