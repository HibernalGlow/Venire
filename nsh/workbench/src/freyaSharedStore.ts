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
import { createSidebarProjection, defaultSidebarGroup, sidebarGroupsKey } from "./sidebarGroups";
import type { VenireMobileDockDestination } from "../../packages/venire-ui/src/components/mobile";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { VenireSidebarWorkspaceSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader";
import type { VenireSwitcherWorkspaceItem } from "../../packages/venire-ui/src/components/bubbles";
import { VenireNavigationLayers, type VenireSegmentOption } from "../../packages/venire-ui/src/components/chrome";
import {
  FREYA_PTILO_DEFAULTS,
  type DetailModuleId,
} from "../../packages/venire-ui/src/tokens/freya_defaults";
import {
  VENIRE_THEME_PACK_SPECS,
  parseVenireThemePackId,
  themePackToUiMode,
  uiModeToThemePack,
  type VenireBuiltinThemePackId,
} from "../../packages/venire-ui/src/tokens/theme_packs";
import {
  SITE_THEMES_STORE_KEY,
  decodeSiteThemeMap,
  resolveSiteThemeConfig,
  type SiteThemeConfig,
} from "../../packages/venire-ui/src/tokens/site_themes";
import type { VenireThemeMode } from "../../packages/venire-ui/src/tokens/venire_theme";
import type {
  WorkspaceDefRecord,
  WorkspaceSessionSnapshot,
} from "./ptiloBackend";
import { ptiloSiteGlyphForKey } from "../../packages/venire-ui/src";
import { buildDirectSiteSwitcherItems, canonicalSiteKeyForWorkspace } from "./directSiteCatalog";
import { resolveActiveSiteContext } from "./siteArchetype";
import {
  resolveDefaultRouteForSite,
  resolveSidebarRouteLabel,
} from "./siteSwitchCoordinator";
import {
  createVenireShapeConfigFromKeyValues,
  type VenireShapeConfig,
} from "../../packages/venire-ui/src/components/expressive";
import {
  decodePtiloDetailCustomizerConfig,
  type PtiloDetailCustomizerConfig,
} from "../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import type { PtiloDetailSidebarMode } from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  DEFAULT_HIDDEN_TAB_IDS,
  OFFLINE_FALLBACK_WORKSPACES,
  TAB_BY_ID,
  TAB_CATALOG,
  THEME_PRESET_SEEDS,
  decodeJsonObject,
  decodeStringList,
  defaultPtiloTabLayers,
  normalizeHexSeed,
  parseBubblePlacement,
  parseTopBarZoneConfig,
  readNested,
  resolveWorkspaceGlyph,
  toTopBarGlyph,
  workspaceAllowsTab,
  type PtiloNavTabId,
  type TopBarCustomizationConfig,
  type TopBarZoneConfig,
} from "./freyaSharedStoreHelpers";
import {
  DEFAULT_ADAPTER,
  type FreyaBackendAdapter,
  type FreyaCardDensityConfig,
  type FreyaCardDensityPatch,
  type FreyaCustomizersExportSnapshot,
  type FreyaCustomizersImportResult,
  type FreyaHydrateResult,
  type FreyaKvReaders,
  type FreyaPersistenceDeps,
  type FreyaSignalHandle,
  type FreyaStoreSignals,
  type FreyaThemeSeedConfig,
  type FreyaWorkspaceSwitchResult,
  type MobileBubblePlacement,
  type TopBarHeaderItemRule,
} from "./freyaSharedStoreTypes";
import {
  createFreyaCardReaders,
  createFreyaKvReaders,
  createFreyaStorePersistence,
} from "./freyaSharedStorePersistence";

export {
  DEFAULT_ADAPTER,
  createFreyaCardReaders,
  createFreyaKvReaders,
  createFreyaStorePersistence,
};

export type {
  MobileBubblePlacement,
  PtiloNavTabId,
  TopBarHeaderItemRule,
  TopBarZoneConfig,
  TopBarCustomizationConfig,
  FreyaBackendAdapter,
  FreyaSignalHandle,
  FreyaStoreSignals,
  FreyaKvReaders,
  FreyaThemeSeedConfig,
  FreyaCardDensityConfig,
  FreyaCardDensityPatch,
  FreyaHydrateResult,
  FreyaWorkspaceSwitchResult,
  FreyaCustomizersExportSnapshot,
  FreyaCustomizersImportResult,
  FreyaPersistenceDeps,
};

export function createFreyaSharedStore(adapter: FreyaBackendAdapter = DEFAULT_ADAPTER) {
  const snapshot = signal<Record<string, unknown>>({});
  const kvCache = signal<Record<string, string>>({});
  const hydrated = signal(false);
  const workspaces = signal<readonly WorkspaceDefRecord[]>(OFFLINE_FALLBACK_WORKSPACES);
  const orderedWorkspaces = signal<readonly WorkspaceDefRecord[]>(OFFLINE_FALLBACK_WORKSPACES);
  const activeWorkspaceId = signal<string>(FREYA_PTILO_DEFAULTS.workspaces.activeWorkspaceId);
  const sessions = signal<Record<string, WorkspaceSessionSnapshot>>({});

  const kvReaders = createFreyaKvReaders(snapshot, kvCache);
  const { stringValue, boolValue, numberValue, hasKey } = kvReaders;
  const cardReaders = createFreyaCardReaders(kvReaders);

  const activeWorkspace = (): WorkspaceDefRecord => {
    const list = workspaces();
    const id = activeWorkspaceId();
    return list.find((w) => w.id === id) ?? list[0] ?? OFFLINE_FALLBACK_WORKSPACES[0];
  };

  const activeSiteContext = (ws: WorkspaceDefRecord = activeWorkspace()) =>
    resolveActiveSiteContext(ws);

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
    const canonical = canonicalSiteKeyForWorkspace(ws);
    return decodeJsonObject(all[canonical] ?? all[ws.id]);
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

  const themePackId = (): VenireBuiltinThemePackId => {
    const raw = stringValue("appearance.themePackId", "").trim();
    if (!raw) {
      return uiModeToThemePack(FREYA_PTILO_DEFAULTS.appearance.themeMode);
    }
    return parseVenireThemePackId(raw);
  };

  const uiThemeStyle = (): VenireThemeMode => themePackToUiMode(themePackId());

  const useDynamicColor = (): boolean =>
    boolValue("appearance.useDynamicColor", FREYA_PTILO_DEFAULTS.appearance.useDynamicColor);

  const themePreset = (): string =>
    stringValue("appearance.activeThemePresetId", FREYA_PTILO_DEFAULTS.appearance.activeThemePresetId);

  const customSeedColor = (): string | null =>
    normalizeHexSeed(stringValue("appearance.customSeedColor", ""));

  const amoledBlack = (): boolean =>
    boolValue("appearance.blackTheme", FREYA_PTILO_DEFAULTS.appearance.blackTheme);

  const siteThemeOverrides = (): Record<string, SiteThemeConfig> =>
    decodeSiteThemeMap(
      readNested(snapshot(), SITE_THEMES_STORE_KEY) ?? kvCache()[SITE_THEMES_STORE_KEY],
    );

  const siteThemeConfig = (siteKey?: string): SiteThemeConfig | null =>
    resolveSiteThemeConfig(
      siteKey ?? canonicalSiteKeyForWorkspace(activeWorkspace()),
      siteThemeOverrides(),
    );

  const setSiteThemeConfig = async (
    siteKey: string,
    patch: SiteThemeConfig | null,
  ): Promise<void> => {
    const key = canonicalSiteKeyForWorkspace({ ...activeWorkspace(), id: siteKey, providers: [] });
    const next = { ...siteThemeOverrides() };
    if (!patch) {
      delete next[key];
    } else {
      next[key] = { ...(next[key] ?? {}), ...patch };
    }
    await persistence.setSettingValue(SITE_THEMES_STORE_KEY, next);
  };

  /**
   * Resolves dynamic color seed following Venire priority:
   * `per-site custom override > global customSeedColor > per-site default > explicit preset > systemAccent > pack default`.
   */
  const resolveThemeSeedConfig = (systemAccent?: string | null): FreyaThemeSeedConfig => {
    const siteKey = canonicalSiteKeyForWorkspace(activeWorkspace());
    const overrides = siteThemeOverrides();
    const siteOverride = overrides[siteKey] ?? null;
    const siteResolved = resolveSiteThemeConfig(siteKey, overrides);

    const rawPack =
      siteOverride?.themePackId ??
      stringValue("appearance.themePackId", "").trim();
    const themePack = rawPack
      ? parseVenireThemePackId(rawPack)
      : themePackId();
    const spec = VENIRE_THEME_PACK_SPECS[themePack];
    const isEnergy = !spec.capabilities.acceptsDynamicColor;
    const prefersSystem = spec.capabilities.usesTintedRooms;
    const rawPreset = themePreset().trim();
    const dynamicEnabled = useDynamicColor();
    const siteOverrideSeed = normalizeHexSeed(siteOverride?.seed);
    const globalCustom = spec.capabilities.acceptsCustomSeed ? customSeedColor() : null;
    const siteDefaultSeed = normalizeHexSeed(siteResolved?.seed);
    const activeSiteSeed = spec.capabilities.acceptsCustomSeed
      ? (siteOverrideSeed ?? globalCustom ?? siteDefaultSeed)
      : null;

    const preset = isEnergy
      ? "energy"
      : activeSiteSeed
        ? (siteResolved?.preset && siteResolved.preset in THEME_PRESET_SEEDS
            ? siteResolved.preset
            : "system")
        : dynamicEnabled || rawPreset === "system"
          ? "system"
          : rawPreset in THEME_PRESET_SEEDS
            ? rawPreset
            : prefersSystem
              ? "system"
              : "ptiloSage";
    const sys = normalizeHexSeed(systemAccent);
    const defaultSeed = spec.capabilities.defaultSeed;
    const seed = activeSiteSeed
      ? activeSiteSeed
      : preset !== "system"
        ? (THEME_PRESET_SEEDS[preset] ?? defaultSeed)
        : sys
          ? sys
          : defaultSeed;
    const source: FreyaThemeSeedConfig["source"] = activeSiteSeed
      ? "customSeedColor"
      : preset !== "system"
        ? "preset"
        : sys
          ? "systemAccent"
          : prefersSystem
            ? "packDefault"
            : "ptiloSage";
    return {
      themePack,
      preset,
      seed,
      source,
      customSeedColor: activeSiteSeed,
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

  // --- Detail & Browsing reactive getters ---

  const detailSidebarMode = (): PtiloDetailSidebarMode => {
    const raw = stringValue("detail.sidebarMode", stringValue("cards.detailPresentationStyle", "dockedRight")).trim();
    if (raw === "dockedLeft" || raw === "dockedRight" || raw === "floatingCenter" || raw === "fullFloating") {
      return raw;
    }
    if (raw === "center") return "floatingCenter";
    if (raw === "floating" || raw === "floatingRight" || raw === "floatingLeft") return "fullFloating";
    return "dockedRight";
  };

  const detailSidebarWidthDp = (): number =>
    numberValue("ptiloExtensions.detailSidebarWidthDp", numberValue("detail.sidebarWidthDp", FREYA_PTILO_DEFAULTS.detail.sidebarWidthDp));

  const detailModuleOrder = (): readonly DetailModuleId[] => {
    const raw =
      readNested(snapshot(), "detail.moduleOrder") ??
      readNested(snapshot(), "detail.toolbarCustomization.contexts.following.moduleOrder");
    const parsed = decodeStringList(raw) as DetailModuleId[];
    return parsed.length > 0 ? parsed : FREYA_PTILO_DEFAULTS.detail.moduleOrder;
  };

  const detailModuleOrderJson = (): string | undefined => {
    const raw = stringValue("detail.moduleOrderJson", "").trim();
    return raw.length > 0 ? raw : undefined;
  };

  const detailCustomizerConfig = (): PtiloDetailCustomizerConfig => {
    const raw = readNested(snapshot(), "detail.toolbarCustomization") ?? kvCache()["detail.toolbarCustomization"];
    const obj = decodeJsonObject(raw);
    const decoded = decodePtiloDetailCustomizerConfig(obj);
    const savedOrder = detailModuleOrder();
    const rawIndicatorStyle = stringValue("appearance.detailImageLoadFrameIndicatorStyle", "").trim();
    const indicatorStyle =
      rawIndicatorStyle === "circular_wavy" ||
      rawIndicatorStyle === "circular" ||
      rawIndicatorStyle === "wavy" ||
      rawIndicatorStyle === "morph" ||
      rawIndicatorStyle === "percent" ||
      rawIndicatorStyle === "wavy_ring"
        ? rawIndicatorStyle
        : (decoded.imageLoadFrame?.indicatorStyle ?? "circular_wavy");
    const rawFrameStyle = stringValue("appearance.detailImageLoadFrameStyle", "").trim();
    const frameStyle =
      rawFrameStyle === "auto" ||
      rawFrameStyle === "energy" ||
      rawFrameStyle === "expressive" ||
      rawFrameStyle === "static"
        ? rawFrameStyle
        : (decoded.imageLoadFrame?.style ?? "auto");
    const imageLoadFrame = {
      enabled: boolValue(
        "appearance.detailImageLoadFrameEnabled",
        decoded.imageLoadFrame?.enabled ?? true,
      ),
      style: frameStyle,
      showCenterIndicator: boolValue(
        "appearance.detailImageLoadFrameCenterIndicator",
        decoded.imageLoadFrame?.showCenterIndicator ?? true,
      ),
      indicatorStyle,
      showPercentage: boolValue(
        "appearance.detailImageLoadFrameShowPercentage",
        decoded.imageLoadFrame?.showPercentage ?? true,
      ),
    } as const;
    const imageInteraction = {
      wheelHorizontalScroll: boolValue(
        "appearance.detailImageWheelHorizontalScroll",
        decoded.imageInteraction?.wheelHorizontalScroll ?? false,
      ),
      swipeSwitchArtwork: boolValue(
        "appearance.detailSwipeSwitchArtwork",
        boolValue("detail.swipeSwitchArtwork", decoded.imageInteraction?.swipeSwitchArtwork ?? false),
      ),
      carouselDistancePaging: boolValue(
        "appearance.detailCarouselDistancePaging",
        decoded.imageInteraction?.carouselDistancePaging ?? false,
      ),
      carouselDistanceThresholdPercent: Math.round(
        numberValue(
          "appearance.detailCarouselDistanceThresholdPercent",
          decoded.imageInteraction?.carouselDistanceThresholdPercent ?? 35,
        ),
      ),
      tagsGroupByCategory: boolValue(
        "appearance.detailTagsGroupByCategory",
        decoded.imageInteraction?.tagsGroupByCategory ?? true,
      ),
      danmakuEnabled: decoded.imageInteraction?.danmakuEnabled ?? false,
    } as const;
    return {
      ...decoded,
      globalZone: obj
        ? decoded.globalZone
        : {
            ...decoded.globalZone,
            moduleOrder: savedOrder,
          },
      imageLoadFrame,
      imageInteraction,
    };
  };

  const detailSwipeSwitchArtwork = (): boolean =>
    boolValue(
      "appearance.detailSwipeSwitchArtwork",
      boolValue("detail.swipeSwitchArtwork", false),
    );

  const detailKeepPlaceholder = (): boolean =>
    boolValue("detail.keepPlaceholderWhenCollapsed", true);

  // --- Browsing / Recommendation auto-refresh settings ---

  const autoLoadMoreRecommendations = (): boolean =>
    boolValue("browsing.autoLoadMoreRecommendations", false);

  const recommendedArtistsRefreshOnEnter = (): boolean =>
    boolValue("browsing.recommendedArtistsRefreshOnEnter", false);

  const recommendRefreshOnEnter = (): boolean =>
    boolValue("browsing.recommendRefreshOnEnter", false);

  // --- Navigation / Dock / TopBar dynamic resolution ---

  const projectSidebar = createSidebarProjection();
  const groupDesktopDestinations = (
    rows: readonly VenireSidebarDestinationSpec[],
    ws: WorkspaceDefRecord = activeWorkspace(),
    catalog?: readonly Pick<VenireSidebarDestinationSpec, "id" | "group">[],
  ) => projectSidebar(rows, stringValue(sidebarGroupsKey(ws), ""), catalog);

  const sidebarCatalog = (ws: WorkspaceDefRecord, includeWulfperl = false) => {
    const { archetype } = activeSiteContext(ws);
    return TAB_CATALOG.filter(entry => (includeWulfperl || entry.id !== "wulfperl")
      && workspaceAllowsTab(ws, entry.id, includeWulfperl))
      .map(entry => ({ ...entry, group: defaultSidebarGroup(archetype, entry) }));
  };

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
      if (!workspaceAllowsTab(ws, id, includeWulfperl)) return;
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

    const siteCtx = activeSiteContext(ws);
    if (orderedIds.length === 0) {
      const fallback = resolveDefaultRouteForSite(siteCtx);
      orderedIds.push(fallback in TAB_BY_ID ? fallback : "recommend");
    }

    // Without an explicit site-scoped dock order, place the archetype's default
    // home tab (e.g. "search" for booru/creatorArchive) ahead of legacy "discover".
    const hasScopedOrder = scoped && decodeStringList(siteLayout?.dockTabOrder).length > 0;
    if (!hasScopedOrder && siteCtx.archetype !== "pixiv" && !siteCtx.isStandaloneSite) {
      const homeId = resolveDefaultRouteForSite(siteCtx);
      const homeIdx = orderedIds.indexOf(homeId);
      const discoverIdx = orderedIds.indexOf("discover");
      if (homeIdx > 0 && discoverIdx >= 0 && homeIdx > discoverIdx) {
        orderedIds.splice(homeIdx, 1);
        orderedIds.splice(discoverIdx, 0, homeId);
      }
    }

    const globalLayers = VenireNavigationLayers.decode(
      decodeJsonObject(readNested(snapshot(), "navigation.tabLayers") ?? kvCache()["navigation.tabLayers"]),
    );
    const siteLayers = scoped
      ? VenireNavigationLayers.decode(decodeJsonObject(siteLayout?.tabLayers))
      : {};
    const activeLayers = Object.keys(siteLayers).length > 0 ? siteLayers : globalLayers;

    const rows = orderedIds.map((id) => {
      const entry = TAB_BY_ID[id];
      const lyr = activeLayers[id] ?? defaultPtiloTabLayers(id);
      const group = defaultSidebarGroup(siteCtx.archetype, entry);
      return {
        id: entry.id,
        label: resolveSidebarRouteLabel(siteCtx, entry.id, entry.label),
        glyph: entry.glyph,
        group,
        family: entry.family,
        layers: { back: lyr.back, front: lyr.front, overlap: lyr.overlap, randomOnSelect: lyr.randomOnSelect },
      };
    });
    const saved = stringValue(sidebarGroupsKey(ws), "");
    return saved ? projectSidebar(rows, saved, sidebarCatalog(ws, includeWulfperl)) : rows;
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
      if (!workspaceAllowsTab(ws, id, includeWulfperl)) return;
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

    const globalLayers = VenireNavigationLayers.decode(
      decodeJsonObject(readNested(snapshot(), "navigation.tabLayers") ?? kvCache()["navigation.tabLayers"]),
    );
    const siteLayers = scoped
      ? VenireNavigationLayers.decode(decodeJsonObject(siteLayout?.tabLayers))
      : {};
    const activeLayers = Object.keys(siteLayers).length > 0 ? siteLayers : globalLayers;

    const siteCtx = activeSiteContext(ws);
    return orderedIds.slice(0, 5).map((id) => {
      const entry = TAB_BY_ID[id];
      const lyr = activeLayers[id] ?? defaultPtiloTabLayers(id);
      return {
        id: entry.id,
        label: resolveSidebarRouteLabel(siteCtx, entry.id, entry.label),
        glyph: entry.glyph,
        family: entry.family === "cyan" ? "blue" : entry.family,
        layers: { back: lyr.back, front: lyr.front, overlap: lyr.overlap, randomOnSelect: lyr.randomOnSelect },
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

  // Draft values are visible to mounted chrome only. Export, sync and
  // persistence continue to read the saved configuration until Apply.
  const topBarDraft = signal<{custom:TopBarCustomizationConfig; bubble:MobileBubblePlacement} | null>(null);
  const bubblePlacement = (fallback: MobileBubblePlacement): MobileBubblePlacement =>
    topBarDraft()?.bubble ??
    parseBubblePlacement(stringValue("navigation.mobileBubblePlacement", fallback), fallback);
  const resolveTopBarConfigForPage = (pageId: string): TopBarZoneConfig => {
    const custom = topBarDraft()?.custom ?? resolveTopBarCustomization();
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
    orderedWorkspaces().map((w) => {
      const siteKey = canonicalSiteKeyForWorkspace(w);
      return {
        id: w.id,
        name: w.name,
        iconText: w.icon,
        glyph: ptiloSiteGlyphForKey(siteKey) ?? resolveWorkspaceGlyph(w),
        subtitle: w.subtitle,
        accentColor: w.accentColorHex,
        pinned: w.pinned,
      };
    });

  const popoverWorkspaces = (): readonly VenireSwitcherWorkspaceItem[] =>
    buildDirectSiteSwitcherItems(orderedWorkspaces());

  const resolveStartupTab = (
    ws: WorkspaceDefRecord = activeWorkspace(),
    session?: WorkspaceSessionSnapshot,
    includeWulfperl = false,
  ): PtiloNavTabId => {
    const effectiveSession = session ?? sessions()[ws.id];
    const normalizeTab = (raw: unknown): PtiloNavTabId | null => {
      if (typeof raw !== "string" || !raw.trim()) return null;
      const lower = raw.trim().toLowerCase();
      const match = TAB_CATALOG.find((t) => t.id.toLowerCase() === lower);
      if (!match) return null;
      return workspaceAllowsTab(ws, match.id, includeWulfperl) ? match.id : null;
    };

    const fromSession = normalizeTab(effectiveSession?.activeTab);
    if (fromSession) return fromSession;

    const fromHome = normalizeTab(ws.homeTabName);
    if (fromHome) return fromHome;

    const siteCtx = activeSiteContext(ws);
    const archetypeHome = resolveDefaultRouteForSite(siteCtx);
    if (archetypeHome in TAB_BY_ID && workspaceAllowsTab(ws, archetypeHome, includeWulfperl)) {
      return archetypeHome as PtiloNavTabId;
    }

    const visible = resolveDesktopDestinations(ws, includeWulfperl);
    if (visible.length > 0 && visible[0].id in TAB_BY_ID) {
      return visible[0].id as PtiloNavTabId;
    }
    return (archetypeHome in TAB_BY_ID ? archetypeHome : "recommend") as PtiloNavTabId;
  };

  const persistence = createFreyaStorePersistence(adapter, {
    snapshot,
    kvCache,
    hydrated,
    workspaces,
    orderedWorkspaces,
    activeWorkspaceId,
    sessions,
    activeWorkspace,
    stringValue,
    boolValue,
    resolveTopBarCustomization,
    resolveStartupTab,
    shapeConfig,
    cardDensityConfig: cardReaders.cardDensityConfig,
  });

  return {
    hydrated,
    snapshot,
    kvCache,
    workspaces,
    orderedWorkspaces,
    activeWorkspaceId,
    activeWorkspace,
    activeSiteContext,
    sessions,
    stringValue,
    boolValue,
    numberValue,
    hasKey,
    isDark,
    themePackId,
    uiThemeStyle,
    useDynamicColor,
    themePreset,
    customSeedColor,
    amoledBlack,
    siteThemeConfig,
    setSiteThemeConfig,
    resolveThemeSeedConfig,
    sidebarExpanded,
    shapeConfig,
    shapeMorphEnabled,
    shapeRandomTrigger,
    shapeRandomIntervalSeconds,
    shapeFixedHeroPreset,
    ...cardReaders,
    detailSidebarMode,
    detailSidebarWidthDp,
    detailModuleOrder,
    detailModuleOrderJson,
    detailCustomizerConfig,
    detailSwipeSwitchArtwork,
    detailKeepPlaceholder,
    autoLoadMoreRecommendations,
    recommendedArtistsRefreshOnEnter,
    recommendRefreshOnEnter,
    resolveDesktopDestinations,
    groupDesktopDestinations,
    sidebarCatalog,
    resolveMobileDockTabs,
    resolveTopBarCustomization,
    topBarDraft, bubblePlacement,
    resolveTopBarConfigForPage,
    resolveTopBarTabs,
    sidebarWorkspaces,
    popoverWorkspaces,
    resolveStartupTab,
    ...persistence,
  };
}

export type FreyaSharedStore = ReturnType<typeof createFreyaSharedStore>;
