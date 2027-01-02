/**
 * Yoin (`yoin_expressive`) theme pack built on the shared Venire theme base,
 * first-class peer to `ExpressiveThemePack` (`material_3_expressive`) and
 * `EnergyThemePack` (`venire_energy`).
 *
 * Visual contract calibrated 1:1 against `ref/Yoin` (`SPEC_2025 ExpressiveRoles`):
 * - For default Yoin violet (`#6750A4`), applies exact `SPEC_2025` role overrides
 *   dumped directly from `ExpressiveRoles.argbRoles(0xFF6750A4, isDark)` (soft
 *   lavender primary, fresh sage/lime secondary & tertiary, deep plum-black surfaces)
 *   because `nsh-m3 0.4.3`'s `scheme: "expressive"` still implements `SPEC_2021`
 *   (which rotates purple +120° away to teal/pink).
 * - For custom/dynamic seeds, uses `scheme: "vibrant"` (preserving the user's hue)
 *   with OLED-deep dark room floor (`surfaceContainerLowest = #000000`).
 * - Continuous corner scale (`4/8/12/16/20/28/32/48/999`) with pill nav items & chips.
 * - Desktop "tinted rooms" shell (`windowBg = surfaceContainer`, `sidebar = surfaceContainerLow`,
 *   `roomBg = surfaceContainerLowest` in dark / `surface` in light, `42%` top tint gradient,
 *   `roomGap = 8`, `roomRadius = 28`, still 3-bloom `VenireAmbientAurora`).
 */

import type { ColorOverrides, ThemeOptions } from "nsh-m3";
import { VENIRE_CALM_SEEDS } from "../../tokens/venire_theme";
import { VENIRE_YOIN_SHAPES_SCALE } from "../../tokens/theme_packs";
import {
  applyAmoledOverrides,
  buildDesktopFeelComponents,
  resolveVenireThemeSeed,
  VENIRE_DESIGN_TOKENS,
  YOIN_THEME_PACK_ID,
  type VenireDesignTokens,
  type VenireThemeBuildInput,
  type VenireThemeCapabilities,
  type VenireThemePack,
} from "./theme_base";

/** Exact `ExpressiveRoles.argbRoles(0xFF6750A4, isDark)` role pairs (`SPEC_2025`). */
export const VENIRE_YOIN_SPEC2025_COLORS: ColorOverrides = {
  primary: { light: "#6850A5", dark: "#D4C3FF" },
  onPrimary: { light: "#FDF7FF", dark: "#4A3A72" },
  primaryContainer: { light: "#CAB6FF", dark: "#C7B4F5" },
  onPrimaryContainer: { light: "#442C7F", dark: "#403168" },
  secondary: { light: "#4D6645", dark: "#BBCBB2" },
  onSecondary: { light: "#EBFFE0", dark: "#364431" },
  secondaryContainer: { light: "#D3F1C7", dark: "#1C2918" },
  onSecondaryContainer: { light: "#435B3C", dark: "#98A990" },
  tertiary: { light: "#376B21", dark: "#EDFFDF" },
  onTertiary: { light: "#ECFFDC", dark: "#376B21" },
  tertiaryContainer: { light: "#C2FFA2", dark: "#BFFCA0" },
  onTertiaryContainer: { light: "#31641B", dark: "#2F6219" },
  background: { light: "#FFF7FF", dark: "#120B1A" },
  onBackground: { light: "#3D2A51", dark: "#F1DFFF" },
  surface: { light: "#FFF7FF", dark: "#120B1A" },
  onSurface: { light: "#3D2A51", dark: "#F1DFFF" },
  surfaceDim: { light: "#E9D1FF", dark: "#120B1A" },
  surfaceBright: { light: "#FFF7FF", dark: "#342545" },
  surfaceContainerLowest: { light: "#FFFFFF", dark: "#000000" },
  surfaceContainerLow: { light: "#FBF0FF", dark: "#181021" },
  surfaceContainer: { light: "#F7E9FF", dark: "#1F152A" },
  surfaceContainerHigh: { light: "#F3E2FF", dark: "#261A33" },
  surfaceContainerHighest: { light: "#EFDBFF", dark: "#2D203C" },
  onSurfaceVariant: { light: "#6B5681", dark: "#B7A4C7" },
  outline: { light: "#88729E", dark: "#7F6F90" },
  outlineVariant: { light: "#C1A8D8", dark: "#504260" },
  error: { light: "#AC3149", dark: "#FD6F85" },
  onError: { light: "#FFF7F7", dark: "#490013" },
  errorContainer: { light: "#F76A80", dark: "#8A1632" },
  onErrorContainer: { light: "#68001F", dark: "#FF97A3" },
  inverseSurface: { light: "#130A1E", dark: "#FFF7FF" },
  inverseOnSurface: { light: "#A697B2", dark: "#5B5163" },
  scrim: { light: "#000000", dark: "#000000" },
};

export function buildYoinColorOverrides(
  seed: string,
  extraColors?: ColorOverrides | null,
): ColorOverrides {
  if (seed.trim().toUpperCase() === VENIRE_CALM_SEEDS.yoinViolet.toUpperCase()) {
    return {
      ...VENIRE_YOIN_SPEC2025_COLORS,
      ...(extraColors ?? {}),
    };
  }
  return {
    surfaceContainerLowest: { light: "#FFFFFF", dark: "#000000" },
    ...(extraColors ?? {}),
  };
}

export class YoinThemePack implements VenireThemePack {
  static readonly packId = YOIN_THEME_PACK_ID;

  readonly id = YOIN_THEME_PACK_ID;
  readonly displayName = "Yoin 余韵";
  readonly description = "SPEC_2025 Expressive 动态色板、桌面着色房间、静止极光与胶囊导航";
  readonly capabilities: VenireThemeCapabilities = {
    acceptsDynamicColor: true,
    acceptsCustomSeed: true,
    usesOpticalShaders: true,
    supportsMultiHueNav: false,
    neutralRestingChrome: false,
    usesTintedRooms: true,
    supportsEntityBackdrops: true,
    supportsAmbientAurora: true,
    supportsActionGlow: true,
    usesExpressiveScheme: true,
    supportsAmoledBlack: true,
  };
  readonly tokens: VenireDesignTokens = VENIRE_DESIGN_TOKENS.yoin;

  buildThemeOptions(input: VenireThemeBuildInput = {}): ThemeOptions {
    const preset = input.preset === "energy" ? "system" : (input.preset ?? "system");
    const seed = resolveVenireThemeSeed({
      preset,
      customSeedColor: input.customSeedColor,
      systemAccent: input.systemAccent,
      fallbackSeed: VENIRE_CALM_SEEDS.yoinViolet,
    });
    const isDefaultViolet = seed.trim().toUpperCase() === VENIRE_CALM_SEEDS.yoinViolet.toUpperCase();
    const baseColors = buildYoinColorOverrides(seed, input.extraColors);
    const colors = applyAmoledOverrides(baseColors, input.amoledBlack);
    return {
      seed,
      // For non-default seeds, avoid SPEC_2021 expressive's +120° hue jump away from the user's seed.
      scheme: input.scheme ?? (isDefaultViolet ? "expressive" : "vibrant"),
      contrast: input.contrast ?? 0,
      colors: Object.keys(colors).length > 0 ? colors : null,
      shapes: VENIRE_YOIN_SHAPES_SCALE,
      typography: input.typography ?? null,
      components: buildDesktopFeelComponents(input.desktopFeel, input.components),
    };
  }
}

export const YOIN_THEME_PACK = new YoinThemePack();
