import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';

/// 发现页子频道枚举（1:1 对齐原版 `DiscoverChannel`：`04_discover_channel.png`）。
enum PtiloDiscoverChannel {
  recommend('为你推荐'),
  ranking('排行榜'),
  following('关注动态'),
  latest('最新作品');

  const PtiloDiscoverChannel(this.label);
  final String label;
}

/// 发现页榜单子维度（1:1 对齐原版 `04_discover_channel.png`）。
enum PtiloDiscoverRankingPeriod {
  day('今日榜', PtiloRankingDimension.day),
  week('本周榜', PtiloRankingDimension.week),
  month('本月榜', PtiloRankingDimension.month),
  original('原创榜', PtiloRankingDimension.weekOriginal),
  rookie('新人榜', PtiloRankingDimension.weekRookie);

  const PtiloDiscoverRankingPeriod(this.label, this.dimension);
  final String label;
  final PtiloRankingDimension dimension;
}

final List<(String, String, Color)> _discoverFallbackHotTags = [
  (t.ptilo.original, '#オリジナル', const Color(0xFF47573D)),
  (t.ptilo.landscape_2, t.ptilo.landscape, const Color(0xFF1E5E63)),
  (t.ptilo.girls_2, t.ptilo.girls, const Color(0xFF3E631D)),
  (t.ptilo.arknights, '#アークナイツ', const Color(0xFF4F5D75)),
];

/// 1:1 复刻原版 `PtiloDiscoverShelfPage.kt`（`01_shell_discover`）+
/// `DiscoverPage` 子频道视图（`04_discover_channel.png`）。
class PtiloDiscoverView extends StatefulWidget {
  const PtiloDiscoverView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    required this.onOpenArtist,
    required this.onOpenTagSearch,
    required this.onOpenRecommend,
    required this.onOpenRanking,
    required this.onOpenSearch,
    required this.onOpenQuickReview,
    required this.onOpenSettings,
    required this.onOpenLayoutPopover,
    this.onSync,
    this.desktopMoreMenu,
    this.initialSubChannel,
    this.settingsStore,
  });

  final PtiloWorkspaceController controller;
  final void Function(PtiloArtworkItem art, {int page}) onOpenDetail;
  final void Function(String artistId, String artistName) onOpenArtist;
  final ValueChanged<String> onOpenTagSearch;
  final VoidCallback onOpenRecommend;
  final VoidCallback onOpenRanking;
  final VoidCallback onOpenSearch;
  final VoidCallback onOpenQuickReview;
  final VoidCallback onOpenSettings;
  final VoidCallback onOpenLayoutPopover;
  final VoidCallback? onSync;
  final Widget? desktopMoreMenu;
  final PtiloDiscoverChannel? initialSubChannel;
  final PtiloSettingsStore? settingsStore;

  @override
  State<PtiloDiscoverView> createState() => _PtiloDiscoverViewState();
}

class _PtiloDiscoverViewState extends State<PtiloDiscoverView> {
  static const List<String> _kDefaultModuleOrder = [
    'hot_tags',
    'hottest',
    'monthly',
    'latest',
    'pixivision',
  ];

  PtiloDiscoverChannel? _subChannel;
  PtiloDiscoverRankingPeriod _rankingPeriod = PtiloDiscoverRankingPeriod.day;
  bool _isReordering = false;
  List<String> _moduleOrder = List<String>.of(_kDefaultModuleOrder);

  @override
  void initState() {
    super.initState();
    _subChannel = widget.initialSubChannel;
    _moduleOrder = _loadSavedModuleOrder();
  }

  List<String> _loadSavedModuleOrder() {
    final raw = widget.settingsStore?.stringValue(
      'discover.shelfModuleOrder',
      '',
    );
    if (raw != null && raw.trim().isNotEmpty) {
      try {
        final decoded = jsonDecode(raw);
        if (decoded is List) {
          final parsed = <String>[];
          for (final id in decoded.whereType<String>()) {
            if (_kDefaultModuleOrder.contains(id) && !parsed.contains(id)) {
              parsed.add(id);
            }
          }
          for (final id in _kDefaultModuleOrder) {
            if (!parsed.contains(id)) parsed.add(id);
          }
          if (parsed.isNotEmpty) return parsed;
        }
      } catch (_) {}
    }
    return List<String>.of(_kDefaultModuleOrder);
  }

  void _persistModuleOrder() {
    widget.settingsStore?.setValue(
      'discover.shelfModuleOrder',
      jsonEncode(_moduleOrder),
    );
  }

  void _moveModule(int index, int targetIndex) {
    if (index < 0 ||
        index >= _moduleOrder.length ||
        targetIndex < 0 ||
        targetIndex >= _moduleOrder.length ||
        index == targetIndex) {
      return;
    }
    setState(() {
      final item = _moduleOrder.removeAt(index);
      _moduleOrder.insert(targetIndex, item);
    });
    _persistModuleOrder();
  }

  @override
  Widget build(BuildContext context) {
    final Widget page = _subChannel != null
        ? KeyedSubtree(
            key: ValueKey('discover_sub_${_subChannel!.name}'),
            child: _buildSubChannelView(context),
          )
        : KeyedSubtree(
            key: const ValueKey('discover_shelf_home'),
            child: _buildShelfHomeView(context),
          );
    return VenireStateSwitcher(expand: true, child: page);
  }

  Widget _buildShelfHomeView(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final isCompact = MediaQuery.sizeOf(context).width < 600;
    final horizontalPad = isCompact ? 14.0 : 20.0;
    final hotWorks = c.activeHotShelfList;
    final monthlyWorks = c.activeMonthlyShelfList;
    final newWorks = c.discoverNewItems;
    final liveTags = c.trendingTags;

    Widget buildMobileBrandBar() => Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          const PtiloBrandLogo(size: 30),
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
            size: kPtiloTopBarActionSize,
            onTap: widget.onSync ?? c.triggerCloudSync,
          ),
          const SizedBox(width: 6),
          PtiloStandaloneIconSquare(
            key: const ValueKey('ptilo_mobile_settings_button'),
            vectorIcon: PtiloVectorIconData.settings,
            size: kPtiloTopBarActionSize,
            onTap: widget.onOpenSettings,
          ),
        ],
      ),
    );

    Widget buildModule(String id) {
      switch (id) {
        case 'hot_tags':
          return PtiloDiscoverSectionCard(
            icon: Icons.local_offer_rounded,
            title: t.ptilo.trending_tags,
            subtitle: t.ptilo
                .livetags_isnotempty_livetags_length_fallbackhottags_length_featured_hot_tags(
                  ph1: liveTags.isNotEmpty
                      ? liveTags.length
                      : _discoverFallbackHotTags.length,
                ),
            onActionTap: widget.onOpenSearch,
            child: SizedBox(
              height: 118,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: liveTags.isNotEmpty
                    ? liveTags.length
                    : _discoverFallbackHotTags.length,
                separatorBuilder: (_, _) => const SizedBox(width: 14),
                itemBuilder: (context, index) {
                  if (liveTags.isNotEmpty) {
                    final tag = liveTags[index];
                    return GestureDetector(
                      onTap: () => widget.onOpenTagSearch(tag.tag),
                      child: PtiloHotTagClusterCard(
                        zh: tag.displayName,
                        jp: '#${tag.tag}',
                        color: _discoverFallbackHotTags[index % 4].$3,
                        previewUrl: tag.previewUrl,
                        client: c.client,
                      ),
                    );
                  }
                  final (zh, jp, color) = _discoverFallbackHotTags[index];
                  return GestureDetector(
                    onTap: () => widget.onOpenTagSearch(zh),
                    child: PtiloHotTagClusterCard(
                      zh: zh,
                      jp: jp,
                      color: color,
                    ),
                  );
                },
              ),
            ),
          );
        case 'hottest':
          return PtiloDiscoverSectionCard(
            icon: Icons.favorite_rounded,
            title: t.ptilo.hottest_now,
            subtitle: t.ptilo
                .trending_artworks_bookmarked_in_real_time_hotworks_length(
                  ph1: hotWorks.length,
                ),
            onActionTap: () {
              setState(() {
                _rankingPeriod = PtiloDiscoverRankingPeriod.day;
                _subChannel = PtiloDiscoverChannel.ranking;
              });
              c.setActiveRanking(PtiloRankingDimension.day);
            },
            child: _DiscoverHorizontalShelfList(
              items: hotWorks,
              sourcePrefix: 'hot',
              isCompact: isCompact,
              controller: c,
              onOpenDetail: (art) => widget.onOpenDetail(art),
              onOpenArtist: widget.onOpenArtist,
            ),
          );
        case 'monthly':
          return PtiloDiscoverSectionCard(
            icon: Icons.auto_awesome_rounded,
            title: t.ptilo.most_bookmarked_this_month,
            subtitle: t.ptilo
                .curator_picks_monthly_high_quality_selection_monthlyworks_length(
                  ph1: monthlyWorks.length,
                ),
            onActionTap: () {
              setState(() {
                _rankingPeriod = PtiloDiscoverRankingPeriod.month;
                _subChannel = PtiloDiscoverChannel.ranking;
              });
              c.setActiveRanking(PtiloRankingDimension.month);
            },
            child: _DiscoverHorizontalShelfList(
              items: monthlyWorks,
              sourcePrefix: 'monthly',
              isCompact: isCompact,
              controller: c,
              onOpenDetail: (art) => widget.onOpenDetail(art),
              onOpenArtist: widget.onOpenArtist,
            ),
          );
        case 'latest':
          if (newWorks.isEmpty) return const SizedBox.shrink();
          return PtiloDiscoverSectionCard(
            icon: Icons.bolt_rounded,
            title: t.ptilo.latest_artworks,
            subtitle: t.ptilo
                .site_wide_realtime_submission_feed_newworks_length(
                  ph1: newWorks.length,
                ),
            onActionTap: () =>
                setState(() => _subChannel = PtiloDiscoverChannel.latest),
            child: _DiscoverHorizontalShelfList(
              items: newWorks,
              sourcePrefix: 'newest',
              isCompact: isCompact,
              controller: c,
              onOpenDetail: (art) => widget.onOpenDetail(art),
              onOpenArtist: widget.onOpenArtist,
            ),
          );
        case 'pixivision':
          if (c.spotlightArticles.isEmpty) return const SizedBox.shrink();
          return PtiloDiscoverSectionCard(
            icon: Icons.article_rounded,
            title: t.ptilo.special_pixivision,
            subtitle: t.ptilo
                .controller_spotlightarticles_length_featured_illustration_specials(
                  ph1: c.spotlightArticles.length,
                ),
            child: SizedBox(
              height: 206,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: c.spotlightArticles.length,
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (context, index) {
                  final article = c.spotlightArticles[index];
                  return PtiloSpotlightArticleCard(
                    article: article,
                    client: c.client,
                    onTap: () => widget.onOpenTagSearch(article.title),
                  );
                },
              ),
            ),
          );
        default:
          return const SizedBox.shrink();
      }
    }

    return M3RefreshIndicator(
      onRefresh: c.hydrateFromBackend,
      child: CustomScrollView(
        key: const ValueKey('ptilo_discover_page'),
        slivers: [
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              horizontalPad,
              isCompact ? 10 : 20,
              horizontalPad,
              14,
            ),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (isCompact) buildMobileBrandBar(),
                  Row(
                    children: [
                      M3EShapeContainer(
                        kind: M3EShapeKind.clover4Leaf,
                        width: 10,
                        height: 10,
                        color: scheme.primary,
                        child: const SizedBox.shrink(),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        PtiloTab.discover.label,
                        style: Theme.of(context).textTheme.headlineSmall
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      const Spacer(),
                      if (isCompact)
                        PtiloStandaloneIconSquare(
                          vectorIcon: PtiloVectorIconData.listView,
                          onTap: () => setState(
                            () => _subChannel = PtiloDiscoverChannel.recommend,
                          ),
                          onLongPress: widget.onOpenLayoutPopover,
                        )
                      else
                        PtiloStandaloneActionPill(
                          vectorIcon: PtiloVectorIconData.listView,
                          label: t.ptilo.feed,
                          onTap: () => setState(
                            () => _subChannel = PtiloDiscoverChannel.recommend,
                          ),
                          onLongPress: widget.onOpenLayoutPopover,
                        ),
                      SizedBox(width: isCompact ? 6 : 8),
                      Tooltip(
                        message: '编辑模块排序',
                        child: Material(
                          key: const ValueKey('ptilo_discover_reorder_btn'),
                          color: _isReordering
                              ? scheme.primaryContainer
                              : scheme.surfaceContainerHigh,
                          borderRadius: BorderRadius.circular(14),
                          clipBehavior: Clip.antiAlias,
                          child: InkWell(
                            onTap: () =>
                                setState(() => _isReordering = !_isReordering),
                            child: SizedBox(
                              width: kPtiloActionButtonSize,
                              height: kPtiloActionButtonSize,
                              child: Icon(
                                _isReordering
                                    ? Icons.check_rounded
                                    : Icons.edit_outlined,
                                size: kPtiloActionIconSize,
                                color: _isReordering
                                    ? scheme.onPrimaryContainer
                                    : scheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                        ),
                      ),
                      SizedBox(width: isCompact ? 6 : 8),
                      PtiloStandaloneIconSquare(
                        key: const ValueKey('ptilo_discover_search_button'),
                        vectorIcon: PtiloVectorIconData.search,
                        onTap: widget.onOpenSearch,
                      ),
                      SizedBox(width: isCompact ? 6 : 8),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.refresh,
                        onTap: c.hydrateFromBackend,
                      ),
                      if (!isCompact) ...[
                        const SizedBox(width: 8),
                        PtiloStandaloneIconSquare(
                          key: const ValueKey('ptilo_desktop_settings_button'),
                          vectorIcon: PtiloVectorIconData.settings,
                          onTap: widget.onOpenSettings,
                        ),
                      ],
                      if (widget.desktopMoreMenu != null && !isCompact) ...[
                        const SizedBox(width: 8),
                        widget.desktopMoreMenu!,
                      ],
                    ],
                  ),
                  if (_isReordering) ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: scheme.secondaryContainer.withValues(alpha: 0.65),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.reorder_rounded,
                            size: 16,
                            color: scheme.onSecondaryContainer,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              '模块排序模式（可上移或恢复默认顺序）',
                              style: Theme.of(context).textTheme.labelMedium
                                  ?.copyWith(color: scheme.onSecondaryContainer),
                            ),
                          ),
                          TextButton(
                            key: const ValueKey('ptilo_discover_reorder_reset'),
                            onPressed: () {
                              setState(() {
                                _moduleOrder = List<String>.of(_kDefaultModuleOrder);
                              });
                              _persistModuleOrder();
                            },
                            child: const Text('重置默认'),
                          ),
                          FilledButton.tonal(
                            key: const ValueKey('ptilo_discover_reorder_done'),
                            onPressed: () {
                              _persistModuleOrder();
                              setState(() => _isReordering = false);
                            },
                            child: const Text('完成'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          for (var i = 0; i < _moduleOrder.length; i++) ...[
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                horizontalPad,
                0,
                horizontalPad,
                i == _moduleOrder.length - 1 ? (isCompact ? 96 : 24) : 14,
              ),
              sliver: SliverToBoxAdapter(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_isReordering)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 4),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            TextButton.icon(
                              key: ValueKey('discover_pin_${_moduleOrder[i]}'),
                              onPressed: i == 0 ? null : () => _moveModule(i, 0),
                              icon: const Icon(
                                Icons.vertical_align_top_rounded,
                                size: 15,
                              ),
                              label: const Text('置顶'),
                            ),
                            IconButton(
                              key: ValueKey('discover_up_${_moduleOrder[i]}'),
                              visualDensity: VisualDensity.compact,
                              tooltip: '上移',
                              onPressed:
                                  i == 0 ? null : () => _moveModule(i, i - 1),
                              icon: const Icon(
                                Icons.arrow_upward_rounded,
                                size: 16,
                              ),
                            ),
                            IconButton(
                              key: ValueKey('discover_down_${_moduleOrder[i]}'),
                              visualDensity: VisualDensity.compact,
                              tooltip: '下移',
                              onPressed: i == _moduleOrder.length - 1
                                  ? null
                                  : () => _moveModule(i, i + 1),
                              icon: const Icon(
                                Icons.arrow_downward_rounded,
                                size: 16,
                              ),
                            ),
                          ],
                        ),
                      ),
                    buildModule(_moduleOrder[i]),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildSubChannelView(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final isCompact = MediaQuery.sizeOf(context).width < 600;
    final horizontalPad = isCompact ? 14.0 : 20.0;
    final channel = _subChannel!;
    final items = switch (channel) {
      PtiloDiscoverChannel.recommend => c.visibleFeedArtworks,
      PtiloDiscoverChannel.ranking => c.rankingItems.isNotEmpty
          ? c.rankingItems
          : (_rankingPeriod == PtiloDiscoverRankingPeriod.month
              ? c.activeMonthlyShelfList
              : c.activeHotShelfList),
      PtiloDiscoverChannel.following => c.activeFollowingList.isNotEmpty
          ? c.activeFollowingList
          : c.visibleFeedArtworks,
      PtiloDiscoverChannel.latest => c.discoverNewItems.isNotEmpty
          ? c.discoverNewItems
          : c.visibleFeedArtworks,
    };

    return CustomScrollView(
      key: const ValueKey('ptilo_discover_subchannel_page'),
      slivers: [
        SliverPadding(
          padding: EdgeInsets.fromLTRB(
            horizontalPad,
            isCompact ? 10 : 16,
            horizontalPad,
            12,
          ),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (isCompact) ...[
                  Row(
                    children: [
                      const PtiloBrandLogo(size: 30),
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
                        size: kPtiloTopBarActionSize,
                        onTap: widget.onSync ?? c.triggerCloudSync,
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.settings,
                        size: kPtiloTopBarActionSize,
                        onTap: widget.onOpenSettings,
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],
                LayoutBuilder(
                  builder: (context, constraints) {
                    final channelTabs = SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          IconButton.filledTonal(
                            key: const ValueKey(
                              'ptilo_discover_subchannel_back',
                            ),
                            style: IconButton.styleFrom(
                              fixedSize: const Size.square(
                                kPtiloConnectedTabHeight,
                              ),
                              padding: EdgeInsets.zero,
                            ),
                            onPressed: () =>
                                setState(() => _subChannel = null),
                            icon: const Icon(
                              Icons.arrow_back_rounded,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 8),
                          ptiloConnectedTabScope(
                            context,
                            child: M3EButtonGroup(
                              key: const ValueKey(
                                'ptilo_discover_channel_tabs',
                              ),
                              type: M3EButtonGroupType.connected,
                              size: ptiloConnectedTabSize,
                              style: M3EButtonStyle.tonal,
                              selectedIndex: channel.index,
                              selectionRequired: true,
                              onSelectedIndexChanged: (idx) {
                                if (idx == null) return;
                                final next = PtiloDiscoverChannel.values[idx];
                                setState(() => _subChannel = next);
                                if (next == PtiloDiscoverChannel.ranking) {
                                  c.setActiveRanking(_rankingPeriod.dimension);
                                }
                              },
                              actions: [
                                for (final ch in PtiloDiscoverChannel.values)
                                  M3EButtonGroupAction(label: Text(ch.label)),
                              ],
                            ),
                          ),
                        ],
                      ),
                    );

                    final trailingItems = [
                      ptiloConnectedTabScope(
                        context,
                        child: M3EButtonGroup(
                          key: const ValueKey(
                            'ptilo_discover_media_lens_group',
                          ),
                          type: M3EButtonGroupType.connected,
                          size: ptiloConnectedTabSize,
                          style: M3EButtonStyle.tonal,
                          selectedIndex: switch (c.mediaLens) {
                            PtiloMediaLens.all => 0,
                            PtiloMediaLens.novel => 2,
                            _ => 1,
                          },
                          selectionRequired: true,
                          onSelectedIndexChanged: (idx) {
                            if (idx == null) return;
                            c.setMediaLens(switch (idx) {
                              1 => PtiloMediaLens.illust,
                              2 => PtiloMediaLens.novel,
                              _ => PtiloMediaLens.all,
                            });
                          },
                          actions: [
                            M3EButtonGroupAction(
                              icon: const Icon(Icons.apps_rounded, size: 16),
                              label: Text(t.ptilo.all),
                            ),
                            M3EButtonGroupAction(
                              icon: const Icon(Icons.image_rounded, size: 16),
                              label: Text(t.ptilo.illustrations_manga),
                            ),
                            M3EButtonGroupAction(
                              icon: const Icon(
                                Icons.menu_book_rounded,
                                size: 16,
                              ),
                              label: Text(t.ptilo.novel),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.play,
                        size: kPtiloConnectedTabHeight,
                        onTap: widget.onOpenQuickReview,
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: c.layoutMode == PtiloFeedLayoutMode.grid
                            ? PtiloVectorIconData.gridView
                            : PtiloVectorIconData.listView,
                        onTap: c.cycleLayoutMode,
                      ),
                      const SizedBox(width: 6),
                      PtiloStandaloneIconSquare(
                        vectorIcon: PtiloVectorIconData.refresh,
                        size: kPtiloConnectedTabHeight,
                        onTap: () => switch (channel) {
                          PtiloDiscoverChannel.ranking => c.loadRankingFeed(
                            _rankingPeriod.dimension,
                            refresh: true,
                          ),
                          PtiloDiscoverChannel.recommend =>
                            c.loadRecommendFeed(refresh: true),
                          PtiloDiscoverChannel.following =>
                            c.loadFollowingFeed(refresh: true),
                          PtiloDiscoverChannel.latest => c.hydrateFromBackend(),
                        },
                      ),
                    ];
                    final trailing = Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        trailingItems[0],
                        trailingItems[2],
                        trailingItems[4],
                        trailingItems[6],
                      ],
                    );

                    if (constraints.maxWidth < 600) {
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          channelTabs,
                          const SizedBox(height: 8),
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(children: trailingItems),
                          ),
                        ],
                      );
                    }
                    if (constraints.maxWidth < 960) {
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          channelTabs,
                          const SizedBox(height: 8),
                          Align(
                            alignment: Alignment.centerRight,
                            child: trailing,
                          ),
                        ],
                      );
                    }
                    return Row(
                      children: [
                        Expanded(child: channelTabs),
                        const SizedBox(width: 10),
                        trailing,
                      ],
                    );
                  },
                ),
                if (channel == PtiloDiscoverChannel.ranking) ...[
                  const SizedBox(height: 10),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: ptiloConnectedTabScope(
                      context,
                      child: M3EButtonGroup(
                        key: const ValueKey('ptilo_discover_ranking_periods'),
                        type: M3EButtonGroupType.connected,
                        size: ptiloConnectedTabSize,
                        style: M3EButtonStyle.tonal,
                        selectedIndex: _rankingPeriod.index,
                        selectionRequired: true,
                        onSelectedIndexChanged: (idx) {
                          if (idx == null) return;
                          final period = PtiloDiscoverRankingPeriod.values[idx];
                          setState(() => _rankingPeriod = period);
                          c.setActiveRanking(period.dimension);
                        },
                        actions: [
                          for (final p in PtiloDiscoverRankingPeriod.values)
                            M3EButtonGroupAction(label: Text(p.label)),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: EdgeInsets.fromLTRB(horizontalPad, 0, horizontalPad, 12),
          sliver: SliverLayoutBuilder(
            builder: (context, constraints) {
              final cols = computeAdaptiveColumnCount(
                viewportWidth: constraints.crossAxisExtent,
                layoutMode: c.layoutMode,
                densityOffset: c.densityOffset,
              );
              return PtiloSliverMasonryGrid<PtiloArtworkItem>(
                items: items,
                columnCount: cols,
                itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
                  artwork: art,
                  client: c.client,
                  sourcePrefix: 'discover_ch_${channel.name}',
                  bookmarkCue: c.bookmarkCue,
                  bookmarked: c.bookmarkedIds.contains(art.id),
                  isKept: c.keptIds.contains(art.numericId),
                  infoStyle: c.cardInfoStyle,
                  enableMultiCarousel: c.masonryMultiImageCarousel,
                  aspectRatio: computePtiloAspectRatio(
                    width: art.width,
                    height: art.height,
                    mode: c.cardAspectMode,
                  ),
                  favoriteTags: c.favoriteTags,
                  blockedTags: c.mutedTags.toSet(),
                  onOpenDetail: () => widget.onOpenDetail(art),
                  onToggleBookmark: () => c.toggleBookmark(art),
                  onToggleKeep: () => c.toggleKeep(art),
                  onOpenArtist: () =>
                      widget.onOpenArtist(art.artistId, art.artistName),
                  onQuickDownload: () => c.enqueueDownload(art),
                  onToggleFavoriteTag: c.toggleFavoriteTag,
                  onToggleMuteTag: (tag) => c.mutedTags.contains(tag)
                      ? c.removeMuteTag(tag)
                      : c.addMuteTag(tag),
                  onSearchTagFromMenu: widget.onOpenTagSearch,
                ),
              );
            },
          ),
        ),
        SliverPadding(
          padding: EdgeInsets.fromLTRB(
            horizontalPad,
            8,
            horizontalPad,
            isCompact ? 96 : 28,
          ),
          sliver: SliverToBoxAdapter(
            child: Center(
              child: FilledButton.tonal(
                key: const ValueKey('ptilo_discover_subchannel_load_more'),
                style: FilledButton.styleFrom(
                  backgroundColor: scheme.surfaceContainerHigh,
                ),
                onPressed: () => switch (channel) {
                  PtiloDiscoverChannel.ranking =>
                    c.loadRankingFeed(_rankingPeriod.dimension),
                  PtiloDiscoverChannel.recommend => c.loadRecommendFeed(),
                  PtiloDiscoverChannel.following => c.loadFollowingFeed(),
                  PtiloDiscoverChannel.latest => c.hydrateFromBackend(),
                },
                child: const Text('加载更多作品'),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _DiscoverHorizontalShelfList extends StatelessWidget {
  const _DiscoverHorizontalShelfList({
    required this.items,
    required this.sourcePrefix,
    required this.controller,
    required this.onOpenDetail,
    required this.onOpenArtist,
    this.isCompact = false,
  });

  final List<PtiloArtworkItem> items;
  final String sourcePrefix;
  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName) onOpenArtist;
  final bool isCompact;

  @override
  Widget build(BuildContext context) {
    Widget buildCard(PtiloArtworkItem art) => PtiloOverlayArtworkCard(
      artwork: art,
      client: controller.client,
      sourcePrefix: sourcePrefix,
      bookmarkCue: controller.bookmarkCue,
      bookmarked: controller.bookmarkedIds.contains(art.id),
      isKept: controller.keptIds.contains(art.numericId),
      favoriteTags: controller.favoriteTags,
      blockedTags: controller.mutedTags.toSet(),
      onOpenDetail: () => onOpenDetail(art),
      onToggleBookmark: () => controller.toggleBookmark(art),
      onToggleKeep: () => controller.toggleKeep(art),
      onQuickDownload: () => controller.enqueueDownload(art),
      onToggleFavoriteTag: controller.toggleFavoriteTag,
      onToggleMuteTag: (tag) => controller.mutedTags.contains(tag)
          ? controller.removeMuteTag(tag)
          : controller.addMuteTag(tag),
      onOpenArtist: () => onOpenArtist(art.artistId, art.artistName),
    );

    if (isCompact) {
      final preview = items.take(4).toList(growable: false);
      return GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 0.78,
        ),
        itemCount: preview.length,
        itemBuilder: (context, index) => buildCard(preview[index]),
      );
    }

    return SizedBox(
      height: 230,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: items.length,
        separatorBuilder: (_, _) => const SizedBox(width: 12),
        itemBuilder: (context, index) =>
            SizedBox(width: 178, child: buildCard(items[index])),
      ),
    );
  }
}
