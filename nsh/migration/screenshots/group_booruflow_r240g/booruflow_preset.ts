/**
 * BooruFlow (`custom_multi` / `all_prisma`) contracts grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (lines 170-201)
 * - `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart` (lines 337-356)
 * - `vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher_state.dart` (lines 145-146, 238-278)
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_navigation.dart` (lines 24-60)
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart` (lines 27-37, 158-167)
 * - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart` (lines 94-134)
 *
 * Kept strictly inside `group_booruflow/` (zero edits to shared hotspots).
 */

import type { ColorRole } from "nsh-m3";
import type { SiteFeedWorkItem } from "../../../packages/venire-ui/src/components/sites";

export type BooruFlowRating = "S" | "Q" | "E";
export type BooruFlowRatingFilter = "ALL" | BooruFlowRating;
export type BooruFlowSourceId = "all_prisma" | "danbooru" | "yandere" | "gelbooru" | "wallhaven";
export type BooruFlowThemeMode = "sage_dark" | "sage_light" | "energy_dark" | "energy_light";

export const BOORUFLOW_MIN_ASPECT_RATIO = 0.55;
export const BOORUFLOW_MAX_ASPECT_RATIO = 1.85;
export const BOORUFLOW_DEFAULT_ASPECT_RATIO = 0.75;

export function clampAspectRatio(
  raw?: number | null,
  fallback = BOORUFLOW_DEFAULT_ASPECT_RATIO,
): number {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) {
    return fallback;
  }
  return Math.min(BOORUFLOW_MAX_ASPECT_RATIO, Math.max(BOORUFLOW_MIN_ASPECT_RATIO, raw));
}

export interface BooruFlowSourceDef {
  readonly id: BooruFlowSourceId;
  readonly label: string;
  readonly displayName: string;
  readonly accessibilityLabel: string;
}

export const BOORUFLOW_ENABLED_SOURCES: readonly BooruFlowSourceDef[] = [
  { id: "all_prisma", label: "跨源统一", displayName: "全部", accessibilityLabel: "切换到跨源统一搜索" },
  { id: "danbooru", label: "Danbooru", displayName: "Danbooru", accessibilityLabel: "仅查看 Danbooru 来源" },
  { id: "yandere", label: "Yande.re", displayName: "Yande.re", accessibilityLabel: "仅查看 Yande.re 来源" },
  { id: "gelbooru", label: "Gelbooru", displayName: "Gelbooru", accessibilityLabel: "仅查看 Gelbooru 来源" },
  { id: "wallhaven", label: "Wallhaven", displayName: "Wallhaven", accessibilityLabel: "仅查看 Wallhaven 来源" },
];

export interface BooruFlowDockTab {
  readonly id: "discover" | "search" | "library" | "downloads" | "me" | "settings";
  readonly label: string;
  readonly accessibilityLabel: string;
}

/**
 * Exact multi-source BooruFlow dock layout from `ptilo_dock_customization_dialog.dart:94-134`:
 * `hasPluginHome === false` && `allowDiscoverForLegacy === true` ->
 * mobile: `['discover', 'search', 'library', 'downloads', 'me']`
 * (never includes `recommend`, `following`, or `ranking`).
 */
export const BOORUFLOW_MOBILE_DOCK_TABS: readonly BooruFlowDockTab[] = [
  { id: "discover", label: "发现", accessibilityLabel: "切换到发现页" },
  { id: "search", label: "搜索", accessibilityLabel: "切换到跨源搜索页" },
  { id: "library", label: "收藏", accessibilityLabel: "切换到收藏库" },
  { id: "downloads", label: "下载", accessibilityLabel: "切换到下载队列" },
  { id: "me", label: "我的", accessibilityLabel: "切换到我的页面" },
];

export const BOORUFLOW_DESKTOP_RAIL_TABS: readonly BooruFlowDockTab[] = [
  ...BOORUFLOW_MOBILE_DOCK_TABS,
  { id: "settings", label: "设置", accessibilityLabel: "切换到设置页" },
];

export const BOORUFLOW_SITE_PRESET = {
  canonicalKey: "booruflow",
  instanceId: "all_prisma",
  providerId: "multi",
  name: "BooruFlow",
  iconText: "BF",
  subtitle: "多源聚合 · 跨源搜索与去重流",
  archetype: "booru" as const,
  archetypeBadge: "多源",
  topBarPageId: "search",
  defaultHomeTabName: "SEARCH",
  isCustomMultiSource: true,
  hasPluginHome: false,
  enabledSourceCount: 4,
  homeFeeds: [] as const,
  sorts: ["date_desc", "score_desc", "random"] as const,
  contentTypes: ["illustration"] as const,
  booruTitleMode: "SEMANTIC" as const,
} as const;

export interface BooruFlowRatingMeta {
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly containerColor: ColorRole;
  readonly contentColor: ColorRole;
}

export function ratingBadgeMeta(rating: BooruFlowRating): BooruFlowRatingMeta {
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

export const BOORUFLOW_RATING_FILTERS: readonly {
  readonly id: BooruFlowRatingFilter;
  readonly label: string;
  readonly accessibilityLabel: string;
}[] = [
  { id: "ALL", label: "全部", accessibilityLabel: "显示全部评级" },
  { id: "S", label: "S", accessibilityLabel: "筛选安全评级 S" },
  { id: "Q", label: "Q", accessibilityLabel: "筛选敏感评级 Q" },
  { id: "E", label: "E", accessibilityLabel: "筛选成人评级 E" },
];

export interface BooruFlowWorkItem extends SiteFeedWorkItem {
  readonly sourceId: Exclude<BooruFlowSourceId, "all_prisma">;
  readonly sourceDisplayName: string;
  readonly rating: BooruFlowRating;
  readonly md5: string;
}

export function dedupeWorksByMd5<T extends { readonly md5: string }>(
  items: readonly T[],
  enabled: boolean,
): readonly T[] {
  if (!enabled) return items;
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = item.md5.trim().toLowerCase();
    if (!key || !seen.has(key)) {
      if (key) seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export interface BooruFlowFanoutStat {
  readonly sourceId: Exclude<BooruFlowSourceId, "all_prisma">;
  readonly displayName: string;
  readonly resultCount: number;
  readonly elapsedMs: number;
  readonly retried?: boolean;
}

export const BOORUFLOW_FANOUT_STATS: readonly BooruFlowFanoutStat[] = [
  { sourceId: "danbooru", displayName: "Danbooru", resultCount: 2, elapsedMs: 142 },
  { sourceId: "yandere", displayName: "Yande.re", resultCount: 1, elapsedMs: 218, retried: true },
  { sourceId: "gelbooru", displayName: "Gelbooru", resultCount: 1, elapsedMs: 185 },
  { sourceId: "wallhaven", displayName: "Wallhaven", resultCount: 1, elapsedMs: 119 },
];
