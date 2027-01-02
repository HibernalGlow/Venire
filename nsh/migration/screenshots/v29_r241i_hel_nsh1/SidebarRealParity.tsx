import { mount, signal, View, Text } from "nsh";
import { INITIAL_STATE_IDX } from "./state_config";
import {
  VenireSidebar,
  type VenireSidebarDestinationSpec,
} from "../../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { VenireSidebarWorkspaceSpec } from "../../../packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
  type VenireThemeMode,
} from "../../../packages/venire-ui/src/tokens/venire_theme";
import { venireStandardSpatialCurve } from "../../../packages/venire-ui/src/components/icons/M3EShapes";

/**
 * Exact 8-destination dataset matching `flutter_latest/venire_sidebar_*.png`
 * so `compare_parity.py` measures true component geometry/color/font parity
 * instead of item-list drift.
 */
const BASELINE_DESTINATIONS: readonly VenireSidebarDestinationSpec[] = [
  {
    id: "recommend",
    label: "推荐",
    glyph: "sparkle",
    group: "探索",
    family: "blue",
    layers: { back: "clover4Leaf", front: "flower", overlap: true },
  },
  {
    id: "discover",
    label: "发现",
    glyph: "apps",
    group: "探索",
    family: "blue",
    layers: { back: "clover4Leaf", front: "softBurst", overlap: true },
  },
  {
    id: "ranking",
    label: "榜单",
    glyph: "leaderboard",
    group: "探索",
    family: "amber",
    layers: { back: "gem", front: "clover4Leaf", overlap: true },
  },
  {
    id: "search",
    label: "搜索",
    glyph: "search",
    group: "探索",
    family: "amber",
    layers: { back: "gem", front: "puffy", overlap: true },
  },
  {
    id: "following",
    label: "动态",
    glyph: "layers",
    group: "个人资产",
    family: "cyan",
    layers: { back: "clamShell", front: "clover4Leaf", overlap: true },
  },
  {
    id: "library",
    label: "收藏",
    glyph: "heart",
    group: "个人资产",
    family: "violet",
    layers: { back: "flower", front: "cookie6Sided", overlap: true },
  },
  {
    id: "review",
    label: "回顾",
    glyph: "play",
    group: "个人资产",
    family: "red",
    layers: { back: "puffy", front: "gem", overlap: true },
  },
  {
    id: "stats",
    label: "数据",
    glyph: "leaderboard",
    group: "个人资产",
    family: "cyan",
    layers: { back: "clover4Leaf", front: "puffy", overlap: true },
  },
];

const WORKSPACES: readonly VenireSidebarWorkspaceSpec[] = [
  {
    id: "ptilo",
    name: "Ptilo",
    iconText: "PT",
    subtitle: "Pixiv 独立空间",
    accentColor: "#3186FF",
    pinned: true,
  },
  {
    id: "booruflow",
    name: "BooruFlow",
    iconText: "BF",
    subtitle: "Booru 多图源空间",
    accentColor: "#00B853",
  },
  {
    id: "unified",
    name: "Unified",
    iconText: "UN",
    subtitle: "Pixiv + Booru 混合空间",
    accentColor: "#FFCA00",
  },
];

interface HarnessState {
  readonly isDark: boolean;
  readonly progress: number;
  readonly shapes: boolean;
  readonly themeMode: VenireThemeMode;
}

const STATES: readonly HarnessState[] = [
  // 0..3: Expanded 220x800 Energy matrix
  { isDark: true, progress: 1.0, shapes: false, themeMode: "energy" },
  { isDark: false, progress: 1.0, shapes: false, themeMode: "energy" },
  { isDark: true, progress: 1.0, shapes: true, themeMode: "energy" },
  { isDark: false, progress: 1.0, shapes: true, themeMode: "energy" },
  // 4..8: Motion keyframes (t = 0, 60, 120, 200, 300ms over 300ms)
  { isDark: true, progress: venireStandardSpatialCurve(0 / 300), shapes: false, themeMode: "energy" },
  { isDark: true, progress: venireStandardSpatialCurve(60 / 300), shapes: false, themeMode: "energy" },
  { isDark: true, progress: venireStandardSpatialCurve(120 / 300), shapes: false, themeMode: "energy" },
  { isDark: true, progress: venireStandardSpatialCurve(200 / 300), shapes: false, themeMode: "energy" },
  { isDark: true, progress: venireStandardSpatialCurve(300 / 300), shapes: false, themeMode: "energy" },
  // 9..12: Collapsed 64x800 Energy matrix
  { isDark: true, progress: 0.0, shapes: false, themeMode: "energy" },
  { isDark: false, progress: 0.0, shapes: false, themeMode: "energy" },
  { isDark: true, progress: 0.0, shapes: true, themeMode: "energy" },
  { isDark: false, progress: 0.0, shapes: true, themeMode: "energy" },
  // 13..14: Expanded 220x800 Expressive (Calm M3E) matrix
  { isDark: true, progress: 1.0, shapes: false, themeMode: "calm_m3e" },
  { isDark: false, progress: 1.0, shapes: false, themeMode: "calm_m3e" },
  // 15..16: Collapsed 64x800 Expressive (Calm M3E) matrix
  { isDark: true, progress: 0.0, shapes: false, themeMode: "calm_m3e" },
  { isDark: false, progress: 0.0, shapes: false, themeMode: "calm_m3e" },
];

export default function SidebarRealParity() {
  const stateIdx = signal(INITIAL_STATE_IDX);
  const selectedId = signal("discover");
  const activeWorkspaceId = signal("ptilo");

  const current = () => STATES[stateIdx() % STATES.length];

  const rootBg = () => {
    const s = current();
    const mode = s.isDark ? "dark" : "light";
    if (s.themeMode === "calm_m3e") {
      return VENIRE_EXPRESSIVE_SURFACES[mode].canvas;
    }
    return VENIRE_ENERGY_SURFACES[mode].canvas;
  };

  return (
    <View class="flex-1 relative" style={{ backgroundColor: rootBg() }}>
      <VenireSidebar
        destinations={BASELINE_DESTINATIONS}
        selectedId={selectedId}
        onSelect={(id) => selectedId.set(id)}
        workspaces={WORKSPACES}
        activeWorkspaceId={activeWorkspaceId}
        onSelectWorkspace={(id) => activeWorkspaceId.set(id)}
        onManageWorkspaces={() => stateIdx.update((i) => (i + 1) % STATES.length)}
        expanded={() => current().progress >= 0.5}
        progress={() => current().progress}
        onToggleExpand={() => {}}
        onCustomize={() => {}}
        customizeLabel="Dock 与导航定制"
        isDark={() => current().isDark}
        themeMode={() => current().themeMode}
        backgroundShapes={() => current().shapes}
        overlapShapes={() => current().shapes}
        layeredIcon={() => current().shapes}
      />
      <View
        testID="next-state-btn"
        accessibilityLabel="NEXT_STATE"
        role="button"
        onPress={() => stateIdx.update((i) => (i + 1) % STATES.length)}
        class="absolute right-0 bottom-0 w-[8px] h-[8px]"
        style={{ backgroundColor: rootBg() }}
      />
    </View>
  );
}

mount(SidebarRealParity);
