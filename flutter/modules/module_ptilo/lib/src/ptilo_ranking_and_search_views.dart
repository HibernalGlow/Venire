import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_booru_and_filter_dialogs.dart';
import 'ptilo_extra_dialogs.dart';
import 'ptilo_feature_dialogs.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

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

/// 统一多源搜索（Search V3 + 实时补全 + 三态工作区源覆写 + 按需标签池小库 + 瀑布流结果）。
class PtiloSearchView extends StatefulWidget {
  const PtiloSearchView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onOpenArtist,
    this.settingsStore,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName)? onOpenArtist;
  final PtiloSettingsStore? settingsStore;

  @override
  State<PtiloSearchView> createState() => _PtiloSearchViewState();
}

class _PtiloSearchViewState extends State<PtiloSearchView> {
  late final TextEditingController _queryController;
  final TextEditingController _poolSeedController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _queryController = TextEditingController(
      text: widget.controller.searchQuery,
    );
  }

  @override
  void dispose() {
    _queryController.dispose();
    _poolSeedController.dispose();
    super.dispose();
  }

  void _submitSearch(String q) {
    widget.controller.setSearchQuery(q);
    widget.controller.executeRemoteSearch(refresh: true);
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final results = c.searchResultArtworks;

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
                    Text(
                      t.ptilo.unified_search_v3_on_demand_tag_pool_library,
                      style: Theme.of(context).textTheme.headlineSmall
                          ?.copyWith(fontWeight: FontWeight.w700),
                    ),
                    const Spacer(),
                    if (c.loadingSearch)
                      const SizedBox(
                        width: 18,
                        height: 18,
                        child: FittedBox(child: M3EProgressIndicator.circular()),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        key: const ValueKey('ptilo_search_input'),
                        controller: _queryController,
                        decoration: InputDecoration(
                          hintText: t
                              .ptilo
                              .search_tags_titles_artists_or_boolean_expressions_ugoira_native_filter_supported,
                          prefixIcon: const Icon(Icons.search_rounded),
                          suffixIcon: IconButton(
                            icon: const Icon(Icons.clear_rounded),
                            onPressed: () {
                              _queryController.clear();
                              c.setSearchQuery('');
                            },
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(18),
                          ),
                        ),
                        onChanged: (val) {
                          c.setSearchQuery(val);
                          c.fetchAutocomplete(val);
                        },
                        onSubmitted: _submitSearch,
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filledTonal(
                      key: const ValueKey('ptilo_search_filter_sheet_btn'),
                      tooltip: '高级筛选',
                      onPressed: () => showPtiloSearchFilterSheet(
                        context,
                        widget.settingsStore ??
                            PtiloSettingsStore(client: c.client),
                        onApply: () => _submitSearch(_queryController.text),
                      ),
                      icon: const Icon(Icons.filter_list_rounded, size: 18),
                    ),
                    const SizedBox(width: 6),
                    IconButton.filledTonal(
                      key: const ValueKey('ptilo_search_tag_workspace_btn'),
                      tooltip: '标签工作台',
                      onPressed: () => showPtiloTagWorkspaceDialog(
                        context,
                        c,
                        onSearchTag: (tag) {
                          _queryController.text = tag;
                          _submitSearch(tag);
                        },
                      ),
                      icon: const Icon(Icons.label_important_outline_rounded,
                          size: 18),
                    ),
                    const SizedBox(width: 8),
                    FilledButton(
                      onPressed: () => _submitSearch(_queryController.text),
                      child: Text(t.ptilo.search),
                    ),
                  ],
                ),
                if (c.autocompleteSuggestions.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final suggestion in c.autocompleteSuggestions.take(8))
                        ActionChip(
                          avatar: const Icon(
                            Icons.north_west_rounded,
                            size: 14,
                          ),
                          label: Text(suggestion),
                          onPressed: () {
                            _queryController.text = suggestion;
                            _submitSearch(suggestion);
                          },
                        ),
                    ],
                  ),
                ],
                const SizedBox(height: 10),
                if (c.inheritedExternalSources.isNotEmpty) ...[
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Icon(
                                Icons.hub_rounded,
                                size: 18,
                                color: scheme.primary,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  t.ptilo
                                      .cross_site_sources_pixiv_prisma_c_enabledexternalsources_length_sites_inherited(
                                        ph1: c.enabledExternalSources.length,
                                      ),
                                  style: Theme.of(context).textTheme.titleSmall
                                      ?.copyWith(fontWeight: FontWeight.w700),
                                ),
                              ),
                              if (c.activeSearchSourceId == 'all_prisma')
                                FilterChip(
                                  label: Text(t.ptilo.md5_dedupe),
                                  selected: c.prismaDeduplicateByMd5,
                                  onSelected: c.togglePrismaMd5Deduplication,
                                ),
                              IconButton(
                                key: const ValueKey(
                                  'ptilo_search_provider_visibility_btn',
                                ),
                                tooltip: '图源搜索可见性配置',
                                onPressed: () {
                                  final store =
                                      widget.settingsStore ??
                                      PtiloSettingsStore(client: c.client);
                                  showSearchProviderVisibilityDialog(
                                    context,
                                    store,
                                    [
                                      'pixiv',
                                      'all_prisma',
                                      for (final s
                                          in c.inheritedExternalSources)
                                        s.descriptor.id,
                                    ],
                                  );
                                },
                                icon: const Icon(Icons.tune_rounded, size: 18),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              ChoiceChip(
                                key: const ValueKey('ptilo_src_pixiv'),
                                label: Text(t.ptilo.pixiv_native),
                                selected: c.activeSearchSourceId == 'pixiv',
                                onSelected: (_) =>
                                    c.selectSearchSource('pixiv'),
                              ),
                              ChoiceChip(
                                key: const ValueKey('ptilo_src_all_prisma'),
                                label: Text(
                                  t.ptilo.prisma_cross_site_aggregation,
                                ),
                                selected:
                                    c.activeSearchSourceId == 'all_prisma',
                                onSelected: (_) =>
                                    c.selectSearchSource('all_prisma'),
                              ),
                              for (final src in c.enabledExternalSources)
                                ChoiceChip(
                                  key: ValueKey(
                                    'ptilo_src_${src.descriptor.id}',
                                  ),
                                  label: Text(src.descriptor.displayName),
                                  selected:
                                      c.activeSearchSourceId ==
                                      src.descriptor.id,
                                  onSelected: (_) => c.selectSearchSource(
                                    src.descriptor.id,
                                  ),
                                ),
                            ],
                          ),
                          if (c.activeSearchSourceId != 'pixiv' &&
                              c.activeSearchSourceId != 'all_prisma') ...[
                            Builder(
                              builder: (context) {
                                final activeSrc = c.sourceRegistry.byId(
                                  c.activeSearchSourceId,
                                );
                                final services =
                                    activeSrc?.descriptor.supportedServices ??
                                    const [];
                                if (services.isEmpty) {
                                  return const SizedBox.shrink();
                                }
                                return Padding(
                                  padding: const EdgeInsets.only(top: 8),
                                  child: Wrap(
                                    spacing: 6,
                                    runSpacing: 6,
                                    children: [
                                      for (final svc in services)
                                        FilterChip(
                                          label: Text(svc.label),
                                          selected:
                                              c.activeCreatorService == svc,
                                          onSelected: (_) =>
                                              c.selectCreatorService(svc),
                                        ),
                                    ],
                                  ),
                                );
                              },
                            ),
                          ],
                          if (c.activeTranslatedQuery != null) ...[
                            const SizedBox(height: 8),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: scheme.surfaceContainerHigh,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    t.ptilo
                                        .dialect_translation_c_activetranslatedquery_requestpreview(
                                          ph1: c
                                              .activeTranslatedQuery!
                                              .requestPreview,
                                        ),
                                    style: Theme.of(context)
                                        .textTheme
                                        .bodySmall
                                        ?.copyWith(
                                          fontFamily: 'monospace',
                                          color: scheme.primary,
                                        ),
                                  ),
                                  for (final note
                                      in c.activeTranslatedQuery!.notes)
                                    Text(
                                      '• $note',
                                      style: Theme.of(context)
                                          .textTheme
                                          .bodySmall
                                          ?.copyWith(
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
                                icon: const Icon(
                                  Icons.storage_rounded,
                                  size: 16,
                                ),
                                label: Text(
                                  t
                                      .ptilo
                                      .one_click_save_as_a_pure_kotlin_local_tag_pool,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                ],
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final lens in PtiloMediaLens.values)
                      ChoiceChip(
                        label: Text(lens.label),
                        selected: c.searchMediaType == lens,
                        onSelected: (_) => c.setSearchMediaType(lens),
                      ),
                    FilterChip(
                      label: Text(t.ptilo.hide_ai),
                      selected: c.searchHideAi,
                      onSelected: (v) => c.setSearchFilters(hideAi: v),
                    ),
                    FilterChip(
                      label: Text(t.ptilo.all_ages_only),
                      selected: c.searchHideR18,
                      onSelected: (v) => c.setSearchFilters(hideR18: v),
                    ),
                    for (final mode in PtiloSearchProviderOverride.values)
                      FilterChip(
                        label: Text(t.ptilo.entry_mode_label(ph1: mode.label)),
                        selected: c.searchEntryOverride == mode,
                        onSelected: (_) =>
                            c.setSearchProviderOverrides(entry: mode),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final kw in c.pinnedKeywords)
                      ActionChip(
                        avatar: Icon(
                          Icons.push_pin_rounded,
                          size: 14,
                          color: scheme.primary,
                        ),
                        label: Text(kw),
                        onPressed: () {
                          _queryController.text = kw;
                          _submitSearch(kw);
                        },
                      ),
                  ],
                ),
                const SizedBox(height: 14),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                t
                                    .ptilo
                                    .on_demand_tag_pool_library_pure_kotlin_5_table_inverted_index_bypasses_danbooru_moebooru_tag_limits,
                                style: Theme.of(context).textTheme.titleSmall
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                            ),
                            TextButton.icon(
                              key: const ValueKey('ptilo_search_pools_sheet_btn'),
                              onPressed: () =>
                                  showSharedLocalCollectionPoolSheet(context, c),
                              icon: const Icon(Icons.layers_rounded, size: 16),
                              label: const Text('管理全部池'),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                key: const ValueKey('ptilo_pool_seed_input'),
                                controller: _poolSeedController,
                                decoration: InputDecoration(
                                  isDense: true,
                                  hintText: t
                                      .ptilo
                                      .enter_a_seed_tag_e_g_ptilopsis_arknights,
                                  border: const OutlineInputBorder(),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            FilledButton(
                              key: const ValueKey('ptilo_pool_create_btn'),
                              onPressed: () async {
                                final seed = _poolSeedController.text.trim();
                                if (seed.isEmpty) return;
                                await c.createLocalPool(
                                  sourceId: 'danbooru',
                                  seedQuery: seed,
                                  name: t.ptilo.tag_pool_seed(ph1: seed),
                                );
                                _poolSeedController.clear();
                              },
                              child: Text(t.ptilo.create_tag_pool),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        for (final pool in c.localPools)
                          ListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            leading: const Icon(Icons.storage_rounded),
                            title: Text('${pool.name} (${pool.sourceId})'),
                            subtitle: Text(
                              t.ptilo
                                  .seed_pool_seedquery_status_pool_status_collected_pool_artworkcount(
                                    ph1: pool.seedQuery,
                                    ph2: pool.status,
                                    ph3: pool.artworkCount,
                                  ),
                            ),
                            trailing: IconButton(
                              icon: const Icon(Icons.delete_outline_rounded),
                              onPressed: () => c.deleteLocalPool(pool.poolId),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        if (c.activeSearchSourceId == 'pixiv') ...[
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
            sliver: SliverToBoxAdapter(
              child: Text(
                t.ptilo.search_results_results_length(ph1: results.length),
                style: Theme.of(context).textTheme.titleSmall
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              20,
              0,
              20,
              c.searchNextCursor != null ? 0 : 96,
            ),
            sliver: SliverLayoutBuilder(
              builder: (context, constraints) {
                final cols = computeAdaptiveColumnCount(
                  viewportWidth: constraints.crossAxisExtent,
                  layoutMode: c.layoutMode,
                  densityOffset: c.densityOffset,
                );
                return PtiloSliverMasonryGrid<PtiloArtworkItem>(
                  items: results,
                  columnCount: cols,
                  itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
                    artwork: art,
                    client: c.client,
                    sourcePrefix: 'search',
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
                    onOpenArtist: () {
                      if (widget.onOpenArtist != null) {
                        widget.onOpenArtist!(art.artistId, art.artistName);
                      } else {
                        c.openArtistBubble(art.artistId, art.artistName);
                      }
                    },
                    onQuickDownload: () => c.enqueueDownload(art),
                  ),
                );
              },
            ),
          ),
        ] else ...[
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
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
                    t
                        .ptilo
                        .prisma_inherited_site_results_c_activeexternalworks_length(
                          ph1: c.activeExternalWorks.length,
                        ),
                    style: Theme.of(context).textTheme.titleSmall
                        ?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              20,
              0,
              20,
              (c.activeExternalHasNextPage || c.searchNextCursor != null)
                  ? 0
                  : 96,
            ),
            sliver: SliverList.builder(
              itemCount: c.activeExternalWorks.length,
              itemBuilder: (context, index) {
                final work = c.activeExternalWorks[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: Color(work.accentTopHex),
                      child: Text(
                        work.sourceDisplayName.substring(0, 1),
                        style: const TextStyle(color: Colors.white),
                      ),
                    ),
                    title: Text(
                      c.translationEnabled && work.translatedTitle != null
                          ? work.translatedTitle!
                          : work.title,
                    ),
                    subtitle: Text(
                      '${work.sourceDisplayName} · ${work.artistName} · ${work.kind.label}'
                      '${work.attachments.isNotEmpty ? ' · ${work.attachments.length} 附件' : ''}'
                      '${work.chapters.isNotEmpty ? t.ptilo.work_chapters_length_chapters(ph1: work.chapters.length) : ''}',
                    ),
                    trailing: Text('${work.score} ★'),
                    onTap: () =>
                        widget.onOpenDetail(c.externalWorkToArtworkItem(work)),
                  ),
                );
              },
            ),
          ),
          if (c.activeExternalHasNextPage)
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                20,
                12,
                20,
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
        ],
        if (c.searchNextCursor != null)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 96),
            sliver: SliverToBoxAdapter(
              child: Center(
                child: FilledButton.tonal(
                  onPressed: c.loadingSearch
                      ? null
                      : () => c.executeRemoteSearch(refresh: false),
                  child: const Text('加载更多搜索结果'),
                ),
              ),
            ),
          ),
      ],
    );
  }
}
