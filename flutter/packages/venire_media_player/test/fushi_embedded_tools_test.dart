import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_media_player/i18n/strings.g.dart';
import 'package:venire_media_player/venire_media_player.dart';

void main() {
  testWidgets(
    'Fushi long press, timeline return, and subtitle copy use the active port',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      final state = ChangeNotifier();
      addTearDown(state.dispose);
      final rates = <double>[];
      final seeks = <int>[];
      String? clipboard;
      final messenger = tester.binding.defaultBinaryMessenger;
      messenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
        if (call.method == 'Clipboard.setData') {
          clipboard = (call.arguments as Map)['text'] as String;
        }
        return null;
      });
      addTearDown(
        () => messenger.setMockMethodCallHandler(SystemChannels.platform, null),
      );

      var playing = true;
      var at = 5000;
      final backend = FushiHostMediaAdapter(
        portFactory: () => FushiVideoControllerPort(
          listenable: state,
          readIsPlaying: () => playing,
          readPositionMs: () => at,
          readDurationMs: () => 60000,
          readSpeed: () => rates.lastOrNull ?? 1,
          readSubtitleDelayMs: () => 0,
          readPrimarySubtitleText: () => 'Original subtitle',
          onOpen:
              (
                _, {
                resumeAt,
                autoplay = true,
                hardwareDecode = true,
                deinterlace = false,
                headers = const {},
              }) async {
                playing = autoplay;
                state.notifyListeners();
              },
          onClose: () async {},
          onPlay: () async {
            playing = true;
            state.notifyListeners();
          },
          onPause: () async {
            playing = false;
            state.notifyListeners();
          },
          onSeekMs: (ms) async {
            at = ms;
            seeks.add(ms);
            state.notifyListeners();
          },
          onSetSpeed: (value) async => rates.add(value),
        ),
      );
      const url = 'https://example.invalid/video.mp4';
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              backend: backend,
              settings: const VideoPageSettings(
                playerBackend: MediaPlayerBackendKind.fushi,
                controlsPinned: true,
                reduceMotion: true,
              ),
              target: VideoPageTarget(
                sourcePath: url,
                entryName: 'clip.mp4',
                pageIndex: 0,
                progressKey: 'fushi-interaction-test',
                resolveDirectPath: () async => url,
                readBytes: () async => null,
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final controller = ActiveVideoScope.instance.controller!;
      await controller.setPlaybackRate(1.5);
      final gesture = await tester.startGesture(const Offset(390, 170));
      await tester.pump(kLongPressTimeout + const Duration(milliseconds: 20));
      expect(rates.last, 2);
      expect(controller.backendHandoffSnapshot.playbackRate, 1.5);
      await gesture.moveBy(const Offset(100, 0));
      await tester.pump();
      expect(rates.last, 2.5);
      await gesture.cancel();
      await tester.pump();
      expect(rates.last, 1.5);

      final slider = tester.getRect(
        find.byKey(const ValueKey('video-progress-bar')),
      );
      await tester.tapAt(
        Offset(slider.left + slider.width * 0.75, slider.center.dy),
      );
      await tester.pumpAndSettle();
      expect(seeks.last, greaterThan(40000));
      final destination = seeks.last;
      final tools = find.byKey(const ValueKey('fushi-playback-tools'));
      final strings = AppLocale.enUs.translations;
      await tester.tap(tools);
      await tester.pumpAndSettle();
      await tester.tap(
        find.text(
          strings.fushiJumpBack(
            position: formatVideoTime(const Duration(seconds: 5)),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(seeks.last, 5000);
      await tester.tap(tools);
      await tester.pumpAndSettle();
      await tester.tap(
        find.text(
          strings.fushiJumpForward(
            position: formatVideoTime(Duration(milliseconds: destination)),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(seeks.last, destination);
      await tester.tap(tools);
      await tester.pumpAndSettle();
      await tester.tap(find.text(strings.fushiCopySubtitle));
      await tester.pumpAndSettle();
      expect(clipboard, 'Original subtitle');
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    },
  );

  test(
    'resolveMediaPlayerBackend forwards full FushiMpvProfile and resumeMode',
    () {
      const profile = FushiMpvProfile(
        hardwareDecode: false,
        deinterlace: true,
        audioPitchCorrection: false,
        deband: true,
        dither: true,
        enableAudioRecovery: false,
        enablePlayableEndFix: false,
      );
      final backend = resolveMediaPlayerBackend(
        kind: MediaPlayerBackendKind.fushi,
        fushiProfile: profile,
        resumeMode: MediaResumeMode.longVideos,
      );
      expect(backend, isA<FushiExtractedMediaBackend>());
      final extracted = backend as FushiExtractedMediaBackend;
      expect(extracted.resumeMode, MediaResumeMode.longVideos);
      expect(extracted.options.hardwareDecode, isFalse);
      expect(extracted.options.deinterlace, isTrue);
      expect(extracted.options.audioPitchCorrection, isFalse);
      expect(extracted.options.deband, isTrue);
      expect(extracted.options.dither, isTrue);
      expect(extracted.options.enableAudioRecovery, isFalse);
      expect(extracted.options.enablePlayableEndFix, isFalse);
    },
  );

  testWidgets(
    'VideoPageSurface exposes onControllerChanged, subtitle delay, jump marks and A/V drift',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      final state = ChangeNotifier();
      addTearDown(state.dispose);
      var at = 5000;
      var subDelayMs = 200;
      final backend = FushiHostMediaAdapter(
        portFactory: () => FushiVideoControllerPort(
          listenable: state,
          readIsPlaying: () => false,
          readPositionMs: () => at,
          readDurationMs: () => 60000,
          readSpeed: () => 1.0,
          readSubtitleDelayMs: () => subDelayMs,
          onOpen:
              (
                _, {
                resumeAt,
                autoplay = true,
                hardwareDecode = true,
                deinterlace = false,
                headers = const {},
              }) async {
                state.notifyListeners();
              },
          onClose: () async {},
          onPlay: () async {},
          onPause: () async {},
          onSeekMs: (ms) async {
            at = ms;
            state.notifyListeners();
          },
          onSetSubtitleDelayMs: (ms) async {
            subDelayMs = ms;
            state.notifyListeners();
          },
          onAvDriftMs: () async => 12.5,
        ),
      );
      ReaderVideoController? observed;
      const url = 'https://example.invalid/diag.mp4';
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              backend: backend,
              onControllerChanged: (c) => observed = c,
              settings: const VideoPageSettings(
                playerBackend: MediaPlayerBackendKind.fushi,
                controlsPinned: true,
                reduceMotion: true,
              ),
              target: VideoPageTarget(
                sourcePath: url,
                entryName: 'diag.mp4',
                pageIndex: 0,
                progressKey: 'fushi-diag-test',
                resolveDirectPath: () async => url,
                readBytes: () async => null,
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(observed, isNotNull);
      expect(observed!.subtitleDelay, const Duration(milliseconds: 200));
      await observed!.nudgeSubtitleDelay(const Duration(milliseconds: 100));
      expect(observed!.subtitleDelay, const Duration(milliseconds: 300));
      expect(subDelayMs, 300);
      expect(await observed!.readAvDriftMs(), 12.5);

      await observed!.jumpWithFushiHistory(const Duration(seconds: 45));
      await tester.pumpAndSettle();
      expect(observed!.fushiJumpBackCount, 1);
      expect(
        find.byKey(const ValueKey('fushi-jump-back-mark-5000')),
        findsOneWidget,
      );

      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
      expect(observed, isNull);
    },
  );
}
