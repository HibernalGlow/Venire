import 'package:flutter/material.dart' as flutter;
import 'package:material_3_expressive/material_3_expressive.dart' as expressive;
import 'package:material_ui/material_ui.dart' as material;

import 'venire_color_scheme_adapter.dart';
import 'venire_prism_bridge.dart';

/// Maps a Flutter Material host's theme to the upstream Expressive widgets
/// and FlClash's `prism_ui` motion/overlay primitives.
/// The upstream fallback reads `material_ui.Theme`, not Flutter's `Theme`.
class VenireExpressiveThemeBridge extends flutter.StatelessWidget {
  const VenireExpressiveThemeBridge({super.key, required this.child});

  final flutter.Widget child;

  @override
  flutter.Widget build(flutter.BuildContext context) {
    final theme = flutter.Theme.of(context);
    return expressive.M3ETheme(
      data: _mappedTheme[theme] ??= _adapt(theme),
      child: VenirePrismThemeBridge(child: child),
    );
  }

  static final _mappedTheme = Expando<expressive.M3EThemeData>();

  static expressive.M3EThemeData _adapt(flutter.ThemeData theme) {
    final colors = theme.colorScheme;
    final type = theme.textTheme;
    return expressive.M3EThemeData.fromMaterial(
      material.ThemeData(
        platform: theme.platform,
        useMaterial3: theme.useMaterial3,
        splashColor: theme.splashColor,
        highlightColor: theme.highlightColor,
        iconTheme: theme.iconTheme,
        visualDensity: material.VisualDensity(
          horizontal: theme.visualDensity.horizontal,
          vertical: theme.visualDensity.vertical,
        ),
        colorScheme: toMaterialUiColorScheme(colors),
        textTheme: material.TextTheme(
          displayLarge: type.displayLarge,
          displayMedium: type.displayMedium,
          displaySmall: type.displaySmall,
          headlineLarge: type.headlineLarge,
          headlineMedium: type.headlineMedium,
          headlineSmall: type.headlineSmall,
          titleLarge: type.titleLarge,
          titleMedium: type.titleMedium,
          titleSmall: type.titleSmall,
          bodyLarge: type.bodyLarge,
          bodyMedium: type.bodyMedium,
          bodySmall: type.bodySmall,
          labelLarge: type.labelLarge,
          labelMedium: type.labelMedium,
          labelSmall: type.labelSmall,
        ),
      ),
    ).copyWith(
      listTheme: const expressive.M3EListTheme(
        cardList: expressive.M3EListCardListTheme(
          radiusSpring: expressive.M3EMotion.aospSpatial,
        ),
      ),
    );
  }
}
