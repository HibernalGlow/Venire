/**
 * NSH-58 Unit Tests:
 * 1. Canonical sync settings keys, types, defaults, and clamping match original Flutter / `sync_config.rs`.
 * 2. Sync JSON payload merge preserves ALL extra unknown top-level & nested fields bidirectionally.
 * 3. Single `~/.freya/` data root validation rejects parallel NSH directories.
 */

import { expect, test } from "nsh/test";
import {
  CANONICAL_SYNC_DOMAINS,
  DEFAULT_CANONICAL_SYNC_CONFIG,
  FREYA_SHARED_PATHS,
  SYNC_INCLUDE_KEYS,
  clampSyncIntervalMinutes,
  mergeSyncSnapshotsCompat,
  normalizeSyncConfig,
  stripSyncCredentials,
  syncIncludeKvKey,
  validateSingleFreyaDataRoot,
} from "./src/syncCompat";

test("NSH-58 #1: canonical sync settings keys, defaults, and interval clamping match original sync_config.rs", () => {
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.provider).toBe("NONE");
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.webDavRemotePath).toBe("/Ptilo/ptilo-sync.json");
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.githubBranch).toBe("main");
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.githubFilePath).toBe("ptilo-sync.json");
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.githubUseCli).toBe(false);
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.githubUseVault).toBe(false);
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.conflictPolicy).toBe("MERGE_THREE_WAY");
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.autoEnabled).toBe(false);
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.intervalMinutes).toBe(60);
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.includeWidgetLayouts).toBe(true);
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.includeAccount).toBe(false);
  expect(DEFAULT_CANONICAL_SYNC_CONFIG.includeDownloadsInZip).toBe(false);

  // All 28 live keys present in ~/.freya/projects/ptilo/database/ptilo_rust.db `__sync_config__`
  const expectedLiveKeys = [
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
  ];
  expect(Object.keys(DEFAULT_CANONICAL_SYNC_CONFIG).sort()).toEqual(expectedLiveKeys);

  expect(SYNC_INCLUDE_KEYS.length).toBe(8);
  for (const k of SYNC_INCLUDE_KEYS) {
    expect(DEFAULT_CANONICAL_SYNC_CONFIG[k]).toBe(true);
    expect(syncIncludeKvKey(k)).toBe(`cloudSync.${k}`);
  }

  expect(clampSyncIntervalMinutes(1)).toBe(15);
  expect(clampSyncIntervalMinutes(60)).toBe(60);
  expect(clampSyncIntervalMinutes(999)).toBe(360);
  expect(clampSyncIntervalMinutes(undefined)).toBe(60);

  const normalized = normalizeSyncConfig(
    {
      provider: "WEBDAV",
      webDavUrl: "https://dav.example.com/dav/",
      webDavPassword: "super-secret-password",
      githubToken: "ghp_secret",
      githubUseCli: true,
      githubUseVault: false,
      intervalMinutes: 5,
      futureCustomSyncOption: { enabled: true, mode: "turbo" },
    },
    { widgetBoardCount: 3, hasWebDavPassword: true, hasGithubToken: false },
  );

  expect(normalized.intervalMinutes).toBe(15);
  expect(normalized.widgetBoardCount).toBe(3);
  expect(normalized.hasWebDavPassword).toBe(true);
  expect(normalized.hasGithubToken).toBe(false);
  expect(normalized.githubUseCli).toBe(true);
  expect(normalized.githubUseVault).toBe(false);
  expect("webDavPassword" in normalized).toBe(false);
  expect("githubToken" in normalized).toBe(false);
  // Unknown config field preserved verbatim
  expect(normalized.futureCustomSyncOption).toEqual({ enabled: true, mode: "turbo" });
});

test("NSH-58 #2a: original v2 payload merges cleanly across canonical settings and domains", () => {
  expect(CANONICAL_SYNC_DOMAINS.length).toBe(23);

  const base = {
    version: 2,
    timestamp: 1000,
    settings: { "appearance.themeMode": "dark", "browsing.safeMode": "true" },
    settingsUpdatedAt: { "appearance.themeMode": 1000, "browsing.safeMode": 1000 },
    searchPresets: [{ id: "p1", query: "landscape" }],
  };
  const local = {
    ...base,
    timestamp: 2000,
    settings: { "appearance.themeMode": "light", "browsing.safeMode": "true" },
    settingsUpdatedAt: { "appearance.themeMode": 2000, "browsing.safeMode": 1000 },
  };
  const remote = {
    ...base,
    timestamp: 2500,
    settings: { "appearance.themeMode": "dark", "browsing.safeMode": "false" },
    settingsUpdatedAt: { "appearance.themeMode": 1000, "browsing.safeMode": 2500 },
    favoriteTags: ["anime", "watercolor"],
  };

  const res = mergeSyncSnapshotsCompat({ base, local, remote, nowMs: 3000 });
  expect(res.direction).toBe("MERGE");
  expect((res.merged.settings as Record<string, unknown>)["appearance.themeMode"]).toBe("light");
  expect((res.merged.settings as Record<string, unknown>)["browsing.safeMode"]).toBe("false");
  expect(res.merged.favoriteTags).toEqual(["anime", "watercolor"]);
  expect(res.merged.searchPresets).toEqual([{ id: "p1", query: "landscape" }]);
});

test("NSH-58 #2b: bidirectional merge preserves extra unknown top-level and nested fields without loss", () => {
  const base = {
    version: 2,
    timestamp: 1000,
    settings: {
      "appearance.themeMode": "dark",
      "future.unknownSettingKey": "v1",
    },
    flutterPluginExt: {
      keepA: true,
      nested: { x: 1, y: 2 },
    },
  };
  const local = {
    version: 2,
    timestamp: 2000,
    settings: {
      "appearance.themeMode": "dark",
      "future.unknownSettingKey": "v1",
      "localOnly.newSetting": 42,
    },
    flutterPluginExt: {
      keepA: true,
      localAdded: "hello",
      nested: { x: 10, y: 2 },
    },
    nshExperimentalField: { beta: true, version: 3 },
  };
  const remote = {
    version: 2,
    timestamp: 2500,
    settings: {
      "appearance.themeMode": "dark",
      "future.unknownSettingKey": "v2",
    },
    flutterPluginExt: {
      keepA: true,
      remoteAdded: "world",
      nested: { x: 1, y: 20 },
    },
    futureFlutterV9Payload: [{ id: "f1", tags: ["compat"] }],
  };

  const res = mergeSyncSnapshotsCompat({ base, local, remote, nowMs: 3000 });

  expect(res.direction).toBe("MERGE");
  // Unknown nested settings preserved
  const settings = res.merged.settings as Record<string, unknown>;
  expect(settings["future.unknownSettingKey"]).toBe("v2");
  expect(settings["localOnly.newSetting"]).toBe(42);
  // Disjoint unknown top-level fields from BOTH sides preserved
  expect(res.merged.nshExperimentalField).toEqual({ beta: true, version: 3 });
  expect(res.merged.futureFlutterV9Payload).toEqual([{ id: "f1", tags: ["compat"] }]);
  // Nested object deep-merge preserved disjoint keys on BOTH sides
  expect(res.merged.flutterPluginExt).toEqual({
    keepA: true,
    localAdded: "hello",
    remoteAdded: "world",
    nested: { x: 10, y: 20 },
  });
  expect(res.preservedUnknownKeys).toEqual([
    "flutterPluginExt",
    "futureFlutterV9Payload",
    "nshExperimentalField",
  ]);
});

test("NSH-58 #2c: anti-clobber guard & credential stripping preserve unknown fields safely", () => {
  const local = {
    version: 2,
    timestamp: 2000,
    settings: { "appearance.themeMode": "dark", webDavPassword: "leak-me" },
    customExt: { safe: "ok", apiToken: "drop-me" },
  };
  const remote = {
    version: 2,
    timestamp: 1500,
    settings: {}, // legacy peer with settings sync disabled
  };

  const stripped = stripSyncCredentials(local);
  expect("webDavPassword" in (stripped.settings as Record<string, unknown>)).toBe(false);
  expect("apiToken" in (stripped.customExt as Record<string, unknown>)).toBe(false);

  const res = mergeSyncSnapshotsCompat({ local, remote, nowMs: 3000 });
  expect((res.merged.settings as Record<string, unknown>)["appearance.themeMode"]).toBe("dark");
  expect((res.merged.settings as Record<string, unknown>).webDavPassword).toBeUndefined();
  expect(res.merged.customExt).toEqual({ safe: "ok" });
});

test("NSH-58 #3: single ~/.freya/ data root validator accepts canonical paths and rejects parallel dirs", () => {
  expect(validateSingleFreyaDataRoot(FREYA_SHARED_PATHS.root).valid).toBe(true);
  expect(validateSingleFreyaDataRoot(FREYA_SHARED_PATHS.ptiloDb).valid).toBe(true);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya").valid).toBe(true);
  expect(validateSingleFreyaDataRoot("/Users/glow/.freya/projects/ptilo").valid).toBe(true);

  expect(validateSingleFreyaDataRoot("/Users/glow/.venire-nsh").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("/Users/glow/.nsh-data").valid).toBe(false);
  expect(validateSingleFreyaDataRoot("").valid).toBe(false);
});
