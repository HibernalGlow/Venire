/**
 * 1:1 NSH port of `bottom_bar_workspace_chip.dart` and `sidebar_workspace_bubbles.dart`.
 */

import { Scroll, Text, View } from "nsh";
import {
  BubbleBarVisualState,
  WorkspaceBubbleController,
  WorkspaceWindowMode,
  isSquareBubble,
  resolveBubblePalette,
  withAlpha,
  workspaceBubbleSubtitle,
  workspaceInstanceOrdinal,
  type WorkspaceBubbleItem,
} from "./bubble_widgets_shared";
import {
  WorkspaceBubbleAvatar,
  type BubbleAvatarImageBuilder,
} from "./bubble_widgets_avatar";

export interface BottomBarWorkspaceChipProps {
  readonly controller: WorkspaceBubbleController;
  readonly isDark?: boolean;
  readonly onSelectWorkspace?: (workspaceId: string) => void;
  readonly onCollapseToFeed?: () => void;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function BottomBarWorkspaceChip(props: BottomBarWorkspaceChipProps) {
  const { controller, isDark = false, onSelectWorkspace, onCollapseToFeed, imageBuilder } = props;
  if (controller.workspaces.length === 0) return null;

  const palette = resolveBubblePalette(isDark);
  const visible = controller.visibleCollapsedBubbles();
  const extra = Math.max(0, controller.workspaces.length - visible.length);
  const isFocused = controller.isWorkspaceFocused;
  const isExpanded = controller.barState === BubbleBarVisualState.expanded;

  const semanticLabel =
    controller.workspaces.length === 1
      ? isFocused
        ? `返回发现流（当前：${controller.workspaces[0].displayTitle}）`
        : `返回 ${controller.workspaces[0].displayTitle}`
      : `工作区气泡入口（点击展开，左右滑动切换），当前共 ${controller.workspaces.length} 个`;

  const handleTap = () => {
    if (!controller.isWorkspaceFocused) {
      const targetId = controller.selectedWorkspaceId ?? controller.workspaces[0]?.workspaceId ?? null;
      if (targetId) {
        if (onSelectWorkspace) onSelectWorkspace(targetId);
        else controller.selectWorkspace(targetId, { collapseBar: true });
      }
    } else if (controller.workspaces.length === 1) {
      if (onCollapseToFeed) onCollapseToFeed();
      else controller.collapseToFeed();
    } else {
      controller.toggleBarExpanded();
    }
  };

  const bgColor = isFocused || isExpanded ? palette.secondaryContainer : palette.surfaceContainerHigh;
  const borderColor = isFocused || isExpanded ? withAlpha(palette.primary, 0.35) : withAlpha(palette.hairline, 0.85);
  const stackWidth = 30 + Math.max(0, visible.length - 1) * 20;

  return (
    <View
      testID="bottom_bar_workspace_chip"
      role="button"
      accessibilityLabel={semanticLabel}
      accessibilityState={{ selected: isFocused || isExpanded }}
      onPress={handleTap}
      class="flex-row items-center"
      style={{ height: 38, paddingLeft: 5, paddingRight: 5, borderRadius: 999, backgroundColor: bgColor, borderWidth: 1, borderColor }}
    >
      <View style={{ position: "relative", width: stackWidth, height: 30 }}>
        {visible.map((ws, i) => {
          const isSelected = isFocused && ws.workspaceId === controller.selectedWorkspaceId;
          return (
            <View
              testID={`bottom_bar_workspace_bubble_${ws.workspaceId}`}
              role="button"
              accessibilityLabel={`切换到 ${ws.displayTitle}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                if (isSelected) return;
                if (onSelectWorkspace) onSelectWorkspace(ws.workspaceId);
                else controller.selectWorkspace(ws.workspaceId, { collapseBar: true });
              }}
              style={{ position: "absolute", left: i * 20, top: 0 }}
            >
              <WorkspaceBubbleAvatar
                workspace={ws}
                selected={isSelected}
                size={30}
                isDark={isDark}
                instanceOrdinal={workspaceInstanceOrdinal(ws, controller.workspaces)}
                imageBuilder={imageBuilder}
              />
            </View>
          );
        })}
      </View>
      {extra > 0 ? (
        <View style={{ marginLeft: 4, paddingLeft: 6, paddingRight: 6, paddingTop: 2, paddingBottom: 2, borderRadius: 999, backgroundColor: palette.primary }}>
          <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>{`+${extra}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface SidebarWorkspaceBubblesProps {
  readonly controller: WorkspaceBubbleController;
  readonly sidebarExpanded: boolean;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onDismissWorkspace: (workspaceId: string) => void;
  readonly maxInline?: number;
  readonly embedFloatingStrip?: boolean;
  readonly autoCompactNavEnabled?: boolean;
  readonly onToggleAutoCompactNav?: () => void;
  readonly isDark?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function SidebarWorkspaceBubbles(props: SidebarWorkspaceBubblesProps) {
  const {
    controller,
    sidebarExpanded,
    onSelectWorkspace,
    onDismissWorkspace,
    maxInline = 3,
    embedFloatingStrip = false,
    autoCompactNavEnabled = false,
    onToggleAutoCompactNav,
    isDark = false,
    imageBuilder,
  } = props;
  const items = controller.workspaces;
  if (items.length === 0) return null;

  const palette = resolveBubblePalette(isDark);
  const isExpandedBar = controller.barState === BubbleBarVisualState.expanded;
  const focused = controller.isWorkspaceFocused;
  const isFloating = controller.windowMode === WorkspaceWindowMode.floating;
  const activeId = controller.activeWorkspace?.workspaceId ?? null;

  const renderEntry = (ws: WorkspaceBubbleItem, expandedRow: boolean) => {
    const selected = focused && ws.workspaceId === controller.selectedWorkspaceId;
    const subtitle = workspaceBubbleSubtitle(ws);
    if (!expandedRow) {
      return (
        <View
          testID={`sidebar_workspace_bubble_${ws.workspaceId}`}
          role="button"
          accessibilityLabel={`切换到 ${ws.displayTitle}`}
          accessibilityState={{ selected }}
          onPress={() => onSelectWorkspace(ws.workspaceId)}
          class="items-center justify-center relative"
          style={{ width: 44, height: 44, borderRadius: isSquareBubble(ws) ? 12 : 999 }}
        >
          <WorkspaceBubbleAvatar workspace={ws} selected={selected} size={38} isDark={isDark} imageBuilder={imageBuilder} />
          {(ws.itemCount ?? 0) > 0 ? (
            <View style={{ position: "absolute", right: 0, bottom: 0, paddingLeft: 4, paddingRight: 4, paddingTop: 1, paddingBottom: 1, borderRadius: 999, backgroundColor: palette.tertiary }}>
              <Text style={{ fontSize: 10, fontWeight: "800", color: palette.onTertiary }}>{`${ws.itemCount}`}</Text>
            </View>
          ) : null}
        </View>
      );
    }

    return (
      <View
        testID={`sidebar_workspace_bubble_${ws.workspaceId}`}
        role="button"
        accessibilityLabel={`切换到 ${ws.displayTitle}`}
        accessibilityState={{ selected }}
        onPress={() => onSelectWorkspace(ws.workspaceId)}
        class="flex-row items-center min-w-0"
        style={{
          borderRadius: selected ? 14 : 999,
          backgroundColor: selected ? palette.primaryContainer : palette.surfaceContainerHigh,
          borderWidth: selected ? 1 : 0,
          borderColor: selected ? withAlpha(palette.primary, 0.35) : "transparent",
          paddingLeft: 8,
          paddingRight: 8,
          paddingTop: 6,
          paddingBottom: 6,
          gap: 8,
        }}
      >
        <WorkspaceBubbleAvatar workspace={ws} selected={selected} size={30} isDark={isDark} imageBuilder={imageBuilder} />
        <View class="flex-1 min-w-0">
          <Text class="truncate" style={{ fontSize: 12, fontWeight: selected ? "700" : "600", color: selected ? palette.onPrimaryContainer : palette.onSurface }}>
            {ws.displayTitle}
          </Text>
          {subtitle.length > 0 ? (
            <Text class="truncate" style={{ fontSize: 10.5, color: palette.onSurfaceVariant }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View
          role="button"
          accessibilityLabel={`关闭 ${ws.displayTitle} 工作区`}
          onPress={() => onDismissWorkspace(ws.workspaceId)}
          class="items-center justify-center"
          style={{ width: 24, height: 24, borderRadius: 12 }}
        >
          <Text style={{ fontSize: 13, color: palette.onSurfaceVariant }}>×</Text>
        </View>
      </View>
    );
  };

  if (embedFloatingStrip) {
    return (
      <View
        testID="sidebar_embedded_bubble_strip"
        style={{ paddingLeft: sidebarExpanded ? 10 : 6, paddingRight: sidebarExpanded ? 10 : 6, paddingTop: 6, paddingBottom: 6, gap: 6 }}
      >
        <View style={{ height: 1, backgroundColor: palette.hairline, marginBottom: 4 }} />
        {sidebarExpanded ? (
          <View class="flex-row items-center justify-between" style={{ gap: 4 }}>
            <Text class="truncate flex-1" style={{ fontSize: 11, fontWeight: "600", color: palette.onSurfaceVariant }}>
              {`工作区气泡 (${items.length})`}
            </Text>
            {onToggleAutoCompactNav ? (
              <View
                testID="sidebar_toggle_auto_compact_nav"
                role="button"
                accessibilityLabel={autoCompactNavEnabled ? "已开启空间不足自动横排导航，点击关闭" : "开启空间不足自动横排导航"}
                accessibilityState={{ selected: autoCompactNavEnabled }}
                onPress={onToggleAutoCompactNav}
                style={{ padding: 4, borderRadius: 8, backgroundColor: autoCompactNavEnabled ? palette.primaryContainer : "transparent" }}
              >
                <Text style={{ fontSize: 11, color: autoCompactNavEnabled ? palette.onPrimaryContainer : palette.onSurfaceVariant }}>⊞</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <Scroll style={{ maxHeight: 280 }}>
          <View style={{ gap: 6, alignItems: sidebarExpanded ? "stretch" : "center" }}>
            {items.map((ws) => renderEntry(ws, sidebarExpanded))}
          </View>
        </Scroll>

        {focused ? (
          <View
            class={sidebarExpanded ? "flex-row items-center justify-center" : "items-center"}
            style={{ gap: 2, marginTop: 4, padding: 2, borderRadius: 18, backgroundColor: palette.surfaceContainerHigh, borderWidth: 1, borderColor: palette.hairline }}
          >
            <View testID="sidebar_strip_add_feed" role="button" accessibilityLabel="回到主界面添加气泡" onPress={() => controller.collapseToFeed()} class="items-center justify-center" style={{ width: 32, height: 30, borderRadius: 12, backgroundColor: palette.secondaryContainer }}>
              <Text style={{ fontSize: 15, color: palette.onSecondaryContainer }}>＋</Text>
            </View>
            <View
              testID="sidebar_strip_toggle_floating"
              role="button"
              accessibilityLabel={isFloating ? "切换为独占全屏" : "切换为悬浮窗口"}
              accessibilityState={{ selected: isFloating }}
              onPress={() => controller.toggleFloatingMode()}
              class="items-center justify-center"
              style={{ width: 32, height: 30, borderRadius: 12, backgroundColor: isFloating ? palette.primaryContainer : palette.secondaryContainer }}
            >
              <Text style={{ fontSize: 12, color: isFloating ? palette.onPrimaryContainer : palette.onSecondaryContainer }}>{isFloating ? "⤢" : "◱"}</Text>
            </View>
            <View testID="sidebar_strip_collapse" role="button" accessibilityLabel="收起气泡" onPress={() => controller.collapseToFeed()} class="items-center justify-center" style={{ width: 32, height: 30, borderRadius: 12, backgroundColor: palette.secondaryContainer }}>
              <Text style={{ fontSize: 13, color: palette.onSecondaryContainer }}>⌄</Text>
            </View>
            {activeId ? (
              <View testID="sidebar_strip_close" role="button" accessibilityLabel="关闭当前工作区" onPress={() => onDismissWorkspace(activeId)} class="items-center justify-center" style={{ width: 32, height: 30, borderRadius: 12, backgroundColor: palette.secondaryContainer }}>
                <Text style={{ fontSize: 14, color: palette.danger }}>×</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  }

  const inlineItems = items.slice(0, maxInline);
  const overflowCount = Math.max(0, items.length - inlineItems.length);

  return (
    <View style={{ paddingLeft: sidebarExpanded ? 12 : 8, paddingRight: sidebarExpanded ? 12 : 8, paddingTop: 6, paddingBottom: 6, gap: 6 }}>
      <View style={{ height: 1, backgroundColor: palette.hairline }} />
      {sidebarExpanded ? (
        <View class="flex-row items-center justify-between" style={{ paddingLeft: 4, paddingRight: 4 }}>
          <Text class="truncate flex-1" style={{ fontSize: 11, fontWeight: "600", color: palette.onSurfaceVariant }}>
            {`工作区气泡 (${items.length})`}
          </Text>
          {overflowCount > 0 ? (
            <View
              role="button"
              accessibilityLabel={`展开更多工作区，共多出 ${overflowCount} 个`}
              accessibilityState={{ selected: isExpandedBar }}
              onPress={() => controller.toggleBarExpanded()}
              style={{ paddingLeft: 8, paddingRight: 8, paddingTop: 3, paddingBottom: 3, borderRadius: 999, backgroundColor: isExpandedBar ? palette.primaryContainer : palette.surfaceContainerHigh }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: "700", color: isExpandedBar ? palette.onPrimaryContainer : palette.onSurfaceVariant }}>
                {`+${overflowCount} 展开`}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: 6, alignItems: sidebarExpanded ? "stretch" : "center" }}>
        {inlineItems.map((ws) => renderEntry(ws, sidebarExpanded))}
      </View>

      {!sidebarExpanded && (overflowCount > 0 || items.length > 1) ? (
        <View
          role="button"
          accessibilityLabel={overflowCount > 0 ? `展开更多工作区气泡（+${overflowCount}）` : "展开工作区气泡栏"}
          accessibilityState={{ selected: isExpandedBar }}
          onPress={() => controller.toggleBarExpanded()}
          class="self-center"
          style={{ paddingLeft: 10, paddingRight: 10, paddingTop: 4, paddingBottom: 4, borderRadius: 999, backgroundColor: isExpandedBar ? palette.primary : palette.secondaryContainer }}
        >
          <Text style={{ fontSize: 10.5, fontWeight: "800", color: isExpandedBar ? palette.onPrimary : palette.onSecondaryContainer }}>
            {overflowCount > 0 ? `+${overflowCount}` : "•••"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
