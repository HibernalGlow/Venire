import { mount, signal, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { setVenireLocale } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { PtiloSearchBoardView } from "../../../workbench/PtiloSearchBoardView";
import { SAMPLE_SEARCH_ARTWORKS } from "./sampleData";

setVenireLocale("zh-CN");

export function Nsh49SearchDesktopParity() {
  const isDark = signal(true);
  const bookmarkedIds = signal<readonly string[]>([]);
  return (
    <View style={{ width: 1280, height: 806 }}>
      <VenireExpressiveThemeProvider
        preset="ptiloSage"
        scheme="tonalSpot"
        appearanceOverride="dark"
        containerColor="surface"
      >
        <PtiloSearchBoardView
          compact={false}
          isDark={isDark}
          onToggleTheme={() => isDark.update((v) => !v)}
          artworks={() => SAMPLE_SEARCH_ARTWORKS}
          bookmarkedIds={bookmarkedIds}
          onToggleBookmark={() => {}}
          onOpenDetail={() => {}}
          mobileCardWidth={() => 180}
          mobileCardHeight={() => 240}
        />
      </VenireExpressiveThemeProvider>
    </View>
  );
}

mount(Nsh49SearchDesktopParity);
