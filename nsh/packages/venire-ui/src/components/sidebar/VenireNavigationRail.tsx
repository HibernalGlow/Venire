/**
 * Official `nsh-m3` `NavigationRail` wrapper for the desktop shell.
 *
 * Replaces the hand-rolled JS `requestAnimationFrame` width/indicator loops in
 * `VenireSidebar.tsx` with `nsh-m3`'s Rust-native `animate_layout` spring
 * (96dp collapsed <-> 240dp expanded) and `follow()` sliding selection pill.
 */

import { computed, Text, View, type JSX } from "nsh";
import { IconButton, NavigationRail, NavigationRailItem, NavigationRailSection } from "nsh-m3";
import { VenireWindowChromeContext } from "../chrome/venire_window_chrome_parity";
import { tr } from "../../i18n/nsh_i18n";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { resolveSidebarPalette, rgbaColor } from "./sidebar_theme";
import type { VenireSidebarDestinationSpec } from "./VenireSidebar";
import { VenireSidebarFooterRow } from "./VenireSidebarFooterRow";
import {
  VenireSidebarWorkspaceHeader,
  type VenireSidebarWorkspaceSpec,
} from "./VenireSidebarWorkspaceHeader";
import { VenireSidebarWorkspaceQuickStrip } from "./VenireSidebarWorkspaceQuickStrip";

export const VENIRE_NAV_RAIL_COLLAPSED_WIDTH = 96;
export const VENIRE_NAV_RAIL_EXPANDED_WIDTH = 240;

export function resolveVenireNavRailWidth(expanded: boolean): number {
  return expanded ? VENIRE_NAV_RAIL_EXPANDED_WIDTH : VENIRE_NAV_RAIL_COLLAPSED_WIDTH;
}

export interface VenireNavigationRailProps {
  readonly togglePlacement?: "top" | "bottom";
  readonly toggleTestID?: string;
  readonly customizeLabel?: string;
  readonly customizeTestID?: string;
  readonly destinations: readonly VenireSidebarDestinationSpec[];
  readonly selectedId: () => string;
  readonly onSelect: (id: string) => void;
  readonly workspaces: readonly VenireSidebarWorkspaceSpec[];
  readonly activeWorkspaceId: () => string;
  readonly onSelectWorkspace: (id: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly expanded: () => boolean;
  readonly onToggleExpand: () => void;
  readonly canRestoreDetail?: () => boolean;
  readonly onRestoreDetail?: () => void;
  readonly onCustomize?: () => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly showBorder?: boolean;
  readonly materialTranslucent?: () => boolean;
  readonly materialOpacity?: () => number;
  readonly footer?: JSX.Element;
}

export function VenireNavigationRail(props: VenireNavigationRailProps) {
  const theme = useVenireExpressiveTheme();
  const chrome = VenireWindowChromeContext();
  const fusedInset = () =>
    chrome().contentUnderTitleBar && chrome().topInset > 0 ? chrome().trafficLightsArea.height : 0;

  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const isCalm = () => mode() !== "energy";
  const palette = () => resolveSidebarPalette(isCalm(), props.isDark(), theme(), mode());
  const materialActive = () => Boolean(props.materialTranslucent?.());
  const materialAlpha = () => {
    const raw = props.materialOpacity
      ? props.materialOpacity()
      : FREYA_PTILO_DEFAULTS.appearance.sidebarMaterialOpacity;
    return Math.max(0, Math.min(1, raw / 100));
  };
  // Paint the sidebar tint once on the outer column so header, NavigationRail,
  // and footer share one seamless material surface without stacked opacity.
  const sidebarBg = () =>
    materialActive()
      ? rgbaColor(palette().paneBg, materialAlpha())
      : palette().paneBg;

  const progress = () => (props.expanded() ? 1 : 0);
  const activeWs = () =>
    props.workspaces.find((w) => w.id === props.activeWorkspaceId()) ?? props.workspaces[0];
  const activeWsIndex = () =>
    Math.max(
      0,
      props.workspaces.findIndex((w) => w.id === props.activeWorkspaceId()),
    );

  const groups = computed(() => {
    const result: { id: string; title: string; items: VenireSidebarDestinationSpec[] }[] = [];
    for (const d of props.destinations) {
      const id = d.groupId ?? d.group;
      const existing = result.find((g) => g.id === id);
      if (existing) existing.items.push(d);
      else result.push({ id, title: d.group, items: [d] });
    }
    return result;
  });

  const renderToggleRow = () => (
    <VenireSidebarFooterRow
      testID={props.toggleTestID ?? "sidebar-toggle-expand"}
      glyph="sidebar"
      label={props.expanded() ? tr("common.collapse") : tr("common.expand")}
      accessibilityLabel={props.expanded() ? tr("sidebar.collapse_rail") : tr("sidebar.expand_rail")}
      progress={progress}
      isDark={props.isDark}
      themeMode={mode}
      sideInset={12}
      iconInset={8}
      fontWeight="semibold"
      accessibilityState={() => ({ expanded: props.expanded() })}
      onPress={props.onToggleExpand}
    />
  );

  const headerSlot = () => (
    <View class="w-full flex-col gap-[4px]">
      {props.workspaces.length > 0 ? (
        <View class={props.expanded() ? "w-full flex-row items-center" : "w-full flex-col items-center"}>
          <View class={props.expanded() ? "flex-1 min-w-0" : "w-full"}>
            <VenireSidebarWorkspaceHeader
              workspace={activeWs}
              workspaceIndex={activeWsIndex}
              progress={progress}
              isDark={props.isDark}
              themeMode={mode}
              sideInset={0}
              itemWidth={48}
              onPress={() => props.onManageWorkspaces?.()}
            />
          </View>
          {props.canRestoreDetail?.() && props.onRestoreDetail ? (
            <IconButton
              testID="desktop_detail_sidebar_expand_btn"
              variant="text"
              size="small"
              accessibilityLabel={tr("detail.sidebar_expand")}
              onPress={props.onRestoreDetail}
            >
              <VenireGlyph name="sidebar" size={20} color={() => palette().onSurfaceVariant} />
            </IconButton>
          ) : null}
        </View>
      ) : null}
      {props.togglePlacement === "top" ? (
        <View class="w-full items-center">
          <IconButton
            testID={props.toggleTestID ?? "sidebar-toggle-expand"}
            variant="text"
            size="small"
            accessibilityLabel={props.expanded() ? tr("sidebar.collapse_rail") : tr("sidebar.expand_rail")}
            onPress={props.onToggleExpand}
          >
            <VenireGlyph name="sidebar" size={20} color={() => palette().onSurfaceVariant} />
          </IconButton>
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      class="h-full flex-col overflow-hidden"
      windows={materialActive() ? { backdrop: { material: "blur" } } : undefined}
      style={{
        flexShrink: 0,
        backgroundColor: sidebarBg(),
        borderRightWidth: props.showBorder === false ? 0 : 1,
        borderRightColor: palette().paneBorder,
      }}
    >
      {/* Keep the fused macOS traffic-lights band draggable above the rail. */}
      <View
        desktop={chrome().contentUnderTitleBar ? { windowDrag: true } : undefined}
        style={{ height: fusedInset(), flexShrink: 0 }}
      />

      <NavigationRail
        testID="venire-sidebar"
        class="flex-1 min-h-0"
        expanded={props.expanded()}
        arrangement="top"
        style={{ backgroundColor: "transparent" }}
        accessibilityLabel={
          props.expanded()
            ? tr("sidebar.rail_expanded_a11y")
            : tr("sidebar.rail_collapsed_a11y")
        }
        header={headerSlot()}
      >
        {groups().length === 0 ? (
          props.expanded() ? (
            <View class="px-[16px] py-[20px] items-center justify-center">
              <Text
                class="text-[12px] text-center"
                style={{ color: palette().onSurfaceVariant }}
              >
                暂无导航项
              </Text>
            </View>
          ) : null
        ) : (
          groups().map((grp) => (
            <>
              {grp.title ? <NavigationRailSection label={grp.title} /> : null}
              {grp.items.map((item) => (
                <NavigationRailItem
                  testID={item.testID ?? "sidebar-nav-" + item.id}
                  label={item.label}
                  selected={props.selectedId() === item.id}
                  icon={
                    <VenireGlyph
                      name={item.glyph}
                      size={22}
                      color={() =>
                        props.selectedId() === item.id
                          ? palette().onSecondaryContainer
                          : palette().onSurfaceVariant
                      }
                      filled={() => props.selectedId() === item.id}
                    />
                  }
                  onPress={() => props.onSelect(item.id)}
                />
              ))}
            </>
          ))
        )}
      </NavigationRail>

      {/* `width: 0, minWidth: "100%"` stops footer intrinsic width from fighting NavigationRail's animated width. */}
      <View
        class="shrink-0 overflow-hidden"
        style={{ width: 0, minWidth: "100%" }}
      >
        {props.footer ?? null}

        {props.workspaces.length ? (
          <VenireSidebarWorkspaceQuickStrip
            workspaces={props.workspaces}
            activeId={props.activeWorkspaceId}
            progress={progress}
            isDark={props.isDark}
            themeMode={mode}
            sideInset={12}
            onSelect={props.onSelectWorkspace}
            onManage={props.onManageWorkspaces}
          />
        ) : null}

        {props.onCustomize ? (
          <VenireSidebarFooterRow
            glyph="sliders"
            testID={props.customizeTestID}
            label={props.customizeLabel ?? tr("sidebar.dock_customize")}
            progress={progress}
            isDark={props.isDark}
            themeMode={mode}
            sideInset={12}
            iconInset={8}
            onPress={() => props.onCustomize?.()}
          />
        ) : null}

        {props.togglePlacement !== "top" ? (
          <View style={{ paddingTop: 4 }}>{renderToggleRow()}</View>
        ) : null}

        <View class="h-[4px]" />
      </View>
    </View>
  );
}
