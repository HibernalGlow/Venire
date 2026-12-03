import 'package:flutter/material.dart';

import 'ptilo_workspace_controller.dart';

/// 12 维 Pixiv 榜单 + 本地热度榜无损二次筛选视图（对齐 Ptilo 榜单页与 `LocalRankingSecondaryFilter`）。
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
        // 无损二次筛选条（不修改预设，支持原生 ugoira 与 AI 过滤）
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
        const SizedBox(height: 12),
        for (var i = 0; i < items.length; i++)
          Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: scheme.primaryContainer,
                child: Text(
                  '#${i + 1}',
                  style: TextStyle(
                    color: scheme.onPrimaryContainer,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              title: Text(
                items[i].displayTitle(
                  controller.translationStyle,
                  controller.translationEnabled,
                ),
              ),
              subtitle: Text(
                '${items[i].artistName} · ${items[i].mediaType.label} · ${items[i].bookmarkCount} 收藏',
              ),
              trailing: Wrap(
                spacing: 6,
                children: [
                  IconButton(
                    tooltip: '本地留存 Keep',
                    onPressed: () => controller.toggleKeep(items[i]),
                    icon: Icon(
                      controller.keptIds.contains(items[i].numericId)
                          ? Icons.bookmark_added_rounded
                          : Icons.bookmark_add_outlined,
                    ),
                  ),
                  FilledButton.tonal(
                    onPressed: () => onOpenDetail(items[i]),
                    child: const Text('详情'),
                  ),
                ],
              ),
              onTap: () => onOpenArtist(items[i].artistId, items[i].artistName),
            ),
          ),
      ],
    );
  }
}

/// 统一多源搜索（Search V3 + 三态工作区源覆写 + 按需标签池小库）。
class PtiloSearchView extends StatefulWidget {
  const PtiloSearchView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;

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

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final results = c.searchResultArtworks;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '统一搜索 V3 · 按需标签池小库',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        TextField(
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
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(18)),
          ),
          onChanged: c.setSearchQuery,
          onSubmitted: c.setSearchQuery,
        ),
        const SizedBox(height: 10),
        // 三态工作区搜索源覆写 + 媒体类型筛选（含原生 ugoira）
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
            for (final mode in PtiloSearchProviderOverride.values)
              FilterChip(
                label: Text('入口:${mode.label}'),
                selected: c.searchEntryOverride == mode,
                onSelected: (_) => c.setSearchProviderOverrides(entry: mode),
              ),
          ],
        ),
        const SizedBox(height: 10),
        // 置顶关键词与历史
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            for (final kw in c.pinnedKeywords)
              ActionChip(
                avatar: Icon(Icons.push_pin_rounded, size: 14, color: scheme.primary),
                label: Text(kw),
                onPressed: () {
                  _queryController.text = kw;
                  c.setSearchQuery(kw);
                },
              ),
          ],
        ),
        const SizedBox(height: 14),
        // 按需标签池小库（直连纯血 Kotlin Room v14 5 表契约）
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
        const SizedBox(height: 12),
        Text(
          '搜索结果（${results.length}）',
          style: Theme.of(context).textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 8),
        for (final art in results)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text(
                art.displayTitle(c.translationStyle, c.translationEnabled),
              ),
              subtitle: Text(
                '${art.artistName} · ${art.mediaType.label} · #${art.tags.join(' #')}',
              ),
              trailing: Text('${art.bookmarkCount} ♥'),
              onTap: () => widget.onOpenDetail(art),
            ),
          ),
      ],
    );
  }
}
