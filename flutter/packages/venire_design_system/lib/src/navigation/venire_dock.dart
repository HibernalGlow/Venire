import 'package:flutter/material.dart';
import 'package:venire_design_system/icons.dart';

import '../energy/widgets/energy_decorators.dart';
import '../venire_motion_tier.dart';
import 'venire_navigation_layers.dart';

/// 底栏图标来源（sealed，一次覆盖三方底栏的图标类型）。
///
/// - [VenireGlyphIcon]：prism `Glyph`（`NavigationDockDestination` 硬要求，支持未选中描边 / 选中填充双态）；
/// - [VenireIconDataIcon]：Flutter `IconData`（`CalmNavItem` 用）；
/// - [VenireWidgetIcon]：任意 Widget（`VenireFloatingDestination` / Ptilo 矢量图标用）。
sealed class VenireNavIcon {
  const VenireNavIcon();

  /// 解析为可渲染 Widget；[selected] 决定是否用 [VenireNavIcon.selected] 变体。
  Widget resolve({required bool selected, required double size, Color? color});

  /// 是否可无损降级到 prism `NavigationDock`（仅 [VenireGlyphIcon] 可以）。
  bool get supportsPrismDock => this is VenireGlyphIcon;
}

/// prism `Glyph` 图标（唯一能进 `VenireDockStyle.prismDock` 的形态，支持未选中描边 ↔ 选中填充双态过渡）。
final class VenireGlyphIcon extends VenireNavIcon {
  const VenireGlyphIcon(this.glyph, {this.selectedGlyph});

  final Glyph glyph;
  final Glyph? selectedGlyph;

  @override
  Widget resolve({
    required bool selected,
    required double size,
    Color? color,
  }) => _DockGlyphIcon(
    glyph: selected ? (selectedGlyph ?? glyph) : glyph,
    filled: selected,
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
  Widget resolve({
    required bool selected,
    required double size,
    Color? color,
  }) =>
      VenireAutoGlyphIcon.fromIconData(selected ? (selectedIcon ?? icon) : icon, size: size, color: color);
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

/// 支持双态填充的底栏 Glyph 渲染器：rich 动效档位走 [AnimatedGlyphIcon] 弹跳填充，
/// 其余档位走静态 [GlyphIcon]（未选中 `fill: 0.0` 描边 / 选中 `fill: 1.0` 实心填充）。
class _DockGlyphIcon extends StatelessWidget {
  const _DockGlyphIcon({
    required this.glyph,
    required this.filled,
    required this.size,
    this.color,
  });

  final Glyph glyph;
  final bool filled;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final resolvedColor =
        color ??
        IconTheme.of(context).color ??
        Theme.of(context).colorScheme.onSurface;
    if (context.venireMotionTier.enableAnimatedGlyphs) {
      return AnimatedGlyphIcon(
        glyph,
        filled: filled,
        size: size,
        color: resolvedColor,
      );
    }
    return GlyphIcon(
      glyph,
      fill: filled ? 1.0 : 0.0,
      size: size,
      color: resolvedColor,
    );
  }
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
    this.energyFamily,
    this.layers,
    this.layeredIcon = false,
  });

  final String label;
  final VenireNavIcon icon;
  final VenireNavIcon? selectedIcon;
  final int? badgeCount;
  final String? shortcut;
  final VenireEnergyAccentFamily? energyFamily;
  final VenireNavigationLayers? layers;
  final bool layeredIcon;

  Widget buildNavigationIcon({
    required bool selected,
    required double progress,
    required double size,
    required Color color,
    bool onPill = true,
    bool reduceMotion = false,
    ({Animation<double> position, int index})? drag,
  }) {
    Widget resolve(double side, Color ink) => (selected ? effectiveSelectedIcon : icon).resolve(
      selected: selected, size: side, color: ink,
    );
    final pair = layers;
    if (pair == null || !layeredIcon) return resolve(size, color);
    Widget mark(double selection) => VenireNavigationMark(
      layers: pair,
      family: energyFamily ?? VenireEnergyAccentFamily.blue,
      size: size,
      selected: selected,
      progress: selection,
      reduceMotion: reduceMotion,
      onPill: onPill,
      iconBuilder: resolve,
    );
    if (drag == null || reduceMotion) return mark(progress);
    // Track the same fractional slot as the sliding pill. Preview only the
    // visual state until release, keeping the current page and its semantics.
    return AnimatedBuilder(
      animation: drag.position,
      builder: (_, _) {
        final distance = (drag.position.value - drag.index).abs();
        return mark(1 - distance.clamp(0.0, 1.0));
      },
    );
  }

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
