/**
 * Material 3 Expressive (`material_3_expressive`) theme pack built on the shared
 * Venire theme base, peer to `EnergyThemePack` (`venire_energy`).
 */

import type { ColorOverrides, ThemeOptions } from "nsh-m3";
import {
  applyAmoledOverrides,
  buildDesktopFeelComponents,
  buildVenireM3MotionConfig,
  EXPRESSIVE_THEME_PACK_ID,
  resolveVenireThemeSeed,
  VENIRE_DESIGN_TOKENS,
  VENIRE_EXPRESSIVE_SHAPES_SCALE,
  type VenireDesignTokens,
  type VenireThemeBuildInput,
  type VenireThemeCapabilities,
  type VenireThemePack,
} from "./theme_base";

export class ExpressiveThemePack implements VenireThemePack {
  static readonly packId = EXPRESSIVE_THEME_PACK_ID;

  readonly id = EXPRESSIVE_THEME_PACK_ID;
  readonly displayName = "Material 3 Expressive";
  readonly description = "Material 3 Expressive 动态配色、超椭圆形状与物理弹簧动效";
  readonly capabilities: VenireThemeCapabilities = {
    acceptsDynamicColor: true,
    acceptsCustomSeed: true,
    usesOpticalShaders: false,
    supportsMultiHueNav: false,
    neutralRestingChrome: false,
    usesTintedRooms: false,
    supportsEntityBackdrops: true,
    supportsAmbientAurora: false,
    supportsActionGlow: true,
    usesExpressiveScheme: false,
    supportsAmoledBlack: true,
  };
  readonly tokens: VenireDesignTokens = VENIRE_DESIGN_TOKENS.expressive;

  buildThemeOptions(input: VenireThemeBuildInput = {}): ThemeOptions {
    const preset = input.preset === "energy" ? "ptiloSage" : (input.preset ?? "ptiloSage");
    const seed = resolveVenireThemeSeed({
      preset,
      customSeedColor: input.customSeedColor,
      systemAccent: input.systemAccent,
    });
    const baseColors: ColorOverrides = { ...(input.extraColors ?? {}) };
    const colors = applyAmoledOverrides(baseColors, input.amoledBlack);
    return {
      seed,
      scheme: input.scheme ?? "tonalSpot",
      contrast: input.contrast ?? 0,
      colors: Object.keys(colors).length > 0 ? colors : null,
      shapes: VENIRE_EXPRESSIVE_SHAPES_SCALE,
      motion: input.motion ?? buildVenireM3MotionConfig(input.motionTier ?? "rich"),
      typography: input.typography ?? null,
      components: buildDesktopFeelComponents(input.desktopFeel, input.components),
    };
  }
}

export const EXPRESSIVE_THEME_PACK = new ExpressiveThemePack();
