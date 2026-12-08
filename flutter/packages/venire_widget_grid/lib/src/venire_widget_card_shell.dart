import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

import 'card_layout_scope.dart';

/// 统一的小组件卡片外框（合并原 `PtiloMeWidgetCardShell` 与 `PtiloSearchWidgetCardShell`）。
///
/// - 统一按 [WidgetAccentRole] 映射主/次/三色调色板与超椭圆外框（[VenireShapes.extraLarge]）；
/// - 支持固定高度网格槽位（`expandBody: true`）与流式自适应高度（`expandBody: false`）；
/// - 当树中存在 [CardLayoutScope] 且 [useCardLayoutScope] 为 true 时，自动接入标题拖拽与右下角缩放手柄。
class VenireWidgetCardShell extends StatelessWidget {
  const VenireWidgetCardShell({
    super.key,
    this.cardKey,
    required this.icon,
    required this.title,
    this.subtitle,
    this.badgeText,
    required this.accentRole,
    this.iconShape = M3EShapeKind.cookie7Sided,
    this.isEditing = false,
    this.onCardTap,
    this.trailing,
    this.onOpenFullView,
    this.openFullViewTooltip,
    this.extraTrailing,
    this.editControls,
    this.badgeUsesAccent = false,
    this.hideBadgeWhenEditing = true,
    this.expandBody = true,
    this.padding = const EdgeInsets.all(14),
    this.useCardLayoutScope = false,
    required this.child,
  });

  final Key? cardKey;
  final IconData icon;
  final String title;
  final String? subtitle;
  final String? badgeText;
  final WidgetAccentRole accentRole;
  final M3EShapeKind? iconShape;
  final bool isEditing;
  final VoidCallback? onCardTap;
  final Widget? trailing;
  final VoidCallback? onOpenFullView;
  final String? openFullViewTooltip;
  final Widget? extraTrailing;
  final Widget? editControls;
  final bool badgeUsesAccent;
  final bool hideBadgeWhenEditing;
  final bool expandBody;
  final EdgeInsetsGeometry padding;
  final bool useCardLayoutScope;
  final Widget child;

  static (Color bg, Color fg) resolveAccentColors(
    ColorScheme scheme,
    WidgetAccentRole role,
  ) {
    return switch (role) {
      WidgetAccentRole.primary => (
        scheme.primaryContainer,
        scheme.onPrimaryContainer,
      ),
      WidgetAccentRole.secondary => (
        scheme.secondaryContainer,
        scheme.onSecondaryContainer,
      ),
      WidgetAccentRole.tertiary => (
        scheme.tertiaryContainer,
        scheme.onTertiaryContainer,
      ),
      WidgetAccentRole.neutral => (
        scheme.surfaceContainerHighest,
        scheme.onSurfaceVariant,
      ),
    };
  }

  Widget? _resolveTrailing(ColorScheme scheme, bool effectiveEditing) {
    if (trailing != null) return trailing;
    if (effectiveEditing && editControls != null) return editControls;
    if (extraTrailing == null && onOpenFullView == null) return null;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        ?extraTrailing,
        if (extraTrailing != null && onOpenFullView != null)
          const SizedBox(width: 4),
        if (onOpenFullView != null)
          IconButton.filledTonal(
            visualDensity: VisualDensity.compact,
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints.tightFor(width: 28, height: 28),
            style: IconButton.styleFrom(
              backgroundColor: scheme.surfaceContainerHigh,
              foregroundColor: scheme.onSurfaceVariant,
            ),
            tooltip: openFullViewTooltip,
            onPressed: onOpenFullView,
            icon: const Icon(Icons.chevron_right_rounded, size: 18),
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final layoutScope =
        useCardLayoutScope ? CardLayoutScope.maybeOf(context) : null;
    final effectiveEditing = isEditing || (layoutScope?.editing ?? false);
    final (accentBg, accentFg) = resolveAccentColors(scheme, accentRole);
    final resolvedTrailing = _resolveTrailing(scheme, effectiveEditing);

    final iconBox = iconShape != null
        ? M3EShapeContainer(
            kind: iconShape!,
            width: 32,
            height: 32,
            color: accentBg,
            child: Center(child: Icon(icon, size: 16, color: accentFg)),
          )
        : Container(
            width: 30,
            height: 30,
            decoration: ShapeDecoration(
              color: accentBg,
              shape: VenireShapes.allShape(10),
            ),
            alignment: Alignment.center,
            child: Icon(icon, size: 16, color: accentFg),
          );

    final showBadge =
        badgeText != null && (!hideBadgeWhenEditing || !effectiveEditing);

    Widget header = Row(
      children: [
        iconBox,
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              if (subtitle != null)
                Text(
                  subtitle!,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
            ],
          ),
        ),
        if (showBadge) ...[
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
            decoration: ShapeDecoration(
              color: badgeUsesAccent ? accentBg : scheme.surfaceContainerHigh,
              shape: VenireShapes.pillShape,
            ),
            child: Text(
              badgeText!,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: badgeUsesAccent ? accentFg : scheme.onSurfaceVariant,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          if (resolvedTrailing != null) const SizedBox(width: 6),
        ],
        ?resolvedTrailing,
      ],
    );

    if (layoutScope != null && effectiveEditing) {
      header = layoutScope.wrapHeader(header);
    }

    final body = Padding(
      padding: padding,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: expandBody ? MainAxisSize.max : MainAxisSize.min,
        children: [
          header,
          const SizedBox(height: 10),
          if (expandBody) Expanded(child: child) else child,
        ],
      ),
    );

    final borderSide = effectiveEditing
        ? BorderSide(
            color: scheme.primary.withValues(alpha: 0.6),
            width: 1.5,
          )
        : BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.32),
            width: 1.0,
          );

    Widget surface = Material(
      key: cardKey,
      color: scheme.surfaceContainerLow,
      shape: RoundedSuperellipseBorder(
        borderRadius: VenireShapes.islandRadius,
        side: borderSide,
      ),
      clipBehavior: Clip.antiAlias,
      child: onCardTap != null
          ? InkWell(
              onTap: effectiveEditing ? null : onCardTap,
              child: body,
            )
          : body,
    );

    if (layoutScope?.resizeHandle != null) {
      surface = Stack(
        fit: expandBody ? StackFit.expand : StackFit.loose,
        children: [
          surface,
          Positioned(right: 4, bottom: 4, child: layoutScope!.resizeHandle!),
        ],
      );
    }

    return surface;
  }
}
