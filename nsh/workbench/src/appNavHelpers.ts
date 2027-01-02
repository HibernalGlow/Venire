import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { PtiloTopBarActionItem } from "../../packages/venire-ui/src/components/chrome";
import type { VenireSegmentOption } from "../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { PtiloTopBarEditorActionMeta } from "../../packages/site-shell/src/shell/ptilo_top_bar_editor";
import type { FeedTabKey } from "./ptiloBackend";

export type PtiloShellNavId =
  | "recommend"
  | "discover"
  | "ranking"
  | "following"
  | "library"
  | "me"
  | "stats"
  | "downloads"
  | "settings"
  | "search"
  | "quickReview"
  | "wulfperl";

export const TOP_CUSTOMIZER_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  { id: "bubble", label: "工作区气泡", glyph: "apps", defaultPlacement: "visible", isSlotPlaceholder: true },
  { id: "uiMode", label: "切换模式", glyph: "apps", defaultPlacement: "visible" },
  { id: "sync", label: "同步", glyph: "refresh", defaultPlacement: "visible" },
  { id: "settings", label: "设置", glyph: "settings", defaultPlacement: "visible" },
  { id: "search", label: "搜索", glyph: "search", defaultPlacement: "hidden" },
  { id: "quickReview", label: "回顾", glyph: "play", defaultPlacement: "hidden" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "hidden" },
];

export const ROSSI_TOP_BAR_METAS: readonly PtiloTopBarEditorActionMeta[] =
  TOP_CUSTOMIZER_ACTION_METAS.filter(m=>["bubble","uiMode","settings"].includes(m.id))
    .map(m=>m.id==="bubble" ? m : {...m,defaultPlacement:"hidden" as const});

export const ROSSI_DISCOVER_PAGE_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  { id: "jump", label: "跳页", glyph: "layers", defaultPlacement: "visible" },
  { id: "layout", label: "瀑布流 / 布局", glyph: "list", defaultPlacement: "visible" },
  { id: "search", label: "搜此源", glyph: "search", defaultPlacement: "visible" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "visible" },
  { id: "customize", label: "自定义顶部功能区", glyph: "settings", defaultPlacement: "overflow" },
];

export const FOLLOWING_PAGE_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  { id: "quickReview", label: "快速回顾", glyph: "play", defaultPlacement: "visible" },
  { id: "reorder", label: "定制小组件布局", glyph: "sliders", defaultPlacement: "overflow" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "visible" },
  { id: "filter", label: "筛选与更多", glyph: "more", defaultPlacement: "visible" },
  { id: "customize", label: "自定义顶部功能区", glyph: "settings", defaultPlacement: "overflow" },
];

export const RECOMMEND_PAGE_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  { id: "quickReview", label: "快速回顾", glyph: "play", defaultPlacement: "visible" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "visible" },
  { id: "search", label: "搜索", glyph: "search", defaultPlacement: "overflow" },
  { id: "customize", label: "自定义顶部功能区", glyph: "settings", defaultPlacement: "overflow" },
];

export const DISCOVER_PAGE_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  { id: "reorder", label: "定制小组件布局", glyph: "sliders", defaultPlacement: "visible" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "visible" },
  { id: "search", label: "搜索", glyph: "search", defaultPlacement: "overflow" },
  { id: "customize", label: "自定义顶部功能区", glyph: "settings", defaultPlacement: "overflow" },
];

export const LIBRARY_PAGE_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  { id: "quickReview", label: "快速回顾", glyph: "play", defaultPlacement: "visible" },
  { id: "refresh", label: "刷新", glyph: "refresh", defaultPlacement: "visible" },
  { id: "search", label: "搜索", glyph: "search", defaultPlacement: "overflow" },
  { id: "customize", label: "自定义顶部功能区", glyph: "settings", defaultPlacement: "overflow" },
];

export const QUICK_REVIEW_PAGE_ACTION_METAS: readonly PtiloTopBarEditorActionMeta[] = [
  { id: "reviewUndo", label: "撤销", glyph: "history", defaultPlacement: "visible" },
  { id: "reviewSettings", label: "回顾设置", glyph: "settings", defaultPlacement: "visible" },
  { id: "layout", label: "视图布局", glyph: "layers", defaultPlacement: "visible" },
  { id: "bubbles", label: "工作区气泡", glyph: "apps", defaultPlacement: "visible" },
  { id: "customize", label: "自定义顶部功能区", glyph: "settings", defaultPlacement: "overflow" },
];

export function resolvePageActionMetasForNav(
  navId: string,
): readonly PtiloTopBarEditorActionMeta[] | undefined {
  switch (navId) {
    case "rossi:discover":
    case "rossi:bookshelf":
      return ROSSI_DISCOVER_PAGE_ACTION_METAS;
    case "following":
      return FOLLOWING_PAGE_ACTION_METAS;
    case "recommend":
    case "ranking":
      return RECOMMEND_PAGE_ACTION_METAS;
    case "discover":
      return DISCOVER_PAGE_ACTION_METAS;
    case "library":
      return LIBRARY_PAGE_ACTION_METAS;
    case "quickReview":
      return QUICK_REVIEW_PAGE_ACTION_METAS;
    default:
      return undefined;
  }
}

export function resolveSampleTabsForNav(
  navId: string,
): readonly VenireSegmentOption<string>[] {
  switch (navId) {
    case "following":
      return [
        { value: "all", label: "全部", glyph: "apps" },
        { value: "illust", label: "插画·漫画", glyph: "sparkle" },
        { value: "novel", label: "小说", glyph: "list" },
      ];
    case "recommend":
      return [
        { value: "illust", label: "插画", glyph: "sparkle" },
        { value: "manga", label: "漫画", glyph: "layers" },
        { value: "novel", label: "小说", glyph: "list" },
      ];
    case "discover":
      return [
        { value: "all", label: "全部", glyph: "apps" },
        { value: "illust", label: "插画·漫画", glyph: "sparkle" },
        { value: "novel", label: "小说", glyph: "list" },
      ];
    case "library":
      return [
        { value: "public", label: "公开收藏", glyph: "heart" },
        { value: "private", label: "私密收藏", glyph: "layers" },
        { value: "novel", label: "小说", glyph: "list" },
      ];
    default:
      return [];
  }
}

export function normalizeNavId(
  raw: string | null | undefined,
  allowWulfperl = false,
): PtiloShellNavId {
  switch ((raw ?? "").trim()) {
    case "discover":
      return "discover";
    case "following":
      return "following";
    case "library":
      return "library";
    case "me":
    case "stats":
    case "downloads":
      return raw!.trim() as PtiloShellNavId;
    case "settings":
      return "settings";
    case "search":
      return "search";
    case "quickReview":
      return "quickReview";
    case "wulfperl":
      return allowWulfperl ? "wulfperl" : "recommend";
    case "ranking":
      return "ranking";
    case "recommend":
    case "home":
    case "":
    default:
      return "recommend";
  }
}

export function toFeedTabKey(navId: string): FeedTabKey | null {
  if (
    navId === "recommend" ||
    navId === "discover" ||
    navId === "following" ||
    navId === "ranking" ||
    navId === "library"
  ) {
    return navId;
  }
  if (navId === "me") return "library";
  return null;
}

export function resolveShellPageTitle(
  nav: string,
  destinations: readonly VenireSidebarDestinationSpec[],
): string {
  const match = destinations.find((d) => d.id === nav);
  if (match) return match.id === "wulfperl" ? "Wulfperl / Skwir" : match.label;
  switch (nav) {
    case "recommend":
      return "推荐";
    case "discover":
      return "发现";
    case "following":
      return "动态";
    case "ranking":
      return "榜单";
    case "search":
      return "搜索";
    case "library":
      return "收藏";
    case "stats":
      return tr("board.stats");
    case "downloads":
      return tr("board.me_downloads");
    case "me":
      return "我的";
    case "settings":
      return "设置";
    case "quickReview":
      return "回顾";
    case "wulfperl":
      return "Wulfperl / Skwir";
    default:
      return "推荐";
  }
}

export interface ShellTopBarActionsOptions {
  topBarConfig: () => {
    topBarActions: readonly { id: string; placement: string }[];
    showSearchBox: boolean;
  };
  isDark: () => boolean;
  switcherOpen: () => boolean;
  onToggleDarkMode: () => void;
  onToggleSwitcher: () => void;
  onOpenSearch: () => void;
  onOpenCustomizer: () => void;
}

export function buildShellTopBarActions(
  opts: ShellTopBarActionsOptions,
): readonly PtiloTopBarActionItem[] {
  const cfg = opts.topBarConfig();
  const hiddenIds = new Set(
    cfg.topBarActions.filter((r) => r.placement === "hidden").map((r) => r.id),
  );
  const items: PtiloTopBarActionItem[] = [
    {
      id: "theme",
      glyph: "settings",
      label: opts.isDark() ? "浅色" : "深色",
      onPress: opts.onToggleDarkMode,
    },
    {
      id: "workspace",
      glyph: "layers",
      selected: opts.switcherOpen,
      onPress: opts.onToggleSwitcher,
    },
  ];
  if (!hiddenIds.has("search") || cfg.showSearchBox) {
    items.push({
      id: "search",
      glyph: "search",
      onPress: opts.onOpenSearch,
    });
  }
  items.push({
    id: "customize",
    glyph: "apps",
    label: "定制顶栏",
    onPress: opts.onOpenCustomizer,
  });
  return items;
}
