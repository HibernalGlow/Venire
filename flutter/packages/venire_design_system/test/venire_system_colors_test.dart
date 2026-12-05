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
}
