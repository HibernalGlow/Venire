/**
 * Isolated `PtiloTopBar` + `VenireSegmentedBar` + `VenireEnergyOverlapBadge` +
 * `VenireEnergyHeaderHorizon` 1:1 parity harness (`960×220`).
 *
 * Covers:
 * - Energy Dark & Energy Light static baselines
 * - Expressive (Calm M3E) Dark & Light baselines
 * - Selected tab & 27bc6bf9c fullscreen workspace segment switching
 * - Deterministic motion keyframes (`t = 0, 40, 80, 120, 200, 300ms`) for
 *   sliding segmented indicator + fullscreen segment morph filmstrip verification
 */

import { keymap, mount, signal, View } from "nsh";
import {
  PtiloTopBar,
  resolveChromePalette,
  sampleSegmentedMotionProgress,
  VenireEnergyOverlapBadge,
  type ChromeGlyphName,
  type FullscreenWorkspaceSegmentItem,
  type PtiloTopBarActionItem,
  type VenireEnergyAccentFamily,
  type VenireSegmentOption,
  type VenireThemeMode,
} from "../packages/venire-ui/src/components/chrome";

type TopTabId = "recommend" | "discover" | "ranking" | "following";

const TABS: readonly VenireSegmentOption<TopTabId>[] = [
  { value: "recommend", label: "推荐", glyph: "sparkle", family: "blue" },
  { value: "discover", label: "发现", glyph: "apps", family: "blue" },
  { value: "ranking", label: "榜单", glyph: "leaderboard", family: "yellow" },
  { value: "following", label: "动态", glyph: "layers", family: "cyan" },
];

const WORKSPACE_SEGMENTS: readonly FullscreenWorkspaceSegmentItem[] = [
  {
    id: "ptilo",
    title: "Ptilo",
    startColor: "#3186FF",
    endColor: "#8EA8FF",
  },
  {
    id: "booru",
    title: "BooruFlow",
    startColor: "#00B853",
    endColor: "#42E6D6",
  },
  {
    id: "unified",
    title: "Unified",
    startColor: "#FF9800",
    endColor: "#FF6E9C",
  },
];

const SIX_FAMILIES: readonly {
  family: VenireEnergyAccentFamily;
  icon: ChromeGlyphName;
}[] = [
  { family: "blue", icon: "apps" },
  { family: "red", icon: "heart" },
  { family: "yellow", icon: "leaderboard" },
  { family: "green", icon: "play" },
  { family: "violet", icon: "sparkle" },
  { family: "cyan", icon: "layers" },
];

import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";

const MOTION_TIMESTAMPS = [0, 40, 80, 120, 200, 300] as const;

function TopBarShowcase() {
  const isDark = signal(FREYA_PTILO_DEFAULTS.appearance.brightness === "dark");
  const themeMode = signal<VenireThemeMode>(FREYA_PTILO_DEFAULTS.appearance.themeMode);
  const selectedTab = signal<TopTabId>("discover");
  const activeWsId = signal("ptilo");
  const motionTimeMs = signal<number | null>(null);
  const compactMode = signal(false);
  const highContrast = signal(false);
  const focusRing = signal(false);

  const activeTabSpec = () =>
    TABS.find((t) => t.value === selectedTab()) ?? TABS[1];

  const palette = () => resolveChromePalette(isDark(), themeMode());

  const animatedTabIndexOverride = () => {
    const tMs = motionTimeMs();
    if (tMs === null) {
      return TABS.findIndex((t) => t.value === selectedTab());
    }
    const p = sampleSegmentedMotionProgress(tMs, 260, 380.0, 39.0);
    return 1 + p;
  };

  const workspaceMorphAmounts = (): Readonly<Record<string, number>> => {
    const tMs = motionTimeMs();
    if (tMs === null) {
      const active = activeWsId();
      return {
        ptilo: active === "ptilo" ? 1 : 0,
        booru: active === "booru" ? 1 : 0,
        unified: active === "unified" ? 1 : 0,
      };
    }
    const p = sampleSegmentedMotionProgress(tMs, 260, 380.0, 39.0);
    return {
      ptilo: 1 - p,
      booru: p,
      unified: 0,
    };
  };

  keymap.bind({
    t: () => isDark.update((v) => !v),
    e: () => themeMode.update((m) => (m === "energy" ? "calm_m3e" : "energy")),
    m: () => compactMode.update((v) => !v),
    h: () => highContrast.update((v) => !v),
    k: () => focusRing.update((v) => !v),
    r: () => {
      motionTimeMs.set(null);
      selectedTab.set("ranking");
      activeWsId.set("booru");
    },
    d: () => {
      motionTimeMs.set(null);
      selectedTab.set("discover");
      activeWsId.set("ptilo");
    },
    "1": () => {
      selectedTab.set("discover");
      activeWsId.set("ptilo");
      motionTimeMs.set(MOTION_TIMESTAMPS[0]);
    },
    "2": () => {
      selectedTab.set("ranking");
      activeWsId.set("booru");
      motionTimeMs.set(MOTION_TIMESTAMPS[1]);
    },
    "3": () => {
      selectedTab.set("ranking");
      activeWsId.set("booru");
      motionTimeMs.set(MOTION_TIMESTAMPS[2]);
    },
    "4": () => {
      selectedTab.set("ranking");
      activeWsId.set("booru");
      motionTimeMs.set(MOTION_TIMESTAMPS[3]);
    },
    "5": () => {
      selectedTab.set("ranking");
      activeWsId.set("booru");
      motionTimeMs.set(MOTION_TIMESTAMPS[4]);
    },
    "6": () => {
      selectedTab.set("ranking");
      activeWsId.set("booru");
      motionTimeMs.set(MOTION_TIMESTAMPS[5]);
    },
  });

  const actions: readonly PtiloTopBarActionItem[] = [
    {
      id: "feed",
      label: "信息流",
      glyph: "list",
      onPress: () => isDark.update((v) => !v),
    },
    {
      id: "search",
      glyph: "search",
      onPress: () => {},
    },
    {
      id: "refresh",
      glyph: "refresh",
      onPress: () => {},
    },
    {
      id: "settings",
      glyph: "settings",
      onPress: () => {},
    },
    {
      id: "more",
      glyph: "more",
      onPress: () => {},
    },
  ];

  return (
    <View
      class="flex-1"
      style={{ backgroundColor: palette().surface }}
    >
      <PtiloTopBar
        title={() => activeTabSpec().label}
        badgeIcon={() => activeTabSpec().glyph}
        badgeFamily={() => activeTabSpec().family ?? "blue"}
        isDark={isDark}
        themeMode={themeMode}
        layout={() => (compactMode() ? "mobile" : "desktop")}
        tabs={TABS}
        selectedTab={selectedTab}
        onSelectTab={(v) => {
          motionTimeMs.set(null);
          selectedTab.set(v);
        }}
        actions={actions}
        workspaceSegments={WORKSPACE_SEGMENTS}
        activeWorkspaceSegmentId={activeWsId}
        onSelectWorkspaceSegment={(id) => {
          motionTimeMs.set(null);
          activeWsId.set(id);
        }}
        horizonActive={() => true}
        horizonHeight={3.0}
        animatedTabIndexOverride={animatedTabIndexOverride}
        workspaceMorphAmounts={workspaceMorphAmounts}
      />

      {/* 6-Family VenireEnergyOverlapBadge Showcase Strip (canonical default size = 34) */}
      <View class="flex-row items-center px-[20px] pt-[16px] gap-[16px]">
        {SIX_FAMILIES.map((item, idx) => (
          <VenireEnergyOverlapBadge
            family={item.family}
            icon={item.icon}
            size={34}
            isDark={isDark}
            highContrast={highContrast}
            focused={() => focusRing() && idx === 0}
            accessibilityLabel={`${item.family} 家族叠标`}
          />
        ))}
      </View>
    </View>
  );
}

mount(TopBarShowcase);
