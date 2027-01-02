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

  const windowFallback = isDark ? "#211F26" : "#F3EDF7";
  const sidebarFallback = isDark ? "#1D1B20" : "#F7F2FA";
  const roomFallback = isDark ? "#141218" : "#FEF7FF";
  const primaryContainerFallback = isDark ? "#4F378B" : "#EADDFF";
  const roomBg = parseHex6(
    isDark
      ? (colors?.surfaceContainerLowest ?? roomFallback)
      : (colors?.surface ?? roomFallback),
  ) ?? roomFallback;
  const primaryContainer = parseHex6(colors?.primaryContainer) ?? primaryContainerFallback;
  const roomTopTint = lerpPackHexColor(roomBg, primaryContainer, spec.tokens.roomTopTintAlpha);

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
