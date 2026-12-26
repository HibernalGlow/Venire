import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_media_player/venire_media_player.dart';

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

ThemeData _buildTheme(Brightness brightness) {
  final base = VenireTheme.build(
    brightness: brightness,
    preset: VenirePalettePreset.ptiloSage,
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(fontFamily: 'VenireGoldenCJK'),
    primaryTextTheme: base.primaryTextTheme.apply(fontFamily: 'VenireGoldenCJK'),
  );
}

class _NoopHost implements ReaderVideoHost {
  @override
  void onVideoListEnded() {}

  @override
  void onVideoProgress(VideoPlaybackProgress progress) {}
}

void main() {
  setUpAll(_loadFonts);

  for (final brightness in [Brightness.light, Brightness.dark]) {
    final suffix = brightness == Brightness.light ? 'light' : 'dark';

    testWidgets('共享播放器非模态右侧抽屉视觉验证 ($suffix)', (tester) async {
      tester.view.physicalSize = const Size(1180, 680);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final controller = ReaderVideoController(
        host: _NoopHost(),
        progressKey: 'visual-verify-$suffix',
        playlist: const <MediaPlaylistItem>[
          MediaPlaylistItem(
            id: 'demo-1',
            title: 'Venire 共享播放器 · 非模态调参抽屉预览',
            source: '/tmp/demo.mp4',
          ),
        ],
        currentPlaylistIndex: 0,
      );
      addTearDown(controller.dispose);
      final theme = _buildTheme(brightness);

      await tester.pumpWidget(
        MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: theme,
          home: VenireMediaPlayerShell(
            controller: controller,
            labels: VideoLabels.zh,
            initialQuickTuningOpen: true,
            reduceMotion: true,
            animateWave: false,
            stageBuilder: (context) => Padding(
              padding: const EdgeInsets.all(16),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(20),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      theme.colorScheme.primaryContainer,
                      theme.colorScheme.tertiaryContainer,
                    ],
                  ),
                ),
                child: Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.play_circle_outline_rounded,
                        size: 56,
                        color: theme.colorScheme.onPrimaryContainer,
                      ),
                      const SizedBox(height: 10),
                      Text(
                        '视频主画面温和退让（无黑幕遮罩）',
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: theme.colorScheme.onPrimaryContainer,
                          fontWeight: FontWeight.w700,
                        ),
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

      await expectLater(
        find.byType(MaterialApp),
        matchesGoldenFile(
          '../../../../docs/parity/screenshots/tactile_expressive/business_pages/media_player_non_modal_drawer_$suffix.png',
        ),
      );
    });
  }
}
