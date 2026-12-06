import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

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
                Text(t.ptilo.the_r_18_channel_is_currently_hidden),
                const SizedBox(height: 10),
                FilledButton.tonal(
                  onPressed: () =>
                      settingsStore.setValue('browsing.showR18Tab', true),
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

    return CustomScrollView(
      key: const ValueKey('ptilo_r18_page'),
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 12),
          sliver: SliverToBoxAdapter(
            child: Row(
              children: [
                const Icon(Icons.local_fire_department_rounded),
                const SizedBox(width: 8),
                Text(
                  t.ptilo.r_18_featured_channel_items_length(ph1: items.length),
                  style: Theme.of(context).textTheme.headlineSmall
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
                const Spacer(),
                TextButton(
                  onPressed: () =>
                      settingsStore.setValue('browsing.showR18Tab', false),
                  child: Text(t.ptilo.hide_channel),
                ),
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 96),
          sliver: SliverLayoutBuilder(
            builder: (context, constraints) =>
                PtiloSliverMasonryGrid<PtiloArtworkItem>(
                  items: items,
                  columnCount: computeAdaptiveColumnCount(
                    viewportWidth: constraints.crossAxisExtent,
                    layoutMode: controller.layoutMode,
                    densityOffset: controller.densityOffset,
                  ),
                  itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
                    artwork: art,
                    client: controller.client,
                    sourcePrefix: 'r18',
                    bookmarkCue: controller.bookmarkCue,
                    bookmarked: controller.bookmarkedIds.contains(art.id),
                    isKept: controller.keptIds.contains(art.numericId),
                    aspectRatio: computePtiloAspectRatio(
                      width: art.width,
                      height: art.height,
                      mode: controller.cardAspectMode,
                    ),
                    favoriteTags: controller.favoriteTags,
                    blockedTags: controller.mutedTags.toSet(),
                    onOpenDetail: () => onOpenDetail(art),
                    onToggleBookmark: () => controller.toggleBookmark(art),
                    onOpenArtist: () =>
                        onOpenArtist(art.artistId, art.artistName),
                  ),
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
          t.ptilo.novel_recommendation_feed_novels_length(ph1: novels.length),
          style: Theme.of(context).textTheme.headlineSmall
              ?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 12),
        if (novels.isEmpty)
          Card(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: Text(
                  t
                      .ptilo
                      .no_novel_recommendations_yet_switch_to_the_novel_lens_in_the_recommendation_feed,
                ),
              ),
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
          t.ptilo.recommendation_batch_history_items_length(ph1: items.length),
          style: Theme.of(context).textTheme.headlineSmall
              ?.copyWith(fontWeight: FontWeight.w700),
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
