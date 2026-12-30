/**
 * Real imported Group C top-bar parity harness (ZERO hardcoded mock bar).
 * Directly mounts:
 * - `PtiloTopBar`
 * - `VenireEnergyHeaderHorizon`
 * - `VenireEnergyOverlapBadge`
 * from `nsh/packages/venire-ui/src/components/`.
 */

import { mount, signal, View } from "nsh";
import { PtiloTopBar } from "../../../packages/venire-ui/src/components/chrome/PtiloTopBar";
import { VenireEnergyOverlapBadge } from "../../../packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge";
import { VenireEnergyHeaderHorizon } from "../../../packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon";
import type { VenireSegmentOption } from "../../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import type { PtiloTopBarActionItem } from "../../../packages/venire-ui/src/components/chrome/PtiloTopBarParts";

const RECOMMEND_TABS: readonly VenireSegmentOption<"recommend" | "tags">[] = [
  { value: "recommend", label: "推荐", glyph: "sparkle", family: "green" },
  { value: "tags", label: "标签", glyph: "layers", family: "blue" },
];

const RECOMMEND_ACTIONS: readonly PtiloTopBarActionItem[] = [
  { id: "layout", glyph: "list", onPress: () => {} },
  { id: "rating", glyph: "layers", onPress: () => {} },
  { id: "refresh", glyph: "refresh", onPress: () => {} },
  { id: "filter", glyph: "edit", onPress: () => {} },
  { id: "search", glyph: "search", onPress: () => {} },
  { id: "more", glyph: "more", defaultPlacement: "overflow", onPress: () => {} },
];

export function RealTopBarImported() {
  const selectedTab = signal<"recommend" | "tags">("recommend");
  const isDark = () => true;

  return (
    <View
      class="w-[870px] h-[64px] justify-center"
      style={{ backgroundColor: "#11140E" }}
    >
      <PtiloTopBar
        title={() => "推荐"}
        badgeIcon={() => "sparkle"}
        badgeFamily={() => "green"}
        isDark={isDark}
        themeMode={() => "calm_m3e"}
        tabs={RECOMMEND_TABS}
        selectedTab={selectedTab}
        onSelectTab={(v) => selectedTab.set(v)}
        tabMode={() => "compact"}
        actions={RECOMMEND_ACTIONS}
        zoneConfig={() => ({
          showSearchBox: false,
          mergeHeaderRows: true,
          tabDisplayMode: "compact",
          topBarActions: RECOMMEND_ACTIONS.map((a) => ({
            id: a.id,
            placement: a.id === "more" ? "overflow" : "visible",
            shaped: true,
          })),
          pageActions: [],
        })}
        horizonActive={() => true}
        horizonHeight={2.5}
      />
    </View>
  );
}

export function RealTopBarEnergyShowcase() {
  const selectedTab = signal<"recommend" | "tags">("recommend");
  const isDark = () => true;

  return (
    <View
      class="w-[870px] h-[140px] justify-between"
      style={{ backgroundColor: "#0B0E14" }}
    >
      <PtiloTopBar
        title={() => "推荐"}
        badgeIcon={() => "sparkle"}
        badgeFamily={() => "blue"}
        isDark={isDark}
        themeMode={() => "energy"}
        tabs={RECOMMEND_TABS}
        selectedTab={selectedTab}
        onSelectTab={(v) => selectedTab.set(v)}
        tabMode={() => "expanded"}
        actions={RECOMMEND_ACTIONS}
        horizonActive={() => true}
        horizonHeight={2.5}
      />

      <View
        class="w-full flex-row items-center justify-between px-[20px] py-[10px]"
        style={{ backgroundColor: "#11151E" }}
      >
        <View class="flex-row items-center" style={{ gap: 12 }}>
          <VenireEnergyOverlapBadge
            icon="sparkle"
            family="blue"
            size={34}
            isDark={isDark}
          />
          <VenireEnergyOverlapBadge
            icon="layers"
            family="green"
            size={34}
            isDark={isDark}
          />
          <VenireEnergyOverlapBadge
            icon="heart"
            family="red"
            size={34}
            isDark={isDark}
          />
        </View>
        <View style={{ width: 640 }}>
          <VenireEnergyHeaderHorizon
            height={3.0}
            active={() => true}
            isDark={isDark}
          />
        </View>
      </View>
    </View>
  );
}

mount(RealTopBarImported);
export default RealTopBarImported;
