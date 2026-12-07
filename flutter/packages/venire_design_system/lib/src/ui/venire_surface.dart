import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../venire_motion_tier.dart';
import '../venire_prism_motion_wrappers.dart';

/// 表面卡片样式变体（融合 Rossi `CalmCard` 与 Material 3 Expressive 层次）。
enum VenireSurfaceVariant {
  tonal,
  elevated,
  outlined,
  filled,
}

/// 统一 M3E 表面卡片（支持 FlClash `PressRegion` 物理按压反馈与选中态高亮）。
class VenireSurfaceCard extends StatelessWidget {
  const VenireSurfaceCard({
    super.key,
    required this.child,
    this.variant = VenireSurfaceVariant.tonal,
    this.padding = const EdgeInsets.all(14),
    this.margin,
    this.borderRadius = VenireShapes.cardRadius,
    this.side,
    this.selected = false,
    this.onTap,
    this.onLongPress,
    this.pressFeedback = true,
  });

  final Widget child;
  final VenireSurfaceVariant variant;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry? margin;
  final BorderRadius borderRadius;

  /// 自定义边框；为 null 时按 [variant] 与 [selected] 推导。
  final BorderSide? side;
  final bool selected;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final bool pressFeedback;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isInteractive = onTap != null || onLongPress != null;

    final Color bg = switch (variant) {
      VenireSurfaceVariant.tonal =>
        selected ? scheme.secondaryContainer : scheme.surfaceContainerLow,
      VenireSurfaceVariant.elevated =>
        selected ? scheme.secondaryContainer : scheme.surfaceContainerHigh,
      VenireSurfaceVariant.outlined =>
        selected ? scheme.secondaryContainer : scheme.surface,
      VenireSurfaceVariant.filled =>
        selected ? scheme.primaryContainer : scheme.surfaceContainerHighest,
    };

    final BorderSide side =
        this.side ??
        switch (variant) {
          VenireSurfaceVariant.outlined => BorderSide(
            color: selected ? scheme.primary : scheme.outlineVariant,
            width: selected ? 1.5 : 1.0,
          ),
          _ =>
            selected
                ? BorderSide(
                    color: scheme.primary.withValues(alpha: 0.45),
                    width: 1.2,
                  )
                : BorderSide.none,
        };

    Widget body = Padding(padding: padding, child: child);
    if (isInteractive) {
      body = InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        borderRadius: borderRadius,
        child: body,
      );
    }

    Widget surface = Material(
      color: bg,
      elevation: variant == VenireSurfaceVariant.elevated ? 1.5 : 0,
      shadowColor: scheme.shadow.withValues(alpha: 0.16),
      shape: RoundedSuperellipseBorder(
        borderRadius: borderRadius,
        side: side,
      ),
      clipBehavior: Clip.antiAlias,
      child: body,
    );

    if (isInteractive && pressFeedback) {
      surface = VenireElasticPress(child: surface);
    }

    if (margin != null) {
      surface = Padding(padding: margin!, child: surface);
    }
    return surface;
  }
}

/// 高密度分组标题栏（参考 Rossi `CalmSectionHeader`）。
class VenireSectionHeader extends StatelessWidget {
  const VenireSectionHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.icon,
    this.badge,
    this.trailing,
    this.padding = const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Widget? badge;
  final Widget? trailing;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Padding(
      padding: padding,
      child: Row(
        children: [
          if (icon != null) ...[
            Icon(icon, size: 18, color: scheme.primary),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (badge != null) ...[
                      const SizedBox(width: 8),
                      badge!,
                    ],
                  ],
                ),
                if (subtitle != null && subtitle!.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (trailing != null) ...[
            const SizedBox(width: 8),
            trailing!,
          ],
        ],
      ),
    );
  }
}

/// 可折叠 M3E 卡片（参考 Rossi `CalmExpansionTile` + FlClash 折叠展开动效）：
/// 适用于普通 `Column` / `ListView`；Sliver 场景请直接使用透出的 `SliverCollapsibleSection`。
class VenireCollapsibleCard extends StatefulWidget {
  const VenireCollapsibleCard({
    super.key,
    required this.title,
    required this.child,
    this.subtitle,
    this.icon,
    this.trailing,
    this.initiallyExpanded = false,
    this.onExpansionChanged,
    this.variant = VenireSurfaceVariant.tonal,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Widget? trailing;
  final Widget child;
  final bool initiallyExpanded;
  final ValueChanged<bool>? onExpansionChanged;
  final VenireSurfaceVariant variant;

  @override
  State<VenireCollapsibleCard> createState() => _VenireCollapsibleCardState();
}

class _VenireCollapsibleCardState extends State<VenireCollapsibleCard> {
  late bool _expanded;

  @override
  void initState() {
    super.initState();
    _expanded = widget.initiallyExpanded;
  }

  void _toggle() {
    setState(() => _expanded = !_expanded);
    widget.onExpansionChanged?.call(_expanded);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final duration = context.venireMotionDuration(VenireMotion.defaultEffects);

    return VenireSurfaceCard(
      variant: widget.variant,
      padding: EdgeInsets.zero,
      pressFeedback: false,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: _toggle,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: [
                  if (widget.icon != null) ...[
                    Icon(widget.icon, size: 20, color: scheme.primary),
                    const SizedBox(width: 10),
                  ],
                  Expanded(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.title,
                          style: textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (widget.subtitle != null &&
                            widget.subtitle!.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            widget.subtitle!,
                            style: textTheme.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  if (widget.trailing != null) ...[
                    const SizedBox(width: 8),
                    widget.trailing!,
                  ],
                  const SizedBox(width: 6),
                  AnimatedRotation(
                    turns: _expanded ? 0.5 : 0.0,
                    duration: duration,
                    curve: VenireMotion.standardSpatialCurve,
                    child: Icon(
                      Icons.expand_more_rounded,
                      size: 20,
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
          AnimatedCrossFade(
            firstChild: const SizedBox.shrink(),
            secondChild: Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
              child: widget.child,
            ),
            crossFadeState: _expanded
                ? CrossFadeState.showSecond
                : CrossFadeState.showFirst,
            duration: duration,
            sizeCurve: VenireMotion.standardSpatialCurve,
          ),
        ],
      ),
    );
  }
}
