import { mount, signal, Text, View } from "nsh";
import { PtiloDiscoverPage } from "../../../workbench/pages/PtiloDiscoverPage";
import { VenireSidebar } from "../../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import {
  SAMPLE_ARTICLES,
  SAMPLE_HOT,
  SAMPLE_LATEST,
  SAMPLE_MONTHLY,
  SAMPLE_SHAFT_ARTISTS,
  SAMPLE_TAGS,
} from "./DiscoverShellR215Data";

const PTILO_DESKTOP_DESTINATIONS = [
  { id: "recommend", label: "推荐", glyph: "sparkle" as const, group: "", family: "green" as const },
  { id: "discover", label: "发现", glyph: "grid" as const, group: "", family: "green" as const },
  { id: "following", label: "动态", glyph: "feed" as const, group: "", family: "green" as const },
  { id: "search", label: "搜索", glyph: "search" as const, group: "", family: "green" as const },
  { id: "me", label: "我的", glyph: "person" as const, group: "", family: "green" as const },
  { id: "settings", label: "设置", glyph: "settings" as const, group: "", family: "green" as const },
];

const PTILO_WORKSPACES = [
  { id: "ptilo", label: "Ptilo", shortLabel: "P", glyph: "sparkle" as const, colorHex: "#87b56b" },
];

function createDiscoverView(width: number, height: number) {
  return function DiscoverShellR215View() {
    const isDark = signal(true);
    const modeTick = signal(0);
    const bookmarked = signal<readonly string[]>(["illust:1002", "illust:2001", "illust:3002"]);

    const toggleTheme = () => {
      isDark.update((v) => !v);
      modeTick.update((n) => n + 1);
    };

    const toggleBookmark = (id: string) => {
      bookmarked.update((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      );
    };

    return (
      <View style={{ width, height, flexDirection: "row", position: "relative" }}>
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
            <Text>{`toggle-theme-${modeTick()}`}</Text>
          </View>
        </View>

        <VenireSidebar
          compactWidth={60}
          destinations={PTILO_DESKTOP_DESTINATIONS}
          selectedId={() => "discover"}
          onSelect={() => {}}
          workspaces={PTILO_WORKSPACES}
          activeWorkspaceId={() => "ptilo"}
          onSelectWorkspace={() => {}}
          expanded={() => false}
          onToggleExpand={() => {}}
          isDark={isDark}
          themeMode={() => "calm_m3e"}
        />

        <View style={{ flex: 1, minWidth: 0, height }}>
          <PtiloDiscoverPage
            isDark={isDark}
            themePreset="ptiloSage"
            viewportWidth={() => width - 60}
            hotWorks={() => SAMPLE_HOT}
            monthlyWorks={() => SAMPLE_MONTHLY}
            latestWorks={() => SAMPLE_LATEST}
            trendingTags={() => SAMPLE_TAGS}
            spotlightArticles={() => SAMPLE_ARTICLES}
            shaftArtists={() => SAMPLE_SHAFT_ARTISTS}
            bookmarkedIds={bookmarked}
            onToggleBookmark={toggleBookmark}
          />
        </View>
      </View>
    );
  };
}

mount(createDiscoverView(1920, 1209));
