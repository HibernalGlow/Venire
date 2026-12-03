import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_library_and_following_views.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_ranking_and_search_views.dart';
import 'ptilo_settings_view.dart';
import 'ptilo_utility_views.dart' show PtiloDownloadsView, PtiloMeView, PtiloStatsView;
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';

const _hotTags = [
  ('原创', '#オリジナル', Color(0xFF47573D)),
  ('风景', '#風景', Color(0xFF1E5E63)),
  ('女孩子', '#女の子', Color(0xFF3E631D)),
  ('明日方舟', '#アークナイツ', Color(0xFF4F5D75)),
];

/// Ptilo 高保真 1:1 交互工作台（ADR-0011）：
/// - 后端 100% 接入 `PtiloCoreClient`（纯血 Kotlin / CMP 兼容核心）；
/// - 前端 1:1 复刻全部 11 个主导航 Tab、双端发现/推荐瀑布流、三态侧栏、嵌入气泡工作区、
///   原位收藏画师联体胶囊、零外滚便当详情与真实弹簧 `StackReviewEngine`。
class PtiloInteractiveWorkspace extends StatefulWidget {
  const PtiloInteractiveWorkspace({
    super.key,
    required this.dispatcher,
    this.client,
  });

  final CapabilityDispatcher dispatcher;
  final PtiloCoreClient? client;

  @override
  State<PtiloInteractiveWorkspace> createState() =>
      _PtiloInteractiveWorkspaceState();
}

class _PtiloInteractiveWorkspaceState extends State<PtiloInteractiveWorkspace> {
  late final PtiloWorkspaceController _controller;

  PtiloTab _activeTab = PtiloTab.discover;
  PtiloSidebarStyle _sidebarStyle = PtiloSidebarStyle.fushiExpressiveRail;
  bool _sidebarExpanded = true;
  int _mobileSegmentIndex = 0;
  PtiloArtworkItem? _selectedDetail;
  int _reviewIndex = 0;

  @override
  void initState() {
    super.initState();
    _controller = PtiloWorkspaceController(client: widget.client);
    _controller.hydrateFromBackend();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _handoffToRossiReader(
    PtiloArtworkItem art, {
    int page = 0,
  }) async {
    final res = await widget.dispatcher.dispatch(
      OpenMediaRequest(
        sourceId: 'ptilo',
        uri: 'ptilo://illust/${art.id}',
        title: art.title,
        initialPage: page,
      ),
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res.success
              ? '已通过跨模块契约移交 ${res.handledByModuleId} 阅读器无损打开「${art.title}」第 ${page + 1} 页'
              : '未装配阅读器模块：${res.errorMessage}',
        ),
      ),
    );
  }

  void _openTagSearch(String tag) {
    _controller.setSearchQuery(tag);
    _controller.bubbles.unfocusToMain();
    setState(() {
      _selectedDetail = null;
      _activeTab = PtiloTab.search;
    });
  }

  @override
  Widget build(BuildContext context) {
    return PtiloNavigationShell(
      activeTab: _activeTab,
      sidebarStyle: _sidebarStyle,
      sidebarExpanded: _sidebarExpanded,
      bubbleController: _controller.bubbles,
      onTabSelect: (tab) {
        _controller.bubbles.unfocusToMain();
        setState(() {
          _activeTab = tab;
          _selectedDetail = null;
        });
      },
      onToggleSidebarExpand: () =>
          setState(() => _sidebarExpanded = !_sidebarExpanded),
      onToggleSidebarStyle: () =>
          setState(() => _sidebarStyle = _sidebarStyle.next),
      onSelectBubble: (id) => _controller.bubbles.selectWorkspace(id),
      onDismissBubble: (id) => _controller.bubbles.dismissWorkspace(id),
      body: ListenableBuilder(
        listenable: Listenable.merge([_controller, _controller.bubbles]),
        builder: (context, _) {
          final isPhone = MediaQuery.sizeOf(context).width < 640;
          final baseContent = IndexedStack(
            index: _activeTab.index,
            children: [
              isPhone
                  ? _buildMobileRecommendFeed()
                  : _buildDesktopDiscoverFeed(),
              isPhone
                  ? _buildMobileRecommendFeed()
                  : _buildDesktopDiscoverFeed(),
              PtiloRankingView(
                controller: _controller,
                onOpenDetail: (art) => setState(() => _selectedDetail = art),
                onOpenArtist: _controller.openArtistBubble,
              ),
              PtiloFollowingView(
                controller: _controller,
                onOpenDetail: (art) => setState(() => _selectedDetail = art),
                onOpenArtist: _controller.openArtistBubble,
              ),
              PtiloSearchView(
                controller: _controller,
                onOpenDetail: (art) => setState(() => _selectedDetail = art),
              ),
              PtiloLibraryView(
                controller: _controller,
                onOpenDetail: (art) => setState(() => _selectedDetail = art),
              ),
              PtiloSpringStackReviewStage(
                artworks: PtiloWorkspaceController.catalog,
                currentIndex: _reviewIndex,
                onAdvanceIndex: (next) => setState(() => _reviewIndex = next),
              ),
              PtiloStatsView(controller: _controller),
              PtiloMeView(controller: _controller),
              PtiloDownloadsView(controller: _controller),
              PtiloSettingsView(
                controller: _controller,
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
            activeView = _buildBubbleWorkspaceHost();
            viewKey = 'bubble:${_controller.bubbles.selectedWorkspaceId}';
          } else if (_selectedDetail != null) {
            activeView = _buildBentoDetailView(_selectedDetail!);
            viewKey = 'detail:${_selectedDetail!.id}';
          } else {
            activeView = baseContent;
            viewKey = 'main';
          }

          return AnimatedSwitcher(
            duration: VenireMotion.defaultEffects,
            switchInCurve: VenireMotion.standardSpatialCurve,
            switchOutCurve: Curves.easeOut,
            child: KeyedSubtree(key: ValueKey(viewKey), child: activeView),
          );
        },
      ),
    );
  }

  Widget _buildDesktopDiscoverFeed() {
    final scheme = Theme.of(context).colorScheme;
    final works = _controller.visibleFeedArtworks;
    return CustomScrollView(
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
                  onTap: () {},
                ),
                const SizedBox(width: 8),
                PtiloStandaloneIconSquare(
                  vectorIcon: PtiloVectorIconData.search,
                  onTap: () => setState(() => _activeTab = PtiloTab.search),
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
                  onTap: () => setState(() => _activeTab = PtiloTab.settings),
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
              subtitle: '4 个精选热门标签',
              child: SizedBox(
                height: 118,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: _hotTags.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 14),
                  itemBuilder: (context, index) {
                    final (zh, jp, color) = _hotTags[index];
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
              subtitle: '实时被大量收藏的人气作品 · ${works.length} 张',
              child: SizedBox(
                height: 230,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: works.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 12),
                  itemBuilder: (context, index) {
                    final art = works[index];
                    return SizedBox(
                      width: 178,
                      child: PtiloOverlayArtworkCard(
                        artwork: art,
                        sourcePrefix: 'hot',
                        bookmarkCue: _controller.bookmarkCue,
                        bookmarked: _controller.bookmarkedIds.contains(art.id),
                        favoriteTags: _controller.favoriteTags,
                        blockedTags: _controller.mutedTags.toSet(),
                        onOpenDetail: () =>
                            setState(() => _selectedDetail = art),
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
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          sliver: SliverToBoxAdapter(
            child: PtiloDiscoverSectionCard(
              icon: Icons.auto_awesome_rounded,
              title: '本月收藏',
              subtitle: '站长推荐 · 月度高质量精选 · ${works.length} 张',
              child: SizedBox(
                height: 230,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: works.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 12),
                  itemBuilder: (context, index) {
                    final art = works[works.length - 1 - index];
                    return SizedBox(
                      width: 178,
                      child: PtiloOverlayArtworkCard(
                        artwork: art,
                        sourcePrefix: 'monthly',
                        bookmarkCue: _controller.bookmarkCue,
                        bookmarked: _controller.bookmarkedIds.contains(art.id),
                        favoriteTags: _controller.favoriteTags,
                        blockedTags: _controller.mutedTags.toSet(),
                        onOpenDetail: () =>
                            setState(() => _selectedDetail = art),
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
      ],
    );
  }

  Widget _buildMobileRecommendFeed() {
    final scheme = Theme.of(context).colorScheme;
    final works = _controller.visibleFeedArtworks;
    return CustomScrollView(
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: scheme.primaryContainer,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      alignment: Alignment.center,
                      child: PtiloVectorIcon(
                        PtiloVectorIconData.icLauncherMonochrome,
                        size: 20,
                        color: scheme.onPrimaryContainer,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Ptilo',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const Spacer(),
                    PtiloStandaloneIconSquare(
                      vectorIcon: PtiloVectorIconData.backup,
                      size: 34,
                      onTap: _controller.triggerCloudSync,
                    ),
                    const SizedBox(width: 6),
                    PtiloStandaloneIconSquare(
                      vectorIcon: PtiloVectorIconData.settings,
                      size: 34,
                      onTap: () =>
                          setState(() => _activeTab = PtiloTab.settings),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: PtiloConnectedSegmentTab(
                        label: '推荐内容',
                        vectorIcon: PtiloVectorIconData.recommend,
                        selected: _mobileSegmentIndex == 0,
                        isLeft: true,
                        onTap: () => setState(() => _mobileSegmentIndex = 0),
                      ),
                    ),
                    const SizedBox(width: 3),
                    Expanded(
                      child: PtiloConnectedSegmentTab(
                        label: '热门标签',
                        vectorIcon: PtiloVectorIconData.label,
                        selected: _mobileSegmentIndex == 1,
                        isLeft: false,
                        onTap: () => setState(() => _mobileSegmentIndex = 1),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    PtiloStandaloneIconSquare(
                      vectorIcon: PtiloVectorIconData.listView,
                      size: 34,
                      onTap: () {},
                    ),
                    const SizedBox(width: 6),
                    PtiloStandaloneIconSquare(
                      vectorIcon: PtiloVectorIconData.gridView,
                      size: 34,
                      onTap: () {},
                    ),
                    const SizedBox(width: 6),
                    PtiloStandaloneIconSquare(
                      vectorIcon: PtiloVectorIconData.play,
                      size: 34,
                      onTap: () =>
                          setState(() => _activeTab = PtiloTab.quickReview),
                    ),
                    const SizedBox(width: 6),
                    PtiloStandaloneIconSquare(
                      vectorIcon: PtiloVectorIconData.r18Badge,
                      size: 34,
                      onTap: () =>
                          setState(() => _activeTab = PtiloTab.ranking),
                    ),
                    const SizedBox(width: 6),
                    PtiloStandaloneIconSquare(
                      vectorIcon: PtiloVectorIconData.refresh,
                      size: 34,
                      onTap: _controller.hydrateFromBackend,
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: scheme.primary,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      '今日排行榜',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const Spacer(),
                    GestureDetector(
                      onTap: () =>
                          setState(() => _activeTab = PtiloTab.ranking),
                      child: Text(
                        '查看更多 >',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.primary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                SizedBox(
                  height: 146,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: works.length.clamp(0, 3),
                    separatorBuilder: (_, _) => const SizedBox(width: 10),
                    itemBuilder: (context, index) {
                      final art = works[index];
                      return PtiloMobileRankMiniCard(
                        rank: index + 1,
                        artwork: art,
                        onTap: () => setState(() => _selectedDetail = art),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(14, 6, 14, 88),
          sliver: SliverGrid(
            delegate: SliverChildBuilderDelegate((context, index) {
              final art = works[index];
              return PtiloOverlayArtworkCard(
                artwork: art,
                sourcePrefix: 'mobile',
                bookmarkCue: _controller.bookmarkCue,
                bookmarked: _controller.bookmarkedIds.contains(art.id),
                favoriteTags: _controller.favoriteTags,
                blockedTags: _controller.mutedTags.toSet(),
                onOpenDetail: () => setState(() => _selectedDetail = art),
                onToggleBookmark: () => _controller.toggleBookmark(art),
                onOpenArtist: () =>
                    _controller.openArtistBubble(art.artistId, art.artistName),
              );
            }, childCount: works.length),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 0.68,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildBentoDetailView(PtiloArtworkItem art) {
    final scheme = Theme.of(context).colorScheme;
    final isKept = _controller.keptIds.contains(art.numericId);
    final isWatchLater = _controller.watchLaterItems.any(
      (e) => e.workId == art.numericId,
    );

    return LayoutBuilder(
      builder: (context, constraints) {
        final plan = computeDetailResponsivePlan(
          availableWidthDp: constraints.maxWidth,
          availableHeightDp: constraints.maxHeight,
          imageAspectRatio: art.aspectRatio,
          isPhone: constraints.maxWidth < 640,
          isMultiPage: art.pageCount > 1,
        );

        final mediaCard = Stack(
          children: [
            CenteredMediaCarousel(
              pageCount: art.pageCount,
              onPageTap: (idx) => _handoffToRossiReader(art, page: idx),
              pageBuilder: (context, index, active) => Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      art.topColor.withValues(alpha: active ? 0.85 : 0.45),
                      art.bottomColor.withValues(alpha: active ? 0.92 : 0.55),
                    ],
                  ),
                ),
                alignment: Alignment.center,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.image_outlined,
                      size: 52,
                      color: Colors.white70,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      '${art.displayTitle(_controller.translationStyle, _controller.translationEnabled)}  (${index + 1}/${art.pageCount})',
                      textAlign: TextAlign.center,
                      style: Theme.of(
                        context,
                      ).textTheme.titleMedium?.copyWith(color: Colors.white),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${plan.mode.name} · ${context.venireTokens.styleId}',
                      style: Theme.of(
                        context,
                      ).textTheme.labelMedium?.copyWith(color: Colors.white70),
                    ),
                    const SizedBox(height: 14),
                    FilledButton.icon(
                      onPressed: () => _handoffToRossiReader(art, page: index),
                      icon: const Icon(Icons.menu_book_rounded, size: 18),
                      label: const Text('移交 Rossi 阅读器全屏无损看图'),
                    ),
                  ],
                ),
              ),
            ),
            DanmakuOverlay(
              enabledSources: _controller.danmakuSources,
              entries: [
                const DanmakuEntry(
                  text: '光影层次太绝了！',
                  source: DanmakuSource.comments,
                ),
                for (final tag in art.tags.take(2))
                  DanmakuEntry(text: '#$tag', source: DanmakuSource.tags),
                DanmakuEntry(
                  text: '${art.artistName} 近期高产',
                  source: DanmakuSource.artistWorks,
                ),
              ],
            ),
          ],
        );

        final bentoInfo = Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              child: ListTile(
                title: PtiloArtistIdentityRow(
                  authorName: art.displayArtist(
                    _controller.translationStyle,
                    _controller.translationEnabled,
                  ),
                  status: art.artistStatus,
                  onTap: () =>
                      _controller.openArtistBubble(art.artistId, art.artistName),
                ),
                subtitle: Text('ID ${art.id} · ${art.pageCount} 页'),
                trailing: FilledButton.tonal(
                  onPressed: () =>
                      _controller.openArtistBubble(art.artistId, art.artistName),
                  child: const Text('打开气泡'),
                ),
              ),
            ),
            const SizedBox(height: 8),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(10),
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    FilledButton.tonalIcon(
                      onPressed: () => _controller.toggleKeep(art),
                      icon: Icon(
                        isKept
                            ? Icons.bookmark_added_rounded
                            : Icons.bookmark_add_outlined,
                        size: 16,
                      ),
                      label: Text(isKept ? '已留存 Keep' : '留存 Keep'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => _controller.toggleWatchLater(art),
                      icon: Icon(
                        isWatchLater
                            ? Icons.watch_later_rounded
                            : Icons.watch_later_outlined,
                        size: 16,
                      ),
                      label: Text(isWatchLater ? '已加稍后再看' : '稍后再看'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => _controller.enqueueDownload(art),
                      icon: const Icon(Icons.download_rounded, size: 16),
                      label: const Text('下载'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final tag in classifyAndSortCardTags(
                      tags: art.tags,
                      favoriteTags: _controller.favoriteTags,
                      blockedTags: _controller.mutedTags.toSet(),
                    ))
                      PtiloTagPill(tag: tag),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final src in DanmakuSource.values)
                      FilterChip(
                        label: Text('弹幕·${src.label}'),
                        selected: _controller.danmakuSources.contains(src),
                        selectedColor: scheme.secondaryContainer,
                        onSelected: (selected) =>
                            _controller.toggleDanmakuSource(src, selected),
                      ),
                  ],
                ),
              ),
            ),
          ],
        );

        return Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Row(
                children: [
                  IconButton.filledTonal(
                    onPressed: () => setState(() => _selectedDetail = null),
                    icon: const Icon(Icons.arrow_back_rounded),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      '便当详情（居中轮播 + 弹幕 + 零外滚求解）',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Expanded(
                child: plan.mode == DetailResponsiveMode.splitHorizontal
                    ? Row(
                        children: [
                          Expanded(child: mediaCard),
                          const SizedBox(width: 12),
                          SizedBox(
                            width: plan.sideMetaWidthDp,
                            child: SingleChildScrollView(child: bentoInfo),
                          ),
                        ],
                      )
                    : Column(
                        children: [
                          Expanded(child: mediaCard),
                          const SizedBox(height: 12),
                          bentoInfo,
                        ],
                      ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildBubbleWorkspaceHost() {
    final activeId = _controller.bubbles.selectedWorkspaceId;
    final current = _controller.bubbles.workspaces.firstWhere(
      (w) => w.workspaceId == activeId,
      orElse: () => _controller.bubbles.workspaces.first,
    );
    final isFollowed = _controller.followedArtistIds.contains(
      current.workspaceId,
    );
    final artistWorks = PtiloWorkspaceController.catalog
        .where((a) => a.artistId == current.workspaceId)
        .toList(growable: false);

    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              IconButton.filledTonal(
                onPressed: _controller.bubbles.popOneLevel,
                tooltip: '逐级回退上一层气泡',
                icon: const Icon(Icons.arrow_back_rounded),
              ),
              const SizedBox(width: 12),
              Text(
                current.displayTitle,
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(width: 8),
              Chip(label: Text(current.subtitle)),
              const Spacer(),
              FilledButton.tonal(
                onPressed: () =>
                    _controller.toggleFollowArtist(current.workspaceId),
                child: Text(isFollowed ? '已关注' : '关注画师'),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Expanded(
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '气泡工作区「${current.displayTitle}」保活运行中 · 回退栈深度：${_controller.bubbles.focusStack.length}',
                    ),
                    const SizedBox(height: 12),
                    for (final art in artistWorks)
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(art.title),
                        subtitle: Text(
                          '${art.pageCount}P · ${art.bookmarkCount} 收藏',
                        ),
                        trailing: TextButton(
                          onPressed: () {
                            _controller.bubbles.unfocusToMain();
                            setState(() => _selectedDetail = art);
                          },
                          child: const Text('打开详情'),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
