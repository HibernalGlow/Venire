import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import 'venire_feedback.dart';

/// 紧凑胶囊徽标（参考 Rossi `CalmBadge` + M3E 全圆角语法）。
class VenireBadge extends StatelessWidget {
  const VenireBadge({
    super.key,
    required this.label,
    this.icon,
    this.tone = VenireTone.primary,
    this.compact = false,
  });

  final String label;
  final IconData? icon;
  final VenireTone tone;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final colors = resolveVenireToneColors(scheme, tone);
    final textTheme = Theme.of(context).textTheme;

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 7 : 10,
        vertical: compact ? 2 : 4,
      ),
      decoration: BoxDecoration(
        color: colors.container,
        borderRadius: BorderRadius.circular(VenireShapes.full),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(
              icon,
              size: compact ? 12 : 14,
              color: colors.onContainer,
            ),
            SizedBox(width: compact ? 3 : 4),
          ],
          Text(
            label,
            style: textTheme.labelSmall?.copyWith(
              color: colors.onContainer,
              fontWeight: FontWeight.w700,
              fontSize: compact ? 11 : null,
            ),
          ),
        ],
      ),
    );
  }
}

/// 分段胶囊标签项定义。
class VenireSegmentItem<T> {
  const VenireSegmentItem({
    required this.value,
    required this.label,
    this.icon,
    this.badgeText,
  });

  final T value;
  final String label;
  final IconData? icon;
  final String? badgeText;
}

/// M3E 分段胶囊切换器（参考 Rossi `CalmPillTabs` / `CalmSegmentedControl`）：
/// - 选中项呈现 M3E `primaryContainer` 胶囊底色与平滑过渡；
/// - 兼顾触屏与桌面高密度点击热区。
class VenireSegmentedTabs<T> extends StatelessWidget {
  const VenireSegmentedTabs({
    super.key,
    required this.items,
    required this.selected,
    required this.onSelected,
    this.expand = false,
    this.compact = false,
  });

  final List<VenireSegmentItem<T>> items;
  final T selected;
  final ValueChanged<T> onSelected;
  final bool expand;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final reduced = MediaQuery.disableAnimationsOf(context);
    final duration = reduced ? Duration.zero : VenireMotion.fastEffects;

    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(VenireShapes.full),
      ),
      child: Row(
        mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
        children: [
          for (final item in items)
            _buildTab(
              context: context,
              item: item,
              isSelected: item.value == selected,
              scheme: scheme,
              textTheme: textTheme,
              duration: duration,
            ),
        ],
      ),
    );
  }

  Widget _buildTab({
    required BuildContext context,
    required VenireSegmentItem<T> item,
    required bool isSelected,
    required ColorScheme scheme,
    required TextTheme textTheme,
    required Duration duration,
  }) {
    final fg = isSelected ? scheme.onPrimaryContainer : scheme.onSurfaceVariant;
    final child = InkWell(
      onTap: () => onSelected(item.value),
      borderRadius: BorderRadius.circular(VenireShapes.full),
      child: AnimatedContainer(
        duration: duration,
        curve: VenireMotion.standardSpatialCurve,
        padding: EdgeInsets.symmetric(
          horizontal: compact ? 10 : 14,
          vertical: compact ? 6 : 8,
        ),
        decoration: BoxDecoration(
          color: isSelected ? scheme.primaryContainer : Colors.transparent,
          borderRadius: BorderRadius.circular(VenireShapes.full),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (item.icon != null) ...[
              Icon(item.icon, size: compact ? 15 : 16, color: fg),
              const SizedBox(width: 5),
            ],
            Flexible(
              child: Text(
                item.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: textTheme.labelMedium?.copyWith(
                  color: fg,
                  fontWeight: isSelected ? FontWeight.w700 : FontWeight.w600,
                ),
              ),
            ),
            if (item.badgeText != null) ...[
              const SizedBox(width: 5),
              Text(
                item.badgeText!,
                style: textTheme.labelSmall?.copyWith(
                  color: fg.withValues(alpha: 0.8),
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ],
        ),
      ),
    );

    return expand ? Expanded(child: child) : child;
  }
}
