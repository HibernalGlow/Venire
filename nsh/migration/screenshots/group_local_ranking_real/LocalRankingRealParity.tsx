import { mount, signal, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloSearchBoardView } from "../../../workbench/PtiloSearchBoardView";
import { setShimIsDark } from "../group_search_shell_real/nsh-m3.shim";

export function LocalRankingRealParity() {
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
      <View style={{ width: 1120, height: 752, position: "relative" }}>
        <PtiloSearchBoardView
          compact={false}
          initialHeaderMode="local"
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

mount(LocalRankingRealParity);
