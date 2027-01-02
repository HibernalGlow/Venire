/**
 * `[V28-CORE-NSH35-INTEG-R22]` + `[V28-BIG-NSH35-PARITY-AUDIT-R29]`
 * Read-only cross-module integration contract test across the 5 P0 Venire modules
 * (no `App.tsx`, `theme.json`, `venire-ui/src/index.ts`, or `ledger/` mutation):
 *   1. Masonry (`discover/PtiloMasonryGrid` + `cards/PtiloOverlayArtworkCard`)
 *   2. Connected Group (`chrome/ConnectedButtonGroup`)
 *   3. Top Bar (`chrome/PtiloTopBar` + `chrome/chrome_tokens`)
 *   4. Settings (`settings/settings_tokens`)
 *   5. Detail (`detail/detail_tokens`)
 *   + Theme Bridge (`expressive/expressive_theme`: `calm_m3e` / `energy` / custom seed dual-theme matrix)
 */

import { expect, test } from "nsh/test";
import { resolveChromePalette } from "../packages/venire-ui/src/components/chrome/chrome_tokens";
import {
  getSettingsScheme,
  ptiloSettingsCardBackground,
  ptiloSettingsPaneBackground,
} from "../packages/venire-ui/src/components/settings/settings_tokens";
import {
  getDetailScheme,
  resolveDetailBentoStyle,
} from "../packages/venire-ui/src/components/detail/detail_tokens";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  resolveVenireThemeSeed,
  VENIRE_PALETTE_PRESETS,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  computeAdaptiveColumnCount,
  PTILO_MASONRY_MIN_CARD_HEIGHT,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_DEFAULT,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
} from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { parseBubblePlacement, parseTopBarZoneConfig } from "./src/freyaSharedStoreHelpers";
import { createFreyaSharedStore } from "./src/freyaSharedStore";

test("NSH-35 contract: calm_m3e dark/light tokens match across chrome, settings, and detail", () => {
  for (const isDark of [true, false]) {
    const chrome = resolveChromePalette(isDark, "calm_m3e");
    const settings = getSettingsScheme(isDark, "calm_m3e");
    const detail = getDetailScheme(isDark, "calm_m3e");
    const detailSage = getDetailScheme(isDark, "calm_m3e", "ptilo_sage");

    expect(chrome.surface).toBe(settings.surface);
    expect(chrome.surface).toBe(detail.surface);
    expect(detail.surface).toBe(detailSage.surface);

    expect(chrome.primary).toBe(settings.primary);
    expect(chrome.primary).toBe(detail.primary);
    expect(detail.primary).toBe(detailSage.primary);

    expect(chrome.onSurface).toBe(settings.onSurface);
    expect(chrome.onSurface).toBe(detail.onSurface);
    expect(chrome.onSurfaceVariant).toBe(settings.onSurfaceVariant);
    expect(chrome.onSurfaceVariant).toBe(detail.onSurfaceVariant);
    expect(chrome.outlineVariant).toBe(settings.outlineVariant);
    expect(chrome.outlineVariant).toBe(detail.outlineVariant);
    expect(chrome.surfaceContainer).toBe(settings.surfaceContainer);
    expect(chrome.surfaceContainer).toBe(detail.surfaceContainer);
    expect(chrome.surfaceContainerHigh).toBe(settings.surfaceContainerHigh);
    expect(chrome.surfaceContainerHigh).toBe(detail.surfaceContainerHigh);
    expect(chrome.surfaceContainerHighest).toBe(settings.surfaceContainerHighest);
    expect(chrome.surfaceContainerHighest).toBe(detail.surfaceContainerHighest);
    expect(chrome.error).toBe(settings.error);
    expect(chrome.error).toBe(detail.error);
  }
});

test("NSH-35 contract: energy mode neutral surfaces, ink, and outlines align across chrome, settings, and detail", () => {
  const chromeDark = resolveChromePalette(true, "energy");
  const settingsDark = getSettingsScheme(true, "energy");
  const detailDark = getDetailScheme(true, "energy", "default");

  expect(chromeDark.surface).toBe("#000000");
  expect(settingsDark.surface).toBe("#000000");
  expect(detailDark.surface).toBe("#000000");
  expect(chromeDark.onSurface).toBe(settingsDark.onSurface);
  expect(chromeDark.onSurface).toBe(detailDark.onSurface);
  expect(chromeDark.onSurfaceVariant).toBe(settingsDark.onSurfaceVariant);
  expect(chromeDark.onSurfaceVariant).toBe(detailDark.onSurfaceVariant);
  expect(chromeDark.outline).toBe(settingsDark.outline);
  expect(chromeDark.outline).toBe(detailDark.outline);
  expect(chromeDark.outlineVariant).toBe(settingsDark.outlineVariant);
  expect(chromeDark.outlineVariant).toBe(detailDark.outlineVariant);
  expect(chromeDark.surfaceContainerHighest).toBe(settingsDark.surfaceContainerHighest);
  expect(chromeDark.surfaceContainerHighest).toBe(detailDark.surfaceContainerHighest);
  expect(chromeDark.primary).toBe(settingsDark.primary);
  expect(chromeDark.error).toBe("#FF5A52");
  expect(settingsDark.error).toBe("#FF5A52");
  expect(detailDark.error).toBe("#FF5A52");

  expect(ptiloSettingsPaneBackground(settingsDark)).toBe("#000000");
  expect(ptiloSettingsCardBackground(settingsDark)).toBe("#0D0E10");

  const chromeLight = resolveChromePalette(false, "energy");
  const settingsLight = getSettingsScheme(false, "energy");
  const detailLight = getDetailScheme(false, "energy", "default");
  expect(chromeLight.surface).toBe("#FFFFFF");
  expect(settingsLight.surface).toBe("#FFFFFF");
  expect(detailLight.surface).toBe("#FFFFFF");
  expect(chromeLight.onSurface).toBe(settingsLight.onSurface);
  expect(chromeLight.onSurface).toBe(detailLight.onSurface);
  expect(chromeLight.onSurfaceVariant).toBe(settingsLight.onSurfaceVariant);
  expect(chromeLight.onSurfaceVariant).toBe(detailLight.onSurfaceVariant);
  expect(chromeLight.outline).toBe(settingsLight.outline);
  expect(chromeLight.outline).toBe(detailLight.outline);
  expect(chromeLight.outlineVariant).toBe(settingsLight.outlineVariant);
  expect(chromeLight.outlineVariant).toBe(detailLight.outlineVariant);
  expect(chromeLight.primary).toBe(settingsLight.primary);
  expect(chromeLight.error).toBe("#BA1A1A");
  expect(settingsLight.error).toBe("#BA1A1A");
  expect(detailLight.error).toBe("#BA1A1A");
});

test("NSH-35 R29 matrix: calm_m3e / energy / custom seed dual-theme resolution", () => {
  // Seed priority: customSeedColor > explicit preset > systemAccent > ptiloSage
  expect(
    resolveVenireThemeSeed({
      preset: "ptiloSage",
      customSeedColor: "#7b5ea7",
      systemAccent: "#112233",
    }),
  ).toBe("#7B5EA7");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: "invalid-hex",
      systemAccent: "#334455",
    }),
  ).toBe("#334455");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: null,
      systemAccent: null,
    }),
  ).toBe(VENIRE_PALETTE_PRESETS.ptiloSage.seed);

  // Dual-theme matrix across calm_m3e (ptiloSage), energy, and custom seed
  const cases = [
    { name: "calm_m3e", preset: "ptiloSage" as const, customSeedColor: null },
    { name: "energy", preset: "energy" as const, customSeedColor: null },
    { name: "custom_seed", preset: "ptiloSage" as const, customSeedColor: "#7B5EA7" },
  ];

  for (const tc of cases) {
    const opts = buildVenireM3ThemeOptions({
      preset: tc.preset,
      customSeedColor: tc.customSeedColor,
    });
    const theme = resolveVenireM3ThemeSafe(opts);
    const dark = resolveVenireThemeColors(theme, "dark");
    const light = resolveVenireThemeColors(theme, "light");

    expect(dark.surface).not.toBe(light.surface);
    expect(dark.onSurface).not.toBe(light.onSurface);
    expect(dark.primary.length).toBeGreaterThan(0);
    expect(light.primary.length).toBeGreaterThan(0);

    if (tc.name === "energy") {
      expect(opts.colors?.surface).toEqual({ light: "#FFFFFF", dark: "#000000" });
      expect(opts.colors?.primary).toEqual({ light: "#181A1F", dark: "#F2F3F5" });
    }
    if (tc.name === "custom_seed") {
      expect(opts.seed).toBe("#7B5EA7");
    }
  }
});

test("NSH-35 contract: detail bento surface styles resolve exact corner radii matrix", () => {
  const scheme = getDetailScheme(true, "calm_m3e", "ptilo_sage");
  const expectedRadii = {
    standard: [20, 20, 20, 20],
    hero: [28, 28, 16, 28],
    tags: [26, 14, 14, 26],
    stats: [14, 26, 26, 14],
    comments: [24, 24, 8, 24],
    gallery: [26, 26, 26, 26],
    extension: [12, 24, 24, 12],
  } as const;

  for (const [variant, [tl, tr, bl, br]] of Object.entries(expectedRadii)) {
    const style = resolveDetailBentoStyle(
      variant as keyof typeof expectedRadii,
      scheme,
    );
    expect(style.bg.length).toBeGreaterThan(0);
    expect(style.borderColor.length).toBeGreaterThan(0);
    expect(style.radii.borderTopLeftRadius).toBe(tl);
    expect(style.radii.borderTopRightRadius).toBe(tr);
    expect(style.radii.borderBottomLeftRadius).toBe(bl);
    expect(style.radii.borderBottomRightRadius).toBe(br);
  }
});

test("NSH-35 R29 contract: masonry mobile 2-col / desktop 5-col breakpoints & spacing clamps", () => {
  expect(PTILO_WATERFALL_MIN_WIDTH_MIN).toBe(140);
  expect(PTILO_WATERFALL_MIN_WIDTH_DEFAULT).toBe(210);
  expect(PTILO_WATERFALL_MIN_WIDTH_MAX).toBe(320);
  expect(PTILO_WATERFALL_SPACING_MIN).toBe(4);
  expect(PTILO_WATERFALL_SPACING_DEFAULT).toBe(12);
  expect(PTILO_WATERFALL_SPACING_MAX).toBe(24);
  expect(PTILO_MASONRY_MIN_CARD_HEIGHT).toBe(144);

  expect(resolvePtiloGridSpacing(0)).toBe(4);
  expect(resolvePtiloGridSpacing(12)).toBe(12);
  expect(resolvePtiloGridSpacing(40)).toBe(24);

  // Mobile 2-col (< 520dp)
  expect(computeAdaptiveColumnCount({ viewportWidth: 390, layoutMode: "masonry" })).toBe(2);
  expect(computeAdaptiveColumnCount({ viewportWidth: 519, layoutMode: "masonry" })).toBe(2);
  // Tablet / narrow desktop (520..1179dp)
  expect(computeAdaptiveColumnCount({ viewportWidth: 520, layoutMode: "masonry" })).toBe(3);
  expect(computeAdaptiveColumnCount({ viewportWidth: 585, layoutMode: "masonry" })).toBe(3);
  expect(computeAdaptiveColumnCount({ viewportWidth: 840, layoutMode: "masonry" })).toBe(4);
  // Desktop 5-col (1180..1519dp)
  expect(computeAdaptiveColumnCount({ viewportWidth: 1180, layoutMode: "masonry" })).toBe(5);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1440, layoutMode: "masonry" })).toBe(5);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1519, layoutMode: "masonry" })).toBe(5);
  // Ultrawide 6-col (>= 1520dp)
  expect(computeAdaptiveColumnCount({ viewportWidth: 1520, layoutMode: "masonry" })).toBe(6);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "masonry" })).toBe(6);

  // Stream mode forces single column; densityOffset clamped to [1, 7]
  expect(resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "stream" })).toBe(1);
  expect(computeAdaptiveColumnCount({ viewportWidth: 390, layoutMode: "masonry", densityOffset: -5 })).toBe(1);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "masonry", densityOffset: 5 })).toBe(7);
});

test("NSH-35 R244Z contract: chrome_tokens calm_m3e sources VENIRE_EXPRESSIVE_SURFACES directly", () => {
  const chromeDark = resolveChromePalette(true, "calm_m3e");
  expect(chromeDark.surface).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.canvas);
  expect(chromeDark.surfaceLow).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.surfaceLow);
  expect(chromeDark.surfaceContainer).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.surfaceContainer);
  expect(chromeDark.surfaceContainerHigh).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHigh);
  expect(chromeDark.surfaceContainerHighest).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHighest);
  expect(chromeDark.primary).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.primary);
  expect(chromeDark.onPrimary).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.onPrimary);
  expect(chromeDark.onSurface).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.onSurface);
  expect(chromeDark.onSurfaceVariant).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant);
  expect(chromeDark.outlineVariant).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.borderHex);
  expect(chromeDark.error).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.error);

  const chromeLight = resolveChromePalette(false, "calm_m3e");
  expect(chromeLight.surface).toBe(VENIRE_EXPRESSIVE_SURFACES.light.canvas);
  expect(chromeLight.surfaceLow).toBe(VENIRE_EXPRESSIVE_SURFACES.light.surfaceLow);
  expect(chromeLight.surfaceContainer).toBe(VENIRE_EXPRESSIVE_SURFACES.light.surfaceContainer);
  expect(chromeLight.surfaceContainerHigh).toBe(VENIRE_EXPRESSIVE_SURFACES.light.surfaceHigh);
  expect(chromeLight.surfaceContainerHighest).toBe(VENIRE_EXPRESSIVE_SURFACES.light.surfaceHighest);
  expect(chromeLight.primary).toBe(VENIRE_EXPRESSIVE_SURFACES.light.primary);
  expect(chromeLight.onPrimary).toBe(VENIRE_EXPRESSIVE_SURFACES.light.onPrimary);
  expect(chromeLight.onSurface).toBe(VENIRE_EXPRESSIVE_SURFACES.light.onSurface);
  expect(chromeLight.onSurfaceVariant).toBe(VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant);
  expect(chromeLight.outlineVariant).toBe(VENIRE_EXPRESSIVE_SURFACES.light.borderHex);
  expect(chromeLight.error).toBe(VENIRE_EXPRESSIVE_SURFACES.light.error);
});

test("NSH-35 R244Z contract: bubblePlacement and topBarDraft live-preview linkage matches Rust core", () => {
  // Mirrors core/venire_state_core/src/domain/top_bar_config.rs MobileBubblePlacement::parse
  expect(parseBubblePlacement("inTopBar", "floatingAboveDock")).toBe("inTopBar");
  expect(parseBubblePlacement("IN_TOP_BAR", "floatingAboveDock")).toBe("inTopBar");
  expect(parseBubblePlacement("IN_BOTTOM_DOCK", "floatingAboveDock")).toBe("inBottomDock");
  expect(parseBubblePlacement("FLOATING_ABOVE_DOCK", "inTopBar")).toBe("floatingAboveDock");
  expect(parseBubblePlacement("unknown_value", "inTopBar")).toBe("inTopBar");
  expect(parseBubblePlacement("", "inTopBar")).toBe("inTopBar");

  const store = createFreyaSharedStore();
  // Default respects caller fallback (e.g. Rossi "inTopBar" vs Ptilo "floatingAboveDock")
  expect(store.bubblePlacement("inTopBar")).toBe("inTopBar");
  expect(store.bubblePlacement("floatingAboveDock")).toBe("floatingAboveDock");

  // Draft overrides persisted config immediately for mounted chrome, clearing restores baseline
  const defaultZone = parseTopBarZoneConfig({});
  store.topBarDraft.set({
    custom: {
      defaultConfig: { ...defaultZone, showSearchBox: true, mergeHeaderRows: false },
      pageOverrides: {},
    },
    bubble: "inBottomDock",
  });
  expect(store.bubblePlacement("inTopBar")).toBe("inBottomDock");
  expect(store.resolveTopBarConfigForPage("recommend").showSearchBox).toBe(true);
  expect(store.resolveTopBarConfigForPage("recommend").mergeHeaderRows).toBe(false);

  // Persisted getter remains untouched while editing draft
  expect(store.resolveTopBarCustomization().defaultConfig.showSearchBox).toBe(false);

  // Discard restores clean persisted baseline
  store.topBarDraft.set(null);
  expect(store.bubblePlacement("inTopBar")).toBe("inTopBar");
  expect(store.resolveTopBarConfigForPage("recommend").showSearchBox).toBe(false);
});
