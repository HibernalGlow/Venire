import 'package:flutter/material.dart';
import 'package:material_ui/material_ui.dart' as mui;
import 'package:prism_ui/icons/icons.dart' as prism_icons;
import 'package:prism_ui/shape.dart' as prism_shape;

import '../venire_prism_bridge.dart';
import '../venire_prism_motion_wrappers.dart';

/// 共享动作分组槽的统一几何度量（提炼自 Rossi `ActionGroupMetrics` + FlClash）。
abstract final class VenireActionGroupMetrics {
  static const double buttonSize = 40.0;
  static const double iconSize = 20.0;
  static const double gapWithinGroup = 4.0;
  static const double gapBetweenGroups = 12.0;
  static const double wellPadding = 2.0;
  static const double radius = 12.0;
}

/// 一组动作图标按钮共用的下沉容器槽：
/// - 侧栏底部快捷区传 `Axis.vertical`，锁宽 [VenireActionGroupMetrics.buttonSize]；
/// - 顶栏或 Dock 尾部动作槽传 `Axis.horizontal`，锁高 [VenireActionGroupMetrics.buttonSize]。
class VenireActionGroup extends StatelessWidget {
  const VenireActionGroup({
    super.key,
    required this.children,
    this.fill,
    this.axis = Axis.horizontal,
    this.bubbleTargets = true,
  });

  final List<Widget> children;
  final Color? fill;
  final Axis axis;
  final bool bubbleTargets;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isHorizontal = axis == Axis.horizontal;
    return Container(
      height: isHorizontal ? VenireActionGroupMetrics.buttonSize : null,
      width: isHorizontal ? null : VenireActionGroupMetrics.buttonSize,
      padding: EdgeInsets.symmetric(
        horizontal: isHorizontal ? VenireActionGroupMetrics.wellPadding : 0,
        vertical: isHorizontal ? 0 : VenireActionGroupMetrics.wellPadding,
      ),
      decoration: ShapeDecoration(
        color: fill ?? scheme.surfaceContainerHigh,
        shape: prism_shape.AppShape.all(VenireActionGroupMetrics.radius),
      ),
      child: Flex(
        direction: axis,
        mainAxisSize: MainAxisSize.min,
        children: children,
      ),
    );
  }
}

/// 动作槽内的单颗图标按钮（基于 FlClash `ElasticPress` 弹簧形变，无冲突按压水波纹）。
class VenireActionIconButton extends StatelessWidget {
  const VenireActionIconButton({
    super.key,
    this.icon,
    this.glyph,
    required this.tooltip,
    required this.onPressed,
    this.onLongPress,
    this.enabled = true,
    this.muted = false,
    this.selected = false,
  }) : assert(
         (icon != null) != (glyph != null),
         'Provide exactly one of icon or glyph.',
       );

  final Widget? icon;
  final prism_icons.Glyph? glyph;
  final String tooltip;
  final VoidCallback? onPressed;
  final VoidCallback? onLongPress;
  final bool enabled;
  final bool muted;
  final bool selected;

  static ButtonStyle style(BuildContext context, {bool selected = false}) {
    final scheme = Theme.of(context).colorScheme;
    final fg = selected ? scheme.onSecondaryContainer : scheme.onSurfaceVariant;
    return ButtonStyle(
      iconSize: const WidgetStatePropertyAll(VenireActionGroupMetrics.iconSize),
      fixedSize: const WidgetStatePropertyAll(
        Size.square(VenireActionGroupMetrics.buttonSize),
      ),
      minimumSize: const WidgetStatePropertyAll(
        Size.square(VenireActionGroupMetrics.buttonSize),
      ),
      maximumSize: const WidgetStatePropertyAll(
        Size.square(VenireActionGroupMetrics.buttonSize),
      ),
      padding: const WidgetStatePropertyAll(EdgeInsets.zero),
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      shape: WidgetStatePropertyAll(prism_shape.AppShape.all(10)),
      backgroundColor: WidgetStatePropertyAll(
        selected ? scheme.secondaryContainer : Colors.transparent,
      ),
      foregroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.disabled)) {
          return scheme.onSurfaceVariant.withValues(alpha: 0.38);
        }
        return fg;
      }),
      overlayColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.pressed)) {
          return Colors.transparent;
        }
        if (states.contains(WidgetState.hovered)) {
          return fg.withValues(alpha: 0.08);
        }
        if (states.contains(WidgetState.focused)) {
          return fg.withValues(alpha: 0.12);
        }
        return Colors.transparent;
      }),
    );
  }

  static mui.ButtonStyle materialUiStyle(
    BuildContext context, {
    bool selected = false,
  }) {
    final scheme = mui.Theme.of(context).colorScheme;
    final fg = selected ? scheme.onSecondaryContainer : scheme.onSurfaceVariant;
    return mui.ButtonStyle(
      iconSize: const WidgetStatePropertyAll(VenireActionGroupMetrics.iconSize),
      fixedSize: const WidgetStatePropertyAll(
        Size.square(VenireActionGroupMetrics.buttonSize),
      ),
      minimumSize: const WidgetStatePropertyAll(
        Size.square(VenireActionGroupMetrics.buttonSize),
      ),
      maximumSize: const WidgetStatePropertyAll(
        Size.square(VenireActionGroupMetrics.buttonSize),
      ),
      padding: const WidgetStatePropertyAll(EdgeInsets.zero),
      tapTargetSize: mui.MaterialTapTargetSize.shrinkWrap,
      shape: WidgetStatePropertyAll(prism_shape.AppShape.all(10)),
      backgroundColor: WidgetStatePropertyAll(
        selected ? scheme.secondaryContainer : Colors.transparent,
      ),
      foregroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.disabled)) {
          return scheme.onSurfaceVariant.withValues(alpha: 0.38);
        }
        return fg;
      }),
      overlayColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.pressed)) {
          return Colors.transparent;
        }
        if (states.contains(WidgetState.hovered)) {
          return fg.withValues(alpha: 0.08);
        }
        if (states.contains(WidgetState.focused)) {
          return fg.withValues(alpha: 0.12);
        }
        return Colors.transparent;
      }),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isInteractive = enabled && !muted && onPressed != null;
    final Widget iconWidget;
    if (glyph != null) {
      iconWidget = prism_icons.GlyphIcon(glyph!);
    } else {
      iconWidget = icon!;
    }
    return VenirePrismThemeBridge(
      child: VenireElasticPress(
        enabled: isInteractive,
        child: IconButton(
          tooltip: tooltip,
          onPressed: enabled ? onPressed : null,
          onLongPress: enabled ? onLongPress : null,
          style: muted
              ? style(context, selected: selected).copyWith(
                  foregroundColor: WidgetStatePropertyAll(
                    scheme.onSurfaceVariant.withValues(alpha: 0.38),
                  ),
                )
              : style(context, selected: selected),
          icon: iconWidget,
        ),
      ),
    );
  }
}


/// 动作槽内的单颗开关按钮（`on` 态使用 tonal 容器底 + [prism_icons.AnimatedGlyph] 填充动画）。
class VenireActionToggleButton extends StatelessWidget {
  const VenireActionToggleButton({
    super.key,
    this.icon,
    this.glyph,
    required this.tooltip,
    required this.on,
    required this.onPressed,
    this.enabled = true,
  }) : assert(
         (icon != null) != (glyph != null),
         'Provide exactly one of icon or glyph.',
       );

  final Widget? icon;
  final prism_icons.Glyph? glyph;
  final String tooltip;
  final bool on;
  final bool enabled;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final isInteractive = enabled && onPressed != null;
    final Widget iconWidget = glyph != null
        ? prism_icons.AnimatedGlyph(glyph: glyph!, filled: on)
        : icon!;
    return VenirePrismThemeBridge(
      child: VenireElasticPress(
        enabled: isInteractive,
        child: IconButton(
          isSelected: on,
          tooltip: tooltip,
          onPressed: enabled ? onPressed : null,
          style: VenireActionIconButton.style(context, selected: on),
          icon: iconWidget,
        ),
      ),
    );
  }
}
