import 'package:flutter/material.dart';
import 'package:prism_ui/bar_item_presence.dart' as prism_presence;
import 'package:prism_ui/foot_bar.dart' as prism_foot;
import 'package:prism_ui/icons/glyph.dart' show Glyph;
import 'package:prism_ui/navigation_dock.dart' as prism_dock;

import '../calm/calm_navigation.dart';
import '../expressive_motion.dart';
import '../expressive_shapes.dart';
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
/// 几何 1:1 对齐原版 `PtiloNavigationDock.kt` / `AppScreen.kt`：
/// 64dp 外胶囊（`primaryContainer`）+ 48dp 全圆选中药丸（`primary`）+
/// 选中项以临界阻尼弹簧展开文字。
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
  final reduce = reduceMotion || MediaQuery.disableAnimationsOf(context);
  final duration = reduce ? Duration.zero : VenireMotion.navMorphTransition;
  final curve = VenireMotion.standardSpatialCurve;
  final safeSelected = _safeIndex(selectedIndex, destinations.length);
  // 窄屏下 `always` 会让全部展开项溢出：按实测宽度降级为「仅选中展开」。
  final effectiveLabelMode = _fitsAlwaysLabels(context, destinations)
      ? labelMode
      : switch (labelMode) {
          VenireDockLabelMode.always => VenireDockLabelMode.selectedOnly,
          _ => labelMode,
        };

  final bar = SafeArea(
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
                        duration: duration,
                        curve: curve,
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

  if (hub != null && hubAnchor == VenireDockAnchor.floatingBeside) {
    return bar;
  }
  return bar;
}

class _ExpressiveDockItem extends StatelessWidget {
  const _ExpressiveDockItem({
    required this.destination,
    required this.selected,
    required this.labelMode,
    required this.duration,
    required this.curve,
    required this.selectedColor,
    required this.onSelectedColor,
    required this.unselectedColor,
    required this.labelStyle,
    required this.onTap,
  });

  final VenireDockDestination destination;
  final bool selected;
  final VenireDockLabelMode labelMode;
  final Duration duration;
  final Curve curve;
  final Color selectedColor;
  final Color onSelectedColor;
  final Color unselectedColor;
  final TextStyle? labelStyle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final showLabel = switch (labelMode) {
      VenireDockLabelMode.iconOnly => false,
      VenireDockLabelMode.always => true,
      VenireDockLabelMode.selectedOnly => selected,
    };
    final fg = selected ? onSelectedColor : unselectedColor;

    return Semantics(
      button: true,
      selected: selected,
      label: destination.label,
      child: ExcludeSemantics(
        child: MouseRegion(
          cursor: SystemMouseCursors.click,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: AnimatedContainer(
              duration: duration,
              curve: curve,
              height: 48,
              padding: EdgeInsets.symmetric(horizontal: showLabel ? 14 : 12),
              decoration: ShapeDecoration(
                color: selected ? selectedColor : Colors.transparent,
                shape: VenireShapes.pillShape,
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  destination.effectiveSelectedIcon.resolve(
                    selected: selected,
                    size: 23,
                    color: fg,
                  ),
                  if (showLabel) ...[
                    const SizedBox(width: 6),
                    Text(
                      destination.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: (labelStyle ?? const TextStyle()).copyWith(
                        color: fg,
                        fontSize: 13,
                      ),
                    ),
                  ],
                  if (destination.badgeCount != null &&
                      destination.badgeCount! > 0) ...[
                    const SizedBox(width: 4),
                    _DockBadge(
                      count: destination.badgeCount!,
                      color: selected ? onSelectedColor : selectedColor,
                      textColor: selected ? selectedColor : onSelectedColor,
                    ),
                  ],
                ],
              ),
            ),
          ),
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
  final reduce = reduceMotion || MediaQuery.disableAnimationsOf(context);
  final duration = reduce ? Duration.zero : VenireMotion.navMorphTransition;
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
                  duration: duration,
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

class _DockedDockItem extends StatelessWidget {
  const _DockedDockItem({
    required this.destination,
    required this.selected,
    required this.labelMode,
    required this.duration,
    required this.selectedColor,
    required this.onSelectedColor,
    required this.unselectedColor,
    required this.labelStyle,
    required this.onTap,
  });

  final VenireDockDestination destination;
  final bool selected;
  final VenireDockLabelMode labelMode;
  final Duration duration;
  final Color selectedColor;
  final Color onSelectedColor;
  final Color unselectedColor;
  final TextStyle? labelStyle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final showLabel = labelMode != VenireDockLabelMode.iconOnly;
    final fg = selected ? onSelectedColor : unselectedColor;

    return Semantics(
      button: true,
      selected: selected,
      label: destination.label,
      child: ExcludeSemantics(
        child: MouseRegion(
          cursor: SystemMouseCursors.click,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                AnimatedContainer(
                  duration: duration,
                  curve: VenireMotion.standardSpatialCurve,
                  width: 56,
                  height: 32,
                  decoration: ShapeDecoration(
                    color: selected ? selectedColor : Colors.transparent,
                    shape: VenireShapes.pillShape,
                  ),
                  alignment: Alignment.center,
                  child: destination.effectiveSelectedIcon.resolve(
                    selected: selected,
                    size: 22,
                    color: fg,
                  ),
                ),
                if (showLabel) ...[
                  const SizedBox(height: 3),
                  Text(
                    destination.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: (labelStyle ?? const TextStyle()).copyWith(
                      color: fg,
                      fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
                    ),
                  ),
                ],
              ],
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
