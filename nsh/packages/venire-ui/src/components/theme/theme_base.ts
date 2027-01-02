/**
 * Shared theme-pack foundation for Venire NSH.
 *
 * Makes `material_3_expressive` (M3E), `venire_energy` (EnergyUI), and future
 * theme packs first-class peers through a single registry, capability contract,
 * design-token extension, and seed/color helper set.
 */

import type {
  ColorOverrides,
  ComponentDefaults,
  MotionConfig,
  MotionSprings,
  SchemeVariant,
  Shapes,
  ThemeOptions,
  Typography,
} from "nsh-m3";
import {
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
} from "../../tokens/venire_theme";
import {
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK_ID,
  VENIRE_THEME_PACK_SPECS,
  YOIN_THEME_PACK_ID,
} from "../../tokens/theme_packs";

export { EXPRESSIVE_THEME_PACK_ID, ENERGY_THEME_PACK_ID, YOIN_THEME_PACK_ID };

export type VenireThemePackId =
  | typeof EXPRESSIVE_THEME_PACK_ID
  | typeof ENERGY_THEME_PACK_ID
  | typeof YOIN_THEME_PACK_ID
  | (string & {});

export type VenirePalettePreset =
  | "ptiloSage"
  | "fuyunjian"
  | "rossiCrimson"
  | "emeraldMist"
  | "sakuraClay"
  | "indigoNight"
  | "energy"
  | "system";

export interface VenirePalettePresetMeta {
  readonly id: VenirePalettePreset;
  readonly seed: string;
  readonly label: string;
  readonly description: string;
}

export const VENIRE_PALETTE_PRESETS: Readonly<Record<VenirePalettePreset, VenirePalettePresetMeta>> = {
  ptiloSage: {
    id: "ptiloSage",
    seed: "#5D7A44",
    label: "苔青绿",
    description: "Ptilo 实机默认苔青绿",
  },
  fuyunjian: {
    id: "fuyunjian",
    seed: "#4F6D7A",
    label: "抚云间",
    description: "云青灰蓝",
  },
  rossiCrimson: {
    id: "rossiCrimson",
    seed: "#B3261E",
    label: "面具红",
    description: "Rossi 暖红强调色",
  },
  emeraldMist: {
    id: "emeraldMist",
    seed: "#2E6F5E",
    label: "翡翠青",
    description: "清透翡翠绿调",
  },
  sakuraClay: {
    id: "sakuraClay",
    seed: "#9C4146",
    label: "绯樱陶",
    description: "柔和绯樱暖调",
  },
  indigoNight: {
    id: "indigoNight",
    seed: "#3E5BA9",
    label: "深空靛",
    description: "沉静深空靛蓝",
  },
  energy: {
    id: "energy",
    seed: "#3186FF",
    label: "EnergyUI",
    description: "极简中性灰度基底 + 能量蓝强调",
  },
  system: {
    id: "system",
    seed: "#5D7A44",
    label: "跟随系统",
    description: "系统动态强调色（不可用时回退苔青绿）",
  },
};

export const VENIRE_PALETTE_PRESET_ORDER: readonly VenirePalettePreset[] = [
  "ptiloSage",
  "fuyunjian",
  "rossiCrimson",
  "emeraldMist",
  "sakuraClay",
  "indigoNight",
  "energy",
  "system",
];

/** Canonical corner scale aligned with `venire.DESIGN` `tokens.radius.*` + superellipse continuous curve. */
export const VENIRE_EXPRESSIVE_SHAPES_SCALE: Shapes = {
  none: 0,
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  largeIncreased: 20,
  extraLarge: 24,
  extraLargeIncreased: 28,
  extraExtraLarge: 48,
  full: 999,
  curve: "continuous",
};

/** Venire 4-tier motion preference name (zero runtime imports so `bun test` can load `theme_base.ts`). */
export type VenireMotionTierName = "off" | "reduced" | "standard" | "rich";

/**
 * Critically-damped zero-overshoot `nsh-m3 0.5.0` spring overrides derived from `venire.DESIGN`.
 * (`mass = 1.0`, `dampingRatio = damping / (2 * sqrt(stiffness)) >= 1.0`).
 */
export const VENIRE_M3_MOTION_SPRINGS: MotionSprings = {
  fastSpatial: { stiffness: 620, dampingRatio: 49.85 / (2 * Math.sqrt(620)) },
  defaultSpatial: { stiffness: 380, dampingRatio: 39.0 / (2 * Math.sqrt(380)) },
  slowSpatial: { stiffness: 340, dampingRatio: 36.9 / (2 * Math.sqrt(340)) },
  fastEffects: { stiffness: 3800, dampingRatio: 1.0 },
  defaultEffects: { stiffness: 1600, dampingRatio: 1.0 },
  slowEffects: { stiffness: 800, dampingRatio: 1.0 },
};

/** Maps Venire's 4-tier motion preference onto `nsh-m3 0.5.0` scoped `MotionConfig`. */
export function buildVenireM3MotionConfig(
  tier: VenireMotionTierName = "rich",
): MotionConfig {
  switch (tier) {
    case "off":
    case "reduced":
      return { scheme: "standard", reduceMotion: true, springs: VENIRE_M3_MOTION_SPRINGS };
    case "standard":
      return { scheme: "standard", reduceMotion: false, springs: VENIRE_M3_MOTION_SPRINGS };
    case "rich":
    default:
      return { scheme: "expressive", reduceMotion: false, springs: VENIRE_M3_MOTION_SPRINGS };
  }
}

/**
 * Capability flags advertised by every theme pack so shared shell/settings UI
 * can adapt declaratively instead of branching on hardcoded theme IDs.
 */
export interface VenireThemeCapabilities {
  readonly acceptsDynamicColor: boolean;
  readonly acceptsCustomSeed: boolean;
  readonly usesOpticalShaders: boolean;
  readonly supportsMultiHueNav: boolean;
  readonly neutralRestingChrome: boolean;
  readonly usesTintedRooms: boolean;
  readonly supportsEntityBackdrops: boolean;
  readonly supportsAmbientAurora: boolean;
  readonly supportsActionGlow: boolean;
  readonly usesExpressiveScheme: boolean;
  readonly supportsAmoledBlack: boolean;
}

/**
 * Design tokens matching Flutter `VenireDesignTokens` (`theme_pack.dart`),
 * extended with shared room & list-group geometry from `VENIRE_THEME_PACK_SPECS`.
 */
export interface VenireDesignTokens {
  readonly styleId: string;
  readonly islandRadius: number;
  readonly cardRadius: number;
  readonly stackCardRadius: number;
  readonly islandSurfaceAlpha: number;
  readonly enableHoverBounce: boolean;
  readonly roomGap: number;
  readonly roomRadius: number;
  readonly roomTopTintAlpha: number;
  readonly listGroupOuterRadius: number;
  readonly listGroupInnerRadius: number;
  readonly listGroupGap: number;
  readonly navItemRadius: number;
  readonly chipRadius: number;
}

const EXP_SPEC = VENIRE_THEME_PACK_SPECS[EXPRESSIVE_THEME_PACK_ID].tokens;
const ENG_SPEC = VENIRE_THEME_PACK_SPECS[ENERGY_THEME_PACK_ID].tokens;
const YOIN_SPEC = VENIRE_THEME_PACK_SPECS[YOIN_THEME_PACK_ID].tokens;

export const VENIRE_DESIGN_TOKENS: Readonly<{
  expressive: VenireDesignTokens;
  energy: VenireDesignTokens;
  yoin: VenireDesignTokens;
}> = {
  expressive: {
    styleId: EXPRESSIVE_THEME_PACK_ID,
    islandRadius: 28,
    cardRadius: 20,
    stackCardRadius: 24,
    islandSurfaceAlpha: 0.92,
    enableHoverBounce: false,
    roomGap: EXP_SPEC.roomGap,
    roomRadius: EXP_SPEC.roomRadius,
    roomTopTintAlpha: EXP_SPEC.roomTopTintAlpha,
    listGroupOuterRadius: EXP_SPEC.listGroupOuter,
    listGroupInnerRadius: EXP_SPEC.listGroupInner,
    listGroupGap: EXP_SPEC.listGroupGap,
    navItemRadius: EXP_SPEC.navItemRadius,
    chipRadius: EXP_SPEC.chipRadius,
  },
  energy: {
    styleId: ENERGY_THEME_PACK_ID,
    islandRadius: 28,
    cardRadius: 20,
    stackCardRadius: 24,
    islandSurfaceAlpha: 0.96,
    enableHoverBounce: false,
    roomGap: ENG_SPEC.roomGap,
    roomRadius: ENG_SPEC.roomRadius,
    roomTopTintAlpha: ENG_SPEC.roomTopTintAlpha,
    listGroupOuterRadius: ENG_SPEC.listGroupOuter,
    listGroupInnerRadius: ENG_SPEC.listGroupInner,
    listGroupGap: ENG_SPEC.listGroupGap,
    navItemRadius: ENG_SPEC.navItemRadius,
    chipRadius: ENG_SPEC.chipRadius,
  },
  yoin: {
    styleId: YOIN_THEME_PACK_ID,
    islandRadius: 28,
    cardRadius: 20,
    stackCardRadius: 24,
    islandSurfaceAlpha: 0.94,
    enableHoverBounce: false,
    roomGap: YOIN_SPEC.roomGap,
    roomRadius: YOIN_SPEC.roomRadius,
    roomTopTintAlpha: YOIN_SPEC.roomTopTintAlpha,
    listGroupOuterRadius: YOIN_SPEC.listGroupOuter,
    listGroupInnerRadius: YOIN_SPEC.listGroupInner,
    listGroupGap: YOIN_SPEC.listGroupGap,
    navItemRadius: YOIN_SPEC.navItemRadius,
    chipRadius: YOIN_SPEC.chipRadius,
  },
} as const;

export interface VenireThemeBuildInput {
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly systemAccent?: string | null;
  readonly amoledBlack?: boolean;
  readonly desktopFeel?: boolean;
  readonly contrast?: number;
  readonly scheme?: SchemeVariant;
  readonly motion?: MotionConfig | null;
  readonly motionTier?: VenireMotionTierName;
  readonly typography?: Typography | null;
  readonly extraColors?: ColorOverrides | null;
  readonly components?: ComponentDefaults | null;
}

export interface ResolveVenireSeedInput {
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly systemAccent?: string | null;
  readonly fallbackSeed?: string | null;
}

/**
 * Pluggable theme-pack contract mirroring Flutter `VenireThemePack`.
 */
export interface VenireThemePack {
  readonly id: VenireThemePackId;
  readonly displayName: string;
  readonly description: string;
  readonly capabilities: VenireThemeCapabilities;
  readonly tokens: VenireDesignTokens;
  buildThemeOptions(input?: VenireThemeBuildInput): ThemeOptions;
}

/**
 * Global theme-pack registry shared across all Venire NSH packages and hosts.
 * Default fallback resolves to `material_3_expressive` when present.
 */
export class VenireThemeRegistry {
  static readonly I = new VenireThemeRegistry();

  private readonly _packs = new Map<string, VenireThemePack>();

  get packs(): readonly VenireThemePack[] {
    return Array.from(this._packs.values());
  }

  register(pack: VenireThemePack): void {
    this._packs.set(pack.id, pack);
  }

  unregister(id: string): boolean {
    return this._packs.delete(id);
  }

  has(id: string): boolean {
    return this._packs.has(id);
  }

  resolve(id?: string | null): VenireThemePack {
    if (id && this._packs.has(id)) {
      return this._packs.get(id)!;
    }
    const fallback =
      this._packs.get(EXPRESSIVE_THEME_PACK_ID) ?? this._packs.values().next().value;
    if (!fallback) {
      throw new Error("VenireThemeRegistry has no registered theme packs");
    }
    return fallback;
  }
}

export function normalizeHex(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : null;
}

function channelToLinear(byte: number): number {
  const s = byte / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const clean = hex.trim().slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Pick `#FFFFFF` or `#111318` with higher WCAG 2.1 contrast against `bgHex`. */
export function pickAccessibleOnColor(bgHex: string, preferred: string): string {
  if (!normalizeHex(bgHex)) return preferred;
  const lightInk = "#FFFFFF";
  const darkInk = "#111318";
  return contrastRatio(lightInk, bgHex) >= contrastRatio(darkInk, bgHex) ? lightInk : darkInk;
}

/**
 * Seed priority matching `venire.DESIGN` `dynamic_color`:
 * customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44).
 */
export function resolveVenireThemeSeed(input: ResolveVenireSeedInput = {}): string {
  const custom = normalizeHex(input.customSeedColor);
  if (custom) return custom;
  const preset = input.preset ?? "ptiloSage";
  if (preset !== "system") {
    return VENIRE_PALETTE_PRESETS[preset].seed.toUpperCase();
  }
  const sys = normalizeHex(input.systemAccent);
  if (sys) return sys;
  return normalizeHex(input.fallbackSeed) ?? VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase();
}

export function pickOverrideHex(
  override: ColorOverrides[keyof ColorOverrides] | undefined,
  appearance: "light" | "dark",
): string | null {
  if (typeof override === "string") return override;
  if (override && typeof override === "object") {
    return override[appearance] ?? null;
  }
  return null;
}

export function mergeDarkColorOverride(
  current: ColorOverrides[keyof ColorOverrides],
  darkHex: string,
): { light?: string; dark: string } {
  if (typeof current === "string") return { light: current, dark: darkHex };
  if (current && typeof current === "object") {
    return { ...(current.light ? { light: current.light } : {}), dark: darkHex };
  }
  return { dark: darkHex };
}

/**
 * Shared AMOLED pure-black dark surface override reusable by any theme pack.
 */
export function applyAmoledOverrides(
  colors: ColorOverrides,
  amoledBlack?: boolean,
): ColorOverrides {
  if (!amoledBlack) return colors;
  return {
    ...colors,
    surface: mergeDarkColorOverride(colors.surface, "#000000"),
    background: mergeDarkColorOverride(colors.background, "#000000"),
    surfaceContainerLowest: mergeDarkColorOverride(colors.surfaceContainerLowest, "#000000"),
    surfaceContainerLow: mergeDarkColorOverride(colors.surfaceContainerLow, "#0A0C0E"),
  };
}

/**
 * Shared desktop-feel component defaults (disables touch ripple on buttons).
 */
export function buildDesktopFeelComponents(
  desktopFeel?: boolean,
  components?: ComponentDefaults | null,
): ComponentDefaults | null {
  const merged: ComponentDefaults = {
    ...(components ?? {}),
    ...(desktopFeel !== false
      ? {
          button: { ...(components?.button ?? {}), ripple: false },
          iconButton: { ...(components?.iconButton ?? {}), ripple: false },
        }
      : {}),
  };
  return Object.keys(merged).length > 0 ? merged : null;
}

/**
 * Build static CSS variable fallback map honoring `options.colors` overrides
 * (used when `M3.theme()` is unavailable, e.g. headless tests without `--target`).
 */
export function buildStaticFallbackCssVars(
  options: ThemeOptions,
  appearance: "light" | "dark",
  packId?: VenireThemePackId,
): Record<string, string> {
  const isYoin = packId === YOIN_THEME_PACK_ID;
  const fb = isYoin
    ? VENIRE_YOIN_SURFACES[appearance]
    : VENIRE_EXPRESSIVE_SURFACES[appearance];
  const ov = options.colors ?? null;
  const seed = normalizeHex(options.seed ?? null);
  const pick = (role: keyof ColorOverrides, fallback: string) =>
    (ov ? pickOverrideHex(ov[role], appearance) : null) ?? fallback;
  const resolvedPrimary = pick("primary", seed ?? fb.primary);
  const preferredOnPrimary = appearance === "dark" ? "#111318" : "#FFFFFF";

  return {
    "m3-primary": resolvedPrimary,
    "m3-on-primary": pick("onPrimary", pickAccessibleOnColor(resolvedPrimary, preferredOnPrimary)),
    "m3-primary-container": pick("primaryContainer", fb.primaryContainer),
    "m3-on-primary-container": pick("onPrimaryContainer", fb.onPrimaryContainer),
    "m3-secondary": pick("secondary", fb.primary),
    "m3-on-secondary": pick("onSecondary", fb.onPrimary),
    "m3-secondary-container": pick("secondaryContainer", fb.secondaryContainer),
    "m3-on-secondary-container": pick("onSecondaryContainer", fb.onSecondaryContainer),
    "m3-tertiary": pick("tertiary", fb.tertiary),
    "m3-on-tertiary": pick("onTertiary", appearance === "dark" ? "#003738" : "#FFFFFF"),
    "m3-tertiary-container": pick("tertiaryContainer", fb.tertiaryContainer),
    "m3-on-tertiary-container": pick(
      "onTertiaryContainer",
      appearance === "dark" ? "#BCEBEC" : "#002021",
    ),
    "m3-surface": pick("surface", fb.canvas),
    "m3-surface-dim": pick("surfaceDim", fb.canvas),
    "m3-surface-bright": pick(
      "surfaceBright",
      isYoin
        ? appearance === "dark"
          ? "#342545"
          : "#FFF7FF"
        : fb.surfaceHighest,
    ),
    "m3-surface-container-lowest": pick(
      "surfaceContainerLowest",
      isYoin
        ? appearance === "dark"
          ? "#000000"
          : "#FFFFFF"
        : fb.canvas,
    ),
    "m3-surface-container-low": pick("surfaceContainerLow", fb.surfaceLow),
    "m3-surface-container": pick("surfaceContainer", fb.surfaceContainer),
    "m3-surface-container-high": pick("surfaceContainerHigh", fb.surfaceHigh),
    "m3-surface-container-highest": pick("surfaceContainerHighest", fb.surfaceHighest),
    "m3-on-surface": pick("onSurface", fb.onSurface),
    "m3-on-surface-variant": pick("onSurfaceVariant", fb.onSurfaceVariant),
    "m3-outline": pick("outline", fb.borderHex),
    "m3-outline-variant": pick("outlineVariant", fb.borderHex),
    "m3-error": pick("error", fb.error),
    "m3-on-error": pick("onError", appearance === "dark" ? "#690005" : "#FFFFFF"),
    "m3-inverse-surface": pick("inverseSurface", appearance === "dark" ? "#E2E3D8" : "#2E312A"),
    "m3-inverse-on-surface": pick("inverseOnSurface", appearance === "dark" ? "#2E312A" : "#F1F1EA"),
    "m3-scrim": pick("scrim", "#000000"),
  };
}
