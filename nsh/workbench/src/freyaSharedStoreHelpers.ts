/**
 * Pure parsing, KV-tree, navigation-catalog, and Schema v1 migration helpers
 * extracted from `freyaSharedStore.ts` (V28-IMPL-NSH32-39-SPLIT-R43).
 *
 * Invariants:
 * - Zero reactive signals, zero backend RPCs, zero side effects.
 * - `ptiloAccount` is stripped unconditionally in `flattenKv` and
 *   `parseCustomizersImportPayload`.
 * - Re-exported types keep `freyaSharedStore.ts` 100% API-compatible.
 */

import { rossiPageEdge, rossiPageStyle, type RossiPageEdge, type RossiPageStyle } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import type { VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { VenireNavigationLayers, type VenireSegmentOption } from "../../packages/venire-ui/src/components/chrome";
import type { VenireShapeConfig } from "../../packages/venire-ui/src/components/expressive";
import {
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import {
  encodeSettingValue,
  normalizeWorkspaceRecord,
  type WorkspaceDefRecord,
} from "./ptiloBackend";
import { platform } from "os";
import { workspaceList } from "./specialWorkspaces";
import { allowsTabName, resolveActiveSiteContext } from "./siteArchetype";

export type PtiloNavTabId =
  | "recommend"
  | "discover"
  | "ranking"
  | "following"
  | "search"
  | "library"
  | "keep"
  | "watchLater"
  | "quickReview"
  | "stats"
  | "me"
  | "downloads"
  | "settings"
  | "browser"
  | "wulfperl";

export interface TopBarHeaderItemRule {
  readonly id: string;
  readonly placement: "visible" | "overflow" | "hidden";
  readonly shaped?: boolean;
}

export interface TopBarZoneConfig {
  readonly rossiPageEdge?: RossiPageEdge;
  readonly rossiPageStyle?: RossiPageStyle;
  readonly rossiTabCloseButton?: boolean;
  readonly showSearchBox: boolean;
  readonly mergeHeaderRows: boolean;
  readonly tabDisplayMode: "expanded" | "compact" | "selectedOnly";
  readonly topBarActions: readonly TopBarHeaderItemRule[];
  readonly pageActions: readonly TopBarHeaderItemRule[];
}

export interface TopBarCustomizationConfig {
  readonly defaultConfig: TopBarZoneConfig;
  readonly pageOverrides: Readonly<Record<string, TopBarZoneConfig>>;
}

export type MobileBubblePlacement = "inTopBar" | "inBottomDock" | "floatingAboveDock";

export type TabEnergyFamily = "blue" | "red" | "yellow" | "green" | "violet" | "cyan";

export interface TabCatalogEntry {
  readonly id: PtiloNavTabId;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly group: string;
  readonly family: TabEnergyFamily;
  readonly isTopBrowseTab?: boolean;
}

export const TAB_CATALOG: readonly TabCatalogEntry[] = [
  { id: "recommend", label: "推荐", glyph: "sparkle", group: "探索", family: "blue", isTopBrowseTab: true },
  { id: "discover", label: "发现", glyph: "dashboard", group: "探索", family: "red", isTopBrowseTab: true },
  { id: "ranking", label: "榜单", glyph: "leaderboard", group: "探索", family: "yellow", isTopBrowseTab: true },
  { id: "following", label: "动态", glyph: "viewAgenda", group: "个人资产", family: "cyan", isTopBrowseTab: true },
  { id: "search", label: "搜索", glyph: "search", group: "探索", family: "yellow" },
  { id: "library", label: "收藏", glyph: "heart", group: "个人资产", family: "violet" },
  { id: "keep", label: "本地留存", glyph: "box", group: "个人资产", family: "green" },
  { id: "watchLater", label: "稍后再看", glyph: "clock", group: "个人资产", family: "yellow" },
  { id: "quickReview", label: "回顾", glyph: "playCircle", group: "个人资产", family: "red" },
  { id: "stats", label: "数据", glyph: "signalBars", group: "个人资产", family: "cyan" },
  { id: "me", label: "我的", glyph: "person", group: "个人资产", family: "violet" },
  { id: "downloads", label: "下载", glyph: "cloudDownload", group: "工具", family: "green" },
  { id: "settings", label: "设置", glyph: "settings", group: "工具", family: "blue" },
  { id: "browser", label: "浏览器", glyph: "globe", group: "工具", family: "cyan" },
  { id: "wulfperl", label: "Wulfperl", glyph: "folder", group: "个人资产", family: "green" },
];

/** 1:1 port of Flutter `_tabLayers` (`ptilo_navigation_shell.dart`), defaulting to random-on-select. */
export function defaultPtiloTabLayers(id: string): VenireNavigationLayers {
  switch (id) {
    case "recommend":
      return new VenireNavigationLayers("square", "circle", { randomOnSelect: true });
    case "discover":
      return new VenireNavigationLayers("clover4Leaf", "cookie6Sided", { randomOnSelect: true });
    case "search":
      return new VenireNavigationLayers("diamond", "circle", { randomOnSelect: true });
    case "following":
      return new VenireNavigationLayers("arch", "flower", { randomOnSelect: true });
    case "me":
      return new VenireNavigationLayers("softBurst", "circle", { randomOnSelect: true });
    default:
      return VenireNavigationLayers.forId(id).copyWith({ randomOnSelect: true });
  }
}

/** Resolves unified site glyph for sidebar workspace header & quick strip. */
export function resolveWorkspaceGlyph(ws: WorkspaceDefRecord): VenireGlyphName | undefined {
  const id = ws.id.trim().toLowerCase();
  if (id === "ptilo" || id === "pixiv" || ws.providers.some((p) => p.providerId === "pixiv")) {
    return "pixiv";
  }
  if (id === "rossi" || id.startsWith("rossi:")) {
    return "book";
  }
  if (ws.providers.length > 1) {
    return "connections";
  }
  return undefined;
}

export const TAB_BY_ID: Readonly<Record<string, TabCatalogEntry>> = Object.fromEntries(
  TAB_CATALOG.map((entry) => [entry.id, entry]),
);

export const DEFAULT_HIDDEN_TAB_IDS = new Set<string>(["browser"]);

export const THEME_PRESET_SEEDS: Readonly<Record<string, string>> = {
  ptiloSage: "#5D7A44",
  fuyunjian: "#4F6D7A",
  rossiCrimson: "#B3261E",
  emeraldMist: "#2E6F5E",
  sakuraClay: "#9C4146",
  indigoNight: "#3E5BA9",
  energy: "#3186FF",
  system: "#5D7A44",
};

export const desktopWorkspaces = () => platform() !== "ios" && platform() !== "android";

export const OFFLINE_FALLBACK_WORKSPACES: readonly WorkspaceDefRecord[] = workspaceList([
  normalizeWorkspaceRecord({
    id: "ptilo",
    name: "Pixiv",
    icon: "PX",
    subtitle: "Pixiv 独立空间",
    providers: [{ providerId: "pixiv", instanceId: "pixiv", enabled: true }],
    features: [
      "GALLERY",
      "DETAIL",
      "SEARCH",
      "TAG_EXPLORER",
      "COLLECTION",
      "DOWNLOAD",
      "HISTORY",
      "PIXIV_FOLLOWING",
      "PIXIV_RANKING",
      "PIXIV_NOVEL",
    ],
    navigation: { visibleTabNames: [], homeTabName: "RECOMMEND" },
    preferences: {
      defaultGalleryScope: "SINGLE",
      defaultSearchInstanceId: "pixiv",
      accentColorArgb: 0xff3186ff,
    },
    builtIn: true,
    pinned: true,
  }),
], desktopWorkspaces());

export function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function normalizeHexSeed(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : null;
}

export function parseFeedLayoutMode(raw: unknown): PtiloFeedLayoutMode {
  if (raw === "stream") return "stream";
  if (raw === "grid") return normalizePtiloFeedLayoutMode("grid");
  return "masonry";
}

export function parseCardAspectMode(raw: unknown): PtiloCardAspectMode {
  const normalized = String(raw ?? "").trim().toLowerCase();
  if (normalized === "square" || normalized === "portrait" || normalized === "landscape") {
    return normalized;
  }
  return "masonry";
}

export function parseCardInfoStyle(raw: unknown): PtiloCardInfoStyle {
  const normalized = String(raw ?? "").trim().toLowerCase();
  if (normalized === "classic") return "classic";
  if (normalized === "below") return "below";
  if (normalized === "pure") return "pure";
  if (normalized === "minimal") return "minimal";
  return "overlay";
}

export function normalizeCardInfoStyleBucket(style: PtiloCardInfoStyle): "overlay" | "classic" | "pure" {
  if (style === "classic" || style === "below") return "classic";
  if (style === "pure" || style === "minimal") return "pure";
  return "overlay";
}

export function parseBubblePlacement(
  raw: unknown,
  fallback: MobileBubblePlacement = "floatingAboveDock",
): MobileBubblePlacement {
  const normalized = String(raw ?? "").trim();
  if (normalized === "inTopBar" || normalized === "IN_TOP_BAR") return "inTopBar";
  if (normalized === "inBottomDock" || normalized === "IN_BOTTOM_DOCK") return "inBottomDock";
  if (normalized === "floatingAboveDock" || normalized === "FLOATING_ABOVE_DOCK") {
    return "floatingAboveDock";
  }
  return fallback;
}

export function toTopBarGlyph(id: string): VenireSegmentOption<string>["glyph"] {
  switch (id) {
    case "recommend":
    case "following":
      return "sparkle";
    case "ranking":
      return "leaderboard";
    case "search":
      return "search";
    case "settings":
      return "settings";
    default:
      return "apps";
  }
}

export function decodeStringList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((v) => v !== null && v !== undefined).map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((v) => v !== null && v !== undefined).map((v) => String(v).trim()).filter(Boolean);
      }
    } catch {
      return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

export function decodeJsonObject(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function readNested(snapshot: Record<string, unknown>, dottedKey: string): unknown {
  if (dottedKey in snapshot) return snapshot[dottedKey];
  const parts = dottedKey.split(".");
  let cur: unknown = snapshot;
  for (const part of parts) {
    if (typeof cur === "string" && cur.trimStart().startsWith("{")) {
      cur = decodeJsonObject(cur);
    }
    if (cur && typeof cur === "object" && !Array.isArray(cur) && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return cur;
}

export function writeNested(
  snapshot: Record<string, unknown>,
  dottedKey: string,
  value: unknown,
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...snapshot };
  delete next[dottedKey];
  const parts = dottedKey.split(".");
  if (parts.length === 0) return next;
  let cur: Record<string, unknown> = next;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    const existing = cur[k];
    const child =
      existing && typeof existing === "object" && !Array.isArray(existing)
        ? { ...(existing as Record<string, unknown>) }
        : {};
    cur[k] = child;
    cur = child;
  }
  cur[parts[parts.length - 1]] = value;
  return next;
}

export function flattenKv(
  map: Record<string, unknown>,
  prefix = "",
  out: Record<string, string> = {},
): Record<string, string> {
  for (const [k, val] of Object.entries(map)) {
    if (val === null || val === undefined || k === "ptiloAccount") continue;
    const key = prefix ? `${prefix}.${k}` : k;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      flattenKv(val as Record<string, unknown>, key, out);
    } else if (key.includes(".")) {
      out[key] = encodeSettingValue(val);
    }
  }
  return out;
}

export function workspaceAllowsTab(
  ws: WorkspaceDefRecord | null,
  tabId: string,
  includeWulfperl = desktopWorkspaces(),
): boolean {
  if (tabId === "wulfperl") return Boolean(includeWulfperl);
  if (!ws) return true;
  const siteCtx = resolveActiveSiteContext(ws);
  if (!allowsTabName(siteCtx.archetype, tabId, { allowDiscoverForLegacy: true })) {
    return false;
  }
  const upper = tabId.trim().toUpperCase();
  if (ws.visibleTabNames.length > 0) {
    return ws.visibleTabNames.some((t) => t.toUpperCase() === upper);
  }
  if (ws.features.length > 0) {
    const hasFeature = (f: string) => ws.features.some((x) => x.toUpperCase() === f);
    if (upper === "RANKING") return hasFeature("PIXIV_RANKING");
    if (upper === "FOLLOWING") return siteCtx.isCreatorArchive || hasFeature("PIXIV_FOLLOWING");
    if (upper === "SEARCH") return hasFeature("SEARCH");
    if (upper === "LIBRARY") return hasFeature("COLLECTION");
    if (upper === "DOWNLOADS") return hasFeature("DOWNLOAD");
  }
  return true;
}

export function parseTopBarZoneConfig(raw: unknown): TopBarZoneConfig {
  const obj = decodeJsonObject(raw) ?? {};
  const parseRules = (listRaw: unknown): TopBarHeaderItemRule[] => {
    if (!Array.isArray(listRaw)) return [];
    const seen = new Set<string>();
    const out: TopBarHeaderItemRule[] = [];
    for (const item of listRaw) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const id = String(rec.id ?? "").trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const placementRaw = String(rec.placement ?? "visible");
      const placement =
        placementRaw === "overflow" || placementRaw === "hidden" ? placementRaw : "visible";
      out.push({ id, placement, shaped: Boolean(rec.shaped) });
    }
    return out;
  };
  const modeRaw = String(obj.tabDisplayMode ?? FREYA_PTILO_DEFAULTS.topBar.tabDisplayMode);
  const tabDisplayMode =
    modeRaw === "expanded" || modeRaw === "selectedOnly" ? modeRaw : "compact";
  return {
    ...(rossiPageEdge(obj.rossiPageEdge) ? {rossiPageEdge:rossiPageEdge(obj.rossiPageEdge)} : {}),
    ...(rossiPageStyle(obj.rossiPageStyle) ? {rossiPageStyle:rossiPageStyle(obj.rossiPageStyle)} : {}),
    ...(typeof obj.rossiTabCloseButton === "boolean" ? {rossiTabCloseButton:obj.rossiTabCloseButton} : {}),
    showSearchBox:
      typeof obj.showSearchBox === "boolean"
        ? obj.showSearchBox
        : FREYA_PTILO_DEFAULTS.topBar.showSearchBox,
    mergeHeaderRows:
      typeof obj.mergeHeaderRows === "boolean"
        ? obj.mergeHeaderRows
        : FREYA_PTILO_DEFAULTS.topBar.mergeHeaderRows,
    tabDisplayMode,
    topBarActions: parseRules(obj.topBarActions),
    pageActions: parseRules(obj.pageActions),
  };
}

export interface CustomizersImportResult {
  readonly migratedFromVersion: number;
  readonly updates: ReadonlyArray<{ readonly key: string; readonly value: unknown }>;
}

/**
 * Pure parser & legacy v0->v1 migrator for `importCustomizersSnapshot`.
 * Strips `ptiloAccount`, clamps numeric bounds, and normalizes legacy aliases.
 */
export function parseCustomizersImportPayload(raw: unknown): CustomizersImportResult {
  const root = decodeJsonObject(raw);
  if (!root) return { migratedFromVersion: 0, updates: [] };
  const cleanRoot = { ...root };
  delete cleanRoot.ptiloAccount;

  const rawVer = cleanRoot.schemaVersion;
  const migratedFromVersion =
    typeof rawVer === "number" && Number.isFinite(rawVer) && rawVer >= 0
      ? Math.floor(rawVer)
      : 0;
  const updates: Array<{ key: string; value: unknown }> = [];

  if (cleanRoot.topBar !== undefined && cleanRoot.topBar !== null) {
    const tbObj = decodeJsonObject(cleanRoot.topBar);
    if (tbObj) {
      const defaultSource = tbObj.default !== undefined ? tbObj.default : tbObj;
      const sanitizedDefault = parseTopBarZoneConfig(defaultSource);
      const pagesRaw = decodeJsonObject(tbObj.pages) ?? {};
      const sanitizedPages: Record<string, TopBarZoneConfig> = {};
      for (const [pageId, cfg] of Object.entries(pagesRaw)) {
        if (pageId.trim().length > 0) {
          sanitizedPages[pageId] = parseTopBarZoneConfig(cfg);
        }
      }
      updates.push({
        key: "navigation.topBarCustomization",
        value: { version: 1, default: sanitizedDefault, pages: sanitizedPages },
      });
    }
  }

  if (typeof cleanRoot.bubblePlacement === "string") {
    updates.push({
      key: "navigation.mobileBubblePlacement",
      value: parseBubblePlacement(cleanRoot.bubblePlacement),
    });
  }

  const dockObj = decodeJsonObject(cleanRoot.dock);
  if (dockObj) {
    const rawDockOrder = dockObj.mobileDockTabOrder ?? dockObj.tabOrder;
    if (Array.isArray(rawDockOrder) || typeof rawDockOrder === "string") {
      const list = decodeStringList(rawDockOrder);
      if (list.length > 0) {
        updates.push({ key: "navigation.mobileDockTabOrder", value: list });
      }
    }
    const rawDockHidden = dockObj.mobileDockHiddenTabs ?? dockObj.hiddenTabs;
    if (Array.isArray(rawDockHidden) || typeof rawDockHidden === "string") {
      updates.push({
        key: "navigation.mobileDockHiddenTabs",
        value: decodeStringList(rawDockHidden),
      });
    }
    const rawLabelMode = dockObj.labelMode ?? dockObj.mobileDockLabelMode;
    if (typeof rawLabelMode === "string") {
      const lm =
        rawLabelMode === "always" ||
        rawLabelMode === "iconOnly" ||
        rawLabelMode === "selectedOnly"
          ? rawLabelMode
          : "selectedOnly";
      updates.push({ key: "navigation.mobileDockLabelMode", value: lm });
    }
    if (typeof dockObj.collapsed === "boolean") {
      updates.push({ key: "navigation.mobileDockCollapsed", value: dockObj.collapsed });
    }
    if (typeof dockObj.showHub === "boolean") {
      updates.push({ key: "navigation.mobileDockShowHub", value: dockObj.showHub });
    }
  }

  const shapeObj = decodeJsonObject(cleanRoot.shape);
  if (shapeObj) {
    const rawMorphEnabled = shapeObj.morphEnabled ?? shapeObj.enabled;
    if (typeof rawMorphEnabled === "boolean") {
      updates.push({ key: "appearance.shapeMorphEnabled", value: rawMorphEnabled });
    }
    if (
      shapeObj.randomTrigger === "ON_LAUNCH" ||
      shapeObj.randomTrigger === "PERIODIC" ||
      shapeObj.randomTrigger === "FIXED"
    ) {
      updates.push({
        key: "appearance.shapeRandomTrigger",
        value: shapeObj.randomTrigger as VenireShapeConfig["randomTrigger"],
      });
    }
    const rawInterval = shapeObj.randomIntervalSeconds ?? shapeObj.intervalSeconds;
    if (typeof rawInterval === "number" && Number.isFinite(rawInterval)) {
      updates.push({
        key: "appearance.shapeRandomIntervalSeconds",
        value: clampInt(rawInterval, 5, 300),
      });
    }
    const rawHeroPreset = shapeObj.fixedHeroPreset ?? shapeObj.fixedHeroShape;
    if (typeof rawHeroPreset === "string" && rawHeroPreset.trim().length > 0) {
      updates.push({
        key: "appearance.shapeFixedHeroPreset",
        value: rawHeroPreset as VenireShapeConfig["fixedHeroPreset"],
      });
    }
    const shapeBoolKeys: Array<[string, string]> = [
      ["applyAvatars", "appearance.shapeApplyAvatars"],
      ["applyHero", "appearance.shapeApplyHero"],
      ["applyEmptyStates", "appearance.shapeApplyEmptyStates"],
      ["applyBadges", "appearance.shapeApplyBadges"],
      ["applyMediaAccents", "appearance.shapeApplyMediaAccents"],
    ];
    for (const [field, key] of shapeBoolKeys) {
      if (typeof shapeObj[field] === "boolean") {
        updates.push({ key, value: shapeObj[field] });
      }
    }
  }

  const cardsObj = decodeJsonObject(cleanRoot.cards);
  if (cardsObj) {
    const rawLayout = cardsObj.layoutMode ?? cardsObj.feedLayoutMode;
    if (typeof rawLayout === "string") {
      updates.push({
        key: "cards.feedLayoutMode",
        value: normalizePtiloFeedLayoutMode(parseFeedLayoutMode(rawLayout)),
      });
    }
    const rawAspect = cardsObj.aspectMode ?? cardsObj.cardAspectMode;
    if (typeof rawAspect === "string") {
      updates.push({
        key: "cards.cardAspectMode",
        value: parseCardAspectMode(rawAspect).toUpperCase(),
      });
    }
    const rawInfoStyle = cardsObj.cardInfoStyle ?? cardsObj.infoStyle;
    if (typeof rawInfoStyle === "string") {
      updates.push({ key: "cards.cardInfoStyle", value: parseCardInfoStyle(rawInfoStyle) });
    }
    if (typeof cardsObj.densityOffset === "number" && Number.isFinite(cardsObj.densityOffset)) {
      updates.push({ key: "cards.densityOffset", value: clampInt(cardsObj.densityOffset, -1, 2) });
    }
    const rawRadius = cardsObj.cornerRadiusDp ?? cardsObj.cardCornerRadiusDp;
    if (typeof rawRadius === "number" && Number.isFinite(rawRadius)) {
      updates.push({ key: "cards.cardCornerRadiusDp", value: clampInt(rawRadius, 0, 32) });
    }
    const rawSpacing = cardsObj.gridSpacingDp ?? cardsObj.cardGridSpacingDp;
    if (typeof rawSpacing === "number" && Number.isFinite(rawSpacing)) {
      updates.push({ key: "cards.cardGridSpacingDp", value: resolvePtiloGridSpacing(rawSpacing) });
    }
    const rawMinW = cardsObj.cardMinWidthDp ?? cardsObj.minWidthDp;
    if (typeof rawMinW === "number" && Number.isFinite(rawMinW)) {
      updates.push({
        key: "cards.cardMinWidthDp",
        value: clampInt(rawMinW, PTILO_WATERFALL_MIN_WIDTH_MIN, PTILO_WATERFALL_MIN_WIDTH_MAX),
      });
    }
    const cardBoolFields: ReadonlyArray<[string, string]> = [
      ["cardShowTags", "cards.cardShowTags"],
      ["cardShowAiBadge", "cards.cardShowAiBadge"],
      ["cardCompactBookmarkCount", "cards.cardCompactBookmarkCount"],
      ["masonryMultiImageCarousel", "cards.masonryMultiImageCarousel"],
      ["masonryHorizontalMode", "cards.masonryHorizontalMode"],
      ["masonrySwipeStepScroll", "cards.masonrySwipeStepScroll"],
    ];
    for (const [field, key] of cardBoolFields) {
      if (typeof cardsObj[field] === "boolean") {
        updates.push({ key, value: cardsObj[field] });
      }
    }
    if (typeof cardsObj.cardTagDisplayMode === "string" && cardsObj.cardTagDisplayMode.trim()) {
      updates.push({
        key: "cards.cardTagDisplayMode",
        value: cardsObj.cardTagDisplayMode.trim().toUpperCase(),
      });
    }
  }

  return { migratedFromVersion, updates };
}
