/**
 * Independent consume-only bridge over `NSH-114`'s `rossi_sync_config` Crux slice
 * (`core/venire_state_core/src/domain/rossi_sync_config.rs`).
 *
 * Strictly zero secrets enter Core: passwords, S3 secret/access keys, and
 * encryption keys are stripped before calling `dispatchRossiDomainEvent`.
 * Full credentials stay exclusively in `BreezeFacade` (`testRossiCloudSync` /
 * `runRossiCloudSync`).
 */

declare function require(id: "venire-state-nshm"): unknown;

import type { BreezeSyncConfigPayload, BreezeSyncServiceType } from "../../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection";
import { syncRossiNetworkConfig } from "./rossiBackend";
import { dispatchRossiDomainEvent } from "./rossiCruxBridge";
import type { StateFacadePort } from "./venireStateBridge";

import type { RossiSyncConfigView, CloudSyncProviderKind } from "./stateContracts/outputs";
export type {
  RossiSyncConfigView, CloudSyncProviderKind, CloudSyncRunPhase, BackupPhase,
} from "./stateContracts/outputs";

export interface RossiNetworkConfigInput {
  readonly httpProxy?: string;
  readonly socks5Proxy?: string;
  readonly dohEnabled?: boolean;
  readonly dohProviders?: readonly string[];
  readonly tlsVerify?: boolean;
  readonly allowPrivateNetwork?: boolean;
  readonly requestsBlocked?: boolean;
}

function toCoreProviderKind(serviceType: BreezeSyncServiceType): CloudSyncProviderKind {
  if (serviceType === "webdav") return "web_dav";
  if (serviceType === "s3") return "s3";
  return "none";
}

/**
 * Produces a display-safe endpoint string containing no userinfo, query tokens,
 * passwords, or secret keys.
 */
export function redactSyncEndpointDisplay(cfg: BreezeSyncConfigPayload): string {
  const s = cfg.syncSetting;
  if (s.syncServiceType === "webdav") {
    const raw = (s.webdavSetting?.host ?? "").trim();
    if (!raw) return "";
    try {
      const u = new URL(raw);
      return `${u.protocol}//${u.host}${u.pathname && u.pathname !== "/" ? u.pathname : ""}`;
    } catch {
      return raw.replace(/\/\/[^@/]+@/, "//").split("?")[0] ?? "";
    }
  }
  if (s.syncServiceType === "s3") {
    const endpoint = (s.s3Setting?.endpoint ?? "").trim();
    const bucket = (s.s3Setting?.bucket ?? "").trim();
    let host = endpoint;
    try {
      const candidate = endpoint.includes("://") ? endpoint : `https://${endpoint}`;
      host = new URL(candidate).host;
    } catch {
      host = endpoint.replace(/\/\/[^@/]+@/, "//").split("?")[0] ?? "";
    }
    return bucket && host ? `${host}/${bucket}` : bucket || host;
  }
  return "";
}

function readSyncConfigViewModel(): RossiSyncConfigView | null {
  let facade: StateFacadePort | undefined =
    (globalThis as Record<string, unknown>).__VENIRE_STATE_FACADE__ as StateFacadePort | undefined;
  if (!facade) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require("venire-state-nshm") as { StateFacade?: StateFacadePort };
      facade = mod?.StateFacade;
    } catch {
      return null;
    }
  }
  if (!facade?.getViewModel) return null;
  try {
    const parsed = JSON.parse(facade.getDomain?.("rossi_sync_config") ?? facade.getViewModel()) as {
      data?: { rossi_sync_config?: RossiSyncConfigView };
    };
    const slice = parsed?.data?.rossi_sync_config;
    return slice && typeof slice === "object" ? slice : null;
  } catch {
    return null;
  }
}

export function getRossiSyncConfigView(): RossiSyncConfigView | null {
  return readSyncConfigViewModel();
}

export function configureRedactedRossiSyncProvider(cfg: BreezeSyncConfigPayload) {
  return dispatchRossiDomainEvent("rossi_sync_config", {
    op: "configure_redacted_provider",
    provider: toCoreProviderKind(cfg.syncSetting.syncServiceType),
    endpoint_display: redactSyncEndpointDisplay(cfg),
    auto_sync_enabled: Boolean(cfg.syncSetting.autoSync),
  });
}

export function triggerRossiCloudSyncEvent(mode: "auto" | "upload" | "download") {
  return dispatchRossiDomainEvent("rossi_sync_config", {
    op: "trigger_cloud_sync",
    mode,
  });
}

export function finishRossiCloudSyncEvent(params: {
  ok: boolean;
  mergedRecords: number;
  message: string;
  completedAtMs?: number;
}) {
  return dispatchRossiDomainEvent("rossi_sync_config", {
    op: "finish_cloud_sync",
    ok: params.ok,
    merged_records: Math.max(0, Math.floor(params.mergedRecords)),
    message: params.message,
    completed_at_ms: params.completedAtMs ?? Date.now(),
  });
}

export function requestRossiBackupExportEvent(destinationPath: string) {
  return dispatchRossiDomainEvent("rossi_sync_config", {
    op: "request_backup_export",
    destination_path: destinationPath.trim(),
  });
}

export function requestRossiBackupRestoreEvent(archivePath: string) {
  return dispatchRossiDomainEvent("rossi_sync_config", {
    op: "request_backup_restore",
    archive_path: archivePath.trim(),
  });
}

export function finishRossiBackupEvent(params: { ok: boolean; message: string }) {
  return dispatchRossiDomainEvent("rossi_sync_config", {
    op: "finish_backup",
    ok: params.ok,
    message: params.message,
  });
}

export function recordSettingFieldTimestampEvent(path: string, updatedAtMs = Date.now()) {
  return dispatchRossiDomainEvent("rossi_sync_config", {
    op: "record_setting_field_timestamp",
    path: path.trim(),
    updated_at_ms: Math.floor(updatedAtMs),
  });
}

export function extractMergedCountFromMessage(message?: string): number {
  if (!message) return 0;
  const match = message.match(/合并\s*(\d+)\s*条/);
  return match ? Number(match[1]) : 0;
}

/**
 * Normalizes and forwards proxy / SOCKS5 / DoH / TLS settings to `BreezeFacade`.
 */
export function applyRossiNetworkConfig(cfg: RossiNetworkConfigInput): boolean {
  const httpProxy = cfg.httpProxy?.trim() || undefined;
  const socks5Proxy = cfg.socks5Proxy?.trim() || undefined;
  const dohProviders = (cfg.dohProviders ?? [])
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  return syncRossiNetworkConfig({
    httpProxy,
    socks5Proxy,
    dohEnabled: Boolean(cfg.dohEnabled),
    dohProviders,
    tlsVerify: cfg.tlsVerify ?? true,
    allowPrivateNetwork: Boolean(cfg.allowPrivateNetwork),
    requestsBlocked: Boolean(cfg.requestsBlocked),
  });
}

export interface NetworkSettingsReader {
  stringValue(key: string, fallback: string): string;
  boolValue(key: string, fallback: boolean): boolean;
}

/**
 * Reads shared `network.*` settings from `FreyaSharedStore` and pushes normalized
 * proxy / DoH / TLS preferences into `BreezeFacade` so Rossi stays aligned with
 * global network controls.
 */
export function syncRossiNetworkFromSettingsStore(store: NetworkSettingsReader): boolean {
  const direct = store.boolValue("network.directConnect", true);
  const proxyType = store.stringValue("network.desktopProxyType", "DIRECT").toUpperCase();
  const dohEnabled = store.boolValue("network.useSecureDns", true);
  const rawHttp = store.stringValue("network.httpProxy", "").trim();
  const rawSocks5 = store.stringValue("network.socks5Proxy", "").trim();
  const tlsVerify = store.boolValue("network.tlsVerify", true);

  return applyRossiNetworkConfig({
    httpProxy: !direct && (proxyType === "HTTP" || proxyType === "SYSTEM") ? rawHttp || undefined : undefined,
    socks5Proxy: !direct && proxyType === "SOCKS5" ? rawSocks5 || undefined : undefined,
    dohEnabled,
    tlsVerify,
  });
}
