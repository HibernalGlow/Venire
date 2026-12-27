/**
 * Exact ColorScheme tokens for Ptilo Me Account Header & Download Active Strip,
 * aligned 1:1 with `EnergyThemePack` (`flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme_pack.dart`
 * and `venire_energy_tokens.dart`) — matching the user's real `~/.Freya` default
 * (`uiThemeStyle: "energy"`, `themePackId: "venire_energy"`).
 */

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
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiary: string;
  readonly error: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
}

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
  onSurface: "#F2F3F5",
  onSurfaceVariant: "#9A9EA6",
  secondaryContainer: "#1D1F24",
  onSecondaryContainer: "#F2F3F5",
  tertiary: "#8AAEFF",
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
  onSurface: "#131518",
  onSurfaceVariant: "#5B606B",
  secondaryContainer: "#ECEEF3",
  onSecondaryContainer: "#131518",
  tertiary: "#2B6BE6",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
};

export function getMeScheme(isDark: boolean): MeColorScheme {
  return isDark ? ME_SCHEME_DARK : ME_SCHEME_LIGHT;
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
