import 'package:dynamic_color/dynamic_color.dart';
import 'package:flutter/material.dart';

import 'venire_color_scheme_adapter.dart';

/// One pair of resolved palettes for both brightness modes.
@immutable
final class VenireColorSchemes {
  const VenireColorSchemes({required this.light, required this.dark});

  final ColorScheme light;
  final ColorScheme dark;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireColorSchemes && light == other.light && dark == other.dark;

  @override
  int get hashCode => Object.hash(light, dark);
}

/// Platform palette acquisition belongs at the app root, not in widgets or pages.
class VenireSystemColorsBuilder extends StatelessWidget {
  const VenireSystemColorsBuilder({
    super.key,
    this.enabled = true,
    required this.builder,
  });

  final bool enabled;
  final Widget Function(VenireColorSchemes? colors) builder;

  @override
  Widget build(BuildContext context) {
    if (!enabled) return builder(null);
    // Pages, modules, and nested MaterialApps must reuse the host's resolved
    // palette instead of querying the platform channel a second time.
    final inherited = VenireColorScope.maybeOf(context);
    if (inherited != null) return builder(inherited.colors);
    return DynamicColorBuilder(
      builder: (light, dark) => builder(
        light == null || dark == null
            ? null
            : VenireColorSchemes(
                light: fromMaterialUiColorScheme(light),
                dark: fromMaterialUiColorScheme(dark),
              ),
      ),
    );
  }
}

/// The host's resolved colors for embedded apps that own a nested MaterialApp.
/// Regular components should use Theme.of(context) instead.
class VenireColorScope extends InheritedWidget {
  const VenireColorScope({
    super.key,
    required this.colors,
    required this.themeMode,
    required super.child,
  });

  final VenireColorSchemes colors;
  final ThemeMode themeMode;

  static VenireColorScope? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireColorScope>();

  @override
  bool updateShouldNotify(VenireColorScope oldWidget) =>
      colors.light != oldWidget.colors.light ||
      colors.dark != oldWidget.colors.dark ||
      themeMode != oldWidget.themeMode;
}
