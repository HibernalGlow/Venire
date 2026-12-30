import { mount, signal, Text, View } from "nsh";
import type { ColorOverrides } from "nsh-m3";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  Tree__PtiloQuickReviewPageState_build,
  type QuickReviewArtworkItem,
} from "../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_page";

import coverMain from "./assets/FeedCardsShowcase_cover_main.png";
import coverA from "./assets/FeedCardsShowcase_tag_a.png";
import coverB from "./assets/FeedCardsShowcase_tag_b.png";
import coverC from "./assets/FeedCardsShowcase_tag_c.png";

type ReviewMode = "masonry" | "stack" | "social";

function buildAppearanceExtraColors(mode: "dark" | "light"): ColorOverrides | null {
  if (mode === "dark") return null;
  const theme = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({ preset: "ptiloSage" }));
  const c = resolveVenireThemeColors(theme, "light");
  return {
    primary: c.primary,
    onPrimary: c.onPrimary,
    primaryContainer: c.primaryContainer,
    onPrimaryContainer: c.onPrimaryContainer,
    secondary: c.secondary,
    onSecondary: c.onSecondary,
    secondaryContainer: c.secondaryContainer,
    onSecondaryContainer: c.onSecondaryContainer,
    tertiary: c.tertiary,
    onTertiary: c.onTertiary,
    tertiaryContainer: c.tertiaryContainer,
    onTertiaryContainer: c.onTertiaryContainer,
    surface: c.surface,
    surfaceContainerLowest: c.surfaceContainerLowest,
    surfaceContainerLow: c.surfaceContainerLow,
    surfaceContainer: c.surfaceContainer,
    surfaceContainerHigh: c.surfaceContainerHigh,
    surfaceContainerHighest: c.surfaceContainerHighest,
    onSurface: c.onSurface,
    onSurfaceVariant: c.onSurfaceVariant,
    outline: c.outline,
    outlineVariant: c.outlineVariant,
    error: c.error,
    onError: c.onError,
  };
}

const ARTWORKS: readonly QuickReviewArtworkItem[] = [
  {
    id: "qr-101",
    title: "暮色海平线",
    artistName: "星野凛",
    previewUrl: coverMain as unknown as string,
    pageCount: 4,
    width: 900,
    height: 1200,
    readBadge: "未读",
    bookmarked: true,
    kept: false,
  },
  {
    id: "qr-102",
    title: "晨曦云海",
    artistName: "苍羽",
    previewUrl: coverA as unknown as string,
    pageCount: 1,
    width: 1200,
    height: 900,
    readBadge: null,
    bookmarked: false,
    kept: true,
  },
  {
    id: "qr-103",
    title: "星夜穹顶",
    artistName: "月见草",
    previewUrl: coverB as unknown as string,
    pageCount: 6,
    width: 1000,
    height: 1000,
    readBadge: "图组",
    bookmarked: false,
    kept: false,
  },
  {
    id: "qr-104",
    title: "雨后街角",
    artistName: "白石",
    previewUrl: coverC as unknown as string,
    pageCount: 2,
    width: 800,
    height: 1120,
    readBadge: null,
    bookmarked: true,
    kept: true,
  },
];

function QuickReviewRealParity() {
  const appearance = signal<"dark" | "light">("dark");
  const mode = signal<ReviewMode>("masonry");
  const currentIndex = signal(0);

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={appearance()}
      extraColors={buildAppearanceExtraColors(appearance())}
    >
      <View
        testID="quick-review-parity-root"
        style={{
          width: 960,
          height: 604.5,
          position: "relative",
        }}
      >
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            flexDirection: "row",
            opacity: 0.001,
            zIndex: 99,
          }}
        >
          <View
            role="button"
            testID="toggle-theme"
            accessibilityLabel="toggle-theme"
            onPress={() =>
              appearance.update((prev) => (prev === "dark" ? "light" : "dark"))
            }
          >
            <Text>toggle-theme</Text>
          </View>
          <View
            role="button"
            testID="mode-masonry"
            accessibilityLabel="mode-masonry"
            onPress={() => mode.set("masonry")}
          >
            <Text>mode-masonry</Text>
          </View>
          <View
            role="button"
            testID="mode-stack"
            accessibilityLabel="mode-stack"
            onPress={() => mode.set("stack")}
          >
            <Text>mode-stack</Text>
          </View>
          <View
            role="button"
            testID="mode-social"
            accessibilityLabel="mode-social"
            onPress={() => mode.set("social")}
          >
            <Text>mode-social</Text>
          </View>
        </View>

        <Tree__PtiloQuickReviewPageState_build
          artworks={ARTWORKS}
          hasActiveBatch={true}
          reviewedCount={1}
          currentIndex={currentIndex()}
          presentation={mode()}
          isPhone={false}
          busy={false}
          hasAccount={true}
          sourceLabel="推荐流 · 实测封面"
          mediaLabel="插画"
          canGoPreviousBatch={true}
          canUndo={true}
          bubbleCount={2}
          onAdvanceIndex={(next) => currentIndex.set(next)}
          onChangePresentation={(next) => {
            if (next === "masonry" || next === "stack" || next === "social") {
              mode.set(next);
            }
          }}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(QuickReviewRealParity);
