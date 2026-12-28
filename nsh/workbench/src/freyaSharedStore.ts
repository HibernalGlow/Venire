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
import type { VenireMobileDockDestination } from "../../packages/venire-ui/src/components/mobile";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { VenireSidebarWorkspaceSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader";
import type { VenireSwitcherWorkspaceItem } from "../../packages/venire-ui/src/components/bubbles";
import type { VenireSegmentOption } from "../../packages/venire-ui/src/components/chrome";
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
  saveSetting,
  saveWorkspaceSession,
  switchWorkspace,
  type WorkspaceDefRecord,
  type WorkspaceRegistryPayload,
  type WorkspaceSessionSnapshot,
} from "./ptiloBackend";
import {
  DEFAULT_VENIRE_SHAPE_CONFIG,
  createVenireShapeConfigFromKeyValues,
  type VenireShapeConfig,
} from "../../packages/venire-ui/src/components/expressive";
import {
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  applyFreyaLanguagePreference,
  isFreyaLanguageKey,
  normalizeLocaleTag,
  readFreyaLanguagePreference,
  setVenireLocale,
  writeFreyaLanguagePreference,
} from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  DEFAULT_HIDDEN_TAB_IDS,
  OFFLINE_FALLBACK_WORKSPACES,
  TAB_BY_ID,
  TAB_CATALOG,
  THEME_PRESET_SEEDS,
  clampInt,
  decodeJsonObject,
  decodeStringList,
  flattenKv,
  normalizeHexSeed,
  parseBubblePlacement,
  parseCardAspectMode,
  parseCardInfoStyle,
  parseCustomizersImportPayload,
  parseFeedLayoutMode,
  parseTopBarZoneConfig,
  readNested,
  toTopBarGlyph,
  workspaceAllowsTab,
  writeNested,
  type PtiloNavTabId,
  type TopBarCustomizationConfig,
  type TopBarHeaderItemRule,
  type TopBarZoneConfig,
} from "./freyaSharedStoreHelpers";

export type {
  PtiloNavTabId,
  TopBarHeaderItemRule,
  TopBarZoneConfig,
  TopBarCustomizationConfig,
};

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

  const useDynamicColor = (): boolean =>
    boolValue("appearance.useDynamicColor", FREYA_PTILO_DEFAULTS.appearance.useDynamicColor);

  const themePreset = (): string =>
    stringValue("appearance.activeThemePresetId", FREYA_PTILO_DEFAULTS.appearance.activeThemePresetId);

  const customSeedColor = (): string | null =>
    normalizeHexSeed(stringValue("appearance.customSeedColor", ""));

  const amoledBlack = (): boolean =>
    boolValue("appearance.blackTheme", FREYA_PTILO_DEFAULTS.appearance.blackTheme);

  /**
   * Resolves dynamic color seed following Venire priority:
   * `customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)`.
   */
  const resolveThemeSeedConfig = (systemAccent?: string | null) => {
    const isEnergy = uiThemeStyle() === "energy";
    const rawPreset = themePreset().trim();
    const dynamicEnabled = useDynamicColor();
    const preset = isEnergy
      ? "energy"
      : dynamicEnabled || rawPreset === "system"
        ? "system"
        : rawPreset in THEME_PRESET_SEEDS
          ? rawPreset
          : "ptiloSage";
    const custom = customSeedColor();
    const sys = normalizeHexSeed(systemAccent);
    const seed = custom
      ? custom
      : preset !== "system"
        ? (THEME_PRESET_SEEDS[preset] ?? "#5D7A44")
        : sys
          ? sys
          : "#5D7A44";
    const source: "customSeedColor" | "preset" | "systemAccent" | "ptiloSage" = custom
      ? "customSeedColor"
      : preset !== "system"
        ? "preset"
        : sys
          ? "systemAccent"
          : "ptiloSage";
    return {
      preset,
      seed,
      source,
      customSeedColor: custom,
      useDynamicColor: dynamicEnabled,
      amoledBlack: amoledBlack(),
      isEnergy,
      isDark: isDark(),
    };
  };

  const sidebarExpanded = (): boolean =>
    boolValue("navigation.sidebarExpanded", FREYA_PTILO_DEFAULTS.navigation.sidebarExpanded);

  // --- Shape system (`appearance.shape*`) reactive getters ---

  const shapeConfig = (
    options: { readonly launchSeed?: number; readonly periodicTick?: number } = {},
  ): VenireShapeConfig =>
    createVenireShapeConfigFromKeyValues({
      readBool: (k, fb) => boolValue(k, fb),
      readString: (k, fb) => stringValue(k, fb),
      readInt: (k, fb) => Math.round(numberValue(k, fb)),
      launchSeed: options.launchSeed,
      periodicTick: options.periodicTick,
    });

  const shapeMorphEnabled = (): boolean => shapeConfig().morphEnabled;
  const shapeRandomTrigger = () => shapeConfig().randomTrigger;
  const shapeRandomIntervalSeconds = (): number => shapeConfig().randomIntervalSeconds;
  const shapeFixedHeroPreset = () => shapeConfig().fixedHeroPreset;

  // --- Card density & layout (`cards.*`) reactive getters ---

  const cardCornerRadiusDp = (): number =>
    clampInt(
      numberValue("cards.cardCornerRadiusDp", FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp),
      0,
      32,
    );

  const cardGridSpacingDp = (): number =>
    resolvePtiloGridSpacing(
      numberValue("cards.cardGridSpacingDp", FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp),
    );

  const cardLayoutMode = (): PtiloFeedLayoutMode =>
    parseFeedLayoutMode(stringValue("cards.feedLayoutMode", "masonry"));

  const cardAspectMode = (): PtiloCardAspectMode =>
    parseCardAspectMode(
      stringValue(
        "cards.cardAspectMode",
        stringValue("cards.aspectMode", FREYA_PTILO_DEFAULTS.cards.cardAspectMode),
      ),
    );

  const cardInfoStyle = (): PtiloCardInfoStyle =>
    parseCardInfoStyle(
      stringValue(
        "cards.cardInfoStyle",
        stringValue("cards.infoStyle", FREYA_PTILO_DEFAULTS.cards.cardInfoStyle),
      ),
    );

  const cardDensityOffset = (): number =>
    clampInt(numberValue("cards.densityOffset", 0), -1, 2);

  const cardMinWidthDp = (): number =>
    clampInt(
      numberValue("cards.cardMinWidthDp", FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp),
      PTILO_WATERFALL_MIN_WIDTH_MIN,
      PTILO_WATERFALL_MIN_WIDTH_MAX,
    );

  const cardShowTags = (): boolean =>
    boolValue("cards.cardShowTags", FREYA_PTILO_DEFAULTS.cards.cardShowTags);

  const cardTagDisplayMode = (): string =>
    stringValue("cards.cardTagDisplayMode", FREYA_PTILO_DEFAULTS.cards.cardTagDisplayMode);

  const cardShowAiBadge = (): boolean =>
    boolValue("cards.cardShowAiBadge", FREYA_PTILO_DEFAULTS.cards.cardShowAiBadge);

  const cardCompactBookmarkCount = (): boolean =>
    boolValue("cards.cardCompactBookmarkCount", FREYA_PTILO_DEFAULTS.cards.cardCompactBookmarkCount);

  const masonryMultiImageCarousel = (): boolean =>
    boolValue("cards.masonryMultiImageCarousel", FREYA_PTILO_DEFAULTS.cards.masonryMultiImageCarousel);

  const masonryHorizontalMode = (): boolean =>
    boolValue("cards.masonryHorizontalMode", FREYA_PTILO_DEFAULTS.cards.masonryHorizontalMode);

  const masonrySwipeStepScroll = (): boolean =>
    boolValue("cards.masonrySwipeStepScroll", FREYA_PTILO_DEFAULTS.cards.masonrySwipeStepScroll);

  const cardDensityConfig = () => ({
    layoutMode: cardLayoutMode(),
    aspectMode: cardAspectMode(),
    infoStyle: cardInfoStyle(),
    densityOffset: cardDensityOffset(),
    cornerRadiusDp: cardCornerRadiusDp(),
    gridSpacingDp: cardGridSpacingDp(),
    cardMinWidthDp: cardMinWidthDp(),
    cardShowTags: cardShowTags(),
    cardTagDisplayMode: cardTagDisplayMode(),
    cardShowAiBadge: cardShowAiBadge(),
    cardCompactBookmarkCount: cardCompactBookmarkCount(),
    masonryMultiImageCarousel: masonryMultiImageCarousel(),
    masonryHorizontalMode: masonryHorizontalMode(),
    masonrySwipeStepScroll: masonrySwipeStepScroll(),
  });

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
      if (id === "wulfperl" && !includeWulfperl) return;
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
    includeWulfperl = false,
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
      if (id === "wulfperl" && !includeWulfperl) return;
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

  const languagePreference = (): string => readFreyaLanguagePreference({ stringValue });

  const resolvedLocale = (): string | null => normalizeLocaleTag(languagePreference());

  const applySnapshot = (raw: Record<string, unknown>) => {
    const clean = { ...raw };
    delete clean.ptiloAccount;
    snapshot.set(clean);
    kvCache.set(flattenKv(clean));
    const pref = readFreyaLanguagePreference({ stringValue });
    if (pref) {
      applyFreyaLanguagePreference(pref);
    }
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
    if (isFreyaLanguageKey(key)) {
      setVenireLocale(typeof value === "string" ? value : value == null ? null : String(value));
    }
    await adapter.saveSetting(key, value);
  };

  const setLanguagePreference = async (raw: string | null): Promise<string | null> =>
    writeFreyaLanguagePreference({ stringValue, setSettingValue }, raw);

  const setDarkMode = async (dark: boolean): Promise<void> => {
    await setSettingValue("appearance.themeMode", dark ? "dark" : "light");
  };

  const setSidebarExpanded = async (expanded: boolean): Promise<void> => {
    await setSettingValue("navigation.sidebarExpanded", expanded);
  };

  const setShapeConfig = async (
    next: Partial<VenireShapeConfig>,
  ): Promise<void> => {
    const writes: Promise<void>[] = [];
    if (next.morphEnabled !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeMorphEnabled", Boolean(next.morphEnabled)),
      );
    }
    if (next.randomTrigger !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeRandomTrigger", next.randomTrigger),
      );
    }
    if (next.randomIntervalSeconds !== undefined) {
      writes.push(
        setSettingValue(
          "appearance.shapeRandomIntervalSeconds",
          clampInt(next.randomIntervalSeconds, 5, 300),
        ),
      );
    }
    if (next.fixedHeroPreset !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeFixedHeroPreset", next.fixedHeroPreset),
      );
    }
    if (next.applyAvatars !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeApplyAvatars", Boolean(next.applyAvatars)),
      );
    }
    if (next.applyHero !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeApplyHero", Boolean(next.applyHero)),
      );
    }
    if (next.applyEmptyStates !== undefined) {
      writes.push(
        setSettingValue(
          "appearance.shapeApplyEmptyStates",
          Boolean(next.applyEmptyStates),
        ),
      );
    }
    if (next.applyBadges !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeApplyBadges", Boolean(next.applyBadges)),
      );
    }
    if (next.applyMediaAccents !== undefined) {
      writes.push(
        setSettingValue(
          "appearance.shapeApplyMediaAccents",
          Boolean(next.applyMediaAccents),
        ),
      );
    }
    await Promise.all(writes);
  };

  const resetShapeConfig = async (): Promise<void> => {
    await setShapeConfig(DEFAULT_VENIRE_SHAPE_CONFIG);
  };

  const setCardCornerRadiusDp = async (value: number): Promise<void> => {
    await setSettingValue("cards.cardCornerRadiusDp", clampInt(value, 0, 32));
  };

  const setCardGridSpacingDp = async (value: number): Promise<void> => {
    await setSettingValue("cards.cardGridSpacingDp", resolvePtiloGridSpacing(value));
  };

  const setCardLayoutMode = async (mode: PtiloFeedLayoutMode): Promise<void> => {
    await setSettingValue(
      "cards.feedLayoutMode",
      normalizePtiloFeedLayoutMode(parseFeedLayoutMode(mode)),
    );
  };

  const setCardAspectMode = async (mode: PtiloCardAspectMode): Promise<void> => {
    await setSettingValue("cards.cardAspectMode", parseCardAspectMode(mode).toUpperCase());
  };

  const setCardInfoStyle = async (style: PtiloCardInfoStyle): Promise<void> => {
    await setSettingValue("cards.cardInfoStyle", parseCardInfoStyle(style));
  };

  const setCardDensityOffset = async (offset: number): Promise<void> => {
    await setSettingValue("cards.densityOffset", clampInt(offset, -1, 2));
  };

  const setCardMinWidthDp = async (widthDp: number): Promise<void> => {
    await setSettingValue(
      "cards.cardMinWidthDp",
      clampInt(widthDp, PTILO_WATERFALL_MIN_WIDTH_MIN, PTILO_WATERFALL_MIN_WIDTH_MAX),
    );
  };

  const setCardShowTags = async (show: boolean): Promise<void> => {
    await setSettingValue("cards.cardShowTags", Boolean(show));
  };

  const setCardTagDisplayMode = async (mode: string): Promise<void> => {
    await setSettingValue("cards.cardTagDisplayMode", mode.trim().toUpperCase() || "FAVORITES_ONLY");
  };

  const setCardShowAiBadge = async (show: boolean): Promise<void> => {
    await setSettingValue("cards.cardShowAiBadge", Boolean(show));
  };

  const setCardCompactBookmarkCount = async (compact: boolean): Promise<void> => {
    await setSettingValue("cards.cardCompactBookmarkCount", Boolean(compact));
  };

  const setMasonryMultiImageCarousel = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.masonryMultiImageCarousel", Boolean(enabled));
  };

  const setMasonryHorizontalMode = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.masonryHorizontalMode", Boolean(enabled));
  };

  const setMasonrySwipeStepScroll = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.masonrySwipeStepScroll", Boolean(enabled));
  };

  const setCardDensityConfig = async (
    patch: Partial<{
      readonly layoutMode: PtiloFeedLayoutMode;
      readonly aspectMode: PtiloCardAspectMode;
      readonly infoStyle: PtiloCardInfoStyle;
      readonly densityOffset: number;
      readonly cornerRadiusDp: number;
      readonly gridSpacingDp: number;
      readonly cardMinWidthDp: number;
      readonly cardShowTags: boolean;
      readonly cardTagDisplayMode: string;
      readonly cardShowAiBadge: boolean;
      readonly cardCompactBookmarkCount: boolean;
      readonly masonryMultiImageCarousel: boolean;
      readonly masonryHorizontalMode: boolean;
      readonly masonrySwipeStepScroll: boolean;
    }>,
  ): Promise<void> => {
    const writes: Promise<void>[] = [];
    if (patch.layoutMode !== undefined) writes.push(setCardLayoutMode(patch.layoutMode));
    if (patch.aspectMode !== undefined) writes.push(setCardAspectMode(patch.aspectMode));
    if (patch.infoStyle !== undefined) writes.push(setCardInfoStyle(patch.infoStyle));
    if (patch.densityOffset !== undefined) writes.push(setCardDensityOffset(patch.densityOffset));
    if (patch.cornerRadiusDp !== undefined) writes.push(setCardCornerRadiusDp(patch.cornerRadiusDp));
    if (patch.gridSpacingDp !== undefined) writes.push(setCardGridSpacingDp(patch.gridSpacingDp));
    if (patch.cardMinWidthDp !== undefined) writes.push(setCardMinWidthDp(patch.cardMinWidthDp));
    if (patch.cardShowTags !== undefined) writes.push(setCardShowTags(patch.cardShowTags));
    if (patch.cardTagDisplayMode !== undefined) writes.push(setCardTagDisplayMode(patch.cardTagDisplayMode));
    if (patch.cardShowAiBadge !== undefined) writes.push(setCardShowAiBadge(patch.cardShowAiBadge));
    if (patch.cardCompactBookmarkCount !== undefined) writes.push(setCardCompactBookmarkCount(patch.cardCompactBookmarkCount));
    if (patch.masonryMultiImageCarousel !== undefined) writes.push(setMasonryMultiImageCarousel(patch.masonryMultiImageCarousel));
    if (patch.masonryHorizontalMode !== undefined) writes.push(setMasonryHorizontalMode(patch.masonryHorizontalMode));
    if (patch.masonrySwipeStepScroll !== undefined) writes.push(setMasonrySwipeStepScroll(patch.masonrySwipeStepScroll));
    await Promise.all(writes);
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

  // --- Versioned Customizers Export / Import (Schema v1) ---

  const exportCustomizersSnapshot = () => {
    const custom = resolveTopBarCustomization();
    return {
      schemaVersion: 1 as const,
      topBar: {
        version: 1,
        default: custom.defaultConfig,
        pages: custom.pageOverrides,
      },
      bubblePlacement: parseBubblePlacement(
        stringValue(
          "navigation.mobileBubblePlacement",
          FREYA_PTILO_DEFAULTS.navigation.mobileBubblePlacement,
        ),
      ),
      dock: {
        mobileDockTabOrder: decodeStringList(
          readNested(snapshot(), "navigation.mobileDockTabOrder") ??
            kvCache()["navigation.mobileDockTabOrder"] ??
            [...FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder],
        ),
        mobileDockHiddenTabs: decodeStringList(
          readNested(snapshot(), "navigation.mobileDockHiddenTabs") ??
            kvCache()["navigation.mobileDockHiddenTabs"] ??
            [...FREYA_PTILO_DEFAULTS.navigation.mobileDockHiddenTabs],
        ),
        labelMode: stringValue("navigation.mobileDockLabelMode", "selectedOnly"),
        collapsed: boolValue("navigation.mobileDockCollapsed", false),
        showHub: boolValue("navigation.mobileDockShowHub", true),
      },
      shape: shapeConfig(),
      cards: cardDensityConfig(),
    };
  };

  const importCustomizersSnapshot = async (
    raw: unknown,
  ): Promise<{ migratedFromVersion: number; appliedKeys: string[] }> => {
    const { migratedFromVersion, updates } = parseCustomizersImportPayload(raw);
    const appliedKeys: string[] = [];
    for (const u of updates) {
      await setSettingValue(u.key, u.value);
      appliedKeys.push(u.key);
    }
    return { migratedFromVersion, appliedKeys };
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
    useDynamicColor,
    themePreset,
    customSeedColor,
    amoledBlack,
    resolveThemeSeedConfig,
    sidebarExpanded,
    shapeConfig,
    shapeMorphEnabled,
    shapeRandomTrigger,
    shapeRandomIntervalSeconds,
    shapeFixedHeroPreset,
    cardCornerRadiusDp,
    cardGridSpacingDp,
    cardLayoutMode,
    cardAspectMode,
    cardInfoStyle,
    cardDensityOffset,
    cardMinWidthDp,
    cardShowTags,
    cardTagDisplayMode,
    cardShowAiBadge,
    cardCompactBookmarkCount,
    masonryMultiImageCarousel,
    masonryHorizontalMode,
    masonrySwipeStepScroll,
    cardDensityConfig,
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
    languagePreference,
    resolvedLocale,
    applySnapshot,
    hydrate,
    setSettingValue,
    setLanguagePreference,
    setDarkMode,
    setSidebarExpanded,
    setShapeConfig,
    resetShapeConfig,
    setCardCornerRadiusDp,
    setCardGridSpacingDp,
    setCardLayoutMode,
    setCardAspectMode,
    setCardInfoStyle,
    setCardDensityOffset,
    setCardMinWidthDp,
    setCardShowTags,
    setCardTagDisplayMode,
    setCardShowAiBadge,
    setCardCompactBookmarkCount,
    setMasonryMultiImageCarousel,
    setMasonryHorizontalMode,
    setMasonrySwipeStepScroll,
    setCardDensityConfig,
    exportCustomizersSnapshot,
    importCustomizersSnapshot,
    saveSession,
    switchActiveWorkspace,
  };
}

export type FreyaSharedStore = ReturnType<typeof createFreyaSharedStore>;
