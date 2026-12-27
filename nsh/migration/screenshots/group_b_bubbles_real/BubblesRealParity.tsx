/**
 * Isolated Group B parity harness (no scrim, no Popover overlay).
 * Compares 1:1 against real `SidebarWorkspaceBubbles` Dart widget baselines:
 * `flutter/sidebar_bubbles_real_{dark,light}.png` (360x300 @ 2x Retina = 720x600).
 */

import { mount, signal, View } from "nsh";
import { Button } from "nsh/base";
import {
  getEnergyBubbleScheme,
  VenireSidebarWorkspaceBubbles,
  type BubbleBarVisualState,
  type WorkspaceBubbleItem,
} from "../../../packages/venire-ui/src/components/bubbles";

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

function BubblesRealParity() {
  const isDark = signal(true);
  const activeBubbleId = signal<string>("artist:wlop");
  const barState = signal<BubbleBarVisualState>("collapsed");
  const scheme = () => getEnergyBubbleScheme(isDark());

  return (
    <View
      class="flex-1 p-[16px] relative"
      style={{ backgroundColor: scheme().surface }}
    >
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
            itemSelectionProgress={(id) => (activeBubbleId() === id ? 1 : 0)}
            barState={barState}
            barExpandProgress={() => (barState() === "expanded" ? 1 : 0)}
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
            itemSelectionProgress={(id) => (activeBubbleId() === id ? 1 : 0)}
            barState={barState}
            barExpandProgress={() => (barState() === "expanded" ? 1 : 0)}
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

      <View class="absolute right-0 bottom-0" style={{ opacity: 0.01 }}>
        <Button onPress={() => isDark.update((d) => !d)}>TOGGLE_THEME</Button>
      </View>
    </View>
  );
}

mount(BubblesRealParity);
