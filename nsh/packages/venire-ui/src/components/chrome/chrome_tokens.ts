/**
 * Shared EnergyUI tokens and 6-family 1+1=3 optical palettes for `chrome/`
 * atomic components. Shared color/spring math lives in `../energy/energy_math`
 * and vector glyph paths live in `../icons/drawVenireGlyph`.
 *
 * Grounded 1:1 in:
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_tokens.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`
 * - `flutter/packages/venire_design_system/lib/src/expressive_motion.dart`
 */

import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
  type VenireThemeMode,
} from "../../tokens/venire_theme";
import { isExpressiveThemeMode } from "../../tokens/theme_packs";

export type { VenireThemeMode };

export type VenireEnergyAccentFamily =
  | "blue"
  | "red"
  | "yellow"
  | "green"
  | "violet"
  | "cyan";

export interface VenireEnergyFamilySpec {
  readonly basePlane: string;
  readonly topColor: string;
  readonly midColor: string;
  readonly highlightColor: string;
  readonly pillStartColor: string;
  readonly pillEndColor: string;
  readonly ignitionCore: string;
  readonly ignitionEdge: string;
  readonly ambientGlow: string;
  readonly iconAlignX: number;
  readonly iconAlignY: number;
}

/** Exact 1:1 hex values from `VenireEnergyAccentFamily` in `energy_decorators.dart`. */
export const VENIRE_ENERGY_FAMILIES: Readonly<
  Record<VenireEnergyAccentFamily, VenireEnergyFamilySpec>
> = {
  blue: {
    basePlane: "#B5DCFF",
    topColor: "#006AFF",
    midColor: "#3396FF",
    highlightColor: "#8EA8FF",
    pillStartColor: "#006AFF",
    pillEndColor: "#8EA8FF",
    ignitionCore: "#DCE2FF",
    ignitionEdge: "#8F9CFF",
    ambientGlow: "#2D82FF",
    iconAlignX: 0.0,
    iconAlignY: 0.12,
  },
  red: {
    basePlane: "#FFB8D8",
    topColor: "#FF1F3A",
    midColor: "#FF3E6C",
    highlightColor: "#FF68A8",
    pillStartColor: "#FF1F3A",
    pillEndColor: "#FF68A8",
    ignitionCore: "#FFB8E4",
    ignitionEdge: "#FF59A6",
    ambientGlow: "#FF3868",
    iconAlignX: 0.08,
    iconAlignY: 0.02,
  },
  yellow: {
    basePlane: "#FF9800",
    topColor: "#FFA800",
    midColor: "#FFC926",
    highlightColor: "#FFB8E6",
    pillStartColor: "#F58A00",
    pillEndColor: "#FF6E9C",
    ignitionCore: "#FFE8FA",
    ignitionEdge: "#FFA9E8",
    ambientGlow: "#FFB800",
    iconAlignX: 0.0,
    iconAlignY: -0.06,
  },
  green: {
    basePlane: "#00D676",
    topColor: "#00AD44",
    midColor: "#00C968",
    highlightColor: "#42E6D6",
    pillStartColor: "#00AD44",
    pillEndColor: "#42E6D6",
    ignitionCore: "#B8FCFF",
    ignitionEdge: "#4BE4FF",
    ambientGlow: "#00C86B",
    iconAlignX: 0.0,
    iconAlignY: 0.08,
  },
  violet: {
    basePlane: "#C5CEFF",
    topColor: "#5A5BFF",
    midColor: "#7B82FF",
    highlightColor: "#AAB8FF",
    pillStartColor: "#5A5BFF",
    pillEndColor: "#AAB8FF",
    ignitionCore: "#E6EAFF",
    ignitionEdge: "#99A6FF",
    ambientGlow: "#6E74FF",
    iconAlignX: 0.14,
    iconAlignY: 0.0,
  },
  cyan: {
    basePlane: "#B3F4FF",
    topColor: "#009CEB",
    midColor: "#2CC8FF",
    highlightColor: "#7AF2FF",
    pillStartColor: "#008AD8",
    pillEndColor: "#1EC8E8",
    ignitionCore: "#D8FBFF",
    ignitionEdge: "#56E4FF",
    ambientGlow: "#10B8FF",
    iconAlignX: -0.1,
    iconAlignY: 0.02,
  },
} as const;

export {
  evaluateVenireSpringCurve,
  hexToRgba,
  lerpColorHex,
  VENIRE_ENERGY_SPECTRUM,
} from "../energy/energy_math";

export { drawVenireGlyph as drawChromeGlyph } from "../icons/drawVenireGlyph";

export type ChromeGlyphName =
  | "apps"
  | "sparkle"
  | "leaderboard"
  | "layers"
  | "search"
  | "refresh"
  | "settings"
  | "list"
  | "edit"
  | "more"
  | "heart"
  | "play";

export interface VenireChromePalette {
  readonly surface: string;
  readonly surfaceLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly outline: string;
  readonly outlineVariant: string;
  readonly error: string;
}

export interface ChromeExpressiveColorSource {
  readonly surface: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly outline: string;
  readonly outlineVariant: string;
  readonly error: string;
}

export function resolveChromePalette(
  isDark: boolean,
  themeMode: VenireThemeMode = "energy",
  expressiveColors?: ChromeExpressiveColorSource,
): VenireChromePalette {
  if (isExpressiveThemeMode(themeMode)) {
    if (expressiveColors) {
      return {
        surface: expressiveColors.surface,
        surfaceLow: expressiveColors.surfaceContainerLow,
        surfaceContainer: expressiveColors.surfaceContainer,
        surfaceContainerHigh: expressiveColors.surfaceContainerHigh,
        surfaceContainerHighest: expressiveColors.surfaceContainerHighest,
        secondaryContainer: expressiveColors.secondaryContainer,
        onSecondaryContainer: expressiveColors.onSecondaryContainer,
        primary: expressiveColors.primary,
        onPrimary: expressiveColors.onPrimary,
        onSurface: expressiveColors.onSurface,
        onSurfaceVariant: expressiveColors.onSurfaceVariant,
        outline: expressiveColors.outline,
        outlineVariant: expressiveColors.outlineVariant,
        error: expressiveColors.error,
      };
    }
    if (themeMode === "yoin") {
      const t = isDark ? VENIRE_YOIN_SURFACES.dark : VENIRE_YOIN_SURFACES.light;
      return {
        surface: t.canvas,
        surfaceLow: t.surfaceLow,
        surfaceContainer: t.surfaceContainer,
        surfaceContainerHigh: t.surfaceHigh,
        surfaceContainerHighest: t.surfaceHighest,
        secondaryContainer: t.secondaryContainer,
        onSecondaryContainer: t.onSecondaryContainer,
        primary: t.primary,
        onPrimary: t.onPrimary,
        onSurface: t.onSurface,
        onSurfaceVariant: t.onSurfaceVariant,
        outline: isDark ? "#938F99" : "#79747E",
        outlineVariant: t.borderHex,
        error: t.error,
      };
    }
    return isDark
      ? {
          surface: VENIRE_EXPRESSIVE_SURFACES.dark.canvas,
          surfaceLow: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceLow,
          surfaceContainer: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceContainer,
          surfaceContainerHigh: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHigh,
          surfaceContainerHighest: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHighest,
          secondaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.secondaryContainer,
          onSecondaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.onSecondaryContainer,
          primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
          onPrimary: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimary,
          onSurface: VENIRE_EXPRESSIVE_SURFACES.dark.onSurface,
          onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant,
          outline: "#8E9285",
          outlineVariant: VENIRE_EXPRESSIVE_SURFACES.dark.borderHex,
          error: VENIRE_EXPRESSIVE_SURFACES.dark.error,
        }
      : {
          surface: VENIRE_EXPRESSIVE_SURFACES.light.canvas,
          surfaceLow: VENIRE_EXPRESSIVE_SURFACES.light.surfaceLow,
          surfaceContainer: VENIRE_EXPRESSIVE_SURFACES.light.surfaceContainer,
          surfaceContainerHigh: VENIRE_EXPRESSIVE_SURFACES.light.surfaceHigh,
          surfaceContainerHighest: VENIRE_EXPRESSIVE_SURFACES.light.surfaceHighest,
          secondaryContainer: VENIRE_EXPRESSIVE_SURFACES.light.secondaryContainer,
          onSecondaryContainer: VENIRE_EXPRESSIVE_SURFACES.light.onSecondaryContainer,
          primary: VENIRE_EXPRESSIVE_SURFACES.light.primary,
          onPrimary: VENIRE_EXPRESSIVE_SURFACES.light.onPrimary,
          onSurface: VENIRE_EXPRESSIVE_SURFACES.light.onSurface,
          onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant,
          outline: "#6B7065",
          outlineVariant: VENIRE_EXPRESSIVE_SURFACES.light.borderHex,
          error: VENIRE_EXPRESSIVE_SURFACES.light.error,
        };
  }
  return isDark
    ? {
        surface: VENIRE_ENERGY_SURFACES.dark.canvas,
        surfaceLow: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
        surfaceContainer: VENIRE_ENERGY_SURFACES.dark.surfaceContainer,
        surfaceContainerHigh: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
        surfaceContainerHighest: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
        secondaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
        onSecondaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralInk,
        primary: VENIRE_ENERGY_SURFACES.dark.neutralInk,
        onPrimary: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
        onSurface: VENIRE_ENERGY_SURFACES.dark.neutralInk,
        onSurfaceVariant: "#9A9EA6",
        outline: "#767C88",
        outlineVariant: VENIRE_ENERGY_SURFACES.dark.outlineHairline,
        error: "#FF5A52",
      }
    : {
        surface: VENIRE_ENERGY_SURFACES.light.canvas,
        surfaceLow: VENIRE_ENERGY_SURFACES.light.surfaceLow,
        surfaceContainer: VENIRE_ENERGY_SURFACES.light.surfaceContainer,
        surfaceContainerHigh: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
        surfaceContainerHighest: VENIRE_ENERGY_SURFACES.light.neutralTonal,
        secondaryContainer: VENIRE_ENERGY_SURFACES.light.neutralTonal,
        onSecondaryContainer: VENIRE_ENERGY_SURFACES.light.neutralInk,
        primary: VENIRE_ENERGY_SURFACES.light.neutralInk,
        onPrimary: "#FFFFFF",
        onSurface: VENIRE_ENERGY_SURFACES.light.neutralInk,
        onSurfaceVariant: "#5B606B",
        outline: "#6D737F",
        outlineVariant: VENIRE_ENERGY_SURFACES.light.outlineHairline,
        error: "#BA1A1A",
      };
}
