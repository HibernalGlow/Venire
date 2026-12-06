import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  const channel = MethodChannel('io.material.plugins/dynamic_color');
  final systemLight = ColorScheme.fromSeed(seedColor: Colors.pink);
  final systemDark = ColorScheme.fromSeed(
    seedColor: Colors.pink,
    brightness: Brightness.dark,
  );

  test('system roles survive theme resolution; manual sources win', () {
    ThemeData resolve({
      Brightness brightness = Brightness.light,
      VenirePalettePreset preset = VenirePalettePreset.system,
      Color? seed,
      bool amoled = false,
      ColorScheme? system,
    }) => VenireTheme.build(
      brightness: brightness,
      preset: preset,
      customSeedColor: seed,
      amoledBlack: amoled,
      systemScheme: system,
    );
    final light = resolve(system: systemLight, amoled: true).colorScheme;
    final dark = resolve(
      brightness: Brightness.dark,
      system: systemDark,
      amoled: true,
    ).colorScheme;
    expect(light, systemLight);
    expect(dark.primary, systemDark.primary);
    expect(dark.tertiaryContainer, systemDark.tertiaryContainer);
    expect(dark.surface, Colors.black);
    expect(
      resolve().colorScheme,
      resolve(preset: VenirePalettePreset.ptiloSage).colorScheme,
    );
    expect(resolve(system: systemDark).colorScheme, resolve().colorScheme);
    expect(
      resolve(
        system: systemLight,
        preset: VenirePalettePreset.indigoNight,
      ).colorScheme,
      resolve(preset: VenirePalettePreset.indigoNight).colorScheme,
    );
    expect(
      resolve(system: systemLight, seed: Colors.orange).colorScheme,
      resolve(seed: Colors.orange).colorScheme,
    );
  });

  testWidgets('resolves platform accent as one light/dark pair', (
    tester,
  ) async {
    final messenger = tester.binding.defaultBinaryMessenger;
    final calls = <String>[];
    messenger.setMockMethodCallHandler(channel, (call) async {
      calls.add(call.method);
      if (call.method == 'getAccentColor') return Colors.pink.toARGB32();
      return null;
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    VenireColorSchemes? result;
    await tester.pumpWidget(
      VenireSystemColorsBuilder(
        builder: (colors) {
          result = colors;
          return const SizedBox.shrink();
        },
      ),
    );
    await tester.pumpAndSettle();
    expect(calls, ['getCorePalette', 'getAccentColor']);
    expect(result?.light.primary, systemLight.primary);
    expect(result?.dark.primary, systemDark.primary);
    expect(
      toMaterialUiColorScheme(result!.dark).primaryFixed,
      result!.dark.primaryFixed,
    );
  });

  testWidgets(
    'root resolves platform colors once; nested builders and MaterialApps consume VenireColorScope',
    (tester) async {
      final messenger = tester.binding.defaultBinaryMessenger;
      var platformCalls = 0;
      messenger.setMockMethodCallHandler(channel, (call) async {
        platformCalls++;
        if (call.method == 'getAccentColor') return Colors.teal.toARGB32();
        return null;
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      final themeMode = ValueNotifier(ThemeMode.light);
      addTearDown(themeMode.dispose);
      VenireColorSchemes? nestedBuilderColors;
      ColorScheme? nestedAppScheme;

      await tester.pumpWidget(
        VenireSystemColorsBuilder(
          builder: (systemColors) {
            final resolved = VenireColorSchemes(
              light: VenireTheme.build(
                brightness: Brightness.light,
                preset: VenirePalettePreset.system,
                systemScheme: systemColors?.light,
              ).colorScheme,
              dark: VenireTheme.build(
                brightness: Brightness.dark,
                preset: VenirePalettePreset.system,
                systemScheme: systemColors?.dark,
              ).colorScheme,
            );
            return ValueListenableBuilder<ThemeMode>(
              valueListenable: themeMode,
              builder: (context, mode, _) => VenireColorScope(
                colors: resolved,
                themeMode: mode,
                child: MaterialApp(
                  themeMode: mode,
                  theme: ThemeData.from(colorScheme: resolved.light),
                  darkTheme: ThemeData.from(colorScheme: resolved.dark),
                  home: Builder(
                    builder: (homeContext) => VenireSystemColorsBuilder(
                      builder: (childColors) {
                        nestedBuilderColors = childColors;
                        final hostScope = VenireColorScope.maybeOf(homeContext)!;
                        return MaterialApp(
                          themeMode: hostScope.themeMode,
                          theme: ThemeData.from(
                            colorScheme: hostScope.colors.light,
                          ),
                          darkTheme: ThemeData.from(
                            colorScheme: hostScope.colors.dark,
                          ),
                          home: Builder(
                            builder: (nestedContext) {
                              nestedAppScheme =
                                  Theme.of(nestedContext).colorScheme;
                              return const SizedBox.shrink();
                            },
                          ),
                        );
                      },
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      );
      await tester.pumpAndSettle();

      // Root DynamicColorBuilder invokes getCorePalette + getAccentColor once.
      expect(platformCalls, 2);
      final expectedLight = ColorScheme.fromSeed(seedColor: Colors.teal);
      final expectedDark = ColorScheme.fromSeed(
        seedColor: Colors.teal,
        brightness: Brightness.dark,
      );
      expect(nestedBuilderColors?.light, expectedLight);
      expect(nestedBuilderColors?.dark, expectedDark);
      expect(nestedAppScheme, expectedLight);

      // Flipping ThemeMode updates nested MaterialApp without re-querying platform.
      themeMode.value = ThemeMode.dark;
      await tester.pumpAndSettle();
      expect(platformCalls, 2);
      expect(nestedAppScheme, expectedDark);
    },
  );

  testWidgets('disabled VenireSystemColorsBuilder skips platform channel', (
    tester,
  ) async {
    final messenger = tester.binding.defaultBinaryMessenger;
    var platformCalls = 0;
    messenger.setMockMethodCallHandler(channel, (call) async {
      platformCalls++;
      return Colors.indigo.toARGB32();
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

    var calledWithNull = false;
    await tester.pumpWidget(
      VenireSystemColorsBuilder(
        enabled: false,
        builder: (colors) {
          calledWithNull = colors == null;
          return const SizedBox.shrink();
        },
      ),
    );
    await tester.pumpAndSettle();
    expect(calledWithNull, isTrue);
    expect(platformCalls, 0);
  });
}
