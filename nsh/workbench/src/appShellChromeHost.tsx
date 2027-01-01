/**
 * App-level shell host wiring Venire window chrome and notification scopes
 * into the live `App.tsx` render tree.
 */
import { supportsSidebarMaterial } from "./sidebarMaterial";
import { bindDesktopReload } from "./devReload";
import { computed, effect, platform, type JSX } from "nsh";
import { currentWindow, isAvailable as isDesktopAvailable, type WindowAttributes } from "nsh/desktop";
import {
  VENIRE_ZERO_SIZE,
  VenireWindowChromeMetrics,
  VenireWindowChromeScope,
  hidesNativeTitleBar,
  reservesTrafficLightInset,
  type VenireTitleBarStyle,
} from "../../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";
import {
  VenireAppNotification,
  VenireNotificationCenter,
  VenireTopNotificationPosition,
} from "./flutter_parity/venire_notifications_core";
import {
  VenireFloatingNotificationHost,
  VenireNotificationScope,
} from "./flutter_parity/venire_notifications_widgets";

export const APP_SHELL_ERROR_CHANNEL = "app_shell_error";

export function normalizeVenireTitleBarStyle(
  raw: string | null | undefined,
  fallback: VenireTitleBarStyle = "fused",
): VenireTitleBarStyle {
  const normalized = (raw ?? "").trim().toLowerCase();
  if (normalized === "native" || normalized === "transparent" || normalized === "fused") {
    return normalized;
  }
  return fallback;
}

export function createAppNotificationCenter(): VenireNotificationCenter {
  return new VenireNotificationCenter({
    enabled: true,
    suppressDuplicateWhenClaimed: true,
    topPosition: VenireTopNotificationPosition.topBarOverlay,
    durationSeconds: 4,
  });
}

export function publishAppShellErrorNotification(
  center: VenireNotificationCenter,
  action: string,
  message: string,
): void {
  const detail = message.trim() || action;
  center.publish(
    new VenireAppNotification({
      id: `${APP_SHELL_ERROR_CHANNEL}:${action}:${Date.now()}`,
      channel: APP_SHELL_ERROR_CHANNEL,
      title: action,
      compactLabel: action,
      detailText: detail,
      tone: "error",
      isOngoing: false,
    }),
  );
}

export interface AppShellChromeScopeProps {
  readonly isCompact: boolean | (() => boolean);
  readonly notificationCenter: VenireNotificationCenter;
  readonly styleOverride?: VenireTitleBarStyle | (() => VenireTitleBarStyle);
  readonly windowMaterialEnabled?: () => boolean;
  readonly sidebarMaterialEnabled?: boolean | (() => boolean);
  readonly windowTitle?: string | (() => string);
  readonly children?: JSX.Element;
}

export function AppShellChromeScope(props: AppShellChromeScopeProps): JSX.Element {
  bindDesktopReload();
  const targetPlatform = platform.os;
  const isDesktopOs =
    targetPlatform === "macos" ||
    targetPlatform === "windows" ||
    targetPlatform === "linux";
  const materialSupported = supportsSidebarMaterial();
  const compact = () =>
    typeof props.isCompact === "function" ? props.isCompact() : props.isCompact;
  const style = computed<VenireTitleBarStyle>(() => {
    const raw =
      typeof props.styleOverride === "function"
        ? props.styleOverride()
        : props.styleOverride;
    if (raw) return raw;
    return !compact() && isDesktopOs ? "fused" : "native";
  });
  const topInset = computed(() =>
    VenireWindowChromeMetrics.topInsetFor(
      targetPlatform,
      reservesTrafficLightInset(style()),
    ),
  );
  const trafficLightsArea = computed(() =>
    topInset() > 0 ? VenireWindowChromeMetrics.trafficLightsArea : VENIRE_ZERO_SIZE,
  );
  const sidebarMaterialEnabled = () => {
    const raw =
      typeof props.sidebarMaterialEnabled === "function"
        ? props.sidebarMaterialEnabled()
        : (props.sidebarMaterialEnabled ?? false);
    return raw && materialSupported;
  };
  const resolvedWindowTitle = () => {
    const raw =
      typeof props.windowTitle === "function"
        ? props.windowTitle()
        : props.windowTitle;
    return raw?.trim() || undefined;
  };

  // Capture the current desktop window during render so GPUI (and native desktop
  // hosts) reactively apply both `titleBar` style (`native` / `transparent` /
  // `fused`) and window-level `backdrop` vibrancy.
  if (isDesktopOs && isDesktopAvailable) {
    try {
      const win = currentWindow();
      effect(() => {
        const currentStyle = style();
        const hides = hidesNativeTitleBar(currentStyle);
        const title = resolvedWindowTitle();
        const attrs: Partial<WindowAttributes> = {
          titleBar: hides
            ? {
                style: "hidden",
                height: VenireWindowChromeMetrics.titleBarHeight,
                controls: "system",
              }
            : { style: "default" },
        };
        if (materialSupported) {
          // GPUI's main surface paints an opaque quad unless transparent is set,
          // even when the native window already has a blurred backdrop.
          const enabled = props.windowMaterialEnabled?.() ?? sidebarMaterialEnabled();
          attrs.transparent = enabled;
          attrs.backdrop = enabled ? "sidebar" : "none";
        }
        if (title) {
          attrs.title = title;
        }
        try {
          win.set(attrs);
        } catch (err) {
          console.warn("[AppShellChromeScope] failed to update window chrome:", err);
        }
      });
    } catch {
      // Non-windowed or test runtime without an active desktop window.
    }
  }

  return (
    <VenireWindowChromeScope
      style={style()}
      topInset={topInset()}
      trafficLightsArea={trafficLightsArea()}
      sidebarMaterialEnabled={sidebarMaterialEnabled()}
    >
      <VenireNotificationScope center={props.notificationCenter}>
        {props.children}
      </VenireNotificationScope>
    </VenireWindowChromeScope>
  );
}

export interface AppFloatingNotificationsOverlayProps {
  readonly notificationCenter: VenireNotificationCenter;
  readonly isCompact: boolean;
  readonly sidebarExpanded: boolean;
}

export function AppFloatingNotificationsOverlay(
  props: AppFloatingNotificationsOverlayProps,
): JSX.Element {
  const startInset = props.isCompact ? 0 : props.sidebarExpanded ? 220 : 68;
  return (
    <VenireFloatingNotificationHost
      center={props.notificationCenter}
      startInset={startInset}
    />
  );
}
