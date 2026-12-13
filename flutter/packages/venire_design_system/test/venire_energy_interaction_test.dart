import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _field = SizedBox(width: 260, height: 46);
const _horizon = ValueKey('header');

Widget _surface({
  Brightness brightness = Brightness.light,
  bool active = false,
  bool busy = false,
  bool disableAnimations = false,
  bool energy = true,
}) => MaterialApp(
  theme: energy
      ? VenireEnergyTheme.buildThemeData(brightness: brightness)
      : ThemeData(brightness: brightness),
  home: Scaffold(
    body: MediaQuery(
      data: MediaQueryData(disableAnimations: disableAnimations),
      child: Column(
        children: [
          VenireEnergyHeaderHorizon(key: _horizon, active: busy),
          VenireEnergyHaloDecorator(
            active: active,
            isLoading: busy,
            child: _field,
          ),
        ],
      ),
    ),
  ),
);

void main() {
  for (final brightness in Brightness.values) {
    testWidgets(
      'Halo follows focus or loading, with stable layout ($brightness)',
      (tester) async {
        Future<void> show({bool active = false, bool busy = false}) async {
          await tester.pumpWidget(
            _surface(brightness: brightness, active: active, busy: busy),
          );
          await tester.pumpAndSettle();
          final halo = find.byType(VenireEnergyHaloDecorator);
          final fades = find.descendant(
            of: halo,
            matching: find.byType(AnimatedOpacity),
          );
          expect(
            tester.widget<AnimatedOpacity>(fades.first).opacity,
            active || busy ? 1 : 0,
          );
          final header = find.descendant(
            of: find.byKey(_horizon),
            matching: find.byType(AnimatedOpacity),
          );
          expect(tester.widget<AnimatedOpacity>(header).opacity, busy ? 1 : 0);
          expect(
            find.descendant(
              of: halo,
              matching: find.byType(VenireEnergyHeaderHorizon),
            ),
            busy ? findsOneWidget : findsNothing,
          );
        }

        await show();
        final rect = tester.getRect(find.byWidget(_field));
        await show(active: true);
        await show(active: true, busy: true);
        await show(busy: true);
        expect(tester.getRect(find.byWidget(_field)), rect);
        await show();
        expect(tester.getRect(find.byWidget(_field)), rect);
      },
    );

    testWidgets(
      'Sidebar keeps the destination accent across reordering ($brightness)',
      (tester) async {
        const entries = [
          VenireSidebarDestination(
            id: 'search',
            label: 'Search',
            icon: Icon(Icons.search),
            energyFamily: VenireEnergyAccentFamily.yellow,
          ),
          VenireSidebarDestination(
            id: 'browse',
            label: 'Browse',
            icon: Icon(Icons.explore),
            energyFamily: VenireEnergyAccentFamily.red,
          ),
        ];
        final theme = VenireEnergyTheme.buildThemeData(brightness: brightness);
        Future<void> show(List<VenireSidebarDestination> destinations) async {
          await tester.pumpWidget(
            MaterialApp(
              theme: theme,
              home: Scaffold(
                body: Row(
                  children: [
                    VenireSidebar(
                      destinations: destinations,
                      expanded: true,
                      selectedIndex: destinations.indexOf(entries.first),
                      onSelected: (_) {},
                    ),
                  ],
                ),
              ),
            ),
          );
          await tester.pumpAndSettle();
        }

        Color ink(IconData icon) =>
            IconTheme.of(tester.element(find.byIcon(icon))).color!;
        await show(entries);
        final selected = ink(Icons.search);
        expect(ink(Icons.explore), theme.colorScheme.onSurfaceVariant);
        expect(selected, isNot(ink(Icons.explore)));
        final background = Color.alphaBlend(
          VenireEnergyAccentFamily.yellow.topColor.withValues(
            alpha: brightness == Brightness.dark ? 0.20 : 0.13,
          ),
          theme.colorScheme.surface,
        );
        final luminance = [
          selected.computeLuminance(),
          background.computeLuminance(),
        ]..sort();
        expect(
          (luminance.last + 0.05) / (luminance.first + 0.05),
          greaterThanOrEqualTo(3),
        );
        await show(entries.reversed.toList());
        expect(ink(Icons.search), selected);
        expect(
          tester.getSemantics(find.text('Search')),
          isSemantics(
            label: 'Search',
            isButton: true,
            hasSelectedState: true,
            isSelected: true,
            hasTapAction: true,
            isFocusable: true,
          ),
        );
      },
    );
  }

  testWidgets('System reduced motion turns off both fades', (tester) async {
    await tester.pumpWidget(_surface(disableAnimations: true));
    await tester.pumpWidget(_surface(disableAnimations: true, busy: true));
    final fades = tester.widgetList<AnimatedOpacity>(
      find.descendant(
        of: find.byType(Column),
        matching: find.byType(AnimatedOpacity),
      ),
    );
    expect(fades, hasLength(3));
    for (final fade in fades) {
      expect(fade.duration, Duration.zero);
      expect(fade.opacity, 1);
    }
  });

  testWidgets('Other themes keep their input without energy effects', (
    tester,
  ) async {
    await tester.pumpWidget(_surface(energy: false, active: true, busy: true));
    expect(tester.getSize(find.byKey(_horizon)), Size.zero);
    expect(tester.getSize(find.byWidget(_field)), const Size(260, 46));
    expect(
      find.descendant(
        of: find.byType(VenireEnergyHaloDecorator),
        matching: find.byType(AnimatedOpacity),
      ),
      findsNothing,
    );
  });
}
