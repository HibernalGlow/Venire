/**
 * Thin Venire Expressive Theme Bridge over `nsh-m3` (`0.3.3`) `ThemeProvider` & `M3`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/venire_theme.dart`
 * - `flutter/packages/venire_design_system/lib/src/venire_system_colors.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme_pack.dart`
 * - `venire.DESIGN` (v0.3.0)
 *
 * Reuses `nsh-m3` palette generation (`tonalSpot` default), `ThemeProvider`, and `M3.theme()`
 * while adding Venire preset metadata, seed resolution priority, AMOLED dark overrides,
 * EnergyUI neutral grayscale overrides, desktop feel ripple defaults, and reactive color access.
 */

import { accentColor, colorScheme, computed, context, type Accessor, type JSX } from "nsh";
import {
  M3,
  ThemeProvider,
  type ColorOverrides,
  type ColorRole,
  type ComponentDefaults,
  type M3Theme,
  type SchemeVariant,
  type Shapes,
  type ThemeOptions,
  type Typography,
} from "nsh-m3";
import { VENIRE_ENERGY_SURFACES, VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";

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

export interface ResolveVenireSeedInput {
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly systemAccent?: string | null;
}

function normalizeHex(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : null;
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
  return VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase();
}

export interface BuildVenireM3ThemeInput {
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly systemAccent?: string | null;
  readonly amoledBlack?: boolean;
  readonly desktopFeel?: boolean;
  readonly contrast?: number;
  readonly scheme?: SchemeVariant;
  readonly typography?: Typography | null;
  readonly extraColors?: ColorOverrides | null;
  readonly components?: ComponentDefaults | null;
}

/**
 * Builds `nsh-m3` `ThemeOptions` from Venire preset & runtime preferences.
 * Applies AMOLED dark surfaces and EnergyUI neutral grayscale overrides cleanly
 * without rebuilding palette generation or controls.
 */
export function buildVenireM3ThemeOptions(input: BuildVenireM3ThemeInput = {}): ThemeOptions {
  const preset = input.preset ?? "ptiloSage";
  const isEnergy = preset === "energy";
  const seed = resolveVenireThemeSeed({
    preset,
    customSeedColor: input.customSeedColor,
    systemAccent: input.systemAccent,
  });

  const colors: ColorOverrides = { ...(input.extraColors ?? {}) };

  if (isEnergy) {
    colors.surface = {
      light: VENIRE_ENERGY_SURFACES.light.canvas,
      dark: VENIRE_ENERGY_SURFACES.dark.canvas,
    };
    colors.background = {
      light: VENIRE_ENERGY_SURFACES.light.canvas,
      dark: VENIRE_ENERGY_SURFACES.dark.canvas,
    };
    colors.surfaceContainerLowest = {
      light: VENIRE_ENERGY_SURFACES.light.canvas,
      dark: VENIRE_ENERGY_SURFACES.dark.canvas,
    };
    colors.surfaceContainerLow = {
      light: VENIRE_ENERGY_SURFACES.light.surfaceLow,
      dark: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
    };
    colors.surfaceContainer = {
      light: VENIRE_ENERGY_SURFACES.light.surfaceContainer,
      dark: VENIRE_ENERGY_SURFACES.dark.surfaceContainer,
    };
    colors.surfaceContainerHigh = {
      light: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
      dark: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
    };
    colors.surfaceContainerHighest = {
      light: VENIRE_ENERGY_SURFACES.light.neutralTonal,
      dark: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
    };
    colors.outlineVariant = {
      light: VENIRE_ENERGY_SURFACES.light.outlineHairline,
      dark: VENIRE_ENERGY_SURFACES.dark.outlineHairline,
    };
    colors.primary = {
      light: VENIRE_ENERGY_SURFACES.light.neutralInk,
      dark: VENIRE_ENERGY_SURFACES.dark.neutralInk,
    };
    colors.onPrimary = {
      light: VENIRE_ENERGY_SURFACES.light.canvas,
      dark: VENIRE_ENERGY_SURFACES.dark.canvas,
    };
    colors.primaryContainer = {
      light: VENIRE_ENERGY_SURFACES.light.neutralTonal,
      dark: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
    };
    colors.onPrimaryContainer = {
      light: VENIRE_ENERGY_SURFACES.light.neutralInk,
      dark: VENIRE_ENERGY_SURFACES.dark.neutralInk,
    };
    colors.secondaryContainer = {
      light: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
      dark: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
    };
    colors.onSecondaryContainer = {
      light: VENIRE_ENERGY_SURFACES.light.neutralInk,
      dark: VENIRE_ENERGY_SURFACES.dark.neutralInk,
    };
  }

  if (input.amoledBlack) {
    const mergeDark = (
      current: ColorOverrides[keyof ColorOverrides],
      darkHex: string,
    ): { light?: string; dark: string } => {
      if (typeof current === "string") return { light: current, dark: darkHex };
      if (current && typeof current === "object") {
        return { ...(current.light ? { light: current.light } : {}), dark: darkHex };
      }
      return { dark: darkHex };
    };
    colors.surface = mergeDark(colors.surface, "#000000");
    colors.background = mergeDark(colors.background, "#000000");
    colors.surfaceContainerLowest = mergeDark(colors.surfaceContainerLowest, "#000000");
    colors.surfaceContainerLow = mergeDark(colors.surfaceContainerLow, "#0A0C0E");
  }

  const desktopFeel = input.desktopFeel !== false;
  const components: ComponentDefaults = {
    ...(input.components ?? {}),
    ...(desktopFeel
      ? {
          button: { ...(input.components?.button ?? {}), ripple: false },
          iconButton: { ...(input.components?.iconButton ?? {}), ripple: false },
        }
      : {}),
  };

  return {
    seed,
    scheme: input.scheme ?? "tonalSpot",
    contrast: input.contrast ?? 0,
    colors: Object.keys(colors).length > 0 ? colors : null,
    shapes: VENIRE_EXPRESSIVE_SHAPES_SCALE,
    typography: input.typography ?? null,
    components: Object.keys(components).length > 0 ? components : null,
  };
}

export interface VenireResolvedColors {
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
  readonly surface: string;
  readonly surfaceContainerLowest: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly outline: string;
  readonly outlineVariant: string;
  readonly error: string;
  readonly onError: string;
  readonly inverseOnSurface: string;
  readonly scrim: string;
}

function pickOverrideHex(
  override: ColorOverrides[keyof ColorOverrides] | undefined,
  appearance: "light" | "dark",
): string | null {
  if (typeof override === "string") return override;
  if (override && typeof override === "object") {
    return override[appearance] ?? null;
  }
  return null;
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

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Pick `#FFFFFF` or `#111318` with higher WCAG 2.1 contrast against `bgHex`. */
function pickAccessibleOnColor(bgHex: string, preferred: string): string {
  if (!normalizeHex(bgHex)) return preferred;
  const lightInk = "#FFFFFF";
  const darkInk = "#111318";
  return contrastRatio(lightInk, bgHex) >= contrastRatio(darkInk, bgHex) ? lightInk : darkInk;
}

function buildStaticFallbackCssVars(
  options: ThemeOptions,
  appearance: "light" | "dark",
): Record<string, string> {
  const fb = VENIRE_EXPRESSIVE_SURFACES[appearance];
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
    "m3-surface-container-lowest": pick("surfaceContainerLowest", fb.canvas),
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
  };
}

interface ResolvedM3ThemeResult {
  readonly theme: M3Theme;
  readonly available: boolean;
}

/**
 * Single-call resolver around `M3.theme(options)`: delegates directly to `M3.theme()` on
 * host/device runtimes, and reports `available: false` with static seed + override CSS vars
 * only when `M3.theme()` throws (e.g., test runner invoked without `--target` context).
 */
function tryResolveM3Theme(options: ThemeOptions): ResolvedM3ThemeResult {
  try {
    return { theme: M3.theme(options), available: true };
  } catch {
    return {
      available: false,
      theme: {
        cssVars: {
          light: buildStaticFallbackCssVars(options, "light"),
          dark: buildStaticFallbackCssVars(options, "dark"),
        },
      } as unknown as M3Theme,
    };
  }
}

/**
 * Safe wrapper around `M3.theme(options)`: delegates directly to `M3.theme()` on
 * host/device runtimes, and falls back to static seed + override CSS vars only when
 * `M3.theme()` throws (e.g., test runner invoked without `--target` context).
 */
export function resolveVenireM3ThemeSafe(options: ThemeOptions): M3Theme {
  return tryResolveM3Theme(options).theme;
}

/** Extracts strongly-typed semantic color roles from `M3.theme()` CSS vars with safe fallbacks. */
export function resolveVenireThemeColors(
  theme: M3Theme,
  appearance: "light" | "dark",
): VenireResolvedColors {
  const vars = theme.cssVars[appearance] ?? {};
  const fb = VENIRE_EXPRESSIVE_SURFACES[appearance];
  const pick = (key: string, fallback: string) => vars[key] ?? fallback;
  return {
    primary: pick("m3-primary", fb.primary),
    onPrimary: pick("m3-on-primary", fb.onPrimary),
    primaryContainer: pick("m3-primary-container", fb.primaryContainer),
    onPrimaryContainer: pick("m3-on-primary-container", fb.onPrimaryContainer),
    secondary: pick("m3-secondary", fb.primary),
    onSecondary: pick("m3-on-secondary", fb.onPrimary),
    secondaryContainer: pick("m3-secondary-container", fb.secondaryContainer),
    onSecondaryContainer: pick("m3-on-secondary-container", fb.onSecondaryContainer),
    tertiary: pick("m3-tertiary", fb.tertiary),
    onTertiary: pick("m3-on-tertiary", appearance === "dark" ? "#003738" : "#FFFFFF"),
    tertiaryContainer: pick("m3-tertiary-container", fb.tertiaryContainer),
    onTertiaryContainer: pick(
      "m3-on-tertiary-container",
      appearance === "dark" ? "#BCEBEC" : "#002021",
    ),
    surface: pick("m3-surface", fb.canvas),
    surfaceContainerLowest: pick("m3-surface-container-lowest", fb.canvas),
    surfaceContainerLow: pick("m3-surface-container-low", fb.surfaceLow),
    surfaceContainer: pick("m3-surface-container", fb.surfaceContainer),
    surfaceContainerHigh: pick("m3-surface-container-high", fb.surfaceHigh),
    surfaceContainerHighest: pick("m3-surface-container-highest", fb.surfaceHighest),
    onSurface: pick("m3-on-surface", fb.onSurface),
    onSurfaceVariant: pick("m3-on-surface-variant", fb.onSurfaceVariant),
    outline: pick("m3-outline", fb.borderHex),
    outlineVariant: pick("m3-outline-variant", fb.borderHex),
    error: pick("m3-error", fb.error),
    onError: pick("m3-on-error", appearance === "dark" ? "#690005" : "#FFFFFF"),
    inverseOnSurface: pick("m3-inverse-on-surface", appearance === "dark" ? "#2E312A" : "#F1F1EA"),
    scrim: pick("m3-scrim", "#000000"),
  };
}

export interface VenireExpressiveThemeState {
  readonly preset: VenirePalettePreset;
  readonly isEnergy: boolean;
  readonly appearance: "light" | "dark";
  readonly isDark: boolean;
  readonly amoledBlack: boolean;
  readonly desktopFeel: boolean;
  readonly seed: string;
  readonly colors: VenireResolvedColors;
}

const DEFAULT_FALLBACK_STATE: VenireExpressiveThemeState = {
  preset: "ptiloSage",
  isEnergy: false,
  appearance: "dark",
  isDark: true,
  amoledBlack: false,
  desktopFeel: true,
  seed: VENIRE_PALETTE_PRESETS.ptiloSage.seed,
  colors: {
    primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
    onPrimary: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimary,
    primaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.primaryContainer,
    onPrimaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimaryContainer,
    secondary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
    onSecondary: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimary,
    secondaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.secondaryContainer,
    onSecondaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.onSecondaryContainer,
    tertiary: VENIRE_EXPRESSIVE_SURFACES.dark.tertiary,
    onTertiary: "#003738",
    tertiaryContainer: VENIRE_EXPRESSIVE_SURFACES.dark.tertiaryContainer,
    onTertiaryContainer: "#BCEBEC",
    surface: VENIRE_EXPRESSIVE_SURFACES.dark.canvas,
    surfaceContainerLowest: VENIRE_EXPRESSIVE_SURFACES.dark.canvas,
    surfaceContainerLow: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceLow,
    surfaceContainer: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceContainer,
    surfaceContainerHigh: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHigh,
    surfaceContainerHighest: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHighest,
    onSurface: VENIRE_EXPRESSIVE_SURFACES.dark.onSurface,
    onSurfaceVariant: VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant,
    outline: VENIRE_EXPRESSIVE_SURFACES.dark.borderHex,
    outlineVariant: VENIRE_EXPRESSIVE_SURFACES.dark.borderHex,
    error: VENIRE_EXPRESSIVE_SURFACES.dark.error,
    onError: "#690005",
    inverseOnSurface: "#2E312A",
    scrim: "#000000",
  },
};

export const VenireExpressiveThemeContext = context<Accessor<VenireExpressiveThemeState>>(
  () => DEFAULT_FALLBACK_STATE,
);

/** Read the enclosing Venire expressive theme accessor. Call once in a component body. */
export function useVenireExpressiveTheme(): Accessor<VenireExpressiveThemeState> {
  return VenireExpressiveThemeContext();
}

export interface VenireExpressiveThemeProviderProps {
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  readonly desktopFeel?: boolean;
  readonly contrast?: number;
  readonly scheme?: SchemeVariant;
  readonly typography?: Typography | null;
  readonly extraColors?: ColorOverrides | null;
  readonly components?: ComponentDefaults | null;
  /** Explicit null leaves the host clear. An omitted role uses the M3 surface. */
  readonly containerColor?: ColorRole | null;
  /** Optional explicit brightness override for deterministic dual-theme testing. */
  readonly appearanceOverride?: "light" | "dark";
  readonly children?: JSX.Element;
}

/**
 * Wraps `nsh-m3` `<ThemeProvider>` and publishes a reactive Venire semantic color accessor
 * synchronized with `M3.theme()`, `accentColor()`, and `colorScheme()`.
 */
export function VenireExpressiveThemeProvider(props: VenireExpressiveThemeProviderProps) {
  // Memoize primitive/scalar inputs so unrelated `FreyaSharedStore` snapshot writes
  // (e.g. dragging feed density sliders) do not recreate `options`/`resolved` or
  // remount `<ThemeProvider>` and reset local page state.
  const preset = computed<VenirePalettePreset>(() => props.preset ?? "ptiloSage");
  const customSeedColor = computed<string | null>(() => props.customSeedColor ?? null);
  const systemAccent = computed(() => accentColor());
  const amoledBlack = computed<boolean>(() => props.amoledBlack ?? false);
  const desktopFeel = computed<boolean>(() => props.desktopFeel !== false);
  const contrast = computed<number>(() => props.contrast ?? 0);
  const scheme = computed<SchemeVariant>(() => props.scheme ?? "tonalSpot");
  const typography = computed(() => props.typography ?? null);
  const extraColors = computed(() => props.extraColors ?? null);
  const components = computed(() => props.components ?? null);

  const options = computed(() =>
    buildVenireM3ThemeOptions({
      preset: preset(),
      customSeedColor: customSeedColor(),
      systemAccent: systemAccent(),
      amoledBlack: amoledBlack(),
      desktopFeel: desktopFeel(),
      contrast: contrast(),
      scheme: scheme(),
      typography: typography(),
      extraColors: extraColors(),
      components: components(),
    }),
  );

  const resolved = computed(() => tryResolveM3Theme(options()));
  const m3Available = computed(() => resolved().available);
  const appearance = computed<"light" | "dark">(
    () => props.appearanceOverride ?? colorScheme(),
  );

  const state = computed<VenireExpressiveThemeState>(() => {
    const activePreset = preset();
    const mode = appearance();
    const opts = options();
    return {
      preset: activePreset,
      isEnergy: activePreset === "energy",
      appearance: mode,
      isDark: mode === "dark",
      amoledBlack: amoledBlack(),
      desktopFeel: desktopFeel(),
      seed: opts.seed ?? VENIRE_PALETTE_PRESETS.ptiloSage.seed,
      colors: resolveVenireThemeColors(resolved().theme, mode),
    };
  });

  // Only wrap `nsh-m3` `<ThemeProvider>` when `M3.theme()` is usable in the current
  // runtime. In external test runners invoked without `--target`, `<ThemeProvider>`
  // throws on render; falling back to `props.children` preserves reactive context.
  return (
    <VenireExpressiveThemeContext.Provider value={state}>
      {m3Available() ? (
        <ThemeProvider
          seed={options().seed ?? null}
          scheme={options().scheme ?? "tonalSpot"}
          contrast={options().contrast ?? 0}
          colors={options().colors ?? null}
          shapes={options().shapes ?? null}
          typography={options().typography ?? null}
          components={options().components ?? null}
          containerColor={props.containerColor ?? "surface"}
          // M3 resolves a null role to surface. Override only the host, never child colors.
          style={props.containerColor === null ? { backgroundColor: "transparent" } : undefined}
        >
          {props.children}
        </ThemeProvider>
      ) : (
        props.children
      )}
    </VenireExpressiveThemeContext.Provider>
  );
}
