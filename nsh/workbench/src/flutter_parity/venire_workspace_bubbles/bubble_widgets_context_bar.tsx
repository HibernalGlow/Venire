/**
 * 1:1 NSH port of `workspace_context_bottom_bar.dart`.
 */

import { Scroll, Text, View } from "nsh";
import {
  WorkspaceBottomBarCustomizationController,
  WorkspaceBottomBarPlacement,
  WorkspaceWindowMode,
  normalizeBottomBarRules,
  resolveBubblePalette,
  withAlpha,
  type WorkspaceBottomBarAction,
} from "./bubble_widgets_shared";

export interface WorkspaceContextBottomBarProps {
  readonly onMinimize?: () => void;
  readonly onPopOutToBubble?: () => void;
  readonly onClose?: () => void;
  readonly onToggleFloating?: () => void;
  readonly windowMode?: WorkspaceWindowMode;
  readonly stageHostsWindowActions?: boolean;
  readonly trailingBubbleSlot?: unknown;
  readonly hasContextActions?: boolean;
  readonly actionSize?: number;
  readonly useRhythmConnectedBar?: boolean;
  readonly barTestTag?: string;
  readonly minimizeTestTag?: string;
  readonly closeTestTag?: string;
  readonly contextActions?: readonly unknown[];
  readonly contextActionItems?: readonly WorkspaceBottomBarAction[];
  readonly customizationScopeId?: string;
  readonly customizationController?: WorkspaceBottomBarCustomizationController;
  readonly isDark?: boolean;
}

export function WorkspaceContextBottomBar(props: WorkspaceContextBottomBarProps) {
  const {
    onMinimize,
    onPopOutToBubble,
    onClose,
    onToggleFloating,
    windowMode = WorkspaceWindowMode.fullscreen,
    stageHostsWindowActions = false,
    trailingBubbleSlot,
    hasContextActions = false,
    actionSize = 38,
    useRhythmConnectedBar = true,
    barTestTag = "workspace_context_bottom_bar",
    minimizeTestTag = "workspace_bottom_minimize",
    closeTestTag = "workspace_bottom_close",
    contextActions = [],
    contextActionItems = [],
    customizationScopeId,
    customizationController = WorkspaceBottomBarCustomizationController.instance,
    isDark = false,
  } = props;

  const palette = resolveBubblePalette(isDark);
  const inBubble = Boolean(onMinimize || onClose);
  const hostedByStage =
    inBubble && windowMode === WorkspaceWindowMode.floating && stageHostsWindowActions;
  const effectiveHasContext =
    hasContextActions || contextActionItems.length > 0 || contextActions.length > 0;
  if (hostedByStage && !effectiveHasContext) return null;

  const rhythmMode =
    inBubble && windowMode !== WorkspaceWindowMode.floating && useRhythmConnectedBar;
  const isFloating = windowMode === WorkspaceWindowMode.floating;

  const leading: WorkspaceBottomBarAction[] = [];
  if (!hostedByStage) {
    if (onMinimize) {
      leading.push({
        id: "minimize",
        testID: minimizeTestTag,
        label: "收起",
        tooltip: "收起为气泡",
        selected: rhythmMode,
        icon: "⌄",
        onPressed: onMinimize,
      });
    } else if (onPopOutToBubble) {
      leading.push({
        id: "pop_out_bubble",
        testID: "special_panel_pop_out_bubble",
        label: "气泡",
        tooltip: "转为悬浮气泡",
        icon: "↗",
        onPressed: onPopOutToBubble,
      });
    }
    if (inBubble && onToggleFloating) {
      leading.push({
        id: "toggle_floating",
        testID: "workspace_toggle_floating_mode",
        label: isFloating ? "全屏" : "悬浮",
        tooltip: isFloating ? "切换为独占全屏" : "切换为悬浮台",
        selected: isFloating,
        icon: isFloating ? "⤢" : "◱",
        onPressed: onToggleFloating,
      });
    }
  }

  const trailing: WorkspaceBottomBarAction[] = [];
  if (!hostedByStage && onClose) {
    trailing.push({
      id: "close",
      testID: closeTestTag,
      label: "关闭",
      tooltip: "关闭",
      isDestructive: true,
      icon: "×",
      onPressed: onClose,
    });
  }

  const unified = [...leading, ...contextActionItems, ...trailing];
  const scopeId = customizationScopeId ?? barTestTag;
  const config = customizationController.configFor(scopeId);
  const rules = normalizeBottomBarRules(config, unified);
  const byId = new Map(unified.map((a) => [a.id, a]));

  const visible: WorkspaceBottomBarAction[] = [];
  const overflow: WorkspaceBottomBarAction[] = [];
  for (const rule of rules) {
    const action = byId.get(rule.id);
    if (!action) continue;
    if (rule.placement === WorkspaceBottomBarPlacement.visible) visible.push(action);
    else if (rule.placement === WorkspaceBottomBarPlacement.overflow) overflow.push(action);
  }
  if (visible.length === 0 && overflow.length === 0 && unified.length > 0) {
    visible.push(...unified);
  }

  return (
    <View style={{ paddingLeft: 12, paddingRight: 12 }}>
      <Scroll horizontal>
        <View
          testID={barTestTag}
          class="flex-row items-center"
          style={{
            borderRadius: 999,
            backgroundColor: hostedByStage
              ? palette.surfaceContainerHigh
              : rhythmMode
                ? withAlpha(palette.surfaceContainerLow, 0.94)
                : palette.surfaceContainerHigh,
            borderWidth: 1,
            borderColor: palette.hairline,
            paddingLeft: rhythmMode && !hostedByStage ? 8 : 10,
            paddingRight: rhythmMode && !hostedByStage ? 8 : 10,
            paddingTop: 6,
            paddingBottom: 6,
            gap: rhythmMode && !hostedByStage ? 6 : 8,
          }}
        >
          {visible.length > 0 || overflow.length > 0 ? (
            <View class="flex-row items-center" style={{ gap: 2 }}>
              {visible.map((action, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === visible.length - 1 && overflow.length === 0;
                const fg = action.isDestructive
                  ? palette.danger
                  : action.selected
                    ? palette.onPrimaryContainer
                    : palette.onSecondaryContainer;
                return (
                  <View
                    testID={action.testID}
                    role="button"
                    accessibilityLabel={action.tooltip ?? action.label}
                    accessibilityState={{
                      selected: Boolean(action.selected),
                      disabled: action.enabled === false,
                    }}
                    onPress={action.enabled === false ? undefined : action.onPressed}
                    class="flex-row items-center justify-center"
                    style={{
                      height: actionSize,
                      paddingLeft: config.showLabels ? 12 : 10,
                      paddingRight: config.showLabels ? 12 : 10,
                      borderTopLeftRadius: isFirst ? 999 : 8,
                      borderBottomLeftRadius: isFirst ? 999 : 8,
                      borderTopRightRadius: isLast ? 999 : 8,
                      borderBottomRightRadius: isLast ? 999 : 8,
                      backgroundColor: action.selected
                        ? palette.primaryContainer
                        : palette.secondaryContainer,
                      gap: 5,
                    }}
                  >
                    <Text style={{ fontSize: 14, color: fg }}>
                      {typeof action.icon === "string" ? action.icon : "•"}
                    </Text>
                    {config.showLabels ? (
                      <Text
                        class="truncate"
                        style={{
                          fontSize: 12,
                          fontWeight: action.selected ? "700" : "600",
                          color: fg,
                        }}
                      >
                        {action.label}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
              {overflow.length > 0 ? (
                <View
                  role="button"
                  accessibilityLabel={`更多操作（共 ${overflow.length} 项）`}
                  onPress={overflow[0].onPressed}
                  class="items-center justify-center"
                  style={{
                    height: actionSize,
                    paddingLeft: 10,
                    paddingRight: 10,
                    borderTopLeftRadius: 8,
                    borderBottomLeftRadius: 8,
                    borderTopRightRadius: 999,
                    borderBottomRightRadius: 999,
                    backgroundColor: palette.secondaryContainer,
                  }}
                >
                  <Text style={{ fontSize: 13, color: palette.onSecondaryContainer }}>···</Text>
                </View>
              ) : null}
            </View>
          ) : null}
          {contextActions.map((node) => (
            <View>{node as any}</View>
          ))}
          {!hostedByStage &&
          windowMode !== WorkspaceWindowMode.floating &&
          trailingBubbleSlot ? (
            <View>{trailingBubbleSlot as any}</View>
          ) : null}
        </View>
      </Scroll>
    </View>
  );
}
