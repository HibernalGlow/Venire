import 'package:flutter/material.dart';
import 'package:prism_ui/icons/glyph.dart' show Glyph;

/// 底栏图标来源（sealed，一次覆盖三方底栏的图标类型）。
///
/// - [VenireGlyphIcon]：prism `Glyph`（`NavigationDockDestination` 硬要求）；
/// - [VenireIconDataIcon]：Flutter `IconData`（`CalmNavItem` 用）；
/// - [VenireWidgetIcon]：任意 Widget（`VenireFloatingDestination` / Ptilo 矢量图标用）。
sealed class VenireNavIcon {
  const VenireNavIcon();

  /// 解析为可渲染 Widget；[selected] 决定是否用 [VenireNavIcon.selected] 变体。
  Widget resolve({required bool selected, required double size, Color? color});

  /// 是否可无损降级到 prism `NavigationDock`（仅 [VenireGlyphIcon] 可以）。
  bool get supportsPrismDock => this is VenireGlyphIcon;
}

/// prism `Glyph` 图标（唯一能进 `VenireDockStyle.prismDock` 的形态）。
final class VenireGlyphIcon extends VenireNavIcon {
  const VenireGlyphIcon(this.glyph, {this.selectedGlyph});

  final Glyph glyph;
  final Glyph? selectedGlyph;

  @override
  Widget resolve({required bool selected, required double size, Color? color}) =>
      _PrismGlyphPaint(
        glyph: selected ? (selectedGlyph ?? glyph) : glyph,
        size: size,
        color: color,
      );

  Glyph glyphFor({required bool selected}) =>
      selected ? (selectedGlyph ?? glyph) : glyph;
}

/// Flutter `IconData` 图标。
final class VenireIconDataIcon extends VenireNavIcon {
  const VenireIconDataIcon(this.icon, {this.selectedIcon});

  final IconData icon;
  final IconData? selectedIcon;

  @override
  Widget resolve({required bool selected, required double size, Color? color}) =>
      Icon(
        selected ? (selectedIcon ?? icon) : icon,
        size: size,
        color: color,
      );
}

/// 任意 Widget 图标（Ptilo 矢量图标等）。
final class VenireWidgetIcon extends VenireNavIcon {
  const VenireWidgetIcon(this.icon, {this.selectedIcon});

  final Widget icon;
  final Widget? selectedIcon;

  @override
  Widget resolve({required bool selected, required double size, Color? color}) {
    final target = selected ? (selectedIcon ?? icon) : icon;
    // 必须把 color / size 透传给子树：Ptilo 的 `PtiloVectorIcon` 等自定义图标
    // 会读 `IconTheme.of(context).color`，否则会回落到 `onSurface`，
    // 在深色底栏（`primaryContainer` 深色）上渲染成浅色而非语义前景色。
    return IconTheme.merge(
      data: IconThemeData(color: color, size: size),
      child: target,
    );
  }
}

/// prism `Glyph` 的最小绘制封装（`prism_ui` 未导出可直接用的 glyph widget）。
class _PrismGlyphPaint extends StatelessWidget {
  const _PrismGlyphPaint({
    required this.glyph,
    required this.size,
    this.color,
  });

  final Glyph glyph;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return CustomPaint(
      size: Size.square(size),
      painter: _GlyphPainter(
        glyph: glyph,
        color: color ?? scheme.onSurface,
        scale: size / Glyph.size,
      ),
    );
  }
}

class _GlyphPainter extends CustomPainter {
  const _GlyphPainter({
    required this.glyph,
    required this.color,
    required this.scale,
  });

  final Glyph glyph;
  final Color color;
  final double scale;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(scale, scale);
    for (final shape in glyph.shapes) {
      final path = shape.path;
      if (shape.solid) {
        canvas.drawPath(path, Paint()..color = color);
      } else {
        canvas.drawPath(
          path,
          Paint()
            ..color = color
            ..style = PaintingStyle.stroke
            ..strokeWidth = Glyph.strokeWidth
            ..strokeCap = StrokeCap.round
            ..strokeJoin = StrokeJoin.round,
        );
      }
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _GlyphPainter oldDelegate) =>
      oldDelegate.glyph != glyph ||
      oldDelegate.color != color ||
      oldDelegate.scale != scale;
}

/// 底栏目的地（超集，兼容 `CalmNavItem` / `NavigationDockDestination` /
/// `VenireFloatingDestination` 三方字段）。
@immutable
class VenireDockDestination {
  const VenireDockDestination({
    required this.label,
    required this.icon,
    this.selectedIcon,
    this.badgeCount,
    this.shortcut,
  });

  final String label;
  final VenireNavIcon icon;
  final VenireNavIcon? selectedIcon;
  final int? badgeCount;
  final String? shortcut;

  /// 选中态图标（未给 [selectedIcon] 时回落 [icon]）。
  VenireNavIcon get effectiveSelectedIcon => selectedIcon ?? icon;
}

/// 底栏风格。
///
/// - [calmBottom] / [calmRail]：Rossi CalmUI 底座；
/// - [prismDock]：FlClash `NavigationDock`（iOS 27 风格，需 `Glyph` 图标）；
/// - [expressiveFloating]：Ptilo 原版 `HorizontalFloatingToolbar` 饱满悬浮胶囊；
/// - [expressiveDocked]：Ptilo 原版 `DOCKED_BOTTOM` 24dp 通栏；
/// - [legacySalomon]：旧 `salomon_bottom_bar` 实现（已弃用）。
enum VenireDockStyle {
  calmBottom,
  calmRail,
  prismDock,
  expressiveFloating,
  expressiveDocked,

  @Deprecated('salomon_bottom_bar will be removed in a later release')
  legacySalomon,
}

/// 标签显示模式（1:1 取自 Ptilo `DockLabelMode`）。
enum VenireDockLabelMode {
  /// 仅选中项展开文字。
  selectedOnly,

  /// 始终显示文字。
  always,

  /// 纯图标。
  iconOnly,
}

/// 全局中枢按钮停靠位置（1:1 取自 Ptilo `GlobalHubAnchor`）。
enum VenireDockAnchor {
  bottomCenter,
  bottomStart,
  bottomEnd,

  /// 底栏右侧独立大号 Expressive 悬浮按钮。
  floatingBeside,
  topBar,
}

/// 工作区气泡入口位置（1:1 取自 Ptilo `MobileBubblePlacement`）。
enum VenireBubblePlacement { floatingAboveDock, inBottomDock, inTopBar }
