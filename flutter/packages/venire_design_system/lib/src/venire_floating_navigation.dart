import 'package:flutter/material.dart';
import 'package:salomon_bottom_bar/salomon_bottom_bar.dart';

import 'expressive_motion.dart';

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
class VenireFloatingNavigation extends StatelessWidget {
  const VenireFloatingNavigation({
    super.key,
    required this.destinations,
    required this.selectedIndex,
    required this.onDestinationSelected,
    this.reduceMotion = false,
  });

  final List<VenireFloatingDestination> destinations;
  final int? selectedIndex;
  final ValueChanged<int> onDestinationSelected;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final reduceMotion =
        this.reduceMotion || MediaQuery.disableAnimationsOf(context);
    final labelStyle = theme.textTheme.labelLarge!.copyWith(fontSize: 13);
    return SafeArea(
      top: false,
      minimum: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Center(
          heightFactor: 1,
          child: Material(
            color: scheme.primaryContainer,
            shadowColor: scheme.shadow,
            elevation: 3,
            shape: const StadiumBorder(),
            child: LayoutBuilder(
              builder: (context, constraints) {
                // The package reserves a fixed 20dp label slot and uses a Row
                // without flex. Keep scaled labels readable via SDK navigation
                // when the slot or viewport cannot accommodate the content.
                final scaler = MediaQuery.textScalerOf(context);
                var requiredWidth = 12.0;
                var labelFits = true;
                for (final destination in destinations) {
                  final painter = TextPainter(
                    text: TextSpan(text: destination.label, style: labelStyle),
                    textScaler: scaler,
                    textDirection: Directionality.of(context),
                    maxLines: 1,
                  )..layout();
                  requiredWidth += 48 + painter.width + 6;
                  labelFits = labelFits && painter.height <= 20;
                  painter.dispose();
                }
                if (!labelFits || constraints.maxWidth < requiredWidth) {
                  final index = selectedIndex;
                  if (index == null) {
                    return OverflowBar(
                      alignment: MainAxisAlignment.center,
                      children: [
                        for (final (i, item) in destinations.indexed)
                          IconButton(
                            tooltip: item.label,
                            color: scheme.onPrimaryContainer,
                            onPressed: () => onDestinationSelected(i),
                            icon: item.icon,
                          ),
                      ],
                    );
                  }
                  return NavigationBar(
                    selectedIndex: index,
                    animationDuration: reduceMotion ? Duration.zero : null,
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
                  );
                }
                return IntrinsicWidth(
                  child: SalomonBottomBar(
                    margin: const EdgeInsets.all(6),
                    itemPadding: const EdgeInsets.all(12),
                    curve: Curves.easeOutCubic,
                    duration: reduceMotion
                        ? Duration.zero
                        : VenireMotion.navMorphTransition,
                    currentIndex: selectedIndex ?? -1,
                    selectedItemColor: scheme.onPrimaryContainer,
                    unselectedItemColor: scheme.onPrimaryContainer,
                    selectedColorOpacity: .14,
                    onTap: onDestinationSelected,
                    items: [
                      for (final (index, item) in destinations.indexed)
                        SalomonBottomBarItem(
                          icon: Semantics(
                            label: item.label,
                            selected: selectedIndex == index,
                            child: ExcludeSemantics(
                              child: selectedIndex == index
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
