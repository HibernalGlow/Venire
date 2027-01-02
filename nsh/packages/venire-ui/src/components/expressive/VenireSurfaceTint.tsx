/**
 * Cover-derived surface tinting & dark-mode readability guardrails (`tokens.surface_tint`).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_surface_tint.dart`
 *
 * Reuses `nsh-m3@0.3.3` `M3.theme()` (`tonalSpot`) for Material You tonal derivation
 * instead of duplicating HCT/palette generation.
 */

import {
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenireResolvedColors,
} from "./expressive_theme";

/** Canonical surface-tint & contrast guardrail tokens (`tokens.surface_tint`). */
export const VENIRE_SURFACE_TINT_TOKENS = {
  /** Default fraction of the cover seed container blended into the card surface. */
  coverWashFraction: 0.30,
  /** Dark-mode lightness threshold above which containers are calmed back down (T45). */
  darkCalmContainerTriggerLightness: 0.45,
  /** Target dark-mode lightness after applying the calm guardrail (T26). */
  darkCalmContainerTargetLightness: 0.26,
  /** Minimum WCAG contrast ratio for band labels & secondary metadata (3.0:1). */
  bandLabelMinContrast: 3.0,
  /** Minimum WCAG AA contrast ratio for titles and primary body text (4.5:1). */
  textMinContrast: 4.5,
  /** Target lightness for dark-mode search keyword highlighting (T30). */
  darkSearchHighlighterLightness: 0.30,
} as const;

export interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface HslColor {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

export function parseHexRgb(hex: string): RgbColor | null {
  const raw = hex.trim().replace(/^#/, "");
  if (raw.length === 3) {
    const r = parseInt(raw[0] + raw[0], 16);
    const g = parseInt(raw[1] + raw[1], 16);
    const b = parseInt(raw[2] + raw[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  if (raw.length === 6 || raw.length === 8) {
    // CSS and `nsh-m3` 8-digit hex strings use `#RRGGBBAA` (alpha last).
    // Reading from offset 2 treated alpha (`FF`) as the blue channel, turning every
    // tinted surface and translucent badge into saturated indigo/royal blue.
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  return null;
}

function clampByte(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

export function rgbToHex(rgb: RgbColor): string {
  const h = (n: number) => clampByte(n).toString(16).padStart(2, "0");
  return `#${h(rgb.r)}${h(rgb.g)}${h(rgb.b)}`.toUpperCase();
}

export function withHexAlpha(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const a = Math.min(1, Math.max(0, alpha));
  return `rgba(${clampByte(rgb.r)},${clampByte(rgb.g)},${clampByte(rgb.b)},${a.toFixed(3)})`;
}

export function rgbToHsl(rgb: RgbColor): HslColor {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) * 0.5;
  if (d === 0) return { h: 0, s: 0, l };

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return { h: (h * 60) % 360, s, l };
}

export function hslToRgb(hsl: HslColor): RgbColor {
  const h = ((hsl.h % 360) + 360) % 360;
  const s = Math.min(1, Math.max(0, hsl.s));
  const l = Math.min(1, Math.max(0, hsl.l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c * 0.5;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  return {
    r: clampByte((r + m) * 255),
    g: clampByte((g + m) * 255),
    b: clampByte((b + m) * 255),
  };
}

export function lerpHexColor(aHex: string, bHex: string, t: number): string {
  const a = parseHexRgb(aHex);
  const b = parseHexRgb(bHex);
  if (!a) return bHex;
  if (!b) return aHex;
  const k = Math.min(1, Math.max(0, t));
  return rgbToHex({
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
  });
}

function srgbToLinear(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance (`0.0 .. 1.0`). */
export function relativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0;
  return 0.2126 * srgbToLinear(rgb.r) + 0.7152 * srgbToLinear(rgb.g) + 0.0722 * srgbToLinear(rgb.b);
}

/** WCAG 2.1 contrast ratio (`1.0 .. 21.0`). */
export function contrastRatio(aHex: string, bHex: string): number {
  const l1 = relativeLuminance(aHex);
  const l2 = relativeLuminance(bHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Calm-container guardrail for dark mode:
 * if `candidate`'s HSL lightness exceeds `0.45` (T45), pull it back to `0.26` (T26)
 * and damp saturation by `0.72` (clamped `0..0.55`).
 */
export function guardDarkCalmContainer(candidateHex: string, isDark: boolean): string {
  if (!isDark) return candidateHex;
  const rgb = parseHexRgb(candidateHex);
  if (!rgb) return candidateHex;
  const hsl = rgbToHsl(rgb);
  if (hsl.l <= VENIRE_SURFACE_TINT_TOKENS.darkCalmContainerTriggerLightness) {
    return rgbToHex(rgb);
  }
  return rgbToHex(
    hslToRgb({
      h: hsl.h,
      s: Math.min(0.55, Math.max(0, hsl.s * 0.72)),
      l: VENIRE_SURFACE_TINT_TOKENS.darkCalmContainerTargetLightness,
    }),
  );
}

/** Dark-mode search keyword highlighter color (T30 calm highlight). */
export function darkSearchHighlighter(scheme: Pick<VenireResolvedColors, "surface" | "primary">): string {
  const base = lerpHexColor(scheme.surface, scheme.primary, 0.35);
  const rgb = parseHexRgb(base);
  if (!rgb) return base;
  const hsl = rgbToHsl(rgb);
  return rgbToHex(
    hslToRgb({
      h: hsl.h,
      s: hsl.s,
      l: VENIRE_SURFACE_TINT_TOKENS.darkSearchHighlighterLightness,
    }),
  );
}

export interface ContrastInkOptions {
  readonly darkInk?: string;
  readonly lightInk?: string;
}

/**
 * Pure non-component fallback ink anchors used only when `ensureMinContrast()`
 * is called without explicit `ContrastInkOptions`. Dynamic callers such as
 * `deriveCoverTintedSurface()` pass `baseScheme.onSurface` / `surfaceContainerLowest`.
 */
const DEFAULT_DARK_INK = "#121417";
const DEFAULT_LIGHT_INK = "#F6F8FA";

/** Adjusts `foreground` across 12 steps toward dark/light ink until `minContrast` is satisfied. */
export function ensureMinContrast(
  foregroundHex: string,
  backgroundHex: string,
  minContrast: number,
  options?: ContrastInkOptions,
): string {
  if (contrastRatio(foregroundHex, backgroundHex) >= minContrast) {
    return foregroundHex;
  }
  const bgLum = relativeLuminance(backgroundHex);
  const target =
    bgLum > 0.45
      ? (options?.darkInk ?? DEFAULT_DARK_INK)
      : (options?.lightInk ?? DEFAULT_LIGHT_INK);
  for (let step = 1; step <= 12; step++) {
    const candidate = lerpHexColor(foregroundHex, target, step / 12);
    if (contrastRatio(candidate, backgroundHex) >= minContrast) {
      return candidate;
    }
  }
  return target;
}

function resolveThemeInkPair(
  scheme: Pick<VenireResolvedColors, "onSurface" | "surfaceContainerLowest">,
): ContrastInkOptions {
  const onLum = relativeLuminance(scheme.onSurface);
  const surfaceLum = relativeLuminance(scheme.surfaceContainerLowest);
  return onLum >= surfaceLum
    ? { darkInk: scheme.surfaceContainerLowest, lightInk: scheme.onSurface }
    : { darkInk: scheme.onSurface, lightInk: scheme.surfaceContainerLowest };
}

export interface VenireTintedSurfacePalette {
  readonly surface: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly borderColor: string;
  readonly rankBadgeBackground: string;
  readonly rankBadgeForeground: string;
  readonly bandLabelColor: string;
}

export interface DeriveCoverTintedSurfaceInput {
  readonly baseScheme: VenireResolvedColors;
  readonly coverSeed: string;
  readonly isDark: boolean;
  readonly washFraction?: number;
  /** When true (EnergyUI), skip cover hue mixing and return neutral grayscale chrome. */
  readonly isEnergy?: boolean;
}

/**
 * Derives a contrast-safe Bento card palette from a cover seed color and the active theme.
 * Delegates tonal seed expansion to `nsh-m3@0.3.3` `M3.theme({ scheme: "tonalSpot" })`.
 */
export function deriveCoverTintedSurface(
  input: DeriveCoverTintedSurfaceInput,
): VenireTintedSurfacePalette {
  const { baseScheme, coverSeed, isDark } = input;
  if (input.isEnergy) {
    const surface = baseScheme.surfaceContainerLow;
    const themeInks = resolveThemeInkPair(baseScheme);
    const onSurface = ensureMinContrast(
      baseScheme.onSurface,
      surface,
      VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
      themeInks,
    );
    const onSurfaceVariant = ensureMinContrast(
      baseScheme.onSurfaceVariant,
      surface,
      VENIRE_SURFACE_TINT_TOKENS.bandLabelMinContrast,
      themeInks,
    );
    const rankBadgeBackground = baseScheme.surfaceContainerHighest;
    const rankBadgeForeground = ensureMinContrast(
      baseScheme.onSurface,
      rankBadgeBackground,
      VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
      themeInks,
    );
    return {
      surface,
      onSurface,
      onSurfaceVariant,
      borderColor: withHexAlpha(baseScheme.outlineVariant, isDark ? 0.42 : 0.55),
      rankBadgeBackground,
      rankBadgeForeground,
      bandLabelColor: onSurfaceVariant,
    };
  }
  const appearance = isDark ? "dark" : "light";
  // tonalSpot amplifies the residual hue of near-neutral / very dark seeds into
  // saturated indigo (e.g. #1E2024 -> #221E67), breaking the active dynamic theme.
  // Fall back to the theme's chromatic primary for such seeds.
  const parsedSeed = parseHexRgb(coverSeed);
  const seedHsl = parsedSeed ? rgbToHsl(parsedSeed) : null;
  const rawEffectiveSeed =
    !seedHsl || seedHsl.s < 0.12 || seedHsl.l < 0.25 ? baseScheme.primary : coverSeed;
  const parsedEffectiveSeed = parseHexRgb(rawEffectiveSeed);
  const effectiveSeed = parsedEffectiveSeed ? rgbToHex(parsedEffectiveSeed) : rawEffectiveSeed;
  const coverTheme = resolveVenireM3ThemeSafe({ seed: effectiveSeed, scheme: "tonalSpot" });
  const coverScheme = resolveVenireThemeColors(coverTheme, appearance);
  const themeInks = resolveThemeInkPair(baseScheme);

  const rawWashTarget = isDark
    ? guardDarkCalmContainer(coverScheme.primaryContainer, true)
    : coverScheme.primaryContainer;

  const clampedFraction = Math.min(
    1,
    Math.max(0, input.washFraction ?? VENIRE_SURFACE_TINT_TOKENS.coverWashFraction),
  );
  let surface = lerpHexColor(baseScheme.surfaceContainerLow, rawWashTarget, clampedFraction);
  surface = guardDarkCalmContainer(surface, isDark);

  const onSurface = ensureMinContrast(
    coverScheme.onPrimaryContainer,
    surface,
    VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
    themeInks,
  );

  const onSurfaceVariant = ensureMinContrast(
    lerpHexColor(onSurface, surface, 0.25),
    surface,
    VENIRE_SURFACE_TINT_TOKENS.bandLabelMinContrast,
    themeInks,
  );

  const rankBadgeBackground = isDark ? coverScheme.primary : coverScheme.primaryContainer;
  const rankBadgeForeground = ensureMinContrast(
    isDark ? coverScheme.onPrimary : coverScheme.onPrimaryContainer,
    rankBadgeBackground,
    VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
    themeInks,
  );

  const bandLabelColor = ensureMinContrast(
    coverScheme.primary,
    surface,
    VENIRE_SURFACE_TINT_TOKENS.bandLabelMinContrast,
    themeInks,
  );

  const borderColor = withHexAlpha(coverScheme.outlineVariant, isDark ? 0.42 : 0.55);

  return {
    surface,
    onSurface,
    onSurfaceVariant,
    borderColor,
    rankBadgeBackground,
    rankBadgeForeground,
    bandLabelColor,
  };
}
