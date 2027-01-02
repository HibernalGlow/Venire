/**
 * Zero-dependency shim harness for Group C TopBar parity (NSH-8).
 * Directly mounts:
 * - `PtiloTopBar`
 * - `VenireEnergyHeaderHorizon`
 * - `VenireEnergyOverlapBadge`
 * from `nsh/packages/venire-ui/src/components/`.
 *
 * Uses `resolve.alias` shims (`nsh-m3.shim.tsx`, `nsh-m3-icons.shim.ts`,
 * `venire-ptilo-native.mock.ts`) with ZERO `nsh-m3` package dependency.
 */

import { mount, signal, Text, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import { PtiloTopBar } from "../../../packages/venire-ui/src/components/chrome/PtiloTopBar";
import { VenireEnergyOverlapBadge } from "../../../packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge";
import { VenireEnergyHeaderHorizon } from "../../../packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon";
import type { VenireSegmentOption } from "../../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import type { PtiloTopBarActionItem } from "../../../packages/venire-ui/src/components/chrome/PtiloTopBarParts";
import type {
  ChromeGlyphName,
  VenireEnergyAccentFamily,
} from "../../../packages/venire-ui/src/components/chrome/chrome_tokens";

type DiscoverTab = "recommend" | "discover" | "ranking" | "feed";

const ENERGY_TABS: readonly VenireSegmentOption<DiscoverTab>[] = [
  { value: "recommend", label: "推荐", glyph: "sparkle", family: "violet" },
  { value: "discover", label: "发现", glyph: "apps", family: "blue" },
  { value: "ranking", label: "榜单", glyph: "leaderboard", family: "yellow" },
  { value: "feed", label: "动态", glyph: "layers", family: "cyan" },
];

const ENERGY_ACTIONS: readonly PtiloTopBarActionItem[] = [
  { id: "feed_mode", label: "信息流", glyph: "list", onPress: () => {} },
  { id: "search", glyph: "search", onPress: () => {} },
  { id: "refresh", glyph: "refresh", onPress: () => {} },
  { id: "theme", glyph: "settings", onPress: () => {} },
  { id: "more", glyph: "more", defaultPlacement: "overflow", onPress: () => {} },
];

const SHOWCASE_BADGES: readonly {
  readonly icon: ChromeGlyphName;
  readonly family: VenireEnergyAccentFamily;
  readonly label: string;
}[] = [
  { icon: "apps", family: "blue", label: "发现徽标" },
  { icon: "heart", family: "red", label: "收藏徽标" },
  { icon: "leaderboard", family: "yellow", label: "榜单徽标" },
  { icon: "play", family: "green", label: "播放徽标" },
  { icon: "sparkle", family: "violet", label: "推荐徽标" },
  { icon: "layers", family: "cyan", label: "动态徽标" },
];

export function RealTopBarShim() {
  const isDark = signal(true);
  const selectedTab = signal<DiscoverTab>("discover");

  const toggleTheme = () => {
    isDark.update((prev) => !prev);
  };

  return (
    <ThemeProvider appearance={isDark() ? "dark" : "light"}>
    <View
      style={{
        width: 960,
        height: 220,
        position: "relative",
        justifyContent: "space-between",
        backgroundColor: isDark() ? "#000000" : "#FFFFFF",
      }}
    >
      {/* Hidden deterministic theme toggle for screenshot harness */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
          zIndex: 99,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="toggle-theme"
          onPress={toggleTheme}
        >
          <Text>{isDark() ? "mode-dark" : "mode-light"}</Text>
        </View>
      </View>

      {/* Main real PtiloTopBar in Energy mode */}
      <View style={{ paddingTop: 22 }}>
        <PtiloTopBar
          title={() => "发现"}
          badgeIcon={() => "apps"}
          badgeFamily={() => "blue"}
          isDark={isDark}
          themeMode={() => "energy"}
          tabs={ENERGY_TABS}
          selectedTab={selectedTab}
          onSelectTab={(v) => selectedTab.set(v)}
          tabMode={() => "expanded"}
          actions={ENERGY_ACTIONS}
          zoneConfig={() => ({
            showSearchBox: false,
            mergeHeaderRows: true,
            tabDisplayMode: "expanded",
            topBarActions: ENERGY_ACTIONS.map((a) => ({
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

      {/* Explicit Energy showcase strip: 6 VenireEnergyOverlapBadge + VenireEnergyHeaderHorizon */}
      <View
        class="w-full"
        style={{
          paddingHorizontal: 24,
          paddingBottom: 34,
          gap: 16,
        }}
      >
        <View class="flex-row items-center" style={{ gap: 18 }}>
          {SHOWCASE_BADGES.map((b) => (
            <VenireEnergyOverlapBadge
              icon={b.icon}
              family={b.family}
              size={34}
              isDark={isDark}
              accessibilityLabel={b.label}
            />
          ))}
        </View>
        <VenireEnergyHeaderHorizon
          height={2.5}
          active={() => true}
          isDark={isDark}
        />
      </View>
    </View>
    </ThemeProvider>
  );
  );
}

mount(RealTopBarShim);
export default RealTopBarShim;
