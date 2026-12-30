/**
 * Zero-dependency mobile shim harness for Group C TopBar 585x1209 parity
 * (V29-R213-HEL-PARITY-TOPBAR-MOBILE).
 *
 * Directly mounts real `PtiloTopBar` from `nsh/packages/venire-ui/src/components/`
 * in `layout="mobile"` + `calm_m3e` dark mode, targeting parity against
 * `flutter_latest/ptilo/mobile/tab-discover.png` (585x1209 RGBA, Expressive ptiloSage dark).
 *
 * Uses `resolve.alias` shims (`nsh-m3.shim.tsx`, `nsh-m3-icons.shim.ts`,
 * `venire-ptilo-native.mock.ts`) with ZERO `nsh-m3` package dependency.
 */

import { mount, signal, View } from "nsh";
import { PtiloTopBar } from "../../../packages/venire-ui/src/components/chrome/PtiloTopBar";
import type { VenireSegmentOption } from "../../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import type { PtiloTopBarActionItem } from "../../../packages/venire-ui/src/components/chrome/PtiloTopBarParts";

type DiscoverTab = "recommend" | "discover" | "ranking" | "feed";

const MOBILE_TABS: readonly VenireSegmentOption<DiscoverTab>[] = [
  { value: "recommend", label: "推荐", glyph: "sparkle", family: "green" },
  { value: "discover", label: "发现", glyph: "apps", family: "blue" },
  { value: "ranking", label: "榜单", glyph: "leaderboard", family: "yellow" },
  { value: "feed", label: "动态", glyph: "layers", family: "cyan" },
];

const MOBILE_ACTIONS: readonly PtiloTopBarActionItem[] = [
  { id: "edit", glyph: "edit", onPress: () => {} },
  { id: "search", glyph: "search", onPress: () => {} },
  { id: "refresh", glyph: "refresh", onPress: () => {} },
  { id: "more", glyph: "more", defaultPlacement: "overflow", onPress: () => {} },
];

export function RealTopBarMobileShim() {
  const isDark = () => true;
  const selectedTab = signal<DiscoverTab>("discover");

  return (
    <View
      style={{
        width: 585,
        height: 1209,
        justifyContent: "flex-start",
        backgroundColor: "#11140E",
      }}
    >
      <PtiloTopBar
        title={() => "发现"}
        badgeIcon={() => "apps"}
        badgeFamily={() => "green"}
        isDark={isDark}
        themeMode={() => "calm_m3e"}
        layout={() => "mobile"}
        tabs={MOBILE_TABS}
        selectedTab={selectedTab}
        onSelectTab={(v) => selectedTab.set(v)}
        tabMode={() => "compact"}
        actions={MOBILE_ACTIONS}
        zoneConfig={() => ({
          showSearchBox: false,
          mergeHeaderRows: false,
          tabDisplayMode: "compact",
          topBarActions: MOBILE_ACTIONS.map((a) => ({
            id: a.id,
            placement: a.id === "more" ? "overflow" : "visible",
            shaped: true,
          })),
          pageActions: [],
        })}
        horizonActive={() => false}
      />
    </View>
  );
}

mount(RealTopBarMobileShim);
export default RealTopBarMobileShim;
