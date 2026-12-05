import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_async_image.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版 `PtiloFollowingPage.kt`（严格对齐 `07_following.png` 横竖屏双基线）：
/// - 顶栏：四叶草异形点 + `关注动态` 标题 + Connected 媒体透镜组（全部/插画·漫画/小说）+ 快速回顾 `▶` + 刷新 `↻`；
///   窄屏（`< 600dp`）自动将媒体透镜组换至第二行全宽铺排；
/// - 筛选与布局切换栏：左侧 Connected 关注范围组（`全部` / `公开关注` / `悄悄关注`），右侧一键切换 `信息流` / `瀑布流`；
/// - 关注画师快捷胶囊条（可直达画师气泡工作区或推荐画师页）；
/// - 双模式作品流（瀑布流 4 列/2 列 + 社交信息流双列/单列帖子卡）与底部居中 `加载更多插画` 胶囊按钮。
class PtiloFollowingView extends StatefulWidget {
  const PtiloFollowingView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    required this.onOpenArtist,
    this.onOpenQuickReview,
    this.onOpenRecommendedArtists,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName) onOpenArtist;
  final VoidCallback? onOpenQuickReview;
  final VoidCallback? onOpenRecommendedArtists;

  @override
  State<PtiloFollowingView> createState() => _PtiloFollowingViewState();
}

class _PtiloFollowingViewState extends State<PtiloFollowingView> {
  String _restrict = 'all'; // all | public | private

  static const _restrictTabs = [
    ('all', '全部'),
    ('public', '公开关注'),
    ('private', '悄悄关注'),
  ];

  void _selectRestrict(String next) {
    if (_restrict == next) return;
    setState(() => _restrict = next);
    widget.controller.loadFollowingFeed(refresh: true);
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final allItems = c.activeFollowingList;
    final illustItems = allItems
        .where((a) => a.mediaType != PtiloMediaLens.novel)
        .toList(growable: false);
    final novelItems = allItems
        .where((a) => a.mediaType == PtiloMediaLens.novel)
        .toList(growable: false);
    final items = switch (c.mediaLens) {
      PtiloMediaLens.all => allItems,
      PtiloMediaLens.novel => novelItems,
      _ => illustItems,
    };

    // 从动态中提炼活跃画师，用于顶部画师快捷胶囊条
    final seenArtists = <String>{};
    final railArtists = <(String id, String name)>[];
    for (final art in allItems) {
      if (art.artistId.isNotEmpty && seenArtists.add(art.artistId)) {
        railArtists.add((art.artistId, art.artistName));
        if (railArtists.length >= 10) break;
      }
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final isCompact = constraints.maxWidth < 600;
        final hPad = isCompact ? 12.0 : 24.0;
        final spacing = isCompact ? 8.0 : 12.0;

        return ListView(
          key: const ValueKey('ptilo_following_page'),
          padding: EdgeInsets.fromLTRB(hPad, isCompact ? 12 : 18, hPad, 108),
          children: [
            _PtiloFollowingHeader(
              isCompact: isCompact,
              mediaLens: c.mediaLens,
              allCount: allItems.length,
              illustCount: illustItems.length,
              novelCount: novelItems.length,
              isLoading: c.loadingFollowing,
              onSelectLens: c.setMediaLens,
              onOpenQuickReview: widget.onOpenQuickReview ?? () {},
              onRefresh: () => c.loadFollowingFeed(refresh: true),
            ),
            const SizedBox(height: 10),
            // 筛选与布局模式切换行（1:1 对齐原版 PtiloFeedLayoutFilterBar）
            Row(
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: _PtiloConnectedTabGroup<String>(
                      items: _restrictTabs.map((e) => e.$1).toList(),
                      selected: _restrict,
                      keyPrefix: 'following_restrict_',
                      labelOf: (v) =>
                          _restrictTabs.firstWhere((e) => e.$1 == v).$2,
                      onSelect: _selectRestrict,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                _LayoutModeSwitchButton(
                  layoutMode: c.layoutMode,
                  compact: isCompact,
                  onToggle: () {
                    final next = c.layoutMode == PtiloFeedLayoutMode.masonry
                        ? PtiloFeedLayoutMode.stream
                        : PtiloFeedLayoutMode.masonry;
                    c.setLayoutMode(next);
                  },
                ),
              ],
            ),
            if (railArtists.isNotEmpty) ...[
              const SizedBox(height: 10),
              SizedBox(
                height: 40,
                child: ListView.separated(
                  key: const ValueKey('following_artist_rail'),
                  scrollDirection: Axis.horizontal,
                  itemCount:
                      railArtists.length +
                      (widget.onOpenRecommendedArtists != null ? 1 : 0),
                  separatorBuilder: (_, _) => const SizedBox(width: 8),
                  itemBuilder: (context, idx) {
                    if (idx == railArtists.length) {
                      return ActionChip(
                        key: const ValueKey('following_recommended_more_chip'),
                        avatar: const Icon(Icons.explore_rounded, size: 16),
                        label: const Text('推荐画师'),
                        onPressed: widget.onOpenRecommendedArtists,
                      );
                    }
                    final (aid, name) = railArtists[idx];
                    return InkWell(
                      key: ValueKey('following_rail_artist_$aid'),
                      onTap: () => widget.onOpenArtist(aid, name),
                      borderRadius: BorderRadius.circular(999),
                      child: Container(
                        padding: const EdgeInsets.fromLTRB(6, 4, 12, 4),
                        decoration: BoxDecoration(
                          color: scheme.surfaceContainerHigh,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            M3EShapeContainer(
                              kind: M3EShapeKind.cookie7Sided,
                              width: 26,
                              height: 26,
                              color: scheme.primaryContainer,
                              child: Center(
                                child: Text(
                                  name.isNotEmpty ? name.substring(0, 1) : '画',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: scheme.onPrimaryContainer,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              name,
                              style: Theme.of(context).textTheme.labelMedium
                                  ?.copyWith(fontWeight: FontWeight.w700),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
            SizedBox(height: spacing + 2),
            if (items.isEmpty && !c.loadingFollowing)
              Material(
                color: scheme.surfaceContainerHigh,
                borderRadius: BorderRadius.circular(24),
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Column(
                    children: [
                      M3EShapeContainer(
                        kind: M3EShapeKind.clover4Leaf,
                        width: 48,
                        height: 48,
                        color: scheme.primaryContainer,
                        child: Icon(
                          Icons.people_outline_rounded,
                          color: scheme.onPrimaryContainer,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        c.authStatus?.authenticated == false
                            ? '登录后查看关注动态'
                            : '暂无关注动态',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        c.authStatus?.authenticated == false
                            ? '登录 Pixiv 后即可在同一时间线查看关注画师的插画与小说更新。'
                            : '关注更多创作者后即可在此接收最新插画与小说动态',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else if (c.layoutMode == PtiloFeedLayoutMode.stream)
              _buildSocialFeed(
                context,
                items: items,
                width: constraints.maxWidth - hPad * 2,
                spacing: spacing,
              )
            else
              _buildMasonryFeed(
                context,
                items: items,
                width: constraints.maxWidth - hPad * 2,
                spacing: spacing,
              ),
            if (items.isNotEmpty) ...[
              const SizedBox(height: 18),
              Center(
                child: FilledButton.tonal(
                  key: const ValueKey('following_load_more_btn'),
                  style: FilledButton.styleFrom(
                    shape: const StadiumBorder(),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 22,
                      vertical: 12,
                    ),
                  ),
                  onPressed: c.loadingFollowing
                      ? null
                      : () => c.loadFollowingFeed(refresh: false),
                  child: Text(
                    c.loadingFollowing ? '加载中...' : '加载更多插画',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ],
        );
      },
    );
  }

  Widget _buildMasonryFeed(
    BuildContext context, {
    required List<PtiloArtworkItem> items,
    required double width,
    required double spacing,
  }) {
    final c = widget.controller;
    final cols = computeAdaptiveColumnCount(
      viewportWidth: width,
      layoutMode: c.layoutMode,
      densityOffset: c.densityOffset,
    );
    return PtiloMasonryGrid<PtiloArtworkItem>(
      items: items,
      columnCount: cols,
      aspectRatioOf: (art) => computePtiloAspectRatio(
        width: art.width,
        height: art.height,
        mode: c.cardAspectMode,
      ),
      extraHeightWeight:
          c.cardInfoStyle == PtiloCardInfoStyle.below ? 0.35 : 0.0,
      itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
        artwork: art,
        client: c.client,
        sourcePrefix: 'following',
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
        onOpenArtist: () => widget.onOpenArtist(art.artistId, art.artistName),
        onQuickDownload: () => c.enqueueDownload(art),
      ),
    );
  }

  Widget _buildSocialFeed(
    BuildContext context, {
    required List<PtiloArtworkItem> items,
    required double width,
    required double spacing,
  }) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final cols = width >= 720 ? 2 : 1;

    Widget buildPost(PtiloArtworkItem art) {
      final bookmarked = c.bookmarkedIds.contains(art.id);
      return Material(
        key: ValueKey('following_social_post_${art.id}'),
        color: scheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(24),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => widget.onOpenDetail(art),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                InkWell(
                  onTap: () =>
                      widget.onOpenArtist(art.artistId, art.artistName),
                  borderRadius: BorderRadius.circular(14),
                  child: Row(
                    children: [
                      M3EShapeContainer(
                        kind: M3EShapeKind.cookie7Sided,
                        width: 34,
                        height: 34,
                        color: scheme.primaryContainer,
                        child: Center(
                          child: Text(
                            art.artistName.isNotEmpty
                                ? art.artistName.substring(0, 1)
                                : '画',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              color: scheme.onPrimaryContainer,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              art.artistName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.titleSmall
                                  ?.copyWith(fontWeight: FontWeight.w800),
                            ),
                            Text(
                              art.mediaType == PtiloMediaLens.novel
                                  ? '小说作品'
                                  : '插画作品',
                              style: Theme.of(context).textTheme.labelSmall
                                  ?.copyWith(color: scheme.onSurfaceVariant),
                            ),
                          ],
                        ),
                      ),
                      if (art.pageCount > 1)
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: scheme.surfaceContainerHighest,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            '${art.pageCount}P',
                            style: Theme.of(context).textTheme.labelSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                ClipRRect(
                  borderRadius: BorderRadius.circular(18),
                  child: AspectRatio(
                    aspectRatio: (art.width / art.height).clamp(0.75, 1.5),
                    child: PtiloAsyncImage(
                      url: art.previewUrl,
                      client: c.client,
                      fit: BoxFit.cover,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            art.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w800),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '收藏 ${art.bookmarkCount} · ${art.pageCount} 张',
                            style: Theme.of(context).textTheme.labelSmall
                                ?.copyWith(color: scheme.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ),
                    IconButton.filledTonal(
                      onPressed: () => c.toggleBookmark(art),
                      icon: Icon(
                        bookmarked
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                        size: 18,
                        color: bookmarked ? scheme.primary : null,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      );
    }

    if (cols == 1) {
      return Column(
        children: [
          for (var i = 0; i < items.length; i++) ...[
            buildPost(items[i]),
            if (i < items.length - 1) SizedBox(height: spacing),
          ],
        ],
      );
    }

    final rows = <Widget>[];
    for (var i = 0; i < items.length; i += 2) {
      rows.add(
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: buildPost(items[i])),
            SizedBox(width: spacing),
            Expanded(
              child: i + 1 < items.length
                  ? buildPost(items[i + 1])
                  : const SizedBox.shrink(),
            ),
          ],
        ),
      );
      if (i + 2 < items.length) rows.add(SizedBox(height: spacing));
    }
    return Column(children: rows);
  }
}

class _PtiloFollowingHeader extends StatelessWidget {
  const _PtiloFollowingHeader({
    required this.isCompact,
    required this.mediaLens,
    required this.allCount,
    required this.illustCount,
    required this.novelCount,
    required this.isLoading,
    required this.onSelectLens,
    required this.onOpenQuickReview,
    required this.onRefresh,
  });

  final bool isCompact;
  final PtiloMediaLens mediaLens;
  final int allCount;
  final int illustCount;
  final int novelCount;
  final bool isLoading;
  final ValueChanged<PtiloMediaLens> onSelectLens;
  final VoidCallback onOpenQuickReview;
  final VoidCallback onRefresh;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final titleRow = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        M3EShapeContainer(
          kind: M3EShapeKind.clover4Leaf,
          width: 14,
          height: 14,
          color: scheme.primary,
        ),
        const SizedBox(width: 8),
        Text(
          '关注动态',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
          ),
        ),
      ],
    );

    final lensGroup = _PtiloConnectedTabGroup<PtiloMediaLens>(
      items: const [
        PtiloMediaLens.all,
        PtiloMediaLens.illust,
        PtiloMediaLens.novel,
      ],
      selected: mediaLens == PtiloMediaLens.manga
          ? PtiloMediaLens.illust
          : mediaLens,
      keyPrefix: 'following_lens_',
      iconOf: (l) => switch (l) {
        PtiloMediaLens.all => Icons.grid_view_rounded,
        PtiloMediaLens.novel => Icons.menu_book_rounded,
        _ => Icons.palette_rounded,
      },
      labelOf: (l) => switch (l) {
        PtiloMediaLens.all => allCount > 0 ? '全部 $allCount' : '全部',
        PtiloMediaLens.novel => novelCount > 0 ? '小说 $novelCount' : '小说',
        _ => illustCount > 0 ? '插画·漫画 $illustCount' : '插画·漫画',
      },
      onSelect: onSelectLens,
    );

    final actions = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        _SquircleActionButton(
          key: const ValueKey('following_open_recall_btn'),
          icon: Icons.play_arrow_rounded,
          tooltip: '回顾当前关注动态',
          size: 40,
          onPressed: onOpenQuickReview,
        ),
        const SizedBox(width: 6),
        _SquircleActionButton(
          key: const ValueKey('following_refresh_btn'),
          icon: Icons.refresh_rounded,
          tooltip: '刷新关注动态',
          size: 44,
          loading: isLoading,
          onPressed: isLoading ? null : onRefresh,
        ),
      ],
    );

    if (isCompact) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: titleRow),
              actions,
            ],
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: lensGroup,
          ),
        ],
      );
    }

    return Row(
      children: [
        titleRow,
        const Spacer(),
        lensGroup,
        const SizedBox(width: 8),
        actions,
      ],
    );
  }
}

/// 1:1 复刻原版 `PtiloConnectedTabGroup`（选中态胶囊全圆角 + primaryContainer，未选中态 surfaceContainerHigh + 2dp 间距）。
class _PtiloConnectedTabGroup<T> extends StatelessWidget {
  const _PtiloConnectedTabGroup({
    required this.items,
    required this.selected,
    required this.labelOf,
    required this.onSelect,
    required this.keyPrefix,
    this.iconOf,
  });

  final List<T> items;
  final T selected;
  final String Function(T) labelOf;
  final IconData Function(T)? iconOf;
  final ValueChanged<T> onSelect;
  final String keyPrefix;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < items.length; i++) ...[
          Builder(
            builder: (context) {
              final item = items[i];
              final isSelected = item == selected;
              final isFirst = i == 0;
              final isLast = i == items.length - 1;
              final radius = isSelected
                  ? BorderRadius.circular(999)
                  : BorderRadius.horizontal(
                      left: Radius.circular(isFirst ? 18 : 6),
                      right: Radius.circular(isLast ? 18 : 6),
                    );
              return Material(
                key: ValueKey('$keyPrefix$i'),
                color: isSelected
                    ? scheme.primaryContainer
                    : scheme.surfaceContainerHigh,
                borderRadius: radius,
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: () => onSelect(item),
                  borderRadius: radius,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 9,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (iconOf != null) ...[
                          Icon(
                            iconOf!(item),
                            size: 15,
                            color: isSelected
                                ? scheme.onPrimaryContainer
                                : scheme.onSurfaceVariant,
                          ),
                          const SizedBox(width: 6),
                        ],
                        Text(
                          labelOf(item),
                          style: Theme.of(context).textTheme.labelLarge
                              ?.copyWith(
                                fontWeight: isSelected
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                                color: isSelected
                                    ? scheme.onPrimaryContainer
                                    : scheme.onSurface,
                              ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
          if (i < items.length - 1) const SizedBox(width: 3),
        ],
      ],
    );
  }
}

class _LayoutModeSwitchButton extends StatelessWidget {
  const _LayoutModeSwitchButton({
    required this.layoutMode,
    required this.compact,
    required this.onToggle,
  });

  final PtiloFeedLayoutMode layoutMode;
  final bool compact;
  final VoidCallback onToggle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isMasonry = layoutMode == PtiloFeedLayoutMode.masonry;
    final icon = isMasonry
        ? Icons.view_agenda_rounded
        : Icons.dashboard_rounded;
    final label = isMasonry ? '信息流' : '瀑布流';

    return Tooltip(
      message: '切换为$label',
      child: Material(
        key: const ValueKey('following_layout_mode_toggle'),
        color: scheme.secondaryContainer.withValues(alpha: 0.72),
        borderRadius: BorderRadius.circular(14),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onToggle,
          child: Padding(
            padding: EdgeInsets.symmetric(
              horizontal: compact ? 10 : 14,
              vertical: 9,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 17, color: scheme.onSecondaryContainer),
                if (!compact) ...[
                  const SizedBox(width: 6),
                  Text(
                    label,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: scheme.onSecondaryContainer,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SquircleActionButton extends StatelessWidget {
  const _SquircleActionButton({
    super.key,
    required this.icon,
    required this.tooltip,
    required this.size,
    required this.onPressed,
    this.loading = false,
  });

  final IconData icon;
  final String tooltip;
  final double size;
  final VoidCallback? onPressed;
  final bool loading;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Tooltip(
      message: tooltip,
      child: Material(
        color: scheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(14),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onPressed,
          child: SizedBox(
            width: size,
            height: size,
            child: Center(
              child: loading
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Icon(icon, size: 20, color: scheme.onSurfaceVariant),
            ),
          ),
        ),
      ),
    );
  }
}
