/**
 * 1:1 Flutter→NSH parity port for Venire Navigation Sidebar & Workspace Switcher:
 * - `venire_sidebar.dart`
 * - `venire_sidebar_workspace.dart`
 * - `venire_mobile_workspace_switcher.dart`
 * - `venire_workspace_switcher_stage.dart`
 * - `venire_workspace_switcher_widget.dart`
 *
 * Uses `nsh-m3@0.3.3` (`Button`, `Divider`, `Icon`) and semantic tokens via
 * `resolveSidebarPalette` / `useVenireExpressiveTheme`.
 */

import { Scroll, Text, View, createSignal, type JSX } from "nsh";
import { Button, Divider, Icon } from "nsh-m3";
import {
  ADD,
  CHECK,
  CLOSE,
  COMPASS,
  DOWNLOAD,
  EDIT,
  FULLSCREEN,
  LAYERS,
  OPEN_IN_NEW,
  SEARCH,
  SLIDERS,
  UNFOLD_MORE,
} from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSidebar as VenireSidebarBase,
  type VenireSidebarDestinationSpec,
} from "./VenireSidebar";
import type { VenireGlyphName } from "../icons/VenireGlyph";
import type { VenireNavigationLayersSpec } from "./VenireNavigationMark";
import type { EnergyFamilyName } from "./VenireSidebarNavItem";
import type { VenireSidebarWorkspaceSpec } from "./VenireSidebarWorkspaceHeader";
import { VenireWorkspaceEmblem } from "./VenireWorkspaceEmblem";
import {
  alphaBlendCss,
  resolveSidebarPalette,
  rgbaColor,
  type SidebarResolvedPalette,
} from "./sidebar_theme";

// ── 1. venire_sidebar.dart ──────────────────────────────────────────────────

export const VenireSidebarLabelMode = {
  always: "always",
  selected: "selected",
  none: "none",
} as const;
export type VenireSidebarLabelMode =
  (typeof VenireSidebarLabelMode)[keyof typeof VenireSidebarLabelMode];

export const VenireSidebarTogglePlacement = {
  top: "top",
  bottom: "bottom",
} as const;
export type VenireSidebarTogglePlacement =
  (typeof VenireSidebarTogglePlacement)[keyof typeof VenireSidebarTogglePlacement];

const materialTranslucentStack: boolean[] = [];

export const VenireSidebarMaterialScope = {
  isTranslucentOf(): boolean {
    return materialTranslucentStack.length > 0
      ? materialTranslucentStack[materialTranslucentStack.length - 1]
      : false;
  },
  render(props: { translucent: boolean; children: JSX.Element }): JSX.Element {
    materialTranslucentStack.push(props.translucent);
    try {
      return <View>{props.children}</View>;
    } finally {
      materialTranslucentStack.pop();
    }
  },
};

export interface VenireSidebarDestination {
  readonly id: string;
  readonly label: string;
  readonly glyph?: VenireGlyphName;
  readonly group?: string;
  readonly badgeText?: string;
  readonly tooltip?: string;
  readonly energyFamily?: EnergyFamilyName;
  readonly layers?: VenireNavigationLayersSpec;
  readonly layeredIcon?: boolean;
  readonly isAction?: boolean;
}

export interface VenireSidebarAction {
  readonly id: string;
  readonly label: string;
  readonly glyph?: VenireGlyphName;
  readonly tooltip?: string;
  readonly onTap: () => void;
}

// ── 2. venire_sidebar_workspace.dart ────────────────────────────────────────

export interface VenireSidebarWorkspaceItem {
  readonly id: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle?: string;
  readonly badgeText?: string;
  readonly accentColor?: string;
  readonly pinned?: boolean;
  readonly leading?: JSX.Element;
  readonly onEdit?: () => void;
  readonly editTooltip?: string;
  readonly onOpenInNewWindow?: () => void;
  readonly openInNewWindowTooltip?: string;
  readonly onToggle?: () => void;
  readonly toggleActive?: boolean;
  readonly toggleTooltip?: string;
}

export const VenireWorkspaceSwitcherMode = {
  fullscreen: "fullscreen",
  compact: "compact",
} as const;
export type VenireWorkspaceSwitcherMode =
  (typeof VenireWorkspaceSwitcherMode)[keyof typeof VenireWorkspaceSwitcherMode];

export interface VenireSidebarWorkspaceConfig {
  readonly workspaces: readonly VenireSidebarWorkspaceItem[];
  readonly activeWorkspaceId: string;
  readonly onSelectWorkspace: (id: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showQuickSwitchStrip?: boolean;
  readonly showHeader?: boolean;
  readonly activeLeading?: JSX.Element;
  readonly switcherMode?: VenireWorkspaceSwitcherMode;
}

function getActiveWorkspace(
  workspaces: readonly VenireSidebarWorkspaceItem[],
  activeWorkspaceId: string,
): VenireSidebarWorkspaceItem | undefined {
  return (
    workspaces.find((w) => w.id === activeWorkspaceId) ??
    (workspaces.length > 0 ? workspaces[0] : undefined)
  );
}

function toBaseWorkspaceSpec(
  item: VenireSidebarWorkspaceItem,
  fallbackAccent: string,
): VenireSidebarWorkspaceSpec {
  return {
    id: item.id,
    name: item.name,
    iconText: item.iconText,
    subtitle: item.subtitle ?? "",
    accentColor: item.accentColor ?? fallbackAccent,
    pinned: item.pinned,
  };
}

function resolveTonalSurface(
  accent: string,
  palette: SidebarResolvedPalette,
  isDark: boolean,
  isCurrent: boolean,
  isFocused: boolean,
) {
  const fillAlpha = isCurrent ? (isDark ? 0.24 : 0.14) : isFocused ? 0.1 : 0.03;
  const borderAlpha = isCurrent ? 0.56 : isFocused ? 0.34 : 0.18;
  return {
    container:
      isCurrent || isFocused
        ? alphaBlendCss(accent, fillAlpha, palette.surfaceContainer)
        : palette.surfaceContainer,
    borderColor: rgbaColor(
      isCurrent || isFocused ? accent : palette.border,
      borderAlpha,
    ),
    onContainer: isCurrent ? accent : palette.onSurface,
    badgeFill: isCurrent ? accent : palette.secondaryContainer,
    badgeForeground: isCurrent ? palette.onPrimary : palette.onSecondaryContainer,
  };
}

function groupRadiusStyle(index: number, count: number) {
  const top = index === 0 ? 18 : 6;
  const bottom = index === count - 1 ? 18 : 6;
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  };
}

function buildCategories(
  workspaces: readonly VenireSidebarWorkspaceItem[],
  minCount: number,
): readonly { label: string; count: number }[] {
  if (workspaces.length <= minCount) return [];
  const counts = new Map<string, number>();
  for (const ws of workspaces) {
    const label = (ws.badgeText ?? "").trim() || "其他";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  if (counts.size < 2 || !Array.from(counts.values()).some((c) => c >= 2)) {
    return [];
  }
  return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
}

function WorkspaceActionRow(props: {
  item: VenireSidebarWorkspaceItem;
  palette: SidebarResolvedPalette;
}) {
  const { item, palette } = props;
  if (!item.onToggle && !item.onEdit && !item.onOpenInNewWindow) return null;
  const [toggleOn, setToggleOn] = createSignal(Boolean(item.toggleActive));
  return (
    <View class="flex-row items-center gap-[4px]">
      {item.onToggle ? (
        <View
          role="button"
          accessibilityLabel={
            item.toggleTooltip ??
            (toggleOn() ? `关闭${item.name}边看边存` : `开启${item.name}边看边存`)
          }
          accessibilityState={{ selected: toggleOn() }}
          onPress={() => {
            setToggleOn(!toggleOn());
            item.onToggle?.();
          }}
          class="w-[28px] h-[28px] rounded-full items-center justify-center"
          style={{
            backgroundColor: toggleOn() ? palette.secondaryContainer : "transparent",
          }}
        >
          <Icon
            source={toggleOn() ? CHECK : DOWNLOAD}
            size={15}
            color={toggleOn() ? palette.onSecondaryContainer : palette.onSurfaceVariant}
          />
        </View>
      ) : null}
      {item.onEdit ? (
        <View
          role="button"
          accessibilityLabel={item.editTooltip ?? `编辑工作空间${item.name}`}
          onPress={item.onEdit}
          class="w-[28px] h-[28px] rounded-full items-center justify-center"
        >
          <Icon source={EDIT} size={15} color={palette.onSurfaceVariant} />
        </View>
      ) : null}
      {item.onOpenInNewWindow ? (
        <View
          role="button"
          accessibilityLabel={
            item.openInNewWindowTooltip ?? `在新窗口打开${item.name}`
          }
          onPress={item.onOpenInNewWindow}
          class="w-[28px] h-[28px] rounded-full items-center justify-center"
        >
          <Icon source={OPEN_IN_NEW} size={15} color={palette.onSurfaceVariant} />
        </View>
      ) : null}
    </View>
  );
}

// ── 3. venire_sidebar.dart main widget ──────────────────────────────────────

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
  const mode: VenireThemeMode = props.themeMode ?? (theme().isEnergy ? "energy" : "calm_m3e");
  const palette = resolveSidebarPalette(mode === "calm_m3e", isDark, theme());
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

  return VenireSidebarMaterialScope.render({
    translucent: Boolean(props.materialTranslucent),
    children: (
      <View
        class="h-full"
        style={{
          opacity: props.materialTranslucent ? (props.materialOpacity ?? 0.5) : 1,
        }}
      >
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

// ── 4. venire_workspace_switcher_stage.dart ─────────────────────────────────

export class VenireWorkspaceSwitcherResult {
  readonly selectedWorkspaceId: string | null;
  readonly manageRequested: boolean;

  private constructor(selectedWorkspaceId: string | null, manageRequested: boolean) {
    this.selectedWorkspaceId = selectedWorkspaceId;
    this.manageRequested = manageRequested;
  }

  static select(id: string): VenireWorkspaceSwitcherResult {
    return new VenireWorkspaceSwitcherResult(id, false);
  }

  static manage(): VenireWorkspaceSwitcherResult {
    return new VenireWorkspaceSwitcherResult(null, true);
  }
}

export interface VenireWorkspaceSwitcherRequest {
  readonly workspaces: readonly VenireSidebarWorkspaceItem[];
  readonly activeWorkspaceId: string;
  readonly initialMode?: VenireWorkspaceSwitcherMode;
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showManageAction?: boolean;
  readonly activeLeading?: JSX.Element;
  readonly reduceMotion?: boolean;
}

export function showVenireWorkspaceSwitcher(
  request: VenireWorkspaceSwitcherRequest,
  onResult?: (result: VenireWorkspaceSwitcherResult | null) => void,
): VenireWorkspaceSwitcherRequest & {
  readonly resolvedMode: VenireWorkspaceSwitcherMode;
  readonly onResolve: (result: VenireWorkspaceSwitcherResult | null) => void;
} {
  return {
    ...request,
    resolvedMode: request.initialMode ?? VenireWorkspaceSwitcherMode.fullscreen,
    onResolve: (result) => onResult?.(result),
  };
}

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
    (props.themeMode ?? "calm_m3e") === "calm_m3e",
    isDark,
    theme(),
  );
  const [mode, setMode] = createSignal<VenireWorkspaceSwitcherMode>(
    props.initialMode ?? VenireWorkspaceSwitcherMode.fullscreen,
  );
  const [selectedCategory, setSelectedCategory] = createSignal<string | null>(null);
  const [focusedId, setFocusedId] = createSignal(props.activeWorkspaceId);
  const title = props.menuTitle ?? "切换工作空间";
  const manageLabel = props.manageLabel ?? "管理 / 新建工作空间…";
  const currentLabel = props.currentBadgeLabel ?? "当前";
  const categories = buildCategories(props.workspaces, 3);
  const visible = () => {
    const cat = selectedCategory();
    if (!cat) return props.workspaces;
    return props.workspaces.filter((ws) => ((ws.badgeText ?? "").trim() || "其他") === cat);
  };
  const isCompact = mode() === VenireWorkspaceSwitcherMode.compact;
  const activeWs = getActiveWorkspace(props.workspaces, props.activeWorkspaceId);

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
              setMode(
                isCompact
                  ? VenireWorkspaceSwitcherMode.fullscreen
                  : VenireWorkspaceSwitcherMode.compact,
              )
            }
            class="w-[32px] h-[32px] rounded-full items-center justify-center"
            style={{ backgroundColor: palette.secondaryContainer }}
          >
            <Icon source={FULLSCREEN} size={16} color={palette.onSecondaryContainer} />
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

      {!isCompact && activeWs ? (
        <View
          class="rounded-[20px] border p-[12px] mb-[10px] flex-row items-center gap-[12px]"
          style={{
            backgroundColor: resolveTonalSurface(
              activeWs.accentColor ?? palette.primary,
              palette,
              isDark,
              true,
              false,
            ).container,
            borderColor: resolveTonalSurface(
              activeWs.accentColor ?? palette.primary,
              palette,
              isDark,
              true,
              false,
            ).borderColor,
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
            <Text class="text-[15px] font-extrabold truncate" style={{ color: palette.onSurface }}>
              {`${activeWs.name}${activeWs.pinned ? " ★" : ""}`}
            </Text>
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
            onPress={() => setSelectedCategory(null)}
            class="rounded-full px-[10px] py-[4px]"
            style={{
              backgroundColor:
                selectedCategory() === null ? palette.secondaryContainer : palette.surfaceHigh,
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
              onPress={() => setSelectedCategory(cat.label)}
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
                  setFocusedId(ws.id);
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
                    {`${ws.name}${ws.pinned ? " ★" : ""}`}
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
                ) : null}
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

// ── 5. venire_mobile_workspace_switcher.dart ────────────────────────────────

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
          <Icon source={UNFOLD_MORE} size={10} color={accent} />
        </View>
      ) : null}
    </View>
  );
}

// ── 6. venire_workspace_switcher_widget.dart ────────────────────────────────

export const VenireWorkspaceWidgetDensity = {
  auto: "auto",
  compact: "compact",
  wide: "wide",
  medium: "medium",
  expanded: "expanded",
} as const;
export type VenireWorkspaceWidgetDensity =
  (typeof VenireWorkspaceWidgetDensity)[keyof typeof VenireWorkspaceWidgetDensity];

function resolveWidgetDensity(
  density: VenireWorkspaceWidgetDensity,
  width = 340,
  height = 180,
): VenireWorkspaceWidgetDensity {
  if (density !== VenireWorkspaceWidgetDensity.auto) return density;
  if (width < 170 && height < 170) return VenireWorkspaceWidgetDensity.compact;
  if (height < 120) return VenireWorkspaceWidgetDensity.wide;
  if (width >= 340 && height >= 210) return VenireWorkspaceWidgetDensity.expanded;
  return VenireWorkspaceWidgetDensity.medium;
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
        else if (res.selectedWorkspaceId && res.selectedWorkspaceId !== props.activeWorkspaceId) {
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
          <Text class="text-[14px] font-extrabold truncate" style={{ color: palette.onSurface }}>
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
          <Icon source={FULLSCREEN} size={15} color={palette.onSecondaryContainer} />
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
                <Text class="flex-1 text-[13px] font-semibold truncate" style={{ color: palette.onSurface }}>
                  {ws.name}
                </Text>
                {isCurrent ? (
                  <View
                    class="rounded-full px-[8px] py-[2px]"
                    style={{ backgroundColor: tonal.badgeFill }}
                  >
                    <Text class="text-[10px] font-bold" style={{ color: tonal.badgeForeground }}>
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
