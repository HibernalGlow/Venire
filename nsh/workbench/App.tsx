/** Responsive Venire shell. Detail windows and attached Rossi tabs share Freya layout preferences. */
import { readerLayerVisible } from "./src/readerLayer";
import { accentColor, computed, mount, Scroll, signal, View } from "nsh";
import { RossiReaderPage } from "./pages/rossi/RossiReaderPage";
import { createRossiDetailLayouts } from "./src/rossiDetailLayouts";
import { createRossiPages } from "./pages/rossi/rossiPages";
import { createWorkspaceViewport } from "./src/workspaceViewport";
import { platform } from "os";
import { BreezeFacade } from "venire-breeze-native";
import { rossiTagSearch, type RossiSearchRequest } from "./src/rossiDetail";
import { setBreezeFacadeForRuntime } from "./src/rossiBackend";
import {
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { bindAppRootBackHandler, createAppMobileSafeArea, shouldHideMobileBottomDock } from "./src/appMobileShell";
import {
  VenireWorkspaceSwitcherStage,
  type VenireWorkspaceSwitcherMode,
} from "../packages/venire-ui/src/components/bubbles";
import {
  type PtiloDetailSidebarMode,
} from "../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { MobileSiteChrome } from "./src/MobileSiteChrome";
import { VenireSidebar } from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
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
  DesktopDetailSidebarHost, type PtiloDetailViewHostProps,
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
  AppFloatingNotificationsOverlay,
  AppShellChromeScope,
  createAppNotificationCenter,
  publishAppShellErrorNotification,
} from "./src/appShellChromeHost";

export function App() {
  setBreezeFacadeForRuntime(BreezeFacade);
  const isMobileOs = platform() === "ios" || platform() === "android";
  const { viewportWidth, viewportHeight, isCompact, measure } = createWorkspaceViewport(isMobileOs, readerLayerVisible);
  const mobileShell = createAppMobileSafeArea();
  const notificationCenter = createAppNotificationCenter();

  // Single-source-of-truth shared ~/.freya/ config store (live Rust RPCs)
  const sharedStore = createFreyaSharedStore();
  const isDark = computed(() => sharedStore.isDark());
  const sidebarExpanded = () => sharedStore.sidebarExpanded();
  const activeWorkspaceId = () => sharedStore.activeWorkspaceId();
  const activeWorkspace = () => sharedStore.activeWorkspace();
  const skwirEnabled = computed(() =>
    !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", true));
  const isTelegramWorkspace = () =>
    !isMobileOs && activeWorkspaceId().trim().toLowerCase() === "telegram";
  const isRossiWorkspace = () => isRossiWorkspaceId(activeWorkspaceId());
  const quillPendingCommand = signal<{
    readonly seq: number;
    readonly command: QuillNativeCommand;
  } | null>(null);
  let quillCmdSeq = 0;
  const resolvedSeed = computed(() => sharedStore.resolveThemeSeedConfig(accentColor()), {
    equals: (a, b) => !!a && a.preset === b.preset && a.source === b.source && a.seed === b.seed && a.amoledBlack === b.amoledBlack,
  });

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
  const topCustomizerOpen = signal(false); const navCustomizerOpen = signal(false);
  const closeTopBarEditor = () => { sharedStore.topBarDraft.set(null); topCustomizerOpen.set(false); };
  const detailSidebarModeOverride = signal<PtiloDetailSidebarMode | null>(null);
  const detailSidebarMode = computed<PtiloDetailSidebarMode>(() =>
    detailSidebarModeOverride() ?? sharedStore.detailSidebarMode());
  const detailSidebarExpanded = signal(true);
  const detailSidebarWidth = signal<number | null>(null);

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
  const bubbleShell = createBubbleShell({
    rossi: {pages:rossiDiscover, active:isRossiWorkspace, selectedNav},
    bubbles, store: sharedStore, shell: mobileShell, compact: isCompact, isDark, sidebarExpanded,
    width: viewportWidth, height: viewportHeight, enabled: () => !isTelegramWorkspace(),
  });
  const { Scope: BubbleScope, Rail: BubbleRail, Stage: BubbleStage } = bubbleShell;
  backend.bootOriginalRustBackend();

  const bg = () => (isDark() ? "#000000" : "#FFFFFF");
  const panelBg = () => (isDark() ? "#0D0E10" : "#F7F8FA");

  const desktopDestinations = () =>
    isTelegramWorkspace()
      ? buildQuillSidebarDestinations()
      : isRossiWorkspace()
        ? buildRossiSidebarDestinations(skwirEnabled())
        : sharedStore.resolveDesktopDestinations(undefined, false);
  const mobileDockTabs = () =>
    isTelegramWorkspace()
      ? buildQuillSidebarDestinations().slice(0, 3).map(tab => ({ ...tab, family: "blue" as const }))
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
    selectedNav.set(normalizedId);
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
    } else if (isRossiWorkspace()) {
      selectedNav.set(ROSSI_DEFAULT_TAB);
    } else {
      selectedNav.set(normalizeNavId(sharedStore.resolveStartupTab(), false));
    }
    void switched.then((res) => {
        if (generation !== switchGeneration || res.workspace.id !== activeWorkspaceId()) return;
        if (isTelegramWorkspace() || isRossiWorkspace()) return;
        const siteCtx = sharedStore.activeSiteContext(res.workspace);
        const transition = coordinateSiteSwitch(
          { siteKey: siteCtx.canonicalKey, archetype: siteCtx.archetype },
          res.targetTab || selectedNav(),
          { allowDiscoverForLegacy: true },
        );
        const normalizedTab = normalizeNavId(transition.activeRoute, false);
        selectedNav.set(normalizedTab);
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
    onCloseTopCustomizer: () => {
      if (navCustomizerOpen()) navCustomizerOpen.set(false);
      else closeTopBarEditor();
    },
    onCloseSwitcher: () => switcherOpen.set(false),
    onCloseDetail: closeDetail,
    onBubbleBack: () => (isRossiWorkspace() && rossiDiscover.reader.active() && rossiDiscover.back()) ||
      bubbleShell.back() || (isRossiWorkspace() && selectedNav() === ROSSI_DEFAULT_TAB &&
      !backend.activeDetailId() && rossiDiscover.back()),
    onReturnRecommend: () => handleSelectNav("recommend"),
  });

  const handleChangeDetailSidebarMode = (m: PtiloDetailSidebarMode) => {
    detailSidebarModeOverride.set(m);
    void sharedStore.setDetailSidebarMode(m).catch((err) => reportShellError("setDetailSidebarMode", err));
  };
  const handleChangeDetailSidebarWidth = (w: number) => {
    detailSidebarWidth.set(w);
    void sharedStore.setDetailSidebarWidthDp(w).catch((err) => reportShellError("setDetailSidebarWidthDp", err));
  };

  const handleOpenDetail = (...args: Parameters<typeof backend.openDetail>) => {
    detailSidebarExpanded.set(true);
    return backend.openDetail(...args);
  };

  const detailHostProps = {
    artwork: backend.activeDetailArtwork,
    detailData: backend.currentDetailData,
    activePage: backend.detailPage,
    bookmarkedIds: backend.bookmarkedIds,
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
    onOpenLinkedArtwork: handleOpenDetail,
    moduleOrder: sharedStore.detailModuleOrder,
    moduleOrderJson: sharedStore.detailModuleOrderJson,
    customizerConfig: sharedStore.detailCustomizerConfig,
    onCustomizerChange: (next: Parameters<typeof sharedStore.setDetailCustomizerConfig>[0]) => {
      void sharedStore.setDetailCustomizerConfig(next).catch((err) => reportShellError("setDetailCustomizerConfig", err));
    },
    onSaveModuleOrderJson: (json: string, modules: readonly { readonly id: string }[]) => {
      void sharedStore.setDetailModuleOrderJson(json, modules.map((m) => m.id)).catch((err) => reportShellError("setDetailModuleOrderJson", err));
    },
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
    rossiDiscover, rossiDetailHost: detailHostProps, rossiBubbleSlot: bubbleShell.inlineSlot,
    selectedNav,
    switcherOpen,
    skwirEnabled,
    isTelegramWorkspace,
    isRossiWorkspace, rossiSearch,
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
    onOpenTopBarCustomizer: () => topCustomizerOpen.set(true),
    onOpenNavCustomizer: () => navCustomizerOpen.set(true),
    onToggleBubbles: bubbleShell.toggleBarExpanded,
    onBubbleArtist: bubbles.openArtist, onBubbleNovel: bubbles.openNovel, onBubbleTag: bubbles.openTag,
    onOpenRecommendedArtists: () => bubbles.openSpecialPanel("recommendedArtists"),
    onSpecialPanel: (panel: "search" | "settings" | "quickReview") => bubbleShell.openSpecial(panel, handleSelectNav),
    onToggleSidebarExpanded: handleToggleSidebarExpanded,
    onOpenMultiWindow: openWorkspaceSwitcher,
  };

  return (
    <VenireExpressiveThemeProvider
      preset={resolvedSeed().preset as VenirePalettePreset}
      customSeedColor={resolvedSeed().source === "customSeedColor" ? resolvedSeed().seed : null}
      amoledBlack={resolvedSeed().amoledBlack}
      appearanceOverride={isDark() ? "dark" : "light"}
      containerColor="surface"
    >
      <BubbleScope>
      <AppShellChromeScope
        isCompact={isCompact()}
        notificationCenter={notificationCenter}
      >
      <View
        class="flex-1 relative"
        style={{ backgroundColor: bg() }}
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
            <PtiloDetailViewHost {...detailHostProps} wideLayout={() => !isCompact()} />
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
              : <AppWorkspacePages {...workspacePagesCommonProps} compact={true} />}
          </MobileSiteChrome>
        ) : (
          <View class="flex-1 flex-row">
            <View class="flex-col h-full" style={{display: rossiFull() ? "none" : undefined}} accessibilityElementsHidden={rossiFull()}>
              <View class="flex-1">
                <VenireSidebar
                  destinations={desktopDestinations()} selectedId={selectedNav} onSelect={handleSelectNav}
                  workspaces={sidebarWorkspaces()} activeWorkspaceId={activeWorkspaceId}
                  onSelectWorkspace={handleSwitchWorkspace} onManageWorkspaces={openWorkspaceSwitcher}
                  expanded={sidebarExpanded} onToggleExpand={handleToggleSidebarExpanded}
                  onCustomize={() => navCustomizerOpen.set(true)}
                  canRestoreDetail={() => !readerLayerVisible() && !detailSidebarExpanded() &&
                    !!backend.currentDetailData() && !!backend.activeDetailArtwork() &&
                    (!isTelegramWorkspace() || backend.activeDetailArtwork()?.sourceLabel === "Telegram")}
                  onRestoreDetail={() => detailSidebarExpanded.set(true)}
                  isDark={isDark} themeMode={() => sharedStore.uiThemeStyle()} backgroundShapes={() => true} layeredIcon={() => sharedStore.boolValue("navigation.layeredIcons", false)}
                />
              </View>
              <BubbleRail />
            </View>

            {(!isTelegramWorkspace() || backend.activeDetailArtwork()?.sourceLabel === "Telegram") && detailSidebarMode() === "dockedLeft" ? (
              <DesktopDetailSidebarHost
                {...detailHostProps}
                viewportWidth={viewportWidth}
                viewportHeight={viewportHeight}
                mode={detailSidebarMode}
                expanded={detailSidebarExpanded}
                sidebarWidth={() => detailSidebarWidth() ?? sharedStore.detailSidebarWidthDp()}
                onChangeMode={handleChangeDetailSidebarMode}
                onToggleExpanded={() => detailSidebarExpanded.update((v) => !v)}
                onChangeSidebarWidth={handleChangeDetailSidebarWidth}
              />
            ) : null}

            <View class="flex-1 flex-col overflow-hidden" style={{ backgroundColor: panelBg() }}>
              <AppWorkspacePages {...workspacePagesCommonProps} compact={false} />
            </View>

            {(!isTelegramWorkspace() || backend.activeDetailArtwork()?.sourceLabel === "Telegram") && detailSidebarMode() !== "dockedLeft" ? (
              <DesktopDetailSidebarHost
                {...detailHostProps}
                viewportWidth={viewportWidth}
                viewportHeight={viewportHeight}
                mode={detailSidebarMode}
                expanded={detailSidebarExpanded}
                sidebarWidth={() => detailSidebarWidth() ?? sharedStore.detailSidebarWidthDp()}
                onChangeMode={handleChangeDetailSidebarMode}
                onToggleExpanded={() => detailSidebarExpanded.update((v) => !v)}
                onChangeSidebarWidth={handleChangeDetailSidebarWidth}
              />
            ) : null}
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
                pageId={selectedNav()}
                customization={sharedStore.resolveTopBarCustomization}
                bubblePlacement={topBarBubblePlacement}
                topBarActionMetas={selectedNav()===ROSSI_DEFAULT_TAB ? ROSSI_TOP_BAR_METAS : TOP_CUSTOMIZER_ACTION_METAS}
                pageActionMetas={resolvePageActionMetasForNav(selectedNav())}
                liveStage
                sampleTabs={resolveSampleTabsForNav(selectedNav())}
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
                  return selectedNav()===ROSSI_DEFAULT_TAB && id ? rossiDiscover.page(id)?.title : undefined;
                }}
                onDraftChange={(custom,bubble)=>sharedStore.topBarDraft.set({custom,bubble})}
                isDark={isDark}
                previewLayout={() => (isCompact() ? "mobile" : "desktop")}
                onCancel={closeTopBarEditor}
                onSave={async (next, bubble) => {
                  await saveTopBarCustomizationToStore(sharedStore, next, bubble);
                  closeTopBarEditor();
                }}
              />
            </Scroll>
          </View>
        ) : null}
        <AppNavCustomizationHost open={navCustomizerOpen} onClose={() => navCustomizerOpen.set(false)} store={sharedStore} initialTab={() => (isCompact() ? "mobile" : "desktop")} isTelegramWorkspace={isTelegramWorkspace} isRossiWorkspace={isRossiWorkspace} skwirEnabled={skwirEnabled} />
        <AppFloatingNotificationsOverlay notificationCenter={notificationCenter} isCompact={isCompact()} sidebarExpanded={sidebarExpanded()} />
      </View>
      </AppShellChromeScope>
      </BubbleScope>
    </VenireExpressiveThemeProvider>
  );
}

mount(App);
