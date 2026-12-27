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

import type { VenireThemeMode } from "../../tokens/venire_theme";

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

export function resolveChromePalette(
  isDark: boolean,
  themeMode: VenireThemeMode = "energy",
): VenireChromePalette {
  if (themeMode === "calm_m3e") {
    return isDark
      ? {
          surface: "#131823",
          surfaceLow: "#131823",
          surfaceContainer: "#1B202E",
          surfaceContainerHigh: "#232B3E",
          surfaceContainerHighest: "#2C364D",
          secondaryContainer: "#233A57",
          onSecondaryContainer: "#CDE5FF",
          primary: "#68B5FF",
          onPrimary: "#0B1929",
          onSurface: "#F1F5F9",
          onSurfaceVariant: "#A5B4CB",
          outline: "#6E7F99",
          outlineVariant: "rgba(255,255,255,0.07)",
          error: "#FB7185",
        }
      : {
          surface: "#F6F9FD",
          surfaceLow: "#F6F9FD",
          surfaceContainer: "#FFFFFF",
          surfaceContainerHigh: "#EDF3FA",
          surfaceContainerHighest: "#E1EAF6",
          secondaryContainer: "#D6E7FB",
          onSecondaryContainer: "#0B3C6F",
          primary: "#2B8CEE",
          onPrimary: "#FFFFFF",
          onSurface: "#1E293B",
          onSurfaceVariant: "#52627A",
          outline: "#8C9BB0",
          outlineVariant: "rgba(15,23,42,0.06)",
          error: "#E11D48",
        };
  }
  return isDark
    ? {
        surface: "#000000",
        surfaceLow: "#0D0E10",
        surfaceContainer: "#151619",
        surfaceContainerHigh: "#1E2024",
        surfaceContainerHighest: "#282B30",
        secondaryContainer: "#282B30",
        onSecondaryContainer: "#F2F3F5",
        primary: "#F2F3F5",
        onPrimary: "#0D0E10",
        onSurface: "#F2F3F5",
        onSurfaceVariant: "#9A9EA6",
        outline: "#4B4F58",
        outlineVariant: "#26292E",
        error: "#FF5E57",
      }
    : {
        surface: "#FFFFFF",
        surfaceLow: "#F7F8FA",
        surfaceContainer: "#F0F2F5",
        surfaceContainerHigh: "#E7E9EE",
        surfaceContainerHighest: "#DDE0E7",
        secondaryContainer: "#DDE0E7",
        onSecondaryContainer: "#131518",
        primary: "#131518",
        onPrimary: "#FFFFFF",
        onSurface: "#131518",
        onSurfaceVariant: "#5B606B",
        outline: "#7D838F",
        outlineVariant: "#DFE2E8",
        error: "#BA1A1A",
      };
}
