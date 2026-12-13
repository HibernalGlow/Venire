import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Widget _tile(String label, double? progress, Color bg, Color fg) => Column(
  mainAxisSize: MainAxisSize.min,
  children: [
    ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: SizedBox(
      width: 180,
      height: 220,
      child: VenireImageLoadFrame(
        progress: progress,
        showCenterIndicator: false,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: ColoredBox(color: bg),
        ),
      ),
    ),
    ),
    const SizedBox(height: 6),
    Text(label, style: TextStyle(color: fg, fontSize: 12)),
  ],
);

Widget _row(ThemeData theme, String name, Color bg, Color fg) => Theme(
  data: theme,
  child: Builder(
    builder: (context) {
      final tileBg = Theme.of(context).colorScheme.surfaceContainerHigh;
      return Row(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: [
          _tile('$name · loop', null, tileBg, fg),
          _tile('$name · 60%', 0.6, tileBg, fg),
        ],
      );
    },
  ),
);

Widget _showcase(Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  final bg = isDark ? const Color(0xFF000000) : const Color(0xFFF6F7FA);
  final fg = isDark ? Colors.white70 : Colors.black87;
  final energy = VenireEnergyTheme.buildThemeData(brightness: brightness);
  final expressive = ThemeData(
    colorScheme: ColorScheme.fromSeed(
      seedColor: const Color(0xFF6750A4),
      brightness: brightness,
    ),
  );
  return MaterialApp(
    key: ValueKey('image_load_frame_${brightness.name}'),
    debugShowCheckedModeBanner: false,
    home: Scaffold(
      backgroundColor: bg,
      body: Column(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: [
          _row(energy, 'Energy', bg, fg),
          _row(expressive, 'Expressive', bg, fg),
        ],
      ),
    ),
  );
}

void main() {
  testWidgets('VenireImageLoadFrame energy & expressive (Dark & Light)', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(920, 1100);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.runAsync(() => VenireEnergyShaderBridge.I.warmUp());
    expect(VenireEnergyShaderBridge.I.sweepProgram, isNotNull);

    for (final b in Brightness.values) {
      await tester.pumpWidget(_showcase(b));
      // 循环周期 1600ms：停在 ~0.3 圈，光头位于右上角附近。
      await tester.pump(const Duration(milliseconds: 480));
      await expectLater(
        find.byType(MaterialApp),
        matchesGoldenFile('goldens/image_load_frame_${b.name}.png'),
      );
    }
  });
}
