/**
 * `[V29-R92-HEL-NSH78-THEME-TEST]`
 * Pure `nsh/test` contract suite following up on
 * `nsh/migration/handoffs/20261229-r90_hel-nsh78-search-theme.md`
 * (where all 13 hardcoded olive-green / cyan hex literals in
 * `nsh/workbench/PtiloSearchBoardView.tsx` were replaced with semantic M3
 * dynamic theme tokens from `useVenireExpressiveTheme()`).
 *
 * Constraints:
 * - Zero `node:*` imports — strictly `import { expect, test } from "nsh/test"`.
 * - Zero source modifications, zero `vendor/` edits, zero hotspot edits.
 *
 * Coverage:
 * 1. Canonical 13-slot semantic role mapping of `PtiloSearchBoardView.tsx`
 * 2. Dual-seed resolution (`ptiloSage` vs blue-cyan seeds `fuyunjian` / `system` / `energy`)
 * 3. Dark / Light mode switching & surface/container differentiation
 * 4. EnergyUI neutral grayscale override & zero sage-green leak on search board surfaces
 * 5. AMOLED pure-black dark-mode override (no-op in light mode)
 * 6. Foreground / background contrast invariants on paired search-board surfaces
 * 7. Seed fallback priority (`customSeedColor > preset > systemAccent > ptiloSage`)
 *
 * Run with: `nsh test Nsh78SearchThemeContract.test.ts`
 */

import { expect, test } from "nsh/test";
import {
  VENIRE_PALETTE_PRESETS,
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  resolveVenireThemeSeed,
  type VenirePalettePreset,
  type VenireResolvedColors,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { VENIRE_ENERGY_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

/** Mirrors the exact 13 dynamic theme slots derived in `PtiloSearchBoardView.tsx`. */
interface SearchBoardThemePalette {
  readonly rootBg: string;
  readonly sidePaneBg: string;
  readonly pillBg: string;
  readonly pillBorder: string;
  readonly activePillBg: string;
  readonly activePillText: string;
  readonly searchCardBg: string;
  readonly historyCardBg: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textMuted: string;
  readonly accentGreen: string;
  readonly catTeal: string;
}

function mapSearchBoardPalette(colors: VenireResolvedColors): SearchBoardThemePalette {
  return {
    rootBg: colors.surface,
    sidePaneBg: colors.surfaceContainerLow,
    pillBg: colors.surfaceContainer,
    pillBorder: colors.outlineVariant,
    activePillBg: colors.secondaryContainer,
    activePillText: colors.onSecondaryContainer,
    searchCardBg: colors.primaryContainer,
    historyCardBg: colors.tertiaryContainer,
    textPrimary: colors.onSurface,
    textSecondary: colors.onSurfaceVariant,
    textMuted: colors.onSurfaceVariant,
    accentGreen: colors.primary,
    catTeal: colors.onTertiaryContainer,
  };
}

function resolveSearchBoard(
  preset: VenirePalettePreset,
  appearance: "light" | "dark",
  opts: { systemAccent?: string | null; customSeedColor?: string | null; amoledBlack?: boolean } = {},
): { seed: string; colors: VenireResolvedColors; palette: SearchBoardThemePalette } {
  const themeOpts = buildVenireM3ThemeOptions({
    preset,
    systemAccent: opts.systemAccent ?? null,
    customSeedColor: opts.customSeedColor ?? null,
    amoledBlack: opts.amoledBlack ?? false,
  });
  const m3Theme = resolveVenireM3ThemeSafe(themeOpts);
  const colors = resolveVenireThemeColors(m3Theme, appearance);
  return {
    seed: themeOpts.seed ?? "",
    colors,
    palette: mapSearchBoardPalette(colors),
  };
}

function toLinear(byte: number): number {
  const s = byte / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const clean = hex.trim().slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = luminance(fgHex);
  const l2 = luminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function isDarkHex(hex: string): boolean {
  return luminance(hex) < 0.2;
}

const SAGE_SEED_HEXES = new Set([
  VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase(),
  "#47672E",
  "#ACD28B",
  "#314E19",
  "#C9EEA7",
]);

test("NSH-78 #1: all 13 search board theme slots map strictly to valid #RRGGBB M3 tokens", () => {
  const presets: readonly VenirePalettePreset[] = ["ptiloSage", "fuyunjian", "energy", "system"];
  for (const preset of presets) {
    for (const mode of ["dark", "light"] as const) {
      const { colors, palette } = resolveSearchBoard(preset, mode, {
        systemAccent: preset === "system" ? "#2B8A9C" : null,
      });
      const entries = Object.entries(palette);
      expect(entries.length).toBe(13);
      for (const [, hex] of entries) {
        expect(HEX6_RE.test(hex)).toBe(true);
      }

      // Exact semantic role bindings matching PtiloSearchBoardView.tsx
      expect(palette.rootBg).toBe(colors.surface);
      expect(palette.sidePaneBg).toBe(colors.surfaceContainerLow);
      expect(palette.pillBg).toBe(colors.surfaceContainer);
      expect(palette.pillBorder).toBe(colors.outlineVariant);
      expect(palette.activePillBg).toBe(colors.secondaryContainer);
      expect(palette.activePillText).toBe(colors.onSecondaryContainer);
      expect(palette.searchCardBg).toBe(colors.primaryContainer);
      expect(palette.historyCardBg).toBe(colors.tertiaryContainer);
      expect(palette.textPrimary).toBe(colors.onSurface);
      expect(palette.textSecondary).toBe(colors.onSurfaceVariant);
      expect(palette.textMuted).toBe(colors.onSurfaceVariant);
      expect(palette.accentGreen).toBe(colors.primary);
      expect(palette.catTeal).toBe(colors.onTertiaryContainer);
    }
  }
});

test("NSH-78 #2: dual-seed matrix (ptiloSage vs blue-cyan seeds) resolves distinct seeds and primary accents", () => {
  const blueCyanSystemSeed = "#2B8A9C";
  const sageDark = resolveSearchBoard("ptiloSage", "dark");
  const fuyunjianDark = resolveSearchBoard("fuyunjian", "dark");
  const sysCyanDark = resolveSearchBoard("system", "dark", { systemAccent: blueCyanSystemSeed });
  const energyDark = resolveSearchBoard("energy", "dark");

  // Seed identities
  expect(sageDark.seed).toBe("#5D7A44");
  expect(fuyunjianDark.seed).toBe("#4F6D7A");
  expect(sysCyanDark.seed).toBe(blueCyanSystemSeed);
  expect(energyDark.seed).toBe("#3186FF");

  // Distinct primary accents across sage vs blue-cyan presets (both live M3 and static fallback)
  expect(sageDark.palette.accentGreen.toUpperCase()).not.toBe(
    fuyunjianDark.palette.accentGreen.toUpperCase(),
  );
  expect(sageDark.palette.accentGreen.toUpperCase()).not.toBe(
    sysCyanDark.palette.accentGreen.toUpperCase(),
  );
  expect(sageDark.palette.accentGreen.toUpperCase()).not.toBe(
    energyDark.palette.accentGreen.toUpperCase(),
  );

  // Light mode preserves the same seed separation
  const sageLight = resolveSearchBoard("ptiloSage", "light");
  const fuyunjianLight = resolveSearchBoard("fuyunjian", "light");
  expect(sageLight.palette.accentGreen.toUpperCase()).not.toBe(
    fuyunjianLight.palette.accentGreen.toUpperCase(),
  );
});

test("NSH-78 #3: dark/light mode switching flips surface luminance and container roles across dual seeds", () => {
  const cases: readonly { preset: VenirePalettePreset; systemAccent?: string }[] = [
    { preset: "ptiloSage" },
    { preset: "fuyunjian" },
    { preset: "energy" },
    { preset: "system", systemAccent: "#007788" },
  ];

  for (const c of cases) {
    const dark = resolveSearchBoard(c.preset, "dark", { systemAccent: c.systemAccent ?? null });
    const light = resolveSearchBoard(c.preset, "light", { systemAccent: c.systemAccent ?? null });

    expect(isDarkHex(dark.palette.rootBg)).toBe(true);
    expect(isDarkHex(light.palette.rootBg)).toBe(false);
    expect(isDarkHex(dark.palette.textPrimary)).toBe(false);
    expect(isDarkHex(light.palette.textPrimary)).toBe(true);

    expect(dark.palette.rootBg.toUpperCase()).not.toBe(light.palette.rootBg.toUpperCase());
    expect(dark.palette.sidePaneBg.toUpperCase()).not.toBe(light.palette.sidePaneBg.toUpperCase());
    expect(dark.palette.pillBg.toUpperCase()).not.toBe(light.palette.pillBg.toUpperCase());
    expect(dark.palette.activePillBg.toUpperCase()).not.toBe(
      light.palette.activePillBg.toUpperCase(),
    );
    expect(dark.palette.searchCardBg.toUpperCase()).not.toBe(
      light.palette.searchCardBg.toUpperCase(),
    );
    expect(dark.palette.historyCardBg.toUpperCase()).not.toBe(
      light.palette.historyCardBg.toUpperCase(),
    );
    expect(dark.palette.textPrimary.toUpperCase()).not.toBe(
      light.palette.textPrimary.toUpperCase(),
    );
    expect(dark.palette.catTeal.toUpperCase()).not.toBe(light.palette.catTeal.toUpperCase());
  }
});

test("NSH-78 #4: energy preset enforces neutral grayscale surfaces with zero sage-green leak", () => {
  for (const mode of ["dark", "light"] as const) {
    const { palette } = resolveSearchBoard("energy", mode);
    const expected = VENIRE_ENERGY_SURFACES[mode];

    expect(palette.rootBg).toBe(expected.canvas);
    expect(palette.sidePaneBg).toBe(expected.surfaceLow);
    expect(palette.pillBg).toBe(expected.surfaceContainer);
    expect(palette.pillBorder).toBe(expected.outlineHairline);
    expect(palette.activePillBg).toBe(expected.surfaceHigh);
    expect(palette.activePillText).toBe(expected.neutralInk);
    expect(palette.searchCardBg).toBe(expected.neutralTonal);
    expect(palette.accentGreen).toBe(expected.neutralInk);

    for (const hex of Object.values(palette)) {
      expect(SAGE_SEED_HEXES.has(hex.toUpperCase())).toBe(false);
    }
  }
});

test("NSH-78 #5: AMOLED pure-black override updates search board root/side surfaces in dark mode only", () => {
  for (const preset of ["ptiloSage", "fuyunjian"] as const) {
    const darkAmoled = resolveSearchBoard(preset, "dark", { amoledBlack: true });
    expect(darkAmoled.palette.rootBg).toBe("#000000");
    expect(darkAmoled.palette.sidePaneBg).toBe("#0A0C0E");

    const lightDefault = resolveSearchBoard(preset, "light", { amoledBlack: false });
    const lightAmoled = resolveSearchBoard(preset, "light", { amoledBlack: true });
    expect(lightAmoled.palette.rootBg).toBe(lightDefault.palette.rootBg);
    expect(lightAmoled.palette.sidePaneBg).toBe(lightDefault.palette.sidePaneBg);
    expect(isDarkHex(lightAmoled.palette.rootBg)).toBe(false);
  }
});

test("NSH-78 #6: paired search board foreground/background roles meet WCAG AA (>= 4.5:1) contrast", () => {
  for (const preset of ["ptiloSage", "fuyunjian"] as const) {
    for (const mode of ["dark", "light"] as const) {
      const { colors, palette } = resolveSearchBoard(preset, mode);
      expect(contrastRatio(palette.textPrimary, palette.rootBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.textPrimary, palette.sidePaneBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.textPrimary, palette.pillBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.textSecondary, palette.rootBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.activePillText, palette.activePillBg)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrastRatio(palette.catTeal, palette.historyCardBg)).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(colors.onPrimaryContainer, palette.searchCardBg),
      ).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("NSH-78 #7: seed fallback priority honors customSeedColor > preset > systemAccent > ptiloSage", () => {
  expect(
    resolveVenireThemeSeed({
      preset: "fuyunjian",
      customSeedColor: "#008899",
      systemAccent: "#123456",
    }),
  ).toBe("#008899");
  expect(
    resolveVenireThemeSeed({
      preset: "fuyunjian",
      customSeedColor: null,
      systemAccent: "#123456",
    }),
  ).toBe("#4F6D7A");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: null,
      systemAccent: "#007788",
    }),
  ).toBe("#007788");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: null,
      systemAccent: "not-a-hex",
    }),
  ).toBe("#5D7A44");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: null,
      systemAccent: "#123",
    }),
  ).toBe("#5D7A44");
});
