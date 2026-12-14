import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'creator_profile_filter.dart';

/// 创作者目录搜索的「相关作品」区块。
///
/// 目录搜索原先只查画师索引；作品搜索命中帖子标题/正文/标签后在这里以网格展示，
/// 并按需追加更多页，避免结果被无限滚动的画师列表挤到最底部。
List<Widget> buildCreatorWorkSearchSlivers(
  BuildContext context, {
  required List<MediaWork> works,
  required bool loading,
  required bool hasMore,
  required Object? error,
  required VoidCallback onRetry,
  required VoidCallback onLoadMore,
  required ValueChanged<MediaWork> onOpen,
  required String Function(String service) serviceLabel,
}) {
  return [
    SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
        child: VenireSectionHeader(
          title: '相关作品',
          icon: Icons.photo_library_outlined,
          trailing: works.isNotEmpty
              ? VenireBadge(
                  label: '${works.length}${hasMore ? '+' : ''}',
                  compact: true,
                  tone: VenireTone.neutral,
                )
              : null,
        ),
      ),
    ),
    if (error != null && works.isEmpty)
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
          child: VenireStatusBanner(
            title: '作品搜索失败',
            subtitle: '$error',
            icon: Icons.error_outline_rounded,
            tone: VenireTone.error,
            action: TextButton(onPressed: onRetry, child: const Text('重试')),
          ),
        ),
      )
    else if (loading && works.isEmpty)
      const SliverToBoxAdapter(
        child: Padding(
          padding: EdgeInsets.all(16),
          child: Center(child: M3ELoadingIndicator()),
        ),
      )
    else if (!loading && works.isEmpty)
      const SliverToBoxAdapter(
        child: Padding(
          padding: EdgeInsets.fromLTRB(12, 0, 12, 12),
          child: VenireEmptyState(
            compact: true,
            icon: Icons.search_off_rounded,
            title: '没有找到作品',
            subtitle: '换个关键词或平台试试',
          ),
        ),
      )
    else ...[
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        sliver: SliverLayoutBuilder(
          builder: (context, constraints) {
            final cols = (constraints.crossAxisExtent / 220).floor().clamp(
              2,
              6,
            );
            return SliverGrid.builder(
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: cols,
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 1,
              ),
              itemCount: works.length,
              itemBuilder: (context, i) => _WorkCard(
                work: works[i],
                serviceLabel: serviceLabel,
                onTap: () => onOpen(works[i]),
              ),
            );
          },
        ),
      ),
      if (hasMore)
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 6, 12, 14),
            child: Center(
              child: loading
                  ? const M3ELoadingIndicator()
                  : TextButton.icon(
                      key: const ValueKey('creator_list_load_more_works'),
                      onPressed: onLoadMore,
                      icon: const GlyphIcon(AppGlyphs.chevronDown, size: 16),
                      label: const Text('加载更多作品'),
                    ),
            ),
          ),
        ),
    ],
  ];
}

class _WorkCard extends StatelessWidget {
  const _WorkCard({
    required this.work,
    required this.serviceLabel,
    required this.onTap,
  });

  final MediaWork work;
  final String Function(String service) serviceLabel;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isVideo = isCreatorWorkVideo(work);
    final text = isCreatorWorkTextPost(work);
    final service = work.creatorService?.name ?? '';
    final subtitle = [
      if (work.artistName.trim().isNotEmpty) work.artistName.trim(),
      if (service.isNotEmpty) serviceLabel(service),
    ].join(' · ');
    return VenireCreatorWorkCard(
      key: ValueKey('creator_list_work_${work.id}'),
      title: work.title.trim().isEmpty ? '未命名作品' : work.title,
      subtitle: subtitle.isEmpty ? null : subtitle,
      aspectRatio: 1,
      pageCount: work.pageCount,
      attachmentCount: creatorWorkAttachmentCount(work),
      isVideo: isVideo,
      onTap: onTap,
      media: text
          ? ColoredBox(
              color: scheme.secondaryContainer,
              child: Padding(
                padding: const EdgeInsets.all(10),
                child: Text(
                  work.description.trim(),
                  maxLines: 6,
                  overflow: TextOverflow.fade,
                  style: Theme.of(context).textTheme.bodySmall
                      ?.copyWith(color: scheme.onSecondaryContainer),
                ),
              ),
            )
          : work.previewUrl.isEmpty
          ? ColoredBox(
              color: scheme.surfaceContainerHighest,
              child: VenireAutoGlyphIcon.fromIconData(
                isVideo
                    ? Icons.movie_outlined
                    : Icons.insert_drive_file_outlined,
                color: scheme.onSurfaceVariant,
              ),
            )
          : CachedNetworkImage(
              imageUrl: work.previewUrl,
              httpHeaders: work.mediaHeaders,
              fit: BoxFit.cover,
              memCacheWidth: (240 * MediaQuery.devicePixelRatioOf(context))
                  .round(),
              fadeInDuration: context
                  .venireMotionRole(VenireMotionRole.microEffect)
                  .duration,
              placeholder: (_, _) =>
                  ColoredBox(color: scheme.surfaceContainerHighest),
              errorWidget: (_, _, _) =>
                  ColoredBox(color: scheme.surfaceContainerHighest),
            ),
    );
  }
}
