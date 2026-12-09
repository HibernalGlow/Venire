import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:m3e_collection/m3e_collection.dart';
import 'package:venire_design_system/energy.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  group('EnergyThemePack full component & ColorScheme coverage', () {
    for (final brightness in [Brightness.dark, Brightness.light]) {
      final tag = brightness.name;
      test('[$tag] enforces pure neutral grayscale chrome & M3E sync', () {
        final theme = VenireTheme.build(
          brightness: brightness,
          preset: VenirePalettePreset.energy,
        );
        final cs = theme.colorScheme;
        final energy = theme.extension<VenireEnergyTheme>();
        final tokens = theme.extension<VenireDesignTokens>();
        // Flutter 3.50 keys ThemeData.extensions by `ThemeExtension.type`;
        // m3e_design 0.2.1 overrides that getter with a typography proxy, so
        // `extension<M3ETheme>()` cannot resolve it. Inspect by runtime type.
        final m3e = theme.extensions.values.whereType<M3ETheme>();

        expect(energy, isNotNull);
        expect(tokens?.styleId, 'venire_energy');
        expect(m3e, isNotEmpty);

        // Pure neutral grayscale surfaces & zero elevation tint
        expect(cs.surfaceTint, Colors.transparent);
        expect(cs.surface, energy!.surface);
        expect(cs.surfaceContainerLow, energy.surfaceLow);
        expect(cs.surfaceContainer, energy.surfaceContainer);
        expect(cs.surfaceContainerHigh, energy.surfaceContainerHigh);
        expect(cs.surfaceContainerHighest, energy.surfaceContainerHighest);
        expect(cs.outline, energy.outline);
        expect(cs.outlineVariant, energy.outlineVariant);

        // Verify primary & secondary containers stay neutral (zero blue/hue wash)
        for (final neutralColor in [
          cs.primary,
          cs.primaryContainer,
          cs.secondaryContainer,
        ]) {
          final channels = <double>[
            neutralColor.r,
            neutralColor.g,
            neutralColor.b,
          ];
          final maxChannel = channels.reduce((a, b) => a > b ? a : b);
          final minChannel = channels.reduce((a, b) => a < b ? a : b);
          expect(maxChannel - minChannel, lessThan(0.06));
        }

        // Verify all major Material 3 component themes are explicitly configured
        // with neutral-ink resting highlights (never raw electric blue wash).
        expect(theme.appBarTheme.surfaceTintColor, Colors.transparent);
        expect(theme.cardTheme.elevation, 0);
        expect(theme.dialogTheme.surfaceTintColor, Colors.transparent);
        expect(theme.bottomSheetTheme.surfaceTintColor, Colors.transparent);
        expect(theme.searchBarTheme.elevation?.resolve({}), 0);
        expect(theme.segmentedButtonTheme.style, isNotNull);
        expect(theme.filledButtonTheme.style, isNotNull);
        expect(theme.outlinedButtonTheme.style, isNotNull);
        expect(theme.textButtonTheme.style, isNotNull);
        expect(theme.elevatedButtonTheme.style, isNotNull);
        expect(theme.iconButtonTheme.style, isNotNull);
        expect(theme.floatingActionButtonTheme.backgroundColor, cs.primary);
        expect(theme.chipTheme.shape, isA<StadiumBorder>());
        expect(theme.switchTheme.trackColor, isNotNull);
        expect(theme.sliderTheme.activeTrackColor, cs.primary);
        expect(theme.checkboxTheme.fillColor, isNotNull);
        expect(theme.radioTheme.fillColor, isNotNull);
        expect(theme.progressIndicatorTheme.color, cs.primary);
        expect(theme.badgeTheme.backgroundColor, cs.primary);
        expect(theme.listTileTheme.selectedColor, cs.onSurface);
        expect(theme.listTileTheme.selectedTileColor, cs.surfaceContainerHigh);
        expect(theme.tooltipTheme.decoration, isNotNull);
        expect(theme.textSelectionTheme.cursorColor, cs.tertiary);
        expect(theme.datePickerTheme.surfaceTintColor, Colors.transparent);
        expect(theme.timePickerTheme.backgroundColor, cs.surfaceContainer);
        expect(theme.drawerTheme.surfaceTintColor, Colors.transparent);
        expect(theme.navigationDrawerTheme.indicatorColor, cs.primaryContainer);
        expect(theme.menuTheme.style, isNotNull);
        expect(theme.dropdownMenuTheme.menuStyle, isNotNull);
      });
    }

    test(
      'EnergyUI enforces canonical palette and ignores dynamic seed overrides',
      () {
        const customSeed = Color(0xFF2E6F5E);
        final theme = const EnergyThemePack().buildTheme(
          brightness: Brightness.dark,
          customSeedColor: customSeed,
        );
        final energy = theme.extension<VenireEnergyTheme>()!;
        expect(energy.primaryAccent, VenireEnergyTokens.blueBase);
        expect(energy.primaryHighlight, VenireEnergyTokens.blueHighlight);
        expect(energy.surface, VenireEnergyTokens.darkSurface);
        expect(
          energy.surfaceContainer,
          VenireEnergyTokens.darkSurfaceContainer,
        );
        expect(energy.haloColors, VenireEnergyTheme.dark.haloColors);
        expect(energy.spectrumColors, VenireEnergyTheme.dark.spectrumColors);
      },
    );

    testWidgets(
      'VenireSurfaceCard, DialogShell, SegmentedTabs & PillInput render under EnergyUI',
      (tester) async {
        final theme = VenireEnergyTheme.buildThemeData(
          brightness: Brightness.dark,
        );
        await tester.pumpWidget(
          MaterialApp(
            theme: theme,
            home: Scaffold(
              body: SingleChildScrollView(
                child: Column(
                  children: [
                    VenireEnergyPillInput(
                      aiModeEnabled: true,
                      onToggleAiMode: () {},
                    ),
                    VenireSurfaceCard(child: const Text('Energy Card')),
                    VenireSegmentedTabs<int>(
                      items: const [
                        VenireSegmentItem(value: 0, label: 'One'),
                        VenireSegmentItem(value: 1, label: 'Two'),
                      ],
                      selected: 0,
                      onSelected: (_) {},
                    ),
                    const VenireDialogShell(
                      title: 'Energy Dialog',
                      child: Text('Body'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.text('Energy Card'), findsOneWidget);
        expect(find.text('Energy Dialog'), findsOneWidget);
      },
    );

    test('VenireEnergyAccentFamily.forIndex maps 4 official primaries + 2 auxiliaries', () {
      expect(
        VenireEnergyAccentFamily.forIndex(0),
        VenireEnergyAccentFamily.blue,
      );
      expect(
        VenireEnergyAccentFamily.forIndex(1),
        VenireEnergyAccentFamily.red,
      );
      expect(
        VenireEnergyAccentFamily.forIndex(2),
        VenireEnergyAccentFamily.yellow,
      );
      expect(
        VenireEnergyAccentFamily.forIndex(3),
        VenireEnergyAccentFamily.green,
      );
      expect(
        VenireEnergyAccentFamily.forIndex(4),
        VenireEnergyAccentFamily.violet,
      );
      expect(
        VenireEnergyAccentFamily.forIndex(5),
        VenireEnergyAccentFamily.cyan,
      );
      expect(
        VenireEnergyAccentFamily.forIndex(6),
        VenireEnergyAccentFamily.blue,
      );

      // 8349787 起统一白字前景，yellow 靠专用深色阴影补对比度。
      expect(VenireEnergyAccentFamily.yellow.onPillForeground, Colors.white);
      expect(VenireEnergyAccentFamily.cyan.onPillForeground, Colors.white);
      expect(
        VenireEnergyAccentFamily.yellow.pillForegroundShadowColor,
        const Color(0x4D8A3E00),
      );
      expect(
        VenireEnergyAccentFamily.blue.pillForegroundShadowColor,
        const Color(0x28000000),
      );
      expect(VenireEnergyAccentFamily.blue.onPillForeground, Colors.white);
      expect(VenireEnergyAccentFamily.red.onPillForeground, Colors.white);
      expect(VenireEnergyAccentFamily.green.onPillForeground, Colors.white);
      expect(VenireEnergyAccentFamily.violet.onPillForeground, Colors.white);
    });

    testWidgets(
      'EnergyUI floating dock glides smoothly across 4 tabs with mid-flight reversal',
      (tester) async {
        final selected = ValueNotifier<int?>(0);
        addTearDown(selected.dispose);
        final taps = <int>[];

        await tester.pumpWidget(
          MaterialApp(
            theme: VenireEnergyTheme.buildThemeData(
              brightness: Brightness.dark,
            ),
            home: Scaffold(
              body: Align(
                alignment: Alignment.bottomCenter,
                child: ValueListenableBuilder<int?>(
                  valueListenable: selected,
                  builder: (context, index, _) => VenireFloatingNavigation(
                    selectedIndex: index,
                    onDestinationSelected: (next) {
                      taps.add(next);
                      selected.value = next;
                    },
                    destinations: const [
                      VenireFloatingDestination(
                        label: '推荐',
                        icon: Icon(Icons.auto_awesome_outlined),
                      ),
                      VenireFloatingDestination(
                        label: '发现',
                        icon: Icon(Icons.explore_outlined),
                      ),
                      VenireFloatingDestination(
                        label: '搜索',
                        icon: Icon(Icons.search_rounded),
                      ),
                      VenireFloatingDestination(
                        label: '我的',
                        icon: Icon(Icons.person_outline_rounded),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 500));

        // Switch 0 -> 2 (Blue -> Yellow), sample mid-flight, then reverse to 3 (Green)
        await tester.tap(find.bySemanticsLabel('搜索'));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 90));
        await tester.tap(find.bySemanticsLabel('我的'));
        await tester.pump(const Duration(milliseconds: 120));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 500));

        expect(taps, [2, 3]);
        expect(find.text('我的'), findsOneWidget);
        expect(tester.takeException(), isNull);

        // Null selection clears active pill cleanly
        selected.value = null;
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 500));
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'VenireThemeStyleSwitcherCard switches style without per-app adapter',
      (tester) async {
        String activePack = ExpressiveThemePack.packId;
        await tester.pumpWidget(
          StatefulBuilder(
            builder: (context, setState) {
              final isEnergy = activePack == EnergyThemePack.packId;
              return MaterialApp(
                theme: isEnergy
                    ? VenireEnergyTheme.buildThemeData(
                        brightness: Brightness.dark,
                      )
                    : VenireTheme.build(brightness: Brightness.dark),
                home: Scaffold(
                  body: VenireThemeStyleSwitcherCard.standard(
                    activeThemePackId: activePack,
                    onSelected: (next) => setState(() => activePack = next),
                  ),
                ),
              );
            },
          ),
        );
        await tester.pumpAndSettle();
        expect(find.text('Venire EnergyUI'), findsOneWidget);
        await tester.tap(find.text('Venire EnergyUI'));
        await tester.pumpAndSettle();
        expect(activePack, EnergyThemePack.packId);
        expect(find.text('4 官方主色 + 2 辅色多色能量家族'), findsOneWidget);
      },
    );

    testWidgets(
      'VenireEnergyScope propagates contextual multi-color family across widgets',
      (tester) async {
        VenireEnergyAccentFamily? resolvedInside;
        await tester.pumpWidget(
          MaterialApp(
            theme: VenireEnergyTheme.buildThemeData(
              brightness: Brightness.dark,
            ),
            home: Scaffold(
              body: VenireEnergyScope(
                family: VenireEnergyAccentFamily.red,
                child: Builder(
                  builder: (context) {
                    resolvedInside = VenireEnergyScope.of(context);
                    return SingleChildScrollView(
                      child: Column(
                        children: [
                          VenireEnergyButton(
                            onPressed: () {},
                            label: const Text('发现精选'),
                          ),
                          const VenireStatusBanner(
                            title: '纯中性底 + 锐利前沿光柱',
                            subtitle: '继承当前功能区红粉能量家族',
                            icon: Icons.explore_rounded,
                            animate: false,
                          ),
                          const VenireEmptyState(
                            icon: Icons.favorite_rounded,
                            title: '暂无发现',
                          ),
                          const VenireEnergyVoiceBeacon(
                            height: 72,
                            animate: false,
                            phase: 0.35,
                            label: 'Spectrum Shift',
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
        await tester.pumpAndSettle();
        expect(resolvedInside, VenireEnergyAccentFamily.red);
        expect(find.text('发现精选'), findsOneWidget);
        expect(find.text('纯中性底 + 锐利前沿光柱'), findsOneWidget);
        expect(find.text('暂无发现'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  });
}
