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
  | "x"
  | "rossi:discover"
  | "rossi:bookshelf";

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
  "rossi:discover",
  "rossi:bookshelf",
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
  "rossi:discover": "Rossi 发现",
  "rossi:bookshelf": "Rossi 书架",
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

export const ROSSI_PAGE_STYLES = ["circle", "cover"] as const;
export type RossiPageStyle = typeof ROSSI_PAGE_STYLES[number];
export function rossiPageStyle(raw: unknown): RossiPageStyle | undefined {
  return ROSSI_PAGE_STYLES.find(style => style === raw);
}

export const ROSSI_PAGE_EDGES = ["auto","top","bottom","left","right"] as const;
export type RossiPageEdge = typeof ROSSI_PAGE_EDGES[number];
export function rossiPageEdge(raw:unknown):RossiPageEdge | undefined {
  return ROSSI_PAGE_EDGES.find(edge=>edge===raw);
}

export interface PtiloTopBarZoneConfig {
  readonly rossiPageEdge?: RossiPageEdge;
  readonly rossiPageStyle?: RossiPageStyle;
  readonly rossiTabCloseButton?: boolean;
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

export function parseTopBarTabMode(
  raw: unknown,
  fallback: PtiloTopBarTabMode = "compact",
): PtiloTopBarTabMode {
  if (raw === "expanded" || raw === "compact" || raw === "selectedOnly") {
    return raw;
  }
  return fallback;
}

export function parseHeaderItemPlacement(
  raw: unknown,
  fallback: PtiloHeaderItemPlacement = "visible",
): PtiloHeaderItemPlacement {
  if (raw === "visible" || raw === "overflow" || raw === "hidden") {
    return raw;
  }
  return fallback;
}

function sanitizeTopBarRule(raw: unknown): PtiloHeaderItemRule | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.id !== "string" || rec.id.trim().length === 0) return null;
  return {
    id: rec.id,
    placement: parseHeaderItemPlacement(rec.placement, "visible"),
    shaped: rec.shaped === true,
  };
}

function sanitizeTopBarRuleList(
  raw: unknown,
  fallback: readonly PtiloHeaderItemRule[],
): readonly PtiloHeaderItemRule[] {
  if (!Array.isArray(raw)) return fallback.map((r) => ({ ...r }));
  const seen = new Set<string>();
  const out: PtiloHeaderItemRule[] = [];
  for (const entry of raw) {
    const rule = sanitizeTopBarRule(entry);
    if (!rule || seen.has(rule.id)) continue;
    seen.add(rule.id);
    out.push(rule);
  }
  return out;
}

export function sanitizeTopBarZoneConfig(
  raw: unknown,
  fallback: PtiloTopBarZoneConfig = DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
): PtiloTopBarZoneConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ...fallback,
      topBarActions: fallback.topBarActions.map((r) => ({ ...r })),
      pageActions: fallback.pageActions.map((r) => ({ ...r })),
    };
  }
  const rec = raw as Record<string, unknown>;
  return {
    ...(rossiPageEdge(rec.rossiPageEdge) ? {rossiPageEdge:rossiPageEdge(rec.rossiPageEdge)} : {}),
    ...(rossiPageStyle(rec.rossiPageStyle) ? {rossiPageStyle:rossiPageStyle(rec.rossiPageStyle)} : {}),
    ...(typeof rec.rossiTabCloseButton === "boolean" ? {rossiTabCloseButton:rec.rossiTabCloseButton} : {}),
    showSearchBox:
      typeof rec.showSearchBox === "boolean"
        ? rec.showSearchBox
        : fallback.showSearchBox,
    mergeHeaderRows:
      typeof rec.mergeHeaderRows === "boolean"
        ? rec.mergeHeaderRows
        : fallback.mergeHeaderRows,
    tabDisplayMode: parseTopBarTabMode(
      rec.tabDisplayMode,
      fallback.tabDisplayMode,
    ),
    topBarActions: sanitizeTopBarRuleList(
      rec.topBarActions,
      fallback.topBarActions,
    ),
    pageActions: sanitizeTopBarRuleList(rec.pageActions, fallback.pageActions),
  };
}

export function sanitizeTopBarCustomization(
  raw: unknown,
): PtiloTopBarCustomization {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return EMPTY_PTILO_TOP_BAR_CUSTOMIZATION;
  }
  const rec = raw as Record<string, unknown>;
  const defaultConfig = sanitizeTopBarZoneConfig(
    rec.default,
    DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  );
  const pageOverrides: Record<string, PtiloTopBarZoneConfig> = {};
  if (rec.pages && typeof rec.pages === "object" && !Array.isArray(rec.pages)) {
    for (const [pageId, zoneRaw] of Object.entries(
      rec.pages as Record<string, unknown>,
    )) {
      if (
        pageId.trim().length === 0 ||
        !zoneRaw ||
        typeof zoneRaw !== "object" ||
        Array.isArray(zoneRaw)
      ) {
        continue;
      }
      pageOverrides[pageId] = sanitizeTopBarZoneConfig(zoneRaw, defaultConfig);
    }
  }
  return { defaultConfig, pageOverrides };
}

/**
 * Reorder a rule list safely without mutating the input array.
 * Returns a cloned array unchanged if indices are invalid, out of range, or equal.
 */
export function moveTopBarRule(
  rules: readonly PtiloHeaderItemRule[],
  fromIndex: number,
  toIndex: number,
): PtiloHeaderItemRule[] {
  const list = rules.map((r) => ({ ...r }));
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const [moved] = list.splice(fromIndex, 1);
  list.splice(toIndex, 0, moved);
  return list;
}

/**
 * Update a rule's placement while enforcing the `isSlotPlaceholder` invariant:
 * slot placeholders allow `visible` / `hidden` and clamp `overflow` back to `visible`.
 */
export function setTopBarRulePlacement(
  rules: readonly PtiloHeaderItemRule[],
  id: string,
  placement: PtiloHeaderItemPlacement,
  available: readonly PtiloAvailableActionDescriptor[],
): PtiloHeaderItemRule[] {
  const isSlot = available.some((a) => a.id === id && a.isSlotPlaceholder);
  const safePlacement = parseHeaderItemPlacement(placement, "visible");
  const nextPlacement: PtiloHeaderItemPlacement =
    isSlot && safePlacement === "overflow" ? "visible" : safePlacement;

  return rules.map((r) =>
    r.id === id ? { ...r, placement: nextPlacement } : { ...r },
  );
}

/**
 * Align configured rules with the actions actually available on the current page.
 * Preserves user ordering, drops stale IDs, sanitizes invalid placements,
 * and appends newly available actions.
 */
export function normalizeTopBarRules(
  configured: readonly PtiloHeaderItemRule[],
  available: readonly PtiloAvailableActionDescriptor[],
): PtiloHeaderItemRule[] {
  const byId = new Map<string, PtiloHeaderItemRule>();
  for (const r of configured) {
    if (!byId.has(r.id)) byId.set(r.id, r);
  }
  const availById = new Map(available.map((a) => [a.id, a]));
  const result: PtiloHeaderItemRule[] = [];
  const seen = new Set<string>();

  for (const rule of configured) {
    const desc = availById.get(rule.id);
    if (desc && !seen.has(rule.id)) {
      seen.add(rule.id);
      result.push({
        id: rule.id,
        placement: parseHeaderItemPlacement(
          rule.placement,
          desc.defaultPlacement,
        ),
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
        placement: prev
          ? parseHeaderItemPlacement(prev.placement, item.defaultPlacement)
          : item.defaultPlacement,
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
    const safePlacement = parseHeaderItemPlacement(r.placement, "visible");
    if (safePlacement === "hidden") {
      hidden.push({ ...r, placement: "hidden" });
    } else if (safePlacement === "overflow" && !slotIds.has(r.id)) {
      overflow.push({ ...r, placement: "overflow" });
    } else {
      visible.push({ ...r, placement: "visible" });
    }
  }
  return { visible, overflow, hidden };
}

export function serializeTopBarCustomization(
  custom: PtiloTopBarCustomization,
): Record<string, unknown> {
  const serializeZone = (zone: PtiloTopBarZoneConfig) => ({
    ...(zone.rossiPageEdge ? {rossiPageEdge:zone.rossiPageEdge} : {}),
    ...(zone.rossiPageStyle ? {rossiPageStyle:zone.rossiPageStyle} : {}),
    ...(typeof zone.rossiTabCloseButton === "boolean" ? {rossiTabCloseButton:zone.rossiTabCloseButton} : {}),
    showSearchBox: Boolean(zone.showSearchBox),
    mergeHeaderRows: Boolean(zone.mergeHeaderRows),
    tabDisplayMode: parseTopBarTabMode(zone.tabDisplayMode, "compact"),
    topBarActions: zone.topBarActions.map((r) => ({
      id: r.id,
      placement: parseHeaderItemPlacement(r.placement, "visible"),
      shaped: Boolean(r.shaped),
    })),
    pageActions: zone.pageActions.map((r) => ({
      id: r.id,
      placement: parseHeaderItemPlacement(r.placement, "visible"),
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
  if (raw === "IN_TOP_BAR") return "inTopBar";
  if (raw === "IN_BOTTOM_DOCK") return "inBottomDock";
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
    await store.setSettingValue(
      K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
      parseMobileBubblePlacement(bubblePlacement),
    );
  }
}
