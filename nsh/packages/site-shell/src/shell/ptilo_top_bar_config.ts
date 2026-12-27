/**
 * Non-generated NSH 1:1 port of Flutter's `ptilo_top_bar_config.dart`.
 *
 * Reuses the shared `freyaSharedStore` contract (`navigation.topBarCustomization`
 * and `resolveTopBarConfigForPage`) without introducing a second config store.
 */

export const K_PTILO_TOP_BAR_CUSTOMIZATION_KEY = "navigation.topBarCustomization";
export const K_PTILO_TOP_BAR_EDITOR_MODE_KEY = "navigation.topBarEditorMode";
export const K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY = "navigation.mobileBubblePlacement";

export type PtiloTopBarPageId =
  | "recommend"
  | "discover"
  | "following"
  | "search"
  | "archiveHome"
  | "archiveFollowing"
  | "booruHome"
  | "quickReview"
  | "ranking"
  | "library"
  | "keep"
  | "watchLater"
  | "stats"
  | "downloads"
  | "me"
  | "settings"
  | "artist"
  | "telegram"
  | "x";

export const PTILO_TOP_BAR_PAGE_IDS: readonly PtiloTopBarPageId[] = [
  "recommend",
  "discover",
  "following",
  "search",
  "archiveHome",
  "archiveFollowing",
  "booruHome",
  "quickReview",
  "ranking",
  "library",
  "keep",
  "watchLater",
  "stats",
  "downloads",
  "me",
  "settings",
  "artist",
  "telegram",
  "x",
];

export const PTILO_TOP_BAR_PAGE_LABELS: Readonly<Record<string, string>> = {
  recommend: "推荐",
  discover: "发现",
  following: "关注动态",
  search: "搜索",
  archiveHome: "归档首页",
  archiveFollowing: "归档关注",
  booruHome: "Booru 首页",
  quickReview: "快速回顾",
  ranking: "榜单",
  library: "收藏",
  keep: "本地留存",
  watchLater: "收件 · 稍后再看",
  stats: "数据中心",
  downloads: "下载中心",
  me: "我的",
  settings: "设置",
  artist: "画师主页",
  telegram: "Telegram",
  x: "X",
};

export function labelOfPtiloTopBarPage(pageId: string): string {
  return PTILO_TOP_BAR_PAGE_LABELS[pageId] ?? pageId;
}

export const PTILO_TOP_BAR_ACTION_IDS = {
  bubble: "bubble",
  uiMode: "uiMode",
  search: "search",
  sync: "sync",
  settings: "settings",
  quickReview: "quickReview",
  refresh: "refresh",
  customize: "customize",
  resumeProgress: "resumeProgress",
  jumpPage: "jumpPage",
} as const;

export const PTILO_ALL_TOP_BAR_ACTION_IDS: readonly string[] = [
  PTILO_TOP_BAR_ACTION_IDS.bubble,
  PTILO_TOP_BAR_ACTION_IDS.uiMode,
  PTILO_TOP_BAR_ACTION_IDS.sync,
  PTILO_TOP_BAR_ACTION_IDS.settings,
  PTILO_TOP_BAR_ACTION_IDS.search,
  PTILO_TOP_BAR_ACTION_IDS.quickReview,
  PTILO_TOP_BAR_ACTION_IDS.refresh,
];

export type PtiloTopBarTabMode = "expanded" | "compact" | "selectedOnly";
export type PtiloHeaderItemPlacement = "visible" | "overflow" | "hidden";
export type PtiloMobileBubblePlacement = "inTopBar" | "inBottomDock" | "floatingAboveDock";

export const PTILO_TOP_BAR_TAB_MODE_LABELS: Readonly<Record<PtiloTopBarTabMode, string>> = {
  expanded: "展开",
  compact: "紧凑",
  selectedOnly: "仅选中展开",
};

export const PTILO_HEADER_ITEM_PLACEMENT_LABELS: Readonly<Record<PtiloHeaderItemPlacement, string>> = {
  visible: "显示",
  overflow: "更多",
  hidden: "隐藏",
};

export const PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS: Readonly<Record<PtiloMobileBubblePlacement, string>> = {
  inTopBar: "顶栏",
  inBottomDock: "底栏",
  floatingAboveDock: "悬浮",
};

export interface PtiloHeaderItemRule {
  readonly id: string;
  readonly placement: PtiloHeaderItemPlacement;
  readonly shaped?: boolean;
}

export interface PtiloTopBarZoneConfig {
  readonly showSearchBox: boolean;
  readonly mergeHeaderRows: boolean;
  readonly tabDisplayMode: PtiloTopBarTabMode;
  readonly topBarActions: readonly PtiloHeaderItemRule[];
  readonly pageActions: readonly PtiloHeaderItemRule[];
}

export interface PtiloTopBarCustomization {
  readonly defaultConfig: PtiloTopBarZoneConfig;
  readonly pageOverrides: Readonly<Record<string, PtiloTopBarZoneConfig>>;
}

export interface PtiloAvailableActionDescriptor {
  readonly id: string;
  readonly defaultPlacement: PtiloHeaderItemPlacement;
  readonly isSlotPlaceholder?: boolean;
}

/** Matches Flutter `PtiloTopBarZoneConfig.defaultTopBarActions` 1:1. */
export const DEFAULT_PTILO_TOP_BAR_ACTIONS: readonly PtiloHeaderItemRule[] = [
  { id: PTILO_TOP_BAR_ACTION_IDS.bubble, placement: "visible", shaped: false },
  { id: PTILO_TOP_BAR_ACTION_IDS.uiMode, placement: "visible", shaped: false },
  { id: PTILO_TOP_BAR_ACTION_IDS.sync, placement: "visible", shaped: false },
  { id: PTILO_TOP_BAR_ACTION_IDS.settings, placement: "visible", shaped: false },
  { id: PTILO_TOP_BAR_ACTION_IDS.search, placement: "hidden", shaped: false },
  { id: PTILO_TOP_BAR_ACTION_IDS.quickReview, placement: "hidden", shaped: false },
  { id: PTILO_TOP_BAR_ACTION_IDS.refresh, placement: "hidden", shaped: false },
];

export const DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG: PtiloTopBarZoneConfig = {
  showSearchBox: false,
  mergeHeaderRows: true,
  tabDisplayMode: "compact",
  topBarActions: DEFAULT_PTILO_TOP_BAR_ACTIONS,
  pageActions: [],
};

export const EMPTY_PTILO_TOP_BAR_CUSTOMIZATION: PtiloTopBarCustomization = {
  defaultConfig: DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  pageOverrides: {},
};

export function hasTopBarPageOverride(
  custom: PtiloTopBarCustomization,
  pageId: string,
): boolean {
  return Object.prototype.hasOwnProperty.call(custom.pageOverrides, pageId);
}

export function resolveTopBarZoneForPage(
  custom: PtiloTopBarCustomization,
  pageId: string,
): PtiloTopBarZoneConfig {
  return custom.pageOverrides[pageId] ?? custom.defaultConfig;
}

export function withTopBarDefault(
  custom: PtiloTopBarCustomization,
  next: PtiloTopBarZoneConfig,
): PtiloTopBarCustomization {
  return {
    defaultConfig: next,
    pageOverrides: custom.pageOverrides,
  };
}

export function withTopBarPageOverride(
  custom: PtiloTopBarCustomization,
  pageId: string,
  next: PtiloTopBarZoneConfig,
): PtiloTopBarCustomization {
  return {
    defaultConfig: custom.defaultConfig,
    pageOverrides: { ...custom.pageOverrides, [pageId]: next },
  };
}

export function clearTopBarPageOverride(
  custom: PtiloTopBarCustomization,
  pageId: string,
): PtiloTopBarCustomization {
  if (!hasTopBarPageOverride(custom, pageId)) return custom;
  const nextOverrides: Record<string, PtiloTopBarZoneConfig> = {};
  for (const [k, v] of Object.entries(custom.pageOverrides)) {
    if (k !== pageId) nextOverrides[k] = v;
  }
  return {
    defaultConfig: custom.defaultConfig,
    pageOverrides: nextOverrides,
  };
}

/**
 * Align configured rules with the actions actually available on the current page.
 * Preserves user ordering, drops stale IDs, and appends newly available actions.
 */
export function normalizeTopBarRules(
  configured: readonly PtiloHeaderItemRule[],
  available: readonly PtiloAvailableActionDescriptor[],
): PtiloHeaderItemRule[] {
  const byId = new Map<string, PtiloHeaderItemRule>();
  for (const r of configured) {
    if (!byId.has(r.id)) byId.set(r.id, r);
  }
  const validIds = new Set(available.map((a) => a.id));
  const result: PtiloHeaderItemRule[] = [];
  const seen = new Set<string>();

  for (const rule of configured) {
    if (validIds.has(rule.id) && !seen.has(rule.id)) {
      seen.add(rule.id);
      result.push({
        id: rule.id,
        placement: rule.placement,
        shaped: Boolean(rule.shaped),
      });
    }
  }
  for (const item of available) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      const prev = byId.get(item.id);
      result.push({
        id: item.id,
        placement: prev ? prev.placement : item.defaultPlacement,
        shaped: Boolean(prev?.shaped),
      });
    }
  }
  return result;
}

export function partitionTopBarRules(
  rules: readonly PtiloHeaderItemRule[],
  available: readonly PtiloAvailableActionDescriptor[],
): {
  visible: PtiloHeaderItemRule[];
  overflow: PtiloHeaderItemRule[];
  hidden: PtiloHeaderItemRule[];
} {
  const slotIds = new Set(available.filter((a) => a.isSlotPlaceholder).map((a) => a.id));
  const visible: PtiloHeaderItemRule[] = [];
  const overflow: PtiloHeaderItemRule[] = [];
  const hidden: PtiloHeaderItemRule[] = [];

  for (const r of rules) {
    if (r.placement === "hidden") {
      hidden.push(r);
    } else if (r.placement === "overflow" && !slotIds.has(r.id)) {
      overflow.push(r);
    } else {
      visible.push(r);
    }
  }
  return { visible, overflow, hidden };
}

export function serializeTopBarCustomization(
  custom: PtiloTopBarCustomization,
): Record<string, unknown> {
  const serializeZone = (zone: PtiloTopBarZoneConfig) => ({
    showSearchBox: zone.showSearchBox,
    mergeHeaderRows: zone.mergeHeaderRows,
    tabDisplayMode: zone.tabDisplayMode,
    topBarActions: zone.topBarActions.map((r) => ({
      id: r.id,
      placement: r.placement,
      shaped: Boolean(r.shaped),
    })),
    pageActions: zone.pageActions.map((r) => ({
      id: r.id,
      placement: r.placement,
      shaped: Boolean(r.shaped),
    })),
  });
  const pages: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(custom.pageOverrides)) {
    pages[k] = serializeZone(v);
  }
  return {
    version: 1,
    default: serializeZone(custom.defaultConfig),
    pages,
  };
}

/** Minimal duck-typed contract matching `FreyaSharedStore` in `workbench/src/freyaSharedStore.ts`. */
export interface TopBarSharedStoreLike {
  resolveTopBarCustomization(): PtiloTopBarCustomization;
  resolveTopBarConfigForPage(pageId: string): PtiloTopBarZoneConfig;
  setSettingValue(key: string, value: unknown): Promise<void>;
  stringValue?(key: string, fallback: string): string;
}

export function parseMobileBubblePlacement(raw: unknown): PtiloMobileBubblePlacement {
  if (raw === "inTopBar" || raw === "inBottomDock" || raw === "floatingAboveDock") {
    return raw;
  }
  return "floatingAboveDock";
}

export function readBubblePlacementFromStore(
  store: TopBarSharedStoreLike,
): PtiloMobileBubblePlacement {
  if (!store.stringValue) return "floatingAboveDock";
  return parseMobileBubblePlacement(
    store.stringValue(K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY, "floatingAboveDock"),
  );
}

/** Persist top bar customization + optional bubble placement directly to shared `~/.freya/` store. */
export async function saveTopBarCustomizationToStore(
  store: TopBarSharedStoreLike,
  customization: PtiloTopBarCustomization,
  bubblePlacement?: PtiloMobileBubblePlacement,
): Promise<void> {
  await store.setSettingValue(
    K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
    serializeTopBarCustomization(customization),
  );
  if (bubblePlacement) {
    await store.setSettingValue(K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY, bubblePlacement);
  }
}
