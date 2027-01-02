/**
 * Pure type definitions, canonical constants, and normalization/serialization
 * helpers extracted from `syncCompat.ts` (NSH-58).
 *
 * Zero `node:*` imports, zero side effects.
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

export interface SyncMergeResult {
  merged: Record<string, unknown>;
  direction: "NO_OP" | "PUSH" | "PULL" | "MERGE";
  localChanged: number;
  remoteChanged: number;
  conflictsResolved: number;
  preservedUnknownKeys: string[];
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

export const CANONICAL_DOMAIN_SET = new Set<string>(CANONICAL_SYNC_DOMAINS);

const PRIVATE_SYNC_EXACT_KEYS = new Set<string>([
  "ptiloaccount",
  "authorization",
  "sessionid",
  "syncsecrets",
  "syncconfig",
  "cookie",
  "cookies",
]);

const MAX_CREDENTIAL_SANITIZE_DEPTH = 128;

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

/**
 * Matches `vendor/ptilo/.../cloud_and_oauth/privacy.rs::private` and
 * `core/venire_sync_core/src/privacy.rs::is_private_sync_key` verbatim.
 */
export function isSensitiveSyncKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[-_]/g, "");
  if (normalized === "haswebdavpassword" || normalized === "hasgithubtoken") return false;
  return normalized.split(".").some(
    (k) =>
      PRIVATE_SYNC_EXACT_KEYS.has(k) ||
      k.endsWith("password") ||
      k.endsWith("passwd") ||
      k.endsWith("apikey") ||
      k.endsWith("secret") ||
      k.endsWith("secretvalue") ||
      k.endsWith("cookie") ||
      k.endsWith("cookies") ||
      (k.endsWith("token") && k !== "shapetoken"),
  );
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

/**
 * Recursively strips sensitive credentials from a sync payload without dropping unknown safe fields.
 * Also sanitizes embedded JSON strings (matching `privacy.rs`), re-encoding only when modified
 * so equality and content fingerprints remain unchanged.
 */
export function stripSyncCredentials<T>(value: T): T {
  const visit = (node: unknown, depth: number): { value: unknown; changed: boolean } => {
    if (depth > MAX_CREDENTIAL_SANITIZE_DEPTH) {
      return { value: null, changed: true };
    }
    if (Array.isArray(node)) {
      let changed = false;
      const out = node.map((item) => {
        const res = visit(item, depth + 1);
        if (res.changed) changed = true;
        return res.value;
      });
      return changed ? { value: out, changed: true } : { value: node, changed: false };
    }
    if (isPlainObject(node)) {
      const out: Record<string, unknown> = {};
      let changed = false;
      for (const [k, v] of Object.entries(node)) {
        if (isSensitiveSyncKey(k)) {
          changed = true;
          continue;
        }
        const res = visit(v, depth + 1);
        if (res.changed) changed = true;
        out[k] = res.value;
      }
      return changed ? { value: out, changed: true } : { value: node, changed: false };
    }
    if (typeof node === "string") {
      const trimmed = node.trimStart();
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        try {
          const parsed: unknown = JSON.parse(node);
          const res = visit(parsed, depth + 1);
          if (res.changed) {
            return { value: JSON.stringify(res.value), changed: true };
          }
        } catch {
          // Not valid JSON; leave untouched.
        }
      }
    }
    return { value: node, changed: false };
  };
  return visit(value, 0).value as T;
}

export function deepEqual(a: unknown, b: unknown): boolean {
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

export function cloneJson<T>(v: T): T {
  if (v === undefined) return undefined as unknown as T;
  return JSON.parse(JSON.stringify(v)) as T;
}

export function readTimestamp(snapshot: Record<string, unknown> | undefined): number {
  if (!snapshot) return 0;
  const t = snapshot.timestamp ?? snapshot.exportedAt;
  return typeof t === "number" && Number.isFinite(t) ? t : 0;
}

export function isEffectivelyEmpty(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  if (Array.isArray(val)) return val.length === 0;
  if (isPlainObject(val)) return Object.values(val).every(isEffectivelyEmpty);
  return false;
}
