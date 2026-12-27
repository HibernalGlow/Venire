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
}

export const VENIRE_DETAIL_SCHEME_DARK: VenireDetailScheme = {
  isDark: true,
  primary: "#F2F3F5",
  onPrimary: "#0D0E10",
  primaryContainer: "#23262C",
  onPrimaryContainer: "#F5F6F8",
  secondary: "#B5BAC4",
  onSecondary: "#131518",
  secondaryContainer: "#1D1F24",
  onSecondaryContainer: "#F2F3F5",
  tertiary: "#8AAEFF",
  onTertiary: "#0E1526",
  tertiaryContainer: "#202430",
  onTertiaryContainer: "#D7E2FF",
  error: "#FFB4AB",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
  surface: "#000000",
  surfaceContainerLowest: "#000000",
  surfaceContainerLow: "#0D0E10",
  surfaceContainer: "#151619",
  surfaceContainerHigh: "#1E2024",
  surfaceContainerHighest: "#25282E",
  onSurface: "#F2F3F5",
  onSurfaceVariant: "#8E939D",
  outline: "#3A3E46",
  outlineVariant: "#26292E",
};

export const VENIRE_DETAIL_SCHEME_LIGHT: VenireDetailScheme = {
  isDark: false,
  primary: "#181A1F",
  onPrimary: "#FFFFFF",
  primaryContainer: "#E7E9EF",
  onPrimaryContainer: "#131518",
  secondary: "#4D525D",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#ECEEF3",
  onSecondaryContainer: "#181A1F",
  tertiary: "#2B6BE6",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#EAEFF9",
  onTertiaryContainer: "#1D3566",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
  surface: "#FFFFFF",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F7F8FA",
  surfaceContainer: "#F0F2F5",
  surfaceContainerHigh: "#E7E9EE",
  surfaceContainerHighest: "#E0E3EA",
  onSurface: "#181A1F",
  onSurfaceVariant: "#5B606B",
  outline: "#C5CBD6",
  outlineVariant: "#DFE2E8",
};

import type { VenireThemeMode } from "../../tokens/venire_theme";

export const VENIRE_DETAIL_SCHEME_CALM_DARK: VenireDetailScheme = {
  isDark: true,
  primary: "#68B5FF",
  onPrimary: "#0B1929",
  primaryContainer: "#233A57",
  onPrimaryContainer: "#CDE5FF",
  secondary: "#A5B4CB",
  onSecondary: "#131823",
  secondaryContainer: "#233A57",
  onSecondaryContainer: "#CDE5FF",
  tertiary: "#68B5FF",
  onTertiary: "#0B1929",
  tertiaryContainer: "#1E2F47",
  onTertiaryContainer: "#D6E7FB",
  error: "#FB7185",
  errorContainer: "#4C1D24",
  onErrorContainer: "#FFE4E6",
  surface: "#131823",
  surfaceContainerLowest: "#0D111A",
  surfaceContainerLow: "#161C29",
  surfaceContainer: "#1B202E",
  surfaceContainerHigh: "#232B3E",
  surfaceContainerHighest: "#2C364D",
  onSurface: "#F1F5F9",
  onSurfaceVariant: "#A5B4CB",
  outline: "#6E7F99",
  outlineVariant: "rgba(255,255,255,0.07)",
};

export const VENIRE_DETAIL_SCHEME_CALM_LIGHT: VenireDetailScheme = {
  isDark: false,
  primary: "#2B8CEE",
  onPrimary: "#FFFFFF",
  primaryContainer: "#D6E7FB",
  onPrimaryContainer: "#0B3C6F",
  secondary: "#52627A",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#D6E7FB",
  onSecondaryContainer: "#0B3C6F",
  tertiary: "#2B8CEE",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#E4EFFC",
  onTertiaryContainer: "#0B3C6F",
  error: "#E11D48",
  errorContainer: "#FFE4E6",
  onErrorContainer: "#881337",
  surface: "#F6F9FD",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F6F9FD",
  surfaceContainer: "#FFFFFF",
  surfaceContainerHigh: "#EDF3FA",
  surfaceContainerHighest: "#E1EAF6",
  onSurface: "#1E293B",
  onSurfaceVariant: "#52627A",
  outline: "#8C9BB0",
  outlineVariant: "rgba(15,23,42,0.06)",
};

export function getDetailScheme(
  isDark: boolean,
  themeMode: VenireThemeMode = "energy",
): VenireDetailScheme {
  if (themeMode === "calm_m3e") {
    return isDark ? VENIRE_DETAIL_SCHEME_CALM_DARK : VENIRE_DETAIL_SCHEME_CALM_LIGHT;
  }
  return isDark ? VENIRE_DETAIL_SCHEME_DARK : VENIRE_DETAIL_SCHEME_LIGHT;
}

export function detailParseHex(hex: string): [number, number, number] {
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

export function detailHexAlpha(hex: string, alpha: number): string {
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
  readonly id: string;
  readonly author: string;
  readonly timestamp: string;
  readonly text: string;
}

export interface PtiloArtworkDetailData {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly artistHandle?: string;
  readonly artistInitial: string;
  readonly artistAccentHex?: string;
  readonly pageCount: number;
  readonly likes: number;
  readonly bookmarks: number;
  readonly views: number;
  readonly resolution: string;
  readonly publishDate: string;
  readonly sourceLabel?: string;
  readonly description?: string;
  readonly tags: readonly DetailTagItem[];
  readonly comments?: readonly DetailCommentItem[];
  readonly pageColors?: readonly string[];
  readonly pageImages?: readonly string[];
}

export const DETAIL_THUMBNAIL_FALLBACK_TINTS = [
  "#DDE5D2",
  "#BFE9EE",
  "#CDE9A3",
  "#D8E6C5",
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
