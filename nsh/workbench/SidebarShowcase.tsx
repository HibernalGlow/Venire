/**
 * Full state-matrix & motion-keyframe parity harness for `VenireSidebar`.
 * Covers:
 * - Expanded (220x800): Energy Bare Dark/Light, Shapes+Overlap Dark/Light, Expressive Dark/Light
 * - Motion Keyframes (220x800, Energy Dark): t = 0, 60, 120, 200, 300ms
 * - Collapsed (64x800): Energy Bare Dark/Light, Shapes+Overlap Dark/Light, Expressive Dark/Light
 */

import { mount, signal, View, Text } from "nsh";
import {
  FREYA_PTILO_DEFAULTS,
  VenireSidebar,
  type VenireSidebarDestinationSpec,
  type VenireSidebarWorkspaceSpec,
  type VenireThemeMode,
} from "../packages/venire-ui/src";
import { VENIRE_ENERGY_SURFACES, VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import { venireStandardSpatialCurve } from "../packages/venire-ui/src/components/icons/M3EShapes";

const ALL_DESTINATIONS: Readonly<Record<string, VenireSidebarDestinationSpec>> = {
  recommend: {
    id: "recommend",
    label: "推荐",
    glyph: "sparkle",
    group: "探索",
    family: "blue",
    layers: { back: "clover4Leaf", front: "flower", overlap: true },
  },
  discover: {
    id: "discover",
    label: "发现",
    glyph: "apps",
    group: "探索",
    family: "blue",
    layers: { back: "clover4Leaf", front: "softBurst", overlap: true },
  },
  following: {
    id: "following",
    label: "动态",
    glyph: "layers",
    group: "个人资产",
    family: "cyan",
    layers: { back: "clamShell", front: "clover4Leaf", overlap: true },
  },
  search: {
    id: "search",
    label: "搜索",
    glyph: "search",
    group: "探索",
    family: "amber",
    layers: { back: "gem", front: "puffy", overlap: true },
  },
  me: {
    id: "me",
    label: "我的",
    glyph: "user",
    group: "个人资产",
    family: "violet",
    layers: { back: "flower", front: "cookie6Sided", overlap: true },
  },
  settings: {
    id: "settings",
    label: "设置",
    glyph: "settings",
    group: "个人资产",
    family: "blue",
    layers: { back: "puffy", front: "clamShell", overlap: true },
  },
};

const DESTINATIONS: readonly VenireSidebarDestinationSpec[] =
  FREYA_PTILO_DEFAULTS.navigation.dockTabOrder
    .filter((id) => !FREYA_PTILO_DEFAULTS.navigation.dockHiddenTabs.includes(id))
    .map((id) => ALL_DESTINATIONS[id])
    .filter((d): d is VenireSidebarDestinationSpec => Boolean(d));

const WORKSPACES: readonly VenireSidebarWorkspaceSpec[] = [
  {
    id: FREYA_PTILO_DEFAULTS.workspaces.activeWorkspaceId,
    name: FREYA_PTILO_DEFAULTS.workspaces.activeWorkspaceName,
    iconText: FREYA_PTILO_DEFAULTS.workspaces.activeWorkspaceIcon,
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
  // 4..8: Expand motion keyframes (t = 0, 60, 120, 200, 300ms over 300ms)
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

function SidebarShowcase() {
  const stateIdx = signal(0);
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
        destinations={DESTINATIONS}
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
        isDark={() => current().isDark}
        themeMode={() => current().themeMode}
        backgroundShapes={() => current().shapes}
        overlapShapes={() => current().shapes}
        layeredIcon={() => current().shapes}
      />
      {/* Zero-pixel invisible harness stepper button */}
      <View
        role="button"
        onPress={() => stateIdx.update((i) => (i + 1) % STATES.length)}
        class="absolute right-0 bottom-0 w-[1px] h-[1px] opacity-0"
      >
        <Text class="text-[1px] opacity-0">NEXT_STATE</Text>
      </View>
    </View>
  );
}

mount(SidebarShowcase);
