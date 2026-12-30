/**
 * Standalone pure `nsh/test` contract suite for NSH-66 Slice 1 (R84 -> R86):
 * - Removes all `node:*` and `bun:test` imports so `nsh test` builds cleanly on host.
 * - Uses direct pure-TS & type imports from `@venire/ui` source modules (zero source edits).
 * - Covers:
 *   1. `FREYA_PTILO_DEFAULTS.cards` canonical 23-key snapshot & masonry defaults
 *   2. `PtiloMasonryGrid.tsx` exported constants & real layout math functions
 *   3. `distributePtiloMasonryColumns` shortest-column packing (`boundedHeight` vs `minHeight: 144`)
 *   4. `PtiloOverlayArtworkCard` & `PtiloArtworkBadgeRow` compile-time prop & R82 gap contracts
 *   5. Dynamic theme surface matrix (Expressive dark/light, Energy dark/light, WCAG >= 4.5)
 *   6. `buildVenireM3ThemeOptions` / `resolveVenireThemeSeed` AMOLED & EnergyUI overrides
 *
 * Note: Former `node:fs` source-text grep checks (split `PtiloSettingsPage.tsx` ->
 * `ptilo_settings_page_visuals.tsx`, `CardDensityCustomizerShowcase.tsx`, and regex hex scans)
 * were removed because the `nsh test` runtime has no `node:fs` module.
 *
 * Run with: `nsh test Nsh66MasonryStyleContract.test.ts`
 */
import { expect, test } from "nsh/test";
import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../packages/venire-ui/src/tokens/venire_theme";
import {
  PTILO_MASONRY_MIN_CARD_HEIGHT,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_DEFAULT,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
  PtiloMasonryGrid,
  computeAdaptiveColumnCount,
  computePtiloAspectRatio,
  computePtiloAspectRatioOrNull,
  distributePtiloMasonryColumns,
  nextPtiloFeedLayoutMode,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
} from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import type { PtiloOverlayArtworkCardProps } from "../packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard";
import type { PtiloArtworkBadgeRowProps } from "../packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow";
import {
  VENIRE_PALETTE_PRESETS,
  buildVenireM3ThemeOptions,
  resolveVenireThemeSeed,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";

// Compile-time contract checks for PtiloOverlayArtworkCardProps & PtiloArtworkBadgeRowProps
type HasCardProp<K extends string> = K extends keyof PtiloOverlayArtworkCardProps ? true : false;
type HasBadgeProp<K extends string> = K extends keyof PtiloArtworkBadgeRowProps ? true : false;

const CARD_PROP_CONTRACT = {
  cornerRadius: true as HasCardProp<"cornerRadius">,
  infoStyle: true as HasCardProp<"infoStyle">,
  showTags: true as HasCardProp<"showTags">,
  tagDisplayMode: true as HasCardProp<"tagDisplayMode">,
  showAiBadge: true as HasCardProp<"showAiBadge">,
  compactBookmarkCount: true as HasCardProp<"compactBookmarkCount">,
  // Tracked R82 gap: 11 extension switches in settings UI are not yet wired onto card props.
  showTitle: false as HasCardProp<"showTitle">,
};

const BADGE_PROP_CONTRACT = {
  showMultiImageBadge: true as HasBadgeProp<"showMultiImageBadge">,
  showAiBadge: true as HasBadgeProp<"showAiBadge">,
};

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "").slice(0, 6);
  const toLinear = (byte: number) => {
    const s = byte / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = hexLuminance(fg);
  const l2 = hexLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const HEX6 = /^#[0-9a-fA-F]{6}$/;

test("NSH-66: FREYA_PTILO_DEFAULTS.cards exposes exact canonical 23 keys and masonry defaults", () => {
  const c = FREYA_PTILO_DEFAULTS.cards;
  expect(Object.keys(c).sort()).toEqual([
    "cardAspectMode",
    "cardCompactBookmarkCount",
    "cardCornerRadiusDp",
    "cardDragFollow",
    "cardGridSpacingDp",
    "cardInfoStyle",
    "cardMinWidthDp",
    "cardShowAiBadge",
    "cardShowTags",
    "cardTagDisplayMode",
    "feedLayoutMode",
    "masonryHorizontalMode",
    "masonryHoverMagnifier",
    "masonryMultiImageCarousel",
    "masonrySwipeStepScroll",
    "mergeSingleImagePosts",
    "recommendationHistoryFeedLayout",
    "recommendedArtistPreviewCount",
    "socialFeedMinWidthDp",
    "socialHorizontalMode",
    "socialMultiColumnThresholdDp",
    "socialPostColumnMode",
    "socialSwipeStepScroll",
  ]);
  expect(c.cardCornerRadiusDp).toBe(8);
  expect(c.cardGridSpacingDp).toBe(12);
  expect(c.cardMinWidthDp).toBe(210);
  expect(c.cardInfoStyle).toBe("overlay");
  expect(c.feedLayoutMode).toBe("masonry");
  expect(c.cardAspectMode).toBe("MASONRY");
  expect(c.cardShowTags).toBe(true);
  expect(c.cardTagDisplayMode).toBe("FAVORITES_ONLY");
  expect(c.cardShowAiBadge).toBe(true);
  expect(c.cardCompactBookmarkCount).toBe(true);
  expect(c.cardDragFollow).toBe(false);
  expect(c.masonryHorizontalMode).toBe(false);
  expect(c.masonryHoverMagnifier).toBe(false);
  expect(c.masonryMultiImageCarousel).toBe(true);
  expect(c.masonrySwipeStepScroll).toBe(false);
  expect(c.mergeSingleImagePosts).toBe(true);
  expect(c.recommendationHistoryFeedLayout).toBe("MASONRY");
  expect(c.recommendedArtistPreviewCount).toBe(6);
  expect(c.socialFeedMinWidthDp).toBe(460);
  expect(c.socialHorizontalMode).toBe(false);
  expect(c.socialMultiColumnThresholdDp).toBe(600);
  expect(c.socialPostColumnMode).toBe("DOUBLE");
  expect(c.socialSwipeStepScroll).toBe(false);
});

test("NSH-66: PtiloMasonryGrid exports canonical width, spacing, height constants & empty guard", () => {
  const c = FREYA_PTILO_DEFAULTS.cards;
  expect(PTILO_WATERFALL_MIN_WIDTH_MIN).toBe(140);
  expect(PTILO_WATERFALL_MIN_WIDTH_MAX).toBe(320);
  expect(PTILO_WATERFALL_MIN_WIDTH_DEFAULT).toBe(c.cardMinWidthDp);
  expect(PTILO_WATERFALL_SPACING_MIN).toBe(4);
  expect(PTILO_WATERFALL_SPACING_MAX).toBe(24);
  expect(PTILO_WATERFALL_SPACING_DEFAULT).toBe(c.cardGridSpacingDp);
  expect(PTILO_MASONRY_MIN_CARD_HEIGHT).toBe(144);
  expect(typeof PtiloMasonryGrid).toBe("function");
  expect(
    PtiloMasonryGrid({
      items: [],
      viewportWidth: 1280,
      renderItem: () => null as never,
    }),
  ).toBeNull();
});

test("NSH-66: pure aspect-ratio, spacing, mode, and column math invariants", () => {
  expect(normalizePtiloFeedLayoutMode("grid")).toBe("masonry");
  expect(normalizePtiloFeedLayoutMode("masonry")).toBe("masonry");
  expect(normalizePtiloFeedLayoutMode("stream")).toBe("stream");
  expect(nextPtiloFeedLayoutMode("masonry")).toBe("stream");
  expect(nextPtiloFeedLayoutMode("stream")).toBe("masonry");

  expect(resolvePtiloGridSpacing(-10)).toBe(4);
  expect(resolvePtiloGridSpacing(0)).toBe(4);
  expect(resolvePtiloGridSpacing(4)).toBe(4);
  expect(resolvePtiloGridSpacing(12)).toBe(12);
  expect(resolvePtiloGridSpacing(24)).toBe(24);
  expect(resolvePtiloGridSpacing(99)).toBe(24);

  expect(computePtiloAspectRatio({ width: 900, height: 1200, mode: "square" })).toBe(1.0);
  expect(computePtiloAspectRatio({ width: 900, height: 1200, mode: "portrait" })).toBe(0.75);
  expect(computePtiloAspectRatio({ width: 900, height: 1200, mode: "landscape" })).toBe(1.33);
  expect(computePtiloAspectRatio({ width: 0, height: 0, mode: "masonry" })).toBe(0.85);
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 1000, mode: "masonry" })).toBeNull();
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 1000, mode: "square" })).toBe(1.0);
  // Tall portrait clamped to 0.60; wide landscape damped & clamped to 1.25
  expect(computePtiloAspectRatio({ width: 300, height: 1200, mode: "masonry" })).toBe(0.6);
  expect(computePtiloAspectRatio({ width: 4000, height: 1000, mode: "masonry" })).toBe(1.25);
  expect(Math.abs(computePtiloAspectRatio({ width: 1500, height: 1000, mode: "masonry" }) - 1.16)).toBeLessThan(1e-6);

  // Adaptive breakpoints & density offset clamping [1, 7]
  expect(computeAdaptiveColumnCount({ viewportWidth: 390, layoutMode: "masonry" })).toBe(2);
  expect(computeAdaptiveColumnCount({ viewportWidth: 720, layoutMode: "masonry" })).toBe(3);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1024, layoutMode: "masonry" })).toBe(4);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1280, layoutMode: "masonry" })).toBe(5);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "masonry" })).toBe(6);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "masonry", densityOffset: 5 })).toBe(7);
  expect(computeAdaptiveColumnCount({ viewportWidth: 390, layoutMode: "masonry", densityOffset: -5 })).toBe(1);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1280, layoutMode: "stream", densityOffset: 2 })).toBe(1);

  // Omitting cardMinWidthDp falls back to adaptive breakpoints
  expect(resolvePtiloWaterfallColumns({ width: 390, layoutMode: "masonry" })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 720, layoutMode: "masonry" })).toBe(3);
  expect(resolvePtiloWaterfallColumns({ width: 1024, layoutMode: "masonry" })).toBe(4);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry" })).toBe(5);
  expect(resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "masonry" })).toBe(6);
  // stream ignores cardMinWidthDp & densityOffset
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "stream", cardMinWidthDp: 140, densityOffset: 2, spacing: 4 })).toBe(1);

  // Explicit min-width bucketing capped at [minCols, 8]
  expect(resolvePtiloWaterfallColumns({ width: 280, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(1);
  expect(resolvePtiloWaterfallColumns({ width: 299, layoutMode: "masonry", cardMinWidthDp: 320, spacing: 12 })).toBe(1);
  expect(resolvePtiloWaterfallColumns({ width: 300, layoutMode: "masonry", cardMinWidthDp: 320, spacing: 12 })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 390, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(5);
  expect(resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(8);
  // densityOffset + spacing clamping inside resolvePtiloWaterfallColumns
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 0, densityOffset: 2 })).toBe(8);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 99, densityOffset: -1 })).toBe(4);
  // Clamps extreme cardMinWidthDp to [140, 320]
  expect(resolvePtiloWaterfallColumns({ width: 640, layoutMode: "masonry", cardMinWidthDp: 50, spacing: 12 })).toBe(4);
  expect(resolvePtiloWaterfallColumns({ width: 640, layoutMode: "masonry", cardMinWidthDp: 900, spacing: 12 })).toBe(2);
});

test("NSH-66: distributePtiloMasonryColumns packs shortest column and honors boundedHeight vs minHeight 144", () => {
  const sample = [
    { width: 2000, height: 1000 }, // damped landscape (1.25) -> short raw height
    { width: 600, height: 1200 },  // tall portrait (0.60)
    { width: 0, height: 0 },       // unknown -> fallback 0.85
    { width: 1000, height: 1000 }, // square (1.0)
  ];

  const unbounded = distributePtiloMasonryColumns(sample, {
    columnCount: 2,
    columnWidth: 160,
    spacing: 12,
    boundedHeight: false,
    getItemSize: (item) => item,
  });
  expect(unbounded[0].cells[0].geometry.height).toBe(PTILO_MASONRY_MIN_CARD_HEIGHT);
  expect(unbounded[1].cells[0].geometry.index).toBe(1);
  // Item 2 should land in column 0 (shorter: 144 < 266.67)
  expect(unbounded[0].cells[1].geometry.index).toBe(2);
  expect(unbounded[0].cells[0].geometry.aspectRatio).toBe(1.25);
  expect(unbounded[0].cells[1].geometry.aspectRatio).toBe(0.85);
  // Spacing is counted only between cards in the same column
  expect(Math.abs(unbounded[0].height - (144 + 12 + 160 / 0.85))).toBeLessThan(1e-6);

  const bounded = distributePtiloMasonryColumns(sample, {
    columnCount: 2,
    columnWidth: 160,
    spacing: 12,
    boundedHeight: true,
    getItemSize: (item) => item,
  });
  expect(Math.abs(bounded[0].cells[0].geometry.height - 128)).toBeLessThan(1e-6);

  // Empty items & non-positive columnCount guards
  const empty = distributePtiloMasonryColumns([], { columnCount: 3, columnWidth: 160, spacing: 12 });
  expect(empty.length).toBe(3);
  expect(empty.map((c) => c.height)).toEqual([0, 0, 0]);
  const clampedCols = distributePtiloMasonryColumns(sample.slice(0, 1), { columnCount: 0, columnWidth: 160, spacing: 12 });
  expect(clampedCols.length).toBe(1);

  // Fixed aspectMode overrides intrinsic sizes inside distributePtiloMasonryColumns
  const fixedSquare = distributePtiloMasonryColumns(sample.slice(0, 2), {
    columnCount: 2,
    columnWidth: 160,
    spacing: 12,
    aspectMode: "square",
    boundedHeight: true,
    getItemSize: (item) => item,
  });
  expect(fixedSquare[0].cells[0].geometry.height).toBe(160);
  expect(fixedSquare[1].cells[0].geometry.height).toBe(160);
});

test("NSH-66: overlay card & badge row compile-time prop contract and R82 gap lock", () => {
  expect(CARD_PROP_CONTRACT).toEqual({
    cornerRadius: true,
    infoStyle: true,
    showTags: true,
    tagDisplayMode: true,
    showAiBadge: true,
    compactBookmarkCount: true,
    showTitle: false,
  });
  expect(BADGE_PROP_CONTRACT).toEqual({
    showMultiImageBadge: true,
    showAiBadge: true,
  });
});

test("NSH-66: dynamic theme surface matrix satisfies hex format, WCAG >= 4.5 contrast, and AMOLED overrides", () => {
  for (const s of [VENIRE_EXPRESSIVE_SURFACES.dark, VENIRE_EXPRESSIVE_SURFACES.light]) {
    expect(HEX6.test(s.canvas)).toBe(true);
    expect(HEX6.test(s.surfaceLow)).toBe(true);
    expect(HEX6.test(s.onSurface)).toBe(true);
    expect(contrastRatio(s.onSurface, s.surfaceLow)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.onSurface, s.canvas)).toBeGreaterThanOrEqual(4.5);
  }
  for (const s of [VENIRE_ENERGY_SURFACES.dark, VENIRE_ENERGY_SURFACES.light]) {
    expect(HEX6.test(s.canvas)).toBe(true);
    expect(HEX6.test(s.surfaceLow)).toBe(true);
    expect(HEX6.test(s.neutralInk)).toBe(true);
    expect(contrastRatio(s.neutralInk, s.surfaceLow)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.neutralInk, s.canvas)).toBeGreaterThanOrEqual(4.5);
  }
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).toBe("#000000");
  expect(VENIRE_ENERGY_SURFACES.light.canvas).toBe("#FFFFFF");

  // Seed fallback & AMOLED dark override runtime check via expressive_theme
  expect(VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase()).toBe("#5D7A44");
  expect(resolveVenireThemeSeed({ preset: "system", systemAccent: null })).toBe("#5D7A44");
  expect(resolveVenireThemeSeed({ customSeedColor: "#3e5ba9", preset: "energy" })).toBe("#3E5BA9");

  const amoledOpts = buildVenireM3ThemeOptions({ preset: "ptiloSage", amoledBlack: true });
  expect(amoledOpts.colors?.surface).toEqual({ dark: "#000000" });
  expect(amoledOpts.colors?.surfaceContainerLowest).toEqual({ dark: "#000000" });
  expect(amoledOpts.colors?.surfaceContainerLow).toEqual({ dark: "#0A0C0E" });
});
