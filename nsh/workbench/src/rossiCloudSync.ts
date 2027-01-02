/**
 * Thin TypeScript validation & preflight adapter over `venire-breeze-nshm`
 * (`BreezeFacade.validateCloudSync`), backed by pure Rust Core
 * `core/venire_state_core/src/domain/rossi_sync_config.rs`.
 *
 * Strictly zero secrets enter logs or UI view models: passwords, S3 keys,
 * and URL userinfo/query tokens are redacted and never echoed.
 * Deliberately rejects `breeze-server` / `server` remote proxy modes.
 */

export interface RossiCloudSyncValidatorPort {
  validateCloudSync(settingJson: string): string;
}

export interface RossiCloudSyncValidationReport {
  readonly configured: boolean;
  readonly valid: boolean;
  readonly service: string;
  readonly endpointDisplay: string;
  readonly serverModeRejected: boolean;
  readonly issues: readonly string[];
  readonly syncSettings: boolean;
  readonly syncPlugins: boolean;
  readonly autoSync: boolean;
  readonly intervalSeconds: number;
}

export interface RossiCloudSyncValidationResult {
  readonly ok: boolean;
  readonly report?: RossiCloudSyncValidationReport;
  readonly error?: string;
}

const SECRET_FIELD_KEYS = ["password", "secretKey", "accessKey", "token", "authorization"];

/**
 * Strips URL userinfo and query/fragment tokens from an endpoint string
 * as a defensive display safeguard (mirrors Rust `redact_endpoint_display`).
 */
export function redactCloudSyncEndpoint(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const withoutQuery = trimmed.split(/[?#]/, 1)[0] ?? trimmed;
  const schemeIdx = withoutQuery.indexOf("://");
  if (schemeIdx >= 0) {
    const scheme = withoutQuery.slice(0, schemeIdx);
    const rest = withoutQuery.slice(schemeIdx + 3);
    const atIdx = rest.lastIndexOf("@");
    return `${scheme}://${atIdx >= 0 ? rest.slice(atIdx + 1) : rest}`;
  }
  const atIdx = withoutQuery.lastIndexOf("@");
  return atIdx >= 0 ? withoutQuery.slice(atIdx + 1) : withoutQuery;
}

function isServerProxyMode(service: string): boolean {
  const normalized = service.trim().toLowerCase();
  return normalized === "server" || normalized === "breeze-server" || normalized === "breezeserver";
}

function normalizeValidationReport(raw: Record<string, unknown>): RossiCloudSyncValidationReport {
  const service = typeof raw.service === "string" ? raw.service : "none";
  const serverModeRejected = Boolean(raw.serverModeRejected) || isServerProxyMode(service);
  const issues = Array.isArray(raw.issues)
    ? raw.issues.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  const rawEndpoint = typeof raw.endpointDisplay === "string" ? raw.endpointDisplay : "";
  const intervalRaw = typeof raw.intervalSeconds === "number" ? raw.intervalSeconds : 0;
  const valid = !serverModeRejected && Boolean(raw.valid);
  const configured = !serverModeRejected && Boolean(raw.configured);

  return {
    configured,
    valid,
    service,
    endpointDisplay: redactCloudSyncEndpoint(rawEndpoint),
    serverModeRejected,
    issues: serverModeRejected && issues.length === 0
      ? ["breeze-server remote proxy mode is excluded in trimmed NSH kernel"]
      : issues,
    syncSettings: Boolean(raw.syncSettings),
    syncPlugins: Boolean(raw.syncPlugins),
    autoSync: Boolean(raw.autoSync),
    intervalSeconds: Number.isFinite(intervalRaw) ? intervalRaw : 0,
  };
}

/**
 * Validates a `{ syncSetting: { ... } }` payload via `venire-breeze-nshm`.
 * Fails closed when the native bridge is unavailable or returns invalid JSON.
 */
export function validateRossiCloudSync(
  facade: RossiCloudSyncValidatorPort | null | undefined,
  cfg: unknown,
): RossiCloudSyncValidationResult {
  if (!facade || typeof facade.validateCloudSync !== "function") {
    return { ok: false, error: "Breeze 原生校验桥接未加载" };
  }
  let rawJson: string;
  try {
    rawJson = facade.validateCloudSync(JSON.stringify(cfg ?? {}));
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
  try {
    const parsed = JSON.parse(rawJson) as {
      ok?: boolean;
      data?: Record<string, unknown>;
      error?: string;
    };
    if (!parsed?.ok || !parsed.data || typeof parsed.data !== "object") {
      return { ok: false, error: parsed?.error ?? "Breeze 云同步配置校验失败" };
    }
    const report = normalizeValidationReport(parsed.data);
    return { ok: true, report };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Preflight guard before `testCloudSync` / `runCloudSync`:
 * rejects `breeze-server` remote proxy mode and invalid/unconfigured payloads.
 */
export function precheckCloudSyncBeforeRun(
  facade: RossiCloudSyncValidatorPort | null | undefined,
  cfg: unknown,
): RossiCloudSyncValidationResult {
  const res = validateRossiCloudSync(facade, cfg);
  if (!res.ok || !res.report) return res;
  if (res.report.serverModeRejected) {
    return {
      ok: false,
      report: res.report,
      error: "裁剪版 NSH 内核不支持 breeze-server 远程代理模式",
    };
  }
  if (!res.report.valid || !res.report.configured) {
    return {
      ok: false,
      report: res.report,
      error: res.report.issues[0] ?? "云同步配置不完整",
    };
  }
  return res;
}

/**
 * Verifies a serialized validation report carries no credential field keys.
 */
export function containsSecretFieldKey(value: unknown): boolean {
  const text = JSON.stringify(value ?? {});
  return SECRET_FIELD_KEYS.some((key) => text.includes(`"${key}"`));
}
