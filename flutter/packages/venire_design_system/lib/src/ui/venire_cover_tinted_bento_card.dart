import 'package:flutter/material.dart';

import '../desktop/venire_desktop_feel.dart';
import '../expressive_shapes.dart';
import 'venire_connected_button_group.dart';
import 'venire_surface_tint.dart';

/// 封面取色 Bento 卡片的布局变体，映射 `venire.DESIGN`。
enum VenireCoverTintedBentoVariant {
  /// 排行榜 #1 英雄大卡（宽幅 16:9 封面 + 大号 Cookie12 名次印章 + 醒目标题）。
  rankHero,

  /// 排行榜 #2/#3 并排子卡（紧凑封面 + Cookie12 名次印章 + 精简元信息）。
  rankSubCard,

  /// 信息流/动态 Bento 卡片（顶部作者栏 + 封面 + 标题 + 底部带 Glyph 图标 Connected 互动条）。
  feedBentoCard,
}

/// 封面取色 Bento 卡片的底部互动操作，强制要求提供 Glyph 图标。
@immutable
class VenireCoverTintedBentoAction {
  const VenireCoverTintedBentoAction({
    required this.icon,
    this.label,
    this.tooltip,
    this.selected = false,
    this.onPressed,
    this.key,
  });

  final Widget icon;
  final String? label;
  final String? tooltip;
  final bool selected;
  final VoidCallback? onPressed;
  final Key? key;
}

/// 封面取色 Bento 卡片（`components.cover_tinted_bento_card`）。
///
/// 结合三项核心视觉契约：
/// 1. 封面主色 `0.30` 染色底板（经 [VenireSurfaceTint.deriveCoverTintedSurface] 施加暗色冷静护栏与对比度护栏）；
/// 2. 可选 `Cookie12Sided` 荣誉/名次印章（`VenireEntityShape.honorScoreSelected`）；
/// 3. 底部并列互动操作自动收束为带 Glyph 图标的 [ConnectedButtonGroup]。
class VenireCoverTintedBentoCard extends StatelessWidget {
  const VenireCoverTintedBentoCard({
    super.key,
    required this.cover,
    required this.title,
    this.coverSeedColor,
    this.tintFraction = VenireSurfaceTintTokens.coverWashFraction,
    this.variant = VenireCoverTintedBentoVariant.rankHero,
    this.rankBadgeText,
    this.durationBadgeText,
    this.authorHeader,
    this.subtitle,
    this.metrics = const [],
    this.actions = const [],
    this.onTap,
    this.selected = false,
    this.coverAspectRatio,
    this.padding,
  });

  final Widget cover;
  final String title;

  /// 封面主色种子；缺省时回退到当前主题 `colorScheme.primary`。
  final Color? coverSeedColor;

  /// 封面染色比例，默认对齐 `tokens.surface_tint.coverWashFraction`（0.30）。
  final double tintFraction;

  final VenireCoverTintedBentoVariant variant;
  final String? rankBadgeText;
  final String? durationBadgeText;
  final Widget? authorHeader;
  final String? subtitle;
  final List<Widget> metrics;
  final List<VenireCoverTintedBentoAction> actions;
  final VoidCallback? onTap;
  final bool selected;
  final double? coverAspectRatio;
  final EdgeInsetsGeometry? padding;

  double get _resolvedAspectRatio =>
      coverAspectRatio ??
      switch (variant) {
        VenireCoverTintedBentoVariant.rankHero => 16 / 9,
        VenireCoverTintedBentoVariant.rankSubCard => 16 / 10,
        VenireCoverTintedBentoVariant.feedBentoCard => 16 / 9,
      };

  EdgeInsetsGeometry get _resolvedPadding =>
      padding ??
      switch (variant) {
        VenireCoverTintedBentoVariant.rankHero => const EdgeInsets.all(14),
        VenireCoverTintedBentoVariant.rankSubCard => const EdgeInsets.all(10),
        VenireCoverTintedBentoVariant.feedBentoCard => const EdgeInsets.all(14),
      };

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final palette = VenireSurfaceTint.deriveCoverTintedSurface(
      baseScheme: scheme,
      coverSeed: coverSeedColor ?? scheme.primary,
      washFraction: tintFraction,
    );

    final isCompact = variant == VenireCoverTintedBentoVariant.rankSubCard;
    final badgeSize = isCompact ? 36.0 : 48.0;
    final coverRadius = isCompact ? VenireShapes.medium : VenireShapes.large;

    final Widget coverBox = AspectRatio(
      aspectRatio: _resolvedAspectRatio,
      child: Stack(
        fit: StackFit.expand,
        children: [
          ClipRSuperellipse(
            borderRadius: BorderRadius.circular(coverRadius),
            child: cover,
          ),
          if (rankBadgeText != null && rankBadgeText!.isNotEmpty)
            Positioned(
              top: isCompact ? 6 : 10,
              left: isCompact ? 6 : 10,
              child: _CookieRankBadge(
                text: rankBadgeText!,
                size: badgeSize,
                background: palette.rankBadgeBackground,
                foreground: palette.rankBadgeForeground,
              ),
            ),
          if (durationBadgeText != null && durationBadgeText!.isNotEmpty)
            Positioned(
              right: 8,
              bottom: 8,
              child: DecoratedBox(
                decoration: ShapeDecoration(
                  color: Colors.black.withValues(alpha: 0.68),
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(VenireShapes.small),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 3,
                  ),
                  child: Text(
                    durationBadgeText!,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );

    final titleStyle =
        (isCompact
                ? theme.textTheme.titleSmall
                : theme.textTheme.titleMedium)
            ?.copyWith(
              color: palette.onSurface,
              fontWeight: FontWeight.w700,
              height: 1.3,
            );

    final Widget body = Padding(
      padding: _resolvedPadding,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (authorHeader != null) ...[
            DefaultTextStyle.merge(
              style: TextStyle(color: palette.onSurface),
              child: IconTheme.merge(
                data: IconThemeData(color: palette.onSurfaceVariant),
                child: authorHeader!,
              ),
            ),
            const SizedBox(height: 10),
          ],
          coverBox,
          SizedBox(height: isCompact ? 8 : 12),
          Text(
            title,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: titleStyle,
          ),
          if (subtitle != null && subtitle!.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              subtitle!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.bodySmall?.copyWith(
                color: palette.onSurfaceVariant,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
          if (metrics.isNotEmpty) ...[
            const SizedBox(height: 8),
            DefaultTextStyle.merge(
              style: (theme.textTheme.labelSmall ?? const TextStyle()).copyWith(
                color: palette.onSurfaceVariant,
                fontWeight: FontWeight.w500,
              ),
              child: IconTheme.merge(
                data: IconThemeData(size: 14, color: palette.onSurfaceVariant),
                child: Wrap(spacing: 12, runSpacing: 4, children: metrics),
              ),
            ),
          ],
          if (actions.isNotEmpty) ...[
            const SizedBox(height: 12),
            ConnectedButtonGroup(
              equalWidth: true,
              size: ConnectedButtonSize.s,
              style: ConnectedButtonStyle.tonal,
              items: [
                for (final action in actions)
                  ConnectedButtonItem(
                    key: action.key,
                    icon: action.icon,
                    label: action.label != null ? Text(action.label!) : null,
                    tooltip: action.tooltip ?? action.label,
                    selected: action.selected,
                    onPressed: action.onPressed,
                  ),
              ],
            ),
          ],
        ],
      ),
    );

    final cardShape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
      side: BorderSide(
        color: selected ? scheme.primary : palette.borderColor,
        width: selected ? 1.8 : 1.0,
      ),
    );

    final Widget decorated = DecoratedBox(
      decoration: ShapeDecoration(color: palette.surface, shape: cardShape),
      child: body,
    );

    if (onTap == null) return decorated;

    if (VenireDesktopFeelScope.isActive(context)) {
      return VenireDesktopStateLayer(
        shape: cardShape,
        paintForeground: true,
        selected: selected,
        onTap: onTap,
        child: decorated,
      );
    }

    return ClipRSuperellipse(
      borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onTap,
          customBorder: cardShape,
          child: decorated,
        ),
      ),
    );
  }
}

class _CookieRankBadge extends StatelessWidget {
  const _CookieRankBadge({
    required this.text,
    required this.size,
    required this.background,
    required this.foreground,
  });

  final String text;
  final double size;
  final Color background;
  final Color foreground;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: DecoratedBox(
        decoration: ShapeDecoration(
          color: background,
          shape: VenireEntityShape.honorScoreSelected.toShapeBorder(),
        ),
        child: Center(
          child: Text(
            text,
            style: TextStyle(
              color: foreground,
              fontSize: size * 0.46,
              fontWeight: FontWeight.w800,
              height: 1.0,
            ),
          ),
        ),
      ),
    );
  }
}
