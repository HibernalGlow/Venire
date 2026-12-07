import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_async_image.dart';
import 'ptilo_detail_and_workspace_views.dart';
import 'ptilo_detail_live_host.dart';
import 'ptilo_discover_view.dart';
import 'ptilo_dock_customization_dialog.dart';
import 'ptilo_extra_dialogs.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_layout_density_sheet.dart';
import 'ptilo_library_and_following_views.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_quick_review_page.dart';
import 'ptilo_reader_handoff.dart';
import 'ptilo_me_page.dart';
import 'ptilo_ranking_and_search_views.dart';
import 'ptilo_recommend_view.dart';
import 'ptilo_recommendation_paging.dart';
import 'ptilo_recommendation_history_page.dart';
import 'ptilo_recommended_artists_store.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_settings_view.dart';
import 'ptilo_theme_sync.dart';
import 'ptilo_structural_back_policy.dart';
import 'ptilo_ui_strings_scope.dart';
import 'ptilo_utility_views.dart' show PtiloDownloadsView, PtiloStatsView;
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';
import 'ptilo_workspace_switcher.dart';
import 'ptilo_workspace_switcher_state.dart';

part 'ptilo_mobile_recommend_feed.dart';
part 'ptilo_quick_hub_overlay.dart';

/// Ptilo 高保真 1:1 交互工作台（ADR-0011）：
/// - 后端 100% 接入 `PtiloCoreClient`（纯血 Kotlin / CMP 兼容核心）；
/// - 完整区分「发现货架（热门标签 / 当前最热 / 本月精选 / 最新 / Pixivision）」与
///   「推荐瀑布流（真瀑布流 + 长按密度与卡片风格面板 + 多图轮播 + 翻页）」；
/// - 全部 11 个主导航 Tab、三态侧栏、气泡工作区、便当详情与真实弹簧 `StackReviewEngine`。
class PtiloInteractiveWorkspace extends StatefulWidget {
  const PtiloInteractiveWorkspace({
    super.key,
    required this.dispatcher,
    this.client,
    this.settingsStore,
    this.embedded = false,
  });

  final CapabilityDispatcher dispatcher;
  final PtiloCoreClient? client;
  final PtiloSettingsStore? settingsStore;

  /// 作为宿主泳道嵌入式面板运行（紧凑顶部标签条，无侧栏）。
  final bool embedded;

  @override
  State<PtiloInteractiveWorkspace> createState() =>
      _PtiloInteractiveWorkspaceState();
}

class _PtiloInteractiveWorkspaceState extends State<PtiloInteractiveWorkspace> {
  late final PtiloWorkspaceController _controller;
  late final PtiloSettingsStore _settingsStore;
  late final PtiloWorkspaceRegistryController _workspaceRegistry;

  PtiloTab _activeTab = PtiloTab.discover;
  PtiloTab _previousDockTab = PtiloTab.discover;
  bool _sidebarExpanded = true;
  int _mobileSegmentIndex = 0;
  PtiloArtworkItem? _selectedDetail;
  int _selectedDetailPage = 0;
  int _reviewIndex = 0;
  bool _dismissedTopNotice = false;
  bool _quickHubOpen = false;
  int _quickHubLayout = 0; // 0: 双列, 1: 扇形, 2: 分层

  @visibleForTesting
  void setQuickHubOpenForTest(bool open) {
    if (_quickHubOpen != open) {
      setState(() => _quickHubOpen = open);
    }
  }

  @visibleForTesting
  void selectTabForTest(PtiloTab tab) => _onSelectTab(tab);

  @visibleForTesting
  PtiloWorkspaceController get controllerForTest => _controller;

  void _syncBubbleRestoreSetting() {
    _controller.autoLoadMoreRecommendations = _settingsStore.boolValue('browsing.autoLoadMoreRecommendations', false);
    _controller.noRefreshRecommendedArtists = !_settingsStore.boolValue('browsing.recommendedArtistsRefreshOnEnter', false);
    _controller.setRestoreBubblesOnStartup(
      _settingsStore.boolValue('navigation.restoreBubblesOnStartup', true),
    );
  }

  @override
  void initState() {
    super.initState();
    _controller = PtiloWorkspaceController(client: widget.client);
    _settingsStore =
        widget.settingsStore ?? PtiloSettingsStore(client: _controller.client);
    _workspaceRegistry = PtiloWorkspaceRegistryController(
      client: _controller.client,
    );
    _syncBubbleRestoreSetting();
    _settingsStore.addListener(_syncBubbleRestoreSetting);
    _controller.hydrateFromBackend();
    _workspaceRegistry.refresh();
    _settingsStore.hydrate().then((_) {
      if (!mounted) return;
      applyHydratedSettingsToController(
        settingsStore: _settingsStore,
        controller: _controller,
      );
    });
    // 延迟优化：首帧后静默预热 Rossi 图片阅读器与 Fushi 小说阅读器引擎，消除首次打开冷启动等待。
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        VenireImageReaderHost.prewarm(context);
        VenireNovelReaderHost.prewarm(context);
      }
    });
  }

  @override
  void dispose() {
    _settingsStore.removeListener(_syncBubbleRestoreSetting);
    if (widget.settingsStore == null) _settingsStore.dispose();
    _workspaceRegistry.dispose();
    _controller.dispose();
    super.dispose();
  }

  Future<void> _handoffToRossiReader(PtiloArtworkItem art, {int page = 0}) =>
      handoffForTest(art, page: page);

  /// 测试入口：直接驱动图片/漫画打开 Rossi 阅读器组件（带会话委托与历史隔离）。
  @visibleForTesting
  Future<void> handoffForTest(PtiloArtworkItem art, {int page = 0}) =>
      handoffIllustToRossi(
        context: context,
        dispatcher: widget.dispatcher,
        art: art,
        // State.context 在工作台创建的 VenireViewportScope 之上。
        inSwimlane: widget.embedded,
        detail: _controller.detailCache[art.id],
        client: widget.client,
        page: page,
        sessionDelegate: buildPtiloReaderSessionDelegate(
          _controller,
          art,
          onOpenTag: _openTagSearch,
        ),
      );

  /// 测试入口：直接驱动小说打开 Fushi 小说阅读器组件（自动挂载 Rust 缓存与会话委托）。
  @visibleForTesting
  Future<void> handoffNovelForTest({
    required String novelId,
    required String title,
    required String contentText,
    String? authorName,
    String? seriesId,
    String? seriesTitle,
  }) => handoffNovelToFushi(
    context: context,
    dispatcher: widget.dispatcher,
    novelId: novelId,
    title: title,
    contentText: contentText,
    authorName: authorName,
    seriesId: seriesId,
    seriesTitle: seriesTitle,
    client: _controller.client,
    sessionDelegate: buildPtiloNovelSessionDelegate(
      _controller,
      novelId: novelId,
      title: title,
      authorName: authorName ?? '',
      onOpenTag: _openTagSearch,
    ),
  );

  void _openDetail(PtiloArtworkItem art, {int page = 0}) {
    // 进入作品详情时再做一次幂等预热与配色同步，保证点击看图瞬间直出首帧。
    VenireImageReaderHost.prewarm(context);
    setState(() {
      _selectedDetail = art;
      _selectedDetailPage = page;
    });
  }

  void _openTagSearch(String tag) {
    final clean = tag.trim().replaceFirst(RegExp(r'^#+'), '').trim();
    _controller.setSearchQuery(
      clean.isEmpty ? tag.trim() : clean,
      triggerExternal: false,
    );
    _controller.executeRemoteSearch(refresh: true);
    _controller.bubbles.unfocusToMain();
    setState(() {
      _selectedDetail = null;
      _activeTab = PtiloTab.search;
    });
  }

  /// 按 `navigation.tagSearchInBubble` 设置决定标签菜单搜索走浮动搜索气泡还是内联搜索页（GAP-SET-006）。
  void _openTagSearchInBubble(String tag) {
    if (!_settingsStore.boolValue('navigation.tagSearchInBubble', true)) {
      _openTagSearch(tag);
      return;
    }
    final clean = tag.trim().replaceFirst(RegExp(r'^#+'), '').trim();
    _controller.setSearchQuery(
      clean.isEmpty ? tag.trim() : clean,
      triggerExternal: false,
    );
    _controller.executeRemoteSearch(refresh: true);
    setState(() => _selectedDetail = null);
    _controller.bubbles.openSpecialPanel(
      SpecialPanelKind.search,
      initialWindowMode: WorkspaceWindowMode.floating,
    );
  }

  /// 按对应 `navigation.*InBubble` 开关决定特殊面板走气泡还是主 Tab（GAP-SET-006）。
  void _openSpecialPanelOrTab(
    PtiloTab tab,
    SpecialPanelKind kind,
    String settingKey, {
    bool defaultInBubble = false,
  }) {
    if (_settingsStore.boolValue(settingKey, defaultInBubble)) {
      setState(() => _selectedDetail = null);
      _controller.bubbles.openSpecialPanel(
        kind,
        initialWindowMode: WorkspaceWindowMode.floating,
      );
      return;
    }
    _onSelectTab(tab);
  }

  void _onSelectTab(PtiloTab tab) {
    _controller.bubbles.unfocusToMain();
    final mobileTabs = PtiloDockConfig.fromSettings(
      _settingsStore,
      fallbackExpanded: _sidebarExpanded,
    ).mobileVisibleTabs;
    setState(() {
      if (_activeTab != PtiloTab.settings && mobileTabs.contains(_activeTab)) {
        _previousDockTab = _activeTab;
      }
      _activeTab = tab;
      _selectedDetail = null;
    });
    final activeWsId = _workspaceRegistry.activeWorkspaceId;
    if (activeWsId.isNotEmpty) {
      _workspaceRegistry.client
          .saveWorkspaceSession(
            workspaceId: activeWsId,
            snapshot: {'activeTab': tab.name},
          )
          .catchError((_) => const <String, Object?>{});
    }
    switch (tab) {
      case PtiloTab.following:
        _controller.loadAuxiliaryRecommendations(PtiloRecommendationType.artist, onEnter: true);
        if (_controller.followingItems.isEmpty) {
          _controller.loadFollowingFeed(refresh: true);
        }
      case PtiloTab.library:
        _controller.loadBookmarksAndHistory();
      case PtiloTab.ranking:
        if (_controller.rankingItems.isEmpty) {
          _controller.loadRankingFeed(_controller.activeRanking, refresh: true);
        }
      default:
        break;
    }
  }

  void _showLayoutDensityPopover() {
    showPtiloLayoutDensitySheet(context, _controller);
  }

  PtiloStructuralBackAction? _currentBackAction() =>
      resolvePtiloStructuralBackAction(
        bubbleBarState: _controller.bubbles.barState,
        isWorkspaceFocused: _controller.bubbles.isWorkspaceFocused,
        hasModalDetail: _selectedDetail != null,
        activeTab: _activeTab,
      );

  void _handleStructuredBack(PtiloStructuralBackAction action) {
    switch (action) {
      case PtiloStructuralBackAction.collapseBubbleBar:
        _controller.bubbles.setBarState(BubbleBarVisualState.collapsed);
      case PtiloStructuralBackAction.navigateBackInWorkspace:
        _controller.bubbles.navigateBackInWorkspace();
      case PtiloStructuralBackAction.closeModalDetail:
        setState(() => _selectedDetail = null);
      case PtiloStructuralBackAction.popQuickTopBarTab:
        setState(() => _activeTab = PtiloTab.discover);
    }
  }

  void _toggleSidebarExpanded(bool currentExpanded) {
    final next = !currentExpanded;
    setState(() => _sidebarExpanded = next);
    _settingsStore.setValue('navigation.sidebarExpanded', next);
  }

  @override
  Widget build(BuildContext context) => PtiloUiStringsScope(
    child: VenireExpressiveThemeBridge(child: _buildWorkspace()),
  );

  Widget _buildWorkspace() {
    return ListenableBuilder(
      listenable: Listenable.merge([
        _controller,
        _controller.bubbles,
        _settingsStore,
        _workspaceRegistry,
      ]),
      builder: (context, _) {
        final dockConfig = PtiloDockConfig.fromSettings(
          _settingsStore,
          fallbackExpanded: _sidebarExpanded,
        );
        final effectiveSidebarExpanded = dockConfig.sidebarExpanded;
        final backAction = _currentBackAction();
        final resolvedTier = VenireMotionTier.resolveFromSettings(
          rawTier: _settingsStore.stringValue('appearance.motionTier', ''),
          legacyReducedMotion: _settingsStore.boolValue(
            'appearance.reducedMotion',
            false,
          ),
        );
        final reduceMotionSetting = _settingsStore.boolValue(
          'appearance.reducedMotion',
          false,
        );
        final hasMotionScope = VenireMotionScope.maybeOf(context) != null;
        final reduceDockMotion =
            (hasMotionScope
                ? VenireMotionScope.isOff(context)
                : resolvedTier.isOff) ||
            reduceMotionSetting;
        final isPhoneViewport = VenireViewportScope.widthOf(context) < 600;
        final mobileBubblePlacement = MobileBubblePlacement.fromSetting(
          _settingsStore.stringValue(
            'navigation.mobileBubblePlacement',
            MobileBubblePlacement.floatingAboveDock.settingValue,
          ),
        );
        final mobileBubbleDecision = resolveMobileBubblePlacement(
          isPhone: isPhoneViewport,
          hasWorkspaces: _controller.bubbles.workspaces.isNotEmpty,
          placement: mobileBubblePlacement,
          barState: _controller.bubbles.barState,
          isWorkspaceFocused: _controller.bubbles.isWorkspaceFocused,
        );
        final bottomDockVisible = shouldShowPtiloBottomDock(
          activeTab: _activeTab,
          bottomDockTabs: dockConfig.mobileVisibleTabs,
          hasModalDetail: _selectedDetail != null,
          isWorkspaceFocused: _controller.bubbles.isWorkspaceFocused,
          isQuickHubOpen: _quickHubOpen,
          hideForExpandedBubbles: mobileBubbleDecision.hideBottomDock,
        );
        final shellContent = PopScope(
          canPop: backAction == null,
          onPopInvokedWithResult: (didPop, _) {
            if (!didPop && backAction != null) {
              _handleStructuredBack(backAction);
            }
          },
          child: VenireResponsiveContainer(
            inSwimlane: widget.embedded,
            child: PtiloNavigationShell(
              activeTab: _activeTab,
              brandLabel: _workspaceRegistry.activeWorkspace?.name,
              brandWrapper: (ctx, brand) => PtiloWorkspaceSwitcherAnchor(
                registry: _workspaceRegistry,
                workspaceController: _controller,
                onWorkspaceSwitched: (active) async {
                  final defaultSrc = active.defaultSearchInstanceId;
                  if (defaultSrc != null && defaultSrc.isNotEmpty) {
                    _controller.selectSearchSource(defaultSrc);
                  }
                  PtiloTab? targetTab;
                  try {
                    final session = await _workspaceRegistry.client
                        .getWorkspaceSession(active.id);
                    final savedTab = session['activeTab']?.toString();
                    if (savedTab != null && savedTab.isNotEmpty) {
                      targetTab = PtiloTab.values
                          .where(
                            (t) =>
                                t.name.toUpperCase() == savedTab.toUpperCase(),
                          )
                          .firstOrNull;
                    }
                  } catch (_) {}
                  targetTab ??= PtiloTab.values
                      .where(
                        (t) =>
                            t.name.toUpperCase() ==
                            active.homeTabName.toUpperCase(),
                      )
                      .firstOrNull;
                  if (targetTab != null && mounted && targetTab != _activeTab) {
                    _onSelectTab(targetTab);
                  }
                },
                child: brand,
              ),
              visibleTabs: [
                for (final tab in dockConfig.visibleTabs)
                  if (_workspaceRegistry.activeWorkspace?.allowsTabName(
                        tab.name,
                      ) ??
                      true)
                    tab,
              ],
              hasCustomTabOrder: dockConfig.hasCustomOrder,
              labelDisplayMode: dockConfig.labelDisplayMode,
              mainEntryIds: [
                for (final id in dockConfig.mainEntryIds)
                  if (_workspaceRegistry.activeWorkspace?.allowsTabName(id) ??
                      true)
                    id,
              ],
              bottomActionIds: dockConfig.desktopActionIds,
              mobileVisibleTabs: [
                for (final tab in dockConfig.mobileVisibleTabs)
                  if (_workspaceRegistry.activeWorkspace?.allowsTabName(
                        tab.name,
                      ) ??
                      true)
                    tab,
              ],
              dockStyle: dockConfig.dockStyle,
              bottomDockVisible: bottomDockVisible,
              hideBottomDockOnScroll: _settingsStore.boolValue(
                'navigation.bottomBarHideOnScroll',
                true,
              ),
              showBottomDockBubble: mobileBubbleDecision.showInBottomDock,
              bubbleImageBuilder: _buildBubbleAvatarImage,
              onInvokeAction: _handleSidebarAction,
              reduceDockMotion: reduceDockMotion,
              sidebarExpanded: effectiveSidebarExpanded,
              embedded: widget.embedded,
              bubbleController: _controller.bubbles,
              onTabSelect: _onSelectTab,
              onToggleSidebarExpand: () =>
                  _toggleSidebarExpanded(effectiveSidebarExpanded),
              onCustomizeNavigation: () => showPtiloDockCustomizationDialog(
                context,
                settingsStore: _settingsStore,
              ),
              onSelectBubble: (id) {
                _controller.bubbles.selectWorkspace(id);
                if (id.startsWith('artist:'))
                  _controller.loadArtistWorkspace(id);
                if (id.startsWith('novel:')) _controller.loadNovelContent(id);
              },
              onDismissBubble: (id) => _controller.bubbles.dismissWorkspace(id),
              body: ListenableBuilder(
                listenable: Listenable.merge([
                  _controller,
                  _controller.bubbles,
                ]),
                builder: (context, _) {
                  final isPhone = VenireViewportScope.widthOf(context) < 600;
                  final liveReview = _controller.client.isLiveKotlinDaemon;
                  final reviewPool = liveReview
                      ? _controller.quickReviewWorks
                      : (_controller.knownArtworksPool.isNotEmpty
                            ? _controller.knownArtworksPool
                            : PtiloWorkspaceController.catalog);

                  final reduceMotion =
                      VenireMotionScope.isOff(context) ||
                      _settingsStore.boolValue(
                        'appearance.reducedMotion',
                        false,
                      );
                  final baseContent = VenireRetainedTabSwitcher(
                    index: _activeTab.index,
                    reduceMotion: reduceMotion,
                    children: [
                      isPhone
                          ? _buildMobileRecommendFeed()
                          : PtiloRecommendView(
                              controller: _controller,
                              onOpenDetail: _openDetail,
                              onOpenArtist: _controller.openArtistBubble,
                              onOpenTagSearch: _openTagSearch,
                              onOpenRanking: () =>
                                  _onSelectTab(PtiloTab.ranking),
                              onOpenQuickReview: () => _openSpecialPanelOrTab(
                                PtiloTab.quickReview,
                                SpecialPanelKind.quickReview,
                                'navigation.quickReviewInBubble',
                              ),
                              onOpenSearch: () => _openSpecialPanelOrTab(
                                PtiloTab.search,
                                SpecialPanelKind.search,
                                'navigation.searchInBubble',
                              ),
                              onOpenSettings: () => _openSpecialPanelOrTab(
                                PtiloTab.settings,
                                SpecialPanelKind.settings,
                                'navigation.settingsInBubble',
                              ),
                              onOpenLayoutPopover: _showLayoutDensityPopover,
                              desktopMoreMenu: _buildDesktopMoreMenu(),
                            ),
                      PtiloDiscoverView(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        onOpenDetail: _openDetail,
                        onOpenArtist: _controller.openArtistBubble,
                        onOpenTagSearch: _openTagSearch,
                        onOpenRecommend: () => _onSelectTab(PtiloTab.recommend),
                        onOpenRanking: () => _onSelectTab(PtiloTab.ranking),
                        onOpenSearch: () => _openSpecialPanelOrTab(
                          PtiloTab.search,
                          SpecialPanelKind.search,
                          'navigation.searchInBubble',
                        ),
                        onOpenQuickReview: () => _openSpecialPanelOrTab(
                          PtiloTab.quickReview,
                          SpecialPanelKind.quickReview,
                          'navigation.quickReviewInBubble',
                        ),
                        onOpenSettings: () => _openSpecialPanelOrTab(
                          PtiloTab.settings,
                          SpecialPanelKind.settings,
                          'navigation.settingsInBubble',
                        ),
                        onOpenLayoutPopover: _showLayoutDensityPopover,
                        onSync: _controller.triggerCloudSync,
                        desktopMoreMenu: isPhone
                            ? null
                            : _buildDesktopMoreMenu(),
                      ),
                      PtiloRankingView(
                        controller: _controller,
                        onOpenDetail: _openDetail,
                        onOpenArtist: _controller.openArtistBubble,
                      ),
                      PtiloFollowingView(
                        controller: _controller,
                        onOpenDetail: _openDetail,
                        onOpenArtist: _controller.openArtistBubble,
                        onOpenQuickReview: () =>
                            _onSelectTab(PtiloTab.quickReview),
                        onOpenRecommendedArtists: () => showPtiloArtistRecommendations(context, _controller, _openDetail),
                      ),
                      PtiloSearchView(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        onOpenDetail: _openDetail,
                        onOpenArtist: _controller.openArtistBubble,
                        onPopOutToBubble: () {
                          if (_activeTab == PtiloTab.search) {
                            setState(() => _activeTab = _previousDockTab);
                          }
                          _controller.bubbles.openSpecialPanel(
                            SpecialPanelKind.search,
                            initialWindowMode: WorkspaceWindowMode.floating,
                          );
                        },
                        onPopOutLocalRankingToBubble: () {
                          if (_activeTab == PtiloTab.search) {
                            setState(() => _activeTab = _previousDockTab);
                          }
                          _controller.bubbles.openSpecialPanel(
                            SpecialPanelKind.localRanking,
                            initialWindowMode: WorkspaceWindowMode.floating,
                          );
                        },
                      ),
                      PtiloLibraryView(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        onOpenDetail: _openDetail,
                        onOpenArtist: _controller.openArtistBubble,
                      ),
                      PtiloQuickReviewPage(
                        artworks: reviewPool,
                        onStartBatch: liveReview
                            ? ({bool refresh = false}) => _controller
                                  .startQuickReviewFromRust(refresh: refresh)
                            : null,
                        onAdvanceBatch: liveReview
                            ? _controller.advanceQuickReviewFromRust
                            : null,
                        controller: _controller.quickReview,
                        currentIndex: _reviewIndex,
                        client: _controller.client,
                        bookmarkedIds: _controller.bookmarkedIds,
                        keptIds: _controller.keptIds,
                        hasAccount:
                            _controller.authStatus?.authenticated ?? true,
                        onAdvanceIndex: (next) =>
                            setState(() => _reviewIndex = next),
                        onOpenDetail: _openDetail,
                        onToggleBookmark: _controller.toggleBookmark,
                        onToggleKeep: _controller.toggleKeep,
                        onOpenArtist: _controller.openArtistBubble,
                        onTogglePresentation: () {
                          if (_activeTab == PtiloTab.quickReview) {
                            setState(() => _activeTab = _previousDockTab);
                          }
                          _controller.bubbles.openSpecialPanel(
                            SpecialPanelKind.quickReview,
                            initialWindowMode: WorkspaceWindowMode.floating,
                          );
                        },
                      ),
                      PtiloStatsView(
                        controller: _controller,
                        showBackButton:
                            isPhone &&
                            !dockConfig.mobileVisibleTabs.contains(
                              PtiloTab.stats,
                            ),
                        onBack: () => _onSelectTab(_previousDockTab),
                      ),
                      PtiloMePage(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        sidebarExpanded: effectiveSidebarExpanded,
                        onToggleSidebarExpanded: () =>
                            _toggleSidebarExpanded(effectiveSidebarExpanded),
                        onNavigateTab: _onSelectTab,
                        onOpenDetail: _openDetail,
                      ),
                      PtiloDownloadsView(
                        controller: _controller,
                        showBackButton:
                            isPhone &&
                            !dockConfig.mobileVisibleTabs.contains(
                              PtiloTab.downloads,
                            ),
                        onBack: () => _onSelectTab(_previousDockTab),
                      ),
                      PtiloSettingsView(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        sidebarExpanded: effectiveSidebarExpanded,
                        onToggleSidebarExpanded: () =>
                            _toggleSidebarExpanded(effectiveSidebarExpanded),
                        showBackButton: isPhone,
                        onBack: isPhone
                            ? () => _onSelectTab(_previousDockTab)
                            : null,
                        onPopOutToBubble: () {
                          if (_activeTab == PtiloTab.settings) {
                            setState(() => _activeTab = _previousDockTab);
                          }
                          _controller.bubbles.openSpecialPanel(
                            SpecialPanelKind.settings,
                            initialWindowMode: WorkspaceWindowMode.floating,
                          );
                        },
                      ),
                    ],
                  );

                  final predictiveBackEnabled = _settingsStore.boolValue(
                    'navigation.predictiveBackEnabled',
                    true,
                  );
                  final Widget activeView;
                  final String viewKey;
                  if (_controller.bubbles.isWorkspaceFocused) {
                    final stageStyle =
                        _settingsStore.stringValue(
                              'navigation.floatingStageStyle',
                              'floating',
                            ) ==
                            'fused'
                        ? FloatingStageStyle.fused
                        : FloatingStageStyle.floating;
                    activeView = WorkspaceFloatingStage(
                      controller: _controller.bubbles,
                      isPhone: isPhone,
                      stageStyle: stageStyle,
                      predictiveBackEnabled: predictiveBackEnabled,
                      imageBuilder: _buildBubbleAvatarImage,
                      child: PtiloBubbleWorkspaceHost(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        onOpenDetail: _openDetail,
                        onHandoffNovelToFushi: handoffNovelForTest,
                        onSelectMainTab: _onSelectTab,
                        sidebarExpanded: effectiveSidebarExpanded,
                        onToggleSidebarExpanded: () =>
                            _toggleSidebarExpanded(effectiveSidebarExpanded),
                      ),
                    );
                    viewKey =
                        'bubble:${_controller.bubbles.selectedWorkspaceId}';
                  } else if (_selectedDetail != null) {
                    activeView = VenirePredictiveBackContainer(
                      enabled: true,
                      predictiveEnabled: predictiveBackEnabled,
                      onBack: () => setState(() => _selectedDetail = null),
                      child: PtiloLiveDetailHost(
                        artwork: _selectedDetail!,
                        controller: _controller,
                        settingsStore: _settingsStore,
                        isPhone: isPhone,
                        initialPage: _selectedDetailPage,
                        background: baseContent,
                        onClose: () => setState(() => _selectedDetail = null),
                        onPinToBubble: () {
                          final art = _selectedDetail!;
                          final page = _selectedDetailPage;
                          setState(() => _selectedDetail = null);
                          _controller.pinArtworkToBubble(art, page: page);
                        },
                        onOpenArtwork: _openDetail,
                        onOpenTagSearch: _openTagSearch,
                        onSearchTagFromMenu: _openTagSearchInBubble,
                        onHandoffToRossi: _handoffToRossiReader,
                        onHandoffNovel: handoffNovelForTest,
                      ),
                    );
                    viewKey = 'detail:${_selectedDetail!.id}';
                  } else {
                    final canPredictQuickTabBack =
                        !_quickHubOpen &&
                        _controller.bubbles.barState !=
                            BubbleBarVisualState.expanded &&
                        isPtiloQuickTopBarTab(_activeTab);
                    activeView = VenirePredictiveBackContainer(
                      enabled: canPredictQuickTabBack,
                      predictiveEnabled: predictiveBackEnabled,
                      onBack: () => setState(() => _activeTab = PtiloTab.discover),
                      child: baseContent,
                    );
                    viewKey = 'main';
                  }

                  return Stack(
                    children: [
                      VenireStateSwitcher(
                        expand: true,
                        duration: reduceMotion ? Duration.zero : null,
                        child: KeyedSubtree(
                          key: ValueKey(viewKey),
                          child: activeView,
                        ),
                      ),
                      if (!widget.embedded &&
                          _controller.bubbles.windowMode !=
                              WorkspaceWindowMode.floating)
                        Padding(
                          padding: EdgeInsets.only(
                            bottom:
                                (isPhone &&
                                    _controller.bubbles.barState ==
                                        BubbleBarVisualState.expanded)
                                ? 74.0
                                : 0.0,
                          ),
                          child: WorkspaceBubbleBarOverlay(
                            controller: _controller.bubbles,
                            isPhone: isPhone,
                            hasSideRail: !isPhone,
                            sideRailInset: _sidebarExpanded ? 244.0 : 96.0,
                            hideCollapsedPhoneBubble:
                                !mobileBubbleDecision.showFloatingCapsule,
                            mobileBubblePlacement: mobileBubblePlacement,
                            predictiveBackEnabled: predictiveBackEnabled,
                            imageBuilder: _buildBubbleAvatarImage,
                            onSelectWorkspace: _selectAndHydrateBubble,
                            onDismissWorkspace:
                                _controller.bubbles.dismissWorkspace,
                            onOpenDiscoverFeed: () =>
                                _onSelectTab(PtiloTab.discover),
                          ),
                        ),
                      if (_quickHubOpen)
                        VenirePredictiveBackContainer(
                          enabled: true,
                          predictiveEnabled: predictiveBackEnabled,
                          showDestinationScrim: false,
                          onBack: () => setState(() => _quickHubOpen = false),
                          child: _PtiloQuickHubOverlay(
                            controller: _controller,
                            isPhone: isPhone,
                            activeLayout: _quickHubLayout,
                            onChangeLayout: (layout) =>
                                setState(() => _quickHubLayout = layout),
                            onSelectWorkspace: (id) {
                              setState(() => _quickHubOpen = false);
                              _controller.bubbles.selectWorkspace(
                                id,
                                collapseBar: true,
                              );
                              if (id.startsWith('artist:')) {
                                _controller.loadArtistWorkspace(id);
                              } else if (id.startsWith('novel:')) {
                                _controller.loadNovelContent(id);
                              }
                            },
                            onDismissWorkspace:
                                _controller.bubbles.dismissWorkspace,
                            onOpenDiscoverFeed: () {
                              setState(() => _quickHubOpen = false);
                              _onSelectTab(PtiloTab.discover);
                            },
                            onDismiss: () =>
                                setState(() => _quickHubOpen = false),
                          ),
                        ),
                      if (_settingsStore.boolValue(
                            'navigation.pulseHubEnabled',
                            true,
                          ) &&
                          !_dismissedTopNotice &&
                          _controller.lastSyncStatus != null)
                        Positioned(
                          top: 12,
                          left: 16,
                          right: 16,
                          child: Center(
                            child: FadeScaleEnterBox(
                              child: PtiloTopNotificationOverlay(
                                message: _controller.lastSyncStatus,
                                onDismiss: () =>
                                    setState(() => _dismissedTopNotice = true),
                              ),
                            ),
                          ),
                        ),
                      if (_settingsStore.boolValue(
                            'navigation.pulseHubEnabled',
                            true,
                          ) &&
                          !isPhone &&
                          (_controller.downloadTasks.isNotEmpty ||
                              _controller.lastSyncStatus != null))
                        Positioned(
                          right: 16,
                          bottom: 16,
                          width: 240,
                          child: FadeScaleEnterBox(
                            child: PtiloGlobalHubOverlay(
                              activeTasks: _controller.downloadTasks.length,
                              syncStatus: _controller.lastSyncStatus,
                              onOpenDownloads: () =>
                                  _onSelectTab(PtiloTab.downloads),
                            ),
                          ),
                        ),
                    ],
                  );
                },
              ),
            ),
          ),
        );
        if (hasMotionScope) {
          return shellContent;
        }
        return VenireMotionScope(tier: resolvedTier, child: shellContent);
      },
    );
  }

  Widget _buildDesktopMoreMenu() {
    return VenireMoreMenuButton(
      key: const ValueKey('ptilo_desktop_more_menu'),
      tooltip: t.ptilo.more_actions,
      size: kPtiloActionButtonSize,
      iconSize: kPtiloActionIconSize,
      itemsBuilder: (context) => [
        VenireMoreMenuItem(
          key: const ValueKey('ptilo_more_menu_customize_nav'),
          icon: Icons.tune_rounded,
          label: t.ptilo.nav_customize_title,
          onPressed: () => showPtiloDockCustomizationDialog(
            context,
            settingsStore: _settingsStore,
          ),
        ),
        VenireMoreMenuItem(
          key: const ValueKey('ptilo_more_menu_quick_hub'),
          icon: Icons.hub_outlined,
          label: '快捷中枢',
          checked: _quickHubOpen,
          onPressed: () => setState(() => _quickHubOpen = !_quickHubOpen),
        ),
      ],
    );
  }

  void _handleSidebarAction(String actionId) {
    switch (actionId) {
      case PtiloSidebarActionIds.quickHub:
        setState(() => _quickHubOpen = !_quickHubOpen);
      case PtiloSidebarActionIds.customizeNavigation:
        showPtiloDockCustomizationDialog(
          context,
          settingsStore: _settingsStore,
        );
    }
  }

  bool _shouldShowMobileTopBarBubble() {
    final placement = MobileBubblePlacement.fromSetting(
      _settingsStore.stringValue(
        'navigation.mobileBubblePlacement',
        MobileBubblePlacement.floatingAboveDock.settingValue,
      ),
    );
    return resolveMobileBubblePlacement(
      isPhone: true,
      hasWorkspaces: _controller.bubbles.workspaces.isNotEmpty,
      placement: placement,
      barState: _controller.bubbles.barState,
      isWorkspaceFocused: _controller.bubbles.isWorkspaceFocused,
    ).showInTopBar;
  }

  void _selectAndHydrateBubble(String id) {
    _controller.bubbles.selectWorkspace(id, collapseBar: true);
    if (id.startsWith('artist:')) {
      _controller.loadArtistWorkspace(id);
    } else if (id.startsWith('novel:')) {
      _controller.loadNovelContent(id);
    }
  }

  Widget _buildBubbleAvatarImage(BuildContext context, String url, BoxFit fit) {
    return PtiloAsyncImage(url: url, client: _controller.client, fit: fit);
  }

  void _selectMobileSegment(int index) {
    if (index != _mobileSegmentIndex) {
      setState(() => _mobileSegmentIndex = index);
    }
  }
}
