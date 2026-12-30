/**
 * 1:1 Flutter→NSH parity port of `VenireWorkspaceSwitcherWidget`
 * (`venire_workspace_switcher_widget.dart`).
 * Reuses `nsh-m3@0.3.3` (`Icon`) and semantic sidebar palette tokens.
 */

import { Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { ADD, SEARCH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";
import { resolveSidebarPalette } from "./sidebar_theme";
import {
  VenireWorkspaceSwitcherMode,
  VenireWorkspaceSwitcherResult,
  VenireWorkspaceWidgetDensity,
  getActiveWorkspace,
  groupRadiusStyle,
  resolveTonalSurface,
  resolveWidgetDensity,
  type VenireSidebarWorkspaceItem,
  type VenireWorkspaceSwitcherRequest,
} from "./navigation_workspace_models";

export function showVenireWorkspaceSwitcher(
  request: VenireWorkspaceSwitcherRequest,
  onResult?: (result: VenireWorkspaceSwitcherResult | null) => void,
) {
  return {
    ...request,
    resolvedMode: request.initialMode ?? VenireWorkspaceSwitcherMode.fullscreen,
    onResolve: (result: VenireWorkspaceSwitcherResult | null) => onResult?.(result),
  };
}

export function VenireWorkspaceSwitcherWidget(props: {
  workspaces: readonly VenireSidebarWorkspaceItem[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onManageWorkspaces?: () => void;
  density?: VenireWorkspaceWidgetDensity;
  title?: string;
  manageLabel?: string;
  currentBadgeLabel?: string;
  portalMode?: VenireWorkspaceSwitcherMode;
  isEditing?: boolean;
  borderless?: boolean;
  width?: number;
  height?: number;
  isDark?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const isDark = props.isDark ?? theme().isDark;
  const palette = resolveSidebarPalette(true, isDark, theme());
  const active = getActiveWorkspace(props.workspaces, props.activeWorkspaceId);
  if (!active) return null;
  const accent = active.accentColor ?? palette.primary;
  const activeIdx = Math.max(
    0,
    props.workspaces.findIndex((w) => w.id === active.id),
  );
  const effective = resolveWidgetDensity(
    props.density ?? VenireWorkspaceWidgetDensity.auto,
    props.width,
    props.height,
  );
  const corner = effective === VenireWorkspaceWidgetDensity.compact ? 24 : 28;
  const currentBadge = props.currentBadgeLabel ?? "当前";

  const openPortal = () => {
    if (props.isEditing) return;
    showVenireWorkspaceSwitcher(
      {
        workspaces: props.workspaces,
        activeWorkspaceId: props.activeWorkspaceId,
        initialMode: props.portalMode ?? VenireWorkspaceSwitcherMode.fullscreen,
        menuTitle: props.title ?? "切换工作空间",
        manageLabel: props.manageLabel ?? "管理 / 新建工作空间…",
        currentBadgeLabel: currentBadge,
        showManageAction: Boolean(props.onManageWorkspaces),
      },
      (res) => {
        if (!res) return;
        if (res.manageRequested) props.onManageWorkspaces?.();
        else if (
          res.selectedWorkspaceId &&
          res.selectedWorkspaceId !== props.activeWorkspaceId
        ) {
          props.onSelectWorkspace(res.selectedWorkspaceId);
        }
      },
    );
  };

  return (
    <View
      testID={`venire-ws-widget-${effective}`}
      class="p-[14px]"
      style={{
        borderRadius: corner,
        backgroundColor: props.borderless ? "transparent" : palette.surfaceContainer,
        borderWidth: props.borderless ? 0 : 1,
        borderColor: palette.border,
      }}
    >
      <View class="flex-row items-center gap-[10px]">
        <VenireWorkspaceEmblem
          id={active.id}
          iconText={active.iconText}
          accentColor={accent}
          index={activeIdx}
          size={effective === VenireWorkspaceWidgetDensity.compact ? 40 : 42}
          isActive={() => true}
          isDark={() => isDark}
        />
        <View class="flex-1 min-w-0">
          <Text
            class="text-[14px] font-extrabold truncate"
            style={{ color: palette.onSurface }}
          >
            {active.name}
          </Text>
          {effective !== VenireWorkspaceWidgetDensity.compact && active.subtitle ? (
            <Text class="text-[11px] truncate" style={{ color: palette.onSurfaceVariant }}>
              {active.subtitle}
            </Text>
          ) : null}
        </View>
        <View
          role="button"
          accessibilityLabel="展开全屏工作空间舞台"
          onPress={openPortal}
          class="w-[30px] h-[30px] rounded-full items-center justify-center"
          style={{ backgroundColor: palette.secondaryContainer }}
        >
          <VenireGlyph
            name="unfold"
            size={14}
            color={() => palette.onSecondaryContainer}
          />
        </View>
      </View>

      {effective === VenireWorkspaceWidgetDensity.wide ||
      effective === VenireWorkspaceWidgetDensity.medium ? (
        <View class="flex-row flex-wrap gap-[6px] pt-[10px]">
          {(effective === VenireWorkspaceWidgetDensity.medium
            ? props.workspaces.slice(0, 4)
            : props.workspaces
          ).map((ws) => {
            const isCurrent = ws.id === props.activeWorkspaceId;
            const tonal = resolveTonalSurface(
              ws.accentColor ?? palette.primary,
              palette,
              isDark,
              isCurrent,
              false,
            );
            return (
              <View
                role="button"
                accessibilityLabel={`切换到工作空间${ws.name}`}
                accessibilityState={{ selected: isCurrent }}
                onPress={() => {
                  if (!isCurrent) props.onSelectWorkspace(ws.id);
                }}
                class="rounded-full px-[11px] py-[6px]"
                style={{
                  backgroundColor: isCurrent ? tonal.badgeFill : palette.surfaceHigh,
                }}
              >
                <Text
                  class="text-[11px] font-bold"
                  style={{ color: isCurrent ? tonal.badgeForeground : palette.onSurface }}
                >
                  {ws.name}
                </Text>
              </View>
            );
          })}
          {props.onManageWorkspaces ? (
            <View
              role="button"
              accessibilityLabel="管理工作空间"
              onPress={props.onManageWorkspaces}
              class="w-[28px] h-[28px] rounded-full items-center justify-center"
              style={{ backgroundColor: palette.surfaceHigh }}
            >
              <Icon source={ADD} size={14} color={palette.onSurfaceVariant} />
            </View>
          ) : null}
        </View>
      ) : null}

      {effective === VenireWorkspaceWidgetDensity.expanded ? (
        <View class="gap-[3px] pt-[12px]">
          {props.workspaces.map((ws, idx) => {
            const isCurrent = ws.id === props.activeWorkspaceId;
            const tonal = resolveTonalSurface(
              ws.accentColor ?? palette.primary,
              palette,
              isDark,
              isCurrent,
              false,
            );
            const rStyle = groupRadiusStyle(idx, props.workspaces.length);
            return (
              <View
                role="button"
                accessibilityLabel={`切换到工作空间${ws.name}`}
                accessibilityState={{ selected: isCurrent }}
                onPress={() => {
                  if (!isCurrent) props.onSelectWorkspace(ws.id);
                }}
                class="flex-row items-center gap-[10px] px-[12px] py-[8px]"
                style={{ backgroundColor: tonal.container, ...rStyle }}
              >
                <VenireWorkspaceEmblem
                  id={ws.id}
                  iconText={ws.iconText}
                  accentColor={ws.accentColor ?? palette.primary}
                  index={idx}
                  size={30}
                  isActive={() => isCurrent}
                  isDark={() => isDark}
                />
                <Text
                  class="flex-1 text-[13px] font-semibold truncate"
                  style={{ color: palette.onSurface }}
                >
                  {ws.name}
                </Text>
                {isCurrent ? (
                  <View
                    class="rounded-full px-[8px] py-[2px]"
                    style={{ backgroundColor: tonal.badgeFill }}
                  >
                    <Text
                      class="text-[10px] font-bold"
                      style={{ color: tonal.badgeForeground }}
                    >
                      {currentBadge}
                    </Text>
                  </View>
                ) : (
                  <Icon source={SEARCH} size={14} color={palette.onSurfaceVariant} />
                )}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
