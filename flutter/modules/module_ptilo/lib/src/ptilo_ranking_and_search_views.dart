import 'package:flutter/material.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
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
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            Icon(Icons.leaderboard_rounded, color: scheme.primary),
            const SizedBox(width: 8),
            Text(
              '12 维榜单与本地热度榜',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const Spacer(),
            if (controller.loadingRanking)
              const SizedBox(
                width: 18,
                height: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            const SizedBox(width: 8),
            Chip(label: Text('${items.length} 件匹配')),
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
                  '无损二次筛选（仅过滤当前结果，不改动采集预设）',
                  style: Theme.of(context).textTheme.labelLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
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
                            controller.updateSecondaryFilter(mediaType: lens),
                      ),
                    FilterChip(
                      label: const Text('隐藏 AI'),
                      selected: controller.secondaryHideAi,
                      onSelected: (v) =>
                          controller.updateSecondaryFilter(hideAi: v),
                    ),
                    FilterChip(
                      label: const Text('隐藏已收藏'),
                      selected: controller.secondaryHideBookmarked,
                      onSelected: (v) =>
                          controller.updateSecondaryFilter(hideBookmarked: v),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        if (items.isEmpty && !controller.loadingRanking)
          Center(
            child: Padding(
              padding: const EdgeInsets.all(36),
              child: Column(
                children: [
                  Text(
                    '当前榜单暂无匹配作品',
                    style: TextStyle(color: scheme.onSurfaceVariant),
                  ),
                  const SizedBox(height: 10),
                  FilledButton.tonal(
                    onPressed: () => controller.loadRankingFeed(
                      controller.activeRanking,
                      refresh: true,
                    ),
                    child: const Text('重新拉取榜单'),
                  ),
                ],
              ),
            ),
          )
        else
          LayoutBuilder(
            builder: (context, constraints) {
              final cols = computeAdaptiveColumnCount(
                viewportWidth: constraints.maxWidth,
                layoutMode: controller.layoutMode,
                densityOffset: controller.densityOffset,
              );
              return PtiloMasonryGrid<PtiloArtworkItem>(
                items: items,
                columnCount: cols,
                aspectRatioOf: (art) => computePtiloAspectRatio(
                  width: art.width,
                  height: art.height,
                  mode: controller.cardAspectMode,
                ),
                extraHeightWeight:
                    controller.cardInfoStyle == PtiloCardInfoStyle.below
                    ? 0.35
                    : 0.0,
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
                  onOpenArtist: () => onOpenArtist(art.artistId, art.artistName),
                  onQuickDownload: () => controller.enqueueDownload(art),
                ),
              );
            },
          ),
        if (controller.rankingNextCursor != null) ...[
          const SizedBox(height: 16),
          Center(
            child: FilledButton.tonal(
              onPressed: controller.loadingRanking
                  ? null
                  : () => controller.loadRankingFeed(controller.activeRanking),
              child: const Text('加载更多榜单作品'),
            ),
          ),
        ],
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
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName)? onOpenArtist;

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

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            Text(
              '统一搜索 V3 · 按需标签池小库',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const Spacer(),
            if (c.loadingSearch)
              const SizedBox(
                width: 18,
                height: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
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
                  hintText: '搜索标签、标题、画师或布尔表达式（支持 ugoira 原生筛选）',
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
            FilledButton(
              onPressed: () => _submitSearch(_queryController.text),
              child: const Text('搜索'),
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
                  avatar: const Icon(Icons.north_west_rounded, size: 14),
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
                      Icon(Icons.hub_rounded, size: 18, color: scheme.primary),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          '跨站图源（Pixiv + Prisma 继承 ${c.enabledExternalSources.length} 站）',
                          style: Theme.of(context).textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      if (c.activeSearchSourceId == 'all_prisma')
                        FilterChip(
                          label: const Text('MD5 去重'),
                          selected: c.prismaDeduplicateByMd5,
                          onSelected: c.togglePrismaMd5Deduplication,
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
                        label: const Text('Pixiv 原生'),
                        selected: c.activeSearchSourceId == 'pixiv',
                        onSelected: (_) => c.selectSearchSource('pixiv'),
                      ),
                      ChoiceChip(
                        key: const ValueKey('ptilo_src_all_prisma'),
                        label: const Text('Prisma 跨站聚合'),
                        selected: c.activeSearchSourceId == 'all_prisma',
                        onSelected: (_) => c.selectSearchSource('all_prisma'),
                      ),
                      for (final src in c.enabledExternalSources)
                        ChoiceChip(
                          key: ValueKey('ptilo_src_${src.descriptor.id}'),
                          label: Text(src.descriptor.displayName),
                          selected: c.activeSearchSourceId == src.descriptor.id,
                          onSelected: (_) =>
                              c.selectSearchSource(src.descriptor.id),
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
                            activeSrc?.descriptor.supportedServices ?? const [];
                        if (services.isEmpty) return const SizedBox.shrink();
                        return Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              for (final svc in services)
                                FilterChip(
                                  label: Text(svc.label),
                                  selected: c.activeCreatorService == svc,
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
                            '方言转译：${c.activeTranslatedQuery!.requestPreview}',
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              fontFamily: 'monospace',
                              color: scheme.primary,
                            ),
                          ),
                          for (final note in c.activeTranslatedQuery!.notes)
                            Text(
                              '• $note',
                              style: Theme.of(context).textTheme.bodySmall
                                  ?.copyWith(color: scheme.onSurfaceVariant),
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
                        label: const Text('一键转存为纯血 Kotlin 本地标签池'),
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
              label: const Text('隐藏 AI'),
              selected: c.searchHideAi,
              onSelected: (v) => c.setSearchFilters(hideAi: v),
            ),
            FilterChip(
              label: const Text('仅全年龄'),
              selected: c.searchHideR18,
              onSelected: (v) => c.setSearchFilters(hideR18: v),
            ),
            for (final mode in PtiloSearchProviderOverride.values)
              FilterChip(
                label: Text('入口:${mode.label}'),
                selected: c.searchEntryOverride == mode,
                onSelected: (_) => c.setSearchProviderOverrides(entry: mode),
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
                Text(
                  '按需标签池小库（纯血 Kotlin 5 表倒排索引 · 绕开 Danbooru/Moebooru 标签上限）',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        key: const ValueKey('ptilo_pool_seed_input'),
                        controller: _poolSeedController,
                        decoration: const InputDecoration(
                          isDense: true,
                          hintText: '输入种子标签（如 ptilopsis_(arknights)）',
                          border: OutlineInputBorder(),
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
                          name: '标签池 · $seed',
                        );
                        _poolSeedController.clear();
                      },
                      child: const Text('创建标签池'),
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
                      '种子: ${pool.seedQuery} · 状态: ${pool.status} · 已采 ${pool.artworkCount} 件',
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
        const SizedBox(height: 14),
        if (c.activeSearchSourceId == 'pixiv') ...[
          Text(
            '搜索结果（${results.length}）',
            style: Theme.of(
              context,
            ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 10),
          LayoutBuilder(
            builder: (context, constraints) {
              final cols = computeAdaptiveColumnCount(
                viewportWidth: constraints.maxWidth,
                layoutMode: c.layoutMode,
                densityOffset: c.densityOffset,
              );
              return PtiloMasonryGrid<PtiloArtworkItem>(
                items: results,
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
        ] else ...[
          Text(
            'Prisma 继承站点结果（${c.activeExternalWorks.length}）',
            style: Theme.of(
              context,
            ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 10),
          for (final work in c.activeExternalWorks)
            Card(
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
                  '${work.chapters.isNotEmpty ? ' · ${work.chapters.length} 话' : ''}',
                ),
                trailing: Text('${work.score} ★'),
                onTap: () =>
                    widget.onOpenDetail(c.externalWorkToArtworkItem(work)),
              ),
            ),
        ],
        if (c.searchNextCursor != null) ...[
          const SizedBox(height: 16),
          Center(
            child: FilledButton.tonal(
              onPressed: c.loadingSearch
                  ? null
                  : () => c.executeRemoteSearch(refresh: false),
              child: const Text('加载更多搜索结果'),
            ),
          ),
        ],
      ],
    );
  }
}
