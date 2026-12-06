import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_widget_board/venire_widget_board.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_async_image.dart';
import 'ptilo_booru_and_filter_dialogs.dart';
import 'ptilo_search_board_widgets.dart';
import 'ptilo_workspace_controller.dart';

/// 5. 「热门标签趋势」小组件（4×2，PRIMARY，1:1 对齐 `TrendingTagsWidgetContent`）
class PtiloSearchTrendingTagsWidgetCard extends StatelessWidget {
  const PtiloSearchTrendingTagsWidgetCard({
    super.key,
    required this.controller,
    required this.isCompact,
    required this.onSearchTag,
    this.isEditing = false,
  });

  final PtiloWorkspaceController controller;
  final bool isCompact;
  final ValueChanged<String> onSearchTag;
  final bool isEditing;

  static const _fallbackTrending = [
    ('オリジナル', '原创', Color(0xFF47573D), Color(0xFF202A1B)),
    ('風景', '风景', Color(0xFF1E5E63), Color(0xFF0E2C2F)),
    ('アークナイツ', '明日方舟', Color(0xFF4F5D75), Color(0xFF212836)),
    ('厚塗り', '厚涂', Color(0xFF5A6B36), Color(0xFF232C18)),
    ('女の子', '少女', Color(0xFF3E631D), Color(0xFF1B2B0D)),
    ('サイバーパンク', '赛博雨夜', Color(0xFF2D6C70), Color(0xFF143235)),
  ];

  @override
  Widget build(BuildContext context) {
    final liveTags = controller.trendingTags;
    final total = liveTags.isNotEmpty
        ? liveTags.length
        : _fallbackTrending.length;

    return PtiloSearchWidgetCardShell(
      widgetId: 'search_trending_tags',
      icon: Icons.palette_rounded,
      title: '热门标签趋势',
      subtitle: isCompact ? null : '全站实时热门标签 · 点击快速检索',
      badgeText: '$total 个趋势',
      accentRole: WidgetAccentRole.primary,
      isEditing: isEditing,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final minCell = isCompact ? 130.0 : 148.0;
          final crossCount = (constraints.maxWidth / minCell).floor().clamp(
            2,
            6,
          );
          final itemCount = liveTags.isNotEmpty
              ? liveTags.length.clamp(0, 12)
              : _fallbackTrending.length;

          return GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: crossCount,
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
              childAspectRatio: 1.15,
            ),
            itemCount: itemCount,
            itemBuilder: (context, idx) {
              if (liveTags.isNotEmpty) {
                final item = liveTags[idx];
                final colors =
                    _fallbackTrending[idx % _fallbackTrending.length];
                return _TrendingTagCoverTile(
                  tag: item.tag,
                  translatedName: item.translatedName,
                  previewUrl: item.previewUrl,
                  topColor: colors.$3,
                  bottomColor: colors.$4,
                  controller: controller,
                  onTap: () => onSearchTag(item.tag),
                );
              }
              final fb = _fallbackTrending[idx];
              return _TrendingTagCoverTile(
                tag: fb.$1,
                translatedName: fb.$2,
                previewUrl: '',
                topColor: fb.$3,
                bottomColor: fb.$4,
                controller: controller,
                onTap: () => onSearchTag(fb.$2),
              );
            },
          );
        },
      ),
    );
  }
}

class _TrendingTagCoverTile extends StatelessWidget {
  const _TrendingTagCoverTile({
    required this.tag,
    required this.translatedName,
    required this.previewUrl,
    required this.topColor,
    required this.bottomColor,
    required this.controller,
    required this.onTap,
  });

  final String tag;
  final String? translatedName;
  final String previewUrl;
  final Color topColor;
  final Color bottomColor;
  final PtiloWorkspaceController controller;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      borderRadius: BorderRadius.circular(18),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Stack(
          fit: StackFit.expand,
          children: [
            PtiloAsyncImage(
              url: previewUrl,
              client: controller.client,
              fit: BoxFit.cover,
              fallbackTopColor: topColor,
              fallbackBottomColor: bottomColor,
            ),
            Align(
              alignment: Alignment.bottomLeft,
              child: Container(
                width: double.infinity,
                color: Colors.black.withValues(alpha: 0.58),
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '#$tag',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (translatedName != null &&
                        translatedName!.isNotEmpty &&
                        translatedName != tag)
                      Text(
                        translatedName!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: Colors.white.withValues(alpha: 0.82),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Tab 2: 「本地」离线热度采集榜与按需标签池小库（对齐 CMP `PtiloLocalRankingContent` + `SharedLocalCollectionPoolDialog`）。
class PtiloSearchLocalTabContent extends StatelessWidget {
  const PtiloSearchLocalTabContent({
    super.key,
    required this.controller,
    required this.poolSeedController,
    required this.onGoToSearch,
    required this.onApplyPreset,
  });

  final PtiloWorkspaceController controller;
  final TextEditingController poolSeedController;
  final VoidCallback onGoToSearch;
  final ValueChanged<PtiloSearchPreset> onApplyPreset;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final presets = controller.searchPresets;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PtiloSearchWidgetCardShell(
          widgetId: 'local_ranking_strip',
          icon: Icons.leaderboard_rounded,
          title: '本地热度榜预设',
          subtitle: '基于已保存搜索预设的离线采集热度排行',
          badgeText: presets.isNotEmpty ? '${presets.length} 个预设' : null,
          accentRole: WidgetAccentRole.secondary,
          child: presets.isEmpty
              ? Row(
                  children: [
                    Expanded(
                      child: Text(
                        '暂无搜索预设。请先在「搜索」中保存预设，即可在此切换并生成本地热度榜。',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                    FilledButton.tonal(
                      onPressed: onGoToSearch,
                      child: const Text('去搜索'),
                    ),
                  ],
                )
              : Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final preset in presets)
                      ChoiceChip(
                        label: Text(
                          preset.collectedCount != null
                              ? '${preset.name} (${preset.collectedCount}篇)'
                              : preset.name,
                        ),
                        selected: controller.activeSearchPresetId == preset.id,
                        shape: const StadiumBorder(),
                        onSelected: (_) => onApplyPreset(preset),
                      ),
                  ],
                ),
        ),
        const SizedBox(height: 12),
        PtiloSearchWidgetCardShell(
          widgetId: 'local_tag_pools',
          icon: Icons.storage_rounded,
          title: '按需标签池小库',
          subtitle: '纯血 Kotlin 5 表倒排索引 · 绕开 Danbooru/Moebooru 标签上限',
          badgeText: '${controller.localPools.length} 个池',
          accentRole: WidgetAccentRole.primary,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      key: const ValueKey('ptilo_pool_seed_input'),
                      controller: poolSeedController,
                      decoration: InputDecoration(
                        isDense: true,
                        hintText:
                            t.ptilo.enter_a_seed_tag_e_g_ptilopsis_arknights,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    key: const ValueKey('ptilo_pool_create_btn'),
                    onPressed: () async {
                      final seed = poolSeedController.text.trim();
                      if (seed.isEmpty) return;
                      await controller.createLocalPool(
                        sourceId: 'danbooru',
                        seedQuery: seed,
                        name: t.ptilo.tag_pool_seed(ph1: seed),
                      );
                      poolSeedController.clear();
                    },
                    child: Text(t.ptilo.create_tag_pool),
                  ),
                  const SizedBox(width: 6),
                  TextButton.icon(
                    onPressed: () =>
                        showSharedLocalCollectionPoolSheet(context, controller),
                    icon: const Icon(Icons.layers_rounded, size: 16),
                    label: const Text('管理全部'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              for (final pool in controller.localPools)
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
                    onPressed: () => controller.deleteLocalPool(pool.poolId),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
