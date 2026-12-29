/**
 * NSH-58: Original Flutter / ptilo-engine 100% compatible sync contract & pure three-way merge.
 *
 * Three compatibility invariants:
 * 1. Settings keys, types, defaults, and clamping match `vendor/ptilo/.../sync_config.rs` verbatim.
 * 2. Sync JSON payload schema matches v2 snapshot format AND preserves all unknown/future
 *    top-level and nested fields verbatim during bidirectional merge (no silent drops or throws).
 * 3. Single data root `~/.freya/` shared with Flutter (never a parallel NSH data directory).
 */

export type SyncProvider = "NONE" | "WEBDAV" | "GITHUB";
export type SyncConflictPolicy = "MERGE_THREE_WAY" | "PREFER_LOCAL" | "PREFER_REMOTE";

export const SYNC_INCLUDE_KEYS = [
  "syncIncludeSettings",
  "syncIncludeSearchPresets",
  "syncIncludeHistory",
  "syncIncludeWatchLater",
  "syncIncludeMutes",
  "syncIncludeCollections",
  "syncIncludeTagDictionary",
  "syncIncludeEmojiReactions",
] as const;

export type SyncIncludeKey = (typeof SYNC_INCLUDE_KEYS)[number];

/** Canonical sync config matching `local_extended/sync_config.rs::load_sync_config`. */
export interface CanonicalSyncConfig {
  provider: SyncProvider;
  webDavUrl: string;
  webDavRemotePath: string;
  webDavUsername: string;
  hasWebDavPassword: boolean;
  githubRepo: string;
  githubBranch: string;
  githubFilePath: string;
  githubUseCli: boolean;
  githubUseVault: boolean;
  hasGithubToken: boolean;
  conflictPolicy: SyncConflictPolicy;
  autoEnabled: boolean;
  intervalMinutes: number;
  includeDownloadsInZip: boolean;
  includeAccount: boolean;
  includeWidgetLayouts: boolean;
  syncIncludeSettings: boolean;
  syncIncludeSearchPresets: boolean;
  syncIncludeHistory: boolean;
  syncIncludeWatchLater: boolean;
  syncIncludeMutes: boolean;
  syncIncludeCollections: boolean;
  syncIncludeTagDictionary: boolean;
  syncIncludeEmojiReactions: boolean;
  lastTimestamp: number;
  lastSummary: string;
  widgetBoardCount: number;
  [extra: string]: unknown;
}

export const DEFAULT_CANONICAL_SYNC_CONFIG: Readonly<CanonicalSyncConfig> = Object.freeze({
  provider: "NONE",
  webDavUrl: "",
  webDavRemotePath: "/Ptilo/ptilo-sync.json",
  webDavUsername: "",
  hasWebDavPassword: false,
  githubRepo: "",
  githubBranch: "main",
  githubFilePath: "ptilo-sync.json",
  githubUseCli: false,
  githubUseVault: false,
  hasGithubToken: false,
  conflictPolicy: "MERGE_THREE_WAY",
  autoEnabled: false,
  intervalMinutes: 60,
  includeDownloadsInZip: false,
  includeAccount: false,
  includeWidgetLayouts: true,
  syncIncludeSettings: true,
  syncIncludeSearchPresets: true,
  syncIncludeHistory: true,
  syncIncludeWatchLater: true,
  syncIncludeMutes: true,
  syncIncludeCollections: true,
  syncIncludeTagDictionary: true,
  syncIncludeEmojiReactions: true,
  lastTimestamp: 0,
  lastSummary: "",
  widgetBoardCount: 0,
});

/** Exact 22+ canonical domain keys from `cloud_and_oauth.rs::merge_sync_snapshots` & `sync_snapshot.rs`. */
export const CANONICAL_SYNC_DOMAINS = [
  "searchPresets",
  "searchHistory",
  "favoriteTags",
  "history",
  "watchLater",
  "mutes",
  "collections",
  "curationFolders",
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

export const CANONICAL_SYNC_META_KEYS = new Set<string>([
  "version",
  "timestamp",
  "exportedAt",
  "settings",
  "settingsUpdatedAt",
  "settingsJson",
  "widgetBoards",
  "widgetBoardsUpdatedAt",
]);

const CANONICAL_DOMAIN_SET = new Set<string>(CANONICAL_SYNC_DOMAINS);

const SENSITIVE_KEY_PATTERNS = [
  "password",
  "passwd",
  "token",
  "secret",
  "apikey",
  "api_key",
  "cookie",
  "authorization",
  "refreshtoken",
  "accesstoken",
];

/** Canonical single Freya data root relative to user home. */
export const FREYA_CANONICAL_ROOT_NAME = ".freya";

export const FREYA_SHARED_PATHS = Object.freeze({
  root: "~/.freya",
  manifest: "~/.freya/manifest.json",
  ptiloDb: "~/.freya/projects/ptilo/database/ptilo_rust.db",
  rossiDir: "~/.freya/projects/rossi",
  downloadRoots: "~/.freya/shared/metadata/download_roots.json",
  modelsManifest: "~/.freya/shared/models/manifest.json",
});

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isSensitiveSyncKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (lower === "haswebdavpassword" || lower === "hasgithubtoken") return false;
  return SENSITIVE_KEY_PATTERNS.some((pat) => lower.includes(pat));
}

export function isInternalSyncKey(key: string): boolean {
  return key.startsWith("__");
}

export function clampSyncIntervalMinutes(minutes: unknown): number {
  const n = typeof minutes === "number" && Number.isFinite(minutes) ? Math.trunc(minutes) : 60;
  return Math.max(15, Math.min(360, n));
}

/** Returns the exact `cloudSync.<key>` KV mirror name used by original `sync_config.rs`. */
export function syncIncludeKvKey(key: SyncIncludeKey): string {
  return `cloudSync.${key}`;
}

/**
 * Normalizes a raw sync config while preserving any unknown/future config keys verbatim
 * and stripping secret values (`webDavPassword`, `githubToken`).
 */
const VALID_SYNC_PROVIDERS = new Set<string>(["NONE", "WEBDAV", "GITHUB"]);
const VALID_CONFLICT_POLICIES = new Set<string>([
  "MERGE_THREE_WAY",
  "PREFER_LOCAL",
  "PREFER_REMOTE",
]);

export function normalizeSyncConfig(
  raw: Record<string, unknown> | null | undefined,
  options: { readonly widgetBoardCount?: number; readonly hasWebDavPassword?: boolean; readonly hasGithubToken?: boolean } = {},
): CanonicalSyncConfig {
  const base: Record<string, unknown> = { ...DEFAULT_CANONICAL_SYNC_CONFIG };
  if (raw) {
    for (const [k, v] of Object.entries(raw)) {
      if (k === "webDavPassword" || k === "githubToken") continue;
      if (k === "hasWebDavPassword" || k === "hasGithubToken") continue;
      if (k === "intervalMinutes") {
        base[k] = clampSyncIntervalMinutes(v);
      } else {
        base[k] = v;
      }
    }
  }
  if (typeof base.provider !== "string" || !VALID_SYNC_PROVIDERS.has(base.provider)) {
    base.provider = DEFAULT_CANONICAL_SYNC_CONFIG.provider;
  }
  if (
    typeof base.conflictPolicy !== "string" ||
    !VALID_CONFLICT_POLICIES.has(base.conflictPolicy)
  ) {
    base.conflictPolicy = DEFAULT_CANONICAL_SYNC_CONFIG.conflictPolicy;
  }
  base.intervalMinutes = clampSyncIntervalMinutes(base.intervalMinutes);
  base.widgetBoardCount = options.widgetBoardCount ?? (typeof base.widgetBoardCount === "number" ? base.widgetBoardCount : 0);
  base.hasWebDavPassword = options.hasWebDavPassword ?? Boolean(raw?.hasWebDavPassword);
  base.hasGithubToken = options.hasGithubToken ?? Boolean(raw?.hasGithubToken);
  for (const k of SYNC_INCLUDE_KEYS) {
    if (typeof base[k] !== "boolean") {
      base[k] = DEFAULT_CANONICAL_SYNC_CONFIG[k];
    }
  }
  if (typeof base.githubUseCli !== "boolean") {
    base.githubUseCli = DEFAULT_CANONICAL_SYNC_CONFIG.githubUseCli;
  }
  if (typeof base.githubUseVault !== "boolean") {
    base.githubUseVault = DEFAULT_CANONICAL_SYNC_CONFIG.githubUseVault;
  }
  // Match sync_config.rs: enabling githubUseVault disables githubUseCli.
  if (base.githubUseVault === true) {
    base.githubUseCli = false;
  }
  return base as CanonicalSyncConfig;
}

/** Recursively strips sensitive credentials from a sync payload without dropping unknown safe fields. */
export function stripSyncCredentials<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripSyncCredentials(item)) as unknown as T;
  }
  if (!isPlainObject(value)) {
    return value;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (isSensitiveSyncKey(k)) continue;
    out[k] = stripSyncCredentials(v);
  }
  return out as T;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}

function cloneJson<T>(v: T): T {
  if (v === undefined) return undefined as unknown as T;
  return JSON.parse(JSON.stringify(v)) as T;
}

function readTimestamp(snapshot: Record<string, unknown> | undefined): number {
  if (!snapshot) return 0;
  const t = snapshot.timestamp ?? snapshot.exportedAt;
  return typeof t === "number" && Number.isFinite(t) ? t : 0;
}

function isEffectivelyEmpty(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  if (Array.isArray(val)) return val.length === 0;
  if (isPlainObject(val)) return Object.values(val).every(isEffectivelyEmpty);
  return false;
}

/**
 * Forward-compatible deep three-way merge for unknown/extension JSON values.
 * Preserves disjoint keys from both local and remote objects without dropping anything.
 */
function mergeUnknownValueThreeWay(
  base: unknown,
  local: unknown,
  remote: unknown,
  policy: SyncConflictPolicy,
  remoteWinsTie: boolean,
): { value: unknown; localChanged: number; remoteChanged: number; conflicts: number } {
  if (deepEqual(local, remote)) {
    return { value: cloneJson(local), localChanged: 0, remoteChanged: 0, conflicts: 0 };
  }
  if (policy === "PREFER_LOCAL") {
    return { value: cloneJson(local), localChanged: 1, remoteChanged: 0, conflicts: 1 };
  }
  if (policy === "PREFER_REMOTE") {
    return { value: cloneJson(remote), localChanged: 0, remoteChanged: 1, conflicts: 1 };
  }
  if (deepEqual(local, base)) {
    return { value: cloneJson(remote), localChanged: 0, remoteChanged: 1, conflicts: 0 };
  }
  if (deepEqual(remote, base)) {
    return { value: cloneJson(local), localChanged: 1, remoteChanged: 0, conflicts: 0 };
  }
  if (isPlainObject(local) && isPlainObject(remote)) {
    const baseObj = isPlainObject(base) ? base : {};
    const keys = new Set([...Object.keys(baseObj), ...Object.keys(local), ...Object.keys(remote)]);
    const out: Record<string, unknown> = {};
    let lc = 0;
    let rc = 0;
    let cf = 0;
    for (const k of keys) {
      if (isSensitiveSyncKey(k) || isInternalSyncKey(k)) continue;
      const hasL = Object.prototype.hasOwnProperty.call(local, k);
      const hasR = Object.prototype.hasOwnProperty.call(remote, k);
      const hasB = Object.prototype.hasOwnProperty.call(baseObj, k);
      if (hasL && !hasR) {
        if (hasB && deepEqual(local[k], baseObj[k])) {
          // Deleted remotely while unchanged locally
          rc += 1;
        } else {
          out[k] = cloneJson(local[k]);
          lc += 1;
        }
      } else if (!hasL && hasR) {
        if (hasB && deepEqual(remote[k], baseObj[k])) {
          // Deleted locally while unchanged remotely
          lc += 1;
        } else {
          out[k] = cloneJson(remote[k]);
          rc += 1;
        }
      } else if (hasL && hasR) {
        const sub = mergeUnknownValueThreeWay(baseObj[k], local[k], remote[k], policy, remoteWinsTie);
        out[k] = sub.value;
        lc += sub.localChanged;
        rc += sub.remoteChanged;
        cf += sub.conflicts;
      }
    }
    return { value: out, localChanged: lc, remoteChanged: rc, conflicts: cf };
  }
  return remoteWinsTie
    ? { value: cloneJson(remote), localChanged: 0, remoteChanged: 1, conflicts: 1 }
    : { value: cloneJson(local), localChanged: 1, remoteChanged: 0, conflicts: 1 };
}

export interface SyncMergeResult {
  merged: Record<string, unknown>;
  direction: "NO_OP" | "PUSH" | "PULL" | "MERGE";
  localChanged: number;
  remoteChanged: number;
  conflictsResolved: number;
  preservedUnknownKeys: string[];
}

/**
 * Pure three-way merge for Venire/Ptilo v2 sync snapshots.
 *
 * Unlike strict schema decoders that drop unknown keys, this preserves ALL extra
 * unknown top-level keys and unknown nested keys inside `settings` and extension
 * objects across bidirectional merges, while still stripping credentials and
 * honoring the anti-clobber guard when remote omits domains/settings.
 */
export function mergeSyncSnapshotsCompat(params: {
  base?: Record<string, unknown> | null;
  local: Record<string, unknown>;
  remote?: Record<string, unknown> | null;
  policy?: SyncConflictPolicy;
  nowMs?: number;
}): SyncMergeResult {
  const { base = null, local, remote = null, policy = "MERGE_THREE_WAY", nowMs = Date.now() } = params;
  const cleanLocal = stripSyncCredentials(local);

  if (!remote) {
    const sanitizedTop: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(cleanLocal)) {
      if (isInternalSyncKey(k) || isSensitiveSyncKey(k)) continue;
      if (k === "settings" && isPlainObject(v)) {
        const cleanSettings: Record<string, unknown> = {};
        for (const [sk, sv] of Object.entries(v)) {
          if (isInternalSyncKey(sk) || sk.startsWith("cloudSync.") || isSensitiveSyncKey(sk)) {
            continue;
          }
          cleanSettings[sk] = cloneJson(sv);
        }
        sanitizedTop.settings = cleanSettings;
      } else if (k === "settingsUpdatedAt" && isPlainObject(v)) {
        const cleanTs: Record<string, unknown> = {};
        for (const [sk, sv] of Object.entries(v)) {
          if (isInternalSyncKey(sk) || sk.startsWith("cloudSync.") || isSensitiveSyncKey(sk)) {
            continue;
          }
          cleanTs[sk] = sv;
        }
        if (Object.keys(cleanTs).length > 0) {
          sanitizedTop.settingsUpdatedAt = cleanTs;
        }
      } else {
        sanitizedTop[k] = cloneJson(v);
      }
    }
    const unknownKeys = Object.keys(sanitizedTop).filter(
      (k) => !CANONICAL_SYNC_META_KEYS.has(k) && !CANONICAL_DOMAIN_SET.has(k),
    );
    const settingsCount = isPlainObject(sanitizedTop.settings)
      ? Object.keys(sanitizedTop.settings).length
      : 0;
    return {
      merged: {
        ...sanitizedTop,
        version: 2,
        timestamp: nowMs,
      },
      direction: "PUSH",
      localChanged: settingsCount + unknownKeys.length,
      remoteChanged: 0,
      conflictsResolved: 0,
      preservedUnknownKeys: unknownKeys.sort(),
    };
  }

  const cleanBase = base ? stripSyncCredentials(base) : {};
  const cleanRemote = stripSyncCredentials(remote);
  const localTs = readTimestamp(cleanLocal);
  const remoteTs = readTimestamp(cleanRemote);
  const remoteWinsTie = remoteTs > localTs;

  const baseSettings = isPlainObject(cleanBase.settings) ? cleanBase.settings : {};
  const localSettings = isPlainObject(cleanLocal.settings) ? cleanLocal.settings : {};
  const remoteSettings = isPlainObject(cleanRemote.settings) ? cleanRemote.settings : {};
  const localSettingsTs = isPlainObject(cleanLocal.settingsUpdatedAt) ? cleanLocal.settingsUpdatedAt : {};
  const remoteSettingsTs = isPlainObject(cleanRemote.settingsUpdatedAt) ? cleanRemote.settingsUpdatedAt : {};
  const remoteSettingsEmpty = Object.keys(remoteSettings).length === 0;

  let localChanged = 0;
  let remoteChanged = 0;
  let conflictsResolved = 0;

  // 1. Merge `settings` (preserving unknown/future setting keys verbatim)
  const mergedSettings: Record<string, unknown> = {};
  const mergedSettingsTs: Record<string, number> = {};
  const settingKeys = new Set([
    ...Object.keys(baseSettings),
    ...Object.keys(localSettings),
    ...Object.keys(remoteSettings),
  ]);

  for (const key of Array.from(settingKeys).sort()) {
    if (isInternalSyncKey(key) || key.startsWith("cloudSync.") || isSensitiveSyncKey(key)) continue;
    const hasL = Object.prototype.hasOwnProperty.call(localSettings, key);
    const hasR = Object.prototype.hasOwnProperty.call(remoteSettings, key);
    const hasB = Object.prototype.hasOwnProperty.call(baseSettings, key);
    const lv = hasL ? localSettings[key] : undefined;
    const rv = hasR ? remoteSettings[key] : undefined;
    const bv = hasB ? baseSettings[key] : undefined;
    const lKeyTs = typeof localSettingsTs[key] === "number" ? (localSettingsTs[key] as number) : localTs;
    const rKeyTs = typeof remoteSettingsTs[key] === "number" ? (remoteSettingsTs[key] as number) : remoteTs;

    if (hasL === hasR && deepEqual(lv, rv)) {
      if (hasL) {
        mergedSettings[key] = cloneJson(lv);
        const ts = Math.max(lKeyTs, rKeyTs);
        if (ts > 0) mergedSettingsTs[key] = ts;
      }
      continue;
    }

    if (policy === "PREFER_LOCAL") {
      localChanged += 1;
      conflictsResolved += 1;
      if (hasL) {
        mergedSettings[key] = cloneJson(lv);
        if (lKeyTs > 0) mergedSettingsTs[key] = lKeyTs;
      }
    } else if (policy === "PREFER_REMOTE") {
      remoteChanged += 1;
      conflictsResolved += 1;
      if (hasR) {
        mergedSettings[key] = cloneJson(rv);
        if (rKeyTs > 0) mergedSettingsTs[key] = rKeyTs;
      }
    } else {
      if (remoteSettingsEmpty && hasL) {
        // Anti-clobber guard: empty remote settings never wipe local settings
        localChanged += 1;
        mergedSettings[key] = cloneJson(lv);
        if (lKeyTs > 0) mergedSettingsTs[key] = lKeyTs;
      } else if (hasL === hasB && deepEqual(lv, bv)) {
        remoteChanged += 1;
        if (hasR) {
          mergedSettings[key] = cloneJson(rv);
          if (rKeyTs > 0) mergedSettingsTs[key] = rKeyTs;
        }
      } else if (hasR === hasB && deepEqual(rv, bv)) {
        localChanged += 1;
        if (hasL) {
          mergedSettings[key] = cloneJson(lv);
          if (lKeyTs > 0) mergedSettingsTs[key] = lKeyTs;
        }
      } else {
        conflictsResolved += 1;
        if (hasL && hasR) {
          if (rKeyTs > lKeyTs) {
            remoteChanged += 1;
            mergedSettings[key] = cloneJson(rv);
            if (rKeyTs > 0) mergedSettingsTs[key] = rKeyTs;
          } else {
            localChanged += 1;
            mergedSettings[key] = cloneJson(lv);
            if (lKeyTs > 0) mergedSettingsTs[key] = lKeyTs;
          }
        } else if (hasL) {
          localChanged += 1;
          mergedSettings[key] = cloneJson(lv);
          if (lKeyTs > 0) mergedSettingsTs[key] = lKeyTs;
        } else if (hasR) {
          remoteChanged += 1;
          mergedSettings[key] = cloneJson(rv);
          if (rKeyTs > 0) mergedSettingsTs[key] = rKeyTs;
        }
      }
    }
  }

  const merged: Record<string, unknown> = {
    version: 2,
    timestamp: nowMs,
    settings: mergedSettings,
  };
  if (Object.keys(mergedSettingsTs).length > 0) {
    merged.settingsUpdatedAt = mergedSettingsTs;
  }

  // 2. Merge widgetBoards & canonical domains with anti-clobber guard
  const domainKeys = ["widgetBoards", ...CANONICAL_SYNC_DOMAINS];
  for (const domain of domainKeys) {
    const hasL = Object.prototype.hasOwnProperty.call(cleanLocal, domain);
    const hasR = Object.prototype.hasOwnProperty.call(cleanRemote, domain);
    const hasB = Object.prototype.hasOwnProperty.call(cleanBase, domain);
    if (!hasL && !hasR) continue;
    const lv = cleanLocal[domain];
    const rv = cleanRemote[domain];
    const bv = cleanBase[domain];
    if (hasL && hasR && deepEqual(lv, rv)) {
      merged[domain] = cloneJson(lv);
      continue;
    }
    if (policy === "MERGE_THREE_WAY" && !hasR && hasL) {
      merged[domain] = cloneJson(lv);
      if (!isEffectivelyEmpty(lv)) localChanged += 1;
      continue;
    }
    const sub = mergeUnknownValueThreeWay(hasB ? bv : undefined, lv, rv, policy, remoteWinsTie);
    if (sub.value !== undefined) {
      merged[domain] = sub.value;
    }
    localChanged += sub.localChanged;
    remoteChanged += sub.remoteChanged;
    conflictsResolved += sub.conflicts;
  }

  // 3. Preserve widgetBoardsUpdatedAt if present
  const localWbTs = typeof cleanLocal.widgetBoardsUpdatedAt === "number" ? cleanLocal.widgetBoardsUpdatedAt : 0;
  const remoteWbTs = typeof cleanRemote.widgetBoardsUpdatedAt === "number" ? cleanRemote.widgetBoardsUpdatedAt : 0;
  const maxWbTs = Math.max(localWbTs, remoteWbTs);
  if (maxWbTs > 0 && merged.widgetBoards !== undefined) {
    merged.widgetBoardsUpdatedAt = maxWbTs;
  }

  // 4. Preserve ALL extra unknown top-level fields verbatim (forward compatibility!)
  const preservedUnknownKeys: string[] = [];
  const allTopKeys = new Set([
    ...Object.keys(cleanBase),
    ...Object.keys(cleanLocal),
    ...Object.keys(cleanRemote),
  ]);
  for (const key of Array.from(allTopKeys).sort()) {
    if (CANONICAL_SYNC_META_KEYS.has(key) || CANONICAL_DOMAIN_SET.has(key)) continue;
    if (isInternalSyncKey(key) || isSensitiveSyncKey(key)) continue;

    const hasL = Object.prototype.hasOwnProperty.call(cleanLocal, key);
    const hasR = Object.prototype.hasOwnProperty.call(cleanRemote, key);
    const hasB = Object.prototype.hasOwnProperty.call(cleanBase, key);
    const lv = hasL ? cleanLocal[key] : undefined;
    const rv = hasR ? cleanRemote[key] : undefined;
    const bv = hasB ? cleanBase[key] : undefined;

    if (hasL && hasR) {
      const sub = mergeUnknownValueThreeWay(bv, lv, rv, policy, remoteWinsTie);
      merged[key] = sub.value;
      localChanged += sub.localChanged;
      remoteChanged += sub.remoteChanged;
      conflictsResolved += sub.conflicts;
      preservedUnknownKeys.push(key);
    } else if (hasL && !hasR) {
      if (hasB && deepEqual(lv, bv) && policy === "MERGE_THREE_WAY") {
        // Explicit remote deletion of a previously synced extension key
        remoteChanged += 1;
      } else {
        merged[key] = cloneJson(lv);
        localChanged += 1;
        preservedUnknownKeys.push(key);
      }
    } else if (!hasL && hasR) {
      if (hasB && deepEqual(rv, bv) && policy === "MERGE_THREE_WAY") {
        // Explicit local deletion of a previously synced extension key
        localChanged += 1;
      } else {
        merged[key] = cloneJson(rv);
        remoteChanged += 1;
        preservedUnknownKeys.push(key);
      }
    }
  }

  const direction: SyncMergeResult["direction"] =
    localChanged === 0 && remoteChanged === 0
      ? "NO_OP"
      : localChanged > 0 && remoteChanged === 0
        ? "PUSH"
        : localChanged === 0 && remoteChanged > 0
          ? "PULL"
          : "MERGE";

  return {
    merged,
    direction,
    localChanged,
    remoteChanged,
    conflictsResolved,
    preservedUnknownKeys,
  };
}

/**
 * Validates that a resolved storage path points to the single canonical `~/.freya/`
 * directory (never a parallel NSH-only data directory).
 */
export function validateSingleFreyaDataRoot(resolvedPath: string): {
  valid: boolean;
  reason?: string;
} {
  const normalized = resolvedPath.trim().replace(/\\/g, "/").replace(/\/+$/, "");
  if (!normalized) {
    return { valid: false, reason: "empty data root path" };
  }
  if (normalized.split("/").includes("..")) {
    return {
      valid: false,
      reason: `path traversal is not allowed outside canonical ~/.freya/ root: ${resolvedPath}`,
    };
  }
  if (normalized === "~/.freya" || normalized.endsWith("/.freya")) {
    return { valid: true };
  }
  if (normalized.includes("/.freya/") || normalized.startsWith("~/.freya/")) {
    return { valid: true };
  }
  return {
    valid: false,
    reason: `path must reside under canonical ~/.freya/ root, got: ${resolvedPath}`,
  };
}
