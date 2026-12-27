/**
 * Exact ColorScheme tokens for Ptilo Me Account Header & Download Active Strip,
 * ported from `vendor/ptilo/flutter/lib/features/me/ptilo_me_account_header.dart`
 * and `ptilo_download_active_strip.dart` (`2026-12-13 f1cabe30b`).
 */

export interface MeColorScheme {
  readonly surfaceContainerLow: string;
  readonly surfaceContainerHighest: string;
  readonly outlineVariant: string;
  readonly primary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly error: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
}

export const ME_SCHEME_DARK: MeColorScheme = {
  surfaceContainerLow: "#13161B",
  surfaceContainerHighest: "#252932",
  outlineVariant: "rgba(196, 200, 210, 0.28)",
  primary: "#8AAEFF",
  primaryContainer: "#1E3A6E",
  onPrimaryContainer: "#D7E3FF",
  onSurface: "#F2F3F5",
  onSurfaceVariant: "#A3A9B6",
  secondaryContainer: "#232833",
  onSecondaryContainer: "#DCE1EC",
  error: "#FF7893",
  errorContainer: "#5B1A26",
  onErrorContainer: "#FFDAD9",
};

export const ME_SCHEME_LIGHT: MeColorScheme = {
  surfaceContainerLow: "#F7F9FC",
  surfaceContainerHighest: "#E4E8F0",
  outlineVariant: "rgba(116, 120, 130, 0.28)",
  primary: "#2B6BE6",
  primaryContainer: "#D7E3FF",
  onPrimaryContainer: "#001B47",
  onSurface: "#181A1F",
  onSurfaceVariant: "#5B606B",
  secondaryContainer: "#E6EBF5",
  onSecondaryContainer: "#1E2533",
  error: "#C91E46",
  errorContainer: "#FFDAD9",
  onErrorContainer: "#41000A",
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
