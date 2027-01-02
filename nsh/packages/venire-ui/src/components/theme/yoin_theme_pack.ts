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
  buildVenireM3MotionConfig,
  resolveVenireThemeSeed,
  VENIRE_DESIGN_TOKENS,
  YOIN_THEME_PACK_ID,
  type VenireDesignTokens,
  type VenireThemeBuildInput,
  type VenireThemeCapabilities,
  type VenireThemePack,
} from "./theme_base";

import {
  generateYoinColorRoles,
  YOIN_SPEC2025_VIOLET_ROLES,
} from "../../tokens/yoin_role_generator";

/** Exact `ExpressiveRoles.argbRoles(0xFF6750A4, isDark)` role pairs (`SPEC_2025`). */
export const VENIRE_YOIN_SPEC2025_COLORS: ColorOverrides = YOIN_SPEC2025_VIOLET_ROLES;

export function buildYoinColorOverrides(
  seed: string,
  extraColors?: ColorOverrides | null,
): ColorOverrides {
  return {
    ...generateYoinColorRoles(seed),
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
      motion: input.motion ?? buildVenireM3MotionConfig(input.motionTier ?? "rich"),
      typography: input.typography ?? null,
      components: buildDesktopFeelComponents(input.desktopFeel, input.components),
    };
  }
}

export const YOIN_THEME_PACK = new YoinThemePack();
