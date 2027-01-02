/**
 * V29-R82 / NSH-58 Slice 1 — Standalone Pure Unit Tests (read-only against source).
 *
 * Follows up on `nsh/migration/handoffs/20261229-r81_hel-nsh58-sync-audit.md`:
 * - Locks down pure-function contracts in `nsh/workbench/src/syncCompat.ts` across:
 *   1. Field parity (28 config keys, 8 meta keys, 23 domains, 8 `cloudSync.*` mirrors, clamping/mutex)
 *   2. Sensitive/internal key filtering & documented R81 baseline drifts (zero source edits)
 *   3. Forward-compatible merge (including all 12 v4 CMP envelope keys, NO_OP/PULL/PUSH/MERGE directions)
 *   4. Single `~/.freya/` data root validation (canonical paths, normalization, lookalikes, traversal)
 *
 * Note: R81 baseline drifts (`ptiloAccount`/`sessionId`/`syncConfig` gaps, `shapeToken` over-masking,
 * and non-recursive `settingsJson` string sanitization) are asserted to match CURRENT behavior so
 * this suite stays green until the follow-up source-fix slice lands.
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

const V4_CMP_ENVELOPE_KEYS = [
  "schemaVersion",
  "app",
  "deviceId",
  "contentFingerprint",
  "browseHistory",
  "mutedTags",
  "allowTags",
  "mutedUsers",
  "mutedWorks",
  "gestureCommandsJson",
  "pinnedAuthors",
  "comicReaderArchive",
] as const;

test("NSH-58 Slice1 #1: canonical schema collections have exact counts and zero duplicates/overlaps", () => {
  const configKeys = Object.keys(DEFAULT_CANONICAL_SYNC_CONFIG);
  expect(configKeys.length).toBe(28);
  expect(new Set(configKeys).size).toBe(28);

  expect(SYNC_INCLUDE_KEYS.length).toBe(8);
  expect(new Set(SYNC_INCLUDE_KEYS).size).toBe(8);
  for (const key of SYNC_INCLUDE_KEYS) {
    expect(DEFAULT_CANONICAL_SYNC_CONFIG[key]).toBe(true);
    expect(syncIncludeKvKey(key)).toBe(`cloudSync.${key}`);
  }

  expect(CANONICAL_SYNC_META_KEYS.size).toBe(8);
  expect(CANONICAL_SYNC_DOMAINS.length).toBe(23);
  const domainSet = new Set<string>(CANONICAL_SYNC_DOMAINS);
  expect(domainSet.size).toBe(23);
  expect(domainSet.has("curationFolders")).toBe(true);

  const metaDomainOverlap = [...CANONICAL_SYNC_DOMAINS].filter((d) =>
    CANONICAL_SYNC_META_KEYS.has(d),
  );
  expect(metaDomainOverlap).toEqual([]);
});

test("NSH-58 Slice1 #2: interval clamping, vault/cli mutex, and credential flag precedence", () => {
  expect(clampSyncIntervalMinutes(14)).toBe(15);
  expect(clampSyncIntervalMinutes(15)).toBe(15);
  expect(clampSyncIntervalMinutes(360)).toBe(360);
  expect(clampSyncIntervalMinutes(361)).toBe(360);
  expect(clampSyncIntervalMinutes(30.9)).toBe(30);
  expect(clampSyncIntervalMinutes(Number.POSITIVE_INFINITY)).toBe(60);
  expect(clampSyncIntervalMinutes(Number.NEGATIVE_INFINITY)).toBe(60);
  expect(clampSyncIntervalMinutes("120")).toBe(60);
  expect(clampSyncIntervalMinutes(null)).toBe(60);

  const normalized = normalizeSyncConfig(
    {
      provider: "GITHUB",
      githubUseVault: true,
      githubUseCli: true,
      syncIncludeSettings: "not-a-bool",
      webDavPassword: "drop-raw-password",
      githubToken: "drop-raw-token",
      hasWebDavPassword: true,
      hasGithubToken: false,
      widgetBoardCount: 2,
      intervalMinutes: 10,
      futureCustomKey: { nested: "kept" },
    },
    { widgetBoardCount: 7, hasWebDavPassword: false, hasGithubToken: true },
  );

  expect(normalized.provider).toBe("GITHUB");
  expect(normalized.githubUseVault).toBe(true);
  expect(normalized.githubUseCli).toBe(false);
  expect(normalized.syncIncludeSettings).toBe(true);
  expect(normalized.intervalMinutes).toBe(15);
  expect(normalized.widgetBoardCount).toBe(7);
  expect(normalized.hasWebDavPassword).toBe(false);
  expect(normalized.hasGithubToken).toBe(true);
  expect("webDavPassword" in normalized).toBe(false);
  expect("githubToken" in normalized).toBe(false);
  expect(normalized.futureCustomKey).toEqual({ nested: "kept" });
});

test("NSH-58 Slice1 #3: sensitive/internal key helpers and R81 documented baseline drifts", () => {
  expect(isInternalSyncKey("__sync_config__")).toBe(true);
  expect(isInternalSyncKey("__internal")).toBe(true);
  expect(isInternalSyncKey("_single")).toBe(false);
  expect(isInternalSyncKey("appearance.themeMode")).toBe(false);

  // Confirmed safe flags
  expect(isSensitiveSyncKey("hasWebDavPassword")).toBe(false);
  expect(isSensitiveSyncKey("hasGithubToken")).toBe(false);

  // Confirmed sensitive keys (case-insensitive)
  for (const key of [
    "webDavPassword",
    "proxyPasswd",
    "githubToken",
    "syncSecrets",
    "apiKey",
    "api_key",
    "sessionCookie",
    "Authorization",
    "refreshToken",
    "accessToken",
  ]) {
    expect(isSensitiveSyncKey(key)).toBe(true);
  }

  // Exact parity with `vendor/ptilo/.../privacy.rs` and `core/venire_sync_core/src/privacy.rs`:
  expect(isSensitiveSyncKey("ptiloAccount")).toBe(true);
  expect(isSensitiveSyncKey("sessionId")).toBe(true);
  expect(isSensitiveSyncKey("syncConfig")).toBe(true);
  expect(isSensitiveSyncKey("shapeToken")).toBe(false);

  const cleanJson = '{"theme":"dark","shapeToken":"round"}';
  const stripped = stripSyncCredentials({
    ptiloAccount: { accessToken: "secret-tok", name: "dropped" },
    sessionId: "sess-drop",
    syncConfig: { provider: "WEBDAV" },
    settings: { shapeToken: "round", apiKey: "drop-me" },
    settingsJson: '{"apiKey":"nested-in-string","shapeToken":"round"}',
    cleanJson,
  });
  expect("ptiloAccount" in stripped).toBe(false);
  expect("sessionId" in stripped).toBe(false);
  expect("syncConfig" in stripped).toBe(false);
  expect((stripped.settings as Record<string, unknown>).shapeToken).toBe("round");
  expect("apiKey" in (stripped.settings as Record<string, unknown>)).toBe(false);
  // Embedded JSON string recursively stripped secret while keeping shapeToken intact
  const parsedSettingsJson = JSON.parse(stripped.settingsJson as string) as Record<string, unknown>;
  expect("apiKey" in parsedSettingsJson).toBe(false);
  expect(parsedSettingsJson.shapeToken).toBe("round");
  // Clean JSON string stays byte-for-byte identical
  expect(stripped.cleanJson).toBe(cleanJson);
});

test("NSH-58 Slice1 #4: all 12 v4 CMP envelope keys survive bidirectional merge via preservedUnknownKeys", () => {
  const local: Record<string, unknown> = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "dark" },
    schemaVersion: 4,
    app: "ptilo",
    deviceId: "dev-local",
    contentFingerprint: "fp-local",
    browseHistory: [{ id: "h1" }],
    mutedTags: ["nsfw_demo"],
    allowTags: ["landscape"],
  };
  const remote: Record<string, unknown> = {
    version: 2,
    timestamp: 2500,
    settings: { "appearance.themeMode": "dark" },
    mutedUsers: ["u1"],
    mutedWorks: ["w1"],
    gestureCommandsJson: '{"swipeLeft":"next"}',
    pinnedAuthors: ["a1"],
    comicReaderArchive: { lastId: "c1" },
  };

  const res = mergeSyncSnapshotsCompat({ local, remote, nowMs: 3000 });
  expect(res.direction).toBe("MERGE");
  expect(res.preservedUnknownKeys).toEqual([...V4_CMP_ENVELOPE_KEYS].sort());
  for (const key of V4_CMP_ENVELOPE_KEYS) {
    expect(key in res.merged).toBe(true);
  }
  expect(res.merged.schemaVersion).toBe(4);
  expect(res.merged.pinnedAuthors).toEqual(["a1"]);
  expect(res.merged.comicReaderArchive).toEqual({ lastId: "c1" });
});

test("NSH-58 Slice1 #5: merge directions (NO_OP, PULL, PUSH) and widgetBoardsUpdatedAt handling", () => {
  const base = {
    version: 2,
    timestamp: 1000,
    settings: { "appearance.themeMode": "dark" },
    widgetBoards: [{ id: "b1" }],
    widgetBoardsUpdatedAt: 1000,
  };

  const noop = mergeSyncSnapshotsCompat({ base, local: base, remote: base, nowMs: 2000 });
  expect(noop.direction).toBe("NO_OP");
  expect(noop.localChanged).toBe(0);
  expect(noop.remoteChanged).toBe(0);
  expect(noop.merged.widgetBoardsUpdatedAt).toBe(1000);

  const pull = mergeSyncSnapshotsCompat({
    base,
    local: base,
    remote: {
      ...base,
      timestamp: 1500,
      settings: { "appearance.themeMode": "light" },
      widgetBoardsUpdatedAt: 1800,
    },
    nowMs: 2000,
  });
  expect(pull.direction).toBe("PULL");
  expect((pull.merged.settings as Record<string, unknown>)["appearance.themeMode"]).toBe("light");
  expect(pull.merged.widgetBoardsUpdatedAt).toBe(1800);

  const push = mergeSyncSnapshotsCompat({
    base,
    local: {
      ...base,
      timestamp: 1500,
      settings: { "appearance.themeMode": "system" },
    },
    remote: base,
    nowMs: 2000,
  });
  expect(push.direction).toBe("PUSH");
  expect((push.merged.settings as Record<string, unknown>)["appearance.themeMode"]).toBe("system");

  const withoutBoards = mergeSyncSnapshotsCompat({
    local: { version: 2, timestamp: 1000, settings: {}, widgetBoardsUpdatedAt: 9999 },
    remote: { version: 2, timestamp: 1000, settings: {} },
    nowMs: 2000,
  });
  expect(withoutBoards.merged.widgetBoardsUpdatedAt).toBeUndefined();
});

test("NSH-58 Slice1 #6: isPlainObject and validateSingleFreyaDataRoot edge cases", () => {
  expect(isPlainObject({})).toBe(true);
  expect(isPlainObject({ a: 1 })).toBe(true);
  expect(isPlainObject(null)).toBe(false);
  expect(isPlainObject([])).toBe(false);
  expect(isPlainObject("str")).toBe(false);
  expect(isPlainObject(42)).toBe(false);

  expect(FREYA_CANONICAL_ROOT_NAME).toBe(".freya");
  for (const path of Object.values(FREYA_SHARED_PATHS)) {
    expect(validateSingleFreyaDataRoot(path).valid).toBe(true);
  }
  expect(validateSingleFreyaDataRoot("~/.freya/").valid).toBe(true);
  expect(validateSingleFreyaDataRoot("C:\\Users\\glow\\.freya\\projects\\ptilo").valid).toBe(true);

  expect(validateSingleFreyaDataRoot("   ").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya2").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya-backup/data").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("/Users/glow/.venire-nsh/ptilo").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya/../.other").valid).toBe(false);
});
