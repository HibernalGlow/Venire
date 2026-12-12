import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_3_expressive/material_3_expressive.dart' as expressive;
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('upstream controls follow active Flutter theme and palette', (
    tester,
  ) async {
    const marker = ValueKey('expressive theme marker');
    const colors = [Color(0xFFA44252), Color(0xFF3D8356)];
    for (final (i, brightness) in Brightness.values.indexed) {
      final theme = VenireTheme.build(
        brightness: brightness,
        customSeedColor: colors[i],
        amoledBlack: true,
      );
      await tester.pumpWidget(
        MaterialApp(
          theme: theme,
          home: const VenireExpressiveThemeBridge(child: SizedBox(key: marker)),
        ),
      );
      await tester.pumpAndSettle();
      final upstream = expressive.M3ETheme.of(
        tester.element(find.byKey(marker)),
      );
      expect(upstream.colorScheme.brightness, brightness);
      expect(upstream.colorScheme.primary, theme.colorScheme.primary);
      expect(upstream.colorScheme.surface, theme.colorScheme.surface);
      expect(
        upstream.listTheme.cardList.radiusSpring.damping,
        greaterThanOrEqualTo(1.0),
      );
    }
  });

  testWidgets(
    'VenireExpressiveThemeBridge provides material_ui and cupertino_ui localizations for root overlay context menus',
    (tester) async {
      const marker = ValueKey('l10n_marker');
      await tester.pumpWidget(
        const MaterialApp(
          home: VenireExpressiveThemeBridge(child: SizedBox(key: marker)),
        ),
      );
      await tester.pumpAndSettle();
      final context = tester.element(find.byKey(marker));
      for (final delegate in kVenireMaterialUiLocalizationsDelegates) {
        expect(
          Localizations.of<Object>(context, delegate.type),
          isNotNull,
          reason: 'Missing localization resource for ${delegate.type}',
        );
      }
    },
  );
}
