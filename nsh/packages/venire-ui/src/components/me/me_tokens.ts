/**
 * Exact ColorScheme tokens for Ptilo Me (`PtiloMePage`, `PtiloMeAccountHeader`,
 * `PtiloDownloadActiveStrip`, and all 9 workbench widgets).
 *
 * Supports:
 * - `ptilo_sage` (default for Ptilo, matching `~/.Freya/projects/ptilo/database/ptilo_rust.db`
 *   `appearance.themePackId = "material_3_expressive"`, `activeThemePresetId = "system"` ->
 *   `VenirePalettePreset.ptiloSage`, verified against `flutter_latest/ptilo/desktop/tab-me.png`)
 * - `energy` (`EnergyThemePack` canonical grayscale + neutral ink)
 */

import {
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
} from "../../tokens/venire_theme";

export type MeThemePalette = "ptilo_sage" | "energy" | "yoin";

export interface MeColorScheme {
  readonly surface: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly outlineVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondary: string;
  readonly onSecondary: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiary: string;
  readonly onTertiary: string;
  readonly tertiaryContainer: string;
  readonly onTertiaryContainer: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly error: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
}

/** Exact `VenirePalettePreset.ptiloSage` Dark scheme (sampled from `ptilo/desktop/tab-me.png`). */
export const ME_SCHEME_SAGE_DARK: MeColorScheme = {
  surface: "#11140E",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E211A",
  surfaceContainerHigh: "#282B24",
  surfaceContainerHighest: "#33362E",
  outlineVariant: "#44483E",
  primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
  onPrimary: "#1B3704",
  primaryContainer: "#314E19",
  onPrimaryContainer: "#C9EEA7",
  secondary: "#C1CEB1",
  onSecondary: "#2A3420",
  secondaryContainer: "#3F4A34",
  onSecondaryContainer: "#DDEAC9",
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
  tertiaryContainer: "#1D4948",
  onTertiaryContainer: "#BCEBEC",
  onSurface: "#E2E3D8",
  onSurfaceVariant: "#C4C8BA",
  error: "#FFB4AB",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
};

/** Exact `VenirePalettePreset.ptiloSage` Light scheme. */
export const ME_SCHEME_SAGE_LIGHT: MeColorScheme = {
  surface: "#F9FAEF",
  surfaceContainerLow: "#F3F5EA",
  surfaceContainer: "#EDEFE4",
  surfaceContainerHigh: "#E7E9DE",
  surfaceContainerHighest: "#E1E3D8",
  outlineVariant: "#C4C8BA",
  primary: "#47672E",
  onPrimary: "#FFFFFF",
  primaryContainer: "#C9EEA7",
  onPrimaryContainer: "#0C2000",
  secondary: "#58624B",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#DDEAC9",
  onSecondaryContainer: "#161E0C",
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  onSurface: "#191D16",
  onSurfaceVariant: "#44483E",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
};

/** Exact `EnergyThemePack.buildTheme(brightness: Brightness.dark)` calibrated scheme. */
export const ME_SCHEME_DARK: MeColorScheme = {
  surface: "#000000",
  surfaceContainerLow: "#0D0E10",
  surfaceContainer: "#151619",
  surfaceContainerHigh: "#1E2024",
  surfaceContainerHighest: "#282B30",
  outlineVariant: "#26292E",
  primary: "#F2F3F5",
  onPrimary: "#0D0E10",
  primaryContainer: "#23262C",
  onPrimaryContainer: "#F5F6F8",
  secondary: "#B5BAC4",
  onSecondary: "#131518",
  secondaryContainer: "#1D1F24",
  onSecondaryContainer: "#F2F3F5",
  tertiary: "#8AAEFF",
  onTertiary: "#0E1526",
  tertiaryContainer: "#202430",
  onTertiaryContainer: "#D7E2FF",
  onSurface: "#F2F3F5",
  onSurfaceVariant: "#9A9EA6",
  error: "#FFB4AB",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
};

/** Exact `EnergyThemePack.buildTheme(brightness: Brightness.light)` calibrated scheme. */
export const ME_SCHEME_LIGHT: MeColorScheme = {
  surface: "#FFFFFF",
  surfaceContainerLow: "#F7F8FA",
  surfaceContainer: "#F0F2F5",
  surfaceContainerHigh: "#E7E9EE",
  surfaceContainerHighest: "#DDE0E7",
  outlineVariant: "#DFE2E8",
  primary: "#181A1F",
  onPrimary: "#FFFFFF",
  primaryContainer: "#E7E9EF",
  onPrimaryContainer: "#131518",
  secondary: "#4D525D",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#ECEEF3",
  onSecondaryContainer: "#131518",
  tertiary: "#2B6BE6",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#EAEFF9",
  onTertiaryContainer: "#1D3566",
  onSurface: "#131518",
  onSurfaceVariant: "#5B606B",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
};

export const ME_SCHEME_YOIN_DARK: MeColorScheme = {
  surface: VENIRE_YOIN_SURFACES.dark.canvas,
  surfaceContainerLow: VENIRE_YOIN_SURFACES.dark.surfaceLow,
  surfaceContainer: VENIRE_YOIN_SURFACES.dark.surfaceContainer,
  surfaceContainerHigh: VENIRE_YOIN_SURFACES.dark.surfaceHigh,
  surfaceContainerHighest: VENIRE_YOIN_SURFACES.dark.surfaceHighest,
  outlineVariant: VENIRE_YOIN_SURFACES.dark.borderHex,
  primary: VENIRE_YOIN_SURFACES.dark.primary,
  onPrimary: VENIRE_YOIN_SURFACES.dark.onPrimary,
  primaryContainer: VENIRE_YOIN_SURFACES.dark.primaryContainer,
  onPrimaryContainer: VENIRE_YOIN_SURFACES.dark.onPrimaryContainer,
  secondary: "#CCC2DC",
  onSecondary: "#332D41",
  secondaryContainer: VENIRE_YOIN_SURFACES.dark.secondaryContainer,
  onSecondaryContainer: VENIRE_YOIN_SURFACES.dark.onSecondaryContainer,
  tertiary: VENIRE_YOIN_SURFACES.dark.tertiary,
  onTertiary: "#492532",
  tertiaryContainer: VENIRE_YOIN_SURFACES.dark.tertiaryContainer,
  onTertiaryContainer: "#FFD8E4",
  onSurface: VENIRE_YOIN_SURFACES.dark.onSurface,
  onSurfaceVariant: VENIRE_YOIN_SURFACES.dark.onSurfaceVariant,
  error: VENIRE_YOIN_SURFACES.dark.error,
  errorContainer: "#8C1D18",
  onErrorContainer: "#F9DEDC",
};

export const ME_SCHEME_YOIN_LIGHT: MeColorScheme = {
  surface: VENIRE_YOIN_SURFACES.light.canvas,
  surfaceContainerLow: VENIRE_YOIN_SURFACES.light.surfaceLow,
  surfaceContainer: VENIRE_YOIN_SURFACES.light.surfaceContainer,
  surfaceContainerHigh: VENIRE_YOIN_SURFACES.light.surfaceHigh,
  surfaceContainerHighest: VENIRE_YOIN_SURFACES.light.surfaceHighest,
  outlineVariant: VENIRE_YOIN_SURFACES.light.borderHex,
  primary: VENIRE_YOIN_SURFACES.light.primary,
  onPrimary: VENIRE_YOIN_SURFACES.light.onPrimary,
  primaryContainer: VENIRE_YOIN_SURFACES.light.primaryContainer,
  onPrimaryContainer: VENIRE_YOIN_SURFACES.light.onPrimaryContainer,
  secondary: "#625B71",
  onSecondary: "#FFFFFF",
  secondaryContainer: VENIRE_YOIN_SURFACES.light.secondaryContainer,
  onSecondaryContainer: VENIRE_YOIN_SURFACES.light.onSecondaryContainer,
  tertiary: VENIRE_YOIN_SURFACES.light.tertiary,
  onTertiary: "#FFFFFF",
  tertiaryContainer: VENIRE_YOIN_SURFACES.light.tertiaryContainer,
  onTertiaryContainer: "#31111D",
  onSurface: VENIRE_YOIN_SURFACES.light.onSurface,
  onSurfaceVariant: VENIRE_YOIN_SURFACES.light.onSurfaceVariant,
  error: VENIRE_YOIN_SURFACES.light.error,
  errorContainer: "#F9DEDC",
  onErrorContainer: "#410E0B",
};

export function getMeScheme(
  isDark: boolean,
  palette: MeThemePalette = "ptilo_sage",
): MeColorScheme {
  if (palette === "energy") {
    return isDark ? ME_SCHEME_DARK : ME_SCHEME_LIGHT;
  }
  if (palette === "yoin") {
    return isDark ? ME_SCHEME_YOIN_DARK : ME_SCHEME_YOIN_LIGHT;
  }
  return isDark ? ME_SCHEME_SAGE_DARK : ME_SCHEME_SAGE_LIGHT;
}

export function meHexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface MeCanvasCtx {
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo?(cpx: number, cpy: number, x: number, y: number): void;
  closePath(): void;
}

/**
 * Draws a centered rounded M3E flower / cookieN-sided polygon path on a Canvas 2D context.
 */
export function drawMeOrganicBlob(
  cx: MeCanvasCtx,
  centerX: number,
  centerY: number,
  outerRadius: number,
  lobes: number,
  amplitude: number,
  rotationRad = 0,
) {
  const steps = Math.max(48, lobes * 12);
  cx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = outerRadius * (1 - amplitude + amplitude * Math.cos(lobes * (t + rotationRad)));
    const x = centerX + r * Math.cos(t);
    const y = centerY + r * Math.sin(t);
    if (i === 0) cx.moveTo(x, y);
    else cx.lineTo(x, y);
  }
  cx.closePath();
}

/**
 * Draws the `M3EShapeKind.slanted` parallelogram with smooth rounded corners
 * (matches `me_statistics` in `flutter_latest/ptilo/desktop/tab-me.png`).
 */
export function drawMeSlantedRect(
  cx: MeCanvasCtx,
  w: number,
  h: number,
  skewPx: number,
  radius: number,
) {
  const pad = 2;
  const pts: Array<[number, number]> = [
    [pad + skewPx, pad],
    [w - pad, pad],
    [w - pad - skewPx, h - pad],
    [pad, h - pad],
  ];
  cx.beginPath();
  for (let i = 0; i < 4; i++) {
    const prev = pts[(i + 3) % 4];
    const curr = pts[i];
    const next = pts[(i + 1) % 4];
    const dx1 = prev[0] - curr[0];
    const dy1 = prev[1] - curr[1];
    const len1 = Math.hypot(dx1, dy1) || 1;
    const dx2 = next[0] - curr[0];
    const dy2 = next[1] - curr[1];
    const len2 = Math.hypot(dx2, dy2) || 1;
    const r = Math.min(radius, len1 * 0.4, len2 * 0.4);
    const p1x = curr[0] + (dx1 / len1) * r;
    const p1y = curr[1] + (dy1 / len1) * r;
    const p2x = curr[0] + (dx2 / len2) * r;
    const p2y = curr[1] + (dy2 / len2) * r;
    if (i === 0) cx.moveTo(p1x, p1y);
    else cx.lineTo(p1x, p1y);
    if (cx.quadraticCurveTo) cx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
    else cx.lineTo(p2x, p2y);
  }
  cx.closePath();
}
