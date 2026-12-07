import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart' show SpringDescription, SpringSimulation;
import 'package:prism_ui/bar_item_presence.dart' as prism_presence;
import 'package:prism_ui/foot_bar.dart' as prism_foot;
import 'package:prism_ui/icons/glyph.dart' show Glyph;
import 'package:prism_ui/navigation_dock.dart' as prism_dock;

import '../calm/calm_navigation.dart';
import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../venire_motion_tier.dart';
import 'venire_dock.dart';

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
/// 几何与动效 1:1 对齐原版 `PtiloNavigationDock.kt` / `PtiloExpressiveMotion.kt`：
/// - 64dp 外胶囊（`primaryContainer`）+ 48dp 选中药丸（`primary`）；
/// - 选中文字以临界阻尼空间弹簧（`VenireMotion.defaultSpatial`，零过冲）水平展开/收起；
/// - 形状随状态形变（未选中 `12dp` → 按下 `8dp` → 选中全圆 `24dp`）；
/// - 图标与文字前景色、背景色同步插值，按压时 `0.96x` 物理微缩放反馈。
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
  final scheme = Theme.of(context).colorScheme;
  final textTheme = Theme.of(context).textTheme;
  final tier = context.venireMotionTier;
  final reduce =
      reduceMotion || tier.isOff || MediaQuery.disableAnimationsOf(context);
  final useSpring = !reduce && tier.enableSpringPhysics;
  final reducedDuration = tier.resolveDuration(VenireMotion.navMorphTransition);
  final safeSelected = _safeIndex(selectedIndex, destinations.length);
  // 窄屏下 `always` 会让全部展开项溢出：按实测宽度降级为「仅选中展开」。
  final effectiveLabelMode = _fitsAlwaysLabels(context, destinations)
      ? labelMode
      : switch (labelMode) {
          VenireDockLabelMode.always => VenireDockLabelMode.selectedOnly,
          _ => labelMode,
        };

  return SafeArea(
    top: false,
    minimum: const EdgeInsets.only(bottom: 10),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12),
      child: Center(
        heightFactor: 1,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Material(
              color: scheme.primaryContainer,
              shadowColor: Colors.transparent,
              elevation: 0,
              shape: VenireShapes.pillShape,
              child: Padding(
                padding: const EdgeInsets.all(8),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final (index, destination) in destinations.indexed)
                      _ExpressiveDockItem(
                        destination: destination,
                        selected: safeSelected == index,
                        labelMode: effectiveLabelMode,
                        reduceMotion: reduce,
                        useSpring: useSpring,
                        reducedDuration: reducedDuration,
                        selectedColor: scheme.primary,
                        onSelectedColor: scheme.onPrimary,
                        unselectedColor: scheme.onPrimaryContainer,
                        labelStyle: textTheme.labelLarge,
                        onTap: () => onSelected(index),
                      ),
                  ],
                ),
              ),
            ),
            if (hub != null &&
                hubAnchor == VenireDockAnchor.floatingBeside) ...[
              const SizedBox(width: 10),
              hub,
            ],
          ],
        ),
      ),
    ),
  );
}

class _ExpressiveDockItem extends StatefulWidget {
  const _ExpressiveDockItem({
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
  State<_ExpressiveDockItem> createState() => _ExpressiveDockItemState();
}

class _ExpressiveDockItemState extends State<_ExpressiveDockItem>
    with TickerProviderStateMixin {
  late final AnimationController _selectionController;
  late final AnimationController _labelController;
  late final AnimationController _pressController;

  static const double _itemHeight = 48.0;
  static const double _selectedRadius = _itemHeight / 2; // CircleShape
  static const double _pressedScale = 0.96;

  bool get _showLabel => switch (widget.labelMode) {
    VenireDockLabelMode.iconOnly => false,
    VenireDockLabelMode.always => true,
    VenireDockLabelMode.selectedOnly => widget.selected,
  };

  @override
  void initState() {
    super.initState();
    _selectionController = AnimationController(
      vsync: this,
      value: widget.selected ? 1.0 : 0.0,
    );
    _labelController = AnimationController(
      vsync: this,
      value: _showLabel ? 1.0 : 0.0,
    );
    _pressController = AnimationController(vsync: this, value: 0.0);
  }

  @override
  void didUpdateWidget(covariant _ExpressiveDockItem oldWidget) {
    super.didUpdateWidget(oldWidget);
    final targetSelection = widget.selected ? 1.0 : 0.0;
    final targetLabel = _showLabel ? 1.0 : 0.0;

    if (oldWidget.selected != widget.selected) {
      _animateTo(
        _selectionController,
        targetSelection,
        spring: VenireMotion.defaultSpatial,
      );
    } else if (widget.reduceMotion &&
        _selectionController.value != targetSelection) {
      _selectionController.value = targetSelection;
    }

    final oldShowLabel = switch (oldWidget.labelMode) {
      VenireDockLabelMode.iconOnly => false,
      VenireDockLabelMode.always => true,
      VenireDockLabelMode.selectedOnly => oldWidget.selected,
    };
    if (oldShowLabel != _showLabel) {
      _animateTo(
        _labelController,
        targetLabel,
        spring: VenireMotion.defaultSpatial,
      );
    } else if (widget.reduceMotion && _labelController.value != targetLabel) {
      _labelController.value = targetLabel;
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
      spring: highlighted
          ? VenireMotion.snappyPress
          : VenireMotion.fastSpatial,
    );
  }

  @override
  void dispose() {
    _selectionController.dispose();
    _labelController.dispose();
    _pressController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final badgeCount = widget.destination.badgeCount;
    final hasBadge = badgeCount != null && badgeCount > 0;

    return Tooltip(
      message: widget.destination.label,
      excludeFromSemantics: true,
      child: Semantics(
        button: true,
        selected: widget.selected,
        label: widget.destination.label,
        child: AnimatedBuilder(
          animation: Listenable.merge([
            _selectionController,
            _labelController,
            _pressController,
          ]),
          builder: (context, _) {
            final selectionT = _selectionController.value.clamp(0.0, 1.0);
            final labelT = _labelController.value.clamp(0.0, 1.0);
            final pressT = _pressController.value.clamp(0.0, 1.0);

            final bg = Color.lerp(
              Colors.transparent,
              widget.selectedColor,
              selectionT,
            )!;
            final fg = Color.lerp(
              widget.unselectedColor,
              widget.onSelectedColor,
              selectionT,
            )!;
            // 对齐原版 ToggleButtonShapes(medium=12, pressed=small=8, checked=CircleShape)
            final restRadius = lerpDouble(
              VenireShapes.medium,
              _selectedRadius,
              selectionT,
            )!;
            final radius = lerpDouble(
              restRadius,
              VenireShapes.small,
              pressT,
            )!;
            final shape = VenireShapes.allShape(radius);
            final scale = lerpDouble(1.0, _pressedScale, pressT)!;
            final renderLabel = _showLabel || labelT > 0.005;
            final horizontalPadding = lerpDouble(
              12.0,
              14.0,
              renderLabel ? labelT : 0.0,
            )!;

            Widget item = Material(
              color: bg,
              shape: shape,
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                customBorder: shape,
                onTap: widget.onTap,
                onHighlightChanged: _handleHighlightChanged,
                child: ExcludeSemantics(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(
                      minWidth: _itemHeight,
                      minHeight: _itemHeight,
                    ),
                    child: SizedBox(
                      height: _itemHeight,
                      child: Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: horizontalPadding,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            widget.destination.effectiveSelectedIcon.resolve(
                              selected: widget.selected,
                              size: 24,
                              color: fg,
                            ),
                            if (renderLabel)
                              ClipRect(
                                child: Align(
                                  alignment: AlignmentDirectional.centerStart,
                                  widthFactor: labelT,
                                  child: Padding(
                                    padding: const EdgeInsetsDirectional.only(
                                      start: 6,
                                    ),
                                    child: Text(
                                      widget.destination.label,
                                      maxLines: 1,
                                      softWrap: false,
                                      overflow: TextOverflow.clip,
                                      style:
                                          (widget.labelStyle ??
                                                  const TextStyle())
                                              .copyWith(
                                                color: fg,
                                                fontSize: 13,
                                              ),
                                    ),
                                  ),
                                ),
                              ),
                            if (hasBadge) ...[
                              const SizedBox(width: 4),
                              _DockBadge(
                                count: badgeCount,
                                color: Color.lerp(
                                  widget.selectedColor,
                                  widget.onSelectedColor,
                                  selectionT,
                                )!,
                                textColor: Color.lerp(
                                  widget.onSelectedColor,
                                  widget.selectedColor,
                                  selectionT,
                                )!,
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            );

            if (pressT > 0.001) {
              item = Transform.scale(scale: scale, child: item);
            }
            return item;
          },
        ),
      ),
    );
  }
}

class _DockBadge extends StatelessWidget {
  const _DockBadge({
    required this.count,
    required this.color,
    required this.textColor,
  });

  final int count;
  final Color color;
  final Color textColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
      decoration: ShapeDecoration(color: color, shape: VenireShapes.pillShape),
      alignment: Alignment.center,
      child: Text(
        count > 99 ? '99+' : '$count',
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: textColor,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    );
  }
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

  return Material(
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
      spring: highlighted
          ? VenireMotion.snappyPress
          : VenireMotion.fastSpatial,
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
          animation: Listenable.merge([_selectionController, _pressController]),
          builder: (context, _) {
            final selectionT = _selectionController.value.clamp(0.0, 1.0);
            final pressT = _pressController.value.clamp(0.0, 1.0);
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
            final restRadius = lerpDouble(
              VenireShapes.medium,
              _pillHeight / 2,
              selectionT,
            )!;
            final pillRadius = lerpDouble(
              restRadius,
              VenireShapes.small,
              pressT,
            )!;
            final pillShape = VenireShapes.allShape(pillRadius);
            final scale = lerpDouble(1.0, _pressedScale, pressT)!;

            Widget content = Material(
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
                    child: Column(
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
                              ),
                              widget.destination.effectiveSelectedIcon.resolve(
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
                    ),
                  ),
                ),
              ),
            );

            if (pressT > 0.001) {
              content = Transform.scale(scale: scale, child: content);
            }
            return content;
          },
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
  final labelStyle = (Theme.of(context).textTheme.labelLarge ??
          const TextStyle())
      .copyWith(fontSize: 13);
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
