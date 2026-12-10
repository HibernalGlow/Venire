import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _destinations = [
  VenireDockDestination(
    label: '推荐',
    icon: VenireGlyphIcon(AppGlyphs.sparkle),
  ),
  VenireDockDestination(
    label: '发现',
    icon: VenireGlyphIcon(AppGlyphs.compass),
  ),
  VenireDockDestination(
    label: '搜索',
    icon: VenireGlyphIcon(AppGlyphs.search),
  ),
  VenireDockDestination(
    label: '我的',
    icon: VenireGlyphIcon(AppGlyphs.account),
  ),
];

Future<void> _loadRealFonts() async {
  const cjkCandidates = [
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Medium.ttc',
    '/System/Library/Fonts/Hiragino Sans GB.ttc',
  ];
  for (final p in cjkCandidates) {
    final f = File(p);
    if (f.existsSync()) {
      final bytes = await f.readAsBytes();
      final loader = FontLoader('PingFang SC')
        ..addFont(Future.value(ByteData.sublistView(bytes)));
      await loader.load();
      break;
    }
  }
}

Widget _buildShowcase({required Brightness brightness}) {
  final theme = VenireEnergyTheme.buildThemeData(brightness: brightness);
  final isDark = brightness == Brightness.dark;
  return MaterialApp(
    key: ValueKey('energy_dock_${brightness.name}'),
    debugShowCheckedModeBanner: false,
    theme: theme.copyWith(
      textTheme: theme.textTheme.apply(fontFamily: 'PingFang SC'),
    ),
    home: Scaffold(
      backgroundColor: isDark ? const Color(0xFF000000) : const Color(0xFFF6F7FA),
      body: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            for (var i = 0; i < 4; i++)
              Builder(
                builder: (context) => renderExpressiveFloating(
                  context: context,
                  destinations: _destinations,
                  selectedIndex: i,
                  onSelected: (_) {},
                  labelMode: VenireDockLabelMode.selectedOnly,
                  reduceMotion: false,
                ),
              ),
          ],
        ),
      ),
    ),
  );
}

void main() {
  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    await _loadRealFonts();
  });

  testWidgets('EnergyUI FloatingDock compiles & uses GLSL frag shaders (Dark & Light)', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(920, 880);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.runAsync(() => VenireEnergyShaderBridge.I.warmUp());
    expect(VenireEnergyShaderBridge.I.dockPillProgram, isNotNull);
    expect(VenireEnergyShaderBridge.I.dockAuraProgram, isNotNull);

    // Dark Mode 4-family showcase
    await tester.pumpWidget(_buildShowcase(brightness: Brightness.dark));
    await tester.pump(const Duration(milliseconds: 500));
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/energy_dock_dark.png'),
    );

    // Light Mode 4-family showcase
    await tester.pumpWidget(_buildShowcase(brightness: Brightness.light));
    await tester.pump(const Duration(milliseconds: 500));
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/energy_dock_light.png'),
    );
  });
}
