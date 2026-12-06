import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_search_view.dart';

/// 12 维 Pixiv 榜单 + 本地热度榜无损二次筛选视图（真实瀑布流作品卡片 + 排名徽章）。
class PtiloRankingView extends StatelessWidget {
  const PtiloRankingView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    required this.onOpenArtist,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName) onOpenArtist;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final items = controller.filteredRankingArtworks;
    return CustomScrollView(
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 14),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Icon(Icons.leaderboard_rounded, color: scheme.primary),
                    const SizedBox(width: 8),
                    Text(
                      t.ptilo.s_12_dimension_rankings_local_popularity_ranking,
                      style: Theme.of(context).textTheme.headlineSmall
                          ?.copyWith(fontWeight: FontWeight.w700),
                    ),
                    const Spacer(),
                    if (controller.loadingRanking)
                      const SizedBox(
                        width: 18,
                        height: 18,
                        child: FittedBox(child: M3EProgressIndicator.circular()),
                      ),
                    const SizedBox(width: 8),
                    ActionChip(
                      key: const ValueKey('ptilo_ranking_date_picker_btn'),
                      avatar: const Icon(Icons.calendar_today_rounded, size: 15),
                      label: Text(controller.rankingDate ?? '今日榜单'),
                      onPressed: () async {
                        final now = DateTime.now();
                        final initial =
                            DateTime.tryParse(controller.rankingDate ?? '') ??
                            now;
                        final picked = await showDatePicker(
                          context: context,
                          initialDate: initial,
                          firstDate: DateTime(2007, 9, 10),
                          lastDate: now,
                        );
                        if (picked != null) {
                          final iso =
                              '${picked.year.toString().padLeft(4, '0')}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}';
                          controller.setRankingDate(iso);
                        }
                      },
                    ),
                    if (controller.rankingDate != null) ...[
                      const SizedBox(width: 4),
                      IconButton(
                        key: const ValueKey('ptilo_ranking_date_clear_btn'),
                        tooltip: '回到今日榜单',
                        icon: const Icon(Icons.close_rounded, size: 18),
                        onPressed: () => controller.setRankingDate(null),
                      ),
                    ],
                    const SizedBox(width: 8),
                    Chip(
                      label: Text(t.ptilo.items_length_matches(ph1: items.length)),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      for (final dim in PtiloRankingDimension.values)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(dim.label),
                            selected: controller.activeRanking == dim,
                            onSelected: (_) => controller.setActiveRanking(dim),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          t
                              .ptilo
                              .lossless_secondary_filter_only_filters_current_results_collection_presets_unchanged,
                          style: Theme.of(context).textTheme.labelLarge
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            for (final lens in PtiloMediaLens.values)
                              FilterChip(
                                label: Text(lens.label),
                                selected: controller.secondaryMediaType == lens,
                                onSelected: (_) =>
                                    controller.updateSecondaryFilter(
                                      mediaType: lens,
                                    ),
                              ),
                            FilterChip(
                              label: Text(t.ptilo.hide_ai),
                              selected: controller.secondaryHideAi,
                              onSelected: (v) =>
                                  controller.updateSecondaryFilter(hideAi: v),
                            ),
                            FilterChip(
                              label: Text(t.ptilo.hide_bookmarked),
                              selected: controller.secondaryHideBookmarked,
                              onSelected: (v) =>
                                  controller.updateSecondaryFilter(
                                    hideBookmarked: v,
                                  ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        if (items.isEmpty && !controller.loadingRanking)
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              20,
              0,
              20,
              controller.rankingNextCursor != null ? 0 : 96,
            ),
            sliver: SliverToBoxAdapter(
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(36),
                  child: Column(
                    children: [
                      Text(
                        t.ptilo.no_matching_artworks_in_this_ranking,
                        style: TextStyle(color: scheme.onSurfaceVariant),
                      ),
                      const SizedBox(height: 10),
                      FilledButton.tonal(
                        onPressed: () => controller.loadRankingFeed(
                          controller.activeRanking,
                          refresh: true,
                        ),
                        child: Text(t.ptilo.re_fetch_ranking),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          )
        else
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              20,
              0,
              20,
              controller.rankingNextCursor != null ? 0 : 96,
            ),
            sliver: SliverLayoutBuilder(
              builder: (context, constraints) {
                final cols = computeAdaptiveColumnCount(
                  viewportWidth: constraints.crossAxisExtent,
                  layoutMode: controller.layoutMode,
                  densityOffset: controller.densityOffset,
                );
                return PtiloSliverMasonryGrid<PtiloArtworkItem>(
                  items: items,
                  columnCount: cols,
                  itemBuilder: (context, art, index) => PtiloOverlayArtworkCard(
                    artwork: art,
                    client: controller.client,
                    sourcePrefix: 'rank',
                    rankBadge: index + 1,
                    bookmarkCue: controller.bookmarkCue,
                    bookmarked: controller.bookmarkedIds.contains(art.id),
                    isKept: controller.keptIds.contains(art.numericId),
                    infoStyle: controller.cardInfoStyle,
                    enableMultiCarousel: controller.masonryMultiImageCarousel,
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
                    onQuickDownload: () => controller.enqueueDownload(art),
                  ),
                );
              },
            ),
          ),
        if (controller.rankingNextCursor != null)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 96),
            sliver: SliverToBoxAdapter(
              child: Center(
                child: FilledButton.tonal(
                  onPressed: controller.loadingRanking
                      ? null
                      : () =>
                            controller.loadRankingFeed(controller.activeRanking),
                  child: Text(t.ptilo.load_more_ranking_artworks),
                ),
              ),
            ),
          ),
      ],
    );
  }
}


