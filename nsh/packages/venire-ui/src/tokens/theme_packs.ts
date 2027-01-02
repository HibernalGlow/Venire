/**
 * Zero-import pure TypeScript theme-pack contract shared across Venire NSH and
 * native Node unit tests (`node --experimental-strip-types --test`).
 *
 * Mirrors `core/venire_state_core/src/domain/theme_pack.rs` 1:1.
 * Keep this file strictly zero-import so Node native strip-types can import it directly.
 */

export const EXPRESSIVE_THEME_PACK_ID = "material_3_expressive" as const;
export const ENERGY_THEME_PACK_ID = "venire_energy" as const;
export const YOIN_THEME_PACK_ID = "yoin_expressive" as const;

export type VenireBuiltinThemePackId =
  | typeof EXPRESSIVE_THEME_PACK_ID
  | typeof ENERGY_THEME_PACK_ID
  | typeof YOIN_THEME_PACK_ID;

export type VenireThemeUiMode = "calm_m3e" | "energy" | "yoin";

export type VenireThemeSeedSource =
  | "customSeedColor"
  | "preset"
  | "systemAccent"
  | "ptiloSage"
  | "packDefault";

export interface VenireThemePackCapabilitySpec {
  readonly schemeVariant: "tonalSpot" | "expressive";
  readonly defaultSeed: string;
  readonly acceptsDynamicColor: boolean;
  readonly acceptsCustomSeed: boolean;
  readonly neutralRestingChrome: boolean;
  readonly usesOpticalShaders: boolean;
  readonly supportsMultiHueNav: boolean;
  readonly usesTintedRooms: boolean;
  readonly supportsEntityBackdrops: boolean;
  readonly supportsAmbientAurora: boolean;
  readonly supportsActionGlow: boolean;
  readonly supportsAmoledBlack: boolean;
}

export interface VenireThemePackTokenSpec {
  readonly roomGap: number;
  readonly roomRadius: number;
  readonly roomTopTintAlpha: number;
  readonly listGroupOuter: number;
  readonly listGroupInner: number;
  readonly listGroupGap: number;
  readonly navItemRadius: number;
  readonly chipRadius: number;
  readonly hoverAlpha: number;
  readonly pressAlpha: number;
}

export interface VenireThemePackSpec {
  readonly pack: VenireBuiltinThemePackId;
  readonly uiMode: VenireThemeUiMode;
  readonly displayName: string;
  readonly shortLabel: string;
  readonly capabilities: VenireThemePackCapabilitySpec;
  readonly tokens: VenireThemePackTokenSpec;
}

export interface VenireThemePackSnapshot {
  readonly schemaVersion: 1;
  readonly pack: VenireBuiltinThemePackId;
  readonly uiMode: VenireThemeUiMode;
  readonly capabilities: VenireThemePackCapabilitySpec;
  readonly tokens: VenireThemePackTokenSpec;
}

export interface VenireShellRoomColorInput {
  readonly surfaceContainer?: string;
  readonly surfaceContainerLow?: string;
  readonly surfaceContainerLowest?: string;
  readonly surface?: string;
  readonly primaryContainer?: string;
}

export interface VenireShellRoomsSpec {
  readonly enabled: boolean;
  readonly roomGap: number;
  readonly roomRadius: number;
  readonly windowBg: string;
  readonly roomBg: string;
  readonly sidebarRoomBg: string;
  readonly roomTopTint: string;
  readonly roomBackgroundImage?: string;
}

export interface VenireResolvedSeedSpec {
  readonly seed: string;
  readonly source: VenireThemeSeedSource;
  readonly preset: string;
}

export const VENIRE_THEME_PACK_SPECS: Readonly<
  Record<VenireBuiltinThemePackId, VenireThemePackSpec>
> = {
  [EXPRESSIVE_THEME_PACK_ID]: {
    pack: EXPRESSIVE_THEME_PACK_ID,
    uiMode: "calm_m3e",
    displayName: "Material 3 Expressive",
    shortLabel: "M3E",
    capabilities: {
      schemeVariant: "tonalSpot",
      defaultSeed: "#5D7A44",
      acceptsDynamicColor: true,
      acceptsCustomSeed: true,
      neutralRestingChrome: false,
      usesOpticalShaders: false,
      supportsMultiHueNav: false,
      usesTintedRooms: false,
      supportsEntityBackdrops: true,
      supportsAmbientAurora: false,
      supportsActionGlow: true,
      supportsAmoledBlack: true,
    },
    tokens: {
      roomGap: 0,
      roomRadius: 0,
      roomTopTintAlpha: 0,
      listGroupOuter: 16,
      listGroupInner: 4,
      listGroupGap: 2,
      navItemRadius: 10,
      chipRadius: 999,
      hoverAlpha: 0.08,
      pressAlpha: 0.12,
    },
  },
  [ENERGY_THEME_PACK_ID]: {
    pack: ENERGY_THEME_PACK_ID,
    uiMode: "energy",
    displayName: "Venire EnergyUI",
    shortLabel: "EnergyUI",
    capabilities: {
      schemeVariant: "tonalSpot",
      defaultSeed: "#3186FF",
      acceptsDynamicColor: false,
      acceptsCustomSeed: false,
      neutralRestingChrome: true,
      usesOpticalShaders: true,
      supportsMultiHueNav: true,
      usesTintedRooms: false,
      supportsEntityBackdrops: false,
      supportsAmbientAurora: false,
      supportsActionGlow: false,
      supportsAmoledBlack: true,
    },
    tokens: {
      roomGap: 0,
      roomRadius: 0,
      roomTopTintAlpha: 0,
      listGroupOuter: 16,
      listGroupInner: 4,
      listGroupGap: 2,
      navItemRadius: 14,
      chipRadius: 999,
      hoverAlpha: 0.08,
      pressAlpha: 0.12,
    },
  },
  [YOIN_THEME_PACK_ID]: {
    pack: YOIN_THEME_PACK_ID,
    uiMode: "yoin",
    displayName: "Yoin 余韵",
    shortLabel: "Yoin",
    capabilities: {
      schemeVariant: "expressive",
      defaultSeed: "#6750A4",
      acceptsDynamicColor: true,
      acceptsCustomSeed: true,
      neutralRestingChrome: false,
      usesOpticalShaders: true,
      supportsMultiHueNav: false,
      usesTintedRooms: true,
      supportsEntityBackdrops: true,
      supportsAmbientAurora: true,
      supportsActionGlow: true,
      supportsAmoledBlack: true,
    },
    tokens: {
      roomGap: 8,
      roomRadius: 28,
      roomTopTintAlpha: 0.42,
      listGroupOuter: 20,
      listGroupInner: 4,
      listGroupGap: 2,
      navItemRadius: 999,
      chipRadius: 999,
      hoverAlpha: 0.08,
      pressAlpha: 0.12,
    },
  },
} as const;

export const VENIRE_YOIN_SHAPES_SCALE = {
  none: 0,
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  largeIncreased: 20,
  extraLarge: 28,
  extraLargeIncreased: 32,
  extraExtraLarge: 48,
  full: 999,
  curve: "continuous" as const,
} as const;

export const VENIRE_SHELL_LEGACY_SURFACES = {
  dark: { window: "#000000", content: "#0D0E10" },
  light: { window: "#FFFFFF", content: "#F7F8FA" },
} as const;

const PRESET_SEEDS: Readonly<Record<string, string>> = {
  ptiloSage: "#5D7A44",
  fuyunjian: "#4F6D7A",
  rossiCrimson: "#B3261E",
  emeraldMist: "#2E6F5E",
  sakuraClay: "#9C4146",
  indigoNight: "#3E5BA9",
  energy: "#3186FF",
};

function normalizePackHex(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  return null;
}

/** Parses `#RRGGBB` or `#RRGGBBAA` (as emitted by `nsh-m3 0.4.3` cssVars) into `#RRGGBB`. */
function parseHex6(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{8}$/.test(trimmed)) return trimmed.slice(0, 7).toUpperCase();
  return null;
}

function srgbChannelToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308
    ? clamped * 12.92
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

function hexToLinearRgb(hex6: string): readonly [number, number, number] {
  const r = Number.parseInt(hex6.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex6.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex6.slice(5, 7), 16) / 255;
  return [srgbChannelToLinear(r), srgbChannelToLinear(g), srgbChannelToLinear(b)];
}

function linearRgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number): string =>
    Math.round(Math.max(0, Math.min(1, linearChannelToSrgb(v))) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function linearRgbToOklab(r: number, g: number, b: number): readonly [number, number, number] {
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return [
    0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  ];
}

function oklabToLinearRgb(L: number, a: number, b: number): readonly [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/**
 * Interpolates between two `#RRGGBB` / `#RRGGBBAA` colors in Oklab space
 * (matching Compose's `androidx.compose.ui.graphics.lerp`).
 */
export function lerpOklabHexColor(fromHex: string, toHex: string, t: number): string {
  const ha = parseHex6(fromHex);
  const hb = parseHex6(toHex);
  if (!ha || !hb) return ha ?? hb ?? fromHex;
  const k = Math.max(0, Math.min(1, t));
  if (k <= 0) return ha;
  if (k >= 1) return hb;
  const [ar, ag, ab] = hexToLinearRgb(ha);
  const [br, bg, bb] = hexToLinearRgb(hb);
  const [aL, aa, aB] = linearRgbToOklab(ar, ag, ab);
  const [bL, ba, bB] = linearRgbToOklab(br, bg, bb);
  const [r, g, b] = oklabToLinearRgb(
    aL + (bL - aL) * k,
    aa + (ba - aa) * k,
    aB + (bB - aB) * k,
  );
  return linearRgbToHex(r, g, b);
}

function hexToHsl(hex6: string): [number, number, number] {
  const r = Number.parseInt(hex6.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex6.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex6.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const clamp = (v: number): number => Math.max(0, Math.min(1, v));
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s);
  const ll = clamp(l);
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const m = ll - 0.5 * c;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const sector = Math.min(5, Math.max(0, Math.floor(hh / 60)));
  let r = 0;
  let g = 0;
  let b = 0;
  if (sector === 0) [r, g, b] = [c + m, x + m, m];
  else if (sector === 1) [r, g, b] = [x + m, c + m, m];
  else if (sector === 2) [r, g, b] = [m, c + m, x + m];
  else if (sector === 3) [r, g, b] = [m, x + m, c + m];
  else if (sector === 4) [r, g, b] = [x + m, m, c + m];
  else [r, g, b] = [c + m, m, x + m];
  const toByte = (v: number): string =>
    Math.round(clamp(v) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

/**
 * Ports `BackdropArtwork.kt` (`toneBackdropBase` + `toneBackdropAccent`) so
 * shaped entity backdrops harmonize across Yoin, M3E, and future themes.
 */
export function toneBackdropColors(seedHex: string): {
  readonly base: string;
  readonly accent: string;
} {
  const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
  const hex = parseHex6(seedHex) ?? "#6750A4";
  const [bh, bs0, bl0] = hexToHsl(hex);
  const bs = clamp(bs0 * 0.82, 0.18, 0.78);
  const bl = clamp(bl0 * 0.72 + 0.12, 0.24, 0.62);
  const base = hslToHex(bh, bs, bl);
  const [ah, as0, al0] = [bh, bs, clamp(bl + 0.18, 0, 1)];
  const accent = hslToHex(ah, clamp(as0 * 1.08, 0.24, 0.92), clamp(al0 + 0.14, 0.36, 0.82));
  return { base, accent };
}

/** Linearly interpolates between two `#RRGGBB` or `#RRGGBBAA` colors, clamping `t` to `[0, 1]`. */
export function lerpPackHexColor(a: string, b: string, t: number): string {
  const ha = parseHex6(a);
  const hb = parseHex6(b);
  if (!ha || !hb) return ha ?? hb ?? a;
  const k = Math.max(0, Math.min(1, t));
  const lerpByte = (offset: number): string => {
    const va = Number.parseInt(ha.slice(offset, offset + 2), 16);
    const vb = Number.parseInt(hb.slice(offset, offset + 2), 16);
    return Math.round(va + (vb - va) * k)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  };
  return `#${lerpByte(1)}${lerpByte(3)}${lerpByte(5)}`;
}

export function parseVenireThemePackId(raw?: string | null): VenireBuiltinThemePackId {
  const normalized = (raw ?? "").trim().toLowerCase();
  switch (normalized) {
    case "yoin":
    case "yoin_expressive":
    case "tinted_rooms":
      return YOIN_THEME_PACK_ID;
    case "energy":
    case "venire_energy":
      return ENERGY_THEME_PACK_ID;
    case "material_3_expressive":
    case "calm_m3e":
    case "expressive":
    case "m3e":
    default:
      return EXPRESSIVE_THEME_PACK_ID;
  }
}

export function themePackToUiMode(pack: string | null | undefined): VenireThemeUiMode {
  return VENIRE_THEME_PACK_SPECS[parseVenireThemePackId(pack)].uiMode;
}

export function uiModeToThemePack(mode: VenireThemeUiMode): VenireBuiltinThemePackId {
  if (mode === "energy") return ENERGY_THEME_PACK_ID;
  if (mode === "yoin") return YOIN_THEME_PACK_ID;
  return EXPRESSIVE_THEME_PACK_ID;
}

/** True for M3E-family theme modes (`calm_m3e` and `yoin`), false for `energy`. */
export function isExpressiveThemeMode(mode: VenireThemeUiMode): boolean {
  return mode !== "energy";
}

export function resolveThemePackSeed(input: {
  readonly pack: VenireBuiltinThemePackId;
  readonly preset?: string | null;
  readonly customSeedColor?: string | null;
  readonly systemAccent?: string | null;
  readonly useDynamicColor?: boolean;
}): VenireResolvedSeedSpec {
  if (input.pack === ENERGY_THEME_PACK_ID) {
    return {
      seed: "#3186FF",
      source: "preset",
      preset: "energy",
    };
  }

  const rawPreset = (input.preset ?? "").trim();
  const effectivePreset =
    input.useDynamicColor || rawPreset === "system"
      ? "system"
      : rawPreset in PRESET_SEEDS
        ? rawPreset
        : input.pack === YOIN_THEME_PACK_ID
          ? "system"
          : "ptiloSage";

  const custom = normalizePackHex(input.customSeedColor);
  if (custom) {
    return {
      seed: custom,
      source: "customSeedColor",
      preset: effectivePreset,
    };
  }

  if (effectivePreset !== "system" && effectivePreset in PRESET_SEEDS) {
    return {
      seed: PRESET_SEEDS[effectivePreset],
      source: "preset",
      preset: effectivePreset,
    };
  }

  const sys = normalizePackHex(input.systemAccent);
  if (sys) {
    return {
      seed: sys,
      source: "systemAccent",
      preset: effectivePreset,
    };
  }

  if (input.pack === YOIN_THEME_PACK_ID) {
    return {
      seed: "#6750A4",
      source: "packDefault",
      preset: effectivePreset,
    };
  }

  return {
    seed: "#5D7A44",
    source: "ptiloSage",
    preset: effectivePreset,
  };
}

export function resolveShellRooms(
  pack: string | null | undefined,
  colors: VenireShellRoomColorInput | null | undefined,
  isDark: boolean,
): VenireShellRoomsSpec {
  const resolvedPack = parseVenireThemePackId(pack);
  const spec = VENIRE_THEME_PACK_SPECS[resolvedPack];
  if (!spec.capabilities.usesTintedRooms) {
    const legacy = isDark
      ? VENIRE_SHELL_LEGACY_SURFACES.dark
      : VENIRE_SHELL_LEGACY_SURFACES.light;
    return {
      enabled: false,
      roomGap: 0,
      roomRadius: 0,
      windowBg: legacy.window,
      roomBg: legacy.content,
      sidebarRoomBg: legacy.content,
      roomTopTint: legacy.content,
      roomBackgroundImage: undefined,
    };
  }

  const windowFallback = isDark ? "#1F152A" : "#F7E9FF";
  const sidebarFallback = isDark ? "#181021" : "#FBF0FF";
  const roomFallback = isDark ? "#000000" : "#FFF7FF";
  const primaryContainerFallback = isDark ? "#C7B4F5" : "#CAB6FF";
  const roomBg = parseHex6(
    isDark
      ? (colors?.surfaceContainerLowest ?? roomFallback)
      : (colors?.surface ?? roomFallback),
  ) ?? roomFallback;
  const primaryContainer = parseHex6(colors?.primaryContainer) ?? primaryContainerFallback;
  const roomTopTint = lerpOklabHexColor(roomBg, primaryContainer, spec.tokens.roomTopTintAlpha);

  return {
    enabled: true,
    roomGap: spec.tokens.roomGap,
    roomRadius: spec.tokens.roomRadius,
    windowBg: parseHex6(colors?.surfaceContainer) ?? windowFallback,
    roomBg,
    sidebarRoomBg: parseHex6(colors?.surfaceContainerLow) ?? sidebarFallback,
    roomTopTint,
    roomBackgroundImage: `linear-gradient(180deg, ${roomTopTint} 0%, ${roomBg} 48%, ${roomBg} 100%)`,
  };
}

export function exportThemePackSnapshot(
  pack: string | null | undefined,
): VenireThemePackSnapshot {
  const resolvedPack = parseVenireThemePackId(pack);
  const spec = VENIRE_THEME_PACK_SPECS[resolvedPack];
  return {
    schemaVersion: 1,
    pack: spec.pack,
    uiMode: spec.uiMode,
    capabilities: { ...spec.capabilities },
    tokens: { ...spec.tokens },
  };
}
