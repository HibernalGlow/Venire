import { mount, signal, Text, View } from "nsh";
import { PtiloDiscoverPage } from "../../../workbench/pages/PtiloDiscoverPage";
import {
  SAMPLE_ARTICLES,
  SAMPLE_HOT,
  SAMPLE_LATEST,
  SAMPLE_MONTHLY,
  SAMPLE_SHAFT_ARTISTS,
  SAMPLE_TAGS,
} from "./DiscoverShellR215Data";

function createDiscoverView(width: number, height: number) {
  return function DiscoverShellR215MobileView() {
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
      <View style={{ width, height, position: "relative" }}>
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

        <PtiloDiscoverPage
          isDark={isDark}
          themePreset="ptiloSage"
          viewportWidth={() => width}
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
    );
  };
}

mount(createDiscoverView(585, 1209));
