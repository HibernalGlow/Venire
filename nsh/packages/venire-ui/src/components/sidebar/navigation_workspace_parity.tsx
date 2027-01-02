/**
 * 1:1 Flutter→NSH parity port for Venire Navigation Sidebar & Workspace Switcher:
 * - `venire_sidebar.dart`
 * - `venire_sidebar_workspace.dart`
 * - `venire_mobile_workspace_switcher.dart`
 * - `venire_workspace_switcher_stage.dart`
 * - `venire_workspace_switcher_widget.dart`
 */

import { Scroll, Text, View, signal } from "nsh";
import { Button, Divider, Icon } from "nsh-m3";
import {
  CHEVRON_RIGHT,
  CLOSE,
  LAYERS,
  STAR,
} from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import {
  VenireSidebar as VenireSidebarBase,
  type VenireSidebarDestinationSpec,
} from "./VenireSidebar";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";
import {
  alphaBlendCss,
  resolveSidebarPalette,
  rgbaColor,
} from "./sidebar_theme";
import {
  VenireSidebarLabelMode,
  VenireSidebarMaterialScope,
  VenireSidebarTogglePlacement,
  VenireWorkspaceSwitcherMode,
  VenireWorkspaceSwitcherResult,
  VenireWorkspaceWidgetDensity,
  WorkspaceActionRow,
  buildCategories,
  getActiveWorkspace,
  groupRadiusStyle,
  resolveTonalSurface,
  toBaseWorkspaceSpec,
  type VenireSidebarAction,
  type VenireSidebarDestination,
  type VenireSidebarWorkspaceConfig,
  type VenireSidebarWorkspaceItem,
  type VenireWorkspaceSwitcherRequest,
} from "./navigation_workspace_models";
import {
  VenireWorkspaceSwitcherWidget,
  showVenireWorkspaceSwitcher,
} from "./navigation_workspace_widget";

export {
  VenireSidebarLabelMode,
  VenireSidebarMaterialScope,
  VenireSidebarTogglePlacement,
  VenireWorkspaceSwitcherMode,
  VenireWorkspaceSwitcherResult,
  VenireWorkspaceSwitcherWidget,
  VenireWorkspaceWidgetDensity,
  showVenireWorkspaceSwitcher,
  type VenireSidebarAction,
  type VenireSidebarDestination,
  type VenireSidebarWorkspaceConfig,
  type VenireSidebarWorkspaceItem,
  type VenireWorkspaceSwitcherRequest,
};

// ── 1. VenireSidebar (`venire_sidebar.dart`) ────────────────────────────────

export function VenireSidebar(props: {
  destinations: readonly VenireSidebarDestination[];
  selectedIndex: number;
  expanded: boolean;
  onSelected: (index: number) => void;
  onToggle?: () => void;
  togglePlacement?: VenireSidebarTogglePlacement;
  toggleCollapseLabel?: string;
  toggleExpandLabel?: string;
  toggleTooltip?: string;
  labelMode?: VenireSidebarLabelMode;
  visible?: boolean;
  reduceMotion?: boolean;
  actions?: readonly VenireSidebarAction[];
  onCustomize?: () => void;
  customizeLabel?: string;
  workspaceConfig?: VenireSidebarWorkspaceConfig;
  isDark?: boolean;
  themeMode?: VenireThemeMode;
  materialTranslucent?: boolean;
  materialOpacity?: number;
}) {
  if (props.visible === false) return null;
  const theme = useVenireExpressiveTheme();
  const isDark = props.isDark ?? theme().isDark;
  const mode: VenireThemeMode = props.themeMode ?? theme().mode;
  const palette = resolveSidebarPalette(mode !== "energy", isDark, theme(), mode);
  const mappedDest: VenireSidebarDestinationSpec[] = props.destinations.map((d) => ({
    id: d.id,
    label: d.label,
    glyph: d.glyph ?? "compass",
    group: d.group ?? "",
    family: d.energyFamily ?? "blue",
    layers: d.layers,
  }));
  const selectedId =
    props.destinations[props.selectedIndex]?.id ?? props.destinations[0]?.id ?? "";
  const wsCfg = props.workspaceConfig;
  const mappedWs = wsCfg
    ? wsCfg.workspaces.map((w) => toBaseWorkspaceSpec(w, palette.primary))
    : [];
  const opacity = props.materialTranslucent ? (props.materialOpacity ?? 0.5) : 1;

  return VenireSidebarMaterialScope.render({
    translucent: Boolean(props.materialTranslucent),
    children: (
      <View class="h-full" style={{ opacity }}>
        <VenireSidebarBase
          destinations={mappedDest}
          selectedId={() => selectedId}
          onSelect={(id) => {
            const idx = props.destinations.findIndex((d) => d.id === id);
            if (idx >= 0) props.onSelected(idx);
          }}
          workspaces={mappedWs}
          activeWorkspaceId={() => wsCfg?.activeWorkspaceId ?? ""}
          onSelectWorkspace={(id) => wsCfg?.onSelectWorkspace(id)}
          onManageWorkspaces={wsCfg?.onManageWorkspaces}
          expanded={() => props.expanded}
          togglePlacement={props.togglePlacement}
          customizeLabel={props.customizeLabel}
          onToggleExpand={() => props.onToggle?.()}
          onCustomize={props.onCustomize}
          isDark={() => isDark}
          themeMode={() => mode}
          reducedMotion={() => Boolean(props.reduceMotion)}
        />
      </View>
    ),
  });
}

// ── 2. Workspace Switcher Stage (`venire_workspace_switcher_stage.dart`) ────

export function VenireWorkspaceSwitcherStage(props: {
  workspaces: readonly VenireSidebarWorkspaceItem[];
  activeWorkspaceId: string;
  initialMode?: VenireWorkspaceSwitcherMode;
  menuTitle?: string;
  manageLabel?: string;
  currentBadgeLabel?: string;
  showManageAction?: boolean;
  isDark?: boolean;
  themeMode?: VenireThemeMode;
  onResult: (result: VenireWorkspaceSwitcherResult | null) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isDark = props.isDark ?? theme().isDark;
  const palette = resolveSidebarPalette(
    (props.themeMode ?? theme().mode) !== "energy",
    isDark,
    theme(),
    props.themeMode ?? theme().mode,
  );
  const mode = signal<VenireWorkspaceSwitcherMode>(
    props.initialMode ?? VenireWorkspaceSwitcherMode.fullscreen,
  );
  const selectedCategory = signal<string | null>(null);
  const focusedId = signal(props.activeWorkspaceId);
  const title = props.menuTitle ?? "切换工作空间";
  const manageLabel = props.manageLabel ?? "管理 / 新建工作空间…";
  const currentLabel = props.currentBadgeLabel ?? "当前";
  const categories = buildCategories(props.workspaces, 3);
  const isCompact = mode() === VenireWorkspaceSwitcherMode.compact;
  const activeWs = getActiveWorkspace(props.workspaces, props.activeWorkspaceId);
  const visible = () => {
    const cat = selectedCategory();
    if (!cat) return props.workspaces;
    return props.workspaces.filter(
      (ws) => ((ws.badgeText ?? "").trim() || "其他") === cat,
    );
  };
  const activeTonal = activeWs
    ? resolveTonalSurface(
        activeWs.accentColor ?? palette.primary,
        palette,
        isDark,
        true,
        false,
      )
    : null;

  return (
    <View
      testID="venire-workspace-switcher-stage"
      class="rounded-[26px] border p-[14px]"
      style={{
        backgroundColor: palette.surfaceContainer,
        borderColor: palette.border,
      }}
    >
      <View class="flex-row items-center justify-between gap-[8px] pb-[10px]">
        <View class="flex-row items-center gap-[8px] flex-1 min-w-0">
          <Icon source={LAYERS} size={18} color={palette.primary} />
          <Text class="text-[16px] font-extrabold truncate" style={{ color: palette.onSurface }}>
            {title}
          </Text>
          <View
            class="rounded-full px-[8px] py-[2px]"
            style={{ backgroundColor: palette.secondaryContainer }}
          >
            <Text class="text-[11px] font-bold" style={{ color: palette.onSecondaryContainer }}>
              {String(props.workspaces.length)}
            </Text>
          </View>
        </View>
        <View class="flex-row items-center gap-[6px]">
          <View
            role="button"
            accessibilityLabel={isCompact ? "展开全屏工作空间舞台" : "切换为局部浮层模式"}
            onPress={() =>
              mode.set(
                isCompact
                  ? VenireWorkspaceSwitcherMode.fullscreen
                  : VenireWorkspaceSwitcherMode.compact,
              )
            }
            class="w-[32px] h-[32px] rounded-full items-center justify-center"
            style={{ backgroundColor: palette.secondaryContainer }}
          >
            <VenireGlyph
              name="unfold"
              size={15}
              color={() => palette.onSecondaryContainer}
            />
          </View>
          <View
            role="button"
            accessibilityLabel="关闭工作空间切换"
            onPress={() => props.onResult(null)}
            class="w-[32px] h-[32px] rounded-full items-center justify-center"
            style={{ backgroundColor: palette.surfaceHigh }}
          >
            <Icon source={CLOSE} size={16} color={palette.onSurfaceVariant} />
          </View>
        </View>
      </View>

      {!isCompact && activeWs && activeTonal ? (
        <View
          class="rounded-[20px] border p-[12px] mb-[10px] flex-row items-center gap-[12px]"
          style={{
            backgroundColor: activeTonal.container,
            borderColor: activeTonal.borderColor,
          }}
        >
          <VenireWorkspaceEmblem
            id={activeWs.id}
            iconText={activeWs.iconText}
            accentColor={activeWs.accentColor ?? palette.primary}
            index={0}
            size={44}
            isActive={() => true}
            isDark={() => isDark}
          />
          <View class="flex-1 min-w-0">
            <View class="flex-row items-center gap-[4px]">
              <Text class="text-[15px] font-extrabold truncate" style={{ color: palette.onSurface }}>
                {activeWs.name}
              </Text>
              {activeWs.pinned ? (
                <Icon source={STAR} size={12} color={palette.primary} />
              ) : null}
            </View>
            {activeWs.subtitle ? (
              <Text class="text-[12px] truncate" style={{ color: palette.onSurfaceVariant }}>
                {activeWs.subtitle}
              </Text>
            ) : null}
          </View>
          <WorkspaceActionRow item={activeWs} palette={palette} />
        </View>
      ) : null}

      {categories.length > 0 ? (
        <View class="flex-row flex-wrap gap-[6px] mb-[8px]">
          <View
            role="button"
            accessibilityLabel="筛选全部工作空间"
            accessibilityState={{ selected: selectedCategory() === null }}
            onPress={() => selectedCategory.set(null)}
            class="rounded-full px-[10px] py-[4px]"
            style={{
              backgroundColor:
                selectedCategory() === null
                  ? palette.secondaryContainer
                  : palette.surfaceHigh,
            }}
          >
            <Text class="text-[11px] font-bold" style={{ color: palette.onSurface }}>
              {`全部 ${props.workspaces.length}`}
            </Text>
          </View>
          {categories.map((cat) => (
            <View
              role="button"
              accessibilityLabel={`筛选分组${cat.label}`}
              accessibilityState={{ selected: selectedCategory() === cat.label }}
              onPress={() => selectedCategory.set(cat.label)}
              class="rounded-full px-[10px] py-[4px]"
              style={{
                backgroundColor:
                  selectedCategory() === cat.label
                    ? palette.secondaryContainer
                    : palette.surfaceHigh,
              }}
            >
              <Text class="text-[11px] font-bold" style={{ color: palette.onSurface }}>
                {`${cat.label} ${cat.count}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Scroll class="max-h-[340px]">
        <View class="gap-[2px]">
          {visible().map((ws, idx) => {
            const isCurrent = ws.id === props.activeWorkspaceId;
            const tonal = resolveTonalSurface(
              ws.accentColor ?? palette.primary,
              palette,
              isDark,
              isCurrent,
              focusedId() === ws.id,
            );
            const rStyle = groupRadiusStyle(idx, visible().length);
            return (
              <View
                role="button"
                accessibilityLabel={`切换到工作空间${ws.name}`}
                accessibilityState={{ selected: isCurrent }}
                onPress={() => {
                  focusedId.set(ws.id);
                  props.onResult(VenireWorkspaceSwitcherResult.select(ws.id));
                }}
                class="flex-row items-center gap-[10px] px-[12px] py-[9px] border"
                style={{
                  backgroundColor: tonal.container,
                  borderColor: tonal.borderColor,
                  ...rStyle,
                }}
              >
                <VenireWorkspaceEmblem
                  id={ws.id}
                  iconText={ws.iconText}
                  accentColor={ws.accentColor ?? palette.primary}
                  index={idx}
                  size={isCompact ? 32 : 38}
                  isActive={() => isCurrent}
                  isDark={() => isDark}
                />
                <View class="flex-1 min-w-0">
                  <Text
                    class="text-[14px] font-bold truncate"
                    style={{ color: tonal.onContainer }}
                  >
                    {ws.name}
                  </Text>
                  {ws.subtitle ? (
                    <Text class="text-[11px] truncate" style={{ color: palette.onSurfaceVariant }}>
                      {ws.subtitle}
                    </Text>
                  ) : null}
                </View>
                {isCurrent ? (
                  <View
                    class="rounded-full px-[8px] py-[2px]"
                    style={{ backgroundColor: tonal.badgeFill }}
                  >
                    <Text class="text-[10px] font-bold" style={{ color: tonal.badgeForeground }}>
                      {currentLabel}
                    </Text>
                  </View>
                ) : (
                  <Icon source={CHEVRON_RIGHT} size={14} color={palette.onSurfaceVariant} />
                )}
                <WorkspaceActionRow item={ws} palette={palette} />
              </View>
            );
          })}
        </View>
      </Scroll>

      {props.showManageAction !== false ? (
        <View class="pt-[10px]">
          <Divider />
          <View class="pt-[10px]">
            <Button
              variant="tonal"
              accessibilityLabel={manageLabel}
              onPress={() => props.onResult(VenireWorkspaceSwitcherResult.manage())}
            >
              {manageLabel}
            </Button>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// ── 3. Mobile Workspace Switcher (`venire_mobile_workspace_switcher.dart`) ──

export function showVenireMobileWorkspaceSheet(
  request: Omit<VenireWorkspaceSwitcherRequest, "initialMode">,
  onResult?: (result: VenireWorkspaceSwitcherResult | null) => void,
) {
  return showVenireWorkspaceSwitcher(
    { ...request, initialMode: VenireWorkspaceSwitcherMode.compact },
    onResult,
  );
}

export function VenireMobileWorkspaceDockButton(props: {
  config: VenireSidebarWorkspaceConfig;
  compact?: boolean;
  isDark?: boolean;
  onOpenSheet?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isDark = props.isDark ?? theme().isDark;
  const palette = resolveSidebarPalette(true, isDark, theme());
  const active = getActiveWorkspace(props.config.workspaces, props.config.activeWorkspaceId);
  if (!active) return null;
  const accent = active.accentColor ?? palette.primary;
  const activeIdx = Math.max(
    0,
    props.config.workspaces.findIndex((w) => w.id === active.id),
  );
  const btnSize = props.compact ? 42 : 56;
  const embSize = props.compact ? 26 : 32;
  const radius = props.compact ? 15 : 22;

  return (
    <View
      testID="venire-mobile-workspace-dock-button"
      role="button"
      accessibilityLabel={`${props.config.menuTitle ?? "切换站点"}，当前：${active.name}`}
      onPress={() => {
        if (props.onOpenSheet) {
          props.onOpenSheet();
          return;
        }
        const list = props.config.workspaces;
        if (list.length > 1) {
          props.config.onSelectWorkspace(list[(activeIdx + 1) % list.length].id);
        }
      }}
      class="relative items-center justify-center border"
      style={{
        width: btnSize,
        height: btnSize,
        borderRadius: radius,
        backgroundColor: alphaBlendCss(accent, isDark ? 0.22 : 0.14, palette.secondaryContainer),
        borderColor: rgbaColor(accent, isDark ? 0.45 : 0.3),
      }}
    >
      <VenireWorkspaceEmblem
        id={active.id}
        iconText={active.iconText}
        accentColor={accent}
        index={activeIdx}
        size={embSize}
        isActive={() => true}
        isDark={() => isDark}
      />
      {!props.compact && props.config.workspaces.length > 1 ? (
        <View
          class="absolute right-[4px] bottom-[4px] w-[14px] h-[14px] rounded-full items-center justify-center"
          style={{ backgroundColor: palette.surfaceContainer }}
        >
          <VenireGlyph name="unfold" size={10} color={() => accent} />
        </View>
      ) : null}
    </View>
  );
}
