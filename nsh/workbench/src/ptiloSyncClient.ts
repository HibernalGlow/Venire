/**
 * Thin `nshm` RPC client for `venire_sync_core` WebDAV & backup sync (`NSH-48` / `NSH-58`).
 *
 * Bridges directly to Rust `PtiloSyncFacade` (`sync.status`, `sync.test`, `sync.now`,
 * `sync.config.save`) with single `~/.freya/` data root semantics, canonical
 * `sync_config.rs` field parity, zero TSX-side credential storage, and zero parallel
 * TS sync state machine.
 */

import { PtiloSyncFacade } from "venire-ptilo-native";
import type { PtiloSyncSettingsPaneProps } from "../../packages/venire-ui/src/components/settings/ptilo_sync_settings_pane";
import { unwrapStorageEnvelope } from "./downloadStorageAdapter";
import {
  DEFAULT_CANONICAL_SYNC_CONFIG,
  clampSyncIntervalMinutes,
  isPlainObject,
  isSensitiveSyncKey,
} from "./syncCompatHelpers";
import type { SyncConflictPolicy, SyncProvider } from "./syncCompatHelpers";

export type SyncPaneProvider = "local" | "webdav" | "s3";

export interface SyncFacadeTransport {
  readonly syncStatus?: () => Promise<string>;
  readonly syncTest?: (paramsJson: string) => Promise<string>;
  readonly syncNow?: (paramsJson: string) => Promise<string>;
  readonly syncConfigSave?: (paramsJson: string) => Promise<string>;
}

export interface LiveSyncStatusSnapshot {
  readonly connected: boolean;
  readonly provider: SyncPaneProvider;
  readonly canonicalProvider: SyncProvider;
  readonly conflictPolicy: SyncConflictPolicy;
  readonly autoSync: boolean;
  readonly intervalMinutes: number;
  readonly remotePath: string;
  readonly statusText: string;
  readonly lastSyncedAt: number | null;
  readonly lastSummary: string;
  readonly error: string | null;
  readonly canRetry: boolean;
  readonly extraFields?: Record<string, unknown>;
}

export const EMPTY_SYNC_STATUS_SNAPSHOT: LiveSyncStatusSnapshot = {
  connected: false,
  provider: "webdav",
  canonicalProvider: DEFAULT_CANONICAL_SYNC_CONFIG.provider,
  conflictPolicy: DEFAULT_CANONICAL_SYNC_CONFIG.conflictPolicy,
  autoSync: DEFAULT_CANONICAL_SYNC_CONFIG.autoEnabled,
  intervalMinutes: DEFAULT_CANONICAL_SYNC_CONFIG.intervalMinutes,
  remotePath: DEFAULT_CANONICAL_SYNC_CONFIG.webDavRemotePath,
  statusText: "管理跨设备配置同步、导入与导出",
  lastSyncedAt: null,
  lastSummary: "",
  error: null,
  canRetry: false,
};

const KNOWN_SYNC_STATUS_KEYS = new Set<string>([
  "config",
  "provider",
  "conflictPolicy",
  "autoEnabled",
  "autoSync",
  "enabled",
  "intervalMinutes",
  "webDavRemotePath",
  "remotePath",
  "webDavUrl",
  "webdavBaseUrl",
  "lastTimestamp",
  "lastSyncedAt",
  "lastSyncAt",
  "lastSummary",
  "lastError",
  "error",
  "statusText",
]);

const VALID_CONFLICT_POLICIES = new Set<string>([
  "MERGE_THREE_WAY",
  "PREFER_LOCAL",
  "PREFER_REMOTE",
]);

function getDefaultSyncTransport(): SyncFacadeTransport {
  return PtiloSyncFacade as unknown as SyncFacadeTransport;
}

export function toCanonicalSyncProvider(provider: SyncPaneProvider | SyncProvider): SyncProvider {
  if (provider === "NONE" || provider === "WEBDAV" || provider === "GITHUB") {
    return provider;
  }
  if (provider === "local") return "NONE";
  return "WEBDAV";
}

export function fromCanonicalSyncProvider(raw: unknown): {
  pane: SyncPaneProvider;
  canonical: SyncProvider;
} {
  if (typeof raw !== "string") {
    return { pane: "webdav", canonical: DEFAULT_CANONICAL_SYNC_CONFIG.provider };
  }
  const upper = raw.trim().toUpperCase();
  if (upper === "NONE" || upper === "LOCAL") {
    return { pane: "local", canonical: "NONE" };
  }
  if (upper === "GITHUB") {
    return { pane: "webdav", canonical: "GITHUB" };
  }
  if (upper === "S3" || upper === "S3_COMPATIBLE") {
    return { pane: "s3", canonical: "WEBDAV" };
  }
  return { pane: "webdav", canonical: "WEBDAV" };
}

function normalizeConflictPolicy(raw: unknown): SyncConflictPolicy {
  if (typeof raw === "string" && VALID_CONFLICT_POLICIES.has(raw.trim().toUpperCase())) {
    return raw.trim().toUpperCase() as SyncConflictPolicy;
  }
  return DEFAULT_CANONICAL_SYNC_CONFIG.conflictPolicy;
}

function formatSyncError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim().length > 0) {
    return err.trim();
  }
  return fallback;
}

function readTimestampField(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }
  return null;
}

function collectSafeExtraFields(obj: Record<string, unknown>): Record<string, unknown> | undefined {
  const extras: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (KNOWN_SYNC_STATUS_KEYS.has(k) || k.startsWith("__") || isSensitiveSyncKey(k)) {
      continue;
    }
    extras[k] = v;
  }
  return Object.keys(extras).length > 0 ? extras : undefined;
}

export function isSyncFacadeReady(
  transport: SyncFacadeTransport = getDefaultSyncTransport(),
): boolean {
  return typeof transport?.syncStatus === "function";
}

/**
 * Normalizes a raw `sync.status` payload from `PtiloSyncFacade` into `LiveSyncStatusSnapshot`.
 * Prefers canonical `sync_config.rs` field names (`autoEnabled`, `webDavRemotePath`,
 * `conflictPolicy`, `intervalMinutes`, `lastTimestamp`, `lastSummary`) while falling back
 * to legacy aliases and preserving unknown non-sensitive extension keys.
 */
export function parseSyncStatusPayload(raw: unknown): LiveSyncStatusSnapshot {
  const payload = unwrapStorageEnvelope(raw);
  if (!isPlainObject(payload)) {
    return { ...EMPTY_SYNC_STATUS_SNAPSHOT, connected: true };
  }
  const obj = payload;
  const config = isPlainObject(obj.config) ? obj.config : obj;

  const { pane: provider, canonical: canonicalProvider } = fromCanonicalSyncProvider(
    config.provider ?? obj.provider,
  );
  const conflictPolicy = normalizeConflictPolicy(config.conflictPolicy ?? obj.conflictPolicy);
  const autoSync = Boolean(
    config.autoEnabled ?? config.autoSync ?? config.enabled ?? obj.autoEnabled ?? obj.autoSync ?? obj.enabled ?? false,
  );
  const intervalMinutes = clampSyncIntervalMinutes(
    config.intervalMinutes ?? obj.intervalMinutes ?? DEFAULT_CANONICAL_SYNC_CONFIG.intervalMinutes,
  );
  const remotePath =
    typeof config.webDavRemotePath === "string"
      ? config.webDavRemotePath.trim()
      : typeof config.remotePath === "string"
        ? config.remotePath.trim()
        : typeof obj.webDavRemotePath === "string"
          ? obj.webDavRemotePath.trim()
          : typeof obj.remotePath === "string"
            ? obj.remotePath.trim()
            : typeof config.webDavUrl === "string"
              ? config.webDavUrl.trim()
              : typeof config.webdavBaseUrl === "string"
                ? config.webdavBaseUrl.trim()
                : "";
  const lastSyncedAt =
    readTimestampField(obj.lastTimestamp) ??
    readTimestampField(config.lastTimestamp) ??
    readTimestampField(obj.lastSyncedAt) ??
    readTimestampField(obj.lastSyncAt);
  const lastSummary =
    typeof obj.lastSummary === "string"
      ? obj.lastSummary.trim()
      : typeof config.lastSummary === "string"
        ? config.lastSummary.trim()
        : "";
  const lastError =
    typeof obj.lastError === "string" && obj.lastError.trim().length > 0
      ? obj.lastError.trim()
      : typeof obj.error === "string" && obj.error.trim().length > 0
        ? obj.error.trim()
        : null;
  const statusMessage =
    typeof obj.statusText === "string" && obj.statusText.trim().length > 0
      ? obj.statusText.trim()
      : lastError
        ? `同步异常：${lastError}`
        : autoSync
          ? "已启用自动同步（Rust 统一后端）"
          : "已连接 Rust 统一同步后端";
  const extraFields = collectSafeExtraFields(config);

  return {
    connected: true,
    provider,
    canonicalProvider,
    conflictPolicy,
    autoSync,
    intervalMinutes,
    remotePath,
    statusText: statusMessage,
    lastSyncedAt,
    lastSummary,
    error: lastError,
    canRetry: Boolean(lastError),
    ...(extraFields ? { extraFields } : {}),
  };
}

export async function fetchLiveSyncStatus(
  transport: SyncFacadeTransport = getDefaultSyncTransport(),
): Promise<LiveSyncStatusSnapshot> {
  if (!isSyncFacadeReady(transport)) {
    return {
      ...EMPTY_SYNC_STATUS_SNAPSHOT,
      connected: false,
      error: "当前原生绑定不支持同步状态查询",
      statusText: "同步状态查询不可用",
      canRetry: true,
    };
  }
  try {
    const raw = await transport.syncStatus!();
    return parseSyncStatusPayload(raw);
  } catch (err) {
    const msg = formatSyncError(err, "读取同步状态失败");
    return {
      ...EMPTY_SYNC_STATUS_SNAPSHOT,
      connected: false,
      error: msg,
      statusText: `同步状态读取失败：${msg}`,
      canRetry: true,
    };
  }
}

export async function triggerSyncNow(
  transport: SyncFacadeTransport = getDefaultSyncTransport(),
): Promise<LiveSyncStatusSnapshot> {
  if (typeof transport?.syncNow !== "function") {
    throw new Error("当前原生绑定不支持立即同步");
  }
  const raw = await transport.syncNow("{}");
  unwrapStorageEnvelope(raw);
  return fetchLiveSyncStatus(transport);
}

/**
 * Retries a failed sync operation and returns an updated snapshot with error/retry state
 * instead of discarding failure context.
 */
export async function retrySyncNow(
  transport: SyncFacadeTransport = getDefaultSyncTransport(),
): Promise<LiveSyncStatusSnapshot> {
  try {
    return await triggerSyncNow(transport);
  } catch (err) {
    const msg = formatSyncError(err, "重试同步失败");
    return {
      ...EMPTY_SYNC_STATUS_SNAPSHOT,
      connected: isSyncFacadeReady(transport),
      error: msg,
      statusText: `同步失败：${msg}`,
      canRetry: true,
    };
  }
}

export interface SyncPreferencePatch {
  readonly provider?: SyncPaneProvider | SyncProvider;
  readonly autoSync?: boolean;
  readonly autoEnabled?: boolean;
  readonly remotePath?: string;
  readonly webDavRemotePath?: string;
  readonly conflictPolicy?: SyncConflictPolicy;
  readonly intervalMinutes?: number;
}

export async function saveSyncPreferencePatch(
  patch: SyncPreferencePatch,
  transport: SyncFacadeTransport = getDefaultSyncTransport(),
): Promise<LiveSyncStatusSnapshot> {
  if (typeof transport?.syncConfigSave !== "function") {
    throw new Error("当前原生绑定不支持保存同步配置");
  }
  const canonicalPayload: Record<string, unknown> = {};
  if (patch.provider !== undefined) {
    canonicalPayload.provider = toCanonicalSyncProvider(patch.provider);
  }
  const resolvedAuto = patch.autoEnabled ?? patch.autoSync;
  if (resolvedAuto !== undefined) {
    canonicalPayload.autoEnabled = Boolean(resolvedAuto);
  }
  const resolvedPath = patch.webDavRemotePath ?? patch.remotePath;
  if (resolvedPath !== undefined) {
    canonicalPayload.webDavRemotePath = resolvedPath.trim();
  }
  if (patch.conflictPolicy !== undefined) {
    canonicalPayload.conflictPolicy = normalizeConflictPolicy(patch.conflictPolicy);
  }
  if (patch.intervalMinutes !== undefined) {
    canonicalPayload.intervalMinutes = clampSyncIntervalMinutes(patch.intervalMinutes);
  }
  const raw = await transport.syncConfigSave(JSON.stringify(canonicalPayload));
  unwrapStorageEnvelope(raw);
  return fetchLiveSyncStatus(transport);
}

/**
 * Projects `LiveSyncStatusSnapshot` into `PtiloSyncSettingsPaneProps`.
 */
export function mapSyncStatusToPaneProps(
  snapshot: LiveSyncStatusSnapshot,
  handlers: {
    readonly onChangeProvider?: (provider: SyncPaneProvider) => void;
    readonly onChangeAutoSync?: (enabled: boolean) => void;
    readonly onOpenPathDialog?: () => void;
    readonly onSyncNow?: () => void;
  } = {},
): PtiloSyncSettingsPaneProps {
  return {
    provider: snapshot.provider,
    autoSync: snapshot.autoSync,
    remotePath: snapshot.remotePath,
    statusText: snapshot.statusText,
    onChangeProvider: handlers.onChangeProvider,
    onChangeAutoSync: handlers.onChangeAutoSync,
    onOpenPathDialog: handlers.onOpenPathDialog,
    onSyncNow: handlers.onSyncNow,
  };
}
