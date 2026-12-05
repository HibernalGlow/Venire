import 'package:flutter/material.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 对齐原版 `PtiloR18Page.kt`：发现页内可隐藏的 R-18 频道视图。
class PtiloR18View extends StatelessWidget {
  const PtiloR18View({
    super.key,
    required this.controller,
    required this.settingsStore,
    required this.onOpenDetail,
    required this.onOpenArtist,
  });

  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName) onOpenArtist;

  @override
  Widget build(BuildContext context) {
    final enabled = settingsStore.boolValue('browsing.showR18Tab', false);
    final items = controller.knownArtworksPool
        .where((a) => a.tags.any((t) => t.toUpperCase().contains('R-18')))
        .toList(growable: false);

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
                const Text('R-18 频道当前处于隐藏状态'),
                const SizedBox(height: 10),
                FilledButton.tonal(
                  onPressed: () =>
                      settingsStore.setValue('browsing.showR18Tab', true),
                  child: const Text('在发现页中显示 R-18 频道'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return ListView(
      key: const ValueKey('ptilo_r18_page'),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            const Icon(Icons.local_fire_department_rounded),
            const SizedBox(width: 8),
            Text(
              'R-18 精选频道（${items.length}）',
              style: Theme.of(
                context,
              ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const Spacer(),
            TextButton(
              onPressed: () =>
                  settingsStore.setValue('browsing.showR18Tab', false),
              child: const Text('隐藏频道'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        LayoutBuilder(
          builder: (context, constraints) => PtiloMasonryGrid<PtiloArtworkItem>(
            items: items,
            columnCount: computeAdaptiveColumnCount(
              viewportWidth: constraints.maxWidth,
              layoutMode: controller.layoutMode,
              densityOffset: controller.densityOffset,
            ),
            aspectRatioOf: (art) => computePtiloAspectRatio(
              width: art.width,
              height: art.height,
              mode: controller.cardAspectMode,
            ),
            itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
              artwork: art,
              client: controller.client,
              sourcePrefix: 'r18',
              bookmarkCue: controller.bookmarkCue,
              bookmarked: controller.bookmarkedIds.contains(art.id),
              isKept: controller.keptIds.contains(art.numericId),
              favoriteTags: controller.favoriteTags,
              blockedTags: controller.mutedTags.toSet(),
              onOpenDetail: () => onOpenDetail(art),
              onToggleBookmark: () => controller.toggleBookmark(art),
              onOpenArtist: () => onOpenArtist(art.artistId, art.artistName),
            ),
          ),
        ),
      ],
    );
  }
}

/// 1:1 对齐原版 `PtiloNovelRecommendationPage.kt`：小说推荐流视图。
class PtiloNovelRecommendationView extends StatelessWidget {
  const PtiloNovelRecommendationView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;

  @override
  Widget build(BuildContext context) {
    final novels = controller.knownArtworksPool
        .where((a) => a.mediaType == PtiloMediaLens.novel)
        .toList(growable: false);
    return ListView(
      key: const ValueKey('ptilo_novel_recommendation_page'),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '小说推荐流（${novels.length}）',
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 12),
        if (novels.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: Text('暂无小说推荐作品，可在推荐流切换「小说」透镜拉取')),
            ),
          )
        else
          for (final item in novels)
            Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                title: Text(item.title),
                subtitle: Text(
                  '${item.artistName} · ${item.tags.take(4).join(' #')}',
                ),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: () => onOpenDetail(item),
              ),
            ),
      ],
    );
  }
}

/// 1:1 对齐原版 `PtiloRecommendationHistoryPage.kt`：推荐批次历史。
class PtiloRecommendationHistoryView extends StatelessWidget {
  const PtiloRecommendationHistoryView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;

  @override
  Widget build(BuildContext context) {
    final items = controller.recommendItems;
    return ListView(
      key: const ValueKey('ptilo_recommendation_history_page'),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '推荐批次历史（${items.length}）',
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 12),
        for (final art in items.take(30))
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text(art.title),
              subtitle: Text('${art.artistName} · ID ${art.id}'),
              onTap: () => onOpenDetail(art),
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
          '官方收藏标签与关注画师',
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final tag in controller.favoriteTags) Chip(label: Text('#$tag')),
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
                child: const Text('画师主页'),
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
              '卡片栈手感实时测试区',
              style: Theme.of(
                context,
              ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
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
                    '上下拖拽测试栈物理手感（上次落点：${_lastTarget.name}）',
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
      ('推荐池', controller.recommendItems.length, scheme.primary),
      ('云端收藏', controller.activeBookmarkList.length, scheme.secondary),
      ('本地留存', controller.keptIds.length, scheme.tertiary),
      ('浏览历史', controller.browseHistory.length, scheme.primaryContainer),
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
              '资产与行为分布',
              style: Theme.of(
                context,
              ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 10),
            for (final r in rows) ...[
              Row(
                children: [
                  SizedBox(width: 68, child: Text(r.$1)),
                  Expanded(
                    child: LinearProgressIndicator(
                      value: (r.$2 / maxVal).clamp(0.0, 1.0),
                      color: r.$3,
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
