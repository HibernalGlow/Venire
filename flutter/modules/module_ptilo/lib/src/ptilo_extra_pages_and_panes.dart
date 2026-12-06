import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:venire_quick_review/venire_quick_review.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_me_control_widgets.dart' show PtiloMotionShowcaseView;

/// 1:1 对齐原版 `PtiloR18Page.kt`（`16_r18.png`）：
/// 顶部 `R-18 专区` + `18+` 胶囊 + 5 档 R-18 模式连通胶囊组 + 信息流切换 + 瀑布流与加载更多。
class PtiloR18View extends StatefulWidget {
  const PtiloR18View({
    super.key,
    required this.controller,
    required this.settingsStore,
    required this.onOpenDetail,
    required this.onOpenArtist,
    this.ignoreHiddenGate = false,
  });

  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName) onOpenArtist;
  final bool ignoreHiddenGate;

  @override
  State<PtiloR18View> createState() => _PtiloR18ViewState();
}

class _PtiloR18ViewState extends State<PtiloR18View> {
  static const _r18Modes = [
    ('day_r18', '今日 R-18'),
    ('week_r18', '本周 R-18'),
    ('day_male_r18', '男性向 R-18'),
    ('day_female_r18', '女性向 R-18'),
    ('week_r18g', 'R-18G'),
  ];

  int _modeIndex = 0;
  List<String>? _rustMatchedIds;
  int _lastSig = -1;

  Future<void> _syncRustR18(List<PtiloArtworkItem> pool) async {
    final mode = _r18Modes[_modeIndex].$1;
    final sig = Object.hash(mode, pool.length);
    if (sig == _lastSig) return;
    _lastSig = sig;
    try {
      final res = await widget.controller.client.filterLibraryItemsRust(
        section: 'r18',
        r18Mode: mode,
        items: [
          for (final a in pool)
            {
              'id': a.id,
              'numericId': a.numericId,
              'title': a.title,
              'authorId': a.artistId,
              'authorName': a.artistName,
              'workType': a.mediaType.apiValue,
              'tags': a.tags,
              'bookmarks': a.bookmarkCount,
              'isR18': a.isR18 || a.tags.any((t) => t.toUpperCase().contains('R-18')),
            },
        ],
      );
      final ids = (res['matchedIds'] as List<Object?>? ?? const [])
          .whereType<String>()
          .toList(growable: false);
      if (!mounted) return;
      setState(() => _rustMatchedIds = ids);
    } catch (_) {
      // Loopback fallback handled synchronously in build().
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([widget.controller, widget.settingsStore]),
      builder: (context, _) {
        final c = widget.controller;
        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final width = VenireViewportScope.widthOf(context);
        final isPhone = width < 600;
        final padH = isPhone ? 12.0 : 22.0;

    final enabled =
        widget.ignoreHiddenGate ||
        widget.settingsStore.boolValue('browsing.showR18Tab', false);
    if (!enabled) {
      return Center(
        key: const ValueKey('ptilo_r18_hidden_gate'),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.visibility_off_rounded, size: 36),
                const SizedBox(height: 10),
                Text(t.ptilo.the_r_18_channel_is_currently_hidden),
                const SizedBox(height: 10),
                FilledButton.tonal(
                  onPressed: () =>
                      widget.settingsStore.setValue('browsing.showR18Tab', true),
                  child: Text(
                    t.ptilo.show_the_r_18_channel_on_the_discover_page,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    _syncRustR18(c.knownArtworksPool);
    final r18Pool = c.knownArtworksPool
        .where((a) => a.isR18 || a.tags.any((t) => t.toUpperCase().contains('R-18')))
        .toList(growable: false);
    final displayPool = r18Pool.isNotEmpty ? r18Pool : c.knownArtworksPool;
    final items = _rustMatchedIds != null && _rustMatchedIds!.isNotEmpty
        ? [
            for (final id in _rustMatchedIds!)
              for (final a in displayPool)
                if (a.id == id) a,
          ]
        : displayPool;

    return CustomScrollView(
      key: const ValueKey('ptilo_r18_page'),
      slivers: [
        SliverPadding(
          padding: EdgeInsets.fromLTRB(padH, 16, padH, 12),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    M3EShapeContainer(
                      kind: M3EShapeKind.sunny,
                      width: 14,
                      height: 14,
                      color: scheme.primary,
                      child: const SizedBox.shrink(),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'R-18 专区',
                      style: textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: scheme.errorContainer,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        '18+',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onErrorContainer,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const Spacer(),
                    if (!widget.ignoreHiddenGate)
                      TextButton(
                        onPressed: () => widget.settingsStore.setValue(
                          'browsing.showR18Tab',
                          false,
                        ),
                        child: Text(t.ptilo.hide_channel),
                      ),
                    IconButton.filledTonal(
                      onPressed: () => c.loadRankingFeed(
                        PtiloRankingDimension.dayR18,
                        refresh: true,
                      ),
                      icon: const Icon(Icons.refresh_rounded, size: 18),
                      tooltip: t.ptilo.refresh,
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: ptiloConnectedTabScope(
                          context,
                          child: M3EButtonGroup(
                            type: M3EButtonGroupType.connected,
                            size: ptiloConnectedTabSize,
                            style: M3EButtonStyle.tonal,
                            selectedIndex: _modeIndex,
                            selectionRequired: true,
                            onSelectedIndexChanged: (idx) {
                              if (idx != null) {
                                setState(() {
                                  _modeIndex = idx;
                                  _rustMatchedIds = null;
                                });
                              }
                            },
                            actions: [
                              for (final m in _r18Modes)
                                M3EButtonGroupAction(label: Text(m.$2)),
                            ],
                          ),
                        ),
                      ),
                    ),
                    if (!isPhone) ...[
                      const SizedBox(width: 8),
                      FilledButton.tonalIcon(
                        onPressed: c.cycleLayoutMode,
                        style: FilledButton.styleFrom(
                          visualDensity: VisualDensity.compact,
                          shape: const StadiumBorder(),
                        ),
                        icon: Icon(
                          c.layoutMode == PtiloFeedLayoutMode.masonry
                              ? Icons.view_agenda_outlined
                              : Icons.grid_view_rounded,
                          size: 16,
                        ),
                        label: Text(
                          c.layoutMode == PtiloFeedLayoutMode.masonry
                              ? t.ptilo.feed
                              : t.ptilo.waterfall,
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: EdgeInsets.fromLTRB(padH, 0, padH, 16),
          sliver: SliverLayoutBuilder(
            builder: (context, constraints) =>
                PtiloSliverMasonryGrid<PtiloArtworkItem>(
                  items: items,
                  columnCount: computeAdaptiveColumnCount(
                    viewportWidth: constraints.crossAxisExtent,
                    layoutMode: c.layoutMode,
                    densityOffset: c.densityOffset,
                  ),
                  itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
                    artwork: art,
                    client: c.client,
                    sourcePrefix: 'r18',
                    bookmarkCue: c.bookmarkCue,
                    bookmarked: c.bookmarkedIds.contains(art.id),
                    isKept: c.keptIds.contains(art.numericId),
                    infoStyle: c.cardInfoStyle,
                    aspectRatio: computePtiloAspectRatio(
                      width: art.width,
                      height: art.height,
                      mode: c.cardAspectMode,
                    ),
                    favoriteTags: c.favoriteTags,
                    blockedTags: c.mutedTags.toSet(),
                    onOpenDetail: () => widget.onOpenDetail(art),
                    onToggleBookmark: () => c.toggleBookmark(art),
                    onOpenArtist: () =>
                        widget.onOpenArtist(art.artistId, art.artistName),
                    onQuickDownload: () => c.enqueueDownload(art),
                  ),
                ),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.fromLTRB(padH, 4, padH, isPhone ? 96 : 28),
            child: Center(
              child: FilledButton.tonal(
                onPressed: () => c.loadRankingFeed(
                  PtiloRankingDimension.dayR18,
                  refresh: false,
                ),
                style: FilledButton.styleFrom(shape: const StadiumBorder()),
                child: const Text('加载更多'),
              ),
            ),
          ),
        ),
      ],
    );
      },
    );
  }
}

/// 1:1 对齐原版 `PtiloNovelRecommendationPage.kt`（`11_novel_recommendation.png`）：小说推荐流视图。
class PtiloNovelRecommendationView extends StatelessWidget {
  const PtiloNovelRecommendationView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onBack,
    this.onOpenTagSearch,
    this.onOpenRanking,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final VoidCallback? onBack;
  final ValueChanged<String>? onOpenTagSearch;
  final VoidCallback? onOpenRanking;

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    key: const ValueKey('ptilo_novel_recommendation_page'),
    padding: const EdgeInsets.fromLTRB(20, 16, 20, 96),
    child: PtiloNovelRecommendationCardStream(
      controller: controller,
      onOpenDetail: onOpenDetail,
      onBack: onBack,
      onOpenTagSearch: onOpenTagSearch,
      onOpenRanking: onOpenRanking,
    ),
  );
}

/// 可嵌入推荐页或独立页的小说推荐卡流组件（1:1 复刻 `11_novel_recommendation.png`）。
class PtiloNovelRecommendationCardStream extends StatefulWidget {
  const PtiloNovelRecommendationCardStream({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onBack,
    this.onOpenTagSearch,
    this.onOpenRanking,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final VoidCallback? onBack;
  final ValueChanged<String>? onOpenTagSearch;
  final VoidCallback? onOpenRanking;

  @override
  State<PtiloNovelRecommendationCardStream> createState() =>
      _PtiloNovelRecommendationCardStreamState();
}

class _PtiloNovelRecommendationCardStreamState
    extends State<PtiloNovelRecommendationCardStream> {
  bool _showTags = false;

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final novels = c.knownArtworksPool
        .where((a) => a.mediaType == PtiloMediaLens.novel)
        .toList(growable: false);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (widget.onBack != null)
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton(
              onPressed: widget.onBack,
              child: const Text('返回发现'),
            ),
          ),
        Row(
          children: [
            ptiloConnectedTabScope(
              context,
              child: M3EButtonGroup(
                key: const ValueKey('ptilo_novel_recommend_tabs'),
                type: M3EButtonGroupType.connected,
                size: ptiloConnectedTabSize,
                style: M3EButtonStyle.tonal,
                selectedIndex: _showTags ? 1 : 0,
                selectionRequired: true,
                onSelectedIndexChanged: (idx) {
                  if (idx != null) setState(() => _showTags = idx == 1);
                },
                actions: const [
                  M3EButtonGroupAction(
                    icon: Icon(Icons.menu_book_rounded, size: 18),
                    label: Text('推荐小说'),
                  ),
                  M3EButtonGroupAction(
                    icon: Icon(Icons.label_outline_rounded, size: 18),
                    label: Text('热门标签'),
                  ),
                ],
              ),
            ),
            const Spacer(),
            TextButton(
              onPressed: () => c.loadRecommendFeed(refresh: true),
              child: const Text('刷新小说'),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (_showTags)
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final tag in (c.trendingTags.isNotEmpty
                  ? c.trendingTags.map((e) => e.tag)
                  : const ['日常', '白面鸮', '百合', '校园', '奇幻', '短篇']))
                ActionChip(
                  avatar: const Icon(Icons.tag_rounded, size: 15),
                  label: Text('#$tag'),
                  shape: const StadiumBorder(),
                  onPressed: widget.onOpenTagSearch == null
                      ? null
                      : () => widget.onOpenTagSearch!(tag),
                ),
            ],
          )
        else if (novels.isEmpty)
          Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 64),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 320),
                child: Material(
                  color: scheme.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(24),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 28,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        M3EShapeContainer(
                          kind: M3EShapeKind.clover4Leaf,
                          width: 44,
                          height: 44,
                          color: scheme.secondaryContainer,
                          child: Icon(
                            Icons.refresh_rounded,
                            size: 20,
                            color: scheme.onSecondaryContainer,
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          '暂无小说',
                          style: textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          '这里还没有可显示的小说，可以刷新或切换内容来源。',
                          textAlign: TextAlign.center,
                          style: textTheme.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                        const SizedBox(height: 14),
                        FilledButton(
                          onPressed: () => c.loadRecommendFeed(refresh: true),
                          child: const Text('刷新'),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          )
        else
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (widget.onOpenRanking != null)
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton.icon(
                    onPressed: widget.onOpenRanking,
                    icon: const Icon(Icons.leaderboard_rounded, size: 16),
                    label: const Text('小说排行榜 >'),
                  ),
                ),
              for (final item in novels)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: M3ECard(
                    variant: M3ECardVariant.filled,
                    borderRadius: BorderRadius.circular(20),
                    elevation: 0,
                    color: scheme.surfaceContainerLow,
                    onPressed: () => widget.onOpenDetail(item),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 3,
                                ),
                                decoration: BoxDecoration(
                                  color: scheme.tertiaryContainer,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  '小说',
                                  style: textTheme.labelSmall?.copyWith(
                                    color: scheme.onTertiaryContainer,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  item.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: textTheme.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                              IconButton(
                                visualDensity: VisualDensity.compact,
                                onPressed: () => c.toggleBookmark(item),
                                icon: Icon(
                                  c.bookmarkedIds.contains(item.id)
                                      ? Icons.favorite_rounded
                                      : Icons.favorite_border_rounded,
                                  size: 18,
                                  color: c.bookmarkedIds.contains(item.id)
                                      ? scheme.primary
                                      : scheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${item.artistName} · 收藏 ${item.bookmarkCount}',
                            style: textTheme.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                          if (item.tags.isNotEmpty) ...[
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              children: [
                                for (final tag in item.tags.take(4))
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: scheme.surfaceContainerHigh,
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    child: Text(
                                      '#$tag',
                                      style: textTheme.labelSmall,
                                    ),
                                  ),
                              ],
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
      ],
    );
  }
}

/// 1:1 对齐原版 `PtiloRecommendationHistoryPage.kt`（`17_recommendation_history.png`）：
/// 顶部胶囊栏（返回 + 推荐历史 + 批次数 + 定位批/保留策略/导入 Shaft）+ 批次卡片 + 重新读取按钮。
class PtiloRecommendationHistoryView extends StatelessWidget {
  const PtiloRecommendationHistoryView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onBack,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final width = VenireViewportScope.widthOf(context);
    final isPhone = width < 600;
    final padH = isPhone ? 12.0 : 22.0;
    final items = controller.recommendItems.isNotEmpty
        ? controller.recommendItems
        : controller.knownArtworksPool;

    return ListView(
      key: const ValueKey('ptilo_recommendation_history_page'),
      padding: EdgeInsets.fromLTRB(padH, 16, padH, isPhone ? 96 : 32),
      children: [
        Material(
          color: scheme.surfaceContainerLow,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            child: Row(
              children: [
                IconButton.filledTonal(
                  onPressed: onBack ?? () {},
                  icon: const Icon(Icons.arrow_back_rounded, size: 18),
                  tooltip: t.ptilo.back,
                ),
                const SizedBox(width: 8),
                Text(
                  '推荐历史',
                  style: textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: scheme.secondaryContainer,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    items.isEmpty ? '0 批' : '1 批',
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.onSecondaryContainer,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const Spacer(),
                if (!isPhone) ...[
                  ActionChip(
                    avatar: const Icon(Icons.search_rounded, size: 15),
                    label: const Text('定位批次'),
                    shape: const StadiumBorder(),
                    onPressed: () => controller.loadRecommendFeed(refresh: true),
                  ),
                  const SizedBox(width: 6),
                  ActionChip(
                    avatar: const Icon(Icons.settings_outlined, size: 15),
                    label: const Text('保留策略'),
                    shape: const StadiumBorder(),
                    onPressed: () {},
                  ),
                  const SizedBox(width: 6),
                  ActionChip(
                    avatar: const Icon(Icons.backup_outlined, size: 15),
                    label: const Text('导入 Shaft'),
                    shape: const StadiumBorder(),
                    onPressed: () {},
                  ),
                ] else ...[
                  IconButton.filledTonal(
                    onPressed: () => controller.loadRecommendFeed(refresh: true),
                    icon: const Icon(Icons.search_rounded, size: 17),
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        if (items.isNotEmpty)
          Material(
            color: scheme.surfaceContainerLow,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: () => onOpenDetail(items.first),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 10,
                          height: 10,
                          decoration: BoxDecoration(
                            color: scheme.primary,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'ILLUST · ${items.length} 件 · 已完整加载',
                          style: textTheme.labelMedium?.copyWith(
                            color: scheme.primary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '2026-12-06 14:30:00 UTC',
                      style: textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '批次 #batch-live · ${items.first.title}',
                      style: textTheme.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        const SizedBox(height: 10),
        for (final art in items.take(8))
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text(art.title),
              subtitle: Text('${art.artistName} · ID ${art.id}'),
              trailing: const Icon(Icons.chevron_right_rounded, size: 18),
              onTap: () => onOpenDetail(art),
            ),
          ),
        const SizedBox(height: 10),
        Center(
          child: FilledButton.tonalIcon(
            onPressed: () => controller.loadRecommendFeed(refresh: true),
            style: FilledButton.styleFrom(shape: const StadiumBorder()),
            icon: const Icon(Icons.refresh_rounded, size: 16),
            label: const Text('重新读取'),
          ),
        ),
      ],
    );
  }
}

/// 1:1 对齐原版 `PtiloOfficialFavoritesPane.kt`：官方收藏标签与关注画师集中面板。
class PtiloOfficialFavoritesPane extends StatelessWidget {
  const PtiloOfficialFavoritesPane({
    super.key,
    required this.controller,
    required this.onOpenArtist,
  });

  final PtiloWorkspaceController controller;
  final void Function(String artistId, String artistName) onOpenArtist;

  @override
  Widget build(BuildContext context) {
    final artists = <String, String>{
      for (final a in controller.activeFollowingList) a.artistId: a.artistName,
    };
    return ListView(
      key: const ValueKey('ptilo_official_favorites_pane'),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          t.ptilo.official_favorite_tags_followed_artists,
          style: Theme.of(context).textTheme.headlineSmall
              ?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final tag in controller.favoriteTags)
              Chip(label: Text('#$tag')),
          ],
        ),
        const SizedBox(height: 14),
        for (final e in artists.entries)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text(e.value),
              subtitle: Text('UID ${e.key}'),
              trailing: FilledButton.tonal(
                onPressed: () => onOpenArtist(e.key, e.value),
                child: Text(t.ptilo.artist_homepage),
              ),
            ),
          ),
      ],
    );
  }
}

/// 1:1 对齐原版 `StackReviewPlaygroundPane.kt`：卡片栈物理手感实时测试区。
class PtiloStackReviewPlaygroundPane extends StatefulWidget {
  const PtiloStackReviewPlaygroundPane({super.key});

  @override
  State<PtiloStackReviewPlaygroundPane> createState() =>
      _PtiloStackReviewPlaygroundPaneState();
}

class _PtiloStackReviewPlaygroundPaneState
    extends State<PtiloStackReviewPlaygroundPane> {
  double _dragY = 0.0;
  SettleTarget _lastTarget = SettleTarget.returnToCollapsed;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      key: const ValueKey('stack_review_playground_pane'),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t.ptilo.card_stack_feel_live_test_area,
              style: Theme.of(context).textTheme.titleSmall
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            GestureDetector(
              onVerticalDragUpdate: (d) {
                setState(() {
                  _dragY = (_dragY + d.delta.dy).clamp(-160.0, 220.0);
                });
              },
              onVerticalDragEnd: (_) {
                setState(() {
                  _lastTarget = _dragY > 120
                      ? SettleTarget.expandStack
                      : (_dragY > 56
                            ? SettleTarget.switchNext
                            : SettleTarget.returnToCollapsed);
                  _dragY = 0;
                });
              },
              child: Transform.translate(
                offset: Offset(0, _dragY * 0.35),
                child: Container(
                  height: 92,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: scheme.primaryContainer,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    t.ptilo
                        .drag_up_down_to_test_stack_physics_last_target_lasttarget_name(
                          ph1: _lastTarget.name,
                        ),
                    style: TextStyle(color: scheme.onPrimaryContainer),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 1:1 对齐原版 `PtiloStatsWidgets.kt`：统计趋势条形摘要卡片。
class PtiloStatsSummaryWidgets extends StatelessWidget {
  const PtiloStatsSummaryWidgets({super.key, required this.controller});

  final PtiloWorkspaceController controller;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final rows = [
      (
        t.ptilo.recommendation_pool,
        controller.recommendItems.length,
        scheme.primary,
      ),
      (
        t.ptilo.cloud_bookmark,
        controller.activeBookmarkList.length,
        scheme.secondary,
      ),
      (t.ptilo.local_keep, controller.keptIds.length, scheme.tertiary),
      (
        t.ptilo.browse_history,
        controller.browseHistory.length,
        scheme.primaryContainer,
      ),
    ];
    final maxVal = rows.fold<int>(1, (a, b) => a > b.$2 ? a : b.$2);

    return Card(
      key: const ValueKey('ptilo_stats_widgets'),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t.ptilo.assets_behavior_distribution,
              style: Theme.of(context).textTheme.titleSmall
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 10),
            for (final r in rows) ...[
              Row(
                children: [
                  SizedBox(width: 68, child: Text(r.$1)),
                  Expanded(
                    child: M3EProgressIndicator.linear(
                      value: (r.$2 / maxVal).clamp(0.0, 1.0),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text('${r.$2}'),
                ],
              ),
              const SizedBox(height: 8),
            ],
          ],
        ),
      ),
    );
  }
}
