/**
 * Yande.re (Moebooru) site preset grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (lines 259-267)
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_yandere.dart` (`yandereQjsManifest`)
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_rust_external_sources.dart` (lines 103-109)
 *
 * Kept inside `group_yandere/` to avoid touching shared hotspot files
 * (`nsh/packages/venire-ui/src/components/sites/*`).
 */

import type { ColorRole } from "nsh-m3";
import type { SitePresetConfig } from "../../../packages/venire-ui/src/components/sites";

export type YandereRating = "S" | "Q" | "E";
export type YandereRatingFilter = "ALL" | YandereRating;

export const YANDERE_MIN_ASPECT_RATIO = 0.55;
export const YANDERE_MAX_ASPECT_RATIO = 1.85;
export const YANDERE_DEFAULT_ASPECT_RATIO = 0.75;

/**
 * Clamp aspect ratio (width / height) to prevent extreme panoramic or tall
 * vertical scans from breaking masonry/grid card layout.
 */
export function clampAspectRatio(
  raw?: number | null,
  fallback = YANDERE_DEFAULT_ASPECT_RATIO,
): number {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) {
    return fallback;
  }
  return Math.min(YANDERE_MAX_ASPECT_RATIO, Math.max(YANDERE_MIN_ASPECT_RATIO, raw));
}

export interface YandereRatingBadgeMeta {
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly containerColor: ColorRole;
  readonly contentColor: ColorRole;
}

export function ratingBadgeMeta(rating: YandereRating): YandereRatingBadgeMeta {
  switch (rating) {
    case "Q":
      return {
        label: "Q",
        accessibilityLabel: "评级 Q 敏感",
        containerColor: "tertiaryContainer",
        contentColor: "onTertiaryContainer",
      };
    case "E":
      return {
        label: "E",
        accessibilityLabel: "评级 E 成人",
        containerColor: "errorContainer",
        contentColor: "onErrorContainer",
      };
    case "S":
    default:
      return {
        label: "S",
        accessibilityLabel: "评级 S 安全",
        containerColor: "secondaryContainer",
        contentColor: "onSecondaryContainer",
      };
  }
}

export const YANDERE_RATING_FILTERS: readonly {
  readonly id: YandereRatingFilter;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "ALL", label: "全部", accessibilityLabel: "显示全部评级" },
  { id: "S", label: "S", accessibilityLabel: "筛选安全评级 S" },
  { id: "Q", label: "Q", accessibilityLabel: "筛选敏感评级 Q" },
  { id: "E", label: "E", accessibilityLabel: "筛选成人评级 E" },
];

export const YANDERE_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "yandere",
  instanceId: "booru.yandere",
  providerId: "moebooru",
  name: "Yande.re",
  iconText: "YD",
  subtitle: "高清原图 · 扫图归档",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  // `ptilo_site_archetype.dart:265` canonical quick-template seed color
  // (`ptilo_rust_external_sources.dart:108` lists descriptor fallback)
  accentColor: "#B83254",
  // Exact `yandereQjsManifest.navigation[0].views` order
  homeFeeds: ["latest", "day", "week", "month"],
  // Exact `yandereQjsManifest.sorts` (no `updated_desc` / `fav_desc`, unlike Danbooru)
  sorts: ["date_desc", "date_asc", "score_desc", "random"],
  // Exact `yandereQjsManifest.contentTypes` (illustration only, unlike Danbooru's illustration+video)
  contentTypes: ["illustration"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "SENSITIVE",
};
