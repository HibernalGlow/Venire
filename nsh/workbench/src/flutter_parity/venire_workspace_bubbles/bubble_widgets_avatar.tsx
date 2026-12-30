/**
 * 1:1 NSH port of `workspace_bubble_avatar.dart` and `mobile_corner_tool_dock.dart`.
 */

import { Canvas, Text, View } from "nsh";
import {
  SpecialPanelKind,
  WorkspaceBubbleController,
  WorkspaceBubbleKind,
  resolveBubblePalette,
  withAlpha,
  workspaceInstanceOrdinal,
  type WorkspaceBubbleItem,
} from "./bubble_widgets_shared";

/** Optional image builder injected by host app (e.g. authenticated image view). */
export type BubbleAvatarImageBuilder = (url: string, size: number) => unknown;

function specialPanelSymbol(kind?: SpecialPanelKind): string {
  switch (kind) {
    case SpecialPanelKind.recommendedArtists:
      return "★";
    case SpecialPanelKind.quickReview:
      return "▶";
    case SpecialPanelKind.search:
      return "⌕";
    case SpecialPanelKind.localRanking:
      return "▤";
    case SpecialPanelKind.settings:
      return "⚙";
    default:
      return "★";
  }
}

export interface WorkspaceBubbleAvatarProps {
  readonly workspace: WorkspaceBubbleItem;
  readonly selected: boolean;
  readonly size: number;
  readonly instanceOrdinal?: number | null;
  readonly isDark?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function WorkspaceBubbleAvatar(props: WorkspaceBubbleAvatarProps) {
  const { workspace, selected, size, instanceOrdinal = null, isDark = false, imageBuilder } = props;
  const palette = resolveBubblePalette(isDark);
  const isNovel = workspace.kind === WorkspaceBubbleKind.novel;
  const isNovelSeries = workspace.kind === WorkspaceBubbleKind.novelSeries;
  const isSpecial = workspace.kind === WorkspaceBubbleKind.specialPanel;

  const cornerStyle = isSpecial
    ? {
        borderTopLeftRadius: size * 0.38,
        borderTopRightRadius: size * 0.16,
        borderBottomLeftRadius: size * 0.16,
        borderBottomRightRadius: size * 0.38,
      }
    : { borderRadius: isNovel ? 10 : isNovelSeries ? 12 : selected ? 14 : size / 2 };

  const borderColor = selected
    ? isNovel
      ? palette.tertiary
      : isSpecial
        ? palette.secondary
        : palette.primary
    : palette.surfaceContainerLowest;
  const containerColor = isNovel
    ? palette.tertiaryContainer
    : isSpecial
      ? palette.secondaryContainer
      : palette.primaryContainer;

  const avatarUrl = workspace.avatarUrl ?? "";
  const showImage = avatarUrl.length > 0 && Boolean(imageBuilder);
  const trimmedTitle = workspace.displayTitle.trim();
  const initials = trimmedTitle.length === 0 ? "P" : trimmedTitle.slice(0, 2);
  const progress = Math.max(0, Math.min(1, workspace.progress ?? 0));
  const kindDiameter = Math.max(12, Math.min(16, size * 0.36));
  const ordinalDiameter = Math.max(12, Math.min(16, size * 0.42));

  return (
    <View style={{ width: size, height: size, position: "relative", opacity: workspace.dormant ? 0.58 : 1 }}>
      <View
        class="items-center justify-center overflow-hidden"
        style={{
          width: size,
          height: size,
          backgroundColor: containerColor,
          borderColor,
          borderWidth: selected ? 2.5 : 1.5,
          ...cornerStyle,
        }}
      >
        {showImage ? (
          (imageBuilder!(avatarUrl, size) as any)
        ) : isSpecial ? (
          <Text style={{ fontSize: size * 0.48, color: palette.onSecondaryContainer, fontWeight: "700" }}>
            {specialPanelSymbol(workspace.specialPanelKind)}
          </Text>
        ) : isNovel || isNovelSeries ? (
          <Text
            style={{
              fontSize: size * 0.46,
              color: isNovelSeries ? palette.onPrimaryContainer : palette.onTertiaryContainer,
              fontWeight: "700",
            }}
          >
            📖
          </Text>
        ) : (
          <Text style={{ fontSize: size * 0.34, fontWeight: "800", color: palette.onPrimaryContainer }}>
            {initials}
          </Text>
        )}
      </View>

      {isNovel ? (
        <Canvas
          class="absolute left-0 top-0"
          style={{ width: size, height: size }}
          draw={(ctx: any, sz: { width: number; height: number }) => {
            const strokeWidth = 2.5;
            const inset = strokeWidth / 2;
            const w = sz.width - strokeWidth;
            const h = sz.height - strokeWidth;
            ctx.save();
            ctx.lineWidth = strokeWidth;
            ctx.strokeStyle = withAlpha(palette.tertiary, 0.22);
            ctx.beginPath();
            ctx.roundRect(inset, inset, w, h, 10);
            ctx.stroke();
            if (progress > 0.005) {
              ctx.strokeStyle = palette.tertiary;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.arc(sz.width / 2, sz.height / 2, Math.min(w, h) / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
              ctx.stroke();
            }
            ctx.restore();
          }}
        />
      ) : null}

      {showImage && isSpecial ? (
        <View
          class="items-center justify-center"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: kindDiameter,
            height: kindDiameter,
            borderRadius: kindDiameter / 2,
            backgroundColor: palette.secondary,
            borderWidth: 1.5,
            borderColor: palette.surfaceContainerLowest,
          }}
        >
          <Text style={{ fontSize: kindDiameter * 0.56, color: palette.onSecondary }}>
            {specialPanelSymbol(workspace.specialPanelKind)}
          </Text>
        </View>
      ) : null}

      {instanceOrdinal !== null ? (
        <View
          class="items-center justify-center"
          style={{
            position: "absolute",
            left: 0,
            bottom: 0,
            width: ordinalDiameter,
            height: ordinalDiameter,
            borderRadius: ordinalDiameter / 2,
            backgroundColor: palette.secondary,
            borderWidth: 1.5,
            borderColor: palette.surfaceContainerLowest,
          }}
        >
          <Text style={{ fontSize: ordinalDiameter * 0.58, fontWeight: "800", color: palette.onSecondary }}>
            {`${instanceOrdinal}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export interface WorkspaceBubbleTileProps {
  readonly workspace: WorkspaceBubbleItem;
  readonly selected: boolean;
  readonly instanceOrdinal?: number | null;
  readonly onTap: () => void;
  readonly isDark?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}

export function WorkspaceBubbleTile(props: WorkspaceBubbleTileProps) {
  const { workspace, selected, instanceOrdinal = null, onTap, isDark = false, imageBuilder } = props;
  const palette = resolveBubblePalette(isDark);

  let badgeText: string | null = null;
  let badgeBg = palette.tertiary;
  let badgeFg = palette.onTertiary;

  if (instanceOrdinal !== null) {
    badgeText = `${instanceOrdinal}`;
    badgeBg = palette.secondary;
    badgeFg = palette.onSecondary;
  } else if (workspace.kind === WorkspaceBubbleKind.novel) {
    badgeText = `${Math.max(0, Math.min(100, Math.floor((workspace.progress ?? 0) * 100)))}%`;
  } else if (workspace.kind === WorkspaceBubbleKind.novelSeries) {
    const chapters = workspace.chapterCount ?? 0;
    badgeText = chapters > 0 ? `${chapters}章` : "系";
    badgeBg = palette.primary;
    badgeFg = palette.onPrimary;
  } else if (workspace.kind === WorkspaceBubbleKind.specialPanel) {
    badgeText = "特";
    badgeBg = palette.secondary;
    badgeFg = palette.onSecondary;
  } else if ((workspace.itemCount ?? 0) > 0) {
    badgeText = `${workspace.itemCount}`;
  }

  const label =
    `${workspace.displayTitle} 工作区 ${workspace.workspaceId}` +
    (instanceOrdinal !== null ? ` 第 ${instanceOrdinal} 个` : "");

  return (
    <View
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onTap}
      class="items-center justify-center relative"
      style={{ width: 46, height: 46 }}
    >
      <WorkspaceBubbleAvatar workspace={workspace} selected={selected} size={42} isDark={isDark} imageBuilder={imageBuilder} />
      {badgeText ? (
        <View
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            paddingLeft: 4,
            paddingRight: 4,
            paddingTop: 1,
            paddingBottom: 1,
            borderRadius: 999,
            backgroundColor: badgeBg,
          }}
        >
          <Text style={{ fontSize: 9.5, fontWeight: "700", color: badgeFg }}>{badgeText}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface CollapsedTopBarToolItem {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly onTap: () => void;
  readonly selected?: boolean;
  readonly badgeCount?: number;
  readonly leadingWidget?: unknown;
}

export interface CollapsedTopBarToolsConfig {
  readonly items: readonly CollapsedTopBarToolItem[];
  readonly onRestoreTopBar: () => void;
}

function totalToolBadgeCount(config: CollapsedTopBarToolsConfig): number {
  return config.items.reduce((sum, item) => sum + (item.badgeCount ?? 0), 0);
}

function primaryToolIcon(config: CollapsedTopBarToolsConfig): string {
  return config.items.length === 1 ? config.items[0].icon : "⊞";
}

export function FloatingToolsBubble(props: {
  readonly config: CollapsedTopBarToolsConfig;
  readonly onExpand: () => void;
  readonly isDark?: boolean;
}) {
  const { config, onExpand, isDark = false } = props;
  if (config.items.length === 0) return null;
  const palette = resolveBubblePalette(isDark);
  const badgeCount = totalToolBadgeCount(config);

  return (
    <View
      testID="phone_collapsed_topbar_tools_bubble"
      role="button"
      accessibilityLabel={`展开收起的标题栏工具（共 ${config.items.length} 项）`}
      onPress={onExpand}
      class="items-center justify-center relative"
      style={{
        width: 56,
        height: 56,
        borderRadius: 22,
        backgroundColor: palette.primaryContainer,
        borderWidth: 1,
        borderColor: withAlpha(palette.primary, 0.28),
      }}
    >
      <Text style={{ fontSize: 22, color: palette.onPrimaryContainer }}>{primaryToolIcon(config)}</Text>
      {badgeCount > 0 ? (
        <View style={{ position: "absolute", top: 4, right: 4, paddingLeft: 5, paddingRight: 5, paddingTop: 1, paddingBottom: 1, borderRadius: 999, backgroundColor: palette.primary }}>
          <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>
            {badgeCount > 99 ? "99+" : `${badgeCount}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function FusedCornerCapsule(props: {
  readonly controller: WorkspaceBubbleController;
  readonly onExpand: () => void;
  readonly collapsedTopBarTools?: CollapsedTopBarToolsConfig;
  readonly onSelectWorkspace?: (workspaceId: string) => void;
  readonly onDismissWorkspace?: (workspaceId: string) => void;
  readonly isDark?: boolean;
  readonly imageBuilder?: BubbleAvatarImageBuilder;
}) {
  const { controller, onExpand, collapsedTopBarTools, onSelectWorkspace, isDark = false, imageBuilder } = props;
  if (controller.workspaces.length === 0) return null;
  const palette = resolveBubblePalette(isDark);
  const current = controller.activeWorkspace ?? controller.workspaces[0];
  const focused = controller.isWorkspaceFocused && current.workspaceId === controller.selectedWorkspaceId;
  const showFusedTools = Boolean(collapsedTopBarTools && collapsedTopBarTools.items.length > 0);
  const returnDirectly = controller.workspaces.length === 1 && !showFusedTools;

  const semanticLabel = returnDirectly
    ? `点击返回 ${current.displayTitle}`
    : showFusedTools
      ? `已融合标题栏工具与 ${controller.workspaces.length} 个工作区气泡，点击展开`
      : `工作区气泡，当前 ${controller.workspaces.length} 个，点击展开`;

  const handlePress = () => {
    if (returnDirectly) {
      if (onSelectWorkspace) onSelectWorkspace(current.workspaceId);
      else controller.selectWorkspace(current.workspaceId, { collapseBar: true });
    } else {
      onExpand();
    }
  };

  if (!showFusedTools || !collapsedTopBarTools) {
    return (
      <View
        testID="workspace_fused_capsule"
        role="button"
        accessibilityLabel={semanticLabel}
        accessibilityState={{ selected: focused }}
        onPress={handlePress}
        class="items-center justify-center relative"
        style={{
          width: 54,
          height: 54,
          borderRadius: focused ? 20 : 27,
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
          instanceOrdinal={workspaceInstanceOrdinal(current, controller.workspaces)}
          imageBuilder={imageBuilder}
        />
        {controller.workspaces.length > 1 ? (
          <View style={{ position: "absolute", top: 1, right: 1, paddingLeft: 5, paddingRight: 5, paddingTop: 1, paddingBottom: 1, borderRadius: 999, backgroundColor: palette.primary }}>
            <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>
              {`${controller.workspaces.length}`}
            </Text>
          </View>
        ) : null}
      </View>
    );
  }

  const badgeCount = totalToolBadgeCount(collapsedTopBarTools);
  return (
    <View
      testID="workspace_fused_capsule"
      role="button"
      accessibilityLabel={semanticLabel}
      accessibilityState={{ selected: focused }}
      onPress={onExpand}
      class="flex-row items-center"
      style={{
        height: 56,
        paddingLeft: 6,
        paddingRight: 6,
        borderRadius: 999,
        backgroundColor: focused ? palette.primaryContainer : palette.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: focused ? palette.primary : withAlpha(palette.primary, 0.42),
        gap: 6,
      }}
    >
      <View class="items-center justify-center relative" style={{ width: 42, height: 42, borderRadius: 20, backgroundColor: palette.secondaryContainer }}>
        <Text style={{ fontSize: 18, color: palette.onSecondaryContainer }}>{primaryToolIcon(collapsedTopBarTools)}</Text>
        {badgeCount > 0 ? (
          <View style={{ position: "absolute", top: 2, right: 2, paddingLeft: 4, paddingRight: 4, borderRadius: 999, backgroundColor: palette.primary }}>
            <Text style={{ fontSize: 10, fontWeight: "800", color: palette.onPrimary }}>
              {badgeCount > 99 ? "99+" : `${badgeCount}`}
            </Text>
          </View>
        ) : null}
      </View>
      <View class="items-center justify-center relative" style={{ width: 44, height: 44 }}>
        <WorkspaceBubbleAvatar
          workspace={current}
          selected={focused}
          size={40}
          isDark={isDark}
          instanceOrdinal={workspaceInstanceOrdinal(current, controller.workspaces)}
          imageBuilder={imageBuilder}
        />
        {controller.workspaces.length > 1 ? (
          <View style={{ position: "absolute", top: 0, right: 0, paddingLeft: 5, paddingRight: 5, paddingTop: 1, paddingBottom: 1, borderRadius: 999, backgroundColor: palette.primary }}>
            <Text style={{ fontSize: 10.5, fontWeight: "800", color: palette.onPrimary }}>
              {`${controller.workspaces.length}`}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function ExpandedTopBarToolsStrip(props: {
  readonly config: CollapsedTopBarToolsConfig;
  readonly fused: boolean;
  readonly onDismiss: () => void;
  readonly isDark?: boolean;
}) {
  const { config, fused, onDismiss, isDark = false } = props;
  if (config.items.length === 0) return null;
  const palette = resolveBubblePalette(isDark);

  return (
    <View
      testID="phone_collapsed_topbar_tools_expanded"
      style={{
        maxWidth: fused ? undefined : 340,
        paddingLeft: fused ? 10 : 12,
        paddingRight: fused ? 10 : 12,
        paddingTop: fused ? 8 : 10,
        paddingBottom: fused ? 8 : 10,
        borderRadius: fused ? 0 : 28,
        backgroundColor: fused ? "transparent" : palette.surfaceContainerHigh,
        borderWidth: fused ? 0 : 1,
        borderColor: fused ? "transparent" : palette.hairline,
      }}
    >
      <View class="flex-row flex-wrap items-center justify-center" style={{ gap: 8 }}>
        {config.items.map((item) => {
          const selected = Boolean(item.selected);
          const fg = selected ? palette.onPrimaryContainer : palette.onSurface;
          return (
            <View
              role="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              onPress={() => {
                onDismiss();
                item.onTap();
              }}
              class="flex-row items-center relative"
              style={{
                minHeight: 44,
                paddingLeft: 14,
                paddingRight: 14,
                borderRadius: selected ? 999 : 16,
                backgroundColor: selected ? palette.primaryContainer : palette.surfaceContainerLow,
                borderWidth: 1,
                borderColor: selected ? withAlpha(palette.primary, 0.35) : palette.hairline,
                gap: 6,
              }}
            >
              {item.leadingWidget ? (item.leadingWidget as any) : <Text style={{ fontSize: 16, color: fg }}>{item.icon}</Text>}
              <Text class="truncate" style={{ fontSize: 13, fontWeight: selected ? "700" : "600", color: fg }}>
                {item.label}
              </Text>
              {(item.badgeCount ?? 0) > 0 ? (
                <View style={{ marginLeft: 2, paddingLeft: 5, paddingRight: 5, paddingTop: 1, paddingBottom: 1, borderRadius: 999, backgroundColor: palette.primary }}>
                  <Text style={{ fontSize: 10, fontWeight: "800", color: palette.onPrimary }}>
                    {(item.badgeCount ?? 0) > 99 ? "99+" : `${item.badgeCount}`}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
        <View class="flex-row items-center" style={{ gap: 2 }}>
          <View
            role="button"
            accessibilityLabel="展开顶部标题栏"
            onPress={() => {
              onDismiss();
              config.onRestoreTopBar();
            }}
            class="items-center justify-center"
            style={{
              height: 44,
              paddingLeft: 12,
              paddingRight: 12,
              borderTopLeftRadius: 999,
              borderBottomLeftRadius: 999,
              borderTopRightRadius: fused ? 999 : 8,
              borderBottomRightRadius: fused ? 999 : 8,
              backgroundColor: palette.secondaryContainer,
            }}
          >
            <Text style={{ fontSize: 15, color: palette.onSecondaryContainer }}>⌃</Text>
          </View>
          {!fused ? (
            <View
              role="button"
              accessibilityLabel="收起标题栏工具"
              onPress={onDismiss}
              class="items-center justify-center"
              style={{
                height: 44,
                paddingLeft: 12,
                paddingRight: 12,
                borderTopLeftRadius: 8,
                borderBottomLeftRadius: 8,
                borderTopRightRadius: 999,
                borderBottomRightRadius: 999,
                backgroundColor: palette.secondaryContainer,
              }}
            >
              <Text style={{ fontSize: 15, color: palette.onSecondaryContainer }}>⌄</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
