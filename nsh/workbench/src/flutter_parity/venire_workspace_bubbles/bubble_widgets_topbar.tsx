/**
 * 1:1 NSH port of `top_bar_workspace_bubble.dart` and shared `OverflowWorkspacesCard`.
 */

import { Scroll, Text, View } from "nsh";
import {
  BubbleBarVisualState,
  WorkspaceBubbleController,
  resolveBubblePalette,
  withAlpha,
  workspaceBubbleSubtitle,
  workspaceInstanceOrdinal,
  type WorkspaceBubbleItem,
} from "./bubble_widgets_shared";
import {
  WorkspaceBubbleAvatar,
  WorkspaceBubbleTile,
  type BubbleAvatarImageBuilder,
} from "./bubble_widgets_avatar";

export function OverflowWorkspacesCard(props: {
  readonly items: readonly WorkspaceBubbleItem[];
  readonly isDark: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
  readonly onSelect: (id: string) => void;
  readonly onDismiss: (id: string) => void;
}) {
  const { items, isDark, imageBuilder, onSelect, onDismiss } = props;
  const palette = resolveBubblePalette(isDark);
  return (
    <View
      style={{
        minWidth: 240,
        maxWidth: 312,
        maxHeight: 280,
        borderRadius: 24,
        backgroundColor: palette.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: palette.hairline,
        padding: 12,
        gap: 8,
      }}
    >
      <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: palette.onSurface }}>
          更多后台工作区
        </Text>
        <View
          style={{
            paddingLeft: 6,
            paddingRight: 6,
            paddingTop: 1,
            paddingBottom: 1,
            borderRadius: 999,
            backgroundColor: palette.primaryContainer,
          }}
        >
          <Text style={{ fontSize: 10.5, fontWeight: "700", color: palette.onPrimaryContainer }}>
            {`${items.length}`}
          </Text>
        </View>
      </View>
      <Scroll style={{ maxHeight: 220 }}>
        <View style={{ gap: 6 }}>
          {items.map((ws) => {
            const sub = workspaceBubbleSubtitle(ws);
            return (
              <View
                role="button"
                accessibilityLabel={`切换到 ${ws.displayTitle}`}
                onPress={() => onSelect(ws.workspaceId)}
                class="flex-row items-center"
                style={{
                  borderRadius: 12,
                  backgroundColor: palette.surfaceContainerLow,
                  paddingLeft: 10,
                  paddingRight: 8,
                  paddingTop: 7,
                  paddingBottom: 7,
                  gap: 8,
                }}
              >
                <WorkspaceBubbleAvatar workspace={ws} selected={false} size={30} isDark={isDark} imageBuilder={imageBuilder} />
                <View class="flex-1 min-w-0">
                  <Text class="truncate" style={{ fontSize: 12, fontWeight: "600", color: palette.onSurface }}>
                    {ws.displayTitle}
                  </Text>
                  {sub.length > 0 ? (
                    <Text class="truncate" style={{ fontSize: 10.5, color: palette.onSurfaceVariant }}>
                      {sub}
                    </Text>
                  ) : null}
                </View>
                <View
                  role="button"
                  accessibilityLabel={`关闭 ${ws.displayTitle}`}
                  onPress={() => onDismiss(ws.workspaceId)}
                  class="items-center justify-center"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: withAlpha(palette.dangerSurface, 0.72),
                  }}
                >
                  <Text style={{ fontSize: 13, color: palette.onDangerSurface }}>×</Text>
                </View>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

export interface TopBarInPlaceWorkspaceBubbleProps {
  readonly controller: WorkspaceBubbleController;
  readonly allowInPlaceExpand?: boolean;
  readonly onOpenDiscoverFeed?: () => void;
  readonly onSelectWorkspace?: (workspaceId: string) => void;
  readonly onDismissWorkspace?: (workspaceId: string) => void;
  readonly isDark?: boolean;
  readonly isHorizontal?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function TopBarInPlaceWorkspaceBubble(props: TopBarInPlaceWorkspaceBubbleProps) {
  const {
    controller,
    allowInPlaceExpand = true,
    onOpenDiscoverFeed,
    onSelectWorkspace,
    onDismissWorkspace,
    isDark = false,
    isHorizontal = true,
    imageBuilder,
  } = props;
  if (controller.workspaces.length === 0) return null;

  const palette = resolveBubblePalette(isDark);
  const visible = controller.visibleCollapsedBubbles();
  const extra = Math.max(0, controller.workspaces.length - visible.length);
  const expandedVisible = controller.visibleExpandedBubbles();
  const overflowItems = controller.overflowWorkspaces();
  const isFocused = controller.isWorkspaceFocused;
  const isExpanded = controller.barState === BubbleBarVisualState.expanded;

  const semanticLabel =
    controller.workspaces.length === 1
      ? !isFocused
        ? `返回工作区：${controller.workspaces[0].displayTitle}`
        : `工作区入口（点击原地展开工具条，滑动切换）：${controller.workspaces[0].displayTitle}`
      : `工作区入口（点击原地展开工具条，滑动切换），共 ${controller.workspaces.length} 个`;

  const handleTap = () => {
    if (!controller.isWorkspaceFocused) {
      const targetId = controller.selectedWorkspaceId ?? controller.workspaces[0]?.workspaceId ?? null;
      if (targetId) {
        if (onSelectWorkspace) onSelectWorkspace(targetId);
        else controller.selectWorkspace(targetId, { collapseBar: true });
      }
    } else if (allowInPlaceExpand) {
      controller.toggleBarExpanded();
    } else if (controller.workspaces.length === 1) {
      if (onOpenDiscoverFeed) onOpenDiscoverFeed();
      else controller.collapseToFeed();
    } else {
      controller.toggleBarExpanded();
    }
  };

  const handleDismiss = (id: string) => {
    if (onDismissWorkspace) onDismissWorkspace(id);
    else controller.dismissWorkspace(id);
    if (controller.workspaces.length === 0) {
      controller.setBarState(BubbleBarVisualState.collapsed);
    }
  };

  const bgColor = isExpanded ? palette.primaryContainer : isFocused ? palette.secondaryContainer : palette.surfaceContainerHigh;
  const borderColor = isExpanded || isFocused ? withAlpha(palette.primary, 0.35) : palette.hairline;
  const fgColor = isExpanded ? palette.onPrimaryContainer : isFocused ? palette.onSecondaryContainer : palette.onSurfaceVariant;
  const stackWidth = 30 + Math.max(0, visible.length - 1) * 20;

  return (
    <View style={{ position: "relative" }}>
      <View
        testID="top_bar_workspace_bubble"
        role="button"
        accessibilityLabel={semanticLabel}
        accessibilityState={{ selected: isExpanded || isFocused }}
        onPress={handleTap}
        class="flex-row items-center"
        style={{ height: 38, paddingLeft: 5, paddingRight: 6, borderRadius: isExpanded ? 14 : 999, backgroundColor: bgColor, borderWidth: 1, borderColor }}
      >
        <View style={{ position: "relative", width: stackWidth, height: 30 }}>
          {visible.map((ws, i) => (
            <View testID={`top_bar_workspace_bubble_${ws.workspaceId}`} style={{ position: "absolute", left: i * 20, top: 0 }}>
              <WorkspaceBubbleAvatar
                workspace={ws}
                selected={isFocused && ws.workspaceId === controller.selectedWorkspaceId}
                size={30}
                isDark={isDark}
                instanceOrdinal={workspaceInstanceOrdinal(ws, controller.workspaces)}
                imageBuilder={imageBuilder}
              />
            </View>
          ))}
        </View>
        {extra > 0 ? (
          <View style={{ marginLeft: 4, paddingLeft: 6, paddingRight: 6, paddingTop: 2, paddingBottom: 2, borderRadius: 999, backgroundColor: palette.primary }}>
            <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>{`+${extra}`}</Text>
          </View>
        ) : allowInPlaceExpand && isFocused ? (
          <Text style={{ marginLeft: 4, fontSize: 12, color: fgColor }}>{isExpanded ? "⌃" : "⌄"}</Text>
        ) : null}
      </View>

      {allowInPlaceExpand && isExpanded ? (
        <View testID="top_bar_inplace_workspace_toolbar" style={{ position: "absolute", top: 46, right: 0, zIndex: 50, gap: 8, alignItems: "flex-end" }}>
          <View
            class={isHorizontal ? "flex-row items-center" : "items-center"}
            style={{
              borderRadius: 28,
              backgroundColor: palette.surfaceContainerHigh,
              borderWidth: 1,
              borderColor: palette.hairline,
              paddingLeft: isHorizontal ? 8 : 6,
              paddingRight: isHorizontal ? 8 : 6,
              paddingTop: isHorizontal ? 6 : 8,
              paddingBottom: isHorizontal ? 6 : 8,
              gap: 8,
            }}
          >
            {expandedVisible.map((ws) => (
              <WorkspaceBubbleTile
                workspace={ws}
                selected={isFocused && ws.workspaceId === controller.selectedWorkspaceId}
                isDark={isDark}
                instanceOrdinal={workspaceInstanceOrdinal(ws, controller.workspaces)}
                onTap={() => {
                  controller.setBarState(BubbleBarVisualState.collapsed);
                  if (onSelectWorkspace) onSelectWorkspace(ws.workspaceId);
                  else controller.selectWorkspace(ws.workspaceId, { collapseBar: true });
                }}
                imageBuilder={imageBuilder}
              />
            ))}
            <View style={isHorizontal ? { width: 1, height: 26, backgroundColor: palette.hairline } : { width: 28, height: 1, backgroundColor: palette.hairline }} />
            <View class={isHorizontal ? "flex-row items-center" : "items-center"} style={{ gap: 2 }}>
              {overflowItems.length > 0 ? (
                <View
                  role="button"
                  accessibilityLabel={`展开更多工作区（+${overflowItems.length}）`}
                  accessibilityState={{ selected: controller.overflowOpen }}
                  onPress={() => controller.toggleOverflow()}
                  class="items-center justify-center"
                  style={{ height: 38, paddingLeft: 10, paddingRight: 10, borderRadius: 12, backgroundColor: controller.overflowOpen ? palette.primaryContainer : palette.secondaryContainer }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "800", color: controller.overflowOpen ? palette.onPrimaryContainer : palette.onSecondaryContainer }}>
                    {`+${overflowItems.length}`}
                  </Text>
                </View>
              ) : null}
              <View
                role="button"
                accessibilityLabel="返回主界面打开新工作区"
                onPress={() => {
                  controller.setBarState(BubbleBarVisualState.collapsed);
                  if (onOpenDiscoverFeed) onOpenDiscoverFeed();
                  else controller.collapseToFeed();
                }}
                class="items-center justify-center"
                style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: palette.secondaryContainer }}
              >
                <Text style={{ fontSize: 16, color: palette.onSecondaryContainer }}>＋</Text>
              </View>
              <View
                role="button"
                accessibilityLabel="收起工作区工具条"
                onPress={() => controller.setBarState(BubbleBarVisualState.collapsed)}
                class="items-center justify-center"
                style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: palette.secondaryContainer }}
              >
                <Text style={{ fontSize: 14, color: palette.onSecondaryContainer }}>{isHorizontal ? "⌄" : "⌃"}</Text>
              </View>
            </View>
          </View>
          {controller.overflowOpen && overflowItems.length > 0 ? (
            <OverflowWorkspacesCard
              items={overflowItems}
              isDark={isDark}
              imageBuilder={imageBuilder}
              onSelect={(id) => {
                controller.setBarState(BubbleBarVisualState.collapsed);
                if (onSelectWorkspace) onSelectWorkspace(id);
                else controller.selectWorkspace(id, { collapseBar: true });
              }}
              onDismiss={handleDismiss}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
