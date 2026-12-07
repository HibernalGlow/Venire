import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

import '../i18n/strings.g.dart';
import 'ptilo_async_image.dart';
import 'ptilo_tag_action_menu.dart';
import 'ptilo_workspace_controller.dart';

/// CMP 基线「作品标签」Bento 卡：
/// - 单击/长按/右键/Shift+F10/无障碍打开标签菜单；
/// - 支持「多选」切换与批量操作（走 Rust `tags.plan_batch_actions` 剔除冗余项）；
/// - 支持「收起 / 展开」切换。
class PtiloDetailTagsBentoCard extends StatefulWidget {
  const PtiloDetailTagsBentoCard({
    super.key,
    required this.tags,
    required this.onTapTag,
    this.title = '作品标签',
    this.favoriteTags = const {},
    this.mutedTags = const {},
    this.onToggleFavoriteTag,
    this.onToggleMuteTag,
    this.onSearchTagFromMenu,
    this.client,
  });

  final List<String> tags;
  final ValueChanged<String> onTapTag;
  final String title;
  final Set<String> favoriteTags;
  final Set<String> mutedTags;
  final ValueChanged<String>? onToggleFavoriteTag;
  final ValueChanged<String>? onToggleMuteTag;
  final ValueChanged<String>? onSearchTagFromMenu;
  final PtiloCoreClient? client;

  @override
  State<PtiloDetailTagsBentoCard> createState() =>
      _PtiloDetailTagsBentoCardState();
}

class _PtiloDetailTagsBentoCardState extends State<PtiloDetailTagsBentoCard> {
  bool _multiSelectMode = false;
  bool _collapsed = false;
  final Set<String> _selectedTags = <String>{};

  void _toggleTagSelection(String tag) {
    setState(() {
      if (!_multiSelectMode) _multiSelectMode = true;
      if (!_selectedTags.remove(tag)) {
        _selectedTags.add(tag);
      }
    });
  }

  Future<Map<String, Object?>> _planBatch() async {
    final selected = _selectedTags.toList(growable: false);
    if (widget.client != null) {
      try {
        return await widget.client!.planTagBatchActionsRust(
          selectedTags: selected,
          favoriteTags: widget.favoriteTags.toList(growable: false),
          mutedTags: widget.mutedTags.toList(growable: false),
        );
      } catch (_) {}
    }
    return {
      'normalizedTags': selected,
      'toFavorite': [
        for (final t in selected)
          if (!widget.favoriteTags.contains(t)) t,
      ],
      'toMute': [
        for (final t in selected)
          if (!widget.mutedTags.contains(t)) t,
      ],
      'copyText': selected.join('\n'),
      'searchQuery': selected.join(' '),
    };
  }

  Future<void> _batchFavorite() async {
    final plan = await _planBatch();
    final toFav = (plan['toFavorite'] as List<Object?>? ?? const [])
        .whereType<String>();
    for (final tag in toFav) {
      widget.onToggleFavoriteTag?.call(tag);
    }
  }

  Future<void> _batchMute() async {
    final plan = await _planBatch();
    final toMute = (plan['toMute'] as List<Object?>? ?? const [])
        .whereType<String>();
    for (final tag in toMute) {
      widget.onToggleMuteTag?.call(tag);
    }
  }

  Future<void> _batchCopy() async {
    final plan = await _planBatch();
    final text = (plan['copyText'] as String?) ?? _selectedTags.join('\n');
    if (text.isNotEmpty) {
      await Clipboard.setData(ClipboardData(text: text));
    }
  }

  Future<void> _batchSearch() async {
    final plan = await _planBatch();
    final query = (plan['searchQuery'] as String?) ?? _selectedTags.join(' ');
    if (query.isNotEmpty) {
      (widget.onSearchTagFromMenu ?? widget.onTapTag)(query);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return DetailBentoSurface(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          DetailBentoSectionHeader(
            title: widget.title,
            countText: _multiSelectMode && _selectedTags.isNotEmpty
                ? '${_selectedTags.length}/${widget.tags.length}'
                : '${widget.tags.length}',
            trailing: [
              DetailMiniPill(
                key: const ValueKey('ptilo_detail_tags_multiselect_pill'),
                label: _multiSelectMode ? '完成' : '多选',
                highlighted: _multiSelectMode,
                onTap: () => setState(() {
                  _multiSelectMode = !_multiSelectMode;
                  if (!_multiSelectMode) _selectedTags.clear();
                }),
              ),
              DetailMiniPill(
                key: const ValueKey('ptilo_detail_tags_collapse_pill'),
                label: _collapsed ? '展开' : '收起',
                trailingIcon: _collapsed
                    ? Icons.keyboard_arrow_down_rounded
                    : Icons.keyboard_arrow_up_rounded,
                highlighted: !_collapsed,
                onTap: () => setState(() => _collapsed = !_collapsed),
              ),
            ],
          ),
          if (!_collapsed) ...[
            if (_multiSelectMode && _selectedTags.isNotEmpty) ...[
              const SizedBox(height: 8),
              Wrap(
                key: const ValueKey('ptilo_detail_tags_batch_bar'),
                spacing: 6,
                runSpacing: 6,
                children: [
                  DetailMiniPill(
                    label: '批量收藏',
                    highlighted: true,
                    onTap: _batchFavorite,
                  ),
                  DetailMiniPill(label: '批量屏蔽', onTap: _batchMute),
                  DetailMiniPill(label: '批量复制', onTap: _batchCopy),
                  DetailMiniPill(label: '合并搜索', onTap: _batchSearch),
                ],
              ),
            ],
            const SizedBox(height: 10),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final tag in widget.tags)
                  Builder(
                    builder: (context) {
                      final selected = _selectedTags.contains(tag);
                      final isFav = widget.favoriteTags.contains(tag);
                      final isMuted = widget.mutedTags.contains(tag);
                      final bg = selected
                          ? scheme.primaryContainer
                          : isFav
                          ? scheme.tertiaryContainer.withValues(alpha: 0.72)
                          : isMuted
                          ? scheme.errorContainer.withValues(alpha: 0.72)
                          : scheme.surfaceContainerHigh;
                      final fg = selected
                          ? scheme.onPrimaryContainer
                          : isFav
                          ? scheme.onTertiaryContainer
                          : isMuted
                          ? scheme.onErrorContainer
                          : scheme.onSurface;
                      return PtiloTagMenuRegion(
                        tag: tag,
                        isFavorite: isFav,
                        isMuted: isMuted,
                        isSelected: selected,
                        multiSelectMode: _multiSelectMode,
                        openMenuOnTap: true,
                        onTapDirect: () => widget.onTapTag(tag),
                        onToggleFavorite: widget.onToggleFavoriteTag == null
                            ? null
                            : () => widget.onToggleFavoriteTag!(tag),
                        onToggleMute: widget.onToggleMuteTag == null
                            ? null
                            : () => widget.onToggleMuteTag!(tag),
                        onSearchTagFromMenu:
                            widget.onSearchTagFromMenu ?? widget.onTapTag,
                        onToggleSelection: () => _toggleTagSelection(tag),
                        child: Material(
                          color: bg,
                          borderRadius: BorderRadius.circular(10),
                          clipBehavior: Clip.antiAlias,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 9,
                              vertical: 5,
                            ),
                            child: Text(
                              tag.startsWith('#') ? tag : '# $tag',
                              style: Theme.of(context).textTheme.labelSmall
                                  ?.copyWith(
                                    color: fg,
                                    fontWeight: FontWeight.w600,
                                  ),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

/// CMP 基线「统计数据 + 简介」Bento 卡。
class PtiloDetailStatsCaptionCard extends StatelessWidget {
  const PtiloDetailStatsCaptionCard({
    super.key,
    required this.artwork,
    required this.totalPages,
    required this.caption,
  });

  final PtiloArtworkItem artwork;
  final int totalPages;
  final String caption;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return DetailBentoSurface(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              DetailMiniPill(
                label: context.t.ptilo.detail_bookmark_count(
                  count: artwork.bookmarkCount,
                ),
                highlighted: true,
              ),
              if (artwork.totalViews > 0)
                DetailMiniPill(
                  label: context.t.ptilo.detail_view_count(
                    count: artwork.totalViews,
                  ),
                ),
              DetailMiniPill(label: '${totalPages}P', highlighted: true),
              DetailMiniPill(label: '${artwork.width}×${artwork.height}'),
              DetailMiniPill(label: '#${artwork.id}'),
            ],
          ),
          if (caption.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              caption.trim(),
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall
                  ?.copyWith(color: scheme.onSurface),
            ),
          ],
        ],
      ),
    );
  }
}

/// CMP 基线「作品评论」Bento 卡（支持完整卡片 & 单行预告条两种密度）。
class PtiloDetailCommentsBentoCard extends StatefulWidget {
  const PtiloDetailCommentsBentoCard({
    super.key,
    required this.comments,
    required this.onOpenAll,
    this.client,
    this.compactTeaser = false,
  });

  final List<PtiloIllustComment> comments;
  final VoidCallback onOpenAll;
  final PtiloCoreClient? client;
  final bool compactTeaser;

  @override
  State<PtiloDetailCommentsBentoCard> createState() =>
      _PtiloDetailCommentsBentoCardState();
}

class _PtiloDetailCommentsBentoCardState
    extends State<PtiloDetailCommentsBentoCard> {
  final _pager = PageController();
  int _page = 0;

  @override
  void dispose() {
    _pager.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final comments = widget.comments;
    final onOpenAll = widget.onOpenAll;
    final l10n = context.t.ptilo;
    if (widget.compactTeaser) {
      final previews = [
        ...comments.where((item) => item.comment.trim().isNotEmpty),
        ...comments.where((item) => item.comment.trim().isEmpty),
      ];
      return DetailBentoSurface(
        key: const ValueKey('ptilo_detail_comment_teaser'),
        padding: EdgeInsets.zero,
        child: SizedBox(
          height: 48,
          child: previews.isEmpty
              ? TextButton(
                  key: const ValueKey('ptilo_open_full_comments'),
                  onPressed: onOpenAll,
                  child: Text(
                    l10n.detail_comments_empty,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                )
              : Row(
                  children: [
                    Expanded(
                      child: PageView.builder(
                        key: const ValueKey('ptilo_detail_comment_pager'),
                        controller: _pager,
                        itemCount: previews.length,
                        onPageChanged: (page) => _page = page,
                        itemBuilder: (context, index) {
                          final comment = previews[index];
                          return TextButton(
                            key: ValueKey(
                              'ptilo_comment_preview_${comment.id}',
                            ),
                            onPressed: onOpenAll,
                            child: Row(
                              children: [
                                PtiloAvatarImage(
                                  url: comment.userAvatarUrl,
                                  name: comment.userName,
                                  client: widget.client,
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    comment.comment,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    if (previews.length > 1)
                      IconButton(
                        tooltip: l10n.detail_comment_next,
                        onPressed: () => _pager.animateToPage(
                          (_page + 1) % previews.length,
                          duration: VenireMotion.fastEffects,
                          curve: VenireMotion.standardSpatialCurve,
                        ),
                        icon: const Icon(Icons.navigate_next),
                      ),
                  ],
                ),
        ),
      );
    }

    return DetailBentoSurface(
      key: const ValueKey('ptilo_detail_comment_expanded'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          DetailBentoSectionHeader(
            title: context.t.ptilo.detail_comments,
            countText: '${comments.length}',
            trailing: [
              InkWell(
                key: const ValueKey('ptilo_open_full_comments'),
                onTap: onOpenAll,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      context.t.ptilo.all,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: scheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Icon(
                      Icons.chevron_right_rounded,
                      size: 14,
                      color: scheme.primary,
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          if (comments.isEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: scheme.surfaceContainerHigh,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Text(
                context.t.ptilo.detail_comments_empty,
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            )
          else
            for (final cm in comments.take(2)) ...[
              Container(
                margin: const EdgeInsets.only(bottom: 6),
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerHigh.withValues(alpha: 0.72),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        color: scheme.primaryContainer,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        cm.userName.isNotEmpty
                            ? cm.userName.characters.first
                            : '…',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.onPrimaryContainer,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  cm.userName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context).textTheme.labelSmall
                                      ?.copyWith(fontWeight: FontWeight.w700),
                                ),
                              ),
                              Text(
                                cm.date,
                                style: Theme.of(context).textTheme.labelSmall
                                    ?.copyWith(
                                      color: scheme.onSurfaceVariant,
                                      fontSize: 10,
                                    ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            cm.comment,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
        ],
      ),
    );
  }
}

/// CMP 基线「画师更多作品 / 相关作品推荐」微型预览网格卡。
class PtiloDetailPreviewWorksCard extends StatelessWidget {
  const PtiloDetailPreviewWorksCard({
    super.key,
    required this.title,
    required this.items,
    required this.client,
    required this.onSelectArtwork,
    this.trailingAction = '主页',
    this.showExpandControls = false,
    this.horizontalStrip = false,
  });

  final String title;
  final List<PtiloArtworkItem> items;
  final PtiloCoreClient client;
  final ValueChanged<PtiloArtworkItem> onSelectArtwork;
  final String trailingAction;
  final bool showExpandControls;
  final bool horizontalStrip;

  static const _tileTints = [
    Color(0xFFCDE9A3),
    Color(0xFFDDE5D2),
    Color(0xFFBFE9EE),
    Color(0xFFD8E6C5),
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return DetailBentoSurface(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          DetailBentoSectionHeader(
            title: title,
            countText: '${items.length}',
            trailing: showExpandControls
                ? const [
                    DetailMiniPill(label: '放大', highlighted: true),
                    DetailMiniPill(label: '自动'),
                    DetailMiniPill(
                      label: '收起',
                      trailingIcon: Icons.keyboard_arrow_up_rounded,
                      highlighted: true,
                    ),
                  ]
                : [
                    const DetailMiniPill(label: '自动'),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          trailingAction,
                          style: Theme.of(context).textTheme.labelSmall
                              ?.copyWith(
                                color: scheme.primary,
                                fontWeight: FontWeight.w700,
                              ),
                        ),
                        Icon(
                          Icons.chevron_right_rounded,
                          size: 14,
                          color: scheme.primary,
                        ),
                      ],
                    ),
                  ],
          ),
          const SizedBox(height: 10),
          if (horizontalStrip)
            SizedBox(
              height: 76,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: items.length.clamp(0, 6),
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (context, idx) => SizedBox(
                  width: 68,
                  child: _MiniWorkTile(
                    item: items[idx],
                    tint: _tileTints[idx % _tileTints.length],
                    client: client,
                    onTap: () => onSelectArtwork(items[idx]),
                  ),
                ),
              ),
            )
          else
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
                childAspectRatio: 0.92,
              ),
              itemCount: items.length.clamp(0, 4),
              itemBuilder: (context, idx) => _MiniWorkTile(
                item: items[idx],
                tint: _tileTints[idx % _tileTints.length],
                client: client,
                onTap: () => onSelectArtwork(items[idx]),
              ),
            ),
        ],
      ),
    );
  }
}

class _MiniWorkTile extends StatelessWidget {
  const _MiniWorkTile({
    required this.item,
    required this.tint,
    required this.client,
    required this.onTap,
  });

  final PtiloArtworkItem item;
  final Color tint;
  final PtiloCoreClient client;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: tint,
      borderRadius: BorderRadius.circular(14),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (item.previewUrl.isNotEmpty)
              PtiloAsyncImage(
                url: item.previewUrl,
                client: client,
                fit: BoxFit.cover,
                fallbackTopColor: tint,
                fallbackBottomColor: tint,
              ),
            if (item.pageCount > 1)
              Positioned(
                top: 6,
                right: 6,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.56),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    '${item.pageCount}P',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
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

/// Booru / 多源作品扩展元数据（1:1 对齐 CMP `DetailExtensionSlots.kt`）。
class PtiloBooruPool {
  const PtiloBooruPool({
    required this.id,
    required this.name,
    this.postCount = 0,
  });

  final String id;
  final String name;
  final int postCount;
}

class PtiloBooruNote {
  const PtiloBooruNote({
    required this.id,
    required this.body,
    this.x = 0,
    this.y = 0,
    this.width = 0,
    this.height = 0,
  });

  final String id;
  final String body;
  final int x;
  final int y;
  final int width;
  final int height;
}

class PtiloBooruExtensionMeta {
  const PtiloBooruExtensionMeta({
    required this.sourceDisplayName,
    required this.nativeId,
    this.ratingLabel = '全年龄',
    this.score = 0,
    this.sourceUrl,
    this.parentId,
    this.hasChildren = false,
    this.pools = const [],
    this.notes = const [],
    this.pixivOriginIllustId,
  });

  final String sourceDisplayName;
  final String nativeId;
  final String ratingLabel;
  final int score;
  final String? sourceUrl;
  final String? parentId;
  final bool hasChildren;
  final List<PtiloBooruPool> pools;
  final List<PtiloBooruNote> notes;
  final int? pixivOriginIllustId;

  int? get resolvedPixivOriginId {
    if (pixivOriginIllustId != null) return pixivOriginIllustId;
    final src = sourceUrl ?? '';
    final m = RegExp(r'pixiv\.net/(?:artworks/|.*?illust_id=)(\d+)')
        .firstMatch(src);
    if (m != null) return int.tryParse(m.group(1)!);
    return null;
  }
}

/// 1:1 复刻 CMP `DetailExtensionSlotsSection`（71_detail_extension_slots & 74_booru_detail_inspector）：
/// 展示多源元数据胶囊、父子差分关系、关联图集 Pool、翻译便签 Notes 与 Pixiv 原作反链直达。
class PtiloDetailExtensionSlotsCard extends StatelessWidget {
  const PtiloDetailExtensionSlotsCard({
    super.key,
    required this.artwork,
    this.booruMeta,
    this.onOpenPixivOrigin,
    this.onOpenSourceUrl,
    this.onSearchPoolTag,
  });

  final PtiloArtworkItem artwork;
  final PtiloBooruExtensionMeta? booruMeta;
  final ValueChanged<int>? onOpenPixivOrigin;
  final ValueChanged<String>? onOpenSourceUrl;
  final ValueChanged<String>? onSearchPoolTag;

  static String _sourceDisplayFor(String sourceId) =>
      switch (sourceId.toLowerCase()) {
        'danbooru' => 'Danbooru',
        'gelbooru' => 'Gelbooru',
        'moebooru' || 'yandere' => 'Moebooru',
        'e621' => 'e621',
        'pawchive' => 'Pawchive',
        _ =>
          sourceId.isEmpty
              ? 'External'
              : '${sourceId[0].toUpperCase()}${sourceId.substring(1)}',
      };

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final meta =
        booruMeta ??
        (artwork.sourceId == 'pixiv'
            ? null
            : PtiloBooruExtensionMeta(
                sourceDisplayName: _sourceDisplayFor(artwork.sourceId),
                nativeId: artwork.id,
                ratingLabel: artwork.isR18 ? 'R-18' : '全年龄',
                score: artwork.bookmarkCount,
              ));
    if (meta == null) return const SizedBox.shrink();

    final originId = meta.resolvedPixivOriginId;
    final nonPixivSource =
        (meta.sourceUrl != null &&
            meta.sourceUrl!.trim().isNotEmpty &&
            !meta.sourceUrl!.toLowerCase().contains('pixiv.net'))
        ? meta.sourceUrl!.trim()
        : null;

    return Material(
      key: const ValueKey('ptilo_detail_extension_slots_card'),
      color: scheme.surfaceContainerHigh.withValues(alpha: 0.78),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                _ExtensionInfoPill(
                  text: '${meta.sourceDisplayName} #${meta.nativeId}',
                ),
                _ExtensionInfoPill(text: '分级 ${meta.ratingLabel}'),
                if (artwork.width > 0 && artwork.height > 0)
                  _ExtensionInfoPill(
                    text: '${artwork.width}×${artwork.height}',
                  ),
                if (meta.score != 0)
                  _ExtensionInfoPill(text: '评分 ${meta.score}'),
              ],
            ),
            if (nonPixivSource != null) ...[
              const SizedBox(height: 8),
              ActionChip(
                shape: const StadiumBorder(),
                onPressed: () => onOpenSourceUrl?.call(nonPixivSource),
                label: Text(
                  '原始出处：$nonPixivSource',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
            if ((meta.parentId != null && meta.parentId!.isNotEmpty) ||
                meta.hasChildren) ...[
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  if (meta.parentId != null && meta.parentId!.isNotEmpty)
                    _ExtensionInfoPill(text: '父作品 #${meta.parentId}'),
                  if (meta.hasChildren)
                    const _ExtensionInfoPill(text: '含差分/子作品'),
                ],
              ),
            ],
            if (meta.pools.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                '关联图集 Pool（${meta.pools.length}）',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 4),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final pool in meta.pools.take(6))
                    ActionChip(
                      shape: const StadiumBorder(),
                      visualDensity: VisualDensity.compact,
                      onPressed: () => onSearchPoolTag?.call('pool:${pool.id}'),
                      label: Text(
                        pool.name.trim().isNotEmpty
                            ? pool.name.trim()
                            : 'Pool #${pool.id}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                ],
              ),
            ],
            if (meta.notes.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                '翻译便签 Notes（${meta.notes.length}）',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 4),
              for (var i = 0; i < meta.notes.take(8).length; i++)
                if (meta.notes[i].body.trim().isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 2),
                    child: Text(
                      '${i + 1}. ${meta.notes[i].body.trim()}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
            ],
            if (originId != null) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Pixiv 原作 #$originId',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: scheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    height: 34,
                    child: FilledButton.tonal(
                      style: FilledButton.styleFrom(
                        shape: const StadiumBorder(),
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                      ),
                      onPressed: () => onOpenPixivOrigin?.call(originId),
                      child: const Text('在 Ptilo 打开原作'),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _ExtensionInfoPill extends StatelessWidget {
  const _ExtensionInfoPill({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: scheme.secondaryContainer.withValues(alpha: 0.72),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: scheme.onSecondaryContainer,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
