// Thin TypeScript contract & adapter for `NSH-75` non-UI platform services:
// 1. System gallery save planning & atomic desktop export (`FreyaPlatformFacade.gallery_*`)
// 2. Background download session state machine (`FreyaPlatformFacade.background_session_transition`)
// 3. SOCKS5 / direct proxy URL validation & routing evaluation (`FreyaPlatformFacade.proxy_*`)
// 4. Read-only device / battery / network download throttle policy (`FreyaPlatformFacade.device_*`)
//
// Business logic & state machines live in `core/venire_state_core::domain::platform_services`.
// No DOM/Node APIs are imported here.

export type PlatformKind = "android" | "macos" | "ios" | "windows" | "linux" | "unknown";

export type EnvelopeOk<T> = { ok: true; data: T };
export type EnvelopeErr = { ok: false; error: { message: string } };
export type Envelope<T> = EnvelopeOk<T> | EnvelopeErr;

export interface GallerySavePlan {
  platform: PlatformKind;
  collection: "Pictures" | "Movies" | "Download";
  relativePath: string;
  usesMediaStore: boolean;
}

export interface GalleryExportResult {
  ok: true;
  uriOrPath: string;
  fileName: string;
}

export type BackgroundSessionPhase =
  | "idle"
  | "running"
  | "paused"
  | "cancelled"
  | "completed";

export interface BackgroundSessionSnapshot {
  revision: number;
  phase: BackgroundSessionPhase;
  sessionId?: string;
  activeCount: number;
  completedCount: number;
  downloadedBytes: number;
  totalBytes: number;
  pauseReason?: string;
}

export type BackgroundSessionEvent =
  | { type: "start"; session_id: string; active_count: number; total_bytes: number }
  | {
      type: "progress";
      active_count: number;
      completed_count: number;
      downloaded_bytes: number;
      total_bytes: number;
    }
  | { type: "pause"; reason: string }
  | { type: "resume" }
  | { type: "cancel" }
  | { type: "complete" };

export interface BackgroundSessionTransitionResult {
  snapshot: BackgroundSessionSnapshot;
  requiresForegroundService: boolean;
}

export type ProxyValidationErrorCode =
  | "EMPTY"
  | "CONTAINS_WHITESPACE"
  | "INVALID_URL"
  | "UNSUPPORTED_SCHEME"
  | "MISSING_HOST"
  | "INVALID_PORT"
  | "UNEXPECTED_QUERY_OR_FRAGMENT";

export interface ProxyValidationResult {
  valid: boolean;
  scheme?: "http" | "https" | "socks5" | "socks5h";
  host?: string;
  port?: number;
  hasCredentials: boolean;
  redactedEndpoint?: string;
  errorCode?: ProxyValidationErrorCode;
}

export interface ProxyConfigInput {
  forceDirect?: boolean;
  bypassSystemProxy?: boolean;
  explicitProxyUrl?: string | null;
}

export type EffectiveProxyMode =
  | "direct_forced"
  | "explicit_proxy"
  | "system_default"
  | "direct_no_system";

export interface EffectiveProxySummary {
  effectiveMode: EffectiveProxyMode;
  proxyType: string;
  hasExplicitProxy: boolean;
  forceDirect: boolean;
  bypassSystemProxy: boolean;
  redactedEndpoint?: string | null;
  validationError?: ProxyValidationErrorCode | null;
}

export type NetworkType = "wifi" | "cellular" | "ethernet" | "none" | "unknown";

export interface DeviceRuntimeSnapshot {
  platform: PlatformKind;
  osVersion?: string | null;
  networkType: NetworkType;
  isMetered?: boolean | null;
  batteryLevel?: number | null;
  isCharging?: boolean | null;
  isPowerSaveMode?: boolean | null;
}

export type DownloadThrottleDecision =
  | { decision: "allow" }
  | { decision: "pause_offline" }
  | { decision: "pause_metered" }
  | { decision: "pause_power_save" }
  | { decision: "pause_low_battery"; batteryLevel: number; threshold: number };

export interface DeviceDownloadPolicyResult {
  platform: PlatformKind;
  osVersion?: string | null;
  batteryLevel?: number | null;
  isCharging?: boolean | null;
  throttle: DownloadThrottleDecision;
}

export interface NativeFreyaPlatformFacade {
  gallery_plan_save(
    localPath: string,
    mediaKind: string,
    appName: string,
    unifiedDownloads: boolean,
    platform: PlatformKind,
  ): string;
  gallery_export_desktop(
    localPath: string,
    exportDir: string,
    fileName: string,
  ): string;
  background_session_transition(stateJson: string, eventJson: string): string;
  proxy_validate(rawUrl: string): string;
  proxy_evaluate_config(configJson: string): string;
  device_evaluate_download_policy(
    snapshotJson: string,
    allowMetered: boolean,
    lowBatteryThreshold: number,
  ): string;
}

export function parseEnvelope<T>(raw: string): Envelope<T> {
  try {
    const parsed = JSON.parse(raw) as Partial<Envelope<T>>;
    if (parsed && parsed.ok === true && "data" in parsed) {
      return { ok: true, data: parsed.data as T };
    }
    if (parsed && parsed.ok === false && parsed.error && typeof parsed.error.message === "string") {
      return { ok: false, error: { message: parsed.error.message } };
    }
    return { ok: false, error: { message: "INVALID_ENVELOPE" } };
  } catch (err) {
    return { ok: false, error: { message: `JSON_PARSE_ERROR: ${String(err)}` } };
  }
}

export function createIdleBackgroundSession(): BackgroundSessionSnapshot {
  return {
    revision: 0,
    phase: "idle",
    activeCount: 0,
    completedCount: 0,
    downloadedBytes: 0,
    totalBytes: 0,
  };
}

export function requiresForegroundService(snapshot: BackgroundSessionSnapshot): boolean {
  return snapshot.phase === "running" && snapshot.activeCount > 0;
}

export function createPlatformServicesClient(native: NativeFreyaPlatformFacade) {
  return {
    planGallerySave(input: {
      localPath: string;
      mediaKind: string;
      appName: string;
      unifiedDownloads?: boolean;
      platform: PlatformKind;
    }): Envelope<GallerySavePlan> {
      return parseEnvelope<GallerySavePlan>(
        native.gallery_plan_save(
          input.localPath,
          input.mediaKind,
          input.appName,
          Boolean(input.unifiedDownloads),
          input.platform,
        ),
      );
    },
    exportGalleryDesktop(input: {
      localPath: string;
      exportDir: string;
      fileName: string;
    }): Envelope<GalleryExportResult> {
      return parseEnvelope<GalleryExportResult>(
        native.gallery_export_desktop(input.localPath, input.exportDir, input.fileName),
      );
    },
    transitionBackgroundSession(
      state: BackgroundSessionSnapshot,
      event: BackgroundSessionEvent,
    ): Envelope<BackgroundSessionTransitionResult> {
      return parseEnvelope<BackgroundSessionTransitionResult>(
        native.background_session_transition(JSON.stringify(state), JSON.stringify(event)),
      );
    },
    validateProxy(rawUrl: string): Envelope<ProxyValidationResult> {
      return parseEnvelope<ProxyValidationResult>(native.proxy_validate(rawUrl));
    },
    evaluateProxyConfig(config: ProxyConfigInput): Envelope<EffectiveProxySummary> {
      return parseEnvelope<EffectiveProxySummary>(
        native.proxy_evaluate_config(JSON.stringify(config)),
      );
    },
    evaluateDownloadPolicy(
      snapshot: DeviceRuntimeSnapshot,
      allowMetered = false,
      lowBatteryThreshold = 15,
    ): Envelope<DeviceDownloadPolicyResult> {
      return parseEnvelope<DeviceDownloadPolicyResult>(
        native.device_evaluate_download_policy(
          JSON.stringify(snapshot),
          allowMetered,
          lowBatteryThreshold,
        ),
      );
    },
  };
}
