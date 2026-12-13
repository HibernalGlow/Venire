import 'package:flutter/material.dart';
import 'package:prism_ui/animated_visibility.dart' as prism_vis;
import 'package:prism_ui/icons/glyph.dart' show Glyph;
import 'package:salomon_bottom_bar/salomon_bottom_bar.dart';

import 'energy/widgets/energy_decorators.dart';
import 'expressive_motion.dart';
import 'navigation/venire_dock.dart';
import 'navigation/venire_dock_renderers.dart';
import 'navigation/venire_navigation_layers.dart';
import 'theme_pack.dart';
import 'venire_motion_tier.dart';

/// Content supplied by a module; Salomon owns selection and width animation.
@immutable
final class VenireFloatingDestination {
  const VenireFloatingDestination({
    required this.label,
    required this.icon,
    this.selectedIcon,
    this.glyph,
    this.energyFamily,
    this.layers,
    this.layeredIcon = false,
  });

  final String label;
  final Widget icon;
  final Widget? selectedIcon;
  final VenireEnergyAccentFamily? energyFamily;
  final VenireNavigationLayers? layers;
  final bool layeredIcon;

  /// 可选的 FlClash `Glyph`：提供时底栏使用原生双态填充（未选中描边 ↔ 选中实心）。
  final Glyph? glyph;

  /// 转成多风格底栏契约的目标（优先走 [VenireGlyphIcon]，否则包成 [VenireWidgetIcon]）。
  VenireDockDestination toDockDestination() => VenireDockDestination(
    label: label,
    energyFamily: energyFamily,
    layers: layers,
    layeredIcon: layeredIcon,
    icon: glyph != null
        ? VenireGlyphIcon(glyph!)
        : VenireWidgetIcon(icon),
    selectedIcon: glyph != null
        ? VenireGlyphIcon(glyph!)
        : (selectedIcon == null ? null : VenireWidgetIcon(selectedIcon!)),
  );
}

/// An inset navigation island. A null index leaves all destinations inactive
/// (e.g. on a settings or downloads route outside the primary navigation).
/// Supports smooth FlClash [prism_vis.AnimatedVisibility.bottomNavigation] show/hide.
///
/// 多风格底栏入口：[style] 决定渲染器，默认 [VenireDockStyle.expressiveFloating]
/// （Ptilo 原版 `HorizontalFloatingToolbar` 饱满悬浮胶囊）。
/// 构造签名保持冻结，业务页无需改动。
class VenireFloatingNavigation extends StatelessWidget {
  const VenireFloatingNavigation({
    super.key,
    required this.destinations,
    required this.selectedIndex,
    required this.onDestinationSelected,
    this.reduceMotion = false,
    this.visible = true,
    this.style = VenireDockStyle.expressiveFloating,
    this.labelMode = VenireDockLabelMode.selectedOnly,
    this.hub,
    this.hubAnchor = VenireDockAnchor.bottomCenter,
  });

  final List<VenireFloatingDestination> destinations;
  final int? selectedIndex;
  final ValueChanged<int> onDestinationSelected;
  final bool reduceMotion;
  final bool visible;

  /// 底栏风格；默认 [VenireDockStyle.expressiveFloating]。
  final VenireDockStyle style;

  /// 标签显示模式（1:1 取自 Ptilo `DockLabelMode`）。
  final VenireDockLabelMode labelMode;

  /// 全局中枢按钮（可选）。
  final Widget? hub;

  /// 中枢按钮停靠位置（1:1 取自 Ptilo `GlobalHubAnchor`）。
  final VenireDockAnchor hubAnchor;

  @override
  Widget build(BuildContext context) {
    if (destinations.isEmpty) {
      return const SizedBox.shrink();
    }
    final reduceMotion =
        this.reduceMotion || VenireMotionScope.isOff(context);
    final dockDestinations = [
      for (final destination in destinations) destination.toDockDestination(),
    ];

    // `VenireFloatingDestination` 只能产出 Widget 图标，calm* / prismDock 风格
    // 无法消费：自动降级到 expressiveFloating（AGENTS.md 禁止业务页重写底栏，
    // 因此这里兜底而不是抛错）。
    final effectiveStyle = switch (style) {
      VenireDockStyle.calmBottom ||
      VenireDockStyle.calmRail ||
      VenireDockStyle.prismDock => VenireDockStyle.expressiveFloating,
      _ => style,
    };

    final Widget bar = switch (effectiveStyle) {
      VenireDockStyle.expressiveFloating => renderExpressiveFloating(
        context: context,
        destinations: dockDestinations,
        selectedIndex: selectedIndex,
        onSelected: onDestinationSelected,
        labelMode: labelMode,
        reduceMotion: reduceMotion,
        hub: hub,
        hubAnchor: hubAnchor,
      ),
      VenireDockStyle.expressiveDocked => renderExpressiveDocked(
        context: context,
        destinations: dockDestinations,
        selectedIndex: selectedIndex,
        onSelected: onDestinationSelected,
        labelMode: labelMode,
        reduceMotion: reduceMotion,
        hub: hub,
        hubAnchor: hubAnchor,
      ),
      VenireDockStyle.calmBottom => renderCalmBottom(
        context: context,
        destinations: dockDestinations,
        selectedIndex: selectedIndex,
        onSelected: onDestinationSelected,
        reduceMotion: reduceMotion,
      ),
      VenireDockStyle.calmRail => renderCalmRail(
        context: context,
        destinations: dockDestinations,
        selectedIndex: selectedIndex,
        onSelected: onDestinationSelected,
        reduceMotion: reduceMotion,
      ),
      VenireDockStyle.prismDock => renderPrismDock(
        context: context,
        destinations: dockDestinations,
        selectedIndex: selectedIndex,
        onSelected: onDestinationSelected,
        reduceMotion: reduceMotion,
      ),
      // ignore: deprecated_member_use_from_same_package
      VenireDockStyle.legacySalomon => _buildLegacySalomon(
        context,
        reduceMotion: reduceMotion,
      ),
    };

    if (reduceMotion && !visible) {
      return const SizedBox.shrink();
    }
    return RepaintBoundary(
      child: prism_vis.AnimatedVisibility.bottomNavigation(
        visible: visible,
        child: bar,
      ),
    );
  }

  /// 旧 `salomon_bottom_bar` 实现（保留一个发布周期）。
  Widget _buildLegacySalomon(BuildContext context, {required bool reduceMotion}) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final tokens = context.venireTokens;
    final morphDuration =
        reduceMotion ? Duration.zero : VenireMotion.navMorphTransition;
    final morphCurve = tokens.defaultSpatial == VenireMotion.defaultSpatial
        ? VenireMotion.standardSpatialCurve
        : VenireSpringCurve(tokens.defaultSpatial);
    final labelStyle = (theme.textTheme.labelLarge ?? const TextStyle())
        .copyWith(fontSize: 13);
    final safeSelectedIndex =
        selectedIndex != null &&
            selectedIndex! >= 0 &&
            selectedIndex! < destinations.length
        ? selectedIndex
        : null;

    return SafeArea(
      top: false,
      minimum: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Center(
          heightFactor: 1,
          child: Material(
            color: scheme.primaryContainer,
            shadowColor: Colors.transparent,
            elevation: 0,
            shape: const StadiumBorder(),
            child: LayoutBuilder(
              builder: (context, constraints) {
                final scaler = MediaQuery.textScalerOf(context);
                var maxExtra1 = 0.0;
                var maxExtra2 = 0.0;
                var labelFits = true;
                for (final destination in destinations) {
                  final painter = TextPainter(
                    text: TextSpan(text: destination.label, style: labelStyle),
                    textScaler: scaler,
                    textDirection: Directionality.of(context),
                    maxLines: 1,
                  )..layout();
                  final extra = painter.width + 6;
                  if (extra >= maxExtra1) {
                    maxExtra2 = maxExtra1;
                    maxExtra1 = extra;
                  } else if (extra > maxExtra2) {
                    maxExtra2 = extra;
                  }
                  labelFits = labelFits && painter.height <= 20;
                  painter.dispose();
                }
                final requiredWidth =
                    12.0 + destinations.length * 48.0 + maxExtra1 + maxExtra2;
                if (!labelFits || constraints.maxWidth < requiredWidth) {
                  final index = safeSelectedIndex;
                  if (index == null || destinations.length < 2) {
                    return OverflowBar(
                      alignment: MainAxisAlignment.center,
                      children: [
                        for (final (i, item) in destinations.indexed)
                          IconButton(
                            isSelected: index == null ? false : index == i,
                            tooltip: item.label,
                            color: scheme.onPrimaryContainer,
                            onPressed: () => onDestinationSelected(i),
                            icon: Semantics(
                              label: item.label,
                              child: ExcludeSemantics(
                                child: index == i
                                    ? item.selectedIcon ?? item.icon
                                    : item.icon,
                              ),
                            ),
                          ),
                      ],
                    );
                  }
                  return NavigationBarTheme(
                    data: NavigationBarTheme.of(context).copyWith(
                      iconTheme: WidgetStateProperty.resolveWith((states) {
                        final color = states.contains(WidgetState.selected)
                            ? scheme.onSecondaryContainer
                            : scheme.onPrimaryContainer;
                        return IconThemeData(color: color, size: 24);
                      }),
                      labelTextStyle: WidgetStatePropertyAll(
                        labelStyle.copyWith(color: scheme.onPrimaryContainer),
                      ),
                    ),
                    child: NavigationBar(
                      selectedIndex: index,
                      animationDuration: morphDuration,
                      labelBehavior:
                          NavigationDestinationLabelBehavior.onlyShowSelected,
                      backgroundColor: Colors.transparent,
                      indicatorColor: scheme.secondaryContainer,
                      onDestinationSelected: onDestinationSelected,
                      destinations: [
                        for (final item in destinations)
                          NavigationDestination(
                            label: item.label,
                            icon: item.icon,
                            selectedIcon: item.selectedIcon,
                          ),
                      ],
                    ),
                  );
                }
                return IntrinsicWidth(
                  child: SalomonBottomBar(
                    margin: const EdgeInsets.all(6),
                    itemPadding: const EdgeInsets.all(12),
                    curve: morphCurve,
                    duration: morphDuration,
                    currentIndex: safeSelectedIndex ?? -1,
                    selectedItemColor: scheme.onPrimaryContainer,
                    unselectedItemColor: scheme.onPrimaryContainer,
                    selectedColorOpacity: .14,
                    onTap: onDestinationSelected,
                    items: [
                      for (final (index, item) in destinations.indexed)
                        SalomonBottomBarItem(
                          icon: Semantics(
                            label: item.label,
                            selected: safeSelectedIndex == index,
                            child: ExcludeSemantics(
                              child: safeSelectedIndex == index
                                  ? item.selectedIcon ?? item.icon
                                  : item.icon,
                            ),
                          ),
                          title: ExcludeSemantics(
                            child: Text(
                              item.label,
                              maxLines: 1,
                              style: labelStyle,
                            ),
                          ),
                        ),
                    ],
                  ),
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}
