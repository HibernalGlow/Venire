import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_search_local_and_trending_widgets.dart';
import 'ptilo_workspace_controller.dart';

/// 跨图源 / Booru（Danbooru / Gelbooru / Wallhaven / Prisma）搜索结果 Sliver 组。
List<Widget> buildPtiloSearchExternalSlivers({
  required BuildContext context,
  required PtiloWorkspaceController controller,
  required double horizontalPad,
  required int booruFeedMode,
  required ValueChanged<int> onSelectBooruFeedMode,
  required ValueChanged<PtiloArtworkItem> onOpenDetail,
  void Function(String artistId, String artistName)? onOpenArtist,
}) {
  final scheme = Theme.of(context).colorScheme;
  final c = controller;
  final activeSrc = c.sourceRegistry.byId(c.activeSearchSourceId);
  final isBooru =
      c.activeSearchSourceId.startsWith('booru') ||
      activeSrc?.descriptor.category == ContentSourceCategory.booru;
  return [
    SliverPadding(
      padding: EdgeInsets.fromLTRB(horizontalPad, 0, horizontalPad, 10),
      sliver: SliverToBoxAdapter(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (isBooru) ...[
              PtiloBooruFeedModeStrip(
                selectedMode: booruFeedMode,
                onSelectMode: onSelectBooruFeedMode,
                onCycleLayout: c.cycleLayoutMode,
                onRefresh: () => c.executeRemoteSearch(refresh: true),
              ),
              const SizedBox(height: 8),
            ],
            if (c.activeSearchSourceId != 'all_prisma')
              Builder(
                builder: (context) {
                  final activeSrc = c.sourceRegistry.byId(
                    c.activeSearchSourceId,
                  );
                  final services =
                      activeSrc?.descriptor.supportedServices ?? const [];
                  if (services.isEmpty) return const SizedBox.shrink();
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final svc in services)
                          FilterChip(
                            label: Text(svc.label),
                            selected: c.activeCreatorService == svc,
                            shape: const StadiumBorder(),
                            onSelected: (_) => c.selectCreatorService(svc),
                          ),
                      ],
                    ),
                  );
                },
              ),
            if (c.activeTranslatedQuery != null) ...[
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerHigh,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t.ptilo
                          .dialect_translation_c_activetranslatedquery_requestpreview(
                            ph1: c.activeTranslatedQuery!.requestPreview,
                          ),
                      style: Theme.of(
                        context,
                      ).textTheme.bodySmall?.copyWith(color: scheme.primary),
                    ),
                    for (final note in c.activeTranslatedQuery!.notes)
                      Text(
                        '• $note',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              Align(
                alignment: Alignment.centerRight,
                child: FilledButton.tonalIcon(
                  key: const ValueKey('ptilo_prisma_to_pool_btn'),
                  onPressed: c.createLocalPoolFromActiveSource,
                  icon: const Icon(Icons.storage_rounded, size: 16),
                  label: Text(
                    t.ptilo.one_click_save_as_a_pure_kotlin_local_tag_pool,
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            if (c.activeExternalError != null) ...[
              Card(
                color: scheme.errorContainer,
                child: ListTile(
                  leading: Icon(
                    Icons.error_outline_rounded,
                    color: scheme.error,
                  ),
                  title: Text(c.activeExternalError!),
                  trailing: FilledButton.tonal(
                    key: const ValueKey('ptilo_external_retry_btn'),
                    onPressed: c.loadingSearch
                        ? null
                        : () => c.executeRemoteSearch(refresh: true),
                    child: Text(t.ptilo.retry),
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            Text(
              t.ptilo
                  .prisma_inherited_site_results_c_activeexternalworks_length(
                    ph1: c.activeExternalWorks.length,
                  ),
              style: Theme.of(
                context,
              ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            if (c.activeExternalBlacklistHiddenCount > 0 ||
                c.activeFanoutStats.isNotEmpty) ...[
              const SizedBox(height: 6),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  if (c.activeExternalBlacklistHiddenCount > 0)
                    Chip(
                      key: const ValueKey('ptilo_external_blacklist_chip'),
                      visualDensity: VisualDensity.compact,
                      avatar: const Icon(Icons.shield_outlined, size: 14),
                      label: Text(
                        '黑名单已过滤 ${c.activeExternalBlacklistHiddenCount} 项',
                      ),
                    ),
                  for (final stat in c.activeFanoutStats.take(6))
                    Chip(
                      key: ValueKey('ptilo_fanout_stat_${stat.sourceId}'),
                      visualDensity: VisualDensity.compact,
                      label: Text(
                        stat.error != null
                            ? '${stat.sourceId}: 失败'
                            : '${stat.sourceId}: ${stat.resultCount} (${stat.elapsedMs}ms${stat.retried ? '·重试' : ''})',
                      ),
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    ),
    SliverPadding(
      padding: EdgeInsets.fromLTRB(
        horizontalPad,
        0,
        horizontalPad,
        (c.activeExternalHasNextPage || c.searchNextCursor != null) ? 0 : 96,
      ),
      sliver: SliverLayoutBuilder(
        builder: (context, constraints) {
          final cols = computeAdaptiveColumnCount(
            viewportWidth: constraints.crossAxisExtent,
            layoutMode: c.layoutMode,
            densityOffset: c.densityOffset,
          );
          return PtiloSliverMasonryGrid(
            items: c.activeExternalWorks,
            columnCount: cols,
            itemBuilder: (context, work, _) {
              final art = c.externalWorkToArtworkItem(work);
              final badgeParts = <String>[
                work.sourceDisplayName,
                if (work.attachments.isNotEmpty)
                  '${work.attachments.length} 附件',
                if (work.chapters.isNotEmpty)
                  t.ptilo.work_chapters_length_chapters(
                    ph1: work.chapters.length,
                  ),
              ];
              return PtiloOverlayArtworkCard(
                artwork: art,
                client: c.client,
                sourcePrefix: 'ext_${work.sourceId}',
                metaBadge: badgeParts.join(' · '),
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
                onOpenDetail: () => onOpenDetail(art),
                onToggleBookmark: () => c.toggleBookmark(art),
                onOpenArtist: () {
                  if (onOpenArtist != null) {
                    onOpenArtist(art.artistId, art.artistName);
                  } else {
                    c.openArtistBubble(art.artistId, art.artistName);
                  }
                },
                onQuickDownload: () => c.enqueueDownload(art),
              );
            },
          );
        },
      ),
    ),
    if (c.activeExternalHasNextPage)
      SliverPadding(
        padding: EdgeInsets.fromLTRB(
          horizontalPad,
          12,
          horizontalPad,
          c.searchNextCursor != null ? 0 : 96,
        ),
        sliver: SliverToBoxAdapter(
          child: Center(
            child: FilledButton.tonal(
              key: const ValueKey('ptilo_external_load_more_btn'),
              onPressed: c.loadingSearch
                  ? null
                  : () => c.executeRemoteSearch(refresh: false),
              child: Text(t.ptilo.load_more_illustrations),
            ),
          ),
        ),
      ),
  ];
}
