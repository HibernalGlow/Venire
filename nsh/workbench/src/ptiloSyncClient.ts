/**
 * Thin `nshm` RPC client for `venire_sync_core` WebDAV & backup sync (`NSH-48`).
 *
 * Bridges directly to Rust `PtiloSyncFacade` (`sync.status`, `sync.test`, `sync.now`,
 * `sync.config.save`) with single `~/.freya/` data root semantics, zero TSX-side
 * credential storage, and zero parallel TS sync state machine.
 */

import { PtiloSyncFacade } from "venire-ptilo-native";
import type { PtiloSyncSettingsPaneProps } from "../../packages/venire-ui/src/components/settings/ptilo_sync_settings_pane";
import { unwrapStorageEnvelope } from "./downloadStorageAdapter";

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
  readonly autoSync: boolean;
  readonly remotePath: string;
  readonly statusText: string;
  readonly lastSyncedAt: number | null;
  readonly error: string | null;
}

export const EMPTY_SYNC_STATUS_SNAPSHOT: LiveSyncStatusSnapshot = {
  connected: false,
  provider: "webdav",
  autoSync: false,
  remotePath: "",
  statusText: "管理跨设备配置同步、导入与导出",
  lastSyncedAt: null,
  error: null,
};

function getDefaultSyncTransport(): SyncFacadeTransport {
  return PtiloSyncFacade as unknown as SyncFacadeTransport;
}

function normalizeSyncProvider(raw: unknown): SyncPaneProvider {
  if (typeof raw !== "string") return "webdav";
  const lower = raw.trim().toLowerCase();
  if (lower === "local") return "local";
  if (lower === "s3" || lower === "s3_compatible") return "s3";
  return "webdav";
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

export function isSyncFacadeReady(
  transport: SyncFacadeTransport = getDefaultSyncTransport(),
): boolean {
  return typeof transport?.syncStatus === "function";
}

/**
 * Normalizes a raw `sync.status` payload from `PtiloSyncFacade` into `LiveSyncStatusSnapshot`.
 */
export function parseSyncStatusPayload(raw: unknown): LiveSyncStatusSnapshot {
  const payload = unwrapStorageEnvelope(raw);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ...EMPTY_SYNC_STATUS_SNAPSHOT, connected: true };
  }
  const obj = payload as Record<string, unknown>;
  const config =
    obj.config && typeof obj.config === "object" && !Array.isArray(obj.config)
      ? (obj.config as Record<string, unknown>)
      : obj;

  const provider = normalizeSyncProvider(config.provider ?? obj.provider);
  const autoSync = Boolean(
    config.autoSync ?? config.enabled ?? obj.autoSync ?? obj.enabled ?? false,
  );
  const remotePath =
    typeof config.remotePath === "string"
      ? config.remotePath.trim()
      : typeof obj.remotePath === "string"
        ? obj.remotePath.trim()
        : typeof config.webdavBaseUrl === "string"
          ? config.webdavBaseUrl.trim()
          : "";
  const lastSyncedAt =
    typeof obj.lastSyncedAt === "number" && Number.isFinite(obj.lastSyncedAt)
      ? obj.lastSyncedAt
      : typeof obj.lastSyncAt === "number" && Number.isFinite(obj.lastSyncAt)
        ? obj.lastSyncAt
        : null;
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

  return {
    connected: true,
    provider,
    autoSync,
    remotePath,
    statusText: statusMessage,
    lastSyncedAt,
    error: lastError,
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

export async function saveSyncPreferencePatch(
  patch: {
    readonly provider?: SyncPaneProvider;
    readonly autoSync?: boolean;
    readonly remotePath?: string;
  },
  transport: SyncFacadeTransport = getDefaultSyncTransport(),
): Promise<LiveSyncStatusSnapshot> {
  if (typeof transport?.syncConfigSave !== "function") {
    throw new Error("当前原生绑定不支持保存同步配置");
  }
  const raw = await transport.syncConfigSave(JSON.stringify(patch));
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
