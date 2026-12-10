import 'package:flutter/material.dart';

import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';
import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../motion/venire_motion_theme.dart';
import '../venire_motion_tier.dart';
import 'venire_feedback.dart';
import 'venire_surface.dart';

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
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final isDark = scheme.brightness == Brightness.dark;
    final colors = resolveVenireToneColors(scheme, tone);
    final energyFamily = energy != null
        ? resolveVenireEnergyToneFamily(tone)
        : null;
    final textTheme = Theme.of(context).textTheme;

    final bgColor = energyFamily != null
        ? energyFamily.topColor.withValues(alpha: isDark ? 0.22 : 0.13)
        : colors.container;
    final fgColor = energyFamily != null
        ? (isDark ? energyFamily.highlightColor : energyFamily.topColor)
        : colors.onContainer;
    final border = energyFamily != null
        ? Border.all(
            color: energyFamily.topColor.withValues(alpha: isDark ? 0.44 : 0.30),
          )
        : (energy != null ? Border.all(color: scheme.outlineVariant) : null);

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 7 : 10,
        vertical: compact ? 2 : 4,
      ),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(VenireShapes.full),
        border: border,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(
              icon,
              size: compact ? 12 : 14,
              color: fgColor,
            ),
            SizedBox(width: compact ? 3 : 4),
          ],
          Text(
            label,
            style: textTheme.labelSmall?.copyWith(
              color: fgColor,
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
/// - EnergyUI 主题下按分段索引分配多色能量渐变胶囊（4 官方主色 + 2 辅色）；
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
    final duration = context.venireMotionDuration(VenireMotion.fastEffects);
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;

    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: isEnergy ? scheme.surfaceContainer : scheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(VenireShapes.full),
        border: isEnergy ? Border.all(color: scheme.outlineVariant) : null,
      ),
      child: Row(
        mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
        children: [
          for (final (index, item) in items.indexed)
            _buildTab(
              context: context,
              index: index,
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
    required int index,
    required VenireSegmentItem<T> item,
    required bool isSelected,
    required ColorScheme scheme,
    required TextTheme textTheme,
    required Duration duration,
  }) {
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final family = energy != null
        ? VenireEnergyAccentFamily.forIndex(index)
        : null;
    final isEnergySelected = family != null && isSelected;
    final fg = isEnergySelected
        ? family.onPillForeground
        : (isSelected ? scheme.onPrimaryContainer : scheme.onSurfaceVariant);
    final iconColor = isEnergySelected
        ? family.onPillForeground
        : (family != null
              ? family.restingTint(scheme.onSurfaceVariant, energy!.brightness)
              : fg);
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
          color: isEnergySelected
              ? null
              : (isSelected ? scheme.primaryContainer : Colors.transparent),
          gradient: isEnergySelected
              ? LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: family.pillGradient,
                )
              : null,
          boxShadow: isEnergySelected
              ? [
                  BoxShadow(
                    color: family.ambientGlow.withValues(alpha: 0.36),
                    blurRadius: 11,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
          borderRadius: BorderRadius.circular(VenireShapes.full),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (item.icon != null) ...[
              Icon(item.icon, size: compact ? 15 : 16, color: iconColor),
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

/// 零样板可切换胶囊按钮（对齐 Ptilo CMP 选中态圆角形变 + 超椭圆边界）：
/// 后续新增筛选条、标签页胶囊、二级维度按钮直接使用即可自动获得圆角形变与临界阻尼过渡。
class VenireAnimatedPill extends StatelessWidget {
  const VenireAnimatedPill({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
    this.icon,
    this.minHeight = 36,
    this.unselectedRadius = VenireShapes.medium,
    this.padding = const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;
  final double minHeight;
  final double unselectedRadius;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final duration = context.venireMotionDuration(VenireMotion.fastEffects);
    final isEnergySelected = energy != null && selected;
    final shape = VenireShapes.allShape(
      (energy != null || selected) ? minHeight / 2 : unselectedRadius,
    );
    final fg = isEnergySelected
        ? scheme.onPrimary
        : (selected ? scheme.onPrimaryContainer : scheme.onSurfaceVariant);

    return Material(
      type: MaterialType.transparency,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        customBorder: shape,
        onTap: onTap,
        child: AnimatedContainer(
          duration: duration,
          curve: VenireMotion.standardSpatialCurve,
          constraints: BoxConstraints(minHeight: minHeight),
          decoration: ShapeDecoration(
            color: isEnergySelected
                ? scheme.primary
                : (selected
                      ? scheme.primaryContainer
                      : (energy != null
                            ? scheme.surfaceContainer
                            : scheme.surfaceContainerHigh)),
            shape: energy != null
                ? StadiumBorder(
                    side: isEnergySelected
                        ? BorderSide.none
                        : BorderSide(color: scheme.outlineVariant),
                  )
                : shape,
          ),
          padding: padding,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 16, color: fg),
                const SizedBox(width: 6),
              ],
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: fg,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 统一可选胶囊基座（复刻 Ptilo CMP `ToggleButtonShapes`）：
/// 选中态自动在 `12dp <-> 24dp` 之间做超椭圆形变、按压收缩至 `8dp`、
/// 前景色/背景色平滑插值，并按 [VenireMotionTheme] 自动挂载弹性按压与降级。
class VenireSelectablePill extends StatelessWidget {
  const VenireSelectablePill({
    super.key,
    required this.selected,
    required this.label,
    required this.onTap,
    this.icon,
    this.trailing,
    this.selectedRadius = VenireShapes.extraLarge,
    this.unselectedRadius = VenireShapes.medium,
    this.pressedRadius = VenireShapes.small,
    this.selectedColor,
    this.unselectedColor,
    this.selectedForegroundColor,
    this.unselectedForegroundColor,
    this.padding = const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
    this.minHeight,
  });

  final bool selected;
  final String label;
  final VoidCallback onTap;
  final IconData? icon;
  final Widget? trailing;
  final double selectedRadius;
  final double unselectedRadius;
  final double pressedRadius;
  final Color? selectedColor;
  final Color? unselectedColor;
  final Color? selectedForegroundColor;
  final Color? unselectedForegroundColor;
  final EdgeInsetsGeometry padding;
  final double? minHeight;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final motion = VenireMotionTheme.of(context);
    final fg = selected
        ? (selectedForegroundColor ?? cs.onSecondaryContainer)
        : (unselectedForegroundColor ?? cs.onSurfaceVariant);
    final bg = selected
        ? (selectedColor ?? cs.secondaryContainer)
        : (unselectedColor ?? cs.surfaceContainerHigh);
    final baseStyle =
        Theme.of(context).textTheme.labelLarge ?? const TextStyle(fontSize: 13);

    return VenireInteractiveSurface(
      onTap: onTap,
      radius: selected ? selectedRadius : unselectedRadius,
      pressedRadius: pressedRadius,
      color: bg,
      padding: padding,
      constraints: minHeight != null
          ? BoxConstraints(minHeight: minHeight!)
          : null,
      child: AnimatedDefaultTextStyle(
        duration: motion.effectiveSpatial(context),
        curve: motion.effectiveSpatialCurve(context),
        style: baseStyle.copyWith(
          color: fg,
          fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(icon, size: 16, color: fg),
              const SizedBox(width: 6),
            ],
            Flexible(
              child: Text(
                label,
                softWrap: false,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            if (trailing != null) ...[
              const SizedBox(width: 6),
              trailing!,
            ],
          ],
        ),
      ),
    );
  }
}
