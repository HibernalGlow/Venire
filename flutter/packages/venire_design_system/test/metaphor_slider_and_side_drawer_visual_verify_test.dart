import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Future<void> _loadFonts() async {
  final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
  if (cjkFile.existsSync()) {
    final loader = FontLoader('VenireGoldenCJK')
      ..addFont(
        Future<ByteData>.value(
          ByteData.sublistView(cjkFile.readAsBytesSync()),
        ),
      );
    await loader.load();
  }
  final iconFile = File(
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  );
  if (iconFile.existsSync()) {
    final loader = FontLoader('MaterialIcons')
      ..addFont(
        Future<ByteData>.value(
          ByteData.sublistView(iconFile.readAsBytesSync()),
        ),
      );
    await loader.load();
  }
}

Widget _buildShowcase(Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: const Color(0xFF5D7A44),
    brightness: brightness,
  );
  final theme = ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    fontFamily: 'VenireGoldenCJK',
  );

  const qualityStops = [
    VenireMetaphorStop<int>(value: 360, label: '360P', subtitle: '标清'),
    VenireMetaphorStop<int>(value: 480, label: '480P', subtitle: '清晰'),
    VenireMetaphorStop<int>(value: 720, label: '720P', subtitle: '高清'),
    VenireMetaphorStop<int>(value: 1080, label: '1080P', subtitle: '全高清'),
    VenireMetaphorStop<int>(value: 2160, label: '1080P+', subtitle: '高码率'),
  ];

  const speedStops = [
    VenireMetaphorStop<double>(value: 0.5, label: '0.5', headline: '0.5', subtitle: 'x'),
    VenireMetaphorStop<double>(value: 1.0, label: '1.0', headline: '1.0', subtitle: 'x'),
    VenireMetaphorStop<double>(value: 1.25, label: '1.25', headline: '1.25', subtitle: 'x'),
    VenireMetaphorStop<double>(value: 1.5, label: '1.5', headline: '1.5', subtitle: 'x'),
    VenireMetaphorStop<double>(value: 2.0, label: '2.0', headline: '2.0', subtitle: 'x'),
  ];

  return MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: theme,
    home: Scaffold(
      backgroundColor: isDark ? const Color(0xFF0A0C0E) : scheme.surface,
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Left: Portrait Quality Sheet with Dot-Matrix Metaphor + Glyph Connected Group
            SizedBox(
              width: 390,
              child: DecoratedBox(
                decoration: ShapeDecoration(
                  color: scheme.surfaceContainerLow,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(28),
                    side: BorderSide(
                      color: scheme.outlineVariant.withValues(alpha: 0.5),
                    ),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '画质调节（点阵隐喻 + Connected Group）',
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 16),
                      VenireMetaphorSegmentedSlider<int, String>(
                        stops: qualityStops,
                        selectedValue: 1080,
                        onChanged: (_) {},
                        attachedGroupTitle: '解码格式',
                        selectedAttachedValue: 'AVC',
                        onAttachedChanged: (_) {},
                        attachedOptions: [
                          VenireMetaphorGroupOption<String>(
                            value: 'AVC',
                            label: 'AVC',
                            icon: const GlyphIcon(AppGlyphs.dashboard, size: 16),
                          ),
                          VenireMetaphorGroupOption<String>(
                            value: 'HEVC',
                            label: 'HEVC',
                            icon: const GlyphIcon(AppGlyphs.target, size: 16),
                          ),
                          VenireMetaphorGroupOption<String>(
                            value: 'AV1',
                            label: 'AV1',
                            icon: const GlyphIcon(AppGlyphs.bolt, size: 16),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 24),
            // Right: Landscape Non-Modal Side Drawer (Main Viewport yields left, zero dark scrim)
            Expanded(
              child: ClipRSuperellipse(
                borderRadius: BorderRadius.circular(28),
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF14171A)
                        : scheme.surfaceContainerLowest,
                  ),
                  child: VenireNonModalSideDrawer(
                    isOpen: true,
                    drawerWidth: 350,
                    drawer: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '播放速度（非模态右侧抽屉）',
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 14),
                          VenireMetaphorSegmentedSlider<double, String>(
                            variant: VenireMetaphorVariant.morphTrail,
                            stops: speedStops,
                            selectedValue: 1.0,
                            onChanged: (_) {},
                          ),
                        ],
                      ),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: DecoratedBox(
                        decoration: ShapeDecoration(
                          color: scheme.primaryContainer.withValues(alpha: 0.45),
                          shape: RoundedSuperellipseBorder(
                            borderRadius: BorderRadius.circular(20),
                            side: BorderSide(
                              color: scheme.primary.withValues(alpha: 0.35),
                            ),
                          ),
                        ),
                        child: Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 72,
                                height: 72,
                                decoration: BoxDecoration(
                                  color: scheme.primary.withValues(alpha: 0.22),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.play_arrow_rounded,
                                  size: 40,
                                  color: scheme.primary,
                                ),
                              ),
                              const SizedBox(height: 14),
                              Text(
                                '主画面向左温和退让（无全屏黑幕）',
                                style: theme.textTheme.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                '调参时仍可实时观察画面并直接交互',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: scheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

void main() {
  setUpAll(_loadFonts);

  testWidgets('render metaphor slider + non-modal side drawer light', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1360, 560);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(_buildShowcase(Brightness.light));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile(
        '../../../../docs/parity/screenshots/tactile_expressive/metaphor_slider_drawer_light.png',
      ),
    );
  });

  testWidgets('render metaphor slider + non-modal side drawer dark', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1360, 560);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(_buildShowcase(Brightness.dark));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile(
        '../../../../docs/parity/screenshots/tactile_expressive/metaphor_slider_drawer_dark.png',
      ),
    );
  });
}
