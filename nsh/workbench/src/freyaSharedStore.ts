/**
 * Single-source-of-truth reactive store binding NSH directly to Venire's
 * original Rust backend (`~/.freya/` via `settings.*` & `workspace.*` RPCs).
 *
 * Architectural invariant (NSH-32):
 * - NEVER maintain a second independent config store in NSH.
 * - All runtime reads come from the live `~/.freya/` snapshot hydrated via
 *   `settings.export` / `workspace.list` / `workspace.session.get`.
 * - All runtime writes go directly to `settings.set` / `workspace.switch` /
 *   `workspace.session.save` so Flutter & NSH stay immediately in sync.
 * - `FREYA_PTILO_DEFAULTS` is used ONLY as an offline/headless fallback when
 *   no live Rust backend is available or a key has not yet been written.
 */

import { signal } from "nsh";
import type { VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import type { VenireMobileDockDestination } from "../../packages/venire-ui/src/components/mobile";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { VenireSidebarWorkspaceSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader";
import type { VenireSwitcherWorkspaceItem } from "../../packages/venire-ui/src/components/bubbles";
import type { VenireSegmentOption } from "../../packages/venire-ui/src/components/chrome";
import type { EnergyFamilyName } from "../../packages/venire-ui/src/components/sidebar/VenireSidebarNavItem";
import {
  FREYA_PTILO_DEFAULTS,
  type DetailModuleId,
} from "../../packages/venire-ui/src/tokens/freya_defaults";
import {
  encodeSettingValue,
  exportSettingsSnapshot,
  fetchSetting,
  fetchWorkspaces,
  fetchWorkspaceSession,
  normalizeWorkspaceRecord,
  saveSetting,
  saveWorkspaceSession,
  switchWorkspace,
  type WorkspaceDefRecord,
  type WorkspaceRegistryPayload,
  type WorkspaceSessionSnapshot,
} from "./ptiloBackend";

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

export interface FreyaBackendAdapter {
  exportSettingsSnapshot(includeAccount?: boolean): Promise<Record<string, unknown>>;
  fetchSetting(key: string): Promise<string | null>;
  saveSetting(key: string, value: unknown): Promise<void>;
  fetchWorkspaces(): Promise<WorkspaceRegistryPayload>;
  switchWorkspace(workspaceId: string): Promise<WorkspaceRegistryPayload>;
  fetchWorkspaceSession(workspaceId: string): Promise<WorkspaceSessionSnapshot>;
  saveWorkspaceSession(workspaceId: string, snapshot: WorkspaceSessionSnapshot): Promise<void>;
}

const DEFAULT_ADAPTER: FreyaBackendAdapter = {
  exportSettingsSnapshot,
  fetchSetting,
  saveSetting,
  fetchWorkspaces,
  switchWorkspace,
  fetchWorkspaceSession,
  saveWorkspaceSession,
};

type TabEnergyFamily = "blue" | "red" | "yellow" | "green" | "violet" | "cyan";

interface TabCatalogEntry {
  readonly id: PtiloNavTabId;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly group: string;
  readonly family: TabEnergyFamily;
  readonly isTopBrowseTab?: boolean;
}

const TAB_CATALOG: readonly TabCatalogEntry[] = [
  { id: "recommend", label: "推荐", glyph: "sparkle", group: "探索", family: "blue", isTopBrowseTab: true },
  { id: "discover", label: "发现", glyph: "apps", group: "探索", family: "red", isTopBrowseTab: true },
  { id: "ranking", label: "榜单", glyph: "leaderboard", group: "探索", family: "yellow", isTopBrowseTab: true },
  { id: "following", label: "动态", glyph: "sparkle", group: "个人资产", family: "cyan", isTopBrowseTab: true },
  { id: "search", label: "搜索", glyph: "search", group: "探索", family: "yellow" },
  { id: "library", label: "收藏", glyph: "heart", group: "个人资产", family: "violet" },
  { id: "keep", label: "留存", glyph: "bookmark", group: "个人资产", family: "green" },
  { id: "watchLater", label: "收件", glyph: "clock", group: "个人资产", family: "yellow" },
  { id: "quickReview", label: "回顾", glyph: "play", group: "个人资产", family: "red" },
  { id: "stats", label: "数据", glyph: "leaderboard", group: "个人资产", family: "cyan" },
  { id: "me", label: "我的", glyph: "person", group: "个人资产", family: "violet" },
  { id: "downloads", label: "下载", glyph: "download", group: "工具", family: "green" },
  { id: "settings", label: "设置", glyph: "settings", group: "工具", family: "blue" },
  { id: "browser", label: "浏览器", glyph: "compass", group: "工具", family: "cyan" },
  { id: "wulfperl", label: "Wulfperl", glyph: "folder", group: "个人资产", family: "green" },
];

const TAB_BY_ID: Readonly<Record<string, TabCatalogEntry>> = Object.fromEntries(
  TAB_CATALOG.map((entry) => [entry.id, entry]),
);

const DEFAULT_HIDDEN_TAB_IDS = new Set<string>(["browser"]);

const OFFLINE_FALLBACK_WORKSPACES: readonly WorkspaceDefRecord[] = [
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
];

function decodeStringList(raw: unknown): string[] {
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

function decodeJsonObject(raw: unknown): Record<string, unknown> | null {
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

function readNested(snapshot: Record<string, unknown>, dottedKey: string): unknown {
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

function writeNested(snapshot: Record<string, unknown>, dottedKey: string, value: unknown): Record<string, unknown> {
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

function flattenKv(map: Record<string, unknown>, prefix = "", out: Record<string, string> = {}): Record<string, string> {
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

function workspaceAllowsTab(ws: WorkspaceDefRecord | null, tabId: string): boolean {
  if (tabId === "wulfperl") return true;
  if (!ws) return true;
  const upper = tabId.toUpperCase();
  if (ws.visibleTabNames.length > 0) {
    return ws.visibleTabNames.some((t) => t.toUpperCase() === upper);
  }
  if (ws.features.length > 0) {
    const hasFeature = (f: string) => ws.features.some((x) => x.toUpperCase() === f);
    if (upper === "RANKING") return hasFeature("PIXIV_RANKING");
    if (upper === "FOLLOWING") return hasFeature("PIXIV_FOLLOWING");
    if (upper === "SEARCH") return hasFeature("SEARCH");
    if (upper === "LIBRARY") return hasFeature("COLLECTION");
    if (upper === "DOWNLOADS") return hasFeature("DOWNLOAD");
  }
  return true;
}

function parseTopBarZoneConfig(raw: unknown): TopBarZoneConfig {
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

export function createFreyaSharedStore(adapter: FreyaBackendAdapter = DEFAULT_ADAPTER) {
  const snapshot = signal<Record<string, unknown>>({});
  const kvCache = signal<Record<string, string>>({});
  const hydrated = signal(false);
  const workspaces = signal<readonly WorkspaceDefRecord[]>(OFFLINE_FALLBACK_WORKSPACES);
  const orderedWorkspaces = signal<readonly WorkspaceDefRecord[]>(OFFLINE_FALLBACK_WORKSPACES);
  const activeWorkspaceId = signal<string>(FREYA_PTILO_DEFAULTS.workspaces.activeWorkspaceId);
  const sessions = signal<Record<string, WorkspaceSessionSnapshot>>({});

  const stringValue = (key: string, fallback: string): string => {
    const kv = kvCache()[key];
    if (kv !== undefined && kv.length > 0) return kv;
    const nested = readNested(snapshot(), key);
    if (typeof nested === "string" && nested.length > 0) return nested;
    if (nested !== undefined && nested !== null) return encodeSettingValue(nested);
    return fallback;
  };

  const boolValue = (key: string, fallback: boolean): boolean => {
    const kv = kvCache()[key];
    if (kv !== undefined) {
      if (kv.toLowerCase() === "true") return true;
      if (kv.toLowerCase() === "false") return false;
    }
    const nested = readNested(snapshot(), key);
    if (typeof nested === "boolean") return nested;
    if (typeof nested === "string") {
      if (nested.toLowerCase() === "true") return true;
      if (nested.toLowerCase() === "false") return false;
    }
    return fallback;
  };

  const numberValue = (key: string, fallback: number): number => {
    const kv = kvCache()[key];
    if (kv !== undefined) {
      const n = Number(kv);
      if (Number.isFinite(n)) return n;
    }
    const nested = readNested(snapshot(), key);
    if (typeof nested === "number" && Number.isFinite(nested)) return nested;
    if (typeof nested === "string") {
      const n = Number(nested);
      if (Number.isFinite(n)) return n;
    }
    return fallback;
  };

  const hasKey = (key: string): boolean =>
    key in kvCache() || readNested(snapshot(), key) !== undefined;

  const activeWorkspace = (): WorkspaceDefRecord => {
    const list = workspaces();
    const id = activeWorkspaceId();
    return list.find((w) => w.id === id) ?? list[0] ?? OFFLINE_FALLBACK_WORKSPACES[0];
  };

  const usesSiteScopedDockLayout = (ws: WorkspaceDefRecord): boolean =>
    ws.id.trim().length > 0 && ws.id.trim().toLowerCase() !== "ptilo";

  const siteDockLayoutFor = (ws: WorkspaceDefRecord): Record<string, unknown> | null => {
    if (!usesSiteScopedDockLayout(ws)) return null;
    const all = decodeJsonObject(
      hasKey("navigation.siteDockLayouts")
        ? readNested(snapshot(), "navigation.siteDockLayouts") ?? kvCache()["navigation.siteDockLayouts"]
        : null,
    );
    if (!all) return null;
    return decodeJsonObject(all[ws.id]);
  };

  const resolveDockProfileIds = (profileKey: string): string[] => {
    const raw = readNested(snapshot(), profileKey) ?? kvCache()[profileKey];
    const obj = decodeJsonObject(raw);
    if (obj) {
      const candidate = obj.tabOrder ?? obj.order ?? obj.tabs ?? obj.main;
      const parsed = decodeStringList(candidate);
      if (parsed.length > 0) return parsed;
    }
    return decodeStringList(raw);
  };

  const resolveDockProfileHidden = (profileKey: string): string[] => {
    const raw = readNested(snapshot(), profileKey) ?? kvCache()[profileKey];
    const obj = decodeJsonObject(raw);
    if (obj) {
      return decodeStringList(obj.hiddenTabs ?? obj.hidden);
    }
    return [];
  };

  // --- Appearance & Layout reactive getters (driven by ~/.freya/) ---

  const isDark = (): boolean => {
    const mode = stringValue(
      "appearance.themeMode",
      stringValue("appearance.brightness", FREYA_PTILO_DEFAULTS.appearance.brightness),
    ).toLowerCase();
    if (mode === "light") return false;
    return true;
  };

  const uiThemeStyle = (): "energy" | "calm_m3e" => {
    const pack = stringValue("appearance.themePackId", "").toLowerCase();
    if (pack === "venire_energy" || pack === "energy") return "energy";
    if (pack === "material_3_expressive" || pack === "calm_m3e") return "calm_m3e";
    return FREYA_PTILO_DEFAULTS.appearance.themeMode;
  };

  const sidebarExpanded = (): boolean =>
    boolValue("navigation.sidebarExpanded", FREYA_PTILO_DEFAULTS.navigation.sidebarExpanded);

  const cardCornerRadiusDp = (): number =>
    numberValue("cards.cardCornerRadiusDp", FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp);

  const cardGridSpacingDp = (): number =>
    numberValue("cards.cardGridSpacingDp", FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp);

  const detailSidebarWidthDp = (): number =>
    numberValue("detail.sidebarWidthDp", FREYA_PTILO_DEFAULTS.detail.sidebarWidthDp);

  const detailModuleOrder = (): readonly DetailModuleId[] => {
    const raw =
      readNested(snapshot(), "detail.toolbarCustomization.contexts.following.moduleOrder") ??
      readNested(snapshot(), "detail.moduleOrder");
    const parsed = decodeStringList(raw) as DetailModuleId[];
    return parsed.length > 0 ? parsed : FREYA_PTILO_DEFAULTS.detail.moduleOrder;
  };

  // --- Browsing / Recommendation auto-refresh settings ---

  const autoLoadMoreRecommendations = (): boolean =>
    boolValue("browsing.autoLoadMoreRecommendations", false);

  const recommendedArtistsRefreshOnEnter = (): boolean =>
    boolValue("browsing.recommendedArtistsRefreshOnEnter", false);

  const recommendRefreshOnEnter = (): boolean =>
    boolValue("browsing.recommendRefreshOnEnter", false);

  // --- Navigation / Dock / TopBar dynamic resolution ---

  const resolveDesktopDestinations = (
    ws: WorkspaceDefRecord = activeWorkspace(),
    includeWulfperl = true,
  ): readonly VenireSidebarDestinationSpec[] => {
    const siteLayout = siteDockLayoutFor(ws);
    const scoped = usesSiteScopedDockLayout(ws);

    const rawOrder = scoped
      ? decodeStringList(siteLayout?.dockTabOrder)
      : (() => {
          if (hasKey("navigation.dockTabOrder")) {
            return decodeStringList(
              readNested(snapshot(), "navigation.dockTabOrder") ?? kvCache()["navigation.dockTabOrder"],
            );
          }
          const profileOrder = resolveDockProfileIds("ptiloExtensions.desktopDockProfile");
          if (profileOrder.length > 0) return profileOrder;
          return [...FREYA_PTILO_DEFAULTS.navigation.dockTabOrder];
        })();

    const rawHidden = scoped
      ? decodeStringList(siteLayout?.dockHiddenTabs)
      : (() => {
          if (hasKey("navigation.dockHiddenTabs")) {
            return decodeStringList(
              readNested(snapshot(), "navigation.dockHiddenTabs") ?? kvCache()["navigation.dockHiddenTabs"],
            );
          }
          const profileHidden = resolveDockProfileHidden("ptiloExtensions.desktopDockProfile");
          if (profileHidden.length > 0) return profileHidden;
          return [...FREYA_PTILO_DEFAULTS.navigation.dockHiddenTabs];
        })();

    const hiddenSet = new Set<string>(rawHidden);
    for (const defHidden of DEFAULT_HIDDEN_TAB_IDS) {
      if (!rawOrder.includes(defHidden)) hiddenSet.add(defHidden);
    }

    const orderedIds: string[] = [];
    const seen = new Set<string>();
    const pushIfAllowed = (id: string) => {
      if (!TAB_BY_ID[id] || seen.has(id) || hiddenSet.has(id)) return;
      if (!workspaceAllowsTab(ws, id)) return;
      seen.add(id);
      orderedIds.push(id);
    };

    for (const id of rawOrder) pushIfAllowed(id);
    for (const entry of TAB_CATALOG) {
      if (entry.id === "wulfperl") continue;
      pushIfAllowed(entry.id);
    }
    if (includeWulfperl && !hiddenSet.has("wulfperl")) {
      pushIfAllowed("wulfperl");
    }

    if (orderedIds.length === 0) {
      orderedIds.push("recommend");
    }

    return orderedIds.map((id) => {
      const entry = TAB_BY_ID[id];
      return {
        id: entry.id,
        label: entry.label,
        glyph: entry.glyph,
        group: entry.group,
        family: entry.family,
      };
    });
  };

  const resolveMobileDockTabs = (
    ws: WorkspaceDefRecord = activeWorkspace(),
    includeWulfperl = true,
  ): readonly VenireMobileDockDestination[] => {
    const siteLayout = siteDockLayoutFor(ws);
    const scoped = usesSiteScopedDockLayout(ws);

    const rawOrder = scoped
      ? decodeStringList(siteLayout?.mobileDockTabOrder)
      : (() => {
          if (hasKey("navigation.mobileDockTabOrder")) {
            return decodeStringList(
              readNested(snapshot(), "navigation.mobileDockTabOrder") ??
                kvCache()["navigation.mobileDockTabOrder"],
            );
          }
          const profileOrder = resolveDockProfileIds("ptiloExtensions.mobileDockProfile");
          if (profileOrder.length > 0) return profileOrder;
          return [...FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder];
        })();

    const rawHidden = scoped
      ? decodeStringList(siteLayout?.mobileDockHiddenTabs)
      : (() => {
          if (hasKey("navigation.mobileDockHiddenTabs")) {
            return decodeStringList(
              readNested(snapshot(), "navigation.mobileDockHiddenTabs") ??
                kvCache()["navigation.mobileDockHiddenTabs"],
            );
          }
          const profileHidden = resolveDockProfileHidden("ptiloExtensions.mobileDockProfile");
          if (profileHidden.length > 0) return profileHidden;
          return [...FREYA_PTILO_DEFAULTS.navigation.mobileDockHiddenTabs];
        })();

    const hiddenSet = new Set<string>(rawHidden);
    const orderedIds: string[] = [];
    const seen = new Set<string>();
    const pushIfAllowed = (id: string) => {
      if (!TAB_BY_ID[id] || seen.has(id) || hiddenSet.has(id)) return;
      if (!workspaceAllowsTab(ws, id)) return;
      seen.add(id);
      orderedIds.push(id);
    };

    for (const id of rawOrder) pushIfAllowed(id);
    if (orderedIds.length === 0) {
      for (const id of FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder) pushIfAllowed(id);
    }
    if (includeWulfperl && !hiddenSet.has("wulfperl") && orderedIds.length < 5) {
      pushIfAllowed("wulfperl");
    }

    return orderedIds.slice(0, 5).map((id) => {
      const entry = TAB_BY_ID[id];
      return {
        id: entry.id,
        label: entry.label,
        glyph: entry.glyph,
        family: entry.family === "cyan" ? "blue" : entry.family,
      };
    });
  };

  const resolveTopBarCustomization = (): TopBarCustomizationConfig => {
    const raw =
      readNested(snapshot(), "navigation.topBarCustomization") ??
      kvCache()["navigation.topBarCustomization"];
    const obj = decodeJsonObject(raw);
    if (!obj) {
      return {
        defaultConfig: parseTopBarZoneConfig({}),
        pageOverrides: {},
      };
    }
    const defaultConfig = parseTopBarZoneConfig(obj.default);
    const pagesRaw = decodeJsonObject(obj.pages) ?? {};
    const pageOverrides: Record<string, TopBarZoneConfig> = {};
    for (const [pageId, cfg] of Object.entries(pagesRaw)) {
      pageOverrides[pageId] = parseTopBarZoneConfig(cfg);
    }
    return { defaultConfig, pageOverrides };
  };

  const resolveTopBarConfigForPage = (pageId: string): TopBarZoneConfig => {
    const custom = resolveTopBarCustomization();
    return custom.pageOverrides[pageId] ?? custom.defaultConfig;
  };

  const toTopBarGlyph = (id: string): VenireSegmentOption<string>["glyph"] => {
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
  };

  const resolveTopBarTabs = (
    ws: WorkspaceDefRecord = activeWorkspace(),
  ): readonly VenireSegmentOption<string>[] => {
    const desktop = resolveDesktopDestinations(ws, false);
    const browseTabs = desktop.filter((d) => TAB_BY_ID[d.id]?.isTopBrowseTab);
    const list = browseTabs.length > 0 ? browseTabs : desktop.slice(0, 3);
    return list.map((d) => ({
      value: d.id,
      label: d.label,
      glyph: toTopBarGlyph(d.id),
      family: d.family as VenireSegmentOption<string>["family"],
    }));
  };

  const sidebarWorkspaces = (): readonly VenireSidebarWorkspaceSpec[] =>
    orderedWorkspaces().map((w) => ({
      id: w.id,
      name: w.name,
      iconText: w.icon,
      subtitle: w.subtitle,
      accentColor: w.accentColorHex,
      pinned: w.pinned,
    }));

  const popoverWorkspaces = (): readonly VenireSwitcherWorkspaceItem[] =>
    orderedWorkspaces().map((w) => ({
      id: w.id,
      name: w.name,
      iconText: w.icon,
      subtitle: w.subtitle,
      badgeText: w.badgeText,
      accentColor: w.accentColorHex,
      pinned: w.pinned,
    }));

  const resolveStartupTab = (
    ws: WorkspaceDefRecord = activeWorkspace(),
    session?: WorkspaceSessionSnapshot,
  ): PtiloNavTabId => {
    const effectiveSession = session ?? sessions()[ws.id];
    const normalizeTab = (raw: unknown): PtiloNavTabId | null => {
      if (typeof raw !== "string" || !raw.trim()) return null;
      const lower = raw.trim().toLowerCase();
      const match = TAB_CATALOG.find((t) => t.id.toLowerCase() === lower);
      if (!match) return null;
      return workspaceAllowsTab(ws, match.id) ? match.id : null;
    };

    const fromSession = normalizeTab(effectiveSession?.activeTab);
    if (fromSession) return fromSession;

    const fromHome = normalizeTab(ws.homeTabName);
    if (fromHome) return fromHome;

    const visible = resolveDesktopDestinations(ws, false);
    if (visible.length > 0 && visible[0].id in TAB_BY_ID) {
      return visible[0].id as PtiloNavTabId;
    }
    return "recommend";
  };

  // --- Live Backend Hydration & Write-Back ---

  const applySnapshot = (raw: Record<string, unknown>) => {
    const clean = { ...raw };
    delete clean.ptiloAccount;
    snapshot.set(clean);
    kvCache.set(flattenKv(clean));
  };

  const hydrate = async (): Promise<{
    workspace: WorkspaceDefRecord;
    session: WorkspaceSessionSnapshot;
    startupTab: PtiloNavTabId;
  }> => {
    const [settingsRes, workspacesRes] = await Promise.allSettled([
      adapter.exportSettingsSnapshot(false),
      adapter.fetchWorkspaces(),
    ]);

    if (settingsRes.status === "fulfilled" && settingsRes.value) {
      applySnapshot(settingsRes.value);
    }

    if (workspacesRes.status === "fulfilled" && workspacesRes.value.workspaces.length > 0) {
      workspaces.set(workspacesRes.value.workspaces);
      orderedWorkspaces.set(workspacesRes.value.orderedWorkspaces);
      activeWorkspaceId.set(workspacesRes.value.activeWorkspaceId);
    }

    const active = activeWorkspace();
    let session: WorkspaceSessionSnapshot = {};
    try {
      session = await adapter.fetchWorkspaceSession(active.id);
      sessions.update((prev) => ({ ...prev, [active.id]: session }));
    } catch {
      session = sessions()[active.id] ?? {};
    }

    hydrated.set(true);
    return {
      workspace: active,
      session,
      startupTab: resolveStartupTab(active, session),
    };
  };

  const setSettingValue = async (key: string, value: unknown): Promise<void> => {
    snapshot.update((prev) => writeNested(prev, key, value));
    kvCache.update((prev) => ({ ...prev, [key]: encodeSettingValue(value) }));
    await adapter.saveSetting(key, value);
  };

  const setDarkMode = async (dark: boolean): Promise<void> => {
    await setSettingValue("appearance.themeMode", dark ? "dark" : "light");
  };

  const setSidebarExpanded = async (expanded: boolean): Promise<void> => {
    await setSettingValue("navigation.sidebarExpanded", expanded);
  };

  const saveSession = async (
    workspaceId: string,
    patch: WorkspaceSessionSnapshot,
  ): Promise<void> => {
    const merged: WorkspaceSessionSnapshot = {
      ...(sessions()[workspaceId] ?? {}),
      ...patch,
    };
    sessions.update((prev) => ({ ...prev, [workspaceId]: merged }));
    await adapter.saveWorkspaceSession(workspaceId, merged);
  };

  const switchActiveWorkspace = async (
    targetWorkspaceId: string,
    currentSessionPatch?: WorkspaceSessionSnapshot,
  ): Promise<{
    workspace: WorkspaceDefRecord;
    session: WorkspaceSessionSnapshot;
    targetTab: PtiloNavTabId;
  }> => {
    const prevId = activeWorkspaceId();
    if (currentSessionPatch && prevId) {
      try {
        await saveSession(prevId, currentSessionPatch);
      } catch {
        // Non-fatal: continue switching workspace
      }
    }

    try {
      const payload = await adapter.switchWorkspace(targetWorkspaceId);
      if (payload.workspaces.length > 0) {
        workspaces.set(payload.workspaces);
        orderedWorkspaces.set(payload.orderedWorkspaces);
      }
      activeWorkspaceId.set(payload.activeWorkspaceId || targetWorkspaceId);
    } catch {
      activeWorkspaceId.set(targetWorkspaceId);
    }

    const active = activeWorkspace();
    let session: WorkspaceSessionSnapshot = {};
    try {
      session = await adapter.fetchWorkspaceSession(active.id);
      sessions.update((prev) => ({ ...prev, [active.id]: session }));
    } catch {
      session = sessions()[active.id] ?? {};
    }

    return {
      workspace: active,
      session,
      targetTab: resolveStartupTab(active, session),
    };
  };

  return {
    hydrated,
    snapshot,
    kvCache,
    workspaces,
    orderedWorkspaces,
    activeWorkspaceId,
    activeWorkspace,
    sessions,
    stringValue,
    boolValue,
    numberValue,
    hasKey,
    isDark,
    uiThemeStyle,
    sidebarExpanded,
    cardCornerRadiusDp,
    cardGridSpacingDp,
    detailSidebarWidthDp,
    detailModuleOrder,
    autoLoadMoreRecommendations,
    recommendedArtistsRefreshOnEnter,
    recommendRefreshOnEnter,
    resolveDesktopDestinations,
    resolveMobileDockTabs,
    resolveTopBarCustomization,
    resolveTopBarConfigForPage,
    resolveTopBarTabs,
    sidebarWorkspaces,
    popoverWorkspaces,
    resolveStartupTab,
    applySnapshot,
    hydrate,
    setSettingValue,
    setDarkMode,
    setSidebarExpanded,
    saveSession,
    switchActiveWorkspace,
  };
}

export type FreyaSharedStore = ReturnType<typeof createFreyaSharedStore>;
