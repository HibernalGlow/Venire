/**
 * Atomic 1:1 composition of `VenireSidebar` (`venire_sidebar_panes.dart`).
 *
 * Supports full state matrix:
 * - Expanded (220px), Collapsed (64px), and continuous `progress` [0..1] for spring motion
 * - Energy Dark / Light themes
 * - Shape System: `backgroundShapes` (`VenireNavigationHighlight`), `overlapShapes`, `layeredIcon` (`VenireNavigationMark`)
 */

import { Scroll, View } from "nsh";
import type { VenireGlyphName } from "../icons/VenireGlyph";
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
  /** Optional continuous animation progress [0..1] (defaults to expanded ? 1 : 0). */
  progress?: () => number;
  onToggleExpand: () => void;
  onCustomize?: () => void;
  isDark: () => boolean;
  /** Enables M3E Background Shapes (`VenireNavigationHighlight`) on selected nav row. */
  backgroundShapes?: () => boolean;
  /** Enables 2-layer Overlap silhouette in `VenireNavigationHighlight`. */
  overlapShapes?: () => boolean;
  /** Enables 1+1=3 `VenireNavigationMark` dual-shape icon rendering. */
  layeredIcon?: () => boolean;
}) {
  const effectiveProgress = () =>
    props.progress ? props.progress() : props.expanded() ? 1 : 0;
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
      class={`h-full border-r overflow-hidden ${
        props.isDark()
          ? "bg-[#07080B] border-[#26292E]"
          : "bg-[#F8F9FC] border-[#DFE2E8]"
      }`}
      style={{ width: paneWidth() }}
    >
      {/* Top vertical inset: 4px (_kSidebarVerticalInset) */}
      <View class="h-[4px]" />

      {/* Workspace Header Card */}
      <VenireSidebarWorkspaceHeader
        workspace={activeWs}
        workspaceIndex={activeWsIndex}
        progress={effectiveProgress}
        isDark={props.isDark}
        onPress={() => props.onManageWorkspaces?.()}
      />

      {/* Scrollable Destination List */}
      <Scroll class="flex-1">
        <View>
          {groups.map((grp) => (
            <View>
              <VenireSidebarGroupHeader
                title={grp.title}
                progress={effectiveProgress}
                isDark={props.isDark}
              />
              {grp.items.map((item) => (
                <VenireSidebarNavItem
                  glyph={item.glyph}
                  label={item.label}
                  family={item.family}
                  selected={() => props.selectedId() === item.id}
                  progress={effectiveProgress}
                  isDark={props.isDark}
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
        onSelect={props.onSelectWorkspace}
        onManage={props.onManageWorkspaces}
      />

      {/* Customize Row */}
      <VenireSidebarFooterRow
        glyph="sliders"
        label="Dock 与导航定制"
        progress={effectiveProgress}
        isDark={props.isDark}
        onPress={() => props.onCustomize?.()}
      />

      {/* 8px Toggle Gap (_kSidebarToggleGap) */}
      <View class="h-[8px]" />

      {/* Collapse/Expand Toggle Row */}
      <VenireSidebarFooterRow
        glyph="sidebar"
        label={effectiveProgress() >= 0.5 ? "收起" : "展开"}
        progress={effectiveProgress}
        isDark={props.isDark}
        onPress={props.onToggleExpand}
      />

      {/* Bottom vertical inset: 4px (_kSidebarVerticalInset) */}
      <View class="h-[4px]" />
    </View>
  );
}
