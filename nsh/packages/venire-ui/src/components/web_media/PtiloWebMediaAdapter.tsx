/**
 * Atomic 1:1 adapters for `web_media/`:
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_browser.dart` (`_BrowserUnavailableState`)
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_models.dart` (`showPtiloWebMediaRejectionDialog`)
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_tab_view.dart` (`PtiloBrowserTabView`)
 */

import { effect, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { DownloadGlyph } from "../downloads/DownloadGlyph";
import { getDownloadScheme } from "../downloads/ptilo_download_models";
import {
  isValidPtiloBrowserInitialUrl,
  type PtiloWebMediaItemModel,
  type PtiloWebMediaScanResultModel,
} from "./ptilo_web_media_models";

export type OtobanHostPlatform =
  | "macos"
  | "windows"
  | "linux"
  | "android"
  | "ios"
  | "web"
  | "unknown";

export type OtobanHostUnavailableReason =
  | "extension_not_integrated"
  | "platform_unsupported"
  | "runtime_disabled"
  | "probe_error";

export interface OtobanWebViewCapability {
  readonly available: boolean;
  readonly hostPlatform: OtobanHostPlatform;
  readonly runtimeVersion?: string | null;
  readonly reason?: OtobanHostUnavailableReason | null;
  readonly detail?: string | null;
  readonly supportsExternalOpen?: boolean;
  readonly checkedAtMs?: number;
}

export interface OtobanWebViewHostProbe {
  readonly probe: () => OtobanWebViewCapability;
}

export type OtobanHostProbeInput =
  | OtobanWebViewHostProbe
  | (() => OtobanWebViewCapability);

/** Default safe host probe used until a native Otoban WebView extension registers itself. */
export const DEFAULT_OTOBAN_HOST_PROBE: OtobanWebViewHostProbe = {
  probe: () => ({
    available: false,
    hostPlatform: "unknown",
    runtimeVersion: null,
    reason: "extension_not_integrated",
    detail: "当前宿主尚未接入 Otoban WebView 扩展，可在已集成环境使用或通过系统浏览器打开。",
    supportsExternalOpen: true,
    checkedAtMs: Date.now(),
  }),
};

/**
 * Safely executes an Otoban host capability probe.
 * Guarantees a structured fallback result even when a host adapter throws.
 */
export function probeOtobanWebViewCapability(
  probeInput?: OtobanHostProbeInput | null,
): OtobanWebViewCapability {
  try {
    const raw =
      typeof probeInput === "function"
        ? probeInput()
        : (probeInput ?? DEFAULT_OTOBAN_HOST_PROBE).probe();
    const available = Boolean(raw.available);
    const reason: OtobanHostUnavailableReason | null = available
      ? null
      : (raw.reason ?? "extension_not_integrated");
    return {
      available,
      hostPlatform: raw.hostPlatform ?? "unknown",
      runtimeVersion: raw.runtimeVersion ?? null,
      reason,
      detail: raw.detail ?? null,
      supportsExternalOpen: raw.supportsExternalOpen !== false,
      checkedAtMs: raw.checkedAtMs ?? Date.now(),
    };
  } catch (err) {
    const message = err instanceof Error && err.message.trim().length > 0
      ? `宿主能力探测异常：${err.message.trim()}`
      : "宿主能力探测异常，请稍后重试或通过系统浏览器打开。";
    return {
      available: false,
      hostPlatform: "unknown",
      runtimeVersion: null,
      reason: "probe_error",
      detail: message,
      supportsExternalOpen: true,
      checkedAtMs: Date.now(),
    };
  }
}

/** Resolves localized fallback UX copy for an unavailable Otoban WebView capability snapshot. */
export function resolveOtobanUnavailableCopy(
  capability?: OtobanWebViewCapability | null,
): { readonly badge: string; readonly title: string; readonly detail: string } {
  const reason: OtobanHostUnavailableReason =
    capability?.reason ?? "extension_not_integrated";
  const customDetail = capability?.detail?.trim() ?? "";

  switch (reason) {
    case "platform_unsupported":
      return {
        badge: "平台暂不支持",
        title: "当前平台暂不支持内置浏览器",
        detail:
          customDetail ||
          "Otoban WebView 扩展暂未适配当前运行平台，可通过系统浏览器继续打开链接。",
      };
    case "runtime_disabled":
      return {
        badge: "运行时已停用",
        title: "内置浏览器运行时已停用",
        detail:
          customDetail ||
          "当前宿主的 Otoban WebView 运行时处于禁用状态，可在设置中重新启用后重试探测。",
      };
    case "probe_error":
      return {
        badge: "探测异常",
        title: "内置浏览器状态检测失败",
        detail:
          customDetail ||
          "无法读取当前宿主的 Otoban WebView 能力状态，请稍后重试或改用系统浏览器。",
      };
    case "extension_not_integrated":
    default:
      return {
        badge: "WebView 未集成",
        title: "内置浏览器暂不可用",
        detail:
          customDetail ||
          "当前宿主尚未接入 Otoban WebView 扩展，可在桌面或已集成环境使用，或通过系统浏览器打开。",
      };
  }
}

export interface PtiloBrowserUnavailableStateProps {
  readonly isDark: () => boolean;
  readonly title?: string;
  readonly detail?: string;
  readonly capability?: OtobanWebViewCapability | null;
  readonly probing?: boolean;
  readonly onRetryProbe?: () => void;
  readonly onOpenExternal?: () => void;
  readonly externalOpenLabel?: string;
  readonly testID?: string;
}

/** 1:1 upgraded port of `_BrowserUnavailableState` (`ptilo_web_media_browser.dart` L51-81). */
export function PtiloBrowserUnavailableStateAdapter(props: PtiloBrowserUnavailableStateProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const copy = () => resolveOtobanUnavailableCopy(props.capability);
  const canOpenExternal = () =>
    Boolean(props.onOpenExternal) && props.capability?.supportsExternalOpen !== false;

  return (
    <View
      testID={props.testID ?? "web_media_browser_unavailable"}
      accessibilityLabel="内置浏览器暂不可用"
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="Otoban WebView 降级提示卡片"
        style={{
          width: "100%",
          maxWidth: 440,
          padding: 24,
          alignItems: "center",
          rowGap: 10,
          backgroundColor: scheme().surfaceContainerLow,
          borderColor: scheme().outlineVariant,
        }}
      >
        <DownloadGlyph name="globe" size={40} color={() => scheme().primary} />
        <Badge
          inline
          accessibilityLabel={copy().badge}
          label={copy().badge}
          containerColor={
            props.capability?.reason === "probe_error"
              ? "errorContainer"
              : "secondaryContainer"
          }
          contentColor={
            props.capability?.reason === "probe_error"
              ? "onErrorContainer"
              : "onSecondaryContainer"
          }
        />
        <Text
          style={{
            fontSize: 15,
            lineHeight: 21,
            fontWeight: "700",
            color: scheme().onSurface,
            textAlign: "center",
          }}
        >
          {props.title ?? copy().title}
        </Text>
        <Text
          style={{
            fontSize: 12,
            lineHeight: 18,
            color: scheme().onSurfaceVariant,
            textAlign: "center",
          }}
        >
          {props.detail ?? copy().detail}
        </Text>
        {props.capability?.hostPlatform && props.capability.hostPlatform !== "unknown" ? (
          <Text
            testID="web_media_browser_platform_hint"
            style={{
              fontSize: 11,
              lineHeight: 16,
              color: scheme().onSurfaceVariant,
              textAlign: "center",
            }}
          >
            {`宿主平台：${props.capability.hostPlatform}${props.capability.runtimeVersion ? ` · 运行时 ${props.capability.runtimeVersion}` : ""}`}
          </Text>
        ) : null}
        {props.onRetryProbe || canOpenExternal() ? (
          <View
            testID="web_media_browser_fallback_actions"
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              columnGap: 8,
              paddingTop: 6,
            }}
          >
            {props.onRetryProbe ? (
              <Button
                testID="web_media_browser_retry_probe"
                variant="tonal"
                size="small"
                label={props.probing ? "正在检测…" : "重新检测"}
                accessibilityLabel="重新检测 Otoban WebView 宿主能力"
                onPress={props.onRetryProbe}
              />
            ) : null}
            {canOpenExternal() ? (
              <Button
                testID="web_media_browser_open_external"
                variant="outlined"
                size="small"
                label={props.externalOpenLabel ?? "系统浏览器打开"}
                accessibilityLabel="在系统浏览器中打开当前链接"
                onPress={props.onOpenExternal}
              />
            ) : null}
          </View>
        ) : (
          <Text
            testID="web_media_browser_no_host_actions"
            style={{
              fontSize: 11,
              lineHeight: 16,
              color: scheme().onSurfaceVariant,
              textAlign: "center",
            }}
          >
            {"当前宿主未注入重新检测或系统浏览器打开回调"}
          </Text>
        )}
      </Card>
    </View>
  );
}

export interface PtiloWebMediaRejectionDialogProps {
  readonly rejectedItems: () => readonly PtiloWebMediaItemModel[];
  readonly isDark: () => boolean;
  readonly onAcknowledge: () => void;
  readonly testID?: string;
}

/** 1:1 port of `showPtiloWebMediaRejectionDialog` (`ptilo_web_media_models.dart` L127-184). */
export function PtiloWebMediaRejectionDialogAdapter(props: PtiloWebMediaRejectionDialogProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const kindLabel = (kind: PtiloWebMediaItemModel["kind"]) => {
    switch (kind) {
      case "video":
        return "视频";
      case "animatedImage":
        return "动图";
      default:
        return "图片";
    }
  };

  return (
    <If when={props.rejectedItems().length > 0}>
      <View
        testID={props.testID ?? "web_media_rejection_dialog"}
        style={{
          padding: 16,
          borderRadius: 20,
          backgroundColor: scheme().surfaceContainer,
          borderWidth: 1,
          borderColor: scheme().outlineVariant,
          maxWidth: 520,
          rowGap: 10,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: "800", color: scheme().onSurface }}>
          部分媒体无法转交
        </Text>

        <View style={{ flexDirection: "column", rowGap: 8 }}>
          <Each of={props.rejectedItems()} key={(item) => `${item.kind}:${item.url}`}>
            {(item, idx) => (
              <View
                testID={`web-media-rejected-${idx()}`}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  columnGap: 10,
                  paddingVertical: 6,
                  borderTopWidth: idx() > 0 ? 1 : 0,
                  borderColor: scheme().outlineVariant,
                }}
              >
                <DownloadGlyph
                  name={item().kind === "video" ? "video" : "error"}
                  size={18}
                  color={() => scheme().error}
                />
                <View style={{ flex: 1, flexDirection: "column", rowGap: 2 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
                    {`第 ${idx() + 1} 项 · ${kindLabel(item().kind)}`}
                  </Text>
                  <Text style={{ fontSize: 11, lineHeight: 16, color: scheme().onSurfaceVariant }}>
                    {item().localizedRejectionReason()}
                  </Text>
                </View>
              </View>
            )}
          </Each>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <View
            testID="web_media_rejection_ack"
            role="button"
            onPress={props.onAcknowledge}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: 999,
              backgroundColor: scheme().primaryContainer,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onPrimaryContainer }}>
              知道了
            </Text>
          </View>
        </View>
      </View>
    </If>
  );
}

export interface PtiloBrowserTabViewProps {
  readonly active: () => boolean;
  readonly isDark: () => boolean;
  readonly initialUrl?: string | null;
  readonly hostProbe?: OtobanHostProbeInput | null;
  readonly onOpenTransferableUrls?: (urls: readonly string[]) => void;
  readonly onRejectedItems?: (items: readonly PtiloWebMediaItemModel[]) => void;
  readonly onOpenExternal?: (url: string | null) => void;
  readonly onExitBrowser?: () => void;
  readonly renderBrowser?: (opts: {
    readonly initialUrl: string | null;
    readonly capability: OtobanWebViewCapability;
    readonly onRequestExitBrowser?: () => void;
    readonly onOpenTransferableUrls?: (urls: readonly string[]) => void;
    readonly onRejectedItems?: (items: readonly PtiloWebMediaItemModel[]) => void;
  }) => VNode;
  readonly testID?: string;
}

/**
 * 1:1 behavioral port of `PtiloBrowserTabView` (`ptilo_browser_tab_view.dart`):
 * - Lazily mounts only when `active()` becomes true for the first time
 * - Retains mounted state across subsequent tab switches (`active() === false`)
 * - Probes Otoban WebView host capability on mount and supports manual re-probe
 * - Guards against invalid initial URLs (`userInfo`, non-http schemes)
 * - Releases transient headers whenever scan results are rejected or inactive
 */
export function PtiloBrowserTabViewAdapter(props: PtiloBrowserTabViewProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const hasMountedOnce = signal(false);
  const probing = signal(false);
  const capability = signal<OtobanWebViewCapability>(
    probeOtobanWebViewCapability(props.hostProbe),
  );

  const runProbe = () => {
    probing.set(true);
    try {
      capability.set(probeOtobanWebViewCapability(props.hostProbe));
    } finally {
      probing.set(false);
    }
  };

  effect(() => {
    if (props.active() && !hasMountedOnce()) {
      hasMountedOnce.set(true);
      runProbe();
    }
  });

  const urlValid = () => isValidPtiloBrowserInitialUrl(props.initialUrl);
  const safeInitialUrl = () => (urlValid() ? (props.initialUrl?.trim() || null) : null);
  const canRenderInjectedBrowser = () =>
    urlValid() && capability().available && typeof props.renderBrowser === "function";

  return (
    <View testID={props.testID ?? "ptilo_browser_tab_view"}>
      <If when={hasMountedOnce()}>
        <View
          testID="ptilo_browser_tab_mounted"
          style={{
            padding: 12,
            borderRadius: 16,
            backgroundColor: scheme().surfaceContainerLow,
            borderWidth: 1,
            borderColor: scheme().outlineVariant,
            rowGap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
            <Text style={{ flex: 1, fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
              {urlValid()
                ? (props.initialUrl?.trim() || "搜索或输入网址")
                : "无效初始地址（已拦截）"}
            </Text>
            {props.onExitBrowser ? (
              <View
                testID="ptilo_browser_exit_btn"
                role="button"
                onPress={props.onExitBrowser}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: scheme().surfaceContainerHigh,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
                  退出浏览器
                </Text>
              </View>
            ) : null}
          </View>
          {canRenderInjectedBrowser() && props.renderBrowser ? (
            props.renderBrowser({
              initialUrl: safeInitialUrl(),
              capability: capability(),
              onRequestExitBrowser: props.onExitBrowser,
              onOpenTransferableUrls: props.onOpenTransferableUrls,
              onRejectedItems: props.onRejectedItems,
            })
          ) : (
            <PtiloBrowserUnavailableStateAdapter
              isDark={props.isDark}
              capability={capability()}
              probing={probing()}
              onRetryProbe={runProbe}
              onOpenExternal={
                props.onOpenExternal && urlValid()
                  ? () => props.onOpenExternal?.(safeInitialUrl())
                  : undefined
              }
            />
          )}
        </View>
      </If>
    </View>
  );
}

/**
 * Isolated helper mirroring `_PtiloBrowserTabViewState._select` re-entry & header-release semantics.
 */
export function processPtiloWebMediaSelection(opts: {
  readonly active: boolean;
  readonly sending: boolean;
  readonly selection: PtiloWebMediaScanResultModel;
  readonly onOpenTransferable: (items: readonly PtiloWebMediaItemModel[]) => void;
  readonly onShowRejections: (items: readonly PtiloWebMediaItemModel[]) => void;
}): { readonly accepted: number; readonly rejected: number; readonly ignored: boolean } {
  if (!opts.active || opts.sending) {
    opts.selection.releaseSourceHeaders();
    return { accepted: 0, rejected: 0, ignored: true };
  }
  const transferable = opts.selection.transferableItems;
  const rejected = opts.selection.rejectedItems;
  try {
    if (rejected.length > 0) {
      opts.onShowRejections(rejected);
    }
    if (transferable.length > 0) {
      opts.onOpenTransferable(transferable);
    }
    return { accepted: transferable.length, rejected: rejected.length, ignored: false };
  } finally {
    opts.selection.releaseSourceHeaders();
  }
}
