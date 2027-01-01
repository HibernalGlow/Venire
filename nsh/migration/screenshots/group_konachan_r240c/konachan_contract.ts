/**
 * Pure domain contract & responsive layout helpers for Konachan (Moebooru).
 * Grounded 1:1 in `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_konachan.dart`.
 *
 * Zero hardcoded hex colors, zero hand-rolled M3 UI primitives.
 */

import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import type { SiteFeedWorkItem } from "../../../packages/venire-ui/src/components/sites";

export type KonachanFeedState = "ready" | "empty" | "error";

export type KonachanRating = "general" | "questionable" | "explicit";

export interface KonachanDetailRouteParams {
  readonly postId: string;
  readonly sourceId: "konachan";
  readonly sourceDisplayName: "Konachan";
  readonly sourceUrl: string;
  readonly artistName: string;
  readonly rating: KonachanRating;
  readonly aspectRatio: number;
  readonly tags: readonly string[];
  readonly bookmarkCount: number;
  readonly mediaHeaders: Readonly<{ readonly Referer: string }>;
}

export interface KonachanGridMetrics {
  readonly columns: number;
  readonly spacing: number;
  readonly horizontalPadding: number;
  readonly cardWidth: number;
}

export const KONACHAN_BASE_ORIGIN = "https://konachan.com" as const;

export const KONACHAN_QUICK_TAGS: readonly string[] = [
  "wallpaper",
  "widescreen",
  "scenery",
  "highres",
  "night_sky",
  "landscape",
];

export const KONACHAN_DESKTOP_NAV_ITEMS: readonly {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "recommend", label: "首页", accessibilityLabel: "Konachan 首页" },
  { id: "discover", label: "发现", accessibilityLabel: "Konachan 发现" },
  { id: "search", label: "搜索", accessibilityLabel: "Konachan 搜索" },
  { id: "me", label: "我的", accessibilityLabel: "我的" },
  { id: "settings", label: "设置", accessibilityLabel: "设置" },
];

export const KONACHAN_MOBILE_NAV_ITEMS: readonly {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "recommend", label: "首页", accessibilityLabel: "Konachan 首页" },
  { id: "search", label: "搜索", accessibilityLabel: "Konachan 搜索" },
  { id: "library", label: "收藏", accessibilityLabel: "收藏" },
  { id: "downloads", label: "下载", accessibilityLabel: "下载" },
  { id: "me", label: "我的", accessibilityLabel: "我的" },
];

export function resolveKonachanRating(ratingBadge?: string): KonachanRating {
  const token = (ratingBadge ?? "S").trim().toUpperCase();
  if (token === "E") return "explicit";
  if (token === "Q") return "questionable";
  return "general";
}

/**
 * Mirrors `createMoebooruSite.mapPost` & `buildWebLinks` in `ptilo_qjs_konachan.dart`.
 */
export function buildKonachanDetailRoute(
  item: SiteFeedWorkItem,
): KonachanDetailRouteParams {
  return {
    postId: item.id,
    sourceId: "konachan",
    sourceDisplayName: "Konachan",
    sourceUrl: `${KONACHAN_BASE_ORIGIN}/post/show/${item.id}`,
    artistName: item.artistName,
    rating: resolveKonachanRating(item.ratingBadge),
    aspectRatio: item.aspectRatio ?? 1.6,
    tags: (item.tags ?? []).map((t) => t.name),
    bookmarkCount: item.bookmarkCount,
    mediaHeaders: { Referer: `${KONACHAN_BASE_ORIGIN}/` },
  };
}

/**
 * Responsive grid metrics:
 * - Mobile (`isCompact` or viewport `< 520pt`): 2 full-width balanced columns,
 *   eliminating the legacy fixed `cardWidth: 170` right-side gap.
 * - Desktop: 3 columns (`>= 760pt`) or 2 columns (`>= 520pt`), reading spacing
 *   from `FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp`.
 */
export function computeKonachanGridMetrics(
  viewportWidth: number,
  isCompact: boolean,
): KonachanGridMetrics {
  const spacing = FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp;
  const horizontalPadding = isCompact ? 12 : 16;
  const railWidth = isCompact ? 0 : 84;
  const contentWidth = Math.max(240, viewportWidth - railWidth - horizontalPadding * 2);
  const columns = isCompact ? 2 : contentWidth >= 720 ? 3 : 2;
  const totalGap = spacing * (columns - 1);
  const cardWidth = Math.floor((contentWidth - totalGap) / columns);
  return { columns, spacing, horizontalPadding, cardWidth };
}

export function filterKonachanItems(
  items: readonly SiteFeedWorkItem[],
  query: string,
  activeTag: string | null,
): readonly SiteFeedWorkItem[] {
  const q = query.trim().toLowerCase();
  const tag = activeTag ? activeTag.trim().toLowerCase() : null;
  if (!q && !tag) return items;
  return items.filter((item) => {
    const tagNames = (item.tags ?? []).map((t) => t.name.toLowerCase());
    if (tag && !tagNames.includes(tag)) return false;
    if (!q) return true;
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
