/**
 * `[V28-BIG-NSH37-DYNCOLOR-TEST-R32]`
 * Full dynamic color matrix automated unit tests covering:
 *   - `calm_m3e`, `energy`, `ptiloSage`, custom seed colors, `system`, and `amoledBlack`
 *   - `chrome_tokens`, `settings_tokens`, `detail_tokens`, and `expressive_theme` bridge
 *   - Valid `#RRGGBB` hex checks, WCAG 2.1 contrast floors, and no hardcoded sage green leaks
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
  VENIRE_PALETTE_PRESET_ORDER,
  VENIRE_PALETTE_PRESETS,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VENIRE_CALM_SEEDS,
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../packages/venire-ui/src/tokens/venire_theme";

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

/** Canonical Ptilo sage green tokens that must NOT leak into `energy` or non-sage custom seeds. */
const HARDCODED_SAGE_GREENS = new Set<string>([
  "#5D7A44",
  "#47672E",
  "#ACD28B",
  "#314E19",
  "#C9EEA7",
]);

function isValidHex6(value: string): boolean {
  return HEX6_RE.test(value.trim());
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
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function expectValidHexRecord(record: Record<string, unknown>, _label: string): void {
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string" && value.startsWith("#")) {
      expect(isValidHex6(value)).toBe(true);
    }
  }
}

test("NSH-37 matrix: all color fields in chrome, settings, detail are valid #RRGGBB hex", () => {
  for (const isDark of [true, false]) {
    for (const mode of ["calm_m3e", "energy"] as const) {
      expectValidHexRecord(
        resolveChromePalette(isDark, mode) as unknown as Record<string, unknown>,
        `chrome(${mode},${isDark ? "dark" : "light"})`,
      );
      expectValidHexRecord(
        getSettingsScheme(isDark, mode) as unknown as Record<string, unknown>,
        `settings(${mode},${isDark ? "dark" : "light"})`,
      );
      expectValidHexRecord(
        getDetailScheme(isDark, mode, "default") as unknown as Record<string, unknown>,
        `detail(${mode},${isDark ? "dark" : "light"})`,
      );
    }
    expectValidHexRecord(
      getDetailScheme(isDark, "calm_m3e", "ptilo_sage") as unknown as Record<string, unknown>,
      `detail(ptilo_sage,${isDark ? "dark" : "light"})`,
    );
  }
});

test("NSH-37 matrix: WCAG contrast floors across chrome, settings, and detail", () => {
  for (const isDark of [true, false]) {
    for (const mode of ["calm_m3e", "energy"] as const) {
      const chrome = resolveChromePalette(isDark, mode);
      const settings = getSettingsScheme(isDark, mode);
      const detail = getDetailScheme(isDark, mode, "default");

      for (const [name, scheme] of [
        ["chrome", chrome],
        ["settings", settings],
        ["detail", detail],
      ] as const) {
        expect(contrastRatio(scheme.onSurface, scheme.surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(scheme.onPrimary, scheme.primary)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(scheme.error, scheme.surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(scheme.error, scheme.surfaceContainerHighest)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(scheme.onSurfaceVariant, scheme.surfaceContainerHighest)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(scheme.outline, scheme.surface)).toBeGreaterThanOrEqual(4.5);
      }

      expect(
        contrastRatio(settings.onSurfaceVariant, settings.surface),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(settings.onPrimaryContainer, settings.primaryContainer),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(detail.onPrimaryContainer, detail.primaryContainer),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(detail.onErrorContainer, detail.errorContainer),
      ).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("NSH-37 matrix: energy mode has zero hardcoded sage green leaks and unifies error tokens", () => {
  for (const isDark of [true, false]) {
    const chrome = resolveChromePalette(isDark, "energy");
    const settings = getSettingsScheme(isDark, "energy");
    const detail = getDetailScheme(isDark, "energy", "default");
    const expectedSurface = isDark
      ? VENIRE_ENERGY_SURFACES.dark.canvas
      : VENIRE_ENERGY_SURFACES.light.canvas;
    const expectedError = isDark ? "#FF5A52" : "#BA1A1A";

    expect(chrome.surface).toBe(expectedSurface);
    expect(settings.surface).toBe(expectedSurface);
    expect(detail.surface).toBe(expectedSurface);

    expect(chrome.error).toBe(expectedError);
    expect(settings.error).toBe(expectedError);
    expect(detail.error).toBe(expectedError);

    for (const [_label, scheme] of [
      ["chrome", chrome],
      ["settings", settings],
      ["detail", detail],
    ] as const) {
      for (const [key, value] of Object.entries(scheme)) {
        if (typeof value === "string" && value.startsWith("#")) {
          expect(HARDCODED_SAGE_GREENS.has(value.toUpperCase())).toBe(false);
        }
      }
    }

    if (isDark) {
      expect(ptiloSettingsPaneBackground(settings)).toBe("#000000");
      expect(ptiloSettingsCardBackground(settings)).toBe("#0D0E10");
    } else {
      expect(ptiloSettingsPaneBackground(settings)).toBe(settings.surfaceContainerLow);
      expect(ptiloSettingsCardBackground(settings)).toBe("#FFFFFF");
    }
  }
});

test("NSH-37 matrix: ptiloSage and calm_m3e stay aligned with VENIRE_EXPRESSIVE_SURFACES", () => {
  for (const isDark of [true, false]) {
    const fb = VENIRE_EXPRESSIVE_SURFACES[isDark ? "dark" : "light"];
    const chrome = resolveChromePalette(isDark, "calm_m3e");
    const settings = getSettingsScheme(isDark, "calm_m3e");
    const detail = getDetailScheme(isDark, "calm_m3e", "default");
    const detailSage = getDetailScheme(isDark, "calm_m3e", "ptilo_sage");

    for (const scheme of [chrome, settings, detail, detailSage]) {
      expect(scheme.surface).toBe(fb.canvas);
      expect(scheme.primary).toBe(fb.primary);
      expect(scheme.onPrimary).toBe(fb.onPrimary);
      expect(scheme.onSurface).toBe(fb.onSurface);
      expect(scheme.error).toBe(fb.error);
    }

    const bentoStyle = resolveDetailBentoStyle("hero", detailSage);
    expect(bentoStyle.bg.length).toBeGreaterThan(0);
    expect(bentoStyle.borderColor.length).toBeGreaterThan(0);
  }
});

test("NSH-37 matrix: expressive_theme seed resolution covers custom seeds, presets, system, and invalid fallback", () => {
  expect(VENIRE_PALETTE_PRESET_ORDER.length).toBe(8);
  expect(VENIRE_PALETTE_PRESETS.ptiloSage.seed).toBe(VENIRE_CALM_SEEDS.ptiloSage);
  expect(VENIRE_PALETTE_PRESETS.fuyunjian.seed).toBe(VENIRE_CALM_SEEDS.fuyunjian);
  expect(VENIRE_PALETTE_PRESETS.energy.seed).toBe(VENIRE_CALM_SEEDS.energyBlue);

  // Valid custom seed overrides every preset and system accent
  for (const preset of VENIRE_PALETTE_PRESET_ORDER) {
    expect(
      resolveVenireThemeSeed({
        preset,
        customSeedColor: "#7b5ea7",
        systemAccent: "#0099cc",
      }),
    ).toBe("#7B5EA7");
  }

  // Invalid custom seed falls back to preset (non-system) or systemAccent (system)
  expect(
    resolveVenireThemeSeed({
      preset: "rossiCrimson",
      customSeedColor: "not-a-hex",
      systemAccent: "#0099CC",
    }),
  ).toBe("#B3261E");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: "#12345",
      systemAccent: "#2266aa",
    }),
  ).toBe("#2266AA");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: null,
      systemAccent: "invalid",
    }),
  ).toBe(VENIRE_CALM_SEEDS.ptiloSage);
});

test("NSH-37 matrix: AMOLED pure black overrides dark surfaces without altering light surfaces", () => {
  const cases: readonly { preset: VenirePalettePreset; customSeedColor?: string | null }[] = [
    { preset: "ptiloSage" },
    { preset: "fuyunjian" },
    { preset: "rossiCrimson" },
    { preset: "energy" },
    { preset: "ptiloSage", customSeedColor: "#7B5EA7" },
  ];

  for (const tc of cases) {
    const opts = buildVenireM3ThemeOptions({
      preset: tc.preset,
      customSeedColor: tc.customSeedColor ?? null,
      amoledBlack: true,
    });
    expect(opts.colors?.surface).toBeDefined();
    expect(opts.colors?.background).toBeDefined();
    expect(opts.colors?.surfaceContainerLowest).toBeDefined();
    expect(opts.colors?.surfaceContainerLow).toBeDefined();

    const theme = resolveVenireM3ThemeSafe(opts);
    const dark = resolveVenireThemeColors(theme, "dark");
    const light = resolveVenireThemeColors(theme, "light");

    expect(dark.surface).toBe("#000000");
    expect(dark.surfaceContainerLowest).toBe("#000000");
    expect(dark.surfaceContainerLow).toBe("#0A0C0E");
    expect(light.surface).not.toBe("#000000");
    expect(isValidHex6(light.surface)).toBe(true);
    expect(contrastRatio(dark.onSurface, dark.surface)).toBeGreaterThanOrEqual(4.5);
  }
});

test("NSH-37 matrix: expressive_theme energy and non-sage custom seeds do not leak sage green into primary", () => {
  const matrix = [
    { name: "calm_m3e_ptiloSage", preset: "ptiloSage" as const, customSeedColor: null, amoledBlack: false, allowSage: true },
    { name: "fuyunjian", preset: "fuyunjian" as const, customSeedColor: null, amoledBlack: false, allowSage: false },
    { name: "rossiCrimson", preset: "rossiCrimson" as const, customSeedColor: null, amoledBlack: false, allowSage: false },
    { name: "indigoNight", preset: "indigoNight" as const, customSeedColor: null, amoledBlack: false, allowSage: false },
    { name: "energy", preset: "energy" as const, customSeedColor: null, amoledBlack: false, allowSage: false },
    { name: "energy_amoled", preset: "energy" as const, customSeedColor: null, amoledBlack: true, allowSage: false },
    { name: "custom_violet", preset: "ptiloSage" as const, customSeedColor: "#7B5EA7", amoledBlack: false, allowSage: false },
    { name: "custom_amber", preset: "system" as const, customSeedColor: "#C87A19", amoledBlack: true, allowSage: false },
  ];

  for (const tc of matrix) {
    const opts = buildVenireM3ThemeOptions({
      preset: tc.preset,
      customSeedColor: tc.customSeedColor,
      amoledBlack: tc.amoledBlack,
    });
    const theme = resolveVenireM3ThemeSafe(opts);

    for (const mode of ["dark", "light"] as const) {
      const colors = resolveVenireThemeColors(theme, mode);
      expectValidHexRecord(
        colors as unknown as Record<string, unknown>,
        `expressive(${tc.name},${mode})`,
      );
      expect(contrastRatio(colors.onSurface, colors.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(colors.error, colors.surface)).toBeGreaterThanOrEqual(3.0);

      if (!tc.allowSage) {
        expect(HARDCODED_SAGE_GREENS.has(colors.primary.toUpperCase())).toBe(false);
      }
    }
  }
});

test("NSH-37 R42: ThemeProvider fallback guard, invalid seed matrix, and Energy dark/light dual mode", () => {
  // 1. Extended invalid custom seed inputs always fall back deterministically
  const invalidSeeds = [
    "",
    "   ",
    "#FFF",
    "#12345",
    "#12345678",
    "#GGGGGG",
    "3186FF",
    "rgb(0,0,0)",
    "not-a-hex",
    null,
    undefined,
  ] as const;

  for (const bad of invalidSeeds) {
    // Energy keeps its canonical seed and neutral grayscale overrides
    expect(
      resolveVenireThemeSeed({
        preset: "energy",
        customSeedColor: bad,
        systemAccent: "#0099CC",
      }),
    ).toBe(VENIRE_PALETTE_PRESETS.energy.seed.toUpperCase());

    const energyOpts = buildVenireM3ThemeOptions({
      preset: "energy",
      customSeedColor: bad,
    });
    expect(energyOpts.seed).toBe("#3186FF");
    expect(energyOpts.colors?.surface).toEqual({
      light: VENIRE_ENERGY_SURFACES.light.canvas,
      dark: VENIRE_ENERGY_SURFACES.dark.canvas,
    });

    // Safe resolver backed by R41 tryResolveM3Theme never throws without --target
    const safeTheme = resolveVenireM3ThemeSafe(energyOpts);
    const dark = resolveVenireThemeColors(safeTheme, "dark");
    const light = resolveVenireThemeColors(safeTheme, "light");
    expectValidHexRecord(dark as unknown as Record<string, unknown>, "r42_energy_dark");
    expectValidHexRecord(light as unknown as Record<string, unknown>, "r42_energy_light");
    expect(dark.surface).toBe(VENIRE_ENERGY_SURFACES.dark.canvas);
    expect(light.surface).toBe(VENIRE_ENERGY_SURFACES.light.canvas);
  }

  // 2. Energy dark/light dual-mode parity & contrast guarantees
  const energyTheme = resolveVenireM3ThemeSafe(
    buildVenireM3ThemeOptions({ preset: "energy", amoledBlack: false }),
  );
  const eDark = resolveVenireThemeColors(energyTheme, "dark");
  const eLight = resolveVenireThemeColors(energyTheme, "light");

  expect(eDark.surface).not.toBe(eLight.surface);
  expect(eDark.onSurface).not.toBe(eLight.onSurface);
  expect(eDark.primary).not.toBe(eLight.primary);
  expect(eDark.surface).toBe(VENIRE_ENERGY_SURFACES.dark.canvas);
  expect(eLight.surface).toBe(VENIRE_ENERGY_SURFACES.light.canvas);
  expect(HARDCODED_SAGE_GREENS.has(eDark.primary.toUpperCase())).toBe(false);
  expect(HARDCODED_SAGE_GREENS.has(eLight.primary.toUpperCase())).toBe(false);
  expect(contrastRatio(eDark.onSurface, eDark.surface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(eLight.onSurface, eLight.surface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(eDark.onPrimary, eDark.primary)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(eLight.onPrimary, eLight.primary)).toBeGreaterThanOrEqual(4.5);

  // 3. Energy token schemes unify error colors across dark/light
  expect(resolveChromePalette(true, "energy").error).toBe("#FF5A52");
  expect(getSettingsScheme(true, "energy").error).toBe("#FF5A52");
  expect(getDetailScheme(true, "energy", "default").error).toBe("#FF5A52");
  expect(resolveChromePalette(false, "energy").error).toBe("#BA1A1A");
  expect(getSettingsScheme(false, "energy").error).toBe("#BA1A1A");
  expect(getDetailScheme(false, "energy", "default").error).toBe("#BA1A1A");
});
