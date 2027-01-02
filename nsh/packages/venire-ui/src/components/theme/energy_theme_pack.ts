/**
 * Venire EnergyUI (`venire_energy`) theme pack — peer to `ExpressiveThemePack`.
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme_pack.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme.dart`
 *
 * Enforces canonical muted grayscale M3E chrome with neutral-ink resting controls
 * and hand-picked 4+2 Hue-Shifting optical accents. Intentionally ignores system
 * dynamic color and custom seed overrides to preserve Energy visual harmony.
 */

import type { ColorOverrides, ThemeOptions } from "nsh-m3";
import { VENIRE_ENERGY_HUE_PAIRS, VENIRE_ENERGY_SURFACES } from "../../tokens/venire_theme";
import {
  applyAmoledOverrides,
  buildDesktopFeelComponents,
  buildVenireM3MotionConfig,
  ENERGY_THEME_PACK_ID,
  VENIRE_DESIGN_TOKENS,
  VENIRE_EXPRESSIVE_SHAPES_SCALE,
  type VenireDesignTokens,
  type VenireThemeBuildInput,
  type VenireThemeCapabilities,
  type VenireThemePack,
} from "./theme_base";

export interface VenireEnergyThemeData {
  readonly brightness: "dark" | "light";
  readonly seedColor: string;
  readonly primaryAccent: string;
  readonly primaryHighlight: string;
  readonly intersectionCore: string;
  readonly surface: string;
  readonly surfaceLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly outline: string;
  readonly outlineVariant: string;
  readonly haloColors: readonly string[];
  readonly spectrumColors: readonly string[];
  readonly blueGradient: readonly [string, string];
  readonly redGradient: readonly [string, string];
  readonly yellowGradient: readonly [string, string];
  readonly greenGradient: readonly [string, string];
}

const CANONICAL_SPECTRUM: readonly string[] = [
  VENIRE_ENERGY_HUE_PAIRS.blue.core,
  VENIRE_ENERGY_HUE_PAIRS.blue.soft,
  VENIRE_ENERGY_HUE_PAIRS.red.shifted,
  VENIRE_ENERGY_HUE_PAIRS.yellow.core,
  VENIRE_ENERGY_HUE_PAIRS.green.core,
  VENIRE_ENERGY_HUE_PAIRS.green.shifted,
];

const CANONICAL_GRADIENTS = {
  blueGradient: [VENIRE_ENERGY_HUE_PAIRS.blue.core, VENIRE_ENERGY_HUE_PAIRS.blue.soft] as const,
  redGradient: [VENIRE_ENERGY_HUE_PAIRS.red.core, VENIRE_ENERGY_HUE_PAIRS.red.shifted] as const,
  yellowGradient: [VENIRE_ENERGY_HUE_PAIRS.yellow.core, VENIRE_ENERGY_HUE_PAIRS.yellow.shifted] as const,
  greenGradient: [VENIRE_ENERGY_HUE_PAIRS.green.core, VENIRE_ENERGY_HUE_PAIRS.green.shifted] as const,
};

export const VENIRE_ENERGY_THEME: Readonly<{
  dark: VenireEnergyThemeData;
  light: VenireEnergyThemeData;
}> = {
  dark: {
    brightness: "dark",
    seedColor: VENIRE_ENERGY_HUE_PAIRS.blue.core,
    primaryAccent: VENIRE_ENERGY_HUE_PAIRS.blue.core,
    primaryHighlight: VENIRE_ENERGY_HUE_PAIRS.blue.soft,
    intersectionCore: "#B5B0FF",
    surface: VENIRE_ENERGY_SURFACES.dark.canvas,
    surfaceLow: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
    surfaceContainer: VENIRE_ENERGY_SURFACES.dark.surfaceContainer,
    surfaceContainerHigh: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
    surfaceContainerHighest: "#282B30",
    onSurface: VENIRE_ENERGY_SURFACES.dark.neutralInk,
    onSurfaceVariant: "#9A9EA6",
    outline: "#4B4F58",
    outlineVariant: VENIRE_ENERGY_SURFACES.dark.outlineHairline,
    haloColors: [
      "rgba(49,134,255,0.40)",
      "rgba(166,178,255,0.32)",
      "rgba(255,94,153,0.30)",
    ],
    spectrumColors: CANONICAL_SPECTRUM,
    ...CANONICAL_GRADIENTS,
  },
  light: {
    brightness: "light",
    seedColor: VENIRE_ENERGY_HUE_PAIRS.blue.core,
    primaryAccent: VENIRE_ENERGY_HUE_PAIRS.blue.core,
    primaryHighlight: VENIRE_ENERGY_HUE_PAIRS.blue.soft,
    intersectionCore: "#B5B0FF",
    surface: VENIRE_ENERGY_SURFACES.light.canvas,
    surfaceLow: VENIRE_ENERGY_SURFACES.light.surfaceLow,
    surfaceContainer: VENIRE_ENERGY_SURFACES.light.surfaceContainer,
    surfaceContainerHigh: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
    surfaceContainerHighest: "#DDE0E7",
    onSurface: "#131518",
    onSurfaceVariant: "#5B606B",
    outline: "#7D838F",
    outlineVariant: VENIRE_ENERGY_SURFACES.light.outlineHairline,
    haloColors: [
      "rgba(156,196,255,0.80)",
      "rgba(203,182,255,0.72)",
      "rgba(247,184,228,0.70)",
    ],
    spectrumColors: CANONICAL_SPECTRUM,
    ...CANONICAL_GRADIENTS,
  },
} as const;

export function buildEnergyColorOverrides(extraColors?: ColorOverrides | null): ColorOverrides {
  return {
    ...(extraColors ?? {}),
    // High-contrast neutral ink for resting chrome (controls, rows, chips, headers).
    primary: { light: VENIRE_ENERGY_SURFACES.light.neutralInk, dark: VENIRE_ENERGY_SURFACES.dark.neutralInk },
    onPrimary: { light: "#FFFFFF", dark: "#0D0E10" },
    primaryContainer: { light: "#E7E9EF", dark: "#23262C" },
    onPrimaryContainer: { light: "#131518", dark: "#F5F6F8" },
    secondary: { light: "#4D525D", dark: "#B5BAC4" },
    onSecondary: { light: "#FFFFFF", dark: "#131518" },
    secondaryContainer: { light: "#ECEEF3", dark: "#1D1F24" },
    onSecondaryContainer: { light: VENIRE_ENERGY_THEME.light.onSurface, dark: VENIRE_ENERGY_THEME.dark.onSurface },
    // Refined hue-shifted periwinkle/cobalt optical focus accent (never raw neon wash).
    tertiary: { light: "#2B6BE6", dark: "#8AAEFF" },
    onTertiary: { light: "#FFFFFF", dark: "#0E1526" },
    tertiaryContainer: { light: "#EAEFF9", dark: "#202430" },
    onTertiaryContainer: { light: "#1D3566", dark: "#D7E2FF" },
    surface: { light: VENIRE_ENERGY_THEME.light.surface, dark: VENIRE_ENERGY_THEME.dark.surface },
    background: { light: VENIRE_ENERGY_THEME.light.surface, dark: VENIRE_ENERGY_THEME.dark.surface },
    surfaceDim: { light: "#E7E9EE", dark: "#000000" },
    surfaceBright: { light: "#FFFFFF", dark: "#282B30" },
    surfaceContainerLowest: { light: VENIRE_ENERGY_THEME.light.surface, dark: VENIRE_ENERGY_THEME.dark.surface },
    surfaceContainerLow: { light: VENIRE_ENERGY_THEME.light.surfaceLow, dark: VENIRE_ENERGY_THEME.dark.surfaceLow },
    surfaceContainer: { light: VENIRE_ENERGY_THEME.light.surfaceContainer, dark: VENIRE_ENERGY_THEME.dark.surfaceContainer },
    surfaceContainerHigh: { light: VENIRE_ENERGY_THEME.light.surfaceContainerHigh, dark: VENIRE_ENERGY_THEME.dark.surfaceContainerHigh },
    surfaceContainerHighest: { light: VENIRE_ENERGY_THEME.light.surfaceContainerHighest, dark: VENIRE_ENERGY_THEME.dark.surfaceContainerHighest },
    onSurface: { light: VENIRE_ENERGY_THEME.light.onSurface, dark: VENIRE_ENERGY_THEME.dark.onSurface },
    onBackground: { light: VENIRE_ENERGY_THEME.light.onSurface, dark: VENIRE_ENERGY_THEME.dark.onSurface },
    onSurfaceVariant: { light: VENIRE_ENERGY_THEME.light.onSurfaceVariant, dark: VENIRE_ENERGY_THEME.dark.onSurfaceVariant },
    outline: { light: VENIRE_ENERGY_THEME.light.outline, dark: VENIRE_ENERGY_THEME.dark.outline },
    outlineVariant: { light: VENIRE_ENERGY_THEME.light.outlineVariant, dark: VENIRE_ENERGY_THEME.dark.outlineVariant },
    inverseSurface: { light: "#151619", dark: "#F2F3F5" },
    inverseOnSurface: { light: "#F2F3F5", dark: "#131518" },
  };
}

export class EnergyThemePack implements VenireThemePack {
  static readonly packId = ENERGY_THEME_PACK_ID;

  readonly id = ENERGY_THEME_PACK_ID;
  readonly displayName = "Venire EnergyUI";
  readonly description = "极简纯中性灰度基底 + 高对比墨色常规控件 + 官方手选色板与光学 Shader";
  readonly capabilities: VenireThemeCapabilities = {
    acceptsDynamicColor: false,
    acceptsCustomSeed: false,
    usesOpticalShaders: true,
    supportsMultiHueNav: true,
    neutralRestingChrome: true,
    usesTintedRooms: false,
    supportsEntityBackdrops: false,
    supportsAmbientAurora: false,
    supportsActionGlow: false,
    usesExpressiveScheme: false,
    supportsAmoledBlack: true,
  };
  readonly tokens: VenireDesignTokens = VENIRE_DESIGN_TOKENS.energy;

  buildThemeOptions(input: VenireThemeBuildInput = {}): ThemeOptions {
    // EnergyUI enforces its canonical hand-picked palette and intentionally
    // ignores customSeedColor and systemAccent to preserve visual harmony.
    const colors = applyAmoledOverrides(
      buildEnergyColorOverrides(input.extraColors),
      input.amoledBlack,
    );
    return {
      seed: VENIRE_ENERGY_HUE_PAIRS.blue.core,
      scheme: input.scheme ?? "tonalSpot",
      contrast: input.contrast ?? 0,
      colors,
      shapes: VENIRE_EXPRESSIVE_SHAPES_SCALE,
      motion: input.motion ?? buildVenireM3MotionConfig(input.motionTier ?? "rich"),
      typography: input.typography ?? null,
      components: buildDesktopFeelComponents(input.desktopFeel, input.components),
    };
  }
}

export const ENERGY_THEME_PACK = new EnergyThemePack();
