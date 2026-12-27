import 'dart:io';
import 'dart:ui' as ui;

// Same Material API as the source widgets.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ptilo_flutter/features/me/ptilo_me_widgets.dart'
    show MeTinyBadge;
import 'package:ptilo_flutter/features/discover/ptilo_shaft_rank_cards.dart'
    show PtiloShaftRankBadge;
import 'package:ptilo_flutter/features/search/ptilo_search_grouping_widgets.dart';
import 'package:ptilo_flutter/features/settings/ptilo_cards_setting_controls.dart';
import 'package:venire_design_system/venire_design_system.dart';

Future<void> loadFont(String name, String path) async {
  final bytes = await File(path).readAsBytes();
  await (FontLoader(
    name,
  )..addFont(Future.value(ByteData.sublistView(bytes)))).load();
}

void main() {
  testWidgets('Ptilo search controls and badge in both palettes', (
    tester,
  ) async {
    await tester.runAsync(() async {
      await loadFont('PingFang SC', Platform.environment['PINGFANG']!);
      await loadFont('MaterialIcons', Platform.environment['MATERIAL_ICONS']!);
    });
    final out = Platform.environment['PTILO_CAPTURE']!;
    final key = GlobalKey();
    for (final mode in [
      'calm-light',
      'calm-dark',
      'energy-dark',
      'energy-light',
    ]) {
      final theme = VenireTheme.build(
        brightness: mode.endsWith('dark') ? Brightness.dark : Brightness.light,
        preset: mode.startsWith('calm')
            ? VenirePalettePreset.ptiloSage
            : VenirePalettePreset.energy,
      );
      final scheme = theme.colorScheme;
      final small = theme.textTheme.labelSmall!;
      print(
        '$mode surface=${scheme.surface} primary=${scheme.primaryContainer}/${scheme.onPrimaryContainer} secondary=${scheme.secondaryContainer}/${scheme.onSecondaryContainer} inactive=${scheme.surfaceContainerHigh}/${scheme.onSurfaceVariant} label=${small.fontSize}/${small.height}/${small.letterSpacing}',
      );
      var taps = 0;
      for (final suffix in ['', '-selected', '-badges']) {
        final active = suffix == '-selected';
        await tester.pumpWidget(
          MaterialApp(
            theme: theme.copyWith(
              textTheme: theme.textTheme.apply(fontFamily: 'PingFang SC'),
            ),
            themeAnimationDuration: Duration.zero,
            home: Center(
              child: RepaintBoundary(
                key: key,
                child: ColoredBox(
                  color: scheme.surface,
                  child: SizedBox(
                    width: 360,
                    height: 80,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: suffix == '-badges'
                          ? [
                              for (final rank in [1, 2, 3, 4]) ...[
                                IntrinsicHeight(
                                  child: PtiloShaftRankBadge(rank: rank),
                                ),
                                const SizedBox(width: 8),
                              ],
                              IntrinsicHeight(
                                child: MeTinyBadge(
                                  '收藏 0',
                                  scheme.secondaryContainer,
                                  scheme.onSecondaryContainer,
                                ),
                              ),
                            ]
                          : [
                              PtiloSearchHeaderTogglePill(
                                icon: Icons.category_outlined,
                                label: active ? '分类中' : '按分类',
                                active: active,
                                onTap: () => taps++,
                                tooltip: '按词典分类',
                              ),
                              const SizedBox(width: 8),
                              PtiloSearchHeaderTogglePill(
                                icon: Icons.timeline_rounded,
                                label: '时间线',
                                active: false,
                                onTap: () => taps++,
                              ),
                              const SizedBox(width: 8),
                              PtiloSearchMiniDockPill(
                                label: '置顶当前词',
                                bg: scheme.primaryContainer,
                                fg: scheme.onPrimaryContainer,
                                onTap: () => taps++,
                              ),
                              const SizedBox(width: 8),
                              PtiloMiniBadgePill(
                                text: '0',
                                bg: scheme.secondaryContainer,
                                fg: scheme.onSecondaryContainer,
                              ),
                            ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        final boundary =
            key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
        await tester.runAsync(() async {
          final img = await boundary.toImage(pixelRatio: 2);
          final bytes = await img.toByteData(format: ui.ImageByteFormat.png);
          await File('$out/flutter-$mode$suffix.png')
              .writeAsBytes(bytes!.buffer.asUint8List());
          img.dispose();
        });
        if (suffix == '-badges') continue;
        await tester.tap(find.text(active ? '分类中' : '按分类'));
        await tester.tap(find.text('置顶当前词'));
        await tester.pumpAndSettle();
      }
      expect(taps, 4);
    }
  });
}
