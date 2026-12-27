import 'package:flutter/material.dart';

import '../energy/venire_energy_theme.dart';
import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../motion/venire_motion_theme.dart';
import '../venire_motion_tier.dart';
import '../venire_prism_motion_wrappers.dart';

import 'package:venire_design_system/icons.dart';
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
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final isEnergy = energy != null;
    final isDark = scheme.brightness == Brightness.dark;
    final isInteractive = onTap != null || onLongPress != null;
    final duration = context.venireMotionDuration(VenireMotion.fastEffects);

    final Color bg = isEnergy
        ? switch (variant) {
            VenireSurfaceVariant.tonal =>
              selected
                  ? scheme.primaryContainer
                  : (isDark ? const Color(0xFF0A0B0E) : Colors.white),
            VenireSurfaceVariant.elevated =>
              selected ? scheme.primaryContainer : scheme.surfaceContainer,
            VenireSurfaceVariant.outlined =>
              selected ? scheme.primaryContainer : scheme.surface,
            VenireSurfaceVariant.filled =>
              selected ? scheme.primaryContainer : scheme.surfaceContainerHigh,
          }
        : switch (variant) {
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
            color: selected ? scheme.outline : scheme.outlineVariant,
            width: selected ? 1.5 : 1.0,
          ),
          _ =>
            selected
                ? BorderSide(
                    color: isEnergy
                        ? scheme.outline
                        : scheme.primary.withValues(alpha: 0.45),
                    width: 1.2,
                  )
                : (isEnergy
                      ? BorderSide(color: scheme.outlineVariant, width: 1.0)
                      : BorderSide.none),
        };

    final shape = RoundedSuperellipseBorder(
      borderRadius: borderRadius,
      side: side,
    );

    // 装饰层在 Material 之下，后代 InkWell / 选中 ListTile 的水波与底色必须
    // 落在装饰层之上的透明 Material 才可见（否则 Flutter 会断言 ink 被遮住）。
    Widget body = AnimatedContainer(
      duration: duration,
      curve: VenireMotion.standardSpatialCurve,
      decoration: ShapeDecoration(
        color: bg,
        shape: shape,
      ),
      padding: padding,
      child: Material(type: MaterialType.transparency, child: child),
    );
    if (isInteractive) {
      body = InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        customBorder: shape,
        child: body,
      );
    }

    Widget surface = Material(
      type: MaterialType.transparency,
      elevation: variant == VenireSurfaceVariant.elevated ? 1.5 : 0,
      shadowColor: scheme.shadow.withValues(alpha: 0.16),
      shape: shape,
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

/// 默认带物理动效的通用交互表面基座（替代手写 `InkWell + Container`）：
/// - 自动读取 [VenireMotionTheme] 时长与曲线；
/// - 按压时在 `radius` ↔ `pressedRadius` 之间执行超椭圆形变；
/// - 仅在 `rich` 档位且可交互时挂载 [VenireElasticPress]，低档位零控制器开销。
class VenireInteractiveSurface extends StatefulWidget {
  const VenireInteractiveSurface({
    super.key,
    required this.child,
    this.onTap,
    this.onLongPress,
    this.radius = VenireShapes.medium,
    this.pressedRadius = VenireShapes.small,
    this.color,
    this.side = BorderSide.none,
    this.padding,
    this.constraints,
    this.pressFeedback = true,
  });

  final Widget child;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final double radius;
  final double pressedRadius;
  final Color? color;
  final BorderSide side;
  final EdgeInsetsGeometry? padding;
  final BoxConstraints? constraints;
  final bool pressFeedback;

  @override
  State<VenireInteractiveSurface> createState() =>
      _VenireInteractiveSurfaceState();
}

class _VenireInteractiveSurfaceState extends State<VenireInteractiveSurface> {
  bool _pressed = false;

  void _handleHighlightChanged(bool highlighted) {
    if (_pressed == highlighted) return;
    setState(() => _pressed = highlighted);
  }

  @override
  Widget build(BuildContext context) {
    final motion = VenireMotionTheme.of(context);
    final isInteractive = widget.onTap != null || widget.onLongPress != null;
    final effectiveRadius =
        (isInteractive && _pressed) ? widget.pressedRadius : widget.radius;
    final clipShape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(effectiveRadius),
    );
    final shape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(effectiveRadius),
      side: widget.side,
    );

    Widget content = AnimatedContainer(
      duration: motion.effectiveSpatial(context),
      curve: motion.effectiveSpatialCurve(context),
      constraints: widget.constraints,
      padding: widget.padding,
      decoration: ShapeDecoration(color: widget.color, shape: shape),
      child: widget.child,
    );

    content = Material(
      type: MaterialType.transparency,
      shape: clipShape,
      clipBehavior: Clip.antiAlias,
      child: isInteractive
          ? InkWell(
              onTap: widget.onTap,
              onLongPress: widget.onLongPress,
              onHighlightChanged: _handleHighlightChanged,
              customBorder: clipShape,
              child: content,
            )
          : content,
    );

    if (!motion.enableElasticPress || !isInteractive || !widget.pressFeedback) {
      return content;
    }
    return VenireElasticPress(child: content);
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
    this.onTap,
    this.margin,
    this.padding = const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Widget? badge;
  final Widget? trailing;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry? margin;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final effectiveTrailing =
        trailing ??
        (onTap != null
            ? GlyphIcon(
                AppGlyphs.chevronForward,
                size: 16,
                color: scheme.onSurfaceVariant,
              )
            : null);
    Widget content = Padding(
      padding: padding,
      child: Row(
        children: [
          if (icon != null) ...[
            VenireAutoGlyphIcon.fromIconData(icon, size: 18, color: scheme.primary),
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
          if (effectiveTrailing != null) ...[
            const SizedBox(width: 8),
            effectiveTrailing,
          ],
        ],
      ),
    );
    if (onTap != null) {
      content = MouseRegion(
        cursor: SystemMouseCursors.click,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: content,
        ),
      );
    }
    if (margin != null) {
      content = Padding(padding: margin!, child: content);
    }
    return content;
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
                    VenireAutoGlyphIcon.fromIconData(widget.icon, size: 20, color: scheme.primary),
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
                    child: GlyphIcon(AppGlyphs.chevronDown, size: 20, color: scheme.onSurfaceVariant),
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

/// 柔和半透明分隔线（适配 M3E 与 EnergyUI 极细发丝描边，替代生硬原生 `Divider`）。
class VenireDivider extends StatelessWidget {
  const VenireDivider({
    super.key,
    this.height,
    this.width,
    this.thickness = 1,
    this.indent = 0,
    this.endIndent = 0,
    this.color,
    this.vertical = false,
  });

  final double? height;
  final double? width;
  final double thickness;
  final double indent;
  final double endIndent;
  final Color? color;
  final bool vertical;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    final lineColor =
        color ??
        scheme.outlineVariant.withValues(alpha: isEnergy ? 0.42 : 0.26);
    if (vertical) {
      return SizedBox(
        width: width ?? 16,
        child: Center(
          child: Container(
            width: thickness,
            margin: EdgeInsets.only(top: indent, bottom: endIndent),
            color: lineColor,
          ),
        ),
      );
    }
    return SizedBox(
      height: height ?? 16,
      child: Center(
        child: Container(
          height: thickness,
          margin: EdgeInsetsDirectional.only(start: indent, end: endIndent),
          color: lineColor,
        ),
      ),
    );
  }
}
