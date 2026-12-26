import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_media_player/venire_media_player.dart';

final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');

Future<void> _loadFonts() async {
  if (cjkFile.existsSync()) {
    final loader = FontLoader('VenireGoldenCJK')
      ..addFont(
        Future<ByteData>.value(ByteData.sublistView(cjkFile.readAsBytesSync())),
      );
    await loader.load();
  }
  await (FontLoader(
    'MaterialIcons',
  )..addFont(rootBundle.load('fonts/MaterialIcons-Regular.otf'))).load();
}

ThemeData _buildTheme(Brightness brightness) {
  final base = VenireTheme.build(
    brightness: brightness,
    preset: VenirePalettePreset.fuyunjian,
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(fontFamily: 'VenireGoldenCJK'),
    primaryTextTheme: base.primaryTextTheme.apply(
      fontFamily: 'VenireGoldenCJK',
    ),
  );
}

class _NoopHost implements ReaderVideoHost {
  @override
  void onVideoListEnded() {}

  @override
  void onVideoProgress(VideoPlaybackProgress progress) {}
}

class _VerifyTransport implements VideoTransport {
  bool playing = false;
  Duration _position = const Duration(seconds: 24);
  final Duration _duration = const Duration(minutes: 3, seconds: 12);
  final _playingCtrl = StreamController<bool>.broadcast();
  final _posCtrl = StreamController<Duration>.broadcast();

  @override
  Stream<bool> get playingStream => _playingCtrl.stream;
  @override
  Stream<Duration> get positionStream => _posCtrl.stream;
  @override
  Stream<Duration> get durationStream => const Stream<Duration>.empty();
  @override
  Stream<bool> get completedStream => const Stream<bool>.empty();
  @override
  Stream<VideoEnginePhase> get phaseStream =>
      const Stream<VideoEnginePhase>.empty();
  @override
  Stream<bool> get bufferingStream => const Stream<bool>.empty();
  @override
  VideoMetadata get metadata => const VideoMetadata(
    duration: Duration(minutes: 3, seconds: 12),
    width: 1280,
    height: 720,
    videoCodec: 'h264',
    audioCodec: 'aac',
  );
  @override
  Duration get position => _position;
  @override
  Duration get duration => _duration;
  @override
  Duration get bufferedPosition => Duration.zero;
  @override
  bool get isPlaying => playing;
  @override
  bool get isBuffering => false;
  @override
  bool get isSeeking => false;
  @override
  String? get failureReason => null;
  @override
  List<VideoMediaTrack> get subtitleTracks => const <VideoMediaTrack>[];
  @override
  List<VideoMediaTrack> get audioTracks => const <VideoMediaTrack>[];
  @override
  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  }) async {}
  @override
  Future<void> close() async {
    await _playingCtrl.close();
    await _posCtrl.close();
  }

  @override
  Future<void> play() async {
    playing = true;
    _playingCtrl.add(true);
  }

  @override
  Future<void> pause() async {
    playing = false;
    _playingCtrl.add(false);
  }

  @override
  Future<void> playOrPause() => playing ? pause() : play();
  @override
  Future<void> setPlaying(bool next) => next ? play() : pause();
  @override
  Future<void> seek(Duration to) async {
    _position = to;
    _posCtrl.add(to);
  }

  @override
  Future<RelativeSeekOutcome> seekRelative(Duration delta) async {
    await seek(_position + delta);
    return RelativeSeekOutcome.applied;
  }

  @override
  Future<void> seekPaused(Duration to) async {}
  @override
  Future<void> stepFrame(int direction) async {}
  @override
  Future<void> jumpChapter(int direction) async {}
  @override
  Future<void> setRate(double rate) async {}
  @override
  Future<void> setVolume(int percent) async {}
  @override
  Future<void> setMuted(bool muted) async {}
  @override
  Future<void> setLoopFile(bool enabled) async {}
  @override
  Future<void> setAbLoop(VideoAbLoop? range) async {}
  @override
  Future<void> setFilter(VideoFilterState filter) async {}
  @override
  Future<void> setSubtitleStyle(VideoSubtitleStyle style) async {}
  @override
  Future<void> setSubtitleDelay(Duration delay) async {}
  @override
  Future<void> selectSubtitleTrack(String? id) async {}
  @override
  Future<void> selectAudioTrack(String? id) async {}
  @override
  Future<void> addSubtitleFile(String path) async {}
  @override
  Future<void> setVideoEnabled(bool enabled) async {}
  @override
  Future<String?> screenshot(String path) async => path;
  @override
  Future<double> avDriftMs() async => 0.0;
}

class _VerifyBackend implements MediaPlayerBackend {
  final transport = _VerifyTransport();

  @override
  String get backendId => 'rossi.test';
  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities();
  @override
  VideoTransport createTransport() => transport;
}

void main() {
  setUpAll(_loadFonts);

  for (final reduced in [false, true]) {
    testWidgets(
      'compact reader controls outside video, reduceMotion=$reduced',
      (tester) async {
        SharedPreferences.setMockInitialValues({});
        final slot = ReaderVideoControlsSlot();
        addTearDown(slot.dispose);
        final backend = _VerifyBackend();
        const source = 'https://example.invalid/compact.mp4';
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: ReaderVideoControlsScope(
                enabled: true,
                slot: slot,
                onToggleControls: () {},
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    VideoPageSurface(
                      target: VideoPageTarget(
                        sourcePath: source,
                        entryName: 'compact.mp4',
                        pageIndex: 0,
                        progressKey: 'glow-compact',
                        resolveDirectPath: () async => source,
                        readBytes: () async => null,
                      ),
                      labels: VideoLabels.zh,
                      settings: VideoPageSettings(
                        autoplay: false,
                        reduceMotion: reduced,
                      ),
                      backend: backend,
                      compactControls: true,
                      animateWave: false,
                      enableFramePreview: false,
                    ),
                    Align(
                      alignment: Alignment.bottomCenter,
                      child: ValueListenableBuilder<ReaderVideoControls?>(
                        valueListenable: slot,
                        builder: (_, controls, _) =>
                            controls?.builder(true, true) ??
                            const SizedBox.shrink(),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 350));
        final button = find.byTooltip(VideoLabels.zh.play);
        final center = tester.getCenter(button);
        final layer = tester.widget<VenireActionGlowLayer>(
          find.byType(VenireActionGlowLayer),
        );
        final signal = layer.signal!;
        expect(layer.enabled, !reduced);
        final press = await tester.startGesture(center);
        await tester.pump();
        expect(signal.playHeld.value, !reduced);
        await press.up();
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 100));
        expect(backend.transport.playing, isTrue);
        expect(signal.playHeld.value, isFalse);
        expect(
          signal.tapDots.value?.boundsRoot.center,
          reduced ? null : center,
        );
        expect(signal.lastTap, isNull);
        final bar = find.byKey(const ValueKey('video-progress-bar'));
        final drag = await tester.startGesture(tester.getCenter(bar));
        await drag.moveBy(const Offset(40, 0));
        await tester.pump();
        expect(
          signal.glowHold.value?.kind,
          reduced ? null : VenireGlowHoldKind.scrub,
        );
        await drag.up();
        await tester.pump();
        expect(signal.glowHold.value, isNull);
        expect(signal.glowFires.value, reduced ? 0 : 1);
        expect(signal.pendingGlows, isEmpty);
        // Focus the video surface before testing its three tap regions.
        final surface = tester.getRect(find.byType(VideoPageSurface));
        final centerTap = surface.center + const Offset(10, -30);
        await tester.tapAt(centerTap);
        await tester.pump();
        for (final fraction in [0.1, 0.9]) {
          final before = signal.glowFires.value;
          final position = backend.transport.position;
          await tester.tapAt(
            Offset(surface.left + surface.width * fraction, centerTap.dy),
          );
          await tester.pump();
          expect(backend.transport.position, isNot(position));
          expect(signal.glowFires.value, before + (reduced ? 0 : 1));
        }
        final playing = backend.transport.playing;
        await tester.tapAt(centerTap);
        await tester.pump();
        expect(backend.transport.playing, !playing);
        expect(
          signal.tapDots.value?.boundsRoot.center,
          reduced ? null : centerTap,
        );
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pump(const Duration(seconds: 3));
      },
    );
  }

  testWidgets(
    'shell reduceMotion suppresses effects while actions still work',
    (tester) async {
      final controller = ReaderVideoController(
        host: _NoopHost(),
        progressKey: 'reduce-motion',
      );
      final transport = _VerifyTransport();
      await controller.attach(transport);
      addTearDown(transport.close);
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: VenireMediaPlayerShell(
            reduceMotion: true,
            animateWave: false,
            controller: controller,
            labels: VideoLabels.zh,
            stageBuilder: (_) => const SizedBox.expand(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final play = find.byTooltip(VideoLabels.zh.play);
      expect(tester.element(play).venireActionGlow, isNull);
      await tester.tap(play);
      await tester.pumpAndSettle();
      expect(controller.snapshot.playing, isTrue);
      await tester.tap(find.byKey(const ValueKey('video-pin-controls')));
      await tester.pumpAndSettle();
      final layer = tester.widget<VenireActionGlowLayer>(
        find.byType(VenireActionGlowLayer),
      );
      expect(layer.signal!.glowFires.value, 0);
      expect(layer.signal!.tapDots.value, isNull);
    },
  );

  for (final brightness in [Brightness.dark, Brightness.light]) {
    final suffix = brightness == Brightness.dark ? 'dark' : 'light';

    testWidgets('共享播放器播放/暂停光效与点阵环视觉验证 ($suffix)', (tester) async {
      tester.view.physicalSize = const Size(960, 620);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final controller = ReaderVideoController(
        host: _NoopHost(),
        progressKey: 'action-glow-verify-$suffix',
        playlist: const <MediaPlaylistItem>[
          MediaPlaylistItem(
            id: 'track-1',
            title: 'Venire 共享播放器 · Yoin 1:1 响应光效验证',
            source: '/tmp/demo.mp4',
          ),
          MediaPlaylistItem(
            id: 'track-2',
            title: '第二项媒体',
            source: '/tmp/demo2.mp4',
          ),
        ],
        currentPlaylistIndex: 0,
      );
      final transport = _VerifyTransport();
      await controller.attach(transport);
      addTearDown(() async {
        await transport.close();
      });
      addTearDown(controller.dispose);
      final theme = _buildTheme(brightness);
      var screenshots = 0;

      await tester.pumpWidget(
        MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: theme,
          home: VenireMotionScope(
            tier: VenireMotionTier.rich,
            child: VenireMediaPlayerShell(
              controller: controller,
              labels: VideoLabels.zh,
              animateWave: false,
              onScreenshot: () async {
                screenshots++;
              },
              stageBuilder: (context) => Padding(
                padding: const EdgeInsets.all(20),
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(24),
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: brightness == Brightness.dark
                          ? [const Color(0xFF1A2229), const Color(0xFF0E1318)]
                          : [
                              theme.colorScheme.surfaceContainerHigh,
                              theme.colorScheme.surfaceContainerLow,
                            ],
                    ),
                  ),
                  child: Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.play_circle_filled_rounded,
                          size: 64,
                          color: theme.colorScheme.primary,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          '点击播放/暂停触发双圈扩散与六角点阵波纹',
                          style: theme.textTheme.titleMedium?.copyWith(
                            color: theme.colorScheme.onSurface,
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
        ),
      );
      await tester.pumpAndSettle();

      // Trigger play -> fires tap dots + dual expanding rings.
      final playButton = find.byTooltip(VideoLabels.zh.play);
      expect(playButton, findsOneWidget);
      final signal = tester.element(playButton).venireActionGlow!;
      final buttonRect = tester.getRect(playButton);
      await tester.tap(playButton);
      expect(signal.tapDots.value?.boundsRoot, buttonRect);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 320));
      expect(controller.snapshot.playing, isTrue);

      // Only the macOS reference font can reproduce the full player golden.
      Future<void> checkFrame(String name) async {
        if (cjkFile.existsSync()) {
          await expectLater(
            find.byType(MaterialApp),
            matchesGoldenFile(
              '../../../../docs/parity/screenshots/action_glow/media_player_${name}_glow_$suffix.png',
            ),
          );
        }
      }

      await checkFrame('play_pause');
      await tester.pump(const Duration(milliseconds: 2200));
      await tester.pump(const Duration(milliseconds: 100));
      expect(tester.binding.hasScheduledFrame, isFalse);
      final previousTap = signal.tapDots.value;
      await tester.tap(find.byTooltip(VideoLabels.zh.pause));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 640));
      expect(controller.snapshot.playing, isFalse);
      expect(signal.tapDots.value, isNot(same(previousTap)));
      expect(signal.lastTap, isNull);
      await checkFrame('pause');
      await tester.pumpAndSettle();
      for (final (label, lean) in [
        (VideoLabels.zh.backward, -1),
        (VideoLabels.zh.forward, 1),
      ]) {
        final button = find.byTooltip(label);
        final before = signal.glowFires.value;
        await tester.tap(button);
        expect(signal.tapDots.value?.lean, lean);
        expect(signal.tapDots.value?.boundsRoot, tester.getRect(button));
        expect(signal.glowFires.value, before + 1);
        await tester.pumpAndSettle();
      }
      final beforePin = signal.glowFires.value;
      await tester.tap(find.byKey(const ValueKey('video-pin-controls')));
      await tester.pumpAndSettle();
      expect(signal.glowFires.value, beforePin + 1);
      final previousLoop = controller.snapshot.loopMode;
      final loopLabel = switch (previousLoop) {
        ReaderVideoLoopMode.list => VideoLabels.zh.loop,
        ReaderVideoLoopMode.single => VideoLabels.zh.loopSingle,
        ReaderVideoLoopMode.none => VideoLabels.zh.loopOff,
      };
      for (final label in [loopLabel, VideoLabels.zh.screenshot]) {
        await tester.tap(find.byTooltip(VideoLabels.zh.more));
        await tester.pumpAndSettle();
        final before = signal.glowFires.value;
        await tester.tap(find.text(label));
        await tester.pumpAndSettle();
        expect(signal.glowFires.value, before + 1);
      }
      expect(controller.snapshot.loopMode, isNot(previousLoop));
      expect(screenshots, 1);
      expect(tester.binding.hasScheduledFrame, isFalse);
      expect(tester.takeException(), isNull);
    });
  }
}
