/**
 * Shared tokens and models for `search_workspace/` atomic components.
 * Shared Energy halo colors/helpers live in `../energy/energy_math` and vector
 * glyph paths live in `../icons/drawVenireGlyph`.
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_bar_and_controls.dart`
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart`
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_type_controls.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme.dart`
 */

import {
  VENIRE_ENERGY_HUE_PAIRS,
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
  type VenireThemeMode,
} from "../../tokens/venire_theme";
import { isExpressiveThemeMode } from "../../tokens/theme_packs";

export type { VenireThemeMode };

export {
  scaleRgbaAlpha,
  VENIRE_ENERGY_HALO_DARK,
  VENIRE_ENERGY_HALO_LIGHT,
} from "../energy/energy_math";

export { drawVenireGlyph as drawSearchGlyph } from "../icons/drawVenireGlyph";

export type PtiloSearchTypeId =
  | "smart"
  | "keyword"
  | "illustId"
  | "artistId"
  | "novelId"
  | "urlJump";

export type PtiloMediaLensId =
  | "all"
  | "illust"
  | "manga"
  | "ugoira"
  | "novel";

export type PtiloSearchSourceId =
  | "pixiv"
  | "all_prisma"
  | "danbooru"
  | "gelbooru"
  | "yandere"
  | "konachan";

export type SearchGlyphName =
  | "search"
  | "sparkle"
  | "tag"
  | "palette"
  | "person"
  | "book"
  | "link"
  | "chevronDown"
  | "close"
  | "tune"
  | "bookmarkAdd"
  | "hub"
  | "globe"
  | "dedupe"
  | "add";

export interface PtiloAutocompleteTag {
  readonly name: string;
  readonly translatedName?: string;
}

export interface PtiloSearchTypeSpec {
  readonly id: PtiloSearchTypeId;
  readonly shortLabel: string;
  readonly title: string;
  readonly placeholder: string;
  readonly glyph: SearchGlyphName;
}

export const PTILO_SEARCH_TYPES: readonly PtiloSearchTypeSpec[] = [
  {
    id: "smart",
    shortLabel: "智能",
    title: "智能识别",
    placeholder: "搜索标签、作品或画师…",
    glyph: "sparkle",
  },
  {
    id: "keyword",
    shortLabel: "关键词",
    title: "关键词搜索",
    placeholder: "输入关键词或标签组合…",
    glyph: "tag",
  },
  {
    id: "illustId",
    shortLabel: "插画ID",
    title: "插画 ID 直达",
    placeholder: "输入 Pixiv 插画 ID…",
    glyph: "palette",
  },
  {
    id: "artistId",
    shortLabel: "画师ID",
    title: "画师 ID 直达",
    placeholder: "输入画师 ID…",
    glyph: "person",
  },
  {
    id: "novelId",
    shortLabel: "小说ID",
    title: "小说 ID 直达",
    placeholder: "输入小说 ID…",
    glyph: "book",
  },
  {
    id: "urlJump",
    shortLabel: "网址",
    title: "网址跳转",
    placeholder: "粘贴作品或站点 URL…",
    glyph: "link",
  },
] as const;

export interface PtiloMediaLensSpec {
  readonly id: PtiloMediaLensId;
  readonly label: string;
}

export const PTILO_MEDIA_LENSES: readonly PtiloMediaLensSpec[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
] as const;

export interface PtiloSearchSourceSpec {
  readonly id: PtiloSearchSourceId;
  readonly label: string;
  readonly glyph: SearchGlyphName;
  readonly isBooru?: boolean;
}

export const PTILO_SEARCH_SOURCES: readonly PtiloSearchSourceSpec[] = [
  { id: "pixiv", label: "Pixiv", glyph: "palette" },
  { id: "all_prisma", label: "跨源统一", glyph: "hub" },
  { id: "danbooru", label: "Danbooru", glyph: "globe", isBooru: true },
  { id: "gelbooru", label: "Gelbooru", glyph: "globe", isBooru: true },
  { id: "yandere", label: "Yande.re", glyph: "globe", isBooru: true },
  { id: "konachan", label: "Konachan", glyph: "globe", isBooru: true },
] as const;

export interface VenireSearchPalette {
  readonly surface: string;
  readonly barBg: string;
  readonly barBorder: string;
  readonly surfaceBright: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
}

import {
  useVenireExpressiveTheme,
  type VenireExpressiveColors,
} from "../expressive/expressive_theme";

/**
 * Single-source search palette derived from active Expressive theme colors
 * (falling back to `VENIRE_EXPRESSIVE_SURFACES` when called outside a reactive tree),
 * `VENIRE_ENERGY_SURFACES`, and `VENIRE_ENERGY_HUE_PAIRS`.
 */
export function resolveSearchPalette(
  isDark: boolean,
  themeMode: VenireThemeMode = "energy",
  expressiveColors?: VenireExpressiveColors,
): VenireSearchPalette {
  if (isExpressiveThemeMode(themeMode)) {
    if (expressiveColors) {
      return {
        surface: expressiveColors.surface,
        barBg: expressiveColors.surfaceContainer,
        barBorder: expressiveColors.outlineVariant,
        surfaceBright: expressiveColors.surfaceContainerHigh,
        surfaceContainerHigh: expressiveColors.surfaceContainerHigh,
        surfaceContainerHighest: expressiveColors.surfaceContainerHighest,
        secondaryContainer: expressiveColors.secondaryContainer,
        onSecondaryContainer: expressiveColors.onSecondaryContainer,
        primary: expressiveColors.primary,
        onPrimary: expressiveColors.onPrimary,
        primaryContainer: expressiveColors.primaryContainer,
        onPrimaryContainer: expressiveColors.onPrimaryContainer,
        onSurface: expressiveColors.onSurface,
        onSurfaceVariant: expressiveColors.onSurfaceVariant,
      };
    }
    const t =
      themeMode === "yoin"
        ? isDark
          ? VENIRE_YOIN_SURFACES.dark
          : VENIRE_YOIN_SURFACES.light
        : isDark
          ? VENIRE_EXPRESSIVE_SURFACES.dark
          : VENIRE_EXPRESSIVE_SURFACES.light;
    return {
      surface: t.canvas,
      barBg: t.surfaceContainer,
      barBorder: t.outlineHairline,
      surfaceBright: t.surfaceHigh,
      surfaceContainerHigh: t.surfaceHigh,
      surfaceContainerHighest: t.surfaceHighest,
      secondaryContainer: t.secondaryContainer,
      onSecondaryContainer: t.onSecondaryContainer,
      primary: t.primary,
      onPrimary: t.onPrimary,
      primaryContainer: t.primaryContainer,
      onPrimaryContainer: t.onPrimaryContainer,
      onSurface: t.onSurface,
      onSurfaceVariant: t.onSurfaceVariant,
    };
  }
  const e = isDark ? VENIRE_ENERGY_SURFACES.dark : VENIRE_ENERGY_SURFACES.light;
  return {
    surface: e.canvas,
    barBg: isDark ? e.surfaceContainer : e.canvas,
    barBorder: e.outlineHairline,
    surfaceBright: e.surfaceHigh,
    surfaceContainerHigh: e.surfaceHigh,
    surfaceContainerHighest: e.neutralTonal,
    secondaryContainer: e.neutralTonal,
    onSecondaryContainer: e.neutralInk,
    primary: e.neutralInk,
    onPrimary: isDark ? e.surfaceLow : e.canvas,
    primaryContainer: isDark
      ? "rgba(49,134,255,0.22)"
      : "rgba(49,134,255,0.14)",
    onPrimaryContainer: isDark
      ? VENIRE_ENERGY_HUE_PAIRS.blue.shifted
      : VENIRE_ENERGY_HUE_PAIRS.blue.core,
    onSurface: e.neutralInk,
    onSurfaceVariant: isDark
      ? "rgba(242,243,245,0.68)"
      : "rgba(24,26,31,0.64)",
  };
}

export function useSearchPalette(
  isDark: () => boolean,
  themeMode: () => VenireThemeMode,
): () => VenireSearchPalette {
  const theme = useVenireExpressiveTheme();
  return () => resolveSearchPalette(isDark(), themeMode(), theme().colors);
}
