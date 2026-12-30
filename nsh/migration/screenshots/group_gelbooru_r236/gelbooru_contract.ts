/**
 * Pure domain contract & responsive layout helpers for Gelbooru (`gelbooru_dapi`).
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_gelbooru.dart` (v1.2.1, pageSize=42)
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (lines 289-297)
 *
 * Single Dart-source seed color (`0xFF0E7490` -> `#0E7490`) lives strictly in
 * `GELBOORU_SITE_PRESET.accentColor` for `ThemeProvider`; all UI colors use `ColorScheme` / `ColorRole`.
 */

import type { ColorRole } from "nsh-m3";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import type {
  SiteFeedWorkItem,
  SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";

export const GELBOORU_BASE_ORIGIN = "https://gelbooru.com" as const;
export const GELBOORU_PAGE_SIZE = 42 as const;

export type GelbooruRating = "general" | "sensitive" | "questionable" | "explicit";
export type GelbooruRatingFilter = "all" | GelbooruRating;
export type GelbooruFeedState = "ready" | "empty" | "error";

export interface GelbooruRatingBadgeMeta {
  readonly code: "G" | "S" | "Q" | "E";
  readonly rating: GelbooruRating;
  readonly label: string;
  readonly containerColor: ColorRole;
  readonly contentColor: ColorRole;
  readonly accessibilityLabel: string;
}

export const GELBOORU_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "gelbooru",
  instanceId: "booru.gelbooru",
  providerId: "gelbooru_dapi",
  name: "Gelbooru",
  iconText: "GB",
  subtitle: "全量标签帖子流",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: "#0E7490",
  homeFeeds: ["latest"],
  sorts: ["date_desc", "date_asc", "score_desc", "updated_desc", "random"],
  contentTypes: ["illustration", "video"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "SENSITIVE",
};

export const GELBOORU_RATING_OPTIONS: readonly {
  readonly id: GelbooruRatingFilter;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "all", label: "全部评级", accessibilityLabel: "显示全部评级" },
  { id: "general", label: "G 全年龄", accessibilityLabel: "筛选 General 全年龄" },
  { id: "sensitive", label: "S 轻微", accessibilityLabel: "筛选 Sensitive 轻微" },
  { id: "questionable", label: "Q 敏感", accessibilityLabel: "筛选 Questionable 敏感" },
  { id: "explicit", label: "E 限制", accessibilityLabel: "筛选 Explicit 限制" },
];

export const GELBOORU_DESKTOP_NAV_ITEMS: readonly {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "recommend", label: "首页", accessibilityLabel: "Gelbooru 首页" },
  { id: "discover", label: "发现", accessibilityLabel: "Gelbooru 发现" },
  { id: "search", label: "搜索", accessibilityLabel: "Gelbooru 搜索" },
  { id: "me", label: "我的", accessibilityLabel: "我的" },
  { id: "settings", label: "设置", accessibilityLabel: "设置" },
];

export const GELBOORU_MOBILE_NAV_ITEMS: readonly {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "recommend", label: "首页", accessibilityLabel: "Gelbooru 首页" },
  { id: "search", label: "搜索", accessibilityLabel: "Gelbooru 搜索" },
  { id: "library", label: "收藏", accessibilityLabel: "收藏" },
  { id: "downloads", label: "下载", accessibilityLabel: "下载" },
  { id: "me", label: "我的", accessibilityLabel: "我的" },
];

/**
 * Mirrors Gelbooru rating normalization in `ptilo_qjs_gelbooru.dart` (`safe` -> `general`).
 */
export function normalizeGelbooruRating(raw?: string): GelbooruRating {
  const token = (raw ?? "general").trim().toLowerCase();
  if (token === "e" || token === "explicit") return "explicit";
  if (token === "q" || token === "questionable") return "questionable";
  if (token === "s" || token === "sensitive") return "sensitive";
  return "general";
}

export function resolveGelbooruRatingBadge(raw?: string): GelbooruRatingBadgeMeta {
  const rating = normalizeGelbooruRating(raw);
  if (rating === "explicit") {
    return {
      code: "E",
      rating,
      label: "E",
      containerColor: "error",
      contentColor: "onError",
      accessibilityLabel: "评级 Explicit",
    };
  }
  if (rating === "questionable") {
    return {
      code: "Q",
      rating,
      label: "Q",
      containerColor: "tertiaryContainer",
      contentColor: "onTertiaryContainer",
      accessibilityLabel: "评级 Questionable",
    };
  }
  if (rating === "sensitive") {
    return {
      code: "S",
      rating,
      label: "S",
      containerColor: "secondaryContainer",
      contentColor: "onSecondaryContainer",
      accessibilityLabel: "评级 Sensitive",
    };
  }
  return {
    code: "G",
    rating,
    label: "G",
    containerColor: "primaryContainer",
    contentColor: "onPrimaryContainer",
    accessibilityLabel: "评级 General",
  };
}

export function buildGelbooruPostUrl(rawId: string): string {
  const cleanId = rawId.replace(/^gb-/i, "").trim();
  return `${GELBOORU_BASE_ORIGIN}/index.php?page=post&s=view&id=${cleanId}`;
}

export function filterGelbooruItems(
  items: readonly SiteFeedWorkItem[],
  query: string,
  ratingFilter: GelbooruRatingFilter,
): readonly SiteFeedWorkItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (ratingFilter !== "all" && normalizeGelbooruRating(item.ratingBadge) !== ratingFilter) {
      return false;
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

export interface GelbooruPaginationResult<T> {
  readonly page: number;
  readonly totalPages: number;
  readonly pageSize: number;
  readonly hasPrev: boolean;
  readonly hasNext: boolean;
  readonly slice: readonly T[];
}

export function paginateGelbooruItems<T>(
  items: readonly T[],
  requestedPage: number,
  perPage = 4,
): GelbooruPaginationResult<T> {
  const safeSize = Math.max(1, perPage);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const page = Math.min(totalPages, Math.max(1, requestedPage));
  const start = (page - 1) * safeSize;
  return {
    page,
    totalPages,
    pageSize: GELBOORU_PAGE_SIZE,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    slice: items.slice(start, start + safeSize),
  };
}

export function computeGelbooruGridMetrics(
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
