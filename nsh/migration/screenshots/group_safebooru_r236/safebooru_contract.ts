/**
 * Pure domain contract & responsive layout helpers for Safebooru (`gelbooru` engine, General-only).
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart` (`_gSiteSafebooru`, lines 177-195)
 * - `nsh/migration/screenshots/safebooru_24r3_probe/App.tsx` (canonical preset & accent `#4F9D69`)
 * - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` (`resolveSiteDockLayout`)
 *
 * Single Dart-source seed color (`#4F9D69`) lives strictly in
 * `SAFEBOORU_SITE_PRESET.accentColor` for `ThemeProvider`; all UI colors use `ColorScheme` / `ColorRole`.
 */

import type { ColorRole } from "nsh-m3";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import type {
  SiteFeedWorkItem,
  SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";

export const SAFEBOORU_BASE_ORIGIN = "https://safebooru.org" as const;
export const SAFEBOORU_PAGE_SIZE = 40 as const;

export type SafebooruRating = "general";
export type SafebooruTagCategoryFilter =
  | "all"
  | "original"
  | "scenery"
  | "portrait"
  | "concept";
export type SafebooruFeedState = "ready" | "empty" | "error";
export type SafebooruThemeVariant = "dark" | "light" | "energy";

export interface SafebooruRatingBadgeMeta {
  readonly code: "G";
  readonly rating: SafebooruRating;
  readonly label: string;
  readonly containerColor: ColorRole;
  readonly contentColor: ColorRole;
  readonly accessibilityLabel: string;
}

export const SAFEBOORU_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "safebooru",
  instanceId: "booru.safebooru",
  providerId: "gelbooru",
  name: "Safebooru",
  iconText: "SA",
  subtitle: "Safebooru DAPI",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: "#4F9D69",
  homeFeeds: ["latest"],
  sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"],
  contentTypes: ["illustration", "video"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "GENERAL",
};

export const SAFEBOORU_FILTER_OPTIONS: readonly {
  readonly id: SafebooruTagCategoryFilter;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "all", label: "全部", accessibilityLabel: "显示全部全年龄作品" },
  { id: "original", label: "原创", accessibilityLabel: "筛选原创标签" },
  { id: "scenery", label: "风景", accessibilityLabel: "筛选风景标签" },
  { id: "portrait", label: "人物", accessibilityLabel: "筛选人物标签" },
  { id: "concept", label: "概念设计", accessibilityLabel: "筛选概念设计标签" },
];

export const SAFEBOORU_DESKTOP_NAV_ITEMS: readonly {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "recommend", label: "首页", accessibilityLabel: "Safebooru 首页" },
  { id: "discover", label: "发现", accessibilityLabel: "Safebooru 发现" },
  { id: "search", label: "搜索", accessibilityLabel: "Safebooru 搜索" },
  { id: "me", label: "我的", accessibilityLabel: "我的" },
  { id: "settings", label: "设置", accessibilityLabel: "设置" },
];

export const SAFEBOORU_MOBILE_NAV_ITEMS: readonly {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "recommend", label: "首页", accessibilityLabel: "Safebooru 首页" },
  { id: "search", label: "搜索", accessibilityLabel: "Safebooru 搜索" },
  { id: "library", label: "收藏", accessibilityLabel: "收藏" },
  { id: "downloads", label: "下载", accessibilityLabel: "下载" },
  { id: "me", label: "我的", accessibilityLabel: "我的" },
];

/**
 * Safebooru is strictly all-ages (`general` / `safe`).
 */
export function normalizeSafebooruRating(_raw?: string): SafebooruRating {
  return "general";
}

export function resolveSafebooruRatingBadge(): SafebooruRatingBadgeMeta {
  return {
    code: "G",
    rating: "general",
    label: "G",
    containerColor: "primaryContainer",
    contentColor: "onPrimaryContainer",
    accessibilityLabel: "全年龄评级 General",
  };
}

export function buildSafebooruPostUrl(rawId: string): string {
  const cleanId = rawId.replace(/^sb-/i, "").trim();
  return `${SAFEBOORU_BASE_ORIGIN}/index.php?page=post&s=view&id=${cleanId}`;
}

export function filterSafebooruItems(
  items: readonly SiteFeedWorkItem[],
  query: string,
  category: SafebooruTagCategoryFilter,
): readonly SiteFeedWorkItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== "all") {
      const catPool = [
        ...item.copyrights,
        ...(item.tags ?? []).map((t) => t.name),
      ].map((s) => s.toLowerCase());
      if (!catPool.some((token) => token.includes(category))) {
        return false;
      }
    }
    if (!q) return true;
    const tagNames = (item.tags ?? []).map((t) => t.name.toLowerCase());
    const haystack = [
      item.id,
      item.artistName,
      ...item.characters,
      ...item.copyrights,
      ...tagNames,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export interface SafebooruPaginationResult<T> {
  readonly page: number;
  readonly totalPages: number;
  readonly pageSize: number;
  readonly hasPrev: boolean;
  readonly hasNext: boolean;
  readonly slice: readonly T[];
}

export function paginateSafebooruItems<T>(
  items: readonly T[],
  requestedPage: number,
  perPage = 4,
): SafebooruPaginationResult<T> {
  const safeSize = Math.max(1, perPage);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const page = Math.min(totalPages, Math.max(1, requestedPage));
  const start = (page - 1) * safeSize;
  return {
    page,
    totalPages,
    pageSize: SAFEBOORU_PAGE_SIZE,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    slice: items.slice(start, start + safeSize),
  };
}

export function resolveSafebooruThemeConfig(variant: SafebooruThemeVariant): {
  readonly isDark: boolean;
  readonly scheme: "tonalSpot" | "vibrant";
  readonly contrast: number;
  readonly label: string;
} {
  if (variant === "light") {
    return { isDark: false, scheme: "tonalSpot", contrast: 0, label: "浅色" };
  }
  if (variant === "energy") {
    return { isDark: true, scheme: "vibrant", contrast: 0.25, label: "Energy" };
  }
  return { isDark: true, scheme: "tonalSpot", contrast: 0, label: "深色" };
}

export function computeSafebooruGridMetrics(
  viewportWidth: number,
  isCompact: boolean,
): {
  readonly columns: number;
  readonly spacing: number;
  readonly horizontalPadding: number;
  readonly cardWidth: number;
} {
  const spacing = FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp;
  const horizontalPadding = isCompact ? 12 : 16;
  const railWidth = isCompact ? 0 : 84;
  const contentWidth = Math.max(240, viewportWidth - railWidth - horizontalPadding * 2);
  const columns = isCompact ? 2 : contentWidth >= 720 ? 3 : 2;
  const totalGap = spacing * (columns - 1);
  const cardWidth = Math.floor((contentWidth - totalGap) / columns);
  return { columns, spacing, horizontalPadding, cardWidth };
}
