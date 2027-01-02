import { DesktopMaterialGround } from "./src/DesktopMaterialGround";
/** Responsive Venire shell. Detail windows and attached Rossi tabs share Freya layout preferences. */
import { readerLayerVisible } from "./src/readerLayer";
import { accentColor, computed, mount, Scroll, signal, View } from "nsh";
import { ResizablePanel, ResizablePanelGroup } from "nsh/base";
import { RossiReaderPage } from "./pages/rossi/RossiReaderPage";
import { createRossiDetailLayouts } from "./src/rossiDetailLayouts";
import { createRossiPages } from "./pages/rossi/rossiPages";
import { createWorkspaceViewport } from "./src/workspaceViewport";
import { platform } from "os";
import { BreezeFacade } from "venire-breeze-native";
import { rossiTagSearch, type RossiSearchRequest } from "./src/rossiDetail";
import { setBreezeFacadeForRuntime } from "./src/rossiBackend";
import {
  VenireAmbientAurora,
  VenireThemeProvider,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/theme";
import { createShellRooms } from "./src/appShellRooms";
import {
  VenireMotionScope,
  resolveVenireMotionTierFromSettings,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";
import { VenireShapeScope } from "../packages/venire-ui/src/components/expressive/expressive_shapes";
import { bindAppRootBackHandler, createAppMobileSafeArea, shouldHideMobileBottomDock } from "./src/appMobileShell";
import {
  VenireWorkspaceSwitcherStage,
  type VenireWorkspaceSwitcherMode,
} from "../packages/venire-ui/src/components/bubbles";
import {
  resolveSidebarModePolicy,
  type PtiloDetailSidebarMode,
} from "../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { activateDetailRoute } from "./src/detailTabs";
import { createDetailPresentation } from "./src/detailPanel";
import { MobileSiteChrome } from "./src/MobileSiteChrome";
import { VenireSidebar } from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
import { YOIN_SHELL_LAYOUT } from "../packages/venire-ui/src/tokens/yoin_desktop_tokens";
import { createSystemMaterial, MaterialPreferences } from "./src/systemMaterial";
import { SystemMaterial } from "../packages/venire-ui/src/components/chrome/system_material";
import { AppNavCustomizationHost } from "./src/AppNavCustomizationHost";
import {
  K_PTILO_TOP_BAR_EDITOR_MODE_KEY,
  parseMobileBubblePlacement,
  saveTopBarCustomizationToStore,
  type PtiloMobileBubblePlacement,
} from "../packages/site-shell/src/shell/ptilo_top_bar_config";
import { PtiloTopBarCustomizerPanel } from "../packages/site-shell/src/shell/ptilo_top_bar_editor";
import { parseActionRuleEditorMode } from "../packages/site-shell/src/shell/venire_top_workspace_rule_kernel";
import { createFreyaSharedStore } from "./src/freyaSharedStore";
import { ArtistHeaderPreview, artistEditorMetas } from "./src/ArtistHeaderActions";
import { createBubbleShell } from "./src/AppBubbleShell";
import { getBackendStatus } from "./src/ptiloBackend";
import { createAppBubblesController } from "./src/appBubblesController";
import {
  TOP_CUSTOMIZER_ACTION_METAS, ROSSI_TOP_BAR_METAS,
  normalizeNavId,
  resolvePageActionMetasForNav,
  resolveSampleTabsForNav,
} from "./src/appNavHelpers";
import { createAppBackendController } from "./src/appBackendController";
import {
  DesktopDetailSidebarHost, FullPageDetailHost, type PtiloDetailViewHostProps,
  PtiloDetailViewHost,
} from "./src/DesktopDetailSidebarHost";
import { AppWorkspacePages } from "./src/AppWorkspacePages";
import { coordinateSiteSwitch } from "./src/siteSwitchCoordinator";
import {
  buildQuillSidebarDestinations,
  isQuillNavId,
  resolveQuillNavCommand,
  type QuillNativeCommand,
} from "./src/quillContract";
import {
  ROSSI_DEFAULT_TAB,
  buildRossiMobileDockTabs,
  buildRossiSidebarDestinations,
  isRossiWorkspaceId,
  normalizeRossiNavId,
} from "./src/rossiContract";
import {
  X_DEFAULT_TAB,
  buildXMobileDockTabs,
  buildXSidebarDestinations,
  isXNavId,
  isXWorkspaceId,
} from "./src/xContract";
import {
  AppFloatingNotificationsOverlay,
  AppShellChromeScope,
  createAppNotificationCenter,
  normalizeVenireTitleBarStyle,
  publishAppShellErrorNotification,
} from "./src/appShellChromeHost";
import { VenireWindowChromeMetrics } from "../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";

export function App() {
  setBreezeFacadeForRuntime(BreezeFacade);
  const isMobileOs = platform() === "ios" || platform() === "android";
  const { viewportWidth, viewportHeight, isCompact, measure } = createWorkspaceViewport(isMobileOs, readerLayerVisible);
  const mobileShell = createAppMobileSafeArea();
  const notificationCenter = createAppNotificationCenter();

  // Single-source-of-truth shared ~/.freya/ config store (live Rust RPCs)
  const sharedStore = createFreyaSharedStore();
  const isDark = computed(() => sharedStore.isDark());
  const motionTier = computed(() =>
    resolveVenireMotionTierFromSettings({
      rawTier: sharedStore.stringValue("appearance.motionTier", ""),
      legacyReducedMotion: sharedStore.boolValue("appearance.reducedMotion", false),
    }),
  );
  const sidebarExpanded = () => sharedStore.sidebarExpanded();
  const activeWorkspaceId = () => sharedStore.activeWorkspaceId();
  const activeWorkspace = () => sharedStore.activeWorkspace();
  const skwirEnabled = computed(() =>
    !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", true));
  const isTelegramWorkspace = () =>
    !isMobileOs && activeWorkspaceId().trim().toLowerCase() === "telegram";
  const isRossiWorkspace = () => isRossiWorkspaceId(activeWorkspaceId());
  const isXWorkspace = () => isXWorkspaceId(activeWorkspaceId());
  const quillPendingCommand = signal<{
    readonly seq: number;
    readonly command: QuillNativeCommand;
  } | null>(null);
  let quillCmdSeq = 0;
  const resolvedSeed = computed(() => sharedStore.resolveThemeSeedConfig(accentColor()), {
    equals: (a, b) =>
      !!a &&
      a.themePack === b.themePack &&
      a.preset === b.preset &&
      a.source === b.source &&
      a.seed === b.seed &&
      a.amoledBlack === b.amoledBlack,
  });
  const rooms = createShellRooms(resolvedSeed, isDark);
  const compactRailWidth = () => rooms().enabled ? YOIN_SHELL_LAYOUT.railCollapsed : 64;
  const expandedRailWidth = () => rooms().enabled ? YOIN_SHELL_LAYOUT.libraryDefault : 220;

  const initialTab = normalizeNavId(sharedStore.resolveStartupTab(), false);
  const selectedNav = signal<string>(initialTab);
  const selectedTab = signal<string>(initialTab);
  const switcherOpen = signal(false);
  const switcherMode = signal<VenireWorkspaceSwitcherMode>("fullscreen");
  const openWorkspaceSwitcher = () => {
    if (switcherOpen()) {
      switcherOpen.set(false);
      return;
    }
    switcherMode.set(viewportWidth() < 600 ? "mobileSheet" : "fullscreen");
    switcherOpen.set(true);
  };
  const topCustomizerPage = signal<string | null>(null);
  const topCustomizerOpen = () => topCustomizerPage() !== null;
  const editorPage = () => topCustomizerPage() ?? selectedNav();
  const navCustomizerOpen = signal(false);
  const closeTopBarEditor = () => { sharedStore.topBarDraft.set(null); topCustomizerPage.set(null); };
  const presentation = createDetailPresentation(sharedStore, selectedNav, err => reportShellError("detail", err));
  const detailSidebarMode = presentation.mode;
  const detailSidebarExpanded = signal(true);
  const isSettingsRoute = computed(() => {
    const nav = selectedNav();
    return nav === "settings" || nav === "x:settings";
  });
  const effectiveDetailSidebarExpanded = computed(() =>
    detailSidebarExpanded() && !isSettingsRoute());


  let userSelectedTab = false;

  const backend = createAppBackendController({
    sharedStore,
    skwirEnabled,
    selectedNav,
    selectedTab,
    hasUserSelectedTab: () => userSelectedTab,
    onAccountReady: accountId => void bubbles.load(accountId),
  });
  const bubbles = createAppBubblesController({
    accountId: backend.activeAccountId, local: getBackendStatus().available ? undefined : {},
    isPhone: isCompact,
    restoreOnStartup: () => sharedStore.boolValue("navigation.restoreBubblesOnStartup", true),
    singleMode: () => sharedStore.stringValue("navigation.singleBubbleWindowMode", "FULLSCREEN"),
    singleInstance: () => sharedStore.boolValue("navigation.specialBubbleSingleInstance",
      sharedStore.boolValue("ptiloExtensions.specialBubbleSingleInstance", true)),
    mobilePlacementSetting: () => sharedStore.bubblePlacement("floatingAboveDock"),
  });
  const rossiLayouts = createRossiDetailLayouts(sharedStore);
  const rossiDiscover = createRossiPages(() => {
    if (isRossiWorkspace() && selectedNav() !== ROSSI_DEFAULT_TAB) handleSelectNav(ROSSI_DEFAULT_TAB);
  }, rossiLayouts);
  const comicSource = computed(() => isRossiWorkspace() && backend.activeDetailArtwork()
    ? backend.currentDetailData()?.breezePluginId : undefined);
  const rossiFull = computed(() => {
    const source = comicSource();
    return source ? rossiLayouts.read(source).fullscreen
      : isRossiWorkspace() && selectedNav() === ROSSI_DEFAULT_TAB && rossiDiscover.fullscreenDetail();
  });
  const desktopTitleBarStyle = () =>
    isCompact() || isMobileOs
      ? "native"
      : normalizeVenireTitleBarStyle(
          sharedStore.stringValue("appearance.desktopTitleBarMode", "fused"),
          "fused",
        );
  const material = createSystemMaterial(sharedStore, () => !isCompact(), () => !rossiFull(),
    () => rossiFull() || (effectiveDetailSidebarExpanded() && !!backend.activeDetailArtwork()), desktopTitleBarStyle);
  const surfaces = material.surfaces;
  const sidebarMaterialEnabled = () => surfaces.active("sidebar");
  const bubbleShell = createBubbleShell({
    rossi: {pages:rossiDiscover, active:isRossiWorkspace, selectedNav},
    bubbles, store: sharedStore, shell: mobileShell, compact: isCompact, isDark, sidebarExpanded,
    sidebarWidth: () =>
      (rooms().enabled ? rooms().roomGap * 2 : 0) + (sidebarExpanded() ? expandedRailWidth() : compactRailWidth()),
    width: viewportWidth, height: viewportHeight, enabled: () => !isTelegramWorkspace(),
    translucent: sidebarMaterialEnabled,
  });
  const { Scope: BubbleScope, Rail: BubbleRail, Stage: BubbleStage } = bubbleShell;
  backend.bootOriginalRustBackend();

  const bg = () => rooms().windowBg;
  const panelBg = () => rooms().roomBg;
  const windowGapBg = () => surfaces.paint("window", bg());
  const solidPanels = () => !surfaces.translucent("content") &&
    !surfaces.translucent("window") && !surfaces.splitDetail();
  const detailEffectiveMode = computed(() =>
    resolveSidebarModePolicy({
      mode: detailSidebarMode(),
      expanded: effectiveDetailSidebarExpanded(),
      availableWidth: Math.max(360, viewportWidth()),
      sidebarWidth: presentation.width(),
      autoAdaptForNarrowWidth: true,
    }).effectiveMode,
  );
  const detailHostAllowed = () =>
    !isTelegramWorkspace() || backend.activeDetailArtwork()?.sourceLabel === "Telegram";
  const detailHasContent = () =>
    effectiveDetailSidebarExpanded() &&
    Boolean(backend.currentDetailData() && backend.activeDetailArtwork());
  const detailIsFloating = () =>
    detailEffectiveMode() === "floatingCenter" || detailEffectiveMode() === "fullFloating";
  const detailDockedLeftVisible = () =>
    detailHostAllowed() && detailHasContent() && detailEffectiveMode() === "dockedLeft";
  const detailDockedRightVisible = () =>
    detailHostAllowed() && detailHasContent() && detailEffectiveMode() === "dockedRight";
  const detailFloatingVisible = () =>
    detailHostAllowed() && detailHasContent() && detailIsFloating();
  const detailMaxWidth = () => Math.max(420, Math.round(viewportWidth() * 0.65));
  const renderDesktopDetailHost = (docked: boolean) => (
    <DesktopDetailSidebarHost
      {...detailHostProps}
      viewportWidth={viewportWidth}
      viewportHeight={viewportHeight}
      mode={detailSidebarMode}
      expanded={effectiveDetailSidebarExpanded}
      sidebarWidth={presentation.width}
      fillDockedPanel={docked}
      hideDockedResizeHandle={docked}
      onChangeMode={presentation.changeMode}
      onToggleExpanded={() => detailSidebarExpanded.update((v) => !v)}
      onChangeSidebarWidth={presentation.resize}
    />
  );
  const desktopDestinations = () =>
    isTelegramWorkspace()
      ? sharedStore.groupDesktopDestinations(buildQuillSidebarDestinations())
      : isXWorkspace()
        ? sharedStore.groupDesktopDestinations(buildXSidebarDestinations())
        : isRossiWorkspace()
          ? sharedStore.groupDesktopDestinations(buildRossiSidebarDestinations(skwirEnabled()))
          : sharedStore.resolveDesktopDestinations(undefined, false);
  const mobileDockTabs = () =>
    isTelegramWorkspace()
      ? buildQuillSidebarDestinations().slice(0, 3).map(tab => ({ ...tab, family: "blue" as const }))
      : isXWorkspace()
        ? buildXMobileDockTabs()
        : isRossiWorkspace()
          ? buildRossiMobileDockTabs(skwirEnabled())
          : sharedStore.resolveMobileDockTabs(undefined, false);
  const topTabs = () => sharedStore.resolveTopBarTabs();
  const topBarBubblePlacement = (): PtiloMobileBubblePlacement =>
    parseMobileBubblePlacement(
      sharedStore.bubblePlacement(isRossiWorkspace() ? "inTopBar" : "floatingAboveDock"),
    );
  const sidebarWorkspaces = () => sharedStore.sidebarWorkspaces();
  const popoverWorkspaces = () => sharedStore.popoverWorkspaces();

  const mobileCardWidth = () =>
    Math.max(150, Math.floor((Math.max(320, viewportWidth()) - 28 - 10) / 2));
  const mobileCardHeight = () => Math.round(mobileCardWidth() * 1.38);

  const shellError = signal<string | null>(null);
  const reportShellError = (action: string, err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[App] ${action} failed:`, msg);
    shellError.set(`${action}: ${msg}`);
    publishAppShellErrorNotification(notificationCenter, action, msg);
  };

  const handleToggleDarkMode = () => {
    void sharedStore
      .setDarkMode(!sharedStore.isDark())
      .catch((err) => reportShellError("setDarkMode", err));
  };

  const handleToggleSidebarExpanded = () => {
    void sharedStore
      .setSidebarExpanded(!sharedStore.sidebarExpanded())
      .catch((err) => reportShellError("setSidebarExpanded", err));
  };

  let switchGeneration = 0;
  const rossiSearch = signal<RossiSearchRequest>({});
  const handleSelectNav = (id: string, request?: RossiSearchRequest) => {
    userSelectedTab = true;
    ++switchGeneration;
    if (isTelegramWorkspace()) {
      if (!isQuillNavId(id)) return;
      selectedNav.set(id);
      const command = resolveQuillNavCommand(id);
      if (command) {
        quillPendingCommand.set({ seq: ++quillCmdSeq, command });
      }
      return;
    }
    if (isXWorkspace()) {
      bubbleShell.collapse();
      selectedNav.set(isXNavId(id) ? id : X_DEFAULT_TAB);
      return;
    }
    if (isRossiWorkspace()) {
      if (isCompact() && comicSource()) backend.closeDetail();
      bubbleShell.collapse();
      rossiSearch.set(request ?? {});
      selectedNav.set(normalizeRossiNavId(id === "search" ? "rossi:search" : id, skwirEnabled()));
      return;
    }
    bubbleShell.collapse();
    const normalizedId = normalizeNavId(id, false);
    const isChanging = selectedNav() !== normalizedId;
    if (isChanging) {
      activateDetailRoute(activeWorkspaceId() + "/" + normalizedId, () => selectedNav.set(normalizedId), backend);
    } else selectedNav.set(normalizedId);
    if (topTabs().some((t) => t.value === normalizedId)) {
      selectedTab.set(normalizedId);
    }
    if (backend.backendReady()) {
      void sharedStore
        .saveSession(sharedStore.activeWorkspaceId(), { activeTab: normalizedId })
        .catch((err) => reportShellError("saveSession", err));
    }
    if (isChanging) {
      backend.triggerTabFeed(normalizedId, {
        restore: normalizedId === "recommend" && !backend.recommendHasLoaded(),
        onEnter: true,
      });
    }
  };

  const closeDetail = () => {
    if (isTelegramWorkspace() && backend.activeDetailArtwork()?.sourceLabel === "Telegram") {
      quillPendingCommand.set({ seq: ++quillCmdSeq, command: { type: "closeMediaDetail" } });
    }
    backend.closeDetail();
  };

  const handleSwitchWorkspace = (targetWorkspaceId: string) => {
    switcherOpen.set(false);
    if (targetWorkspaceId === activeWorkspaceId()) return;
    userSelectedTab = true;
    const generation = ++switchGeneration;
    bubbleShell.collapse();
    const previousTab = selectedNav();
    closeDetail();
    closeTopBarEditor();
    const switched = sharedStore.switchActiveWorkspace(targetWorkspaceId, { activeTab: previousTab });
    if (isTelegramWorkspace()) {
      handleSelectNav("tg:chats");
    } else if (isXWorkspace()) {
      selectedNav.set(X_DEFAULT_TAB);
    } else if (isRossiWorkspace()) {
      selectedNav.set(ROSSI_DEFAULT_TAB);
    } else {
      selectedNav.set(normalizeNavId(sharedStore.resolveStartupTab(), false));
    }
    void switched.then((res) => {
        if (generation !== switchGeneration || res.workspace.id !== activeWorkspaceId()) return;
        if (isTelegramWorkspace() || isXWorkspace() || isRossiWorkspace()) return;
        const siteCtx = sharedStore.activeSiteContext(res.workspace);
        const transition = coordinateSiteSwitch(
          { siteKey: siteCtx.canonicalKey, archetype: siteCtx.archetype },
          res.targetTab || selectedNav(),
          { allowDiscoverForLegacy: true },
        );
        const normalizedTab = normalizeNavId(transition.activeRoute, false);
        activateDetailRoute(activeWorkspaceId() + "/" + normalizedTab, () => selectedNav.set(normalizedTab), backend);
        if (topTabs().some((t) => t.value === normalizedTab)) {
          selectedTab.set(normalizedTab);
        }
        backend.triggerTabFeed(normalizedTab, {
          restore: normalizedTab === "recommend",
          onEnter: true,
        });
      })
      .catch((err) => reportShellError("switchActiveWorkspace", err));
  };

  bindAppRootBackHandler({
    topCustomizerOpen: () => topCustomizerOpen() || navCustomizerOpen(),
    switcherOpen,
    activeDetailId: backend.activeDetailId,
    selectedNav,
    rootNav: () =>
      isTelegramWorkspace()
        ? "tg:chats"
        : isXWorkspace()
          ? X_DEFAULT_TAB
          : isRossiWorkspace()
            ? ROSSI_DEFAULT_TAB
            : "recommend",
    onCloseTopCustomizer: () => {
      if (navCustomizerOpen()) navCustomizerOpen.set(false);
      else closeTopBarEditor();
    },
    onCloseSwitcher: () => switcherOpen.set(false),
    onCloseDetail: closeDetail,
    onBubbleBack: () => (isRossiWorkspace() && rossiDiscover.reader.active() && rossiDiscover.back()) ||
      bubbleShell.back() || (isRossiWorkspace() && selectedNav() === ROSSI_DEFAULT_TAB &&
      !backend.activeDetailId() && rossiDiscover.back()),
    onReturnRoot: (root) => handleSelectNav(root),
    onReturnRecommend: () => handleSelectNav("recommend"),
  });

  const handleOpenDetail = (...args: Parameters<typeof backend.openDetail>) => {
    detailSidebarExpanded.set(true);
    return backend.openDetail(...args);
  };

  const detailHostProps = {
    backendReady: backend.backendReady,
    contextId: presentation.context,
    editZone: presentation.edit,
    detailStore: sharedStore,
    artwork: backend.activeDetailArtwork,
    detailData: backend.currentDetailData,
    activePage: backend.detailPage,
    bookmarkedIds: backend.bookmarkedIds,
    isArtistFollowed: backend.isArtistFollowed,
    followedArtists: backend.followedArtists,
    keptIds: backend.keptIds,
    watchLaterIds: backend.watchLaterIds,
    translatedIds: backend.translatedIds,
    selectedTags: backend.selectedDetailTags,
    isDark,
    inspector: backend.inspector,
    rossiReader: rossiDiscover.reader, rossiLayouts,
    onPopDetail: (art,data,page) => {
      if (data.breezePluginId && isRossiWorkspace()) {
        if (!rossiDiscover.popComic({art,data,page})) return;
      } else if (!bubbles.openImage(art,page)) return;
      closeDetail();
    },
    onOpenBubbleArtist: bubbles.openArtist,
    onOpenBubbleNovel: bubbles.openNovel,
    onOpenLinkedArtwork: handleOpenDetail,
    moduleOrder: sharedStore.detailModuleOrder,
    moduleOrderJson: sharedStore.detailModuleOrderJson,
    customizerConfig: presentation.config,
    onCustomizerChange: presentation.save,
    artworkIndex: backend.activeDetailIndex,
    artworkCount: backend.activeDetailCount,
    onStepArtwork: backend.stepDetailArtwork,
    swipeSwitchArtwork: sharedStore.detailSwipeSwitchArtwork,
    onToggleSwipeSwitchArtwork: (enabled: boolean) => {
      void sharedStore.setDetailSwipeSwitchArtwork(enabled).catch((err) => reportShellError("setDetailSwipeSwitchArtwork", err));
    },
    keepPlaceholderWhenCollapsed: sharedStore.detailKeepPlaceholder,
    onToggleKeepPlaceholder: (enabled: boolean) => {
      void sharedStore.setDetailKeepPlaceholder(enabled).catch((err) => reportShellError("setDetailKeepPlaceholder", err));
    },
    onSelectPage: backend.inspector.select,
    favoriteTags: backend.favoriteTags, mutedTags: backend.mutedTags,
    onToggleFavoriteTag: backend.handleToggleFavoriteTag, onToggleMuteTag: backend.handleToggleMuteTag,
    onBatchFavoriteTags: backend.handleBatchFavoriteTags, onBatchMuteTags: backend.handleBatchMuteTags,
    onSearchTagFromMenu: bubbles.openTag, onBatchSearchTags: bubbles.openTag,
    tabScope: () => activeWorkspaceId() + "/" + selectedNav(),
    onSelectArtworkId: backend.openDetail,
    onToggleBookmark: backend.handleToggleBookmark,
    onToggleFollow: backend.handleToggleFollow,
    onToggleKeep: backend.handleToggleKeep,
    onToggleWatchLater: backend.handleToggleWatchLater,
    onToggleTranslate: backend.handleToggleTranslate,
    onToggleTag: (tag: string) => {
      const request = rossiTagSearch(backend.currentDetailData(), tag);
      if (!request) return backend.handleToggleDetailTag(tag);
      backend.closeDetail();
      if (isRossiWorkspace() && selectedNav() === ROSSI_DEFAULT_TAB && request.pluginId && request.keyword) {
        rossiDiscover.open(request.pluginId, request.keyword, {kind:"search", keyword:request.keyword, externArgs:request.extern});
      } else if (isRossiWorkspace()) handleSelectNav("rossi:search", request);
    },
    onClose: closeDetail,
  } satisfies Omit<PtiloDetailViewHostProps,"wideLayout"> & Record<string,unknown>;

  const fullDetail = computed(() => comicSource() ? !isCompact() && rossiFull()
    : isCompact() && !!backend.currentDetailData() && !!backend.activeDetailArtwork());
  const workspacePagesCommonProps = {
    rossiDiscover, rossiDetailHost: detailHostProps,
    selectedNav,
    switcherOpen,
    skwirEnabled,
    isTelegramWorkspace,
    isRossiWorkspace, isXWorkspace, rossiSearch,
    onOpenExternalDetail: (...args: Parameters<typeof backend.openExternalDetail>) => {
      if (isTelegramWorkspace() || isRossiWorkspace()) detailSidebarExpanded.set(true);
      backend.openExternalDetail(...args);
    },
    onCloseTelegramDetail: (id:string) => {
      if (backend.activeDetailArtwork()?.id.startsWith(`telegram:${id}:`)) backend.closeDetail();
    },
    quillPendingCommand,
    sharedStore,
    isDark,
    viewportWidth,
    activeAccountId: backend.activeAccountId,
    activeAccount: backend.activeAccount,
    authAuthenticated: backend.authAuthenticated,
    authSessionExpired: backend.authSessionExpired,
    artworks: backend.artworks,
    trendingTags: backend.trendingTags,
    bookmarkedIds: backend.bookmarkedIds,
    keptIds: backend.keptIds,
    followedArtists: backend.followedArtists,
    favoriteTags: backend.favoriteTags,
    mutedTags: backend.mutedTags,
    bubbleCount: bubbleShell.count,
    backendReady: backend.backendReady,
    androidStorageMode: backend.androidStorageMode,
    feedLoading: backend.feedLoading,
    feedError: backend.feedError,
    mobileCardWidth,
    mobileCardHeight,
    onToggleDarkMode: handleToggleDarkMode,
    onSelectNav: handleSelectNav,
    onOpenDetail: handleOpenDetail,
    onToggleBookmark: backend.handleToggleBookmark,
    onToggleKeep: backend.handleToggleKeep,
    onLoadFeed: backend.loadFeed,
    onSearchRemote: backend.handleSearchRemote,
    onOpenTopBarCustomizer: (page?: "artist") => topCustomizerPage.set(page === "artist" ? page : selectedNav()),
    onOpenNavCustomizer: () => navCustomizerOpen.set(true),
    onToggleBubbles: bubbleShell.toggleBarExpanded,
    onBubbleArtist: bubbles.openArtist, onBubbleNovel: bubbles.openNovel, onBubbleTag: bubbles.openTag,
    onOpenRecommendedArtists: () => bubbles.openSpecialPanel("recommendedArtists"),
    onSpecialPanel: (panel: "search" | "settings" | "quickReview") => bubbleShell.openSpecial(panel, handleSelectNav),
    onToggleSidebarExpanded: handleToggleSidebarExpanded,
    onOpenMultiWindow: openWorkspaceSwitcher,
  };

  return (
    <VenireThemeProvider
      themePackId={resolvedSeed().themePack}
      preset={resolvedSeed().preset as VenirePalettePreset}
      customSeedColor={resolvedSeed().source === "customSeedColor" ? resolvedSeed().seed : null}
      amoledBlack={resolvedSeed().amoledBlack}
      motionTier={motionTier()}
      appearanceOverride={isDark() ? "dark" : "light"}
      containerColor={null}
    >
      <VenireMotionScope tier={motionTier()}>
      <VenireShapeScope config={sharedStore.shapeConfig()}>
      <MaterialPreferences.Provider value={material}>
      <SystemMaterial.Provider value={surfaces}>
      <BubbleScope>
      <AppShellChromeScope
        isCompact={isCompact}
        notificationCenter={notificationCenter}
        styleOverride={desktopTitleBarStyle}
        sidebarMaterialEnabled={sidebarMaterialEnabled}
        windowMaterialEnabled={material.windowEnabled}
        windowTitle="Venire"
      >
      <View
        class="flex-1 relative"
        style={{ backgroundColor: material.windowEnabled() ? "transparent" : bg() }}
        onLayout={({ bounds }) => measure(bounds.size.width, bounds.size.height)}
      >
        {fullDetail() ? (
          <View
            class="flex-1"
            style={{
              paddingTop: mobileShell.safeTop(),
              paddingBottom: mobileShell.safeBottom(),
              paddingLeft: mobileShell.safeLeft(),
              paddingRight: mobileShell.safeRight(),
            }}
          >
            {comicSource() ? <PtiloDetailViewHost {...detailHostProps} wideLayout={() => !isCompact()} />
              : <FullPageDetailHost {...detailHostProps} viewportWidth={viewportWidth} wideLayout={() => !isCompact()} />}
          </View>
        ) : isCompact() ? (
          <MobileSiteChrome
            {...bubbleShell.chrome}
            bubbleHidesDock={(hidden) =>
              shouldHideMobileBottomDock({
                activeNav: selectedNav(),
                dockTabIds: mobileDockTabs().map((t) => t.id),
                hideForExtraOverlay:
                  rossiFull() ||
                  (isRossiWorkspace() && rossiDiscover.reader.active()) ||
                  !!bubbleShell.chrome.bubbleHidesDock?.(hidden),
              })
            }
            syncAction={isRossiWorkspace() ? undefined : bubbleShell.syncAction} shell={mobileShell} store={sharedStore} backgroundColor={panelBg}
            route={() => activeWorkspaceId() + "/" + selectedNav() + (isRossiWorkspace() && selectedNav() === ROSSI_DEFAULT_TAB
              ? "/" + rossiDiscover.chromeRoute() : "")}
            workspaceSwitcher={{
              name: () => activeWorkspace().name, short: () => activeWorkspace().icon,
              accent: () => activeWorkspace().accentColorHex, isDark, onPress: openWorkspaceSwitcher,
            }}
            dock={{
              bubbleSlot: bubbleShell.dockSlot, destinations: mobileDockTabs(), activeId: selectedNav, onSelect: handleSelectNav, isDark,
              workspaceShort: () => activeWorkspace().icon, layeredIcons: () => sharedStore.boolValue("navigation.layeredIcons", false),
              workspaceAccent: () => activeWorkspace().accentColorHex,
              onPressWorkspace: openWorkspaceSwitcher, safeAreaBottom: mobileShell.safeBottom,
            }}>
            {comicSource()
              ? <PtiloDetailViewHost {...detailHostProps} wideLayout={() => false} />
              : <AppWorkspacePages {...workspacePagesCommonProps} compact={true} rossiBubbleSlot={bubbleShell.inlineSlot} />}
          </MobileSiteChrome>
        ) : (
          <View class="flex-1 flex-col">
            {desktopTitleBarStyle() === "transparent" ? (
              <View
                testID="desktop-transparent-titlebar"
                desktop={{ windowDrag: true }}
                style={{
                  height: VenireWindowChromeMetrics.titleBarHeight,
                  backgroundColor: surfaces.paint("window", bg()),
                  width: "100%",
                  flexShrink: 0,
                }}
              />
            ) : null}
            <View class="flex-1 flex-row">
            {/* Paint outer Yoin room gaps with the `window` zone tint without placing an opaque plate behind the translucent rail. */}
            <View
              class="flex-row h-full shrink-0"
              style={{ display: rossiFull() ? "none" : undefined }}
              accessibilityElementsHidden={rossiFull()}
            >
              {rooms().enabled ? (
                <View style={{ width: rooms().roomGap, height: "100%", flexShrink: 0, backgroundColor: windowGapBg() }} />
              ) : null}
              <View class="flex-col h-full">
                {rooms().enabled ? (
                  <View style={{ height: rooms().roomGap, width: "100%", flexShrink: 0, backgroundColor: windowGapBg() }} />
                ) : null}
                <View
                  class="flex-1 min-h-0"
                  style={
                    rooms().enabled
                      ? { borderRadius: rooms().roomRadius, overflow: "hidden" }
                      : undefined
                  }
                >
                  <VenireSidebar
                    compactWidth={compactRailWidth()}
                    expandedWidth={expandedRailWidth()}
                    progress={() => sidebarExpanded() ? 1 : 0}
                    backgroundShapes={() => true}
                    layeredIcon={() => sharedStore.boolValue("navigation.layeredIcons", false)}
                    destinations={desktopDestinations()}
                    selectedId={selectedNav}
                    onSelect={handleSelectNav}
                    workspaces={sidebarWorkspaces()}
                    activeWorkspaceId={activeWorkspaceId}
                    onSelectWorkspace={handleSwitchWorkspace}
                    onManageWorkspaces={openWorkspaceSwitcher}
                    expanded={sidebarExpanded}
                    onToggleExpand={handleToggleSidebarExpanded}
                    onCustomize={() => navCustomizerOpen.set(true)}
                    canRestoreDetail={() =>
                      !isSettingsRoute() &&
                      !readerLayerVisible() &&
                      !detailSidebarExpanded() &&
                      !!backend.currentDetailData() &&
                      !!backend.activeDetailArtwork() &&
                      (!isTelegramWorkspace() || backend.activeDetailArtwork()?.sourceLabel === "Telegram")
                    }
                    onRestoreDetail={() => detailSidebarExpanded.set(true)}
                    isDark={isDark}
                    themeMode={() => sharedStore.uiThemeStyle()}
                    materialTranslucent={sidebarMaterialEnabled}
                    materialOpacity={() => surfaces.opacity("sidebar")}
                    footer={<BubbleRail />}
                  />
                </View>
                {rooms().enabled ? (
                  <View style={{ height: rooms().roomGap, width: "100%", flexShrink: 0, backgroundColor: windowGapBg() }} />
                ) : null}
              </View>
              {rooms().enabled ? (
                <View style={{ width: rooms().roomGap, height: "100%", flexShrink: 0, backgroundColor: windowGapBg() }} />
              ) : null}
            </View>

            <ResizablePanelGroup
              class="flex-1 min-w-0"
              axis="horizontal"
              handleAccessibilityLabel="拖拽调整内容与详情栏宽度"
              style={{ backgroundColor: solidPanels() ? bg() : "transparent" }}
              handleStyle={{ width: 1, backgroundColor: surfaces.divider(panelBg()) }}
              handleThumbClass="h-[52px] w-[4px] rounded-full opacity-70 group-hover:opacity-90 group-active:opacity-100"
              handleThumbStyle={{
                backgroundColor: isDark() ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.35)",
              }}
            >
              <ResizablePanel
                fixed
                visible={detailDockedLeftVisible()}
                size={presentation.width()}
                minSize={300}
                maxSize={detailMaxWidth()}
                onResize={(e) => presentation.resize(e.size)}
              >
                {detailDockedLeftVisible() ? renderDesktopDetailHost(true) : null}
              </ResizablePanel>

              <ResizablePanel minSize={320}>
                <View
                  class="flex-1 flex-col"
                  style={{
                    backgroundColor: solidPanels() || surfaces.translucent("content") || surfaces.splitHeader() ? "transparent" : windowGapBg(),
                    ...(rooms().enabled
                      ? {
                          paddingTop: desktopTitleBarStyle() === "transparent" ? 0 : rooms().roomGap,
                          paddingRight: rooms().roomGap,
                          paddingBottom: rooms().roomGap,
                        }
                      : {}),
                  }}
                >
                  <View
                    class="flex-1 flex-col overflow-hidden"
                    style={{
                      backgroundColor: surfaces.splitHeader() ? "transparent" : surfaces.paint("content", panelBg()),
                      backgroundImage:
                        rooms().enabled && !surfaces.splitHeader()
                          ? rooms().roomBackgroundImage
                          : undefined,
                      borderTopWidth: sidebarMaterialEnabled() ? 0.5 : 0,
                      borderTopColor: isDark() ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                      ...(rooms().enabled ? { borderRadius: rooms().roomRadius } : {}),
                    }}
                  >
                    {surfaces.splitHeader() ? <DesktopMaterialGround color={panelBg} windowColor={bg} /> : null}
                    {rooms().enabled && !surfaces.splitHeader() ? (
                      <VenireAmbientAurora
                        testID="desktop-yoin-ambient-aurora"
                        class="absolute inset-0"
                        style={{ pointerEvents: "none" }}
                        presence={0.72}
                      />
                    ) : null}
                    <AppWorkspacePages {...workspacePagesCommonProps} compact={false} />
                    {/* Keep a transparent drag grip over the top edge when scrolled titles leave the viewport. */}
                    {desktopTitleBarStyle() === "fused" ? (
                      <View testID="desktop-fused-window-drag" desktop={{ windowDrag: true }}
                        class="absolute top-0 left-0 right-0"
                        style={{ height: 8 }} />
                    ) : null}
                  </View>
                </View>
              </ResizablePanel>

              <ResizablePanel
                fixed
                visible={detailDockedRightVisible()}
                size={presentation.width()}
                minSize={300}
                maxSize={detailMaxWidth()}
                onResize={(e) => presentation.resize(e.size)}
              >
                {detailDockedRightVisible() ? renderDesktopDetailHost(true) : null}
              </ResizablePanel>
            </ResizablePanelGroup>

            {detailFloatingVisible() ? renderDesktopDetailHost(false) : null}
            </View>
          </View>
        )}

        <BubbleStage pages={workspacePagesCommonProps} detail={detailHostProps} />
        <RossiReaderPage reader={rossiDiscover.reader} />

        {/* Workspace Switcher: fullscreen stage on landscape/desktop (>=600px), local bottom sheet on phone (<600px) */}
        <VenireWorkspaceSwitcherStage
          workspaces={popoverWorkspaces()}
          activeWorkspaceId={activeWorkspaceId}
          open={switcherOpen}
          mode={switcherMode}
          onModeChange={(m) => switcherMode.set(m)}
          viewportWidth={viewportWidth}
          viewportHeight={viewportHeight}
          isDark={isDark}
          menuTitle="切换站点"
          currentBadgeLabel="当前"
          compactPanelWidth={isCompact() ? Math.min(344, Math.max(280, viewportWidth() - 28)) : 340}
          anchorLeft={isCompact() ? 14 : 16}
          anchorTop={56}
          onSelectWorkspace={handleSwitchWorkspace}
          onDismiss={() => switcherOpen.set(false)}
        />

        {/* NSH-34: real top-bar customization editor writing back to ~/.freya/ */}
        {topCustomizerOpen() ? (
          <View class="absolute inset-0 justify-end items-center" style={{zIndex:60}}>
            <View class="absolute inset-0" onPress={closeTopBarEditor} />
            <Scroll testID="topcustom-live-stage" style={{width:"100%",maxWidth:680,flexGrow:0,
              maxHeight:Math.max(160,viewportHeight()-160),paddingBottom:isCompact()?mobileShell.safeBottom():0}}>
              <PtiloTopBarCustomizerPanel
                pageId={editorPage()}
                customization={sharedStore.resolveTopBarCustomization}
                bubblePlacement={topBarBubblePlacement}
                topBarActionMetas={editorPage() === "artist" ? [] : editorPage()===ROSSI_DEFAULT_TAB ? ROSSI_TOP_BAR_METAS : TOP_CUSTOMIZER_ACTION_METAS}
                pageActionMetas={editorPage() === "artist" ? artistEditorMetas() : resolvePageActionMetasForNav(editorPage())}
                pageHeaderPreview={editorPage() === "artist" ? ArtistHeaderPreview : undefined}
                liveStage
                sampleTabs={resolveSampleTabsForNav(editorPage())}
                initialEditorMode={parseActionRuleEditorMode(
                  sharedStore.stringValue(K_PTILO_TOP_BAR_EDITOR_MODE_KEY, "chips"),
                )}
                onEditorModeChange={(mode) => {
                  void sharedStore
                    .setSettingValue(K_PTILO_TOP_BAR_EDITOR_MODE_KEY, mode)
                    .catch((err) => reportShellError("setTopBarEditorMode", err));
                }}
                stageTitle={() => {
                  const id=rossiDiscover.owner();
                  return editorPage()===ROSSI_DEFAULT_TAB && id ? rossiDiscover.page(id)?.title : undefined;
                }}
                onDraftChange={(custom,bubble)=>sharedStore.topBarDraft.set({custom,bubble})}
                isDark={isDark}
                previewLayout={() => (isCompact() ? "mobile" : "desktop")}
                onCancel={closeTopBarEditor}
                onSave={async (next, bubble, placementChanged) => {
                  await saveTopBarCustomizationToStore(sharedStore, next, placementChanged ? bubble : undefined);
                  closeTopBarEditor();
                }}
              />
            </Scroll>
          </View>
        ) : null}
        <AppNavCustomizationHost open={navCustomizerOpen} onClose={() => navCustomizerOpen.set(false)} store={sharedStore} initialTab={() => (isCompact() ? "mobile" : "desktop")} isTelegramWorkspace={isTelegramWorkspace} isRossiWorkspace={isRossiWorkspace} isXWorkspace={isXWorkspace} skwirEnabled={skwirEnabled} />
        <AppFloatingNotificationsOverlay notificationCenter={notificationCenter} isCompact={isCompact()} sidebarExpanded={sidebarExpanded()} />
      </View>
      </AppShellChromeScope>
      </BubbleScope>
      </SystemMaterial.Provider>
      </MaterialPreferences.Provider>
      </VenireShapeScope>
      </VenireMotionScope>
    </VenireThemeProvider>
  );
}

mount(App);
