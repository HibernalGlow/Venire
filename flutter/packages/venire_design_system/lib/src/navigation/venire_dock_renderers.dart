import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/gestures.dart' show DragStartBehavior;
import 'package:flutter/physics.dart' show SpringDescription, SpringSimulation;
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart' show HapticFeedback;
import 'package:prism_ui/bar_item_presence.dart' as prism_presence;
import 'package:prism_ui/foot_bar.dart' as prism_foot;
import 'package:prism_ui/icons/glyph.dart' show Glyph;
import 'package:prism_ui/navigation_dock.dart' as prism_dock;

import '../calm/calm_navigation.dart';
import '../energy/venire_energy_theme.dart';
import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../venire_motion_tier.dart';
import 'venire_dock.dart';
import 'venire_energy_dock.dart';
import 'venire_navigation_layers.dart';

part 'venire_expressive_dock.dart';

/// 各风格底栏渲染器。
///
/// 三层来源：
/// - Rossi 底座：[renderCalmBottom] / [renderCalmRail]（CalmUI 移植版）；
/// - FlClash 补充：[renderPrismDock]（prism `NavigationDock` + `FloatingFootBar` +
///   `BarItemPresence.foot`，iOS 27 风格）；
/// - Ptilo 反向补充：[renderExpressiveFloating]（原版 `HorizontalFloatingToolbar`
///   饱满悬浮胶囊）与 [renderExpressiveDocked]（原版 `DOCKED_BOTTOM` 24dp 通栏）。

/// Ptilo 原版 `HorizontalFloatingToolbar` 饱满悬浮胶囊。
///
/// 几何与动效对齐 Material 3 Expressive 临界阻尼弹簧规范：
/// - 64dp 外胶囊（`primaryContainer`）+ 48dp 连续滑动全圆角选中药丸（`primary`）；
/// - 切换时选中药丸始终保持全圆角胶囊形态（`height / 2`，绝不退化为圆角矩形），
///   以临界阻尼空间弹簧（`VenireMotion.defaultSpatial`，零过冲）丝滑滑向目标槽位；
/// - 选中文字同步平滑展开/收起，按压时提供 `0.96x` 物理微缩放反馈；
/// - 当激活 EnergyUI 主题时，自动委托给 [VenireEnergyFloatingDock]（四色能量家族 +
///   弹性光束拉伸滑动动效）。
Widget renderExpressiveFloating({
  required BuildContext context,
  required List<VenireDockDestination> destinations,
  required int? selectedIndex,
  required ValueChanged<int> onSelected,
  required VenireDockLabelMode labelMode,
  required bool reduceMotion,
  Widget? hub,
  VenireDockAnchor hubAnchor = VenireDockAnchor.bottomCenter,
}) {
  final tier = context.venireMotionTier;
  final reduce =
      reduceMotion || tier.isOff || MediaQuery.disableAnimationsOf(context);
  final useSpring = !reduce && tier.enableSpringPhysics;
  final reducedDuration = tier.resolveDuration(VenireMotion.navMorphTransition);
  final safeSelected = _safeIndex(selectedIndex, destinations.length);
  // 窄屏下 `always` 会让全部展开项溢出：仅在 `always` 模式下测量宽度并按需降级，
  // 避免在 `selectedOnly` / `iconOnly` 每次切页时同步分配 TextPainter 布局。
  final effectiveLabelMode =
      labelMode == VenireDockLabelMode.always &&
          !_fitsAlwaysLabels(context, destinations)
      ? VenireDockLabelMode.selectedOnly
      : labelMode;

  if (Theme.of(context).extension<VenireEnergyTheme>() != null) {
    return VenireEnergyFloatingDock(
      destinations: destinations,
      selectedIndex: safeSelected,
      onSelected: onSelected,
      labelMode: effectiveLabelMode,
      reduceMotion: reduce,
      hub: hub,
      hubAnchor: hubAnchor,
    );
  }

  return _ExpressiveFloatingDock(
    destinations: destinations,
    selectedIndex: safeSelected,
    onSelected: onSelected,
    labelMode: effectiveLabelMode,
    reduceMotion: reduce,
    useSpring: useSpring,
    reducedDuration: reducedDuration,
    hub: hub,
    hubAnchor: hubAnchor,
  );
}

/// Ptilo 原版 `DOCKED_BOTTOM`：底部通栏圆角导航条。
///
/// 几何 1:1 对齐原版：topStart / topEnd 24dp、`tonalElevation` 3、
/// `navigationBarsPadding`、`Row(SpaceEvenly)`。
Widget renderExpressiveDocked({
  required BuildContext context,
  required List<VenireDockDestination> destinations,
  required int? selectedIndex,
  required ValueChanged<int> onSelected,
  required VenireDockLabelMode labelMode,
  required bool reduceMotion,
  Widget? hub,
  VenireDockAnchor hubAnchor = VenireDockAnchor.bottomCenter,
}) {
  final scheme = Theme.of(context).colorScheme;
  final textTheme = Theme.of(context).textTheme;
  final tier = context.venireMotionTier;
  final reduce =
      reduceMotion || tier.isOff || MediaQuery.disableAnimationsOf(context);
  final useSpring = !reduce && tier.enableSpringPhysics;
  final reducedDuration = tier.resolveDuration(VenireMotion.navMorphTransition);
  final safeSelected = _safeIndex(selectedIndex, destinations.length);

  return RepaintBoundary(
    child: Material(
      color: scheme.surfaceContainer,
      elevation: 3,
      shape: const RoundedSuperellipseBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              for (final (index, destination) in destinations.indexed)
                Flexible(
                  child: _DockedDockItem(
                    destination: destination,
                    selected: safeSelected == index,
                    labelMode: labelMode,
                    reduceMotion: reduce,
                    useSpring: useSpring,
                    reducedDuration: reducedDuration,
                    selectedColor: scheme.secondaryContainer,
                    onSelectedColor: scheme.onSecondaryContainer,
                    unselectedColor: scheme.onSurfaceVariant,
                    labelStyle: textTheme.labelMedium,
                    onTap: () => onSelected(index),
                  ),
                ),
              if (hub != null &&
                  (hubAnchor == VenireDockAnchor.bottomCenter ||
                      hubAnchor == VenireDockAnchor.bottomEnd))
                hub,
            ],
          ),
        ),
      ),
    ),
  );
}

class _DockedDockItem extends StatefulWidget {
  const _DockedDockItem({
    required this.destination,
    required this.selected,
    required this.labelMode,
    required this.reduceMotion,
    required this.useSpring,
    required this.reducedDuration,
    required this.selectedColor,
    required this.onSelectedColor,
    required this.unselectedColor,
    required this.labelStyle,
    required this.onTap,
  });

  final VenireDockDestination destination;
  final bool selected;
  final VenireDockLabelMode labelMode;
  final bool reduceMotion;
  final bool useSpring;
  final Duration reducedDuration;
  final Color selectedColor;
  final Color onSelectedColor;
  final Color unselectedColor;
  final TextStyle? labelStyle;
  final VoidCallback onTap;

  @override
  State<_DockedDockItem> createState() => _DockedDockItemState();
}

class _DockedDockItemState extends State<_DockedDockItem>
    with TickerProviderStateMixin {
  late final AnimationController _selectionController;
  late final AnimationController _pressController;

  static const double _pillHeight = 32.0;
  static const double _pressedScale = 0.96;

  @override
  void initState() {
    super.initState();
    _selectionController = AnimationController(
      vsync: this,
      value: widget.selected ? 1.0 : 0.0,
    );
    _pressController = AnimationController(vsync: this, value: 0.0);
  }

  @override
  void didUpdateWidget(covariant _DockedDockItem oldWidget) {
    super.didUpdateWidget(oldWidget);
    final target = widget.selected ? 1.0 : 0.0;
    if (oldWidget.selected != widget.selected) {
      _animateTo(
        _selectionController,
        target,
        spring: VenireMotion.defaultSpatial,
      );
    } else if (widget.reduceMotion && _selectionController.value != target) {
      _selectionController.value = target;
    }
    if (widget.reduceMotion && _pressController.value != 0.0) {
      _pressController.value = 0.0;
    }
  }

  void _animateTo(
    AnimationController controller,
    double target, {
    required SpringDescription spring,
  }) {
    if (widget.reduceMotion) {
      controller.value = target;
      return;
    }
    if (widget.useSpring) {
      controller.animateWith(
        SpringSimulation(
          spring,
          controller.value,
          target,
          controller.velocity,
          snapToEnd: true,
        ),
      );
    } else {
      controller.animateTo(
        target,
        duration: widget.reducedDuration,
        curve: Curves.easeOutCubic,
      );
    }
  }

  void _handleHighlightChanged(bool highlighted) {
    if (widget.reduceMotion || !widget.useSpring) {
      return;
    }
    _animateTo(
      _pressController,
      highlighted ? 1.0 : 0.0,
      spring: highlighted ? VenireMotion.snappyPress : VenireMotion.fastSpatial,
    );
  }

  @override
  void dispose() {
    _selectionController.dispose();
    _pressController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final showLabel = widget.labelMode != VenireDockLabelMode.iconOnly;

    return Tooltip(
      message: widget.destination.label,
      excludeFromSemantics: true,
      child: Semantics(
        button: true,
        selected: widget.selected,
        label: widget.destination.label,
        child: AnimatedBuilder(
          animation: _pressController,
          builder: (context, child) {
            final pressT = _pressController.value.clamp(0.0, 1.0);
            if (pressT <= 0.001) return child!;
            return Transform.scale(
              scale: lerpDouble(1.0, _pressedScale, pressT)!,
              child: child,
            );
          },
          child: Material(
            type: MaterialType.transparency,
            child: InkWell(
              customBorder: VenireShapes.allShape(VenireShapes.large),
              onTap: widget.onTap,
              onHighlightChanged: _handleHighlightChanged,
              child: ExcludeSemantics(
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  child: AnimatedBuilder(
                    animation: _selectionController,
                    builder: (context, _) {
                      final selectionT = _selectionController.value.clamp(
                        0.0,
                        1.0,
                      );
                      final fg = Color.lerp(
                        widget.unselectedColor,
                        widget.onSelectedColor,
                        selectionT,
                      )!;
                      final pillColor = Color.lerp(
                        Colors.transparent,
                        widget.selectedColor,
                        selectionT,
                      )!;
                      final pillWidth = lerpDouble(32.0, 56.0, selectionT)!;
                      final pillShape = VenireShapes.allShape(_pillHeight / 2);
                      return Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          SizedBox(
                            width: 56,
                            height: _pillHeight,
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                Container(
                                  width: pillWidth,
                                  height: _pillHeight,
                                  decoration: ShapeDecoration(
                                    color: pillColor,
                                    shape: pillShape,
                                  ),
                                  child: widget.destination.layers == null
                                      ? null
                                      : CustomPaint(
                                          painter: VenireNavigationHighlight(
                                            layers: widget.destination.layers!,
                                            energy: Theme.of(context).extension<VenireEnergyTheme>() != null,
                                            tint: widget.destination.energyFamily != null &&
                                                    Theme.of(context).extension<VenireEnergyTheme>() != null
                                                ? widget.destination.energyFamily!.midColor
                                                : Theme.of(context).colorScheme.primary,
                                            shape: pillShape,
                                            strength: selectionT,
                                            pulse: widget.reduceMotion ? 0 : math.sin(selectionT * math.pi),
                                          ),
                                        ),
                                ),
                                widget.destination.buildNavigationIcon(
                                      reduceMotion: widget.reduceMotion,
                                      progress: selectionT,
                                      onPill: false,
                                      selected: widget.selected,
                                      size: 22,
                                      color: fg,
                                    ),
                              ],
                            ),
                          ),
                          if (showLabel) ...[
                            const SizedBox(height: 3),
                            Text(
                              widget.destination.label,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.center,
                              style: (widget.labelStyle ?? const TextStyle())
                                  .copyWith(
                                    color: fg,
                                    fontWeight: widget.selected
                                        ? FontWeight.w600
                                        : FontWeight.w400,
                                  ),
                            ),
                          ],
                        ],
                      );
                    },
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// FlClash prism `NavigationDock`（iOS 27 风格）。
///
/// 仅 `VenireGlyphIcon` 目标可用；其余图标形态由调用方降级到
/// [renderExpressiveFloating]。用 prism 的 `heightOf` / `insetOf` 做布局，
/// `FloatingFootBar` 让 body 滚动避开底栏。
Widget renderPrismDock({
  required BuildContext context,
  required List<VenireDockDestination> destinations,
  required int? selectedIndex,
  required ValueChanged<int> onSelected,
  required bool reduceMotion,
  Widget? body,
}) {
  final safeSelected = _safeIndex(selectedIndex, destinations.length) ?? 0;
  final dock = prism_dock.NavigationDock(
    destinations: [
      for (final destination in destinations)
        prism_dock.NavigationDockDestination(
          glyph: _requireGlyph(destination.icon, selected: false),
          label: destination.label,
        ),
    ],
    selectedIndex: safeSelected,
    onSelected: onSelected,
  );

  if (body == null) {
    return prism_presence.BarItemPresence.foot(child: dock);
  }
  return prism_foot.FloatingFootBar(bar: dock, body: body);
}

Glyph _requireGlyph(VenireNavIcon icon, {required bool selected}) {
  if (icon is! VenireGlyphIcon) {
    throw ArgumentError(
      'VenireDockStyle.prismDock requires every destination icon to be a '
      'VenireGlyphIcon; fall back to VenireDockStyle.expressiveFloating '
      'for IconData / Widget icons.',
    );
  }
  return icon.glyphFor(selected: selected);
}

/// Rossi CalmUI 底栏（移植版）。
Widget renderCalmBottom({
  required BuildContext context,
  required List<VenireDockDestination> destinations,
  required int? selectedIndex,
  required ValueChanged<int> onSelected,
  required bool reduceMotion,
}) {
  final safeSelected = _safeIndex(selectedIndex, destinations.length) ?? 0;
  return CalmBottomNavBar(
    items: [
      for (final destination in destinations)
        CalmNavItem(
          label: destination.label,
          icon: _requireIconData(destination.icon),
          activeIcon: destination.selectedIcon is VenireIconDataIcon
              ? (destination.selectedIcon! as VenireIconDataIcon).icon
              : null,
          badgeCount: destination.badgeCount,
          shortcut: destination.shortcut,
        ),
    ],
    currentIndex: safeSelected,
    onChanged: onSelected,
  );
}

/// Rossi CalmUI 左侧导航轨（移植版）。
Widget renderCalmRail({
  required BuildContext context,
  required List<VenireDockDestination> destinations,
  required int? selectedIndex,
  required ValueChanged<int> onSelected,
  required bool reduceMotion,
  bool fullHeight = false,
  Widget? footer,
}) {
  final safeSelected = _safeIndex(selectedIndex, destinations.length) ?? 0;
  return CalmNavRail(
    items: [
      for (final destination in destinations)
        CalmNavItem(
          label: destination.label,
          icon: _requireIconData(destination.icon),
          activeIcon: destination.selectedIcon is VenireIconDataIcon
              ? (destination.selectedIcon! as VenireIconDataIcon).icon
              : null,
          badgeCount: destination.badgeCount,
          shortcut: destination.shortcut,
        ),
    ],
    currentIndex: safeSelected,
    onChanged: onSelected,
    fullHeight: fullHeight,
    footer: footer,
  );
}

IconData _requireIconData(VenireNavIcon icon) {
  if (icon is VenireIconDataIcon) return icon.icon;
  throw ArgumentError(
    'VenireDockStyle.calmBottom / calmRail require every destination icon '
    'to be a VenireIconDataIcon; fall back to '
    'VenireDockStyle.expressiveFloating for Glyph / Widget icons.',
  );
}

int? _safeIndex(int? index, int length) =>
    index != null && index >= 0 && index < length ? index : null;

/// 全部目的地同时展开文字时是否放得下（48dp 图标槽 + 文字 + 外胶囊内边距）。
bool _fitsAlwaysLabels(
  BuildContext context,
  List<VenireDockDestination> destinations,
) {
  final scaler = MediaQuery.textScalerOf(context);
  final textDirection = Directionality.of(context);
  final labelStyle =
      (Theme.of(context).textTheme.labelLarge ?? const TextStyle()).copyWith(
        fontSize: 13,
      );
  final available = MediaQuery.sizeOf(context).width - 24 - 16;
  var required = 0.0;
  for (final destination in destinations) {
    final painter = TextPainter(
      text: TextSpan(text: destination.label, style: labelStyle),
      textScaler: scaler,
      textDirection: textDirection,
      maxLines: 1,
    )..layout();
    required += 48 + 6 + painter.width + 28;
    painter.dispose();
  }
  return required <= available;
}
