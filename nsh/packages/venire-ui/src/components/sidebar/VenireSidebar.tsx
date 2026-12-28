/**
 * Atomic 1:1 composition of `VenireSidebar` (`venire_sidebar_panes.dart`).
 * Supports both EnergyUI (`energy`) and Material 3 Expressive (`calm_m3e`).
 * Colors resolve through `resolveSidebarPalette` (`nsh-m3@0.3.3` + `venire_theme.ts`).
 */

import { Scroll, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { VenireGlyphName } from "../icons/VenireGlyph";
import { resolveSidebarPalette } from "./sidebar_theme";
import type { VenireNavigationLayersSpec } from "./VenireNavigationMark";
import { VenireSidebarFooterRow } from "./VenireSidebarFooterRow";
import { VenireSidebarGroupHeader } from "./VenireSidebarGroupHeader";
import {
  VenireSidebarNavItem,
  type EnergyFamilyName,
} from "./VenireSidebarNavItem";
import {
  VenireSidebarWorkspaceHeader,
  type VenireSidebarWorkspaceSpec,
} from "./VenireSidebarWorkspaceHeader";
import { VenireSidebarWorkspaceQuickStrip } from "./VenireSidebarWorkspaceQuickStrip";

export interface VenireSidebarDestinationSpec {
  readonly id: string;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly group: string;
  readonly family: EnergyFamilyName;
  readonly layers?: VenireNavigationLayersSpec;
}

export function VenireSidebar(props: {
  destinations: readonly VenireSidebarDestinationSpec[];
  selectedId: () => string;
  onSelect: (id: string) => void;
  workspaces: readonly VenireSidebarWorkspaceSpec[];
  activeWorkspaceId: () => string;
  onSelectWorkspace: (id: string) => void;
  onManageWorkspaces?: () => void;
  expanded: () => boolean;
  progress?: () => number;
  onToggleExpand: () => void;
  onCustomize?: () => void;
  isDark: () => boolean;
  themeMode?: () => VenireThemeMode;
  backgroundShapes?: () => boolean;
  overlapShapes?: () => boolean;
  layeredIcon?: () => boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const isCalm = () => mode() === "calm_m3e";
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme());
  const effectiveProgress = () =>
    Math.max(0, Math.min(1, props.progress ? props.progress() : props.expanded() ? 1 : 0));
  const paneWidth = () => Math.round(64 + (220 - 64) * effectiveProgress());

  const activeWs = () =>
    props.workspaces.find((w) => w.id === props.activeWorkspaceId()) ??
    props.workspaces[0];
  const activeWsIndex = () =>
    Math.max(
      0,
      props.workspaces.findIndex((w) => w.id === props.activeWorkspaceId()),
    );

  const groups: { title: string; items: VenireSidebarDestinationSpec[] }[] = [];
  for (const d of props.destinations) {
    const existing = groups.find((g) => g.title === d.group);
    if (existing) existing.items.push(d);
    else groups.push({ title: d.group, items: [d] });
  }

  return (
    <View
      testID="venire-sidebar"
      accessibilityLabel={
        effectiveProgress() >= 0.5
          ? tr("sidebar.rail_expanded_a11y")
          : tr("sidebar.rail_collapsed_a11y")
      }
      class="h-full border-r overflow-hidden"
      style={{
        width: paneWidth(),
        backgroundColor: palette().paneBg,
        borderColor: palette().paneBorder,
      }}
    >
      {/* Top vertical inset: 4px (_kSidebarVerticalInset) */}
      <View class="h-[4px]" />

      {/* Workspace Header Card (guarded against empty workspaces) */}
      {props.workspaces.length > 0 ? (
        <VenireSidebarWorkspaceHeader
          workspace={activeWs}
          workspaceIndex={activeWsIndex}
          progress={effectiveProgress}
          isDark={props.isDark}
          themeMode={mode}
          onPress={() => props.onManageWorkspaces?.()}
        />
      ) : null}

      {/* Scrollable Destination List */}
      <Scroll class="flex-1">
        <View>
          {groups.map((grp) => (
            <View>
              <VenireSidebarGroupHeader
                title={grp.title}
                progress={effectiveProgress}
                isDark={props.isDark}
                themeMode={mode}
              />
              {grp.items.map((item) => (
                <VenireSidebarNavItem
                  glyph={item.glyph}
                  label={item.label}
                  family={item.family}
                  selected={() => props.selectedId() === item.id}
                  progress={effectiveProgress}
                  isDark={props.isDark}
                  themeMode={mode}
                  layers={() => {
                    if (!props.backgroundShapes?.() || !item.layers) return undefined;
                    return {
                      back: item.layers.back,
                      front: item.layers.front,
                      overlap: props.overlapShapes?.() ?? item.layers.overlap ?? false,
                    };
                  }}
                  layeredIcon={() => props.layeredIcon?.() ?? false}
                  onPress={() => props.onSelect(item.id)}
                />
              ))}
            </View>
          ))}
        </View>
      </Scroll>

      {/* Workspace Quick Switcher Strip */}
      <VenireSidebarWorkspaceQuickStrip
        workspaces={props.workspaces}
        activeId={props.activeWorkspaceId}
        progress={effectiveProgress}
        isDark={props.isDark}
        themeMode={mode}
        onSelect={props.onSelectWorkspace}
        onManage={props.onManageWorkspaces}
      />

      {/* Customize Row */}
      <VenireSidebarFooterRow
        glyph="sliders"
        label={tr("sidebar.dock_customize")}
        progress={effectiveProgress}
        isDark={props.isDark}
        themeMode={mode}
        verticalPadding={false}
        onPress={() => props.onCustomize?.()}
      />

      {/* 8px Toggle Gap (_kSidebarToggleGap) */}
      <View class="h-[8px]" />

      {/* Collapse/Expand Toggle Row */}
      <View
        testID="sidebar-toggle-expand"
        accessibilityLabel={
          effectiveProgress() >= 0.5
            ? tr("sidebar.collapse_rail")
            : tr("sidebar.expand_rail")
        }
      >
        <VenireSidebarFooterRow
          glyph="sidebar"
          label={effectiveProgress() >= 0.5 ? tr("common.collapse") : tr("common.expand")}
          progress={effectiveProgress}
          isDark={props.isDark}
          themeMode={mode}
          verticalPadding={false}
          onPress={props.onToggleExpand}
        />
      </View>

      {/* Bottom vertical inset: 4px (_kSidebarVerticalInset) */}
      <View class="h-[4px]" />
    </View>
  );
}
