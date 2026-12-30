/**
 * 1:1 NSH port of `workspace_bubble_bar_overlay.dart`.
 */

import { Text, View } from "nsh";
import {
  BubbleBarVisualState,
  MobileBubblePlacement,
  WorkspaceBubbleController,
  resolveBubblePalette,
  resolveMobileBubblePlacement,
  withAlpha,
  workspaceInstanceOrdinal,
} from "./bubble_widgets_shared";
import {
  ExpandedTopBarToolsStrip,
  FloatingToolsBubble,
  FusedCornerCapsule,
  WorkspaceBubbleAvatar,
  WorkspaceBubbleTile,
  type BubbleAvatarImageBuilder,
  type CollapsedTopBarToolsConfig,
} from "./bubble_widgets_avatar";
import { OverflowWorkspacesCard } from "./bubble_widgets_topbar";

export interface FloatingWorkspaceBubbleButtonProps {
  readonly controller: WorkspaceBubbleController;
  readonly isDark?: boolean;
  readonly onDismissWorkspace?: (workspaceId: string) => void;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function FloatingWorkspaceBubbleButton(props: FloatingWorkspaceBubbleButtonProps) {
  const { controller, isDark = false, imageBuilder } = props;
  const workspaces = controller.workspaces;
  if (workspaces.length === 0) return null;

  const palette = resolveBubblePalette(isDark);
  const current = controller.activeWorkspace ?? workspaces[0];
  const focused = controller.isWorkspaceFocused && current.workspaceId === controller.selectedWorkspaceId;

  return (
    <View
      testID={`floating_workspace_bubble_${current.workspaceId}`}
      role="button"
      accessibilityLabel={`工作区气泡，当前 ${workspaces.length} 个，点击展开`}
      accessibilityState={{ selected: focused }}
      onPress={() => controller.toggleBarExpanded()}
      class="items-center justify-center relative"
      style={{
        width: 56,
        height: 56,
        borderRadius: focused ? 20 : 28,
        backgroundColor: focused ? palette.primaryContainer : palette.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: focused ? withAlpha(palette.primary, 0.45) : palette.hairline,
      }}
    >
      <WorkspaceBubbleAvatar
        workspace={current}
        selected={focused}
        size={40}
        isDark={isDark}
        instanceOrdinal={workspaceInstanceOrdinal(current, workspaces)}
        imageBuilder={imageBuilder}
      />
      {workspaces.length > 1 ? (
        <View style={{ position: "absolute", top: 3, right: 3, paddingLeft: 5, paddingRight: 5, paddingTop: 1, paddingBottom: 1, borderRadius: 999, backgroundColor: palette.primary }}>
          <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>{`${workspaces.length}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface WorkspaceBubbleBarOverlayProps {
  readonly controller: WorkspaceBubbleController;
  readonly isPhone: boolean;
  readonly hasSideRail?: boolean;
  readonly sideRailInset?: number;
  readonly hideCollapsedPhoneBubble?: boolean;
  readonly mobileBubblePlacement?: MobileBubblePlacement;
  readonly workspaceBubblesInBottomDock?: boolean;
  readonly collapsedTopBarTools?: CollapsedTopBarToolsConfig;
  readonly topBarCollapsed?: boolean;
  readonly topBarToolsExpanded?: boolean;
  readonly onTopBarToolsExpandedChange?: (expanded: boolean) => void;
  readonly predictiveBackEnabled?: boolean;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onDismissWorkspace: (workspaceId: string) => void;
  readonly onOpenDiscoverFeed: () => void;
  readonly isDark?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function WorkspaceBubbleBarOverlay(props: WorkspaceBubbleBarOverlayProps) {
  const {
    controller,
    isPhone,
    hasSideRail = false,
    sideRailInset = 88,
    hideCollapsedPhoneBubble = false,
    mobileBubblePlacement = MobileBubblePlacement.floatingAboveDock,
    workspaceBubblesInBottomDock = false,
    collapsedTopBarTools,
    topBarCollapsed = false,
    topBarToolsExpanded = false,
    onTopBarToolsExpandedChange,
    onSelectWorkspace,
    onDismissWorkspace,
    onOpenDiscoverFeed,
    isDark = false,
    imageBuilder,
  } = props;

  const hasWorkspaces = controller.workspaces.length > 0;
  const hasCollapsedTools =
    isPhone &&
    !hideCollapsedPhoneBubble &&
    topBarCollapsed &&
    Boolean(collapsedTopBarTools && collapsedTopBarTools.items.length > 0);
  if (!hasWorkspaces && !hasCollapsedTools) return null;

  const placementDecision = resolveMobileBubblePlacement({
    isPhone,
    hasWorkspaces,
    placement: mobileBubblePlacement,
    barState: controller.barState,
    topBarCollapsed,
    workspaceBubblesInBottomDock,
    isWorkspaceFocused: controller.isWorkspaceFocused,
  });
  const topBarHandlesBubble = placementDecision.topBarHandlesExpandedBubble && hideCollapsedPhoneBubble;
  const isBarExpanded = hasWorkspaces && controller.barState === BubbleBarVisualState.expanded && !topBarHandlesBubble;
  const isToolsOnlyExpanded = !hasWorkspaces && hasCollapsedTools && topBarToolsExpanded;
  const showCollapsedPhoneBubble = isPhone && !hideCollapsedPhoneBubble;
  const showHost =
    hasCollapsedTools || showCollapsedPhoneBubble || isBarExpanded || (!isPhone && !hasSideRail && !workspaceBubblesInBottomDock);
  if (!showHost) return null;

  const palette = resolveBubblePalette(isDark);
  const isPhoneCollapsed = isPhone && !isBarExpanded;
  const overflowItems = controller.overflowWorkspaces();
  const barBottom = isPhoneCollapsed ? 80 : isPhone ? 16 : 18;
  const startInset = hasSideRail && !isPhone ? sideRailInset : 14;

  const renderBar = () => {
    if (!hasWorkspaces && hasCollapsedTools && collapsedTopBarTools) {
      return topBarToolsExpanded ? (
        <ExpandedTopBarToolsStrip config={collapsedTopBarTools} fused={false} isDark={isDark} onDismiss={() => onTopBarToolsExpandedChange?.(false)} />
      ) : (
        <FloatingToolsBubble config={collapsedTopBarTools} isDark={isDark} onExpand={() => onTopBarToolsExpandedChange?.(true)} />
      );
    }

    switch (controller.barState) {
      case BubbleBarVisualState.stashed: {
        const returnDirectly = controller.workspaces.length === 1 && !hasCollapsedTools;
        return (
          <View
            testID="bubble_bar_stashed"
            role="button"
            accessibilityLabel={`恢复已收纳的工作区气泡（共 ${controller.workspaces.length} 个）`}
            onPress={() => {
              if (returnDirectly) onSelectWorkspace(controller.workspaces[0].workspaceId);
              else controller.setBarState(BubbleBarVisualState.collapsed);
            }}
            class="flex-row items-center"
            style={{ borderRadius: 999, backgroundColor: withAlpha(palette.inverseSurface, 0.92), paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 8, gap: 8 }}
          >
            <View style={{ width: 24, height: 4, borderRadius: 999, backgroundColor: withAlpha(palette.onInverseSurface, 0.78) }} />
            <Text style={{ fontSize: 11, fontWeight: "800", color: palette.onInverseSurface }}>{`${controller.workspaces.length}`}</Text>
          </View>
        );
      }

      case BubbleBarVisualState.collapsed: {
        if (isPhone) {
          return (
            <FusedCornerCapsule
              controller={controller}
              collapsedTopBarTools={hasCollapsedTools ? collapsedTopBarTools : undefined}
              isDark={isDark}
              onExpand={() => controller.setBarState(BubbleBarVisualState.expanded)}
              onSelectWorkspace={onSelectWorkspace}
              onDismissWorkspace={onDismissWorkspace}
              imageBuilder={imageBuilder}
            />
          );
        }
        const visible = controller.visibleCollapsedBubbles();
        const extra = Math.max(0, controller.workspaces.length - visible.length);
        const returnDirectly = controller.workspaces.length === 1 && !hasCollapsedTools;
        const stackWidth = 38 + Math.max(0, visible.length - 1) * 28;
        return (
          <View
            testID="bubble_bar_desktop_collapsed"
            role="button"
            accessibilityLabel={returnDirectly ? `返回 ${visible[0].displayTitle}` : `展开工作区气泡栏，当前共 ${controller.workspaces.length} 个`}
            onPress={() => {
              if (returnDirectly) onSelectWorkspace(visible[0].workspaceId);
              else controller.setBarState(BubbleBarVisualState.expanded);
            }}
            class="flex-row items-center"
            style={{ borderRadius: 999, backgroundColor: palette.surfaceContainerHigh, borderWidth: 1, borderColor: palette.hairline, paddingLeft: 6, paddingRight: 8, paddingTop: 5, paddingBottom: 5, gap: 6 }}
          >
            <View style={{ position: "relative", width: stackWidth, height: 38 }}>
              {visible.map((ws, i) => (
                <View style={{ position: "absolute", left: i * 28, top: 0 }}>
                  <WorkspaceBubbleAvatar
                    workspace={ws}
                    selected={controller.isWorkspaceFocused && ws.workspaceId === controller.selectedWorkspaceId}
                    size={38}
                    isDark={isDark}
                    instanceOrdinal={workspaceInstanceOrdinal(ws, controller.workspaces)}
                    imageBuilder={imageBuilder}
                  />
                </View>
              ))}
            </View>
            {extra > 0 ? (
              <View style={{ paddingLeft: 6, paddingRight: 6, paddingTop: 2, paddingBottom: 2, borderRadius: 999, backgroundColor: palette.primary }}>
                <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>{`+${extra}`}</Text>
              </View>
            ) : null}
          </View>
        );
      }

      case BubbleBarVisualState.expanded: {
        const visible = controller.visibleExpandedBubbles();
        const overflowCount = overflowItems.length;
        return (
          <View
            testID="bubble_bar_expanded"
            style={{ borderRadius: 28, backgroundColor: palette.surfaceContainerHigh, borderWidth: 1, borderColor: palette.hairline, overflow: "hidden" }}
          >
            {hasCollapsedTools && collapsedTopBarTools ? (
              <View>
                <ExpandedTopBarToolsStrip config={collapsedTopBarTools} fused isDark={isDark} onDismiss={() => controller.setBarState(BubbleBarVisualState.collapsed)} />
                <View style={{ height: 1, marginLeft: 14, marginRight: 14, backgroundColor: palette.hairline }} />
              </View>
            ) : null}
            <View class="flex-row items-center" style={{ paddingLeft: 10, paddingRight: 10, paddingTop: 7, paddingBottom: 7, gap: 8 }}>
              {visible.map((ws) => (
                <WorkspaceBubbleTile
                  workspace={ws}
                  selected={controller.isWorkspaceFocused && ws.workspaceId === controller.selectedWorkspaceId}
                  isDark={isDark}
                  instanceOrdinal={workspaceInstanceOrdinal(ws, controller.workspaces)}
                  onTap={() => onSelectWorkspace(ws.workspaceId)}
                  imageBuilder={imageBuilder}
                />
              ))}
              <View style={{ width: 1, height: 24, backgroundColor: palette.hairline }} />
              <View class="flex-row items-center" style={{ gap: 2 }}>
                {overflowCount > 0 ? (
                  <View
                    role="button"
                    accessibilityLabel={`展开更多工作区（+${overflowCount}）`}
                    accessibilityState={{ selected: controller.overflowOpen }}
                    onPress={() => controller.toggleOverflow()}
                    class="items-center justify-center"
                    style={{ height: 38, paddingLeft: 10, paddingRight: 10, borderRadius: 12, backgroundColor: controller.overflowOpen ? palette.primaryContainer : palette.secondaryContainer }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "800", color: controller.overflowOpen ? palette.onPrimaryContainer : palette.onSecondaryContainer }}>
                      {`+${overflowCount}`}
                    </Text>
                  </View>
                ) : null}
                <View role="button" accessibilityLabel="返回主界面打开新工作区" onPress={onOpenDiscoverFeed} class="items-center justify-center" style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: palette.secondaryContainer }}>
                  <Text style={{ fontSize: 16, color: palette.onSecondaryContainer }}>＋</Text>
                </View>
                <View
                  role="button"
                  accessibilityLabel="收起气泡栏"
                  onPress={() =>
                    controller.setBarState(
                      isPhone || hasSideRail || workspaceBubblesInBottomDock
                        ? BubbleBarVisualState.collapsed
                        : BubbleBarVisualState.stashed,
                    )
                  }
                  class="items-center justify-center"
                  style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: palette.secondaryContainer }}
                >
                  <Text style={{ fontSize: 14, color: palette.onSecondaryContainer }}>⌄</Text>
                </View>
              </View>
            </View>
          </View>
        );
      }
    }
  };

  return (
    <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}>
      {isBarExpanded || isToolsOnlyExpanded ? (
        <View
          role="button"
          accessibilityLabel="点击空白处收起工作区气泡栏"
          onPress={() => {
            if (isBarExpanded) controller.setBarState(BubbleBarVisualState.collapsed);
            if (topBarToolsExpanded) onTopBarToolsExpandedChange?.(false);
          }}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: palette.scrim }}
        />
      ) : null}

      {isBarExpanded && controller.overflowOpen && overflowItems.length > 0 ? (
        <View style={{ position: "absolute", left: isPhone ? 16 : startInset, right: isPhone ? 16 : undefined, bottom: 86 }}>
          <OverflowWorkspacesCard items={overflowItems} isDark={isDark} imageBuilder={imageBuilder} onSelect={onSelectWorkspace} onDismiss={onDismissWorkspace} />
        </View>
      ) : null}

      <View
        style={{
          position: "absolute",
          bottom: barBottom,
          left: isPhoneCollapsed ? undefined : isPhone ? 16 : startInset,
          right: isPhoneCollapsed || (!hasWorkspaces && isToolsOnlyExpanded) ? 16 : undefined,
        }}
      >
        {renderBar()}
      </View>
    </View>
  );
}
