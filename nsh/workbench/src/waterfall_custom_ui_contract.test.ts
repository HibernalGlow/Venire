/**
 * Executable `bun:test` contract suite for NSH-66 (R62):
 * - Waterfall custom style panel (`PtiloSettingsPage.tsx` `renderCards`) vs `freya_defaults.ts`
 * - Columns / spacing / cornerRadius / title visibility / badge style invariants
 * - Dynamic theme matrix (`dark` / `light` / `AMOLED` / `Energy`) aligned with `useVenireExpressiveTheme()`
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../packages/venire-ui/src/tokens/venire_theme";

const REPO_NSH_ROOT = join(import.meta.dir, "..", "..");

function readNsh(relPath: string): string {
  return readFileSync(join(REPO_NSH_ROOT, relPath), "utf8");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeAdaptiveColumnCount(viewportWidth: number, layoutMode: "masonry" | "stream", densityOffset = 0): number {
  if (layoutMode === "stream") return 1;
  const base =
    viewportWidth < 520 ? 2 :
    viewportWidth < 840 ? 3 :
    viewportWidth < 1180 ? 4 :
    viewportWidth < 1520 ? 5 : 6;
  return clamp(base + densityOffset, 1, 7);
}

function resolveWaterfallColumns(width: number, layoutMode: "masonry" | "stream", cardMinWidthDp: number, spacing: number, densityOffset = 0): number {
  if (layoutMode === "stream") return 1;
  const minW = clamp(cardMinWidthDp, 140, 320);
  const gap = clamp(spacing, 4, 24);
  const raw = Math.floor((width + gap) / (minW + gap)) + densityOffset;
  const minCols = width >= 300 ? 2 : 1;
  return clamp(raw, minCols, 8);
}

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "").slice(0, 6);
  const toLinear = (b: number) => {
    const s = b / 255;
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

describe("NSH-66 R62: Waterfall Custom UI & freya_defaults.ts wiring", () => {
  test("FREYA_PTILO_DEFAULTS.cards canonical defaults match panel fallbacks", () => {
    const c = FREYA_PTILO_DEFAULTS.cards;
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
    expect(c.masonryMultiImageCarousel).toBe(true);

    const settingsSrc = readNsh("workbench/pages/PtiloSettingsPage.tsx");
    expect(settingsSrc).toContain('store.numberValue("cards.cardCornerRadiusDp", 8)');
    expect(settingsSrc).toContain('store.numberValue("cards.cardGridSpacingDp", 12)');
    expect(settingsSrc).toContain('store.numberValue("cards.cardMinWidthDp", 210)');
    expect(settingsSrc).toContain('store.stringValue("cards.cardInfoStyle", "overlay")');
    expect(settingsSrc).toContain('store.boolValue("cards.cardShowTags", true)');
    expect(settingsSrc).toContain('store.boolValue("cards.cardShowAiBadge", true)');
    expect(settingsSrc).toContain('store.boolValue("cards.masonryMultiImageCarousel", true)');
  });

  test("PtiloSettingsPage renderCards preview handles classic/below/pure/minimal accurately", () => {
    const settingsSrc = readNsh("workbench/pages/PtiloSettingsPage.tsx");
    expect(settingsSrc).toContain('infoStyle !== "pure" && infoStyle !== "minimal"');
    expect(settingsSrc).toContain('infoStyle === "classic" || infoStyle === "below" ? "经典" : "纯图"');
    expect(settingsSrc).toContain('writeSetting("cards.cardInfoStyle", "classic")');
    expect(settingsSrc).toContain('writeSetting("cards.cardInfoStyle", "overlay")');
    expect(settingsSrc).toContain('writeSetting("cards.cardInfoStyle", "pure")');
  });

  test("columns, spacing, and corner radius bounds match PtiloMasonryGrid contract", () => {
    const gridSrc = readNsh("packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx");
    expect(gridSrc).toContain("PTILO_WATERFALL_MIN_WIDTH_DEFAULT = 210");
    expect(gridSrc).toContain("PTILO_WATERFALL_SPACING_DEFAULT = 12");
    expect(gridSrc).toContain("PTILO_WATERFALL_MIN_WIDTH_MIN = 140");
    expect(gridSrc).toContain("PTILO_WATERFALL_MIN_WIDTH_MAX = 320");
    expect(gridSrc).toContain("PTILO_WATERFALL_SPACING_MIN = 4");
    expect(gridSrc).toContain("PTILO_WATERFALL_SPACING_MAX = 24");

    // Adaptive column breakpoints
    expect(computeAdaptiveColumnCount(390, "masonry")).toBe(2);
    expect(computeAdaptiveColumnCount(720, "masonry")).toBe(3);
    expect(computeAdaptiveColumnCount(1024, "masonry")).toBe(4);
    expect(computeAdaptiveColumnCount(1280, "masonry")).toBe(5);
    expect(computeAdaptiveColumnCount(1920, "masonry")).toBe(6);
    expect(computeAdaptiveColumnCount(1280, "stream")).toBe(1);

    // Min-width bucketing with Freya defaults (210dp / 12dp)
    expect(resolveWaterfallColumns(280, "masonry", 210, 12)).toBe(1);
    expect(resolveWaterfallColumns(390, "masonry", 210, 12)).toBe(2);
    expect(resolveWaterfallColumns(1280, "masonry", 210, 12)).toBe(5);
    expect(resolveWaterfallColumns(1920, "masonry", 210, 12)).toBe(8);
  });

  test("badge row and overlay card consume useVenireExpressiveTheme() without hardcoded sage green", () => {
    const cardSrc = readNsh("packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx");
    const badgeSrc = readNsh("packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx");
    const settingsSrc = readNsh("workbench/pages/PtiloSettingsPage.tsx");

    expect(cardSrc).toContain("useVenireExpressiveTheme()");
    expect(badgeSrc).toContain("useVenireExpressiveTheme()");
    expect(settingsSrc).toContain("useVenireExpressiveTheme()");

    // Verify no legacy hardcoded sage green leaks in card or badge components
    const legacyGreens = ["#5D7A44", "#47672E", "#ACD28B", "#314E19", "#C9EEA7"];
    for (const hex of legacyGreens) {
      expect(cardSrc.toUpperCase()).not.toContain(hex);
      expect(badgeSrc.toUpperCase()).not.toContain(hex);
    }

    // Verify badge precedence & dynamic scrim/inverseOnSurface usage
    expect(badgeSrc).toContain("showMultiImageBadge");
    expect(badgeSrc).toContain("showAiBadge");
    expect(badgeSrc).toContain("colors().scrim");
    expect(badgeSrc).toContain("colors().inverseOnSurface");
    expect(cardSrc).toContain("colors().scrim");
    expect(cardSrc).toContain("colors().surfaceContainerLow");
    expect(cardSrc).toContain("colors().onSurface");
  });

  test("title visibility & badge setting keys match documented wiring status", () => {
    const cardSrc = readNsh("packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx");
    const badgeSrc = readNsh("packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx");

    // Wired props present on components
    expect(cardSrc).toContain("showTags?: boolean");
    expect(cardSrc).toContain("tagDisplayMode?: string");
    expect(cardSrc).toContain("showAiBadge?: boolean");
    expect(cardSrc).toContain("compactBookmarkCount?: boolean");
    expect(cardSrc).toContain("cornerRadius?: number");
    expect(cardSrc).toContain("infoStyle?: PtiloCardInfoStyle");
    expect(badgeSrc).toContain("showMultiImageBadge?: boolean");
    expect(badgeSrc).toContain("showAiBadge?: boolean");

    // Known gap tracked in R62 handoff: cardShowTitle / cardShowPageBadge / etc. are not yet wired into card props
    expect(cardSrc).not.toContain("showTitle");
  });

  test("theme surface matrix: dark / light / AMOLED / Energy hex & contrast checks", () => {
    const expressiveCases = [
      { id: "expressive_dark", s: VENIRE_EXPRESSIVE_SURFACES.dark, dark: true },
      { id: "expressive_light", s: VENIRE_EXPRESSIVE_SURFACES.light, dark: false },
    ] as const;

    for (const c of expressiveCases) {
      expect(HEX6.test(c.s.canvas)).toBe(true);
      expect(HEX6.test(c.s.surfaceLow)).toBe(true);
      expect(HEX6.test(c.s.surfaceContainer)).toBe(true);
      expect(HEX6.test(c.s.surfaceHigh)).toBe(true);
      expect(HEX6.test(c.s.onSurface)).toBe(true);
      expect(HEX6.test(c.s.onSurfaceVariant)).toBe(true);
      expect(contrastRatio(c.s.onSurface, c.s.surfaceLow)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.s.onSurface, c.s.canvas)).toBeGreaterThanOrEqual(4.5);
    }

    const energyCases = [
      { id: "energy_dark", s: VENIRE_ENERGY_SURFACES.dark, dark: true },
      { id: "energy_light", s: VENIRE_ENERGY_SURFACES.light, dark: false },
    ] as const;

    for (const c of energyCases) {
      expect(HEX6.test(c.s.canvas)).toBe(true);
      expect(HEX6.test(c.s.surfaceLow)).toBe(true);
      expect(HEX6.test(c.s.surfaceContainer)).toBe(true);
      expect(HEX6.test(c.s.surfaceHigh)).toBe(true);
      expect(HEX6.test(c.s.neutralInk)).toBe(true);
      expect(contrastRatio(c.s.neutralInk, c.s.surfaceLow)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.s.neutralInk, c.s.canvas)).toBeGreaterThanOrEqual(4.5);
      expect(c.s.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES[c.dark ? "dark" : "light"].canvas);
    }
    expect(VENIRE_ENERGY_SURFACES.dark.canvas).toBe("#000000");
    expect(VENIRE_ENERGY_SURFACES.light.canvas).toBe("#FFFFFF");

    // AMOLED override in expressive_theme.tsx maps dark surface/background/lowest to #000000 & low to #0A0C0E
    const themeSrc = readNsh("packages/venire-ui/src/components/expressive/expressive_theme.tsx");
    expect(themeSrc).toContain('mergeDark(colors.surface, "#000000")');
    expect(themeSrc).toContain('mergeDark(colors.surfaceContainerLowest, "#000000")');
    expect(themeSrc).toContain('mergeDark(colors.surfaceContainerLow, "#0A0C0E")');
    expect(themeSrc).toContain("VENIRE_ENERGY_SURFACES.dark.canvas");
    expect(themeSrc).toContain("VENIRE_ENERGY_SURFACES.light.canvas");
  });
});
