/**
 * App-level shell host wiring Venire window chrome and notification scopes
 * into the live `App.tsx` render tree.
 */
import { bindDesktopReload } from "./devReload";
import { platform, type JSX } from "nsh";
import {
  VENIRE_ZERO_SIZE,
  VenireWindowChromeMetrics,
  VenireWindowChromeScope,
  isVenireWindowMaterialSupported,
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
  readonly isCompact: boolean;
  readonly notificationCenter: VenireNotificationCenter;
  readonly styleOverride?: VenireTitleBarStyle;
  readonly sidebarMaterialEnabled?: boolean;
  readonly children?: JSX.Element;
}

export function AppShellChromeScope(props: AppShellChromeScopeProps): JSX.Element {
  bindDesktopReload();
  const targetPlatform = platform.os;
  const isDesktopOs =
    targetPlatform === "macos" ||
    targetPlatform === "windows" ||
    targetPlatform === "linux";
  const style: VenireTitleBarStyle =
    props.styleOverride ?? (!props.isCompact && isDesktopOs ? "fused" : "native");
  const reserve = reservesTrafficLightInset(style);
  const topInset = VenireWindowChromeMetrics.topInsetFor(targetPlatform, reserve);
  const trafficLightsArea =
    topInset > 0 ? VenireWindowChromeMetrics.trafficLightsArea : VENIRE_ZERO_SIZE;
  const sidebarMaterialEnabled =
    (props.sidebarMaterialEnabled ?? false) &&
    isVenireWindowMaterialSupported(targetPlatform);

  return (
    <VenireWindowChromeScope
      style={style}
      topInset={topInset}
      trafficLightsArea={trafficLightsArea}
      sidebarMaterialEnabled={sidebarMaterialEnabled}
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
