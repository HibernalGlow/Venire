/**
 * Unified Venire Theme Provider built over `VenireThemeRegistry` and `nsh-m3` (`0.5.0`).
 *
 * Treats `material_3_expressive` (M3E) and `venire_energy` (EnergyUI) as equal
 * peer theme packs, exposing pack capabilities, design tokens, resolved M3 colors,
 * and Energy optical theme data through a single reactive context.
 */

import { accentColor, colorScheme, computed, context, type Accessor, type JSX } from "nsh";
import {
  M3,
  ThemeProvider,
  type ColorOverrides,
  type ColorRole,
  type ComponentDefaults,
  type M3Theme,
  type MotionConfig,
  type SchemeVariant,
  type ThemeOptions,
  type Typography,
} from "nsh-m3";
import {
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import {
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
  type VenireThemeMode,
} from "../../tokens/venire_theme";
import {
  parseVenireThemePackId,
  themePackToUiMode,
} from "../../tokens/theme_packs";
import {
  ENERGY_THEME_PACK,
  VENIRE_ENERGY_THEME,
  type VenireEnergyThemeData,
} from "./energy_theme_pack";
import { EXPRESSIVE_THEME_PACK } from "./expressive_theme_pack";
import { YOIN_THEME_PACK } from "./yoin_theme_pack";
import {
  buildStaticFallbackCssVars,
  buildVenireM3MotionConfig,
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK_ID,
  VENIRE_DESIGN_TOKENS,
  VENIRE_PALETTE_PRESETS,
  VenireThemeRegistry,
  YOIN_THEME_PACK_ID,
  type VenireDesignTokens,
  type VenirePalettePreset,
  type VenireThemeCapabilities,
  type VenireThemePack,
  type VenireThemePackId,
} from "./theme_base";

// Ensure built-in peer packs are registered once on module load.
if (!VenireThemeRegistry.I.has(EXPRESSIVE_THEME_PACK_ID)) {
  VenireThemeRegistry.I.register(EXPRESSIVE_THEME_PACK);
}
if (!VenireThemeRegistry.I.has(ENERGY_THEME_PACK_ID)) {
  VenireThemeRegistry.I.register(ENERGY_THEME_PACK);
}
if (!VenireThemeRegistry.I.has(YOIN_THEME_PACK_ID)) {
  VenireThemeRegistry.I.register(YOIN_THEME_PACK);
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
  readonly surfaceBright: string;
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
  readonly inverseSurface: string;
  readonly inverseOnSurface: string;
  readonly scrim: string;
}

interface ResolvedM3ThemeResult {
  readonly theme: M3Theme;
  readonly available: boolean;
}

function tryResolveM3Theme(
  options: ThemeOptions,
  packId?: VenireThemePackId,
): ResolvedM3ThemeResult {
  try {
    return { theme: M3.theme(options), available: true };
  } catch {
    return {
      available: false,
      theme: {
        cssVars: {
          light: buildStaticFallbackCssVars(options, "light", packId),
          dark: buildStaticFallbackCssVars(options, "dark", packId),
        },
      } as unknown as M3Theme,
    };
  }
}

export function resolveVenireM3ThemeSafe(
  options: ThemeOptions,
  packId?: VenireThemePackId,
): M3Theme {
  return tryResolveM3Theme(options, packId).theme;
}

/** Extracts strongly-typed semantic color roles from `M3.theme()` CSS vars with safe fallbacks. */
export function resolveVenireThemeColors(
  theme: M3Theme,
  appearance: "light" | "dark",
  packId?: VenireThemePackId,
): VenireResolvedColors {
  const vars = theme.cssVars[appearance] ?? {};
  const usesTintedRooms =
    Boolean(packId && VenireThemeRegistry.I.has(packId)) &&
    VenireThemeRegistry.I.resolve(packId).capabilities.usesTintedRooms;
  const fb = usesTintedRooms
    ? VENIRE_YOIN_SURFACES[appearance]
    : VENIRE_EXPRESSIVE_SURFACES[appearance];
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
    surfaceBright: pick(
      "m3-surface-bright",
      appearance === "dark" ? fb.surfaceHighest : fb.canvas,
    ),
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
    inverseSurface: pick("m3-inverse-surface", appearance === "dark" ? "#FFF7FF" : "#130A1E"),
    inverseOnSurface: pick("m3-inverse-on-surface", appearance === "dark" ? "#2E312A" : "#F1F1EA"),
    scrim: pick("m3-scrim", "#000000"),
  };
}

export interface VenireThemeState {
  readonly packId: VenireThemePackId;
  readonly mode: VenireThemeMode;
  readonly pack: VenireThemePack;
  readonly capabilities: VenireThemeCapabilities;
  readonly tokens: VenireDesignTokens;
  readonly energyTheme: VenireEnergyThemeData | null;
  readonly preset: VenirePalettePreset;
  readonly isEnergy: boolean;
  readonly isYoin: boolean;
  readonly appearance: "light" | "dark";
  readonly isDark: boolean;
  readonly amoledBlack: boolean;
  readonly desktopFeel: boolean;
  readonly seed: string;
  readonly colors: VenireResolvedColors;
}

const DEFAULT_FALLBACK_STATE: VenireThemeState = {
  packId: EXPRESSIVE_THEME_PACK_ID,
  mode: "calm_m3e",
  pack: EXPRESSIVE_THEME_PACK,
  capabilities: EXPRESSIVE_THEME_PACK.capabilities,
  tokens: VENIRE_DESIGN_TOKENS.expressive,
  energyTheme: null,
  preset: "ptiloSage",
  isEnergy: false,
  isYoin: false,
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
    surfaceBright: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHighest,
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
    inverseSurface: "#E2E3D8",
    inverseOnSurface: "#2E312A",
    scrim: "#000000",
  },
};

export const VenireThemeContext = context<Accessor<VenireThemeState>>(
  () => DEFAULT_FALLBACK_STATE,
);

/** Read the enclosing Venire theme state accessor. Call once in a component body. */
export function useVenireTheme(): Accessor<VenireThemeState> {
  return VenireThemeContext();
}

export interface VenireThemeProviderProps {
  /** Peer theme pack ID (`"material_3_expressive"`, `"venire_energy"`, or custom registered pack). */
  readonly themePackId?: VenireThemePackId;
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  readonly desktopFeel?: boolean;
  readonly contrast?: number;
  readonly scheme?: SchemeVariant;
  readonly motion?: MotionConfig | null;
  readonly motionTier?: VenireMotionTier;
  readonly typography?: Typography | null;
  readonly extraColors?: ColorOverrides | null;
  readonly components?: ComponentDefaults | null;
  /** Explicit null leaves the host clear. An omitted role uses the M3 surface. */
  readonly containerColor?: ColorRole | null;
  /** Optional explicit brightness override for deterministic dual-theme testing. */
  readonly appearanceOverride?: "light" | "dark";
  readonly children?: JSX.Element;
}

export function resolveVenirePackId(
  themePackId?: VenireThemePackId | null,
  preset?: VenirePalettePreset,
): VenireThemePackId {
  if (themePackId) {
    if (VenireThemeRegistry.I.has(themePackId)) return themePackId;
    return parseVenireThemePackId(themePackId);
  }
  return preset === "energy" ? ENERGY_THEME_PACK_ID : EXPRESSIVE_THEME_PACK_ID;
}

function pinAppearanceOverrides(
  colors: VenireResolvedColors,
  extra?: ColorOverrides | null,
): ColorOverrides {
  return {
    ...(extra ?? {}),
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    secondary: colors.secondary,
    onSecondary: colors.onSecondary,
    secondaryContainer: colors.secondaryContainer,
    onSecondaryContainer: colors.onSecondaryContainer,
    tertiary: colors.tertiary,
    onTertiary: colors.onTertiary,
    tertiaryContainer: colors.tertiaryContainer,
    onTertiaryContainer: colors.onTertiaryContainer,
    surface: colors.surface,
    surfaceBright: colors.surfaceBright,
    surfaceContainerLowest: colors.surfaceContainerLowest,
    surfaceContainerLow: colors.surfaceContainerLow,
    surfaceContainer: colors.surfaceContainer,
    surfaceContainerHigh: colors.surfaceContainerHigh,
    surfaceContainerHighest: colors.surfaceContainerHighest,
    onSurface: colors.onSurface,
    onSurfaceVariant: colors.onSurfaceVariant,
    outline: colors.outline,
    outlineVariant: colors.outlineVariant,
    error: colors.error,
    onError: colors.onError,
    inverseSurface: colors.inverseSurface,
    inverseOnSurface: colors.inverseOnSurface,
    scrim: colors.scrim,
  };
}

/**
 * Wraps `nsh-m3` `<ThemeProvider>` and publishes a reactive `VenireThemeState`
 * resolved through `VenireThemeRegistry.I`.
 */
export function VenireThemeProvider(props: VenireThemeProviderProps) {
  const preset = computed<VenirePalettePreset>(() => props.preset ?? "ptiloSage");
  const packId = computed<VenireThemePackId>(() =>
    resolveVenirePackId(props.themePackId, preset()),
  );
  const pack = computed<VenireThemePack>(() => VenireThemeRegistry.I.resolve(packId()));
  const customSeedColor = computed<string | null>(() => props.customSeedColor ?? null);
  const systemAccent = computed(() => accentColor());
  const amoledBlack = computed<boolean>(() => props.amoledBlack ?? false);
  const desktopFeel = computed<boolean>(() => props.desktopFeel !== false);
  const contrast = computed<number>(() => props.contrast ?? 0);
  const scheme = computed<SchemeVariant | undefined>(() => props.scheme);
  const outerMotion = useVenireMotion();
  const effectiveMotionTier = computed<VenireMotionTier>(
    () => props.motionTier ?? outerMotion().tier,
  );
  const motionOverride = computed(() => props.motion ?? null);
  const typography = computed(() => props.typography ?? null);
  const extraColors = computed(() => props.extraColors ?? null);
  const components = computed(() => props.components ?? null);

  const options = computed(() =>
    pack().buildThemeOptions({
      preset: preset(),
      customSeedColor: customSeedColor(),
      systemAccent: systemAccent(),
      amoledBlack: amoledBlack(),
      desktopFeel: desktopFeel(),
      contrast: contrast(),
      scheme: scheme(),
      motion: motionOverride(),
      motionTier: effectiveMotionTier(),
      typography: typography(),
      extraColors: extraColors(),
      components: components(),
    }),
  );

  const resolvedMotion = computed<MotionConfig | null>(
    () =>
      motionOverride() ??
      options().motion ??
      buildVenireM3MotionConfig(effectiveMotionTier()),
  );

  const resolved = computed(() => tryResolveM3Theme(options(), packId()));
  const m3Available = computed(() => resolved().available);
  const appearance = computed<"light" | "dark">(
    () => props.appearanceOverride ?? colorScheme(),
  );

  const state = computed<VenireThemeState>(() => {
    const activePack = pack();
    const isEnergy = activePack.id === ENERGY_THEME_PACK_ID;
    const isYoin = activePack.id === YOIN_THEME_PACK_ID;
    const uiMode: VenireThemeMode = themePackToUiMode(activePack.id);
    const mode = appearance();
    const opts = options();
    return {
      packId: activePack.id,
      mode: uiMode,
      pack: activePack,
      capabilities: activePack.capabilities,
      tokens: activePack.tokens,
      energyTheme: isEnergy ? VENIRE_ENERGY_THEME[mode] : null,
      preset: isEnergy ? "energy" : preset(),
      isEnergy,
      isYoin,
      appearance: mode,
      isDark: mode === "dark",
      amoledBlack: amoledBlack(),
      desktopFeel: desktopFeel(),
      seed: opts.seed ?? VENIRE_PALETTE_PRESETS.ptiloSage.seed,
      colors: resolveVenireThemeColors(resolved().theme, mode, activePack.id),
    };
  });

  return (
    <VenireThemeContext.Provider value={state}>
      {m3Available() ? (
        <ThemeProvider
          seed={options().seed ?? null}
          scheme={options().scheme ?? "tonalSpot"}
          contrast={options().contrast ?? 0}
          colors={
            props.appearanceOverride
              ? pinAppearanceOverrides(state().colors, options().colors)
              : (options().colors ?? null)
          }
          shapes={options().shapes ?? null}
          motion={resolvedMotion()}
          typography={options().typography ?? null}
          components={options().components ?? null}
          containerColor={props.containerColor ?? "surface"}
          style={props.containerColor === null ? { backgroundColor: "transparent" } : undefined}
        >
          {props.children}
        </ThemeProvider>
      ) : (
        props.children
      )}
    </VenireThemeContext.Provider>
  );
}
