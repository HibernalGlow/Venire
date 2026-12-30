/**
 * Assembled Venire / Ptilo NSH Responsive Desktop & Mobile Shell.
 *
 * Connected directly to Venire's original Rust backend (`ptilo-engine` /
 * `libptilo_uniffi.dylib`) via `venire-ptilo-native` + `src/ptiloBackend.ts`
 * and `src/freyaSharedStore.ts` (single source of truth for `~/.freya/`).
 *
 * Automatically adapts via `onLayout` viewport width (`< 760px` -> Mobile, `>= 760px` -> Desktop):
 * - Desktop (`>= 760px`): `VenireSidebar` + `VenireSidebarWorkspaceBubbles` + workspace pages
 *   + `DesktopDetailSidebarHost` + `VenireWorkspaceSwitcherPopover`
 * - Mobile (`< 760px`): responsive workspace pages + `VenireEnergyFloatingDock`
 *   + full-screen 1:1 `PtiloImageDetailPage`
 */

import { accentColor, mount, signal, View } from "nsh";
import { platform } from "os";
import {
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { bindAppRootBackHandler, createAppMobileSafeArea } from "./src/appMobileShell";
import {
  VenireSidebarWorkspaceBubbles,
  VenireWorkspaceSwitcherStage,
  type VenireWorkspaceSwitcherMode,
} from "../packages/venire-ui/src/components/bubbles";
import {
  type PtiloDetailSidebarMode,
} from "../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { VenireEnergyFloatingDock } from "../packages/venire-ui/src/components/mobile";
import { VenireSidebar } from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
import {
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  parseMobileBubblePlacement,
  saveTopBarCustomizationToStore,
  type PtiloMobileBubblePlacement,
} from "../packages/site-shell/src/shell/ptilo_top_bar_config";
import { PtiloTopBarCustomizerPanel } from "../packages/site-shell/src/shell/ptilo_top_bar_editor";
import { createFreyaSharedStore } from "./src/freyaSharedStore";
import { createAppBubblesController } from "./src/appBubblesController";
import {
  TOP_CUSTOMIZER_ACTION_METAS,
  buildShellTopBarActions,
  normalizeNavId,
  resolveShellPageTitle,
} from "./src/appNavHelpers";
import { createAppBackendController } from "./src/appBackendController";
import {
  DesktopDetailSidebarHost,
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
  isRossiNavId,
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
  const isMobileOs = platform() === "ios" || platform() === "android";
  const viewportWidth = signal(isMobileOs ? 390 : 1180);
  const viewportHeight = signal(isMobileOs ? 844 : 760);
  const isCompact = () => viewportWidth() < 760;
  const mobileShell = createAppMobileSafeArea();
  const notificationCenter = createAppNotificationCenter();

  // Single-source-of-truth shared ~/.freya/ config store (live Rust RPCs)
  const sharedStore = createFreyaSharedStore();
  const isDark = () => sharedStore.isDark();
  const sidebarExpanded = () => sharedStore.sidebarExpanded();
  const activeWorkspaceId = () => sharedStore.activeWorkspaceId();
  const activeWorkspace = () => sharedStore.activeWorkspace();
  const skwirEnabled = () =>
    !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", true);
  const isTelegramWorkspace = () =>
    !isMobileOs && activeWorkspaceId().trim().toLowerCase() === "telegram";
  const isRossiWorkspace = () => isRossiWorkspaceId(activeWorkspaceId());
  const quillPendingCommand = signal<{
    readonly seq: number;
    readonly command: QuillNativeCommand;
  } | null>(null);
  let quillCmdSeq = 0;
  const resolvedSeed = () => sharedStore.resolveThemeSeedConfig(accentColor());

  const initialTab = normalizeNavId(sharedStore.resolveStartupTab(), skwirEnabled());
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
  const topBarOverflowOpen = signal(false);
  const topCustomizerOpen = signal(false);
  const detailSidebarMode = signal<PtiloDetailSidebarMode>("dockedRight");
  const detailSidebarExpanded = signal(true);
  const detailSidebarWidth = signal<number | null>(null);

  let userSelectedTab = false;
  let bubblesCtrl: ReturnType<typeof createAppBubblesController> | null = null;

  const backend = createAppBackendController({
    sharedStore,
    skwirEnabled,
    selectedNav,
    selectedTab,
    hasUserSelectedTab: () => userSelectedTab,
    onAccountReady: (accountId) => {
      void bubblesCtrl?.load(accountId);
    },
  });
  const bubbles = createAppBubblesController({
    accountId: backend.activeAccountId,
  });
  bubblesCtrl = bubbles;
  backend.bootOriginalRustBackend();

  const bg = () => (isDark() ? "#000000" : "#FFFFFF");
  const panelBg = () => (isDark() ? "#0D0E10" : "#F7F8FA");

  const desktopDestinations = () =>
    isTelegramWorkspace()
      ? buildQuillSidebarDestinations()
      : isRossiWorkspace()
        ? buildRossiSidebarDestinations(skwirEnabled())
        : sharedStore.resolveDesktopDestinations(undefined, skwirEnabled());
  const mobileDockTabs = () =>
    isRossiWorkspace()
      ? buildRossiMobileDockTabs()
      : sharedStore.resolveMobileDockTabs(undefined, skwirEnabled());
  const topTabs = () => sharedStore.resolveTopBarTabs();
  const topBarConfig = () => sharedStore.resolveTopBarConfigForPage(selectedNav());
  const topBarBubblePlacement = (): PtiloMobileBubblePlacement =>
    parseMobileBubblePlacement(
      sharedStore.stringValue(K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY, "floatingAboveDock"),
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

  const handleSelectNav = (id: string) => {
    userSelectedTab = true;
    if (isTelegramWorkspace() && isQuillNavId(id)) {
      selectedNav.set(id);
      const command = resolveQuillNavCommand(id);
      if (command) {
        quillPendingCommand.set({ seq: ++quillCmdSeq, command });
      }
      return;
    }
    if (isRossiWorkspace() && (isRossiNavId(id) || id === "wulfperl" || id === "downloads" || id === "settings")) {
      selectedNav.set(normalizeRossiNavId(id));
      return;
    }
    const normalizedId = normalizeNavId(id, skwirEnabled());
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

  const handleSwitchWorkspace = (targetWorkspaceId: string) => {
    switcherOpen.set(false);
    backend.closeDetail();
    void sharedStore
      .switchActiveWorkspace(targetWorkspaceId, { activeTab: selectedNav() })
      .then((res) => {
        if (!isMobileOs && targetWorkspaceId.trim().toLowerCase() === "telegram") {
          selectedNav.set("tg:chats");
          quillPendingCommand.set({ seq: ++quillCmdSeq, command: { type: "tab", tab: "chats" } });
          return;
        }
        if (isRossiWorkspaceId(targetWorkspaceId)) {
          selectedNav.set(ROSSI_DEFAULT_TAB);
          return;
        }
        const siteCtx = sharedStore.activeSiteContext(res.workspace);
        const transition = coordinateSiteSwitch(
          { siteKey: siteCtx.canonicalKey, archetype: siteCtx.archetype },
          res.targetTab || selectedNav(),
          { allowDiscoverForLegacy: true },
        );
        const normalizedTab = normalizeNavId(transition.activeRoute, skwirEnabled());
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

  const pageTitle = () => resolveShellPageTitle(selectedNav(), desktopDestinations());
  const actions = () =>
    buildShellTopBarActions({
      topBarConfig,
      isDark,
      switcherOpen,
      onToggleDarkMode: handleToggleDarkMode,
      onToggleSwitcher: openWorkspaceSwitcher,
      onOpenSearch: () => handleSelectNav("search"),
      onOpenCustomizer: () => topCustomizerOpen.set(true),
    });

  bindAppRootBackHandler({
    topCustomizerOpen,
    switcherOpen,
    activeDetailId: backend.activeDetailId,
    selectedNav,
    onCloseTopCustomizer: () => topCustomizerOpen.set(false),
    onCloseSwitcher: () => switcherOpen.set(false),
    onCloseDetail: backend.closeDetail,
    onReturnRecommend: () => handleSelectNav("recommend"),
  });

  void topBarOverflowOpen;
  void pageTitle;
  void actions;

  const detailHostProps = {
    artwork: backend.activeDetailArtwork,
    detailData: backend.currentDetailData,
    activePage: backend.detailPage,
    bookmarkedIds: backend.bookmarkedIds,
    followedArtists: backend.followedArtists,
    keptIds: backend.keptIds,
    selectedTags: backend.selectedDetailTags,
    isDark,
    inspector: backend.inspector,
    onOpenLinkedArtwork: backend.openDetail,
    moduleOrder: sharedStore.detailModuleOrder,
    onSelectPage: backend.inspector.select,
    onSelectArtworkId: backend.openDetail,
    onToggleBookmark: backend.handleToggleBookmark,
    onToggleFollow: backend.handleToggleFollow,
    onToggleKeep: backend.handleToggleKeep,
    onToggleTag: backend.handleToggleDetailTag,
    onClose: backend.closeDetail,
  };

  const workspacePagesCommonProps = {
    selectedNav,
    skwirEnabled,
    isTelegramWorkspace,
    isRossiWorkspace,
    onOpenExternalDetail: backend.openExternalDetail,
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
    bubbleCount: () => bubbles.items().length,
    backendReady: backend.backendReady,
    feedLoading: backend.feedLoading,
    feedError: backend.feedError,
    mobileCardWidth,
    mobileCardHeight,
    onToggleDarkMode: handleToggleDarkMode,
    onSelectNav: handleSelectNav,
    onOpenDetail: backend.openDetail,
    onToggleBookmark: backend.handleToggleBookmark,
    onToggleKeep: backend.handleToggleKeep,
    onLoadFeed: backend.loadFeed,
    onSearchRemote: backend.handleSearchRemote,
    onOpenTopBarCustomizer: () => topCustomizerOpen.set(true),
    onToggleBubbles: bubbles.toggleBarExpanded,
    onToggleSidebarExpanded: handleToggleSidebarExpanded,
    onOpenMultiWindow: openWorkspaceSwitcher,
  };

  return (
    <VenireExpressiveThemeProvider
      preset={resolvedSeed().preset as VenirePalettePreset}
      customSeedColor={resolvedSeed().source === "customSeedColor" ? resolvedSeed().seed : null}
      amoledBlack={sharedStore.amoledBlack()}
      appearanceOverride={isDark() ? "dark" : "light"}
      containerColor="surface"
    >
      <AppShellChromeScope
        isCompact={isCompact()}
        notificationCenter={notificationCenter}
      >
      <View
        class="flex-1 relative"
        style={{ backgroundColor: bg() }}
        onLayout={(e) => {
          if (e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - viewportWidth()) > 4) {
            viewportWidth.set(e.bounds.size.width);
          }
          if (e.bounds.size.height > 0 && Math.abs(e.bounds.size.height - viewportHeight()) > 4) {
            viewportHeight.set(e.bounds.size.height);
          }
        }}
      >
        {/* Mobile: full-screen detail page with Predictive Back; Desktop keeps feed + adjustable detail sidebar */}
        {isCompact() && backend.currentDetailData() && backend.activeDetailArtwork() ? (
          <View
            class="flex-1"
            style={{
              paddingTop: mobileShell.safeTop(),
              paddingBottom: mobileShell.safeBottom(),
              paddingLeft: mobileShell.safeLeft(),
              paddingRight: mobileShell.safeRight(),
            }}
          >
            <PtiloDetailViewHost {...detailHostProps} wideLayout={() => false} />
          </View>
        ) : isCompact() ? (
          /* ============ MOBILE RESPONSIVE SHELL (< 760px) ============ */
          <View class="flex-1 flex-col relative" style={{ backgroundColor: panelBg() }}>
            <View
              class="flex-1"
              style={{
                paddingTop: mobileShell.safeTop(),
                paddingBottom: mobileShell.contentBottomPadding(),
                paddingLeft: mobileShell.safeLeft(),
                paddingRight: mobileShell.safeRight(),
              }}
            >
              <AppWorkspacePages {...workspacePagesCommonProps} compact={true} />
            </View>
            {mobileShell.dockVisible() ? (
              <VenireEnergyFloatingDock
                destinations={mobileDockTabs()}
                activeId={selectedNav}
                onSelect={handleSelectNav}
                isDark={isDark}
                workspaceShort={() => activeWorkspace().icon}
                workspaceAccent={() => activeWorkspace().accentColorHex}
                onPressWorkspace={openWorkspaceSwitcher}
                safeAreaBottom={mobileShell.safeBottom}
              />
            ) : null}
          </View>
        ) : (
          /* ============ DESKTOP SHELL (>= 760px) ============ */
          <View class="flex-1 flex-row">
            <View class="flex-col h-full">
              <View class="flex-1">
                <VenireSidebar
                  destinations={desktopDestinations()}
                  selectedId={selectedNav}
                  onSelect={handleSelectNav}
                  workspaces={sidebarWorkspaces()}
                  activeWorkspaceId={activeWorkspaceId}
                  onSelectWorkspace={handleSwitchWorkspace}
                  onManageWorkspaces={openWorkspaceSwitcher}
                  expanded={sidebarExpanded}
                  onToggleExpand={handleToggleSidebarExpanded}
                  isDark={isDark}
                />
              </View>
              <VenireSidebarWorkspaceBubbles
                items={bubbles.items()}
                activeWorkspaceId={bubbles.activeBubbleId}
                barState={bubbles.barState}
                sidebarExpanded={sidebarExpanded}
                isDark={isDark}
                onSelectWorkspace={(id) => {
                  const item = bubbles.select(id);
                  if (!item) return;
                  if (item.kind === "specialPanel") {
                    switch (item.specialPanelKind) {
                      case "search":
                        handleSelectNav("search");
                        break;
                      case "settings":
                        handleSelectNav("settings");
                        break;
                      case "quickReview":
                        handleSelectNav("quickReview");
                        break;
                      case "localRanking":
                        handleSelectNav("ranking");
                        break;
                      case "recommendedArtists":
                        handleSelectNav("following");
                        break;
                    }
                  } else if (item.kind === "artist" && item.artistId) {
                    const match = backend.artworks().find(
                      (a) => String(a.authorId) === item.artistId,
                    );
                    if (match) backend.openDetail(match.id);
                    else handleSelectNav("search");
                  }
                }}
                onDismissWorkspace={(id) => bubbles.dismiss(id)}
                onToggleExpandedBar={bubbles.toggleBarExpanded}
              />
            </View>

            {detailSidebarMode() === "dockedLeft" ? (
              <DesktopDetailSidebarHost
                {...detailHostProps}
                viewportWidth={viewportWidth}
                viewportHeight={viewportHeight}
                mode={detailSidebarMode}
                expanded={detailSidebarExpanded}
                sidebarWidth={() => detailSidebarWidth() ?? sharedStore.detailSidebarWidthDp()}
                onChangeMode={(m) => detailSidebarMode.set(m)}
                onToggleExpanded={() => detailSidebarExpanded.update((v) => !v)}
                onChangeSidebarWidth={(w) => detailSidebarWidth.set(w)}
              />
            ) : null}

            <View class="flex-1 flex-col overflow-hidden" style={{ backgroundColor: panelBg() }}>
              <AppWorkspacePages {...workspacePagesCommonProps} compact={false} />
            </View>

            {detailSidebarMode() !== "dockedLeft" ? (
              <DesktopDetailSidebarHost
                {...detailHostProps}
                viewportWidth={viewportWidth}
                viewportHeight={viewportHeight}
                mode={detailSidebarMode}
                expanded={detailSidebarExpanded}
                sidebarWidth={() => detailSidebarWidth() ?? sharedStore.detailSidebarWidthDp()}
                onChangeMode={(m) => detailSidebarMode.set(m)}
                onToggleExpanded={() => detailSidebarExpanded.update((v) => !v)}
                onChangeSidebarWidth={(w) => detailSidebarWidth.set(w)}
              />
            ) : null}
          </View>
        )}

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
          anchorTop={isCompact() ? 420 : 56}
          onSelectWorkspace={handleSwitchWorkspace}
          onDismiss={() => switcherOpen.set(false)}
        />

        {/* NSH-34: real top-bar customization editor writing back to ~/.freya/ */}
        {topCustomizerOpen() ? (
          <View
            class="absolute inset-0"
            style={{ backgroundColor: "rgba(0,0,0,0.68)", zIndex: 60 }}
          >
            <View
              class="w-full h-full"
              style={{
                backgroundColor: bg(),
                paddingTop: isCompact() ? mobileShell.safeTop() : 0,
                paddingBottom: isCompact() ? mobileShell.safeBottom() : 0,
              }}
            >
              <PtiloTopBarCustomizerPanel
                pageId={selectedNav()}
                customization={sharedStore.resolveTopBarCustomization}
                bubblePlacement={topBarBubblePlacement}
                topBarActionMetas={TOP_CUSTOMIZER_ACTION_METAS}
                sampleTabs={topTabs()}
                isDark={isDark}
                previewLayout={() => (isCompact() ? "mobile" : "desktop")}
                onCancel={() => topCustomizerOpen.set(false)}
                onSave={async (next, bubble) => {
                  await saveTopBarCustomizationToStore(sharedStore, next, bubble);
                  topCustomizerOpen.set(false);
                }}
              />
            </View>
          </View>
        ) : null}
        <AppFloatingNotificationsOverlay
          notificationCenter={notificationCenter}
          isCompact={isCompact()}
          sidebarExpanded={sidebarExpanded()}
        />
      </View>
      </AppShellChromeScope>
    </VenireExpressiveThemeProvider>
  );
}

mount(App);
