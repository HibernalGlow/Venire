/**
 * R62 / NSH-58 End-to-End Parity Tests:
 * Cross-checks `syncCompat.ts` and `VenireSyncStatusCard.tsx` against:
 * 1. Live `~/.freya/projects/ptilo/database/ptilo_rust.db` `__sync_config__` (28 exact keys, read-only audit).
 * 2. Original Flutter/Rust `sync_config.rs`, `cloud_and_oauth.rs`, `sync_snapshot.rs`, and `settings_compat.rs`.
 * 3. Unknown top-level & nested extension JSON preservation across end-to-end config -> merge -> card display.
 */

import { expect, test } from "nsh/test";
import {
  VENIRE_SYNC_POLICY_OPTIONS,
  clampVenireSyncInterval,
  formatVenireSyncAccountSummary,
  formatVenireSyncDirectionLabel,
  formatVenireSyncEndpointSummary,
  formatVenireSyncTimestamp,
  resolveVenireSyncStatusMeta,
} from "../packages/venire-ui/src/components/settings/VenireSyncStatusCard";
import {
  CANONICAL_SYNC_DOMAINS,
  CANONICAL_SYNC_META_KEYS,
  DEFAULT_CANONICAL_SYNC_CONFIG,
  FREYA_SHARED_PATHS,
  SYNC_INCLUDE_KEYS,
  mergeSyncSnapshotsCompat,
  normalizeSyncConfig,
  stripSyncCredentials,
  syncIncludeKvKey,
  validateSingleFreyaDataRoot,
} from "./src/syncCompat";

/**
 * Exact 28 keys observed read-only in live `~/.freya/projects/ptilo/database/ptilo_rust.db`
 * `ptilo_settings_kv` row `key = '__sync_config__'` (no secrets included).
 */
const FREYA_LIVE_SYNC_CONFIG_KEYS = [
  "autoEnabled",
  "conflictPolicy",
  "githubBranch",
  "githubFilePath",
  "githubRepo",
  "githubUseCli",
  "githubUseVault",
  "hasGithubToken",
  "hasWebDavPassword",
  "includeAccount",
  "includeDownloadsInZip",
  "includeWidgetLayouts",
  "intervalMinutes",
  "lastSummary",
  "lastTimestamp",
  "provider",
  "syncIncludeCollections",
  "syncIncludeEmojiReactions",
  "syncIncludeHistory",
  "syncIncludeMutes",
  "syncIncludeSearchPresets",
  "syncIncludeSettings",
  "syncIncludeTagDictionary",
  "syncIncludeWatchLater",
  "webDavRemotePath",
  "webDavUrl",
  "webDavUsername",
  "widgetBoardCount",
] as const;

const CLOUD_AND_OAUTH_22_DOMAINS = [
  "searchPresets",
  "searchHistory",
  "favoriteTags",
  "history",
  "watchLater",
  "mutes",
  "collections",
  "presetCollections",
  "quickReviewStates",
  "workspaces",
  "feedProgress",
  "keeps",
  "bookmarkStates",
  "subscriptions",
  "readerArchive",
  "workspaceBubbles",
  "discoveryProfile",
  "providerVisibility",
  "feedLayouts",
  "presetInspector",
  "tagDictionaryUser",
  "emojiReactions",
] as const;

test("R62-NSH58 E2E #1: DEFAULT_CANONICAL_SYNC_CONFIG matches all 28 live ~/.freya/ keys and 8 cloudSync.* mirrors", () => {
  const actualKeys = Object.keys(DEFAULT_CANONICAL_SYNC_CONFIG).sort();
  expect(actualKeys).toEqual([...FREYA_LIVE_SYNC_CONFIG_KEYS]);
  expect(actualKeys.length).toBe(28);

  const expectedMirrors = [
    "cloudSync.syncIncludeSettings",
    "cloudSync.syncIncludeSearchPresets",
    "cloudSync.syncIncludeHistory",
    "cloudSync.syncIncludeWatchLater",
    "cloudSync.syncIncludeMutes",
    "cloudSync.syncIncludeCollections",
    "cloudSync.syncIncludeTagDictionary",
    "cloudSync.syncIncludeEmojiReactions",
  ];
  expect(SYNC_INCLUDE_KEYS.map((k) => syncIncludeKvKey(k))).toEqual(expectedMirrors);
});

test("R62-NSH58 E2E #2: canonical domains cover all 22 cloud_and_oauth.rs domains plus curationFolders", () => {
  expect(CANONICAL_SYNC_DOMAINS.length).toBe(23);
  const domainSet = new Set<string>(CANONICAL_SYNC_DOMAINS);
  for (const domain of CLOUD_AND_OAUTH_22_DOMAINS) {
    expect(domainSet.has(domain)).toBe(true);
  }
  expect(domainSet.has("curationFolders")).toBe(true);

  for (const metaKey of [
    "version",
    "timestamp",
    "exportedAt",
    "settings",
    "settingsUpdatedAt",
    "settingsJson",
    "widgetBoards",
    "widgetBoardsUpdatedAt",
  ]) {
    expect(CANONICAL_SYNC_META_KEYS.has(metaKey)).toBe(true);
  }
});

test("R62-NSH58 E2E #3: live-shaped GITHUB provider & unknown extension fields flow end-to-end into VenireSyncStatusCard metadata", () => {
  const normalized = normalizeSyncConfig(
    {
      provider: "GITHUB",
      githubRepo: "owner/ptilo-sync-private",
      githubBranch: "main",
      githubFilePath: "ptilo-sync.json",
      githubUseCli: true,
      githubUseVault: false,
      conflictPolicy: "MERGE_THREE_WAY",
      autoEnabled: true,
      intervalMinutes: 15,
      includeAccount: true,
      includeDownloadsInZip: false,
      includeWidgetLayouts: true,
      lastTimestamp: 1798370742605,
      lastSummary: "ok",
      webDavPassword: "must-be-stripped",
      githubToken: "ghp_must_be_stripped",
      futureExtensionToggle: { enabled: true, schemaVersion: 4 },
    },
    { widgetBoardCount: 5, hasWebDavPassword: true, hasGithubToken: true },
  );

  expect("webDavPassword" in normalized).toBe(false);
  expect("githubToken" in normalized).toBe(false);
  expect(normalized.provider).toBe("GITHUB");
  expect(normalized.intervalMinutes).toBe(15);
  expect(normalized.widgetBoardCount).toBe(5);
  expect(normalized.futureExtensionToggle).toEqual({ enabled: true, schemaVersion: 4 });

  // Verify provider-accurate labels for GITHUB (matches live ~/.freya/)
  expect(
    resolveVenireSyncStatusMeta({
      runState: "idle",
      provider: normalized.provider,
      githubRepo: normalized.githubRepo,
    }).title,
  ).toBe("GitHub 同步就绪");
  expect(
    resolveVenireSyncStatusMeta({
      runState: "syncing",
      provider: normalized.provider,
      githubRepo: normalized.githubRepo,
    }).title,
  ).toBe("正在同步 GitHub 快照");
  expect(
    resolveVenireSyncStatusMeta({
      runState: "success",
      provider: normalized.provider,
      githubRepo: normalized.githubRepo,
    }).title,
  ).toBe("GitHub 同步已完成");
  expect(
    resolveVenireSyncStatusMeta({
      runState: "error",
      provider: normalized.provider,
      githubRepo: normalized.githubRepo,
    }).title,
  ).toBe("GitHub 同步遇到错误");

  // Full three-way merge with unknown fields -> card formatters
  const base = {
    version: 2,
    timestamp: 1000,
    settings: { "appearance.themeMode": "dark", "unknown.keep": "v1" },
    curationFolders: [{ id: "cf1", name: "Fav" }],
    unknownTopExt: { keep: true, nested: { a: 1 } },
  };
  const local = {
    ...base,
    timestamp: 2000,
    settings: { ...base.settings, "unknown.localOnly": 7, apiKey: "secret-leak" },
    unknownTopExt: { keep: true, nested: { a: 1, b: 2 } },
    localPluginData: ["x"],
  };
  const remote = {
    ...base,
    timestamp: 2500,
    settings: { ...base.settings, "unknown.keep": "v2" },
    unknownTopExt: { keep: true, nested: { a: 1, c: 3 } },
    remotePluginData: { v: 9 },
  };

  const merged = mergeSyncSnapshotsCompat({
    base,
    local: stripSyncCredentials(local),
    remote,
    policy: normalized.conflictPolicy,
    nowMs: 3000,
  });

  expect(merged.direction).toBe("MERGE");
  expect(formatVenireSyncDirectionLabel(merged.direction)).toBe("双向合并");
  expect(formatVenireSyncTimestamp(normalized.lastTimestamp)).not.toBe("尚未同步");
  expect(merged.preservedUnknownKeys).toEqual([
    "localPluginData",
    "remotePluginData",
    "unknownTopExt",
  ]);
  expect(merged.merged.curationFolders).toEqual([{ id: "cf1", name: "Fav" }]);
  expect(merged.merged.unknownTopExt).toEqual({ keep: true, nested: { a: 1, b: 2, c: 3 } });
  const settings = merged.merged.settings as Record<string, unknown>;
  expect(settings["unknown.keep"]).toBe("v2");
  expect(settings["unknown.localOnly"]).toBe(7);
  expect("apiKey" in settings).toBe(false);

  expect(VENIRE_SYNC_POLICY_OPTIONS.map((o) => o.value)).toEqual([
    "MERGE_THREE_WAY",
    "PREFER_LOCAL",
    "PREFER_REMOTE",
  ]);
  expect(validateSingleFreyaDataRoot(FREYA_SHARED_PATHS.ptiloDb).valid).toBe(true);
});

test("R65-NSH58 #4: one-sided canonical domains under PREFER_LOCAL / PREFER_REMOTE / local deletion never throw", () => {
  const base = {
    version: 2,
    timestamp: 1000,
    settings: { "appearance.themeMode": "dark" },
    favoriteTags: ["orig"],
  };
  const localWithoutFav = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "dark" },
    searchPresets: [{ id: "p1" }],
    customExtLocal: { keep: 1 },
  };
  const remoteWithFav = {
    version: 2,
    timestamp: 2500,
    settings: { "appearance.themeMode": "dark" },
    favoriteTags: ["orig"],
    customExtRemote: { keep: 2 },
  };

  const preferLocal = mergeSyncSnapshotsCompat({
    base,
    local: localWithoutFav,
    remote: remoteWithFav,
    policy: "PREFER_LOCAL",
    nowMs: 3000,
  });
  expect(preferLocal.merged.favoriteTags).toBeUndefined();
  expect(preferLocal.merged.searchPresets).toEqual([{ id: "p1" }]);
  expect(preferLocal.merged.customExtLocal).toEqual({ keep: 1 });
  expect(preferLocal.merged.customExtRemote).toEqual({ keep: 2 });

  const preferRemote = mergeSyncSnapshotsCompat({
    base,
    local: localWithoutFav,
    remote: remoteWithFav,
    policy: "PREFER_REMOTE",
    nowMs: 3000,
  });
  expect(preferRemote.merged.favoriteTags).toEqual(["orig"]);
  expect(preferRemote.merged.searchPresets).toBeUndefined();
  expect(preferRemote.merged.customExtLocal).toEqual({ keep: 1 });
  expect(preferRemote.merged.customExtRemote).toEqual({ keep: 2 });

  const threeWayLocalDelete = mergeSyncSnapshotsCompat({
    base,
    local: localWithoutFav,
    remote: remoteWithFav,
    policy: "MERGE_THREE_WAY",
    nowMs: 3000,
  });
  expect(threeWayLocalDelete.merged.favoriteTags).toBeUndefined();
  expect(threeWayLocalDelete.merged.searchPresets).toEqual([{ id: "p1" }]);
});

test("R65-NSH58 #5: first-PUSH (remote=null) strips internal __* and cloudSync.* keys while preserving unknown extensions", () => {
  const local = {
    version: 2,
    timestamp: 1000,
    __ephemeralTop: "drop-me",
    settings: {
      "appearance.themeMode": "dark",
      "__internal_kv__": "drop-me",
      "cloudSync.syncIncludeSettings": "true",
      "future.unknownKey": "keep-me",
    },
    settingsUpdatedAt: {
      "appearance.themeMode": 1000,
      "__internal_kv__": 1000,
      "cloudSync.syncIncludeSettings": 1000,
    },
    futureTopExt: { nested: [1, 2, 3] },
  };

  const res = mergeSyncSnapshotsCompat({ local, remote: null, nowMs: 4000 });
  expect(res.direction).toBe("PUSH");
  expect("__ephemeralTop" in res.merged).toBe(false);
  const settings = res.merged.settings as Record<string, unknown>;
  expect(settings["appearance.themeMode"]).toBe("dark");
  expect(settings["future.unknownKey"]).toBe("keep-me");
  expect("__internal_kv__" in settings).toBe(false);
  expect("cloudSync.syncIncludeSettings" in settings).toBe(false);
  expect(res.merged.futureTopExt).toEqual({ nested: [1, 2, 3] });
  expect(res.preservedUnknownKeys).toEqual(["futureTopExt"]);
  expect(res.localChanged).toBe(3);
});

test("R65-NSH58 #6: path traversal rejected, config vault/enum normalized, and GitHub card formatters aligned", () => {
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya/../.venire-nsh").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("~/.freya/../.nsh-data").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya/projects/../../.other").valid).toBe(false);

  const normalized = normalizeSyncConfig({
    provider: "INVALID_PROVIDER",
    conflictPolicy: "INVALID_POLICY",
    githubUseCli: true,
    githubUseVault: true,
    extraFutureFlag: "keep",
  });
  expect(normalized.provider).toBe("NONE");
  expect(normalized.conflictPolicy).toBe("MERGE_THREE_WAY");
  expect(normalized.githubUseVault).toBe(true);
  expect(normalized.githubUseCli).toBe(false);
  expect(normalized.extraFutureFlag).toBe("keep");

  expect(clampVenireSyncInterval(5)).toBe(15);
  expect(clampVenireSyncInterval(999)).toBe(360);
  expect(clampVenireSyncInterval(Number.NaN)).toBe(60);

  expect(
    formatVenireSyncEndpointSummary({
      provider: "GITHUB",
      githubRepo: "owner/ptilo-sync",
      githubBranch: "main",
      githubFilePath: "ptilo-sync.json",
    }),
  ).toBe("owner/ptilo-sync (main) · ptilo-sync.json");
  expect(
    formatVenireSyncAccountSummary({
      provider: "GITHUB",
      githubUseCli: true,
      githubUseVault: false,
      hasGithubToken: true,
    }),
  ).toBe("认证：GitHub CLI（凭证已安全剥离）");
  expect(
    formatVenireSyncAccountSummary({
      provider: "WEBDAV",
      webDavUsername: "glow",
      hasWebDavPassword: false,
    }),
  ).toBe("账号：glow（未设置密码）");
});
