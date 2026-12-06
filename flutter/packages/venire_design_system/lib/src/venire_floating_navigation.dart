import 'package:flutter/material.dart';
import 'package:prism_ui/animated_visibility.dart' as prism_vis;
import 'package:salomon_bottom_bar/salomon_bottom_bar.dart';

import 'expressive_motion.dart';
import 'theme_pack.dart';

/// Content supplied by a module; Salomon owns selection and width animation.
@immutable
final class VenireFloatingDestination {
  const VenireFloatingDestination({
    required this.label,
    required this.icon,
    this.selectedIcon,
  });

  final String label;
  final Widget icon;
  final Widget? selectedIcon;
}

/// An inset navigation island. A null index leaves all destinations inactive
/// (e.g. on a settings or downloads route outside the primary navigation).
/// Supports smooth FlClash [prism_vis.AnimatedVisibility.bottomNavigation] show/hide.
class VenireFloatingNavigation extends StatelessWidget {
  const VenireFloatingNavigation({
    super.key,
    required this.destinations,
    required this.selectedIndex,
    required this.onDestinationSelected,
    this.reduceMotion = false,
    this.visible = true,
  });

  final List<VenireFloatingDestination> destinations;
  final int? selectedIndex;
  final ValueChanged<int> onDestinationSelected;
  final bool reduceMotion;
  final bool visible;

  @override
  Widget build(BuildContext context) {
    if (destinations.isEmpty) {
      return const SizedBox.shrink();
    }
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final tokens = context.venireTokens;
    final reduceMotion =
        this.reduceMotion || MediaQuery.disableAnimationsOf(context);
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

    final bar = SafeArea(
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

    return prism_vis.AnimatedVisibility.bottomNavigation(
      visible: visible,
      child: bar,
    );
  }
}
