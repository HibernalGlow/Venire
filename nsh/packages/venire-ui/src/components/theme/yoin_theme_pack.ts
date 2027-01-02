/**
 * Yoin (`yoin_expressive`) theme pack built on the shared Venire theme base,
 * first-class peer to `ExpressiveThemePack` (`material_3_expressive`) and
 * `EnergyThemePack` (`venire_energy`).
 *
 * Visual contract grounded in `ref/Yoin`:
 * - Expressive dynamic scheme (`scheme: "expressive"`) defaulting to Yoin violet (`#6750A4`)
 *   when neither custom seed, explicit preset, nor system accent is supplied.
 * - Continuous corner scale (`4/8/12/16/20/28/32/48/999`) with pill nav items & chips.
 * - Desktop "tinted rooms" shell (`windowBg = surfaceContainer`, `roomBg = surfaceContainerLowest`
 *   in dark / `surface` in light, `roomGap = 8`, `roomRadius = 20`).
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

export class YoinThemePack implements VenireThemePack {
  static readonly packId = YOIN_THEME_PACK_ID;

  readonly id = YOIN_THEME_PACK_ID;
  readonly displayName = "Yoin 余韵";
  readonly description = "Expressive 动态色板、桌面着色房间与胶囊导航";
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
    const baseColors: ColorOverrides = { ...(input.extraColors ?? {}) };
    const colors = applyAmoledOverrides(baseColors, input.amoledBlack);
    return {
      seed,
      scheme: input.scheme ?? "expressive",
      contrast: input.contrast ?? 0,
      colors: Object.keys(colors).length > 0 ? colors : null,
      shapes: VENIRE_YOIN_SHAPES_SCALE,
      typography: input.typography ?? null,
      components: buildDesktopFeelComponents(input.desktopFeel, input.components),
    };
  }
}

export const YOIN_THEME_PACK = new YoinThemePack();
