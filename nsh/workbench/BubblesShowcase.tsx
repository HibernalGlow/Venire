/**
 * Full Dark/Light parity & Motion Keyframe showcase for `Venire` workspace bubbles
 * and desktop Anchored Popover workspace switcher.
 *
 * Canvas: 360x760 (720x1520 @ 2x Retina), matching the live Flutter baseline:
 * - State 0: Energy Dark (static settled)
 * - State 1: Energy Light (static settled)
 * - States 2..7: Motion keyframes at t = 0, 40, 80, 120, 200, 300ms (Energy Dark)
 */

import { mount, signal, View } from "nsh";
import { Button } from "nsh/base";
import {
  getEnergyBubbleScheme,
  venireEaseOutCubic,
  VenireSidebarWorkspaceBubbles,
  VenireWorkspaceSwitcherPopover,
  type BubbleBarVisualState,
  type VenireSwitcherWorkspaceItem,
  type WorkspaceBubbleItem,
} from "../packages/venire-ui/src/components/bubbles";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { venireStandardSpatialCurve } from "../packages/venire-ui/src/components/icons/M3EShapes";

const SAMPLE_BUBBLES: readonly WorkspaceBubbleItem[] = [
  {
    workspaceId: "artist:wlop",
    displayTitle: "WLOP",
    kind: "artist",
    artistId: "wlop",
    itemCount: 42,
  },
  {
    workspaceId: "novel:rezero",
    displayTitle: "Re:Zero 第八章",
    kind: "novel",
    progress: 0.68,
  },
  {
    workspaceId: "special:search",
    displayTitle: "全局搜索",
    kind: "specialPanel",
    specialPanelKind: "search",
  },
  {
    workspaceId: "manga:frieren",
    displayTitle: "葬送的芙莉莲",
    kind: "manga",
    progress: 0.35,
    dormant: true,
  },
];

const SAMPLE_WORKSPACES: readonly VenireSwitcherWorkspaceItem[] = [
  {
    id: "ptilo",
    name: "Ptilo",
    iconText: "PT",
    subtitle: "Pixiv 独立空间",
    badgeText: "1源",
    accentColor: "#3186FF",
    pinned: true,
  },
  {
    id: "booruflow",
    name: "BooruFlow",
    iconText: "BF",
    subtitle: "Booru 多图源空间",
    badgeText: "6源",
    accentColor: "#00B853",
  },
  {
    id: "unified",
    name: "Unified",
    iconText: "UN",
    subtitle: "多源联合空间",
    badgeText: "联合",
    accentColor: "#FFCA00",
  },
];

interface HarnessState {
  readonly isDark: boolean;
  readonly isMotion: boolean;
  readonly motionMs: number;
}

const STATES: readonly HarnessState[] = [
  // 0..1: Static Dark / Light baselines
  { isDark: true, isMotion: false, motionMs: 300 },
  { isDark: false, isMotion: false, motionMs: 300 },
  // 2..7: Motion keyframes (t = 0, 40, 80, 120, 200, 300ms)
  { isDark: true, isMotion: true, motionMs: 0 },
  { isDark: true, isMotion: true, motionMs: 40 },
  { isDark: true, isMotion: true, motionMs: 80 },
  { isDark: true, isMotion: true, motionMs: 120 },
  { isDark: true, isMotion: true, motionMs: 200 },
  { isDark: true, isMotion: true, motionMs: 300 },
];

function BubblesShowcase() {
  const stateIdx = signal(0);
  const activeBubbleId = signal<string>("artist:wlop");
  const activeWorkspaceId = signal<string>("ptilo");
  const barState = signal<BubbleBarVisualState>("collapsed");

  const current = () => STATES[stateIdx() % STATES.length];
  const isDark = () => current().isDark;
  const scheme = () => getEnergyBubbleScheme(isDark());

  const fastT = () => {
    const st = current();
    if (!st.isMotion) return 0;
    return venireEaseOutCubic(Math.min(1, st.motionMs / 160));
  };

  const popoverEnter = () => {
    const st = current();
    if (!st.isMotion) return 1.0;
    return venireStandardSpatialCurve(Math.min(1, st.motionMs / 300));
  };

  const itemSelectionProgress = (workspaceId: string): number => {
    const st = current();
    if (!st.isMotion) {
      return activeBubbleId() === workspaceId ? 1 : 0;
    }
    const t = fastT();
    if (workspaceId === "artist:wlop") return 1 - t;
    if (workspaceId === "novel:rezero") return t;
    return 0;
  };

  const barExpandProgress = (): number => {
    const st = current();
    if (!st.isMotion) {
      return barState() === "expanded" ? 1 : 0;
    }
    return fastT();
  };

  return (
    <VenireExpressiveThemeProvider
      preset="energy"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        class="flex-1 relative"
        style={{ backgroundColor: scheme().surface }}
      >
        {/* Top row: Expanded (252px) + Collapsed (64px) SidebarWorkspaceBubbles */}
        <View class="p-[16px]">
          <View class="w-[328px] h-[268px] flex-row items-stretch">
            <View
              class="w-[252px] h-full"
              style={{
                backgroundColor: scheme().surfaceContainerLow,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: scheme().outlineVariant,
              }}
            >
              <VenireSidebarWorkspaceBubbles
                items={SAMPLE_BUBBLES}
                activeWorkspaceId={activeBubbleId}
                itemSelectionProgress={itemSelectionProgress}
                barState={barState}
                barExpandProgress={barExpandProgress}
                sidebarExpanded={() => true}
                maxInline={3}
                isDark={isDark}
                onSelectWorkspace={(id) => activeBubbleId.set(id)}
                onDismissWorkspace={() => {}}
                onToggleExpandedBar={() =>
                  barState.update((s) => (s === "expanded" ? "collapsed" : "expanded"))
                }
              />
            </View>

            <View class="w-[12px]" />

            <View
              class="w-[64px] h-full"
              style={{
                backgroundColor: scheme().surfaceContainerLow,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: scheme().outlineVariant,
              }}
            >
              <VenireSidebarWorkspaceBubbles
                items={SAMPLE_BUBBLES}
                activeWorkspaceId={activeBubbleId}
                itemSelectionProgress={itemSelectionProgress}
                barState={barState}
                barExpandProgress={barExpandProgress}
                sidebarExpanded={() => false}
                maxInline={3}
                isDark={isDark}
                onSelectWorkspace={(id) => activeBubbleId.set(id)}
                onDismissWorkspace={() => {}}
                onToggleExpandedBar={() =>
                  barState.update((s) => (s === "expanded" ? "collapsed" : "expanded"))
                }
              />
            </View>
          </View>
        </View>

        {/* Desktop Anchored Popover Workspace Switcher */}
        <VenireWorkspaceSwitcherPopover
          workspaces={SAMPLE_WORKSPACES}
          activeWorkspaceId={activeWorkspaceId}
          isDark={isDark}
          panelWidth={336}
          anchorLeft={12}
          anchorTop={300}
          showScrim={true}
          enterProgress={popoverEnter}
          onSelectWorkspace={(id) => activeWorkspaceId.set(id)}
          onManageWorkspaces={() => {}}
          onToggleFullscreen={() => {}}
          onDismiss={() => {}}
        />

        {/* Native Button stepper in bottom-right corner (opacity 0.01 for AppKit hit-test without visual artifacts) */}
        <View class="absolute right-0 bottom-0" style={{ opacity: 0.01 }}>
          <Button onPress={() => stateIdx.update((i) => (i + 1) % STATES.length)}>
            NEXT_STATE
          </Button>
        </View>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(BubblesShowcase);
