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

import type { VenireThemeMode } from "../../tokens/venire_theme";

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
  | "yandere";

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

export function resolveSearchPalette(
  isDark: boolean,
  themeMode: VenireThemeMode = "energy",
): VenireSearchPalette {
  if (themeMode === "calm_m3e") {
    return isDark
      ? {
          surface: "#131823",
          barBg: "#1B202E",
          barBorder: "rgba(104,181,255,0.22)",
          surfaceBright: "#232B3E",
          surfaceContainerHigh: "#232B3E",
          surfaceContainerHighest: "#2C364D",
          secondaryContainer: "#233A57",
          onSecondaryContainer: "#CDE5FF",
          primary: "#68B5FF",
          onPrimary: "#0B1929",
          primaryContainer: "#233A57",
          onPrimaryContainer: "#CDE5FF",
          onSurface: "#F1F5F9",
          onSurfaceVariant: "#A5B4CB",
        }
      : {
          surface: "#F6F9FD",
          barBg: "#FFFFFF",
          barBorder: "rgba(43,140,238,0.18)",
          surfaceBright: "#EDF3FA",
          surfaceContainerHigh: "#EDF3FA",
          surfaceContainerHighest: "#E1EAF6",
          secondaryContainer: "#D6E7FB",
          onSecondaryContainer: "#0B3C6F",
          primary: "#2B8CEE",
          onPrimary: "#FFFFFF",
          primaryContainer: "#D6E7FB",
          onPrimaryContainer: "#0B3C6F",
          onSurface: "#1E293B",
          onSurfaceVariant: "#52627A",
        };
  }
  return isDark
    ? {
        surface: "#000000",
        barBg: "#121419",
        barBorder: "rgba(255,255,255,0.12)",
        surfaceBright: "#252830",
        surfaceContainerHigh: "#1E2024",
        surfaceContainerHighest: "#282B30",
        secondaryContainer: "#282B30",
        onSecondaryContainer: "#F2F3F5",
        primary: "#F2F3F5",
        onPrimary: "#0D0E10",
        primaryContainer: "#233654",
        onPrimaryContainer: "#B8D4FF",
        onSurface: "#F2F3F5",
        onSurfaceVariant: "#9A9EA6",
      }
    : {
        surface: "#FFFFFF",
        barBg: "#FFFFFF",
        barBorder: "rgba(0,0,0,0.08)",
        surfaceBright: "#F3F5F8",
        surfaceContainerHigh: "#E7E9EE",
        surfaceContainerHighest: "#DDE0E7",
        secondaryContainer: "#DDE0E7",
        onSecondaryContainer: "#131518",
        primary: "#131518",
        onPrimary: "#FFFFFF",
        primaryContainer: "#D8E6FF",
        onPrimaryContainer: "#003580",
        onSurface: "#131518",
        onSurfaceVariant: "#5B606B",
      };
}
