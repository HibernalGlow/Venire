/**
 * Atomic 1:1 adapter for `PtiloGestureAction`, `defaultPtiloGestureEngineConfig`,
 * and `PtiloGestureCommandLayer`
 * (`vendor/ptilo/flutter/lib/features/gesture/ptilo_gesture_commands.dart`).
 *
 * Rust RPC contract (read-only catalog reference):
 * - `gesture.templates`
 * - `gesture.config.get` / `gesture.config.set`
 * - `gesture.preview` / `gesture.recognize`
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export type PtiloGestureActionId =
  | "ptilo.bookmark_current"
  | "ptilo.scroll_to_top"
  | "ptilo.watch_later_current"
  | "ptilo.navigate_back"
  | "ptilo.keep_current"
  | "ptilo.refresh_current"
  | "ptilo.open_search"
  | "ptilo.open_settings";

export interface PtiloGestureActionDef {
  readonly actionId: PtiloGestureActionId;
  readonly label: string;
  readonly description: string;
}

export const K_PTILO_GESTURE_ACTION_DEFS: readonly PtiloGestureActionDef[] = [
  {
    actionId: "ptilo.bookmark_current",
    label: "收藏当前作品",
    description: "切换当前选中或预览作品的收藏状态",
  },
  {
    actionId: "ptilo.scroll_to_top",
    label: "回到顶部",
    description: "平滑滚动当前前台列表回到顶部",
  },
  {
    actionId: "ptilo.watch_later_current",
    label: "稍后再看",
    description: "将当前选中或预览作品加入/移出稍后再看",
  },
  {
    actionId: "ptilo.navigate_back",
    label: "返回上一级",
    description: "关闭当前浮层、详情或返回上一个页面",
  },
  {
    actionId: "ptilo.keep_current",
    label: "留存当前作品",
    description: "切换当前选中或预览作品的本地留存（Keep）状态",
  },
  {
    actionId: "ptilo.refresh_current",
    label: "刷新当前页面",
    description: "重新加载当前所在页面的作品列表",
  },
  {
    actionId: "ptilo.open_search",
    label: "打开搜索",
    description: "快速跳转到搜索页",
  },
  {
    actionId: "ptilo.open_settings",
    label: "打开设置",
    description: "快速跳转到 Ptilo 设置",
  },
];

export interface PtiloGestureBinding {
  readonly id: string;
  readonly gestureId: string;
  readonly actionId: PtiloGestureActionId;
  readonly label: string;
}

export interface PtiloGestureEngineConfig {
  readonly minScoreThreshold: number;
  readonly bindings: readonly PtiloGestureBinding[];
}

/**
 * Normalizes legacy unprefixed built-in gesture IDs to the canonical Rust
 * `ptilo-gesture` namespace (`gesture.*`), while preserving `custom.*` IDs.
 */
export function normalizeCanonicalGestureId(id: string): string {
  const trimmed = id.trim();
  if (trimmed.length === 0) return "";
  if (trimmed.startsWith("gesture.") || trimmed.startsWith("custom.")) {
    return trimmed;
  }
  return `gesture.${trimmed}`;
}

/** 1:1 port of `defaultPtiloGestureEngineConfig()` aligned with Rust `ptilo-gesture` IDs. */
export function defaultPtiloGestureEngineConfig(): PtiloGestureEngineConfig {
  return {
    minScoreThreshold: 0.78,
    bindings: [
      { id: "default_circle_bookmark", gestureId: "gesture.circle_cw", actionId: "ptilo.bookmark_current", label: "收藏当前作品" },
      { id: "default_chevron_right_top", gestureId: "gesture.chevron_right", actionId: "ptilo.scroll_to_top", label: "回到顶部" },
      { id: "default_v_watch_later", gestureId: "gesture.v_down", actionId: "ptilo.watch_later_current", label: "稍后再看" },
      { id: "default_swipe_left_back", gestureId: "gesture.swipe_left", actionId: "ptilo.navigate_back", label: "返回上一级" },
      { id: "default_circle_ccw_keep", gestureId: "gesture.circle_ccw", actionId: "ptilo.keep_current", label: "留存当前作品" },
      { id: "default_check_refresh", gestureId: "gesture.check", actionId: "ptilo.refresh_current", label: "刷新当前页面" },
      { id: "default_l_search", gestureId: "gesture.l_down_right", actionId: "ptilo.open_search", label: "打开搜索" },
      { id: "default_z_settings", gestureId: "gesture.z_shape", actionId: "ptilo.open_settings", label: "打开设置" },
    ],
  };
}

export function computePtiloGestureActiveScopes(opts: {
  readonly isReaderOpen: boolean;
  readonly hasActiveArtwork: boolean;
}): readonly string[] {
  const scopes: string[] = [];
  if (opts.isReaderOpen) scopes.push("reader");
  if (opts.hasActiveArtwork) scopes.push("detail");
  scopes.push("global");
  return scopes;
}

export interface PtiloGestureArtworkRef {
  readonly id: string;
  readonly numericId: number;
  readonly sourceId: string;
  readonly isBookmarked?: boolean;
  readonly isWatchLater?: boolean;
  readonly isKept?: boolean;
}

export interface PtiloGestureDispatchHandlers {
  readonly activeArtwork?: PtiloGestureArtworkRef | null;
  readonly onToggleBookmark?: (artwork: PtiloGestureArtworkRef) => void;
  readonly onToggleWatchLater?: (artwork: PtiloGestureArtworkRef) => void;
  readonly onToggleKeep?: (artwork: PtiloGestureArtworkRef) => void;
  readonly onScrollToTop?: () => void;
  readonly onNavigateBack: () => void;
  readonly onRefreshCurrent: () => void;
  readonly onOpenSearch: () => void;
  readonly onOpenSettings: () => void;
  readonly onShowMessage?: (message: string) => void;
}

/** 1:1 port of `PtiloGestureCommandLayer._dispatch` (`ptilo_gesture_commands.dart` L284-357). */
export function dispatchPtiloGestureAction(
  actionId: string,
  handlers: PtiloGestureDispatchHandlers,
): boolean {
  const notify = (msg: string) => handlers.onShowMessage?.(msg);
  switch (actionId) {
    case "ptilo.bookmark_current": {
      const target = handlers.activeArtwork;
      if (target) {
        const wasBookmarked = Boolean(target.isBookmarked);
        handlers.onToggleBookmark?.(target);
        notify(wasBookmarked ? "已取消收藏" : "已收藏当前作品");
      } else {
        notify("请先选中或打开作品后再画圈收藏");
      }
      return true;
    }
    case "ptilo.scroll_to_top":
      handlers.onScrollToTop?.();
      return true;
    case "ptilo.watch_later_current": {
      const target = handlers.activeArtwork;
      if (target) {
        const wasSaved = Boolean(target.isWatchLater);
        handlers.onToggleWatchLater?.(target);
        notify(wasSaved ? "已移出稍后再看" : "已加入稍后再看");
      } else {
        notify("请先选中或打开作品后再加入稍后再看");
      }
      return true;
    }
    case "ptilo.navigate_back":
      handlers.onNavigateBack();
      return true;
    case "ptilo.keep_current": {
      const target = handlers.activeArtwork;
      if (target) {
        const wasKept = Boolean(target.isKept);
        handlers.onToggleKeep?.(target);
        notify(wasKept ? "已移出留存" : "已加入留存");
      } else {
        notify("请先选中或打开作品后再留存");
      }
      return true;
    }
    case "ptilo.refresh_current":
      handlers.onRefreshCurrent();
      return true;
    case "ptilo.open_search":
      handlers.onOpenSearch();
      return true;
    case "ptilo.open_settings":
      handlers.onOpenSettings();
      return true;
    default:
      return false;
  }
}

export interface PtiloGestureCommandLayerProps {
  readonly isDark: () => boolean;
  readonly enabled: () => boolean;
  readonly showLiveHud: () => boolean;
  readonly isReaderOpen?: () => boolean;
  readonly activeArtwork?: () => PtiloGestureArtworkRef | null;
  readonly lastHudMessage?: () => string;
  readonly onDispatchAction: (actionId: PtiloGestureActionId) => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/** Thin NSH host mirroring `PtiloGestureCommandLayer` (`ptilo_gesture_commands.dart` L359-388). */
export function PtiloGestureCommandLayerAdapter(props: PtiloGestureCommandLayerProps) {
  const themeState = useVenireExpressiveTheme();
  const scheme = () => themeState().colors;
  const scopes = () =>
    computePtiloGestureActiveScopes({
      isReaderOpen: Boolean(props.isReaderOpen?.()),
      hasActiveArtwork: Boolean(props.activeArtwork?.()),
    });

  return (
    <View
      testID={props.testID ?? "ptilo_gesture_command_layer"}
      style={{ flexDirection: "column", rowGap: 8 }}
    >
      {props.enabled() && props.showLiveHud() ? (
        <View
          testID="ptilo_gesture_live_hud"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 14,
            backgroundColor: scheme().surfaceContainer,
            borderWidth: 1,
            borderColor: scheme().outlineVariant,
            columnGap: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <VenireGlyph name="gesture" size={16} color={() => scheme().primary} />
            <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
              {`手势命令 · ${scopes().join(" / ")}`}
            </Text>
          </View>
          {props.lastHudMessage && props.lastHudMessage().length > 0 ? (
            <Text
              testID="ptilo_gesture_hud_message"
              style={{ fontSize: 11, fontWeight: "600", color: scheme().primary }}
            >
              {props.lastHudMessage()}
            </Text>
          ) : null}
        </View>
      ) : null}
      {props.children}
    </View>
  );
}
