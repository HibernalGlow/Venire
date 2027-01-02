import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
  type VenireThemeMode,
} from "../../tokens/venire_theme";

export type { VenireThemeMode };

/**
 * Semantic Material 3 Expressive (`calm_m3e`) & Energy (`energy`) color scheme
 * for Ptilo Settings components, calibrated 1:1 against `nsh/theme.json`,
 * `VENIRE_EXPRESSIVE_SURFACES`, `VENIRE_ENERGY_SURFACES`, and Flutter
 * `VenireTheme.build(preset: VenirePalettePreset.ptiloSage)`.
 */
export interface SettingsScheme {
  readonly isDark: boolean;
  readonly isEnergy: boolean;
  readonly themeMode: VenireThemeMode;
  readonly surface: string;
  readonly surfaceContainerLow: string;
  readonly surfaceBright: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondary: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiary: string;
  readonly tertiaryContainer: string;
  readonly onTertiaryContainer: string;
  readonly error: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
  readonly inverseSurface: string;
  readonly onInverseSurface: string;
  readonly outline: string;
  readonly outlineVariant: string;
}

export const SETTINGS_FONT_SANS = "PingFang SC";
export const SETTINGS_FONT_MONO = "SF Mono";

const CALM_DARK: SettingsScheme = {
  isDark: true,
  isEnergy: false,
  themeMode: "calm_m3e",
  surface: VENIRE_EXPRESSIVE_SURFACES.dark.canvas,
  surfaceContainerLow: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceLow,
  surfaceBright: "#373A32",
  surfaceContainer: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceContainer,
  surfaceContainerHigh: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHigh,
  surfaceContainerHighest: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHighest,
  onSurface: VENIRE_EXPRESSIVE_SURFACES.dark.onSurface,
  onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant,
  primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
  onPrimary: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimary,
  primaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.primaryContainer,
  onPrimaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimaryContainer,
  secondary: "#BFCBAD",
  secondaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.secondaryContainer,
  onSecondaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.onSecondaryContainer,
  tertiary: VENIRE_EXPRESSIVE_SURFACES.dark.tertiary,
  tertiaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.tertiaryContainer,
  onTertiaryContainer: "#BCEBEC",
  error: VENIRE_EXPRESSIVE_SURFACES.dark.error,
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#E2E3D8",
  onInverseSurface: "#2E312A",
  outline: "#8E9285",
  outlineVariant: VENIRE_EXPRESSIVE_SURFACES.dark.borderHex,
};

const CALM_LIGHT: SettingsScheme = {
  isDark: false,
  isEnergy: false,
  themeMode: "calm_m3e",
  surface: VENIRE_EXPRESSIVE_SURFACES.light.canvas,
  surfaceContainerLow: VENIRE_EXPRESSIVE_SURFACES.light.surfaceLow,
  surfaceBright: VENIRE_EXPRESSIVE_SURFACES.light.canvas,
  surfaceContainer: VENIRE_EXPRESSIVE_SURFACES.light.surfaceContainer,
  surfaceContainerHigh: VENIRE_EXPRESSIVE_SURFACES.light.surfaceHigh,
  surfaceContainerHighest: VENIRE_EXPRESSIVE_SURFACES.light.surfaceHighest,
  onSurface: VENIRE_EXPRESSIVE_SURFACES.light.onSurface,
  onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant,
  primary: VENIRE_EXPRESSIVE_SURFACES.light.primary,
  onPrimary: VENIRE_EXPRESSIVE_SURFACES.light.onPrimary,
  primaryContainer: VENIRE_EXPRESSIVE_SURFACES.light.primaryContainer,
  onPrimaryContainer: VENIRE_EXPRESSIVE_SURFACES.light.onPrimaryContainer,
  secondary: "#56624B",
  secondaryContainer: VENIRE_EXPRESSIVE_SURFACES.light.secondaryContainer,
  onSecondaryContainer: VENIRE_EXPRESSIVE_SURFACES.light.onSecondaryContainer,
  tertiary: VENIRE_EXPRESSIVE_SURFACES.light.tertiary,
  tertiaryContainer: VENIRE_EXPRESSIVE_SURFACES.light.tertiaryContainer,
  onTertiaryContainer: "#002020",
  error: VENIRE_EXPRESSIVE_SURFACES.light.error,
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  inverseSurface: "#2E312A",
  onInverseSurface: "#F0F2E6",
  outline: "#6B7065",
  outlineVariant: VENIRE_EXPRESSIVE_SURFACES.light.borderHex,
};

const ENERGY_DARK: SettingsScheme = {
  isDark: true,
  isEnergy: true,
  themeMode: "energy",
  surface: VENIRE_ENERGY_SURFACES.dark.canvas,
  surfaceContainerLow: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
  surfaceBright: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
  surfaceContainer: VENIRE_ENERGY_SURFACES.dark.surfaceContainer,
  surfaceContainerHigh: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
  surfaceContainerHighest: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
  onSurface: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  onSurfaceVariant: "#9A9EA6",
  primary: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  onPrimary: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
  primaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
  onPrimaryContainer: "#F5F6F8",
  secondary: "#B5BAC4",
  secondaryContainer: "#1D1F24",
  onSecondaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  tertiary: "#8AAEFF",
  tertiaryContainer: "#202430",
  onTertiaryContainer: "#D7E2FF",
  error: "#FF5A52",
  errorContainer: "#3D1412",
  onErrorContainer: "#FFDAD6",
  inverseSurface: "#F2F3F5",
  onInverseSurface: "#131518",
  outline: "#767C88",
  outlineVariant: VENIRE_ENERGY_SURFACES.dark.outlineHairline,
};

const ENERGY_LIGHT: SettingsScheme = {
  isDark: false,
  isEnergy: true,
  themeMode: "energy",
  surface: VENIRE_ENERGY_SURFACES.light.canvas,
  surfaceContainerLow: VENIRE_ENERGY_SURFACES.light.surfaceLow,
  surfaceBright: VENIRE_ENERGY_SURFACES.light.canvas,
  surfaceContainer: VENIRE_ENERGY_SURFACES.light.surfaceContainer,
  surfaceContainerHigh: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
  surfaceContainerHighest: VENIRE_ENERGY_SURFACES.light.neutralTonal,
  onSurface: VENIRE_ENERGY_SURFACES.light.neutralInk,
  onSurfaceVariant: "#5B606B",
  primary: VENIRE_ENERGY_SURFACES.light.neutralInk,
  onPrimary: "#FFFFFF",
  primaryContainer: VENIRE_ENERGY_SURFACES.light.neutralTonal,
  onPrimaryContainer: VENIRE_ENERGY_SURFACES.light.neutralInk,
  secondary: "#4D525D",
  secondaryContainer: "#ECEEF3",
  onSecondaryContainer: VENIRE_ENERGY_SURFACES.light.neutralInk,
  tertiary: "#2B6BE6",
  tertiaryContainer: "#EAEFF9",
  onTertiaryContainer: "#1D3566",
  error: "#BA1A1A",
  errorContainer: "#FFE5E4",
  onErrorContainer: "#5B0A07",
  inverseSurface: "#151619",
  onInverseSurface: "#F2F3F5",
  outline: "#6D737F",
  outlineVariant: VENIRE_ENERGY_SURFACES.light.outlineHairline,
};

const YOIN_DARK: SettingsScheme = {
  isDark: true,
  isEnergy: false,
  themeMode: "yoin",
  surface: VENIRE_YOIN_SURFACES.dark.canvas,
  surfaceContainerLow: VENIRE_YOIN_SURFACES.dark.surfaceLow,
  surfaceBright: "#3B383E",
  surfaceContainer: VENIRE_YOIN_SURFACES.dark.surfaceContainer,
  surfaceContainerHigh: VENIRE_YOIN_SURFACES.dark.surfaceHigh,
  surfaceContainerHighest: VENIRE_YOIN_SURFACES.dark.surfaceHighest,
  onSurface: VENIRE_YOIN_SURFACES.dark.onSurface,
  onSurfaceVariant: VENIRE_YOIN_SURFACES.dark.onSurfaceVariant,
  primary: VENIRE_YOIN_SURFACES.dark.primary,
  onPrimary: VENIRE_YOIN_SURFACES.dark.onPrimary,
  primaryContainer: VENIRE_YOIN_SURFACES.dark.primaryContainer,
  onPrimaryContainer: VENIRE_YOIN_SURFACES.dark.onPrimaryContainer,
  secondary: "#CCC2DC",
  secondaryContainer: VENIRE_YOIN_SURFACES.dark.secondaryContainer,
  onSecondaryContainer: VENIRE_YOIN_SURFACES.dark.onSecondaryContainer,
  tertiary: VENIRE_YOIN_SURFACES.dark.tertiary,
  tertiaryContainer: VENIRE_YOIN_SURFACES.dark.tertiaryContainer,
  onTertiaryContainer: "#FFD8E4",
  error: VENIRE_YOIN_SURFACES.dark.error,
  errorContainer: "#8C1D18",
  onErrorContainer: "#F9DEDC",
  inverseSurface: "#E6E1E5",
  onInverseSurface: "#313033",
  outline: "#938F99",
  outlineVariant: VENIRE_YOIN_SURFACES.dark.borderHex,
};

const YOIN_LIGHT: SettingsScheme = {
  isDark: false,
  isEnergy: false,
  themeMode: "yoin",
  surface: VENIRE_YOIN_SURFACES.light.canvas,
  surfaceContainerLow: VENIRE_YOIN_SURFACES.light.surfaceLow,
  surfaceBright: VENIRE_YOIN_SURFACES.light.canvas,
  surfaceContainer: VENIRE_YOIN_SURFACES.light.surfaceContainer,
  surfaceContainerHigh: VENIRE_YOIN_SURFACES.light.surfaceHigh,
  surfaceContainerHighest: VENIRE_YOIN_SURFACES.light.surfaceHighest,
  onSurface: VENIRE_YOIN_SURFACES.light.onSurface,
  onSurfaceVariant: VENIRE_YOIN_SURFACES.light.onSurfaceVariant,
  primary: VENIRE_YOIN_SURFACES.light.primary,
  onPrimary: VENIRE_YOIN_SURFACES.light.onPrimary,
  primaryContainer: VENIRE_YOIN_SURFACES.light.primaryContainer,
  onPrimaryContainer: VENIRE_YOIN_SURFACES.light.onPrimaryContainer,
  secondary: "#625B71",
  secondaryContainer: VENIRE_YOIN_SURFACES.light.secondaryContainer,
  onSecondaryContainer: VENIRE_YOIN_SURFACES.light.onSecondaryContainer,
  tertiary: VENIRE_YOIN_SURFACES.light.tertiary,
  tertiaryContainer: VENIRE_YOIN_SURFACES.light.tertiaryContainer,
  onTertiaryContainer: "#31111D",
  error: VENIRE_YOIN_SURFACES.light.error,
  errorContainer: "#F9DEDC",
  onErrorContainer: "#410E0B",
  inverseSurface: "#313033",
  onInverseSurface: "#F4EFF4",
  outline: "#79747E",
  outlineVariant: VENIRE_YOIN_SURFACES.light.borderHex,
};

export function getSettingsScheme(
  isDark: boolean,
  themeMode: VenireThemeMode = "calm_m3e",
): SettingsScheme {
  if (themeMode === "energy") {
    return isDark ? ENERGY_DARK : ENERGY_LIGHT;
  }
  if (themeMode === "yoin") {
    return isDark ? YOIN_DARK : YOIN_LIGHT;
  }
  return isDark ? CALM_DARK : CALM_LIGHT;
}

/** Port of `ptiloSettingsPaneBackground` in `ptilo_settings_l10n.dart:34-38`. */
export function ptiloSettingsPaneBackground(scheme: SettingsScheme): string {
  return scheme.isDark ? scheme.surface : scheme.surfaceContainerLow;
}

/** Port of `ptiloSettingsCardBackground` in `ptilo_settings_l10n.dart:42-46`. */
export function ptiloSettingsCardBackground(scheme: SettingsScheme): string {
  if (scheme.isEnergy) {
    return scheme.isDark ? "#0D0E10" : "#FFFFFF";
  }
  return scheme.isDark ? scheme.surfaceContainerHigh : scheme.surfaceBright;
}

/** Parses `#RRGGBB` or `#RRGGBBAA` into RGB channels (0-255). */
function parseHexRgb(hex: string): readonly [number, number, number] | null {
  const clean = hex.trim();
  if (!clean.startsWith("#")) return null;
  const raw = clean.slice(1);
  if (raw.length !== 6 && raw.length !== 8) return null;
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
}

/** Port of Flutter `Color.withValues(alpha: a)` emitting `#RRGGBBAA`. */
export function withAlpha(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  if (!rgb) return hex;
  return `#${toHexByte(rgb[0])}${toHexByte(rgb[1])}${toHexByte(rgb[2])}${toHexByte(clamped * 255)}`;
}

/** Port of Flutter `Color.alphaBlend(fg.withValues(alpha), bg)`. */
export function alphaBlend(fgHex: string, bgHex: string, fgAlpha: number): string {
  const fg = parseHexRgb(fgHex);
  const bg = parseHexRgb(bgHex);
  if (!fg || !bg) return bgHex;
  const a = Math.max(0, Math.min(1, fgAlpha));
  const inv = 1 - a;
  const r = fg[0] * a + bg[0] * inv;
  const g = fg[1] * a + bg[1] * inv;
  const b = fg[2] * a + bg[2] * inv;
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

export function clampNum(value: number, min: number, max: number): number {
  if (max < min) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}
