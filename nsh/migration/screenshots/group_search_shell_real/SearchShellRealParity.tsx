import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloSearchBoardView } from "../../../workbench/PtiloSearchBoardView";
import { setShimIsDark } from "./nsh-m3.shim";

export function SearchShellRealParity() {
  const isDark = signal(true);
  setShimIsDark(true);
  const bookmarkedIds = signal<readonly string[]>([]);

  const toggleTheme = () => {
    const next = !isDark();
    isDark.set(next);
    setShimIsDark(next);
  };

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View style={{ width: 1280, height: 800, position: "relative" }}>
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
            <Text>{`toggle-theme-${isDark() ? "dark" : "light"}`}</Text>
          </View>
        </View>

        <PtiloSearchBoardView
          compact={false}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          artworks={() => []}
          bookmarkedIds={bookmarkedIds}
          onToggleBookmark={(id) => {
            bookmarkedIds.update((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
            );
          }}
          onOpenDetail={() => {}}
          mobileCardWidth={() => 176}
          mobileCardHeight={() => 228}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(SearchShellRealParity);
