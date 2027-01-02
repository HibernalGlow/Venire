/**
 * Backward-compatibility bridge over `components/theme/`.
 *
 * All theme-pack registration (`material_3_expressive` & `venire_energy` as peers),
 * capability flags, seed resolution, AMOLED overrides, and `VenireThemeProvider`
 * now live in `../theme/`. Existing callers keep importing from here without changes.
 */

import type { ThemeOptions } from "nsh-m3";
import {
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK_ID,
  YOIN_THEME_PACK_ID,
  VENIRE_EXPRESSIVE_SHAPES_SCALE,
  VENIRE_PALETTE_PRESET_ORDER,
  VENIRE_PALETTE_PRESETS,
  VenireThemeContext,
  VenireThemeProvider,
  VenireThemeRegistry,
  resolveVenireM3ThemeSafe,
  resolveVenirePackId,
  resolveVenireThemeColors,
  resolveVenireThemeSeed,
  useVenireTheme,
  type ResolveVenireSeedInput,
  type VenirePalettePreset,
  type VenirePalettePresetMeta,
  type VenireResolvedColors,
  type VenireThemeBuildInput,
  type VenireThemePackId,
  type VenireThemeProviderProps,
  type VenireThemeState,
} from "../theme";

export {
  VENIRE_EXPRESSIVE_SHAPES_SCALE,
  VENIRE_PALETTE_PRESET_ORDER,
  VENIRE_PALETTE_PRESETS,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  resolveVenireThemeSeed,
  type ResolveVenireSeedInput,
  type VenirePalettePreset,
  type VenirePalettePresetMeta,
  type VenireResolvedColors,
};

export interface BuildVenireM3ThemeInput extends VenireThemeBuildInput {
  readonly themePackId?: VenireThemePackId;
}

/**
 * Builds `nsh-m3` `ThemeOptions` by delegating to the matching registered
 * `VenireThemePack` (`material_3_expressive` or `venire_energy`).
 */
export function buildVenireM3ThemeOptions(input: BuildVenireM3ThemeInput = {}): ThemeOptions {
  const packId = resolveVenirePackId(
    input.themePackId,
    input.preset === "energy" ? "energy" : input.preset,
  );
  const resolvedId =
    packId === ENERGY_THEME_PACK_ID ||
    packId === EXPRESSIVE_THEME_PACK_ID ||
    packId === YOIN_THEME_PACK_ID
      ? packId
      : EXPRESSIVE_THEME_PACK_ID;
  return VenireThemeRegistry.I.resolve(input.themePackId ?? resolvedId).buildThemeOptions(input);
}

export type VenireExpressiveThemeState = VenireThemeState;
export type VenireExpressiveThemeProviderProps = VenireThemeProviderProps;

export const VenireExpressiveThemeContext = VenireThemeContext;
export const useVenireExpressiveTheme = useVenireTheme;
export const VenireExpressiveThemeProvider = VenireThemeProvider;
