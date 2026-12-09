import 'package:material_ui/material_ui.dart';

import '../expressive_shapes.dart';
import 'venire_carousel.dart';
import 'venire_chips_and_badges.dart';
import 'venire_feedback.dart';

/// 安全提取首字素（支持 Emoji 与复合字符，避免 UTF-16 截断报错）。
String safeCreatorInitial(String name, {String fallback = '?'}) {
  final trimmed = name.trim();
  if (trimmed.isEmpty) return fallback;
  return trimmed.characters.first;
}

/// 通用圆形创作者头像：支持自定义图片构建器（如 PtiloAsyncImage / 带 Header 的网络图），
/// 无图或加载失败时安全回退为首字素徽标。
class VenireCreatorAvatar extends StatelessWidget {
  const VenireCreatorAvatar({
    super.key,
    required this.name,
    this.imageUrl = '',
    this.imageBuilder,
    this.imageHeaders,
    this.size = 32,
    this.backgroundColor,
    this.foregroundColor,
  });

  final String name;
  final String imageUrl;
  final Widget Function(BuildContext context, String url, double size)?
  imageBuilder;
  final Map<String, String>? imageHeaders;
  final double size;
  final Color? backgroundColor;
  final Color? foregroundColor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bg = backgroundColor ?? scheme.primaryContainer;
    final fg = foregroundColor ?? scheme.onPrimaryContainer;
    final trimmedUrl = imageUrl.trim();
    final lower = trimmedUrl.toLowerCase();
    final hasRemote =
        lower.startsWith('http://') || lower.startsWith('https://');

    Widget fallback() => Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
      alignment: Alignment.center,
      child: Text(
        safeCreatorInitial(name),
        style: TextStyle(
          color: fg,
          fontSize: (size * 0.48).clamp(8.5, 18.0),
          fontWeight: FontWeight.w700,
        ),
      ),
    );

    if (!hasRemote) return fallback();

    return ClipOval(
      child: SizedBox(
        width: size,
        height: size,
        child: imageBuilder != null
            ? imageBuilder!(context, trimmedUrl, size)
            : Image.network(
                trimmedUrl,
                headers: imageHeaders,
                width: size,
                height: size,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => fallback(),
              ),
      ),
    );
  }
}

/// 创作者主页头部卡片（从 Ptilo `_PtiloArtistWorkspaceProfile` 抽离）。
class VenireCreatorHeaderCard extends StatelessWidget {
  const VenireCreatorHeaderCard({
    super.key,
    required this.name,
    required this.avatar,
    this.subtitle,
    this.banner,
    this.badgeLabel,
    this.badgeIcon,
    this.metrics = const [],
    this.actions = const [],
    this.footer,
  });

  final String name;
  final Widget avatar;
  final String? subtitle;
  final Widget? banner;
  final String? badgeLabel;
  final IconData? badgeIcon;
  final List<({String label, bool highlighted})> metrics;
  final List<Widget> actions;
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return Card.filled(
      margin: EdgeInsets.zero,
      color: scheme.surfaceContainerLow,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(VenireShapes.large),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            if (banner != null)
              ClipRSuperellipse(
                borderRadius: BorderRadius.circular(VenireShapes.large),
                child: SizedBox(
                  height: 112,
                  width: double.infinity,
                  child: banner,
                ),
              ),
            Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              spacing: 12,
              children: [
                avatar,
                Expanded(
                  child: SelectionArea(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 4,
                      children: [
                        Text(
                          name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (subtitle != null && subtitle!.trim().isNotEmpty)
                          Text(
                            subtitle!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        if (badgeLabel != null && badgeLabel!.trim().isNotEmpty)
                          VenireBadge(
                            label: badgeLabel!,
                            icon: badgeIcon,
                            tone: VenireTone.primary,
                          ),
                      ],
                    ),
                  ),
                ),
                if (actions.isNotEmpty)
                  Wrap(spacing: 6, runSpacing: 6, children: actions),
              ],
            ),
            if (metrics.isNotEmpty)
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final m in metrics)
                    VenireBadge(
                      label: m.label,
                      tone: m.highlighted
                          ? VenireTone.primary
                          : VenireTone.neutral,
                    ),
                ],
              ),
            ?footer,
          ],
        ),
      ),
    );
  }
}

/// 横向推荐创作者卡片（从 Ptilo `PtiloRecommendedArtistsWidget` 抽离）。
class VenireRecommendedCreatorCard extends StatelessWidget {
  const VenireRecommendedCreatorCard({
    super.key,
    required this.name,
    required this.avatar,
    required this.onTapArtist,
    this.serviceLabel,
    this.previewChildren = const [],
    this.onTapPreview,
    this.emptyPreviewLabel = '点击查看画师作品',
    this.width = 236,
    this.trailing,
  });

  final String name;
  final Widget avatar;
  final VoidCallback onTapArtist;
  final String? serviceLabel;
  final List<Widget> previewChildren;
  final ValueChanged<int>? onTapPreview;
  final String emptyPreviewLabel;
  final double width;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final theme = Theme.of(context);
    return SizedBox(
      width: width,
      child: Material(
        color: scheme.surfaceContainerHigh,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: onTapArtist,
                child: Row(
                  children: [
                    avatar,
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.labelLarge?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          if (serviceLabel != null &&
                              serviceLabel!.trim().isNotEmpty)
                            Text(
                              serviceLabel!,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                        ],
                      ),
                    ),
                    trailing ??
                        Icon(
                          Icons.chevron_right_rounded,
                          size: 16,
                          color: scheme.onSurfaceVariant,
                        ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              Expanded(
                child: previewChildren.isEmpty
                    ? InkWell(
                        borderRadius: BorderRadius.circular(12),
                        onTap: onTapArtist,
                        child: Center(
                          child: Text(
                            emptyPreviewLabel,
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ),
                      )
                    : VenireExpressiveCarousel.hero(
                        flexWeights: previewChildren.length > 1
                            ? const [7, 3]
                            : const [1],
                        borderRadius: BorderRadius.circular(12),
                        padding: const EdgeInsets.only(right: 4),
                        onTap: onTapPreview,
                        children: previewChildren,
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 创作者作品瀑布流卡片（支持多图页数、视频播放角标、附件数角标与长按批量操作）。
class VenireCreatorWorkCard extends StatelessWidget {
  const VenireCreatorWorkCard({
    super.key,
    required this.title,
    required this.media,
    required this.onTap,
    this.onLongPress,
    this.aspectRatio = 0.78,
    this.pageCount = 1,
    this.attachmentCount = 0,
    this.isVideo = false,
    this.durationLabel,
    this.subtitle,
    this.selected = false,
  });

  final String title;
  final Widget media;
  final VoidCallback onTap;
  final VoidCallback? onLongPress;
  final double aspectRatio;
  final int pageCount;
  final int attachmentCount;
  final bool isVideo;
  final String? durationLabel;
  final String? subtitle;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final theme = Theme.of(context);
    return Material(
      color: scheme.surfaceContainerHigh,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(VenireShapes.medium),
        side: selected
            ? BorderSide(color: scheme.primary, width: 2)
            : BorderSide.none,
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            AspectRatio(
              aspectRatio: aspectRatio.clamp(0.45, 1.8),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  media,
                  if (isVideo)
                    Center(
                      child: Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.56),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.play_arrow_rounded,
                          color: Colors.white,
                          size: 28,
                        ),
                      ),
                    ),
                  if (pageCount > 1 || attachmentCount > 0 || isVideo)
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        spacing: 4,
                        children: [
                          if (pageCount > 1)
                            _OverlayPill(label: '1/${pageCount}P'),
                          if (attachmentCount > 0)
                            _OverlayPill(
                              icon: Icons.attach_file_rounded,
                              label: '$attachmentCount',
                            ),
                          if (isVideo &&
                              durationLabel != null &&
                              durationLabel!.isNotEmpty)
                            _OverlayPill(
                              icon: Icons.videocam_rounded,
                              label: durationLabel!,
                            ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
            if (title.trim().isNotEmpty ||
                (subtitle != null && subtitle!.trim().isNotEmpty))
              Padding(
                padding: const EdgeInsets.fromLTRB(10, 8, 10, 9),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 2,
                  children: [
                    if (title.trim().isNotEmpty)
                      Text(
                        title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.labelMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    if (subtitle != null && subtitle!.trim().isNotEmpty)
                      Text(
                        subtitle!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _OverlayPill extends StatelessWidget {
  const _OverlayPill({required this.label, this.icon});

  final String label;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.64),
        borderRadius: BorderRadius.circular(VenireShapes.full),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 3,
        children: [
          if (icon != null) Icon(icon, size: 12, color: Colors.white),
          Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 11,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
