import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_detail_and_workspace_views.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_layout_density_sheet.dart';
import 'ptilo_library_and_following_views.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_quick_review_page.dart';
import 'ptilo_reader_handoff.dart';
import 'ptilo_me_page.dart';
import 'ptilo_ranking_and_search_views.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_settings_view.dart';
import 'ptilo_structural_back_policy.dart';
import 'ptilo_utility_views.dart' show PtiloDownloadsView, PtiloStatsView;
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';

part 'ptilo_mobile_recommend_feed.dart';

const _fallbackHotTags = [
  ('原创', '#オリジナル', Color(0xFF47573D)),
  ('风景', '#風景', Color(0xFF1E5E63)),
  ('女孩子', '#女の子', Color(0xFF3E631D)),
  ('明日方舟', '#アークナイツ', Color(0xFF4F5D75)),
];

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

  @override
  void initState() {
    super.initState();
    _controller = PtiloWorkspaceController(client: widget.client);
    _settingsStore = PtiloSettingsStore(client: _controller.client);
    _controller.hydrateFromBackend();
    _settingsStore.hydrate();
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
        detail: _controller.detailCache[art.id],
        client: widget.client,
        page: page,
        sessionDelegate: buildPtiloReaderSessionDelegate(_controller, art),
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
  }) =>
      handoffNovelToFushi(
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
      listenable: Listenable.merge([_controller, _controller.bubbles, _settingsStore]),
      builder: (context, _) {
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
        reduceDockMotion: _settingsStore.boolValue('appearance.reducedMotion', false),
        sidebarStyle: _sidebarStyle,
        sidebarExpanded: _sidebarExpanded,
        embedded: widget.embedded,
        bubbleController: _controller.bubbles,
        onTabSelect: _onSelectTab,
        onToggleSidebarExpand: () =>
            setState(() => _sidebarExpanded = !_sidebarExpanded),
        onToggleSidebarStyle: () =>
            setState(() => _sidebarStyle = _sidebarStyle.next),
        onSelectBubble: (id) {
          _controller.bubbles.selectWorkspace(id);
          if (id.startsWith('artist:')) _controller.loadArtistWorkspace(id);
          if (id.startsWith('novel:')) _controller.loadNovelContent(id);
        },
        onDismissBubble: (id) => _controller.bubbles.dismissWorkspace(id),
        body: ListenableBuilder(
          listenable: Listenable.merge([_controller, _controller.bubbles]),
          builder: (context, _) {
            final isPhone = VenireViewportScope.widthOf(context) < 600;
          final reviewPool = _controller.knownArtworksPool.isNotEmpty
              ? _controller.knownArtworksPool
              : PtiloWorkspaceController.catalog;

          final baseContent = IndexedStack(
            index: _activeTab.index,
            children: [
              isPhone
                  ? _buildMobileRecommendFeed()
                  : _buildDesktopRecommendWaterfall(),
              isPhone
                  ? _buildMobileRecommendFeed()
                  : _buildDesktopDiscoverFeed(),
              PtiloRankingView(
                controller: _controller,
                onOpenDetail: _openDetail,
                onOpenArtist: _controller.openArtistBubble,
              ),
              PtiloFollowingView(
                controller: _controller,
                onOpenDetail: _openDetail,
                onOpenArtist: _controller.openArtistBubble,
              ),
              PtiloSearchView(
                controller: _controller,
                onOpenDetail: _openDetail,
                onOpenArtist: _controller.openArtistBubble,
              ),
              PtiloLibraryView(
                controller: _controller,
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
                hasAccount: _controller.authStatus?.authenticated ?? true,
                onAdvanceIndex: (next) => setState(() => _reviewIndex = next),
                onOpenDetail: _openDetail,
                onToggleBookmark: _controller.toggleBookmark,
                onToggleKeep: _controller.toggleKeep,
                onOpenArtist: _controller.openArtistBubble,
                onTogglePresentation: () => _controller.bubbles.openSpecialPanel(
                  SpecialPanelKind.quickReview,
                  initialWindowMode: WorkspaceWindowMode.floating,
                ),
              ),
              PtiloStatsView(controller: _controller),
              PtiloMePage(
                controller: _controller,
                settingsStore: _settingsStore,
                sidebarStyle: _sidebarStyle,
                sidebarExpanded: _sidebarExpanded,
                onSelectSidebarStyle: (style) =>
                    setState(() => _sidebarStyle = style),
                onToggleSidebarExpanded: () =>
                    setState(() => _sidebarExpanded = !_sidebarExpanded),
                onNavigateTab: _onSelectTab,
                onOpenDetail: _openDetail,
              ),
              PtiloDownloadsView(controller: _controller),
              PtiloSettingsView(
                controller: _controller,
                settingsStore: _settingsStore,
                sidebarStyle: _sidebarStyle,
                sidebarExpanded: _sidebarExpanded,
                onSelectSidebarStyle: (style) =>
                    setState(() => _sidebarStyle = style),
                onToggleSidebarExpanded: () =>
                    setState(() => _sidebarExpanded = !_sidebarExpanded),
              ),
            ],
          );

          final Widget activeView;
          final String viewKey;
          if (_controller.bubbles.isWorkspaceFocused) {
            activeView = WorkspaceFloatingStage(
              controller: _controller.bubbles,
              isPhone: isPhone,
              child: PtiloBubbleWorkspaceHost(
                controller: _controller,
                onOpenDetail: _openDetail,
                onHandoffNovelToFushi: handoffNovelForTest,
              ),
            );
            viewKey = 'bubble:${_controller.bubbles.selectedWorkspaceId}';
          } else if (_selectedDetail != null) {
            activeView = PtiloBentoDetailView(
              artwork: _selectedDetail!,
              controller: _controller,
              initialPage: _selectedDetailPage,
              onClose: () => setState(() => _selectedDetail = null),
              onOpenArtwork: _openDetail,
              onOpenTagSearch: _openTagSearch,
              onHandoffToRossi: _handoffToRossiReader,
            );
            viewKey = 'detail:${_selectedDetail!.id}';
          } else {
            activeView = baseContent;
            viewKey = 'main';
          }

          return Stack(
            children: [
              AnimatedSwitcher(
                duration: VenireMotion.defaultEffects,
                switchInCurve: VenireMotion.standardSpatialCurve,
                switchOutCurve: Curves.easeOut,
                child: KeyedSubtree(key: ValueKey(viewKey), child: activeView),
              ),
              if (!widget.embedded &&
                  _controller.bubbles.windowMode !=
                      WorkspaceWindowMode.floating)
                WorkspaceBubbleBarOverlay(
                  controller: _controller.bubbles,
                  isPhone: isPhone,
                  hasSideRail: !isPhone,
                  onSelectWorkspace: (id) {
                    _controller.bubbles.selectWorkspace(id, collapseBar: true);
                    if (id.startsWith('artist:')) {
                      _controller.loadArtistWorkspace(id);
                    } else if (id.startsWith('novel:')) {
                      _controller.loadNovelContent(id);
                    }
                  },
                  onDismissWorkspace: _controller.bubbles.dismissWorkspace,
                  onOpenDiscoverFeed: () => _onSelectTab(PtiloTab.discover),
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

  /// 桌面端「推荐」主工作区：自适应真瀑布流 + 媒体透镜 + 长按密度与卡片外观面板 + 翻页。
  Widget _buildDesktopRecommendWaterfall() {
    final scheme = Theme.of(context).colorScheme;
    final works = _controller.visibleFeedArtworks;

    return M3RefreshIndicator(
      onRefresh: () => _controller.loadRecommendFeed(refresh: true),
      child: CustomScrollView(
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 12),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.auto_awesome_rounded,
                        size: 18,
                        color: scheme.primary,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '推荐',
                        style: Theme.of(context).textTheme.headlineSmall
                            ?.copyWith(fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(width: 10),
                      if (_controller.isLiveBackend)
                        Chip(
                          visualDensity: VisualDensity.compact,
                          label: Text(
                            _controller.authStatus?.authenticated == true
                                ? 'Kotlin 实时内核'
                                : '公开导览流（点击「我的」登录）',
                            style: const TextStyle(fontSize: 11),
                          ),
                        ),
                      const Spacer(),
                      PtiloStandaloneActionPill(
                        icon: Icons.view_sidebar_outlined,
                        label: _sidebarStyle.label,
                        onTap: () =>
                            setState(() => _sidebarStyle = _sidebarStyle.next),
                      ),
                      const SizedBox(width: 8),
                      PtiloStandaloneActionPill(
                        vectorIcon: PtiloVectorIconData.listView,
                        label: _controller.layoutMode.label,
                        onTap: _controller.cycleLayoutMode,
                        onLongPress: _showLayoutDensityPopover,
                      ),
                      const SizedBox(width: 8),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.search,
                        onTap: () => _onSelectTab(PtiloTab.search),
                      ),
                      const SizedBox(width: 8),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.refresh,
                        onTap: () => _controller.loadRecommendFeed(refresh: true),
                      ),
                      const SizedBox(width: 8),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.settings,
                        onTap: () => _onSelectTab(PtiloTab.settings),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final lens in PtiloMediaLens.values)
                        ChoiceChip(
                          label: Text(lens.label),
                          selected: _controller.mediaLens == lens,
                          onSelected: (_) => _controller.setMediaLens(lens),
                        ),
                      ActionChip(
                        avatar: const Icon(Icons.tune_rounded, size: 15),
                        label: Text(
                          '${_controller.cardInfoStyle.label} · ${_controller.cardAspectMode.label}',
                        ),
                        onPressed: _showLayoutDensityPopover,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          if (_controller.loadingRecommend && works.isEmpty)
            const SliverFillRemaining(
              hasScrollBody: false,
              child: Center(child: M3LoadingIndicator(size: 40)),
            )
          else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
            sliver: SliverToBoxAdapter(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final cols = computeAdaptiveColumnCount(
                    viewportWidth: constraints.maxWidth,
                    layoutMode: _controller.layoutMode,
                    densityOffset: _controller.densityOffset,
                  );
                  return Column(
                    children: [
                      PtiloMasonryGrid<PtiloArtworkItem>(
                        items: works,
                        columnCount: cols,
                        aspectRatioOf: (art) => computePtiloAspectRatio(
                          width: art.width,
                          height: art.height,
                          mode: _controller.layoutMode == PtiloFeedLayoutMode.grid
                              ? PtiloCardAspectMode.portrait
                              : _controller.cardAspectMode,
                        ),
                        extraHeightWeight:
                            _controller.cardInfoStyle ==
                                PtiloCardInfoStyle.below
                            ? 0.35
                            : 0.0,
                        itemBuilder: (context, art, _) =>
                            PtiloOverlayArtworkCard(
                              artwork: art,
                              client: _controller.client,
                              sourcePrefix: 'recommend',
                              bookmarkCue: _controller.bookmarkCue,
                              bookmarked: _controller.bookmarkedIds.contains(
                                art.id,
                              ),
                              isKept: _controller.keptIds.contains(
                                art.numericId,
                              ),
                              infoStyle: _controller.cardInfoStyle,
                              enableMultiCarousel:
                                  _controller.masonryMultiImageCarousel,
                              aspectRatio: computePtiloAspectRatio(
                                width: art.width,
                                height: art.height,
                                mode:
                                    _controller.layoutMode ==
                                        PtiloFeedLayoutMode.grid
                                    ? PtiloCardAspectMode.portrait
                                    : _controller.cardAspectMode,
                              ),
                              favoriteTags: _controller.favoriteTags,
                              blockedTags: _controller.mutedTags.toSet(),
                              onOpenDetail: () => _openDetail(art),
                              onOpenPage: (idx) => _openDetail(art, page: idx),
                              onToggleBookmark: () =>
                                  _controller.toggleBookmark(art),
                              onOpenArtist: () => _controller.openArtistBubble(
                                art.artistId,
                                art.artistName,
                              ),
                              onQuickDownload: () =>
                                  _controller.enqueueDownload(art),
                            ),
                      ),
                      if (_controller.recommendNextCursor != null) ...[
                        const SizedBox(height: 18),
                        FilledButton.tonal(
                          onPressed: _controller.loadingRecommend
                              ? null
                              : () => _controller.loadRecommendFeed(),
                          child: Text(
                            _controller.loadingRecommend
                                ? '正在加载更多...'
                                : '加载更多推荐作品',
                          ),
                        ),
                      ],
                    ],
                  );
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 桌面端「发现」书架工作区（1:1 对齐原版 `PtiloDiscoverShelfCards`）：
  /// 热度标签（真实趋势封面）+ 当前最热 + 本月收藏 + 最新作品 + 特辑 Pixivision。
  Widget _buildDesktopDiscoverFeed() {
    final scheme = Theme.of(context).colorScheme;
    final hotWorks = _controller.activeHotShelfList;
    final monthlyWorks = _controller.activeMonthlyShelfList;
    final newWorks = _controller.discoverNewItems;
    final liveTags = _controller.trendingTags;

    return M3RefreshIndicator(
      onRefresh: _controller.hydrateFromBackend,
      child: CustomScrollView(
        slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 14),
          sliver: SliverToBoxAdapter(
            child: Row(
              children: [
                Icon(Icons.spa_rounded, size: 18, color: scheme.primary),
                const SizedBox(width: 8),
                Text(
                  _activeTab.label,
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const Spacer(),
                PtiloStandaloneActionPill(
                  icon: Icons.view_sidebar_outlined,
                  label: _sidebarStyle.label,
                  onTap: () =>
                      setState(() => _sidebarStyle = _sidebarStyle.next),
                ),
                const SizedBox(width: 8),
                PtiloStandaloneActionPill(
                  vectorIcon: PtiloVectorIconData.listView,
                  label: '信息流',
                  onTap: () => _onSelectTab(PtiloTab.recommend),
                  onLongPress: _showLayoutDensityPopover,
                ),
                const SizedBox(width: 8),
                PtiloStandaloneIconSquare(
                  vectorIcon: PtiloVectorIconData.search,
                  onTap: () => _onSelectTab(PtiloTab.search),
                ),
                const SizedBox(width: 8),
                PtiloStandaloneIconSquare(
                  vectorIcon: PtiloVectorIconData.refresh,
                  onTap: _controller.hydrateFromBackend,
                ),
                const SizedBox(width: 8),
                PtiloStandaloneIconSquare(
                  key: const ValueKey('ptilo_desktop_settings_button'),
                  vectorIcon: PtiloVectorIconData.settings,
                  onTap: () => _onSelectTab(PtiloTab.settings),
                ),
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          sliver: SliverToBoxAdapter(
            child: PtiloDiscoverSectionCard(
              icon: Icons.local_offer_rounded,
              title: '热度标签',
              subtitle:
                  '${liveTags.isNotEmpty ? liveTags.length : _fallbackHotTags.length} 个精选热门标签',
              onActionTap: () => _onSelectTab(PtiloTab.search),
              child: SizedBox(
                height: 118,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: liveTags.isNotEmpty
                      ? liveTags.length
                      : _fallbackHotTags.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 14),
                  itemBuilder: (context, index) {
                    if (liveTags.isNotEmpty) {
                      final t = liveTags[index];
                      return GestureDetector(
                        onTap: () => _openTagSearch(t.tag),
                        child: PtiloHotTagClusterCard(
                          zh: t.displayName,
                          jp: '#${t.tag}',
                          color: _fallbackHotTags[index % 4].$3,
                          previewUrl: t.previewUrl,
                          client: _controller.client,
                        ),
                      );
                    }
                    final (zh, jp, color) = _fallbackHotTags[index];
                    return GestureDetector(
                      onTap: () => _openTagSearch(zh),
                      child: PtiloHotTagClusterCard(
                        zh: zh,
                        jp: jp,
                        color: color,
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 14)),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          sliver: SliverToBoxAdapter(
            child: PtiloDiscoverSectionCard(
              icon: Icons.favorite_rounded,
              title: '当前最热',
              subtitle: '实时被大量收藏的人气作品 · ${hotWorks.length} 张',
              onActionTap: () => _onSelectTab(PtiloTab.ranking),
              child: SizedBox(
                height: 230,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: hotWorks.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 12),
                  itemBuilder: (context, index) {
                    final art = hotWorks[index];
                    return SizedBox(
                      width: 178,
                      child: PtiloOverlayArtworkCard(
                        artwork: art,
                        client: _controller.client,
                        sourcePrefix: 'hot',
                        bookmarkCue: _controller.bookmarkCue,
                        bookmarked: _controller.bookmarkedIds.contains(art.id),
                        isKept: _controller.keptIds.contains(art.numericId),
                        favoriteTags: _controller.favoriteTags,
                        blockedTags: _controller.mutedTags.toSet(),
                        onOpenDetail: () => _openDetail(art),
                        onToggleBookmark: () => _controller.toggleBookmark(art),
                        onOpenArtist: () => _controller.openArtistBubble(
                          art.artistId,
                          art.artistName,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 14)),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          sliver: SliverToBoxAdapter(
            child: PtiloDiscoverSectionCard(
              icon: Icons.auto_awesome_rounded,
              title: '本月收藏',
              subtitle: '站长推荐 · 月度高质量精选 · ${monthlyWorks.length} 张',
              onActionTap: () {
                _controller.setActiveRanking(PtiloRankingDimension.month);
                _onSelectTab(PtiloTab.ranking);
              },
              child: SizedBox(
                height: 230,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: monthlyWorks.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 12),
                  itemBuilder: (context, index) {
                    final art = monthlyWorks[index];
                    return SizedBox(
                      width: 178,
                      child: PtiloOverlayArtworkCard(
                        artwork: art,
                        client: _controller.client,
                        sourcePrefix: 'monthly',
                        bookmarkCue: _controller.bookmarkCue,
                        bookmarked: _controller.bookmarkedIds.contains(art.id),
                        isKept: _controller.keptIds.contains(art.numericId),
                        favoriteTags: _controller.favoriteTags,
                        blockedTags: _controller.mutedTags.toSet(),
                        onOpenDetail: () => _openDetail(art),
                        onToggleBookmark: () => _controller.toggleBookmark(art),
                        onOpenArtist: () => _controller.openArtistBubble(
                          art.artistId,
                          art.artistName,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
        ),
        if (newWorks.isNotEmpty) ...[
          const SliverToBoxAdapter(child: SizedBox(height: 14)),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            sliver: SliverToBoxAdapter(
              child: PtiloDiscoverSectionCard(
                icon: Icons.bolt_rounded,
                title: '最新作品',
                subtitle: '全站实时投稿流 · ${newWorks.length} 张',
                onActionTap: () => _onSelectTab(PtiloTab.recommend),
                child: SizedBox(
                  height: 230,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: newWorks.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (context, index) {
                      final art = newWorks[index];
                      return SizedBox(
                        width: 178,
                        child: PtiloOverlayArtworkCard(
                          artwork: art,
                          client: _controller.client,
                          sourcePrefix: 'newest',
                          bookmarkCue: _controller.bookmarkCue,
                          bookmarked: _controller.bookmarkedIds.contains(
                            art.id,
                          ),
                          isKept: _controller.keptIds.contains(art.numericId),
                          favoriteTags: _controller.favoriteTags,
                          blockedTags: _controller.mutedTags.toSet(),
                          onOpenDetail: () => _openDetail(art),
                          onToggleBookmark: () =>
                              _controller.toggleBookmark(art),
                          onOpenArtist: () => _controller.openArtistBubble(
                            art.artistId,
                            art.artistName,
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
            ),
          ),
        ],
        if (_controller.spotlightArticles.isNotEmpty) ...[
          const SliverToBoxAdapter(child: SizedBox(height: 14)),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
            sliver: SliverToBoxAdapter(
              child: PtiloDiscoverSectionCard(
                icon: Icons.article_rounded,
                title: '特辑 Pixivision',
                subtitle: '${_controller.spotlightArticles.length} 篇插画精选特辑',
                child: SizedBox(
                  height: 206,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: _controller.spotlightArticles.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (context, index) {
                      final article = _controller.spotlightArticles[index];
                      return PtiloSpotlightArticleCard(
                        article: article,
                        client: _controller.client,
                        onTap: () => _openTagSearch(article.title),
                      );
                    },
                  ),
                ),
              ),
            ),
          ),
        ] else
          const SliverToBoxAdapter(child: SizedBox(height: 24)),
        ],
      ),
    );
  }

  void _selectMobileSegment(int index) {
    if (index != _mobileSegmentIndex) {
      setState(() => _mobileSegmentIndex = index);
    }
  }
}
