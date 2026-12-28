/**
 * `[V28-R58-NSH66-WATERFALL-MATRIX]`
 * Comprehensive matrix verification covering:
 *   1. Freya default waterfall configuration (`~/.freya/` canonical `cards.*` keys):
 *      - `cardCornerRadiusDp` (8dp default + [0, 32] clamp)
 *      - `cardGridSpacingDp` (12dp default + [4, 24] clamp)
 *      - `cardMinWidthDp` (210dp default + [140, 320] clamp + column breakpoints)
 *      - `cardInfoStyle` (`overlay` / `classic` / `below` / `pure` / `minimal`)
 *      - `cardShowTags` & `cardTagDisplayMode` (`FAVORITES_ONLY` vs `ALL`)
 *      - `cardShowAiBadge` & `masonryMultiImageCarousel` & `cardCompactBookmarkCount`
 *      - `feedLayoutMode` / `cardAspectMode` / `masonryHorizontalMode` / `masonrySwipeStepScroll`
 *   2. Dynamic theme matrix (`dark`, `light`, `AMOLED`, `Energy`):
 *      - `ptiloSage` Dark & Light
 *      - `ptiloSage` AMOLED Dark (pure `#000000`) & Light (non-black)
 *      - `energy` Dark, Light, and AMOLED (zero hardcoded sage green leaks)
 *      - Valid `#RRGGBB` hex checks + WCAG 2.1 contrast floors for card tokens
 *   3. Cross-product matrix combining waterfall config presets with every theme mode
 *      and verifying reactive `createFreyaSharedStore` persistence.
 */

import { expect, test } from "nsh/test";
import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";
import {
  PTILO_MASONRY_MIN_CARD_HEIGHT,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_DEFAULT,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
  computePtiloAspectRatio,
  distributePtiloMasonryColumns,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
} from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { VENIRE_ENERGY_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  normalizeCardInfoStyleBucket,
  parseCardAspectMode,
  parseCardInfoStyle,
  parseCustomizersImportPayload,
} from "./src/freyaSharedStoreHelpers";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "./src/freyaSharedStore";

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

/** Canonical Ptilo sage greens that must NOT leak into Energy primary/container roles. */
const HARDCODED_SAGE_GREENS = new Set<string>([
  "#5D7A44",
  "#47672E",
  "#ACD28B",
  "#314E19",
  "#C9EEA7",
]);

interface ThemeMatrixCase {
  readonly id: string;
  readonly preset: VenirePalettePreset;
  readonly mode: "dark" | "light";
  readonly amoledBlack: boolean;
  readonly isEnergy: boolean;
}

const THEME_MATRIX: readonly ThemeMatrixCase[] = [
  { id: "sage_dark", preset: "ptiloSage", mode: "dark", amoledBlack: false, isEnergy: false },
  { id: "sage_light", preset: "ptiloSage", mode: "light", amoledBlack: false, isEnergy: false },
  { id: "sage_amoled_dark", preset: "ptiloSage", mode: "dark", amoledBlack: true, isEnergy: false },
  { id: "sage_amoled_light", preset: "ptiloSage", mode: "light", amoledBlack: true, isEnergy: false },
  { id: "energy_dark", preset: "energy", mode: "dark", amoledBlack: false, isEnergy: true },
  { id: "energy_light", preset: "energy", mode: "light", amoledBlack: false, isEnergy: true },
  { id: "energy_amoled_dark", preset: "energy", mode: "dark", amoledBlack: true, isEnergy: true },
];

interface WaterfallStylePreset {
  readonly id: string;
  readonly infoStyle: PtiloCardInfoStyle;
  readonly expectedBucket: "overlay" | "classic" | "pure";
  readonly cornerRadiusDp: number;
  readonly gridSpacingDp: number;
  readonly cardMinWidthDp: number;
  readonly aspectMode: PtiloCardAspectMode;
  readonly cardShowTags: boolean;
  readonly cardTagDisplayMode: "FAVORITES_ONLY" | "ALL";
  readonly cardShowAiBadge: boolean;
  readonly cardCompactBookmarkCount: boolean;
  readonly masonryMultiImageCarousel: boolean;
}

const WATERFALL_PRESETS: readonly WaterfallStylePreset[] = [
  {
    id: "freya_default_overlay",
    infoStyle: "overlay",
    expectedBucket: "overlay",
    cornerRadiusDp: 8,
    gridSpacingDp: 12,
    cardMinWidthDp: 210,
    aspectMode: "masonry",
    cardShowTags: true,
    cardTagDisplayMode: "FAVORITES_ONLY",
    cardShowAiBadge: true,
    cardCompactBookmarkCount: true,
    masonryMultiImageCarousel: true,
  },
  {
    id: "classic_all_tags",
    infoStyle: "classic",
    expectedBucket: "classic",
    cornerRadiusDp: 16,
    gridSpacingDp: 8,
    cardMinWidthDp: 180,
    aspectMode: "portrait",
    cardShowTags: true,
    cardTagDisplayMode: "ALL",
    cardShowAiBadge: true,
    cardCompactBookmarkCount: false,
    masonryMultiImageCarousel: true,
  },
  {
    id: "below_legacy_alias",
    infoStyle: "below",
    expectedBucket: "classic",
    cornerRadiusDp: 12,
    gridSpacingDp: 16,
    cardMinWidthDp: 240,
    aspectMode: "square",
    cardShowTags: false,
    cardTagDisplayMode: "FAVORITES_ONLY",
    cardShowAiBadge: false,
    cardCompactBookmarkCount: true,
    masonryMultiImageCarousel: false,
  },
  {
    id: "pure_minimal_gallery",
    infoStyle: "pure",
    expectedBucket: "pure",
    cornerRadiusDp: 0,
    gridSpacingDp: 4,
    cardMinWidthDp: 160,
    aspectMode: "landscape",
    cardShowTags: false,
    cardTagDisplayMode: "FAVORITES_ONLY",
    cardShowAiBadge: false,
    cardCompactBookmarkCount: true,
    masonryMultiImageCarousel: false,
  },
  {
    id: "minimal_legacy_alias",
    infoStyle: "minimal",
    expectedBucket: "pure",
    cornerRadiusDp: 24,
    gridSpacingDp: 24,
    cardMinWidthDp: 320,
    aspectMode: "masonry",
    cardShowTags: false,
    cardTagDisplayMode: "ALL",
    cardShowAiBadge: true,
    cardCompactBookmarkCount: false,
    masonryMultiImageCarousel: true,
  },
];

function createMemoryAdapter(initial: Record<string, unknown> = {}): {
  adapter: FreyaBackendAdapter;
  writes: Map<string, unknown>;
} {
  const writes = new Map<string, unknown>();
  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() {
      return { ...initial };
    },
    async fetchSetting(key) {
      return key in initial ? String(initial[key]) : null;
    },
    async saveSetting(key, value) {
      writes.set(key, value);
    },
    async fetchWorkspaces() {
      return {
        workspaces: [],
        orderedWorkspaces: [],
        activeWorkspaceId: "ptilo",
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async switchWorkspace(workspaceId) {
      return {
        workspaces: [],
        orderedWorkspaces: [],
        activeWorkspaceId: workspaceId,
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async fetchWorkspaceSession() {
      return {};
    },
    async saveWorkspaceSession() {},
  };
  return { adapter, writes };
}

function channelToLinear(byte: number): number {
  const s = byte / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const clean = hex.trim().slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function isValidHex6(value: string): boolean {
  return HEX6_RE.test(value.trim());
}

/** Mirrors `PtiloOverlayArtworkCard` tag visibility & filter rules. */
function filterCardTags(
  tags: readonly { readonly name: string; readonly kind?: "favorite" | "blocked" | "normal" }[],
  showTags: boolean,
  tagDisplayMode: string,
) {
  if (!showTags) return [];
  return tagDisplayMode.toUpperCase() === "FAVORITES_ONLY"
    ? tags.filter((t) => t.kind === "favorite")
    : tags;
}

/** Mirrors `PtiloArtworkBadgeRow` AI & multi-image visibility rules. */
function resolveBadgeVisibility(opts: {
  readonly isAi: boolean;
  readonly showAiBadge: boolean;
  readonly pageCount: number;
  readonly showMultiImageBadge: boolean;
}) {
  return {
    aiVisible: opts.isAi && opts.showAiBadge,
    pageVisible: opts.pageCount > 1 && opts.showMultiImageBadge,
  };
}

/** Mirrors `PtiloOverlayArtworkCard` compact bookmark count formatting. */
function formatBookmarkCount(count: number, compact: boolean): string {
  if (!compact) return String(count);
  if (count >= 10000) return `${(count / 10000).toFixed(1)}w`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

test("NSH-66 matrix: Freya default constants align with PtiloMasonryGrid defaults", () => {
  const cards = FREYA_PTILO_DEFAULTS.cards;
  expect(cards.cardCornerRadiusDp).toBe(8);
  expect(cards.cardGridSpacingDp).toBe(PTILO_WATERFALL_SPACING_DEFAULT);
  expect(cards.cardMinWidthDp).toBe(PTILO_WATERFALL_MIN_WIDTH_DEFAULT);
  expect(cards.cardInfoStyle).toBe("overlay");
  expect(cards.cardAspectMode).toBe("MASONRY");
  expect(cards.feedLayoutMode).toBe("masonry");
  expect(cards.cardShowTags).toBe(true);
  expect(cards.cardTagDisplayMode).toBe("FAVORITES_ONLY");
  expect(cards.cardShowAiBadge).toBe(true);
  expect(cards.cardCompactBookmarkCount).toBe(true);
  expect(cards.masonryMultiImageCarousel).toBe(true);
  expect(cards.masonryHorizontalMode).toBe(false);
  expect(cards.masonrySwipeStepScroll).toBe(false);
});

test("NSH-66 matrix: cornerRadius, spacing, and cardMinWidth clamp + column bucketing", () => {
  // Spacing clamps strictly to [4, 24]
  expect(resolvePtiloGridSpacing(-10)).toBe(PTILO_WATERFALL_SPACING_MIN);
  expect(resolvePtiloGridSpacing(0)).toBe(PTILO_WATERFALL_SPACING_MIN);
  expect(resolvePtiloGridSpacing(12)).toBe(12);
  expect(resolvePtiloGridSpacing(99)).toBe(PTILO_WATERFALL_SPACING_MAX);

  // Import payload clamps cornerRadius [0, 32], spacing [4, 24], minWidth [140, 320]
  const lowClamp = parseCustomizersImportPayload({
    schemaVersion: 1,
    cards: {
      cardCornerRadiusDp: -8,
      cardGridSpacingDp: 1,
      cardMinWidthDp: 80,
    },
  });
  const lowMap = Object.fromEntries(lowClamp.updates.map((u) => [u.key, u.value]));
  expect(lowMap["cards.cardCornerRadiusDp"]).toBe(0);
  expect(lowMap["cards.cardGridSpacingDp"]).toBe(PTILO_WATERFALL_SPACING_MIN);
  expect(lowMap["cards.cardMinWidthDp"]).toBe(PTILO_WATERFALL_MIN_WIDTH_MIN);

  const highClamp = parseCustomizersImportPayload({
    schemaVersion: 1,
    cards: {
      cardCornerRadiusDp: 64,
      cardGridSpacingDp: 48,
      cardMinWidthDp: 500,
    },
  });
  const highMap = Object.fromEntries(highClamp.updates.map((u) => [u.key, u.value]));
  expect(highMap["cards.cardCornerRadiusDp"]).toBe(32);
  expect(highMap["cards.cardGridSpacingDp"]).toBe(PTILO_WATERFALL_SPACING_MAX);
  expect(highMap["cards.cardMinWidthDp"]).toBe(PTILO_WATERFALL_MIN_WIDTH_MAX);

  // Column count matrix across mobile / tablet / desktop / ultrawide with explicit Freya minWidth=210
  const widthMatrix: readonly { width: number; minCols: number; maxCols: number }[] = [
    { width: 280, minCols: 1, maxCols: 1 },
    { width: 390, minCols: 2, maxCols: 2 },
    { width: 585, minCols: 2, maxCols: 3 },
    { width: 1024, minCols: 4, maxCols: 5 },
    { width: 1280, minCols: 5, maxCols: 6 },
    { width: 1920, minCols: 7, maxCols: 8 },
    { width: 2800, minCols: 8, maxCols: 8 },
  ];
  for (const row of widthMatrix) {
    const cols = resolvePtiloWaterfallColumns({
      width: row.width,
      layoutMode: "masonry",
      cardMinWidthDp: FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp,
      spacing: FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp,
    });
    expect(cols).toBeGreaterThanOrEqual(row.minCols);
    expect(cols).toBeLessThanOrEqual(row.maxCols);
  }

  // Shortest-column bucketing preserves minHeight=144 for unbounded slots
  const cols = distributePtiloMasonryColumns(
    [
      { id: "a", w: 1600, h: 900 },
      { id: "b", w: 800, h: 1200 },
      { id: "c", w: 1000, h: 1000 },
    ],
    {
      columnCount: 2,
      columnWidth: 186,
      spacing: 12,
      aspectMode: "masonry",
      boundedHeight: false,
      getItemSize: (it) => ({ width: it.w, height: it.h }),
    },
  );
  expect(cols.length).toBe(2);
  for (const col of cols) {
    for (const cell of col.cells) {
      expect(cell.geometry.height).toBeGreaterThanOrEqual(PTILO_MASONRY_MIN_CARD_HEIGHT);
    }
  }
});

test("NSH-66 matrix: overlay/classic/pure infoStyle, tags, AI badge, carousel & aspect modes", () => {
  const sampleTags = [
    { name: "收藏标签", kind: "favorite" as const },
    { name: "普通标签", kind: "normal" as const },
    { name: "屏蔽标签", kind: "blocked" as const },
  ];

  // Tag display matrix
  expect(filterCardTags(sampleTags, false, "ALL").length).toBe(0);
  expect(filterCardTags(sampleTags, false, "FAVORITES_ONLY").length).toBe(0);
  expect(filterCardTags(sampleTags, true, "FAVORITES_ONLY").map((t) => t.name)).toEqual([
    "收藏标签",
  ]);
  expect(filterCardTags(sampleTags, true, "ALL").length).toBe(3);

  // AI & multi-image badge visibility matrix
  expect(
    resolveBadgeVisibility({ isAi: true, showAiBadge: true, pageCount: 4, showMultiImageBadge: true }),
  ).toEqual({ aiVisible: true, pageVisible: true });
  expect(
    resolveBadgeVisibility({ isAi: true, showAiBadge: false, pageCount: 4, showMultiImageBadge: true }),
  ).toEqual({ aiVisible: false, pageVisible: true });
  expect(
    resolveBadgeVisibility({ isAi: true, showAiBadge: true, pageCount: 4, showMultiImageBadge: false }),
  ).toEqual({ aiVisible: true, pageVisible: false });
  expect(
    resolveBadgeVisibility({ isAi: false, showAiBadge: true, pageCount: 1, showMultiImageBadge: true }),
  ).toEqual({ aiVisible: false, pageVisible: false });

  // Bookmark count compact formatting matrix
  expect(formatBookmarkCount(842, true)).toBe("842");
  expect(formatBookmarkCount(2840, true)).toBe("2.8k");
  expect(formatBookmarkCount(13200, true)).toBe("1.3w");
  expect(formatBookmarkCount(13200, false)).toBe("13200");

  // Aspect mode matrix
  expect(computePtiloAspectRatio({ width: 800, height: 1200, mode: "square" })).toBe(1.0);
  expect(computePtiloAspectRatio({ width: 800, height: 1200, mode: "portrait" })).toBe(0.75);
  expect(computePtiloAspectRatio({ width: 800, height: 1200, mode: "landscape" })).toBe(1.33);
  expect(parseCardAspectMode("SQUARE")).toBe("square");
  expect(parseCardAspectMode("PORTRAIT")).toBe("portrait");
  expect(parseCardAspectMode("LANDSCAPE")).toBe("landscape");
  expect(parseCardAspectMode("invalid")).toBe("masonry");

  // Info style parsing & bucketing across all presets
  for (const preset of WATERFALL_PRESETS) {
    expect(parseCardInfoStyle(preset.infoStyle)).toBe(preset.infoStyle);
    expect(normalizeCardInfoStyleBucket(preset.infoStyle)).toBe(preset.expectedBucket);
  }
  expect(parseCardInfoStyle("unknown-mode")).toBe("overlay");
});

test("NSH-66 matrix: dynamic theme roles (dark/light/AMOLED/Energy) pass hex & contrast gates", () => {
  for (const tc of THEME_MATRIX) {
    const opts = buildVenireM3ThemeOptions({
      preset: tc.preset,
      amoledBlack: tc.amoledBlack,
    });
    const theme = resolveVenireM3ThemeSafe(opts);
    const colors = resolveVenireThemeColors(theme, tc.mode);

    // Every card-consumed semantic token must be a valid #RRGGBB hex string
    const cardTokens = {
      surface: colors.surface,
      surfaceContainerLow: colors.surfaceContainerLow,
      onSurface: colors.onSurface,
      onSurfaceVariant: colors.onSurfaceVariant,
      primary: colors.primary,
      onPrimary: colors.onPrimary,
      primaryContainer: colors.primaryContainer,
      onPrimaryContainer: colors.onPrimaryContainer,
      secondaryContainer: colors.secondaryContainer,
      onSecondaryContainer: colors.onSecondaryContainer,
      tertiaryContainer: colors.tertiaryContainer,
      onTertiaryContainer: colors.onTertiaryContainer,
      error: colors.error,
      onError: colors.onError,
      scrim: colors.scrim,
      inverseOnSurface: colors.inverseOnSurface,
    };
    for (const value of Object.values(cardTokens)) {
      expect(isValidHex6(value)).toBe(true);
    }

    // Contrast guarantees for classic card text, badges, and overlay scrims
    expect(contrastRatio(colors.onSurface, colors.surfaceContainerLow)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.onPrimaryContainer, colors.primaryContainer),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.onSecondaryContainer, colors.secondaryContainer),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.onTertiaryContainer, colors.tertiaryContainer),
    ).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.error, colors.surface)).toBeGreaterThanOrEqual(3.0);

    // AMOLED pure black applies strictly to dark mode surfaces
    if (tc.amoledBlack && tc.mode === "dark") {
      expect(colors.surface).toBe("#000000");
      expect(colors.surfaceContainerLowest).toBe("#000000");
      expect(colors.surfaceContainerLow).toBe("#0A0C0E");
    } else if (tc.mode === "light") {
      expect(colors.surface).not.toBe("#000000");
    }

    // Energy themes must never leak hardcoded sage green or drift from canonical Energy surfaces
    if (tc.isEnergy) {
      expect(HARDCODED_SAGE_GREENS.has(colors.primary.toUpperCase())).toBe(false);
      expect(HARDCODED_SAGE_GREENS.has(colors.primaryContainer.toUpperCase())).toBe(false);
      if (!tc.amoledBlack) {
        const expectedCanvas =
          tc.mode === "dark"
            ? VENIRE_ENERGY_SURFACES.dark.canvas
            : VENIRE_ENERGY_SURFACES.light.canvas;
        expect(colors.surface).toBe(expectedCanvas);
      }
    }
  }
});

test("NSH-66 matrix: full Cartesian config × theme persistence via freyaSharedStore", async () => {
  for (const tc of THEME_MATRIX) {
    for (const preset of WATERFALL_PRESETS) {
      const { adapter, writes } = createMemoryAdapter({
        "appearance.themeMode": tc.mode,
        "appearance.blackTheme": tc.amoledBlack,
        "appearance.themePackId": tc.isEnergy ? "venire_energy" : "material_3_expressive",
      });
      const store = createFreyaSharedStore(adapter);
      await store.hydrate();

      // Fresh hydration falls back to canonical Freya defaults
      expect(store.cardCornerRadiusDp()).toBe(8);
      expect(store.cardGridSpacingDp()).toBe(12);
      expect(store.cardMinWidthDp()).toBe(210);
      expect(store.cardInfoStyle()).toBe("overlay");
      expect(store.cardShowTags()).toBe(true);
      expect(store.cardTagDisplayMode()).toBe("FAVORITES_ONLY");
      expect(store.cardShowAiBadge()).toBe(true);

      // Apply preset update and verify reactive getters + canonical KV writes
      await store.setCardDensityConfig({
        cornerRadiusDp: preset.cornerRadiusDp,
        gridSpacingDp: preset.gridSpacingDp,
        cardMinWidthDp: preset.cardMinWidthDp,
        infoStyle: preset.infoStyle,
        aspectMode: preset.aspectMode,
        cardShowTags: preset.cardShowTags,
        cardTagDisplayMode: preset.cardTagDisplayMode,
        cardShowAiBadge: preset.cardShowAiBadge,
        masonryMultiImageCarousel: preset.masonryMultiImageCarousel,
      });

      expect(store.cardCornerRadiusDp()).toBe(preset.cornerRadiusDp);
      expect(store.cardGridSpacingDp()).toBe(preset.gridSpacingDp);
      expect(store.cardMinWidthDp()).toBe(preset.cardMinWidthDp);
      expect(store.cardInfoStyle()).toBe(preset.infoStyle);
      expect(store.cardAspectMode()).toBe(preset.aspectMode);
      expect(store.cardShowTags()).toBe(preset.cardShowTags);
      expect(store.cardTagDisplayMode()).toBe(preset.cardTagDisplayMode);
      expect(store.cardShowAiBadge()).toBe(preset.cardShowAiBadge);
      expect(store.masonryMultiImageCarousel()).toBe(preset.masonryMultiImageCarousel);

      expect(writes.get("cards.cardCornerRadiusDp")).toBe(preset.cornerRadiusDp);
      expect(writes.get("cards.cardGridSpacingDp")).toBe(preset.gridSpacingDp);
      expect(writes.get("cards.cardMinWidthDp")).toBe(preset.cardMinWidthDp);
      expect(writes.get("cards.cardInfoStyle")).toBe(preset.infoStyle);
      expect(writes.get("cards.cardAspectMode")).toBe(preset.aspectMode.toUpperCase());
      expect(writes.get("cards.cardShowTags")).toBe(preset.cardShowTags);
      expect(writes.get("cards.cardTagDisplayMode")).toBe(preset.cardTagDisplayMode);
      expect(writes.get("cards.cardShowAiBadge")).toBe(preset.cardShowAiBadge);
      expect(writes.get("cards.masonryMultiImageCarousel")).toBe(preset.masonryMultiImageCarousel);

      // Verify theme resolution remains valid under the exact same mode tuple
      const theme = resolveVenireM3ThemeSafe(
        buildVenireM3ThemeOptions({
          preset: tc.preset,
          amoledBlack: tc.amoledBlack,
        }),
      );
      const colors = resolveVenireThemeColors(theme, tc.mode);
      expect(isValidHex6(colors.scrim)).toBe(true);
      expect(isValidHex6(colors.surfaceContainerLow)).toBe(true);
    }
  }
});
