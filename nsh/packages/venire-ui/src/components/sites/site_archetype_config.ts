/**
 * Configuration-driven multi-site archetype, home tab, dock layout, and
 * Booru semantic card-title resolver for Venire/Ptilo NSH.
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart`
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_card_settings_scope.dart`
 * - `~/.freya/projects/ptilo/database/ptilo_rust.db` (`navigation.siteDockLayouts`, strictly non-sensitive)
 *
 * Architecture rule (NSH-14 / NSH-18):
 * Zero `if (site === "danbooru")` branches in shared UI components — all site
 * differences flow declaratively through `SitePresetConfig` + `SiteArchetype`.
 */

import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";

export type SiteArchetypeId =
  | "pixiv"
  | "creator_archive"
  | "booru"
  | "comic"
  | "messaging"
  | "social";

export type SiteHomeFeedId = "latest" | "day" | "week" | "month";

export type BooruTitleMode = "SEMANTIC" | "HIDDEN";

export interface SiteHomeTabSpec {
  readonly id: "latest" | "day" | "week" | "month" | "score" | "favorites" | "random";
  readonly label: string;
  readonly popularRange?: "day" | "week" | "month";
  readonly sort: string;
  readonly usesRankingLayout: boolean;
  readonly supportsDate: boolean;
}

export interface SiteDockLayoutOverride {
  readonly dockTabOrder: readonly string[];
  readonly dockHiddenTabs: readonly string[];
  readonly mobileDockTabOrder: readonly string[];
  readonly mobileDockHiddenTabs: readonly string[];
}

export interface SitePresetConfig {
  readonly canonicalKey: string;
  readonly instanceId: string;
  readonly providerId: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle: string;
  readonly archetype: SiteArchetypeId;
  readonly archetypeBadge: string;
  readonly topBarPageId: string;
  readonly defaultHomeTabName: string;
  readonly accentColor: string;
  readonly homeFeeds: readonly SiteHomeFeedId[];
  readonly sorts: readonly string[];
  readonly contentTypes: readonly string[];
  readonly booruTitleMode: BooruTitleMode;
  readonly defaultMaxRating: "GENERAL" | "SENSITIVE" | "QUESTIONABLE" | "EXPLICIT";
  readonly anonymousTagLimit?: number;
}

const GLOBAL_SPINE_TABS = new Set([
  "library",
  "quickReview",
  "stats",
  "me",
  "downloads",
  "settings",
  "browser",
]);

/**
 * Real non-sensitive per-site Dock overrides from `~/.freya/projects/ptilo/database/ptilo_rust.db`
 * (`navigation.siteDockLayouts`).
 */
export const FREYA_SITE_DOCK_LAYOUTS: Readonly<Record<string, SiteDockLayoutOverride>> = {
  danbooru: {
    dockTabOrder: ["recommend", "search", "me", "settings"],
    dockHiddenTabs: ["library", "quickReview", "stats", "downloads"],
    mobileDockTabOrder: ["recommend", "me"],
    mobileDockHiddenTabs: ["search", "library", "quickReview", "stats", "downloads", "settings"],
  },
};

export const DANBOORU_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "danbooru",
  instanceId: "booru.danbooru",
  providerId: "danbooru_v2",
  name: "Danbooru",
  iconText: "DB",
  subtitle: "高精度标签 · 图集池",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: "#2B6CB0",
  homeFeeds: ["latest", "day", "week", "month"],
  sorts: ["date_desc", "date_asc", "score_desc", "updated_desc", "fav_desc", "random"],
  contentTypes: ["illustration", "video"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "SENSITIVE",
  anonymousTagLimit: 2,
};

const TAB_LABELS_ZH: Readonly<Record<string, string>> = {
  recommend: "首页",
  discover: "发现",
  following: "关注",
  search: "搜索",
  ranking: "榜单",
  library: "收藏",
  quickReview: "快览",
  stats: "数据",
  downloads: "下载",
  me: "我的",
  settings: "设置",
};

/**
 * 1:1 port of `resolvePtiloSiteHomeTabs` (`ptilo_site_top_tabs.dart`).
 */
export function resolveSiteHomeTabs(
  preset: Pick<SitePresetConfig, "homeFeeds" | "sorts">,
  maxTabs = 5,
): readonly SiteHomeTabSpec[] {
  const feeds = preset.homeFeeds.length > 0 ? preset.homeFeeds : (["latest"] as const);
  const sorts = preset.sorts;
  const specs: SiteHomeTabSpec[] = [];
  const seen = new Set<string>();

  const addSpec = (spec: SiteHomeTabSpec) => {
    if (specs.length >= maxTabs || seen.has(spec.id)) return;
    seen.add(spec.id);
    specs.push(spec);
  };

  for (const feed of feeds) {
    if (feed === "latest") {
      addSpec({
        id: "latest",
        label: "最新",
        sort: "date_desc",
        usesRankingLayout: false,
        supportsDate: false,
      });
    } else if (feed === "day") {
      addSpec({
        id: "day",
        label: "日榜",
        popularRange: "day",
        sort: "date_desc",
        usesRankingLayout: true,
        supportsDate: true,
      });
    } else if (feed === "week") {
      addSpec({
        id: "week",
        label: "周榜",
        popularRange: "week",
        sort: "date_desc",
        usesRankingLayout: true,
        supportsDate: true,
      });
    } else if (feed === "month") {
      addSpec({
        id: "month",
        label: "月榜",
        popularRange: "month",
        sort: "date_desc",
        usesRankingLayout: true,
        supportsDate: true,
      });
    }
  }

  const hasPopular = feeds.some((f) => f !== "latest");
  const scoreSort = sorts.includes("score_desc")
    ? "score_desc"
    : sorts.includes("score")
      ? "score"
      : undefined;
  const favSort = sorts.includes("fav_desc")
    ? "fav_desc"
    : sorts.includes("favorites")
      ? "favorites"
      : undefined;
  const hasRandom = sorts.includes("random");

  if (scoreSort && (!hasPopular || feeds.length <= 2 || !hasRandom)) {
    addSpec({
      id: "score",
      label: "最高分",
      sort: scoreSort,
      usesRankingLayout: true,
      supportsDate: false,
    });
  }
  if (favSort && (!hasPopular || feeds.length <= 2)) {
    addSpec({
      id: "favorites",
      label: "最多收藏",
      sort: favSort,
      usesRankingLayout: true,
      supportsDate: false,
    });
  }
  if (hasRandom) {
    addSpec({
      id: "random",
      label: "随机",
      sort: "random",
      usesRankingLayout: false,
      supportsDate: false,
    });
  }

  return specs;
}

export function resolveSiteDockLayout(
  canonicalKey: string,
  archetype: SiteArchetypeId,
): {
  readonly desktopTabs: readonly { readonly id: string; readonly label: string }[];
  readonly mobileTabs: readonly { readonly id: string; readonly label: string }[];
} {
  const siteOverride = FREYA_SITE_DOCK_LAYOUTS[canonicalKey];
  const rawDesktop = siteOverride?.dockTabOrder ?? FREYA_PTILO_DEFAULTS.navigation.dockTabOrder;
  const hiddenDesktop = new Set(
    siteOverride?.dockHiddenTabs ?? FREYA_PTILO_DEFAULTS.navigation.dockHiddenTabs,
  );
  const rawMobile =
    siteOverride?.mobileDockTabOrder ?? FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder;
  const hiddenMobile = new Set(
    siteOverride?.mobileDockHiddenTabs ?? FREYA_PTILO_DEFAULTS.navigation.mobileDockHiddenTabs,
  );

  const labelFor = (tabId: string): string => {
    if (tabId === "recommend") {
      return archetype === "pixiv" ? "推荐" : "首页";
    }
    if (tabId === "following" && archetype === "creator_archive") {
      return "关注创作者";
    }
    return TAB_LABELS_ZH[tabId] ?? tabId;
  };

  const allowsTab = (tabId: string): boolean => {
    if (GLOBAL_SPINE_TABS.has(tabId)) return true;
    if (tabId === "recommend") return archetype !== "messaging" && archetype !== "social";
    if (archetype === "booru") return tabId === "search" || tabId === "discover";
    if (archetype === "creator_archive") return tabId === "following" || tabId === "search";
    return true;
  };

  const desktopTabs = rawDesktop
    .filter((id) => !hiddenDesktop.has(id) && allowsTab(id))
    .map((id) => ({ id, label: labelFor(id) }));

  // 1:1 port of `_PtiloFloatingBottomDock._preferredMobileTabs` for booru/comic
  // (`ptilo_floating_bottom_dock.dart:45-63`): without a site override, the mobile
  // Dock uses the archetype's preferred spine, not Pixiv's global mobile order.
  if (!siteOverride && (archetype === "booru" || archetype === "comic")) {
    const preferredBooruMobile = ["recommend", "search", "library", "downloads", "me"];
    return {
      desktopTabs,
      mobileTabs: preferredBooruMobile.map((id) => ({ id, label: labelFor(id) })),
    };
  }

  const mobileTabs = rawMobile
    .filter((id) => !hiddenMobile.has(id) && allowsTab(id))
    .map((id) => ({ id, label: labelFor(id) }));

  return { desktopTabs, mobileTabs };
}

/**
 * 1:1 port of `booruSemanticTitle` (`ptilo_qjs_danbooru.dart`) +
 * `PtiloCardInformation.shouldShowTitleForArtwork` (`ptilo_card_settings_scope.dart`).
 */
export function resolveBooruCardTitle(
  characters: readonly string[],
  copyrights: readonly string[],
  mode: BooruTitleMode = "SEMANTIC",
): string {
  if (mode === "HIDDEN") return "";
  const dedupe = (list: readonly string[]): string[] => {
    const out: string[] = [];
    for (const raw of list) {
      const cleaned = raw.trim().replace(/_/g, " ");
      if (cleaned && !out.some((v) => v.toLowerCase() === cleaned.toLowerCase())) {
        out.push(cleaned);
        if (out.length === 2) break;
      }
    }
    return out;
  };
  const chars = dedupe(characters);
  const works = dedupe(copyrights);
  if (chars.length > 0) {
    const charPart = chars.join(", ");
    if (works.length > 0 && !charPart.toLowerCase().includes(works[0].toLowerCase())) {
      return `${charPart} · ${works[0]}`;
    }
    return charPart;
  }
  return works.join(", ");
}
