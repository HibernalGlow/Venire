import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_async_image.dart';
import 'ptilo_detail_and_workspace_views.dart';
import 'ptilo_detail_live_host.dart';
import 'ptilo_discover_view.dart';
import 'ptilo_dock_customization_dialog.dart' hide PtiloDockConfig;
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
import 'ptilo_settings_store.dart';
import 'ptilo_settings_view.dart';
import 'ptilo_structural_back_policy.dart';
import 'ptilo_utility_views.dart' show PtiloDownloadsView, PtiloStatsView;
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';

part 'ptilo_mobile_recommend_feed.dart';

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
    this.embedded = false,
  });

  final CapabilityDispatcher dispatcher;
  final PtiloCoreClient? client;

  /// 作为宿主泳道嵌入式面板运行（紧凑顶部标签条，无侧栏）。
  final bool embedded;

  @override
  State<PtiloInteractiveWorkspace> createState() =>
      _PtiloInteractiveWorkspaceState();
}

class _PtiloInteractiveWorkspaceState extends State<PtiloInteractiveWorkspace> {
  late final PtiloWorkspaceController _controller;
  late final PtiloSettingsStore _settingsStore;

  PtiloTab _activeTab = PtiloTab.discover;
  PtiloSidebarStyle _sidebarStyle = PtiloSidebarStyle.fushiExpressiveRail;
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

  @override
  void initState() {
    super.initState();
    _controller = PtiloWorkspaceController(client: widget.client);
    _settingsStore = PtiloSettingsStore(client: _controller.client);
    _controller.hydrateFromBackend();
    _settingsStore.hydrate();
    // 延迟优化：首帧后静默预热 Rossi 阅读器引擎与配色缓存，消除首次点开看图时的冷启动等待。
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        VenireImageReaderHost.prewarm(context);
      }
    });
  }

  @override
  void dispose() {
    _settingsStore.dispose();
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

  /// 测试入口：直接驱动小说打开 Fushi 小说阅读器组件。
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
    _controller.setSearchQuery(tag);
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
    _controller.setSearchQuery(tag);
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
    setState(() {
      _activeTab = tab;
      _selectedDetail = null;
    });
    switch (tab) {
      case PtiloTab.following:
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

  @override
  Widget build(BuildContext context) =>
      VenireExpressiveThemeBridge(child: _buildWorkspace());

  Widget _buildWorkspace() {
    return ListenableBuilder(
      listenable: Listenable.merge([
        _controller,
        _controller.bubbles,
        _settingsStore,
      ]),
      builder: (context, _) {
        final dockConfig = PtiloDockConfig.fromSettings(
          _settingsStore,
          fallbackStyle: _sidebarStyle,
          fallbackExpanded: _sidebarExpanded,
        );
        final effectiveSidebarStyle = dockConfig.sidebarStyle;
        final effectiveSidebarExpanded = dockConfig.sidebarExpanded;
        final backAction = _currentBackAction();
        return PopScope(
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
              visibleTabs: dockConfig.visibleTabs,
              hasCustomTabOrder: dockConfig.hasCustomOrder,
              labelDisplayMode: dockConfig.labelDisplayMode,
              reduceDockMotion: _settingsStore.boolValue(
                'appearance.reducedMotion',
                false,
              ),
              sidebarStyle: effectiveSidebarStyle,
              sidebarExpanded: effectiveSidebarExpanded,
              embedded: widget.embedded,
              bubbleController: _controller.bubbles,
              onTabSelect: _onSelectTab,
              onToggleSidebarExpand: () {
                final next = !effectiveSidebarExpanded;
                setState(() => _sidebarExpanded = next);
                _settingsStore.setValue('navigation.sidebarExpanded', next);
              },
              onToggleSidebarStyle: () => showPtiloDockCustomizationDialog(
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
                  final reviewPool = _controller.knownArtworksPool.isNotEmpty
                      ? _controller.knownArtworksPool
                      : PtiloWorkspaceController.catalog;

                  final reduceMotion = _settingsStore.boolValue(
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
                        desktopMoreMenu: isPhone ? null : _buildDesktopMoreMenu(),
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
                      ),
                      PtiloSearchView(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        onOpenDetail: _openDetail,
                        onOpenArtist: _controller.openArtistBubble,
                      ),
                      PtiloLibraryView(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        onOpenDetail: _openDetail,
                        onOpenArtist: _controller.openArtistBubble,
                      ),
                      PtiloQuickReviewPage(
                        artworks: reviewPool,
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
                        onTogglePresentation: () =>
                            _controller.bubbles.openSpecialPanel(
                              SpecialPanelKind.quickReview,
                              initialWindowMode: WorkspaceWindowMode.floating,
                            ),
                      ),
                      PtiloStatsView(controller: _controller),
                      PtiloMePage(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        sidebarStyle: effectiveSidebarStyle,
                        sidebarExpanded: effectiveSidebarExpanded,
                        onSelectSidebarStyle: (style) {
                          setState(() => _sidebarStyle = style);
                          _settingsStore.setValue('navigation.dockStyle', style.name);
                        },
                        onToggleSidebarExpanded: () {
                          final next = !effectiveSidebarExpanded;
                          setState(() => _sidebarExpanded = next);
                          _settingsStore.setValue('navigation.sidebarExpanded', next);
                        },
                        onNavigateTab: _onSelectTab,
                        onOpenDetail: _openDetail,
                      ),
                      PtiloDownloadsView(controller: _controller),
                      PtiloSettingsView(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        sidebarStyle: effectiveSidebarStyle,
                        sidebarExpanded: effectiveSidebarExpanded,
                        onSelectSidebarStyle: (style) {
                          setState(() => _sidebarStyle = style);
                          _settingsStore.setValue('navigation.dockStyle', style.name);
                        },
                        onToggleSidebarExpanded: () {
                          final next = !effectiveSidebarExpanded;
                          setState(() => _sidebarExpanded = next);
                          _settingsStore.setValue('navigation.sidebarExpanded', next);
                        },
                      ),
                    ],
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
                      child: PtiloBubbleWorkspaceHost(
                        controller: _controller,
                        settingsStore: _settingsStore,
                        onOpenDetail: _openDetail,
                        onHandoffNovelToFushi: handoffNovelForTest,
                      ),
                    );
                    viewKey =
                        'bubble:${_controller.bubbles.selectedWorkspaceId}';
                  } else if (_selectedDetail != null) {
                    activeView = PtiloLiveDetailHost(
                      artwork: _selectedDetail!,
                      controller: _controller,
                      settingsStore: _settingsStore,
                      isPhone: isPhone,
                      initialPage: _selectedDetailPage,
                      background: baseContent,
                      onClose: () => setState(() => _selectedDetail = null),
                      onOpenArtwork: _openDetail,
                      onOpenTagSearch: _openTagSearch,
                      onSearchTagFromMenu: _openTagSearchInBubble,
                      onHandoffToRossi: _handoffToRossiReader,
                      onHandoffNovel: handoffNovelForTest,
                    );
                    viewKey = 'detail:${_selectedDetail!.id}';
                  } else {
                    activeView = baseContent;
                    viewKey = 'main';
                  }

                  final mobileBubbleDecision = resolveMobileBubblePlacement(
                    isPhone: isPhone,
                    hasWorkspaces: _controller.bubbles.workspaces.isNotEmpty,
                    placement: MobileBubblePlacement.fromSetting(
                      _settingsStore.stringValue(
                        'navigation.mobileBubblePlacement',
                        MobileBubblePlacement.floatingAboveDock.settingValue,
                      ),
                    ),
                    barState: _controller.bubbles.barState,
                  );

                  return Stack(
                    children: [
                      PageTransitionSwitcher(
                        duration: reduceMotion
                            ? Duration.zero
                            : VenireMotion.defaultEffects,
                        layoutBuilder: (entries) =>
                            Stack(fit: StackFit.expand, children: entries),
                        transitionBuilder:
                            (child, primaryAnimation, secondaryAnimation) =>
                                FadeThroughTransition(
                                  animation: primaryAnimation,
                                  secondaryAnimation: secondaryAnimation,
                                  child: child,
                                ),
                        child: KeyedSubtree(
                          key: ValueKey(viewKey),
                          child: activeView,
                        ),
                      ),
                      if (!widget.embedded &&
                          _controller.bubbles.windowMode !=
                              WorkspaceWindowMode.floating &&
                          (!isPhone ||
                              mobileBubbleDecision.showFloatingCapsule))
                        Padding(
                          padding: EdgeInsets.only(
                            bottom: (isPhone &&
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
                            onSelectWorkspace: (id) {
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
                            onOpenDiscoverFeed: () =>
                                _onSelectTab(PtiloTab.discover),
                          ),
                        ),
                      if (_quickHubOpen)
                        _PtiloQuickHubOverlay(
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
                          onDismiss: () => setState(() => _quickHubOpen = false),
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
      },
    );
  }

  Widget _buildDesktopMoreMenu() {
    final currentStyle = PtiloDockConfig.fromSettings(
      _settingsStore,
      fallbackStyle: _sidebarStyle,
      fallbackExpanded: _sidebarExpanded,
    ).sidebarStyle;
    return VenireMoreMenuButton(
      key: const ValueKey('ptilo_desktop_more_menu'),
      tooltip: t.ptilo.more_actions,
      size: kPtiloActionButtonSize,
      iconSize: kPtiloActionIconSize,
      itemsBuilder: (context) => [
        VenireMoreMenuItem(
          key: const ValueKey('ptilo_more_menu_sidebar_style'),
          icon: Icons.view_sidebar_outlined,
          label: t.ptilo.switch_sidebar_style_current(
            ph1: switch (currentStyle) {
              PtiloSidebarStyle.fushiExpressiveRail =>
                t.ptilo.sidebar_style_fushi_expressive,
              PtiloSidebarStyle.floatingIslands =>
                t.ptilo.sidebar_style_floating_islands,
              PtiloSidebarStyle.classicRail =>
                t.ptilo.sidebar_style_classic_rail,
            },
          ),
          onPressed: () {
            final next = currentStyle.next;
            setState(() => _sidebarStyle = next);
            _settingsStore.setValue('navigation.dockStyle', next.name);
          },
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

  void _selectMobileSegment(int index) {
    if (index != _mobileSegmentIndex) {
      setState(() => _mobileSegmentIndex = index);
    }
  }
}

/// 1:1 复刻原版 `PtiloGlobalHubOverlay.kt` 的 `DualColumnHubSheet`（「快捷中枢」：双列 / 扇形 / 分层 + 上下文菜单 + 工作区气泡）。
class _PtiloQuickHubOverlay extends StatelessWidget {
  const _PtiloQuickHubOverlay({
    required this.controller,
    required this.isPhone,
    required this.activeLayout,
    required this.onChangeLayout,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    required this.onOpenDiscoverFeed,
    required this.onDismiss,
  });

  final PtiloWorkspaceController controller;
  final bool isPhone;
  final int activeLayout;
  final ValueChanged<int> onChangeLayout;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final VoidCallback onOpenDiscoverFeed;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final workspaces = controller.bubbles.workspaces;
    final layoutLabels = const ['双列', '扇形', '分层'];

    return Positioned.fill(
      child: Stack(
        children: [
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.translucent,
              onTap: onDismiss,
              child: const SizedBox.expand(),
            ),
          ),
          Align(
            alignment: isPhone ? Alignment.bottomCenter : Alignment.bottomCenter,
            child: SafeArea(
              child: Padding(
                padding: EdgeInsets.fromLTRB(
                  isPhone ? 12 : 96,
                  16,
                  16,
                  isPhone
                      ? (controller.bubbles.barState ==
                                BubbleBarVisualState.expanded
                            ? 156
                            : 84)
                      : 88,
                ),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(
                    minWidth: 310,
                    maxWidth: 440,
                  ),
                  child: Material(
                    key: const ValueKey('ptilo_quick_hub_sheet'),
                    color: scheme.surfaceContainerLow,
                    elevation: 8,
                    shadowColor: Colors.black.withValues(alpha: 0.22),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(28),
                      side: BorderSide(
                        color: scheme.outlineVariant.withValues(alpha: 0.6),
                      ),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            children: [
                              Text(
                                '快捷中枢',
                                style: textTheme.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w800,
                                  color: scheme.onSurface,
                                ),
                              ),
                              const Spacer(),
                              Container(
                                padding: const EdgeInsets.all(3),
                                decoration: BoxDecoration(
                                  color: scheme.surfaceContainerHigh,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    for (var i = 0;
                                        i < layoutLabels.length;
                                        i++)
                                      GestureDetector(
                                        onTap: () => onChangeLayout(i),
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 8,
                                            vertical: 3,
                                          ),
                                          decoration: BoxDecoration(
                                            color: activeLayout == i
                                                ? scheme.primaryContainer
                                                : Colors.transparent,
                                            borderRadius:
                                                BorderRadius.circular(999),
                                          ),
                                          child: Text(
                                            layoutLabels[i],
                                            style: textTheme.labelSmall
                                                ?.copyWith(
                                                  fontWeight: activeLayout == i
                                                      ? FontWeight.w700
                                                      : FontWeight.w500,
                                                  color: activeLayout == i
                                                      ? scheme
                                                          .onPrimaryContainer
                                                      : scheme
                                                          .onSurfaceVariant,
                                                ),
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 6),
                              Material(
                                color: scheme.surfaceContainerHigh,
                                shape: const CircleBorder(),
                                clipBehavior: Clip.antiAlias,
                                child: InkWell(
                                  onTap: onDismiss,
                                  child: const SizedBox(
                                    width: 28,
                                    height: 28,
                                    child: Icon(Icons.close_rounded, size: 14),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '上下文菜单',
                                      style: textTheme.labelSmall?.copyWith(
                                        color: scheme.primary,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      '当前页面暂无额外操作',
                                      style: textTheme.bodySmall?.copyWith(
                                        color: scheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Text(
                                          '工作区气泡 (${workspaces.length})',
                                          style: textTheme.labelSmall?.copyWith(
                                            color: scheme.tertiary,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                        const Spacer(),
                                        Material(
                                          color: scheme.surfaceContainerHigh,
                                          shape: const CircleBorder(),
                                          clipBehavior: Clip.antiAlias,
                                          child: InkWell(
                                            onTap: onOpenDiscoverFeed,
                                            child: const Padding(
                                              padding: EdgeInsets.all(4),
                                              child: Icon(
                                                Icons.add_rounded,
                                                size: 14,
                                              ),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 6),
                                    for (final ws in workspaces) ...[
                                      Padding(
                                        padding:
                                            const EdgeInsets.only(bottom: 6),
                                        child: Material(
                                          color: controller
                                                      .bubbles
                                                      .isWorkspaceFocused &&
                                                  ws.workspaceId ==
                                                      controller
                                                          .bubbles
                                                          .selectedWorkspaceId
                                              ? scheme.primaryContainer
                                              : scheme.surfaceContainerHigh,
                                          borderRadius:
                                              BorderRadius.circular(12),
                                          clipBehavior: Clip.antiAlias,
                                          child: InkWell(
                                            onTap: () => onSelectWorkspace(
                                              ws.workspaceId,
                                            ),
                                            child: Padding(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                horizontal: 8,
                                                vertical: 7,
                                              ),
                                              child: Row(
                                                children: [
                                                  WorkspaceBubbleAvatar(
                                                    workspace: ws,
                                                    selected: controller
                                                            .bubbles
                                                            .isWorkspaceFocused &&
                                                        ws.workspaceId ==
                                                            controller
                                                                .bubbles
                                                                .selectedWorkspaceId,
                                                    size: 26,
                                                  ),
                                                  const SizedBox(width: 8),
                                                  Expanded(
                                                    child: Text(
                                                      ws.displayTitle,
                                                      maxLines: 1,
                                                      overflow:
                                                          TextOverflow.ellipsis,
                                                      style:
                                                          textTheme.labelMedium,
                                                    ),
                                                  ),
                                                  GestureDetector(
                                                    onTap: () =>
                                                        onDismissWorkspace(
                                                      ws.workspaceId,
                                                    ),
                                                    child: Icon(
                                                      Icons.close_rounded,
                                                      size: 16,
                                                      color: scheme
                                                          .onSurfaceVariant,
                                                    ),
                                                  ),
                                                ],
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
