/**
 * Zero-import Yoin-style (`SPEC_2025`) dynamic color role generator.
 *
 * Ports the aesthetic DNA of `ref/Yoin`'s `ExpressiveRoles.kt` (MCU
 * `SchemeExpressive` SPEC_2025) into pure perceptual Oklab/OKLCH math so ANY
 * site or custom seed color produces a complete, harmonious role palette
 * without requiring JVM/Kotlin at runtime or introducing `nsh-m3` SPEC_2021's
 * +120° hue jump.
 *
 * - Default Yoin violet (`#6750A4`) returns the exact `ExpressiveRoles.argbRoles`
 *   values dumped from `ref/Yoin`.
 * - Achromatic / near-black seeds (e.g. X `#111111`) generate crisp graphite,
 *   silver, and pure-OLED dark surfaces with zero muddy hue cast.
 * - Chromatic seeds (e.g. Pixiv `#5D7A44`, Telegram `#229ED9`, Rossi `#B3261E`)
 *   generate tinted room surfaces, luminous dark-mode accents, pastel containers,
 *   and subtly shifted analogous/complementary secondary & tertiary accents.
 */

export interface DualHexRole {
  readonly light: string;
  readonly dark: string;
}

export interface GeneratedYoinColorRoles {
  readonly primary: DualHexRole;
  readonly onPrimary: DualHexRole;
  readonly primaryContainer: DualHexRole;
  readonly onPrimaryContainer: DualHexRole;
  readonly secondary: DualHexRole;
  readonly onSecondary: DualHexRole;
  readonly secondaryContainer: DualHexRole;
  readonly onSecondaryContainer: DualHexRole;
  readonly tertiary: DualHexRole;
  readonly onTertiary: DualHexRole;
  readonly tertiaryContainer: DualHexRole;
  readonly onTertiaryContainer: DualHexRole;
  readonly background: DualHexRole;
  readonly onBackground: DualHexRole;
  readonly surface: DualHexRole;
  readonly onSurface: DualHexRole;
  readonly surfaceDim: DualHexRole;
  readonly surfaceBright: DualHexRole;
  readonly surfaceContainerLowest: DualHexRole;
  readonly surfaceContainerLow: DualHexRole;
  readonly surfaceContainer: DualHexRole;
  readonly surfaceContainerHigh: DualHexRole;
  readonly surfaceContainerHighest: DualHexRole;
  readonly surfaceVariant: DualHexRole;
  readonly onSurfaceVariant: DualHexRole;
  readonly surfaceTint: DualHexRole;
  readonly inversePrimary: DualHexRole;
  readonly outline: DualHexRole;
  readonly outlineVariant: DualHexRole;
  readonly error: DualHexRole;
  readonly onError: DualHexRole;
  readonly errorContainer: DualHexRole;
  readonly onErrorContainer: DualHexRole;
  readonly inverseSurface: DualHexRole;
  readonly inverseOnSurface: DualHexRole;
  readonly scrim: DualHexRole;
}

/** Exact `ExpressiveRoles.argbRoles(0xFF6750A4, isDark)` role pairs (`SPEC_2025`). */
export const YOIN_DEFAULT_VIOLET_SEED = "#6750A4" as const;

export const YOIN_SPEC2025_VIOLET_ROLES: GeneratedYoinColorRoles = {
  primary: { light: "#6850A5", dark: "#D4C3FF" },
  onPrimary: { light: "#FDF7FF", dark: "#4A3A72" },
  primaryContainer: { light: "#CAB6FF", dark: "#C7B4F5" },
  onPrimaryContainer: { light: "#442C7F", dark: "#403168" },
  secondary: { light: "#4D6645", dark: "#BBCBB2" },
  onSecondary: { light: "#EBFFE0", dark: "#364431" },
  secondaryContainer: { light: "#D3F1C7", dark: "#1C2918" },
  onSecondaryContainer: { light: "#435B3C", dark: "#98A990" },
  tertiary: { light: "#376B21", dark: "#EDFFDF" },
  onTertiary: { light: "#ECFFDC", dark: "#376B21" },
  tertiaryContainer: { light: "#C2FFA2", dark: "#BFFCA0" },
  onTertiaryContainer: { light: "#31641B", dark: "#2F6219" },
  background: { light: "#FFF7FF", dark: "#120B1A" },
  onBackground: { light: "#3D2A51", dark: "#F1DFFF" },
  surface: { light: "#FFF7FF", dark: "#120B1A" },
  onSurface: { light: "#3D2A51", dark: "#F1DFFF" },
  surfaceDim: { light: "#E9D1FF", dark: "#120B1A" },
  surfaceBright: { light: "#FFF7FF", dark: "#342545" },
  surfaceContainerLowest: { light: "#FFFFFF", dark: "#000000" },
  surfaceContainerLow: { light: "#FBF0FF", dark: "#181021" },
  surfaceContainer: { light: "#F7E9FF", dark: "#1F152A" },
  surfaceContainerHigh: { light: "#F3E2FF", dark: "#261A33" },
  surfaceContainerHighest: { light: "#EFDBFF", dark: "#2D203C" },
  surfaceVariant: { light: "#EFDBFF", dark: "#2D203C" },
  onSurfaceVariant: { light: "#6B5681", dark: "#B7A4C7" },
  surfaceTint: { light: "#6850A5", dark: "#D4C3FF" },
  inversePrimary: { light: "#CAB6FF", dark: "#6850A5" },
  outline: { light: "#88729E", dark: "#7F6F90" },
  outlineVariant: { light: "#C1A8D8", dark: "#504260" },
  error: { light: "#AC3149", dark: "#FD6F85" },
  onError: { light: "#FFF7F7", dark: "#490013" },
  errorContainer: { light: "#F76A80", dark: "#8A1632" },
  onErrorContainer: { light: "#68001F", dark: "#FF97A3" },
  inverseSurface: { light: "#130A1E", dark: "#FFF7FF" },
  inverseOnSurface: { light: "#A697B2", dark: "#5B5163" },
  scrim: { light: "#000000", dark: "#000000" },
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function normalizeHex6(raw: string | null | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{8}$/.test(trimmed)) return trimmed.slice(0, 7).toUpperCase();
  return YOIN_DEFAULT_VIOLET_SEED;
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const x = clamp01(c);
  return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

function hexToOklch(hex6: string): readonly [number, number, number] {
  const r = srgbToLinear(Number.parseInt(hex6.slice(1, 3), 16) / 255);
  const g = srgbToLinear(Number.parseInt(hex6.slice(3, 5), 16) / 255);
  const b = srgbToLinear(Number.parseInt(hex6.slice(5, 7), 16) / 255);
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.hypot(a, b_);
  const H = ((Math.atan2(b_, a) * 180) / Math.PI + 360) % 360;
  return [L, C, H];
}

function oklchToHex(L: number, C: number, H: number): string {
  const hRad = (((H % 360) + 360) % 360) * (Math.PI / 180);
  const ll = clamp01(L);
  let hi = Math.max(0, C);
  let lo = 0;
  const toLinearRgb = (chroma: number): readonly [number, number, number] => {
    const a = Math.cos(hRad) * chroma;
    const b = Math.sin(hRad) * chroma;
    const l_ = ll + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = ll - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = ll - 0.0894841775 * a - 1.291485548 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  };
  let rgb = toLinearRgb(hi);
  const inGamut = (v: readonly [number, number, number]) =>
    v[0] >= 0 && v[0] <= 1 && v[1] >= 0 && v[1] <= 1 && v[2] >= 0 && v[2] <= 1;
  if (!inGamut(rgb)) {
    for (let i = 0; i < 12; i += 1) {
      const mid = (lo + hi) * 0.5;
      const cand = toLinearRgb(mid);
      if (inGamut(cand)) {
        lo = mid;
        rgb = cand;
      } else {
        hi = mid;
      }
    }
  }
  const toByte = (v: number) =>
    Math.round(clamp01(linearToSrgb(v)) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}

function relativeLuminance(hex6: string): number {
  const r = srgbToLinear(Number.parseInt(hex6.slice(1, 3), 16) / 255);
  const g = srgbToLinear(Number.parseInt(hex6.slice(3, 5), 16) / 255);
  const b = srgbToLinear(Number.parseInt(hex6.slice(5, 7), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function pickOn(bg: string, darkCandidate: string, lightCandidate: string): string {
  return contrastRatio(lightCandidate, bg) >= contrastRatio(darkCandidate, bg)
    ? lightCandidate
    : darkCandidate;
}

/**
 * Generates a full Yoin (`SPEC_2025`) style role palette for any seed color.
 */
export function generateYoinColorRoles(rawSeed: string): GeneratedYoinColorRoles {
  const seed = normalizeHex6(rawSeed);
  if (seed === YOIN_DEFAULT_VIOLET_SEED) {
    return YOIN_SPEC2025_VIOLET_ROLES;
  }

  const [, rawC, rawH] = hexToOklch(seed);
  const isNeutral = rawC < 0.032;

  if (isNeutral) {
    // Crisp monochrome Yoin-style palette for X / black seeds (zero hue drift).
    const h = 255;
    const tc = 0.004;
    return {
      primary: { light: "#14161A", dark: "#E6E8ED" },
      onPrimary: { light: "#FFFFFF", dark: "#16181D" },
      primaryContainer: { light: "#E3E5EA", dark: "#D1D5DC" },
      onPrimaryContainer: { light: "#1C1F26", dark: "#1B1E24" },
      secondary: { light: "#4B505B", dark: "#BFC4CE" },
      onSecondary: { light: "#F7F8FA", dark: "#22252B" },
      secondaryContainer: { light: "#E7E9EE", dark: "#1F2227" },
      onSecondaryContainer: { light: "#383C45", dark: "#AEB3BD" },
      tertiary: { light: "#343942", dark: "#EEF0F4" },
      onTertiary: { light: "#F7F8FA", dark: "#23272F" },
      tertiaryContainer: { light: "#DDE1E8", dark: "#D7DCE4" },
      onTertiaryContainer: { light: "#1F232A", dark: "#22262E" },
      background: { light: "#FAFAFC", dark: "#0E0F12" },
      onBackground: { light: "#181A1F", dark: "#EDEFF3" },
      surface: { light: "#FAFAFC", dark: "#0E0F12" },
      onSurface: { light: "#181A1F", dark: "#EDEFF3" },
      surfaceDim: { light: "#E1E3E8", dark: "#0E0F12" },
      surfaceBright: { light: "#FFFFFF", dark: oklchToHex(0.28, tc, h) },
      surfaceContainerLowest: { light: "#FFFFFF", dark: "#000000" },
      surfaceContainerLow: { light: "#F4F5F8", dark: "#14161A" },
      surfaceContainer: { light: "#ECEEF2", dark: "#1A1C21" },
      surfaceContainerHigh: { light: "#E5E7EC", dark: "#21242A" },
      surfaceContainerHighest: { light: "#DDE0E6", dark: "#282B33" },
      surfaceVariant: { light: "#DDE0E6", dark: "#282B33" },
      onSurfaceVariant: { light: "#575D68", dark: "#A8AEB8" },
      surfaceTint: { light: "#14161A", dark: "#E6E8ED" },
      inversePrimary: { light: "#E3E5EA", dark: "#14161A" },
      outline: { light: "#777E8B", dark: "#707682" },
      outlineVariant: { light: "#C6CBD4", dark: "#41454E" },
      error: { light: "#AC3149", dark: "#FD6F85" },
      onError: { light: "#FFF7F7", dark: "#490013" },
      errorContainer: { light: "#F76A80", dark: "#8A1632" },
      onErrorContainer: { light: "#68001F", dark: "#FF97A3" },
      inverseSurface: { light: "#14161A", dark: "#F5F6F8" },
      inverseOnSurface: { light: "#B7BDC7", dark: "#4A4E57" },
      scrim: { light: "#000000", dark: "#000000" },
    };
  }

  // Chromatic Yoin-style expressive derivation:
  // - Primary preserves exact seed hue with calibrated expressive lightness.
  // - Secondary drifts subtly (+36° muted companion).
  // - Tertiary shifts playfully (+58° bright fresh accent for aurora & pills).
  const pH = rawH;
  const pC = Math.min(0.18, Math.max(0.085, rawC));
  const sH = (rawH + 36) % 360;
  const sC = Math.min(0.072, Math.max(0.032, rawC * 0.42));
  const tH = (rawH + 58) % 360;
  const tC = Math.min(0.155, Math.max(0.08, rawC * 0.88));
  const nC = Math.min(0.038, Math.max(0.016, rawC * 0.22));

  const lightPrimary = oklchToHex(0.47, pC, pH);
  const darkPrimary = oklchToHex(0.84, pC * 0.62, pH);
  const lightPC = oklchToHex(0.82, pC * 0.56, pH);
  const darkPC = oklchToHex(0.79, pC * 0.58, pH);

  const lightSecondary = oklchToHex(0.46, sC, sH);
  const darkSecondary = oklchToHex(0.81, sC * 0.66, sH);
  const lightSC = oklchToHex(0.91, sC * 0.55, sH);
  const darkSC = oklchToHex(0.24, sC * 0.62, sH);

  const lightTertiary = oklchToHex(0.46, tC * 0.9, tH);
  const darkTertiary = oklchToHex(0.94, tC * 0.36, tH);
  const lightTC = oklchToHex(0.89, tC * 0.68, tH);
  const darkTC = oklchToHex(0.88, tC * 0.66, tH);

  const lightInk = oklchToHex(0.30, nC * 1.65, pH);
  const darkInk = oklchToHex(0.92, nC * 1.35, pH);
  const lightMutedInk = oklchToHex(0.47, nC * 1.45, pH);
  const darkMutedInk = oklchToHex(0.74, nC * 1.25, pH);

  return {
    primary: { light: lightPrimary, dark: darkPrimary },
    onPrimary: {
      light: pickOn(lightPrimary, lightInk, oklchToHex(0.985, nC * 0.35, pH)),
      dark: pickOn(darkPrimary, oklchToHex(0.35, pC * 0.6, pH), "#FFFFFF"),
    },
    primaryContainer: { light: lightPC, dark: darkPC },
    onPrimaryContainer: {
      light: pickOn(lightPC, oklchToHex(0.32, pC * 0.72, pH), "#FFFFFF"),
      dark: pickOn(darkPC, oklchToHex(0.31, pC * 0.68, pH), "#FFFFFF"),
    },
    secondary: { light: lightSecondary, dark: darkSecondary },
    onSecondary: {
      light: pickOn(lightSecondary, lightInk, oklchToHex(0.98, sC * 0.35, sH)),
      dark: pickOn(darkSecondary, oklchToHex(0.32, sC * 0.62, sH), "#FFFFFF"),
    },
    secondaryContainer: { light: lightSC, dark: darkSC },
    onSecondaryContainer: {
      light: pickOn(lightSC, oklchToHex(0.39, sC * 0.75, sH), "#FFFFFF"),
      dark: pickOn(darkSC, "#111111", oklchToHex(0.72, sC * 0.65, sH)),
    },
    tertiary: { light: lightTertiary, dark: darkTertiary },
    onTertiary: {
      light: pickOn(lightTertiary, lightInk, oklchToHex(0.985, tC * 0.25, tH)),
      dark: pickOn(darkTertiary, oklchToHex(0.42, tC * 0.85, tH), "#FFFFFF"),
    },
    tertiaryContainer: { light: lightTC, dark: darkTC },
    onTertiaryContainer: {
      light: pickOn(lightTC, oklchToHex(0.38, tC * 0.82, tH), "#FFFFFF"),
      dark: pickOn(darkTC, oklchToHex(0.38, tC * 0.82, tH), "#FFFFFF"),
    },
    background: {
      light: oklchToHex(0.982, nC * 0.55, pH),
      dark: oklchToHex(0.155, nC * 1.15, pH),
    },
    onBackground: { light: lightInk, dark: darkInk },
    surface: {
      light: oklchToHex(0.982, nC * 0.55, pH),
      dark: oklchToHex(0.155, nC * 1.15, pH),
    },
    onSurface: { light: lightInk, dark: darkInk },
    surfaceDim: {
      light: oklchToHex(0.89, nC * 1.35, pH),
      dark: oklchToHex(0.155, nC * 1.15, pH),
    },
    surfaceBright: {
      light: oklchToHex(0.986, nC * 0.45, pH),
      dark: oklchToHex(0.285, nC * 1.45, pH),
    },
    surfaceContainerLowest: { light: "#FFFFFF", dark: "#000000" },
    surfaceContainerLow: {
      light: oklchToHex(0.966, nC * 0.72, pH),
      dark: oklchToHex(0.185, nC * 1.25, pH),
    },
    surfaceContainer: {
      light: oklchToHex(0.946, nC * 0.9, pH),
      dark: oklchToHex(0.215, nC * 1.32, pH),
    },
    surfaceContainerHigh: {
      light: oklchToHex(0.928, nC * 1.05, pH),
      dark: oklchToHex(0.245, nC * 1.38, pH),
    },
    surfaceContainerHighest: {
      light: oklchToHex(0.91, nC * 1.2, pH),
      dark: oklchToHex(0.275, nC * 1.45, pH),
    },
    surfaceVariant: {
      light: oklchToHex(0.91, nC * 1.2, pH),
      dark: oklchToHex(0.275, nC * 1.45, pH),
    },
    onSurfaceVariant: { light: lightMutedInk, dark: darkMutedInk },
    surfaceTint: { light: lightPrimary, dark: darkPrimary },
    inversePrimary: { light: lightPC, dark: lightPrimary },
    outline: {
      light: oklchToHex(0.58, nC * 1.3, pH),
      dark: oklchToHex(0.54, nC * 1.05, pH),
    },
    outlineVariant: {
      light: oklchToHex(0.76, nC * 1.2, pH),
      dark: oklchToHex(0.37, nC * 1.1, pH),
    },
    error: { light: "#AC3149", dark: "#FD6F85" },
    onError: { light: "#FFF7F7", dark: "#490013" },
    errorContainer: { light: "#F76A80", dark: "#8A1632" },
    onErrorContainer: { light: "#68001F", dark: "#FF97A3" },
    inverseSurface: {
      light: oklchToHex(0.155, nC * 1.25, pH),
      dark: oklchToHex(0.98, nC * 0.5, pH),
    },
    inverseOnSurface: {
      light: oklchToHex(0.68, nC * 0.85, pH),
      dark: oklchToHex(0.42, nC * 0.75, pH),
    },
    scrim: { light: "#000000", dark: "#000000" },
  };
}
