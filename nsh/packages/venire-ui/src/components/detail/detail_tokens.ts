/**
 * EnergyUI & Material 3 Expressive tokens for `Venire` / `Ptilo` Bento Image Detail Page.
 *
 * Grounded 1:1 in:
 * - `flutter/packages/venire_bento_detail/lib/src/bento_surfaces.dart`
 * - `flutter/packages/venire_bento_detail/lib/src/venire_detail_tag_chip.dart`
 * - `flutter/packages/venire_bento_detail/lib/src/venire_bento_detail_surface.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme_pack.dart`
 */

export type DetailBentoVariant =
  | "standard"
  | "hero"
  | "tags"
  | "stats"
  | "comments"
  | "gallery"
  | "extension";

export type VenireDetailTagTone = "normal" | "favorite" | "accent" | "blocked";

export interface VenireDetailScheme {
  readonly isDark: boolean;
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
  readonly error: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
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
  readonly mediaScrim: string;
  readonly onMediaScrim: string;
}

import {
  VENIRE_ENERGY_SURFACES,
import {
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
  type VenireThemeMode,
} from "../../tokens/venire_theme";
import { isExpressiveThemeMode } from "../../tokens/theme_packs";
} from "../../tokens/venire_theme";

export const VENIRE_DETAIL_SCHEME_DARK: VenireDetailScheme = {
  isDark: true,
  // Detail accent cyan intentionally preserved for tags/chips/links (differs from chrome/settings neutralInk).
  primary: "#89CEEB",
  onPrimary: "#003544",
  primaryContainer: "#004D62",
  onPrimaryContainer: "#BAEAFF",
  secondary: "#B3CAD5",
  onSecondary: "#1E333C",
  secondaryContainer: "#354A53",
  onSecondaryContainer: "#CFE6F1",
  tertiary: "#C4C2EA",
  onTertiary: "#2D2D4D",
  tertiaryContainer: "#444465",
  onTertiaryContainer: "#E2DFFF",
  error: "#FF5A52",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  surface: VENIRE_ENERGY_SURFACES.dark.canvas,
  surfaceContainerLowest: VENIRE_ENERGY_SURFACES.dark.canvas,
  surfaceContainerLow: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
  surfaceContainer: VENIRE_ENERGY_SURFACES.dark.surfaceContainer,
  surfaceContainerHigh: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
  surfaceContainerHighest: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
  onSurface: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  onSurfaceVariant: "#9A9EA6",
  outline: "#767C88",
  outlineVariant: VENIRE_ENERGY_SURFACES.dark.outlineHairline,
  mediaScrim: "rgba(0, 0, 0, 0.7200)",
  onMediaScrim: VENIRE_ENERGY_SURFACES.dark.neutralInk,
};

export const VENIRE_DETAIL_SCHEME_LIGHT: VenireDetailScheme = {
  isDark: false,
  primary: "#006781",
  onPrimary: "#FFFFFF",
  primaryContainer: "#BAEAFF",
  onPrimaryContainer: "#001F28",
  secondary: "#4C616B",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#CFE6F1",
  onSecondaryContainer: "#071E26",
  tertiary: "#5B5B7E",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#E2DFFF",
  onTertiaryContainer: "#181837",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  surface: VENIRE_ENERGY_SURFACES.light.canvas,
  surfaceContainerLowest: VENIRE_ENERGY_SURFACES.light.canvas,
  surfaceContainerLow: VENIRE_ENERGY_SURFACES.light.surfaceLow,
  surfaceContainer: VENIRE_ENERGY_SURFACES.light.surfaceContainer,
  surfaceContainerHigh: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
  surfaceContainerHighest: VENIRE_ENERGY_SURFACES.light.neutralTonal,
  onSurface: VENIRE_ENERGY_SURFACES.light.neutralInk,
  onSurfaceVariant: "#5B606B",
  outline: "#6D737F",
  outlineVariant: VENIRE_ENERGY_SURFACES.light.outlineHairline,
  mediaScrim: "rgba(19, 20, 23, 0.6200)",
  onMediaScrim: VENIRE_ENERGY_SURFACES.light.canvas,
};

export const VENIRE_DETAIL_SCHEME_CALM_DARK: VenireDetailScheme = {
  isDark: true,
  primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
  onPrimary: "#1B3704",
  primaryContainer: "#314E19",
  onPrimaryContainer: "#C9EEA7",
  secondary: "#C1CEB1",
  onSecondary: "#2A3420",
  secondaryContainer: "#414B35",
  onSecondaryContainer: "#DDEAC9",
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
  tertiaryContainer: "#1E4E4F",
  onTertiaryContainer: "#BCEBEC",
  error: "#FFB4AB",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  surface: "#11140E",
  surfaceContainerLowest: "#0C0F0A",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E211A",
  surfaceContainerHigh: "#282B24",
  surfaceContainerHighest: "#33362E",
  onSurface: "#E2E3D8",
  onSurfaceVariant: "#C4C8BA",
  outline: "#8E9285",
  outlineVariant: "#44483E",
  mediaScrim: "rgba(12, 15, 10, 0.7200)",
  onMediaScrim: "#E2E3D8",
};

export const VENIRE_DETAIL_SCHEME_CALM_LIGHT: VenireDetailScheme = {
  isDark: false,
  primary: "#47672E",
  onPrimary: "#FFFFFF",
  primaryContainer: "#C9EEA7",
  onPrimaryContainer: "#0C2000",
  secondary: "#58624B",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#DDEAC9",
  onSecondaryContainer: "#161E0C",
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  surface: "#F9FAEF",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F3F5EA",
  surfaceContainer: "#EDEFE4",
  surfaceContainerHigh: "#E7E9DE",
  surfaceContainerHighest: "#E1E3D8",
  onSurface: "#191D16",
  onSurfaceVariant: "#44483E",
  outline: "#6B7065",
  outlineVariant: "#C4C8BA",
  mediaScrim: "rgba(25, 29, 22, 0.6200)",
  onMediaScrim: "#FFFFFF",
};

export type VenireDetailPalette = "default" | "ptilo_sage";

/** Exact `VenireTheme.build(preset: VenirePalettePreset.ptiloSage)` dark scheme. */
export const VENIRE_DETAIL_SCHEME_SAGE_DARK: VenireDetailScheme = {
  isDark: true,
  primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
  onPrimary: "#1B3704",
  primaryContainer: "#314E19",
  onPrimaryContainer: "#C9EEA7",
  secondary: "#C1CEB1",
  onSecondary: "#2A3420",
  secondaryContainer: "#414B35",
  onSecondaryContainer: "#DDEAC9",
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
  tertiaryContainer: "#1E4E4F",
  onTertiaryContainer: "#BCEBEC",
  error: "#FFB4AB",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  surface: "#11140E",
  surfaceContainerLowest: "#0C0F0A",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E211A",
  surfaceContainerHigh: "#282B24",
  surfaceContainerHighest: "#33362E",
  onSurface: "#E2E3D8",
  onSurfaceVariant: "#C4C8BA",
  outline: "#8E9285",
  outlineVariant: "#44483E",
  mediaScrim: "rgba(12, 15, 10, 0.7200)",
  onMediaScrim: "#E2E3D8",
};

/** Exact `VenireTheme.build(preset: VenirePalettePreset.ptiloSage)` light scheme. */
export const VENIRE_DETAIL_SCHEME_SAGE_LIGHT: VenireDetailScheme = {
  isDark: false,
  primary: "#47672E",
  onPrimary: "#FFFFFF",
  primaryContainer: "#C9EEA7",
  onPrimaryContainer: "#0C2000",
  secondary: "#58624B",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#DDEAC9",
  onSecondaryContainer: "#161E0C",
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  surface: "#F9FAEF",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F3F5EA",
  surfaceContainer: "#EDEFE4",
  surfaceContainerHigh: "#E7E9DE",
  surfaceContainerHighest: "#E1E3D8",
  onSurface: "#191D16",
  onSurfaceVariant: "#44483E",
  outline: "#6B7065",
  outlineVariant: "#C4C8BA",
  mediaScrim: "rgba(25, 29, 22, 0.6200)",
  onMediaScrim: "#FFFFFF",
};

const VENIRE_DETAIL_SCHEME_YOIN_DARK: VenireDetailScheme = {
  isDark: true,
  primary: VENIRE_YOIN_SURFACES.dark.primary,
  onPrimary: VENIRE_YOIN_SURFACES.dark.onPrimary,
  primaryContainer: VENIRE_YOIN_SURFACES.dark.primaryContainer,
  onPrimaryContainer: VENIRE_YOIN_SURFACES.dark.onPrimaryContainer,
  secondary: "#CCC2DC",
  onSecondary: "#332D41",
  secondaryContainer: VENIRE_YOIN_SURFACES.dark.secondaryContainer,
  onSecondaryContainer: VENIRE_YOIN_SURFACES.dark.onSecondaryContainer,
  tertiary: VENIRE_YOIN_SURFACES.dark.tertiary,
  onTertiary: "#492532",
  tertiaryContainer: VENIRE_YOIN_SURFACES.dark.tertiaryContainer,
  onTertiaryContainer: "#FFD8E4",
  error: VENIRE_YOIN_SURFACES.dark.error,
  errorContainer: "#8C1D18",
  onErrorContainer: "#F9DEDC",
  surface: VENIRE_YOIN_SURFACES.dark.canvas,
  surfaceContainerLowest: "#0F0D13",
  surfaceContainerLow: VENIRE_YOIN_SURFACES.dark.surfaceLow,
  surfaceContainer: VENIRE_YOIN_SURFACES.dark.surfaceContainer,
  surfaceContainerHigh: VENIRE_YOIN_SURFACES.dark.surfaceHigh,
  surfaceContainerHighest: VENIRE_YOIN_SURFACES.dark.surfaceHighest,
  onSurface: VENIRE_YOIN_SURFACES.dark.onSurface,
  onSurfaceVariant: VENIRE_YOIN_SURFACES.dark.onSurfaceVariant,
  outline: "#938F99",
  outlineVariant: VENIRE_YOIN_SURFACES.dark.borderHex,
  mediaScrim: "rgba(20, 18, 24, 0.7200)",
  onMediaScrim: "#FFFFFF",
};

const VENIRE_DETAIL_SCHEME_YOIN_LIGHT: VenireDetailScheme = {
  isDark: false,
  primary: VENIRE_YOIN_SURFACES.light.primary,
  onPrimary: VENIRE_YOIN_SURFACES.light.onPrimary,
  primaryContainer: VENIRE_YOIN_SURFACES.light.primaryContainer,
  onPrimaryContainer: VENIRE_YOIN_SURFACES.light.onPrimaryContainer,
  secondary: "#625B71",
  onSecondary: "#FFFFFF",
  secondaryContainer: VENIRE_YOIN_SURFACES.light.secondaryContainer,
  onSecondaryContainer: VENIRE_YOIN_SURFACES.light.onSecondaryContainer,
  tertiary: VENIRE_YOIN_SURFACES.light.tertiary,
  onTertiary: "#FFFFFF",
  tertiaryContainer: VENIRE_YOIN_SURFACES.light.tertiaryContainer,
  onTertiaryContainer: "#31111D",
  error: VENIRE_YOIN_SURFACES.light.error,
  errorContainer: "#F9DEDC",
  onErrorContainer: "#410E0B",
  surface: VENIRE_YOIN_SURFACES.light.canvas,
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: VENIRE_YOIN_SURFACES.light.surfaceLow,
  surfaceContainer: VENIRE_YOIN_SURFACES.light.surfaceContainer,
  surfaceContainerHigh: VENIRE_YOIN_SURFACES.light.surfaceHigh,
  surfaceContainerHighest: VENIRE_YOIN_SURFACES.light.surfaceHighest,
  onSurface: VENIRE_YOIN_SURFACES.light.onSurface,
  onSurfaceVariant: VENIRE_YOIN_SURFACES.light.onSurfaceVariant,
  outline: "#79747E",
  outlineVariant: VENIRE_YOIN_SURFACES.light.borderHex,
  mediaScrim: "rgba(28, 27, 31, 0.6200)",
  onMediaScrim: "#FFFFFF",
};

export function getDetailScheme(
  isDark: boolean,
  themeMode: VenireThemeMode = "energy",
  palette: VenireDetailPalette = "default",
): VenireDetailScheme {
  if (palette === "ptilo_sage") {
    return isDark ? VENIRE_DETAIL_SCHEME_SAGE_DARK : VENIRE_DETAIL_SCHEME_SAGE_LIGHT;
  }
  if (themeMode === "yoin") {
    return isDark ? VENIRE_DETAIL_SCHEME_YOIN_DARK : VENIRE_DETAIL_SCHEME_YOIN_LIGHT;
  }
  if (isExpressiveThemeMode(themeMode)) {
    return isDark ? VENIRE_DETAIL_SCHEME_CALM_DARK : VENIRE_DETAIL_SCHEME_CALM_LIGHT;
  }
  return isDark ? VENIRE_DETAIL_SCHEME_DARK : VENIRE_DETAIL_SCHEME_LIGHT;
}

/** Structural subset of `VenireResolvedColors` to avoid circular imports with `expressive_theme.tsx`. */
export interface ExpressiveThemeColorSource {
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
  readonly errorContainer?: string;
  readonly onErrorContainer?: string;
}

/**
 * Projects live `useVenireExpressiveTheme().colors` into `VenireDetailScheme` so
 * Bento detail surfaces, chips, action cards, and toolbars inherit the active app
 * palette (dynamic color / EnergyUI / preset) instead of falling back to olive sage.
 */

/** Applies pure-black AMOLED surface overrides when dark mode and AMOLED are both enabled. */
export function applyDetailAmoledOverride(
  scheme: VenireDetailScheme,
  isDark: boolean,
  amoledBlack: boolean,
): VenireDetailScheme {
  if (!isDark || !amoledBlack) return scheme;
  return {
    ...scheme,
    surface: "#000000",
    surfaceContainerLowest: "#000000",
    surfaceContainerLow: "#0A0C0E",
    mediaScrim: "rgba(0, 0, 0, 0.7800)",
  };
}

export function detailSchemeFromExpressiveColors(
  colors: ExpressiveThemeColorSource,
  isDark: boolean,
  amoledBlack = false,
): VenireDetailScheme {
  const base: VenireDetailScheme = {
    isDark,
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
    error: colors.error,
    errorContainer:
      colors.errorContainer ?? (isDark ? "#93000A" : "#FFDAD6"),
    onErrorContainer:
      colors.onErrorContainer ?? (isDark ? "#FFDAD6" : "#410002"),
    surface: colors.surface,
    surfaceContainerLowest: colors.surfaceContainerLowest,
    surfaceContainerLow: colors.surfaceContainerLow,
    surfaceContainer: colors.surfaceContainer,
    surfaceContainerHigh: colors.surfaceContainerHigh,
    surfaceContainerHighest: colors.surfaceContainerHighest,
    onSurface: colors.onSurface,
    onSurfaceVariant: colors.onSurfaceVariant,
    outline: colors.outline,
    outlineVariant: colors.outlineVariant,
    mediaScrim: detailHexAlpha(
      isDark ? colors.surfaceContainerLowest : colors.onSurface,
      isDark ? 0.72 : 0.62,
    ),
    onMediaScrim: isDark ? colors.onSurface : colors.surfaceContainerLowest,
  };
  return applyDetailAmoledOverride(base, isDark, amoledBlack);
}

export function detailParseHex(hex: string | undefined | null): [number, number, number] {
  if (typeof hex !== "string" || !hex) return [0, 0, 0];
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function detailHexAlpha(hex: string | undefined | null, alpha: number): string {
  const [r, g, b] = detailParseHex(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(4)})`;
}

export function detailAlphaBlend(fgHex: string, fgAlpha: number, bgHex: string): string {
  const [fr, fg, fb] = detailParseHex(fgHex);
  const [br, bg, bb] = detailParseHex(bgHex);
  const a = Math.max(0, Math.min(1, fgAlpha));
  const inv = 1 - a;
  const h = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${h(fr * a + br * inv)}${h(fg * a + bg * inv)}${h(fb * a + bb * inv)}`;
}

export interface BentoCornerRadii {
  readonly borderTopLeftRadius: number;
  readonly borderTopRightRadius: number;
  readonly borderBottomLeftRadius: number;
  readonly borderBottomRightRadius: number;
}

/** Exact port of `DetailBentoSurface` switch in `bento_surfaces.dart`. */
export function resolveDetailBentoStyle(
  variant: DetailBentoVariant,
  scheme: VenireDetailScheme,
  defaultRadius = 20,
): { bg: string; borderColor: string; radii: BentoCornerRadii } {
  switch (variant) {
    case "hero":
      return {
        bg: scheme.surfaceContainerHigh,
        borderColor: detailHexAlpha(scheme.primary, 0.22),
        radii: {
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderBottomLeftRadius: 16,
          borderBottomRightRadius: 28,
        },
      };
    case "tags":
      return {
        bg: scheme.surfaceContainer,
        borderColor: detailHexAlpha(scheme.outlineVariant, 0.24),
        radii: {
          borderTopLeftRadius: 26,
          borderTopRightRadius: 14,
          borderBottomLeftRadius: 14,
          borderBottomRightRadius: 26,
        },
      };
    case "stats":
      return {
        bg: scheme.surfaceContainerLow,
        borderColor: detailHexAlpha(scheme.secondary, 0.2),
        radii: {
          borderTopLeftRadius: 14,
          borderTopRightRadius: 26,
          borderBottomLeftRadius: 26,
          borderBottomRightRadius: 14,
        },
      };
    case "comments":
      return {
        bg: scheme.surfaceContainerLow,
        borderColor: detailHexAlpha(scheme.tertiary, 0.2),
        radii: {
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          borderBottomLeftRadius: 8,
          borderBottomRightRadius: 24,
        },
      };
    case "gallery":
      return {
        bg: detailHexAlpha(scheme.surfaceContainerHigh, 0.72),
        borderColor: detailHexAlpha(scheme.outlineVariant, 0.2),
        radii: {
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          borderBottomLeftRadius: 26,
          borderBottomRightRadius: 26,
        },
      };
    case "extension":
      return {
        bg: detailAlphaBlend(scheme.secondaryContainer, 0.24, scheme.surfaceContainer),
        borderColor: detailHexAlpha(scheme.secondary, 0.24),
        radii: {
          borderTopLeftRadius: 12,
          borderTopRightRadius: 24,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 12,
        },
      };
    case "standard":
    default:
      return {
        bg: scheme.surfaceContainer,
        borderColor: detailHexAlpha(scheme.outlineVariant, 0.22),
        radii: {
          borderTopLeftRadius: defaultRadius,
          borderTopRightRadius: defaultRadius,
          borderBottomLeftRadius: defaultRadius,
          borderBottomRightRadius: defaultRadius,
        },
      };
  }
}

export interface DetailTagItem {
  readonly label: string;
  readonly translatedLabel?: string;
  readonly tone?: VenireDetailTagTone;
  readonly prefixText?: string;
  readonly selected?: boolean;
}

export interface DetailStatItem {
  readonly label: string;
  readonly value: string;
}

export interface DetailCommentItem {
  readonly authorId?: number;
  readonly parentCommentId?: string;
  readonly replies?: readonly DetailCommentItem[];
  readonly id: string;
  readonly author: string;
  readonly timestamp: string;
  readonly text: string;
}

export interface DetailRelatedArtworkItem {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly coverUrl?: string | import("nsh").ImageAsset;
  readonly pageCount?: number;
  readonly tintHex?: string;
}

export const detailPageLimit = 200;

export interface PtiloArtworkDetailData {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly artistHandle?: string;
  readonly artistInitial: string;
  readonly artistAccentHex?: string;
  readonly pageCount: number;
  readonly likes?: number;
  readonly bookmarks: number;
  readonly views: number;
  readonly resolution: string;
  readonly publishDate: string;
  readonly sourceId?: string;
  readonly translatedTitle?: string;
  readonly translatedArtistName?: string;
  readonly sourceLabel?: string;
  readonly seriesTitle?: string;
  readonly pixivUserId?: string;
  readonly description?: string;
  readonly tags: readonly DetailTagItem[];
  readonly comments?: readonly DetailCommentItem[];
  readonly commentPreviewOrder?: readonly number[];
  readonly artistWorks?: readonly DetailRelatedArtworkItem[];
  readonly relatedWorks?: readonly DetailRelatedArtworkItem[];
  readonly pageColors?: readonly string[];
  readonly pageImages?: readonly (string | import("nsh").ImageAsset | undefined)[];
  /** Unified per-page media descriptors (`image` | `video` | `ugoira`) for Detail & Reader playback. */
  readonly mediaItems?: readonly import("./media_playback_session").VenireMediaDescriptor[];
  /** Explicit Pixiv Ugoira flags so Detail & Reader resolve animation metadata without URL hacks. */
  readonly isUgoira?: boolean;
  readonly ugoiraIllustId?: number;
  /** Original, non-compacted slots for the native Reader. */
  readonly readerSlots?: readonly string[];
  readonly seriesId?: number;
  /** Optional Rossi / Breeze comic extensions (`NSH-93`). */
  readonly breezePluginId?: string;
  /** Layout hint for covers without a reported pixel resolution. */
  readonly coverAspectRatio?: number;
  readonly breezeComments?: boolean;
  /** Present only for online entries whose plugin enables getPreview. */
  readonly breezePreviewExtern?: Readonly<Record<string, unknown>>;
  readonly breezeMetadata?: {cover?: unknown; creator?: unknown; titleMeta?: unknown; metadata?: unknown};
  readonly comicId?: string;
  readonly chapters?: readonly import("./PtiloComicChaptersModule").ComicChapterItem[];
  readonly lastReadChapterId?: string;
  readonly lastReadPageIndex?: number;
  readonly isFollowedComic?: boolean;
  readonly folderIds?: readonly string[];
  readonly cloudFavorited?: boolean;
  readonly readChapterIds?: readonly string[];
  readonly downloadedChapterIds?: readonly string[];
}

/**
 * Theme-derived fallback tints for multi-page artwork thumbnails when a page
 * has neither a loaded image nor an explicit accent tint.
 */
export function getDetailThumbnailFallbackTints(
  scheme: VenireDetailScheme,
): readonly string[] {
  return [
    scheme.surfaceContainerHigh,
    scheme.primaryContainer,
    scheme.secondaryContainer,
    scheme.tertiaryContainer,
  ];
}

/** @deprecated Use `getDetailThumbnailFallbackTints(scheme)` for live dynamic color. */
export const DETAIL_THUMBNAIL_FALLBACK_TINTS = [
  VENIRE_EXPRESSIVE_SURFACES.light.surfaceHighest,
  VENIRE_EXPRESSIVE_SURFACES.light.secondaryContainer,
  VENIRE_EXPRESSIVE_SURFACES.light.primaryContainer,
  VENIRE_EXPRESSIVE_SURFACES.light.surfaceContainer,
] as const;

export function detailHeartBounceScale(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  if (k < 0.2) {
    return 1.0 - (0.2 * k) / 0.2;
  }
  if (k < 0.6) {
    return 0.8 + (0.44 * (k - 0.2)) / 0.4;
  }
  return 1.24 - (0.24 * (k - 0.6)) / 0.4;
}
