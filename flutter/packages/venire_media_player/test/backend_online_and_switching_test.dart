import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_media_player/venire_media_player.dart';

class _TestHost implements ReaderVideoHost {
  final List<VideoPlaybackProgress> updates = <VideoPlaybackProgress>[];

  @override
  void onVideoListEnded() {}

  @override
  void onVideoProgress(VideoPlaybackProgress progress) => updates.add(progress);
}

class _FailingTransport implements VideoTransport {
  _FailingTransport({this.failure = 'Access denied (HTTP 403)'});

  final String failure;
  final _phaseCtrl = StreamController<VideoEnginePhase>.broadcast();
  final _bufferingCtrl = StreamController<bool>.broadcast();
  bool isClosed = false;
  int openCount = 0;

  @override
  Stream<bool> get playingStream => const Stream<bool>.empty();
  @override
  Stream<Duration> get positionStream => const Stream<Duration>.empty();
  @override
  Stream<Duration> get durationStream => const Stream<Duration>.empty();
  @override
  Stream<bool> get completedStream => const Stream<bool>.empty();
  @override
  Stream<VideoEnginePhase> get phaseStream => _phaseCtrl.stream;
  @override
  Stream<bool> get bufferingStream => _bufferingCtrl.stream;
  @override
  VideoMetadata get metadata => VideoMetadata.unknown;
  @override
  Duration get position => Duration.zero;
  @override
  Duration get duration => Duration.zero;
  @override
  Duration get bufferedPosition => Duration.zero;
  @override
  bool get isPlaying => false;
  @override
  bool get isBuffering => false;
  @override
  bool get isSeeking => false;
  @override
  String? get failureReason => failure;
  @override
  List<VideoMediaTrack> get subtitleTracks => const <VideoMediaTrack>[];
  @override
  List<VideoMediaTrack> get audioTracks => const <VideoMediaTrack>[];

  @override
  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  }) async {
    openCount++;
    _phaseCtrl.add(VideoEnginePhase.failed);
  }

  @override
  Future<void> close() async {
    isClosed = true;
    await _phaseCtrl.close();
    await _bufferingCtrl.close();
  }

  @override
  Future<void> play() async {}
  @override
  Future<void> pause() async {}
  @override
  Future<void> playOrPause() async {}
  @override
  Future<void> setPlaying(bool playing) async {}
  @override
  Future<void> seek(Duration to) async {}
  @override
  Future<RelativeSeekOutcome> seekRelative(Duration delta) async =>
      RelativeSeekOutcome.noMedia;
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
  Future<String?> screenshot(String path) async => null;
  @override
  Future<double> avDriftMs() async => 0;
}

class _StubBackend implements MediaPlayerBackend {
  const _StubBackend(this.backendId, this._create);

  @override
  final String backendId;
  final VideoTransport Function() _create;

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities();

  @override
  VideoTransport createTransport() => _create();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Backend resolution & error classification', () {
    test('resolveMediaPlayerBackend maps all three MediaPlayerBackendKind values', () {
      final rossi = resolveMediaPlayerBackend(
        kind: MediaPlayerBackendKind.rossi,
      );
      final fushi = resolveMediaPlayerBackend(
        kind: MediaPlayerBackendKind.fushi,
      );
      final webview = resolveMediaPlayerBackend(
        kind: MediaPlayerBackendKind.webview,
      );
      expect(rossi.backendId, 'rossi.mpv');
      expect(fushi.backendId, 'fushi.video_player');
      expect(webview.backendId, 'webview.html5');
      expect(webview, isA<WebViewMediaPlayerBackend>());
    });

    test('classifyMpvNetworkFailure classifies 403, 404, 401, timeout, and network errors', () {
      expect(
        classifyMpvNetworkFailure('HTTP error 403 Forbidden'),
        contains('403'),
      );
      expect(
        classifyMpvNetworkFailure('HTTP error 404 Not Found'),
        contains('404'),
      );
      expect(
        classifyMpvNetworkFailure('HTTP error 401 Unauthorized'),
        contains('401'),
      );
      expect(
        classifyMpvNetworkFailure('Connection timed out'),
        contains('timed out'),
      );
      expect(
        classifyMpvNetworkFailure('Connection refused'),
        contains('refused'),
      );
      expect(isFatalMpvHttpStatus('HTTP error 403 Forbidden'), isTrue);
      expect(isFatalMpvHttpStatus('HTTP error 404 Not Found'), isTrue);
      expect(isFatalMpvHttpStatus('opening stream'), isFalse);
      expect(isMpvNetworkUri('https://example.com/a.mp4'), isTrue);
      expect(isMpvNetworkUri('file:///tmp/a.mp4'), isFalse);
    });
  });

  group('WebViewVideoTransport & ReaderVideoController integration', () {
    test('bridges JS events, controls, buffering, progress save, and port release', () async {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      server.listen((req) async {
        req.response
          ..headers.contentType = ContentType('video', 'mp4')
          ..write('0123456789');
        await req.response.close();
      });

      final transport = WebViewVideoTransport(
        startupTimeout: const Duration(seconds: 5),
      );
      final scripts = <String>[];
      final host = _TestHost();
      final controller = ReaderVideoController(
        host: host,
        progressKey: 'wv-progress-1',
        transport: transport,
        backendId: 'webview.html5',
      );
      addTearDown(() async {
        controller.dispose();
        await transport.close();
      });

      await controller.attach(transport);
      await transport.open(
        'http://127.0.0.1:${server.port}/clip.mp4',
        options: const VideoOpenOptions(
          autoplay: true,
          resumeAt: Duration(seconds: 12),
          volume: 75,
          rate: 1.25,
          headers: {'Referer': 'https://cdn.example/'},
        ),
      );
      final pageUri = transport.pageUriListenable.value;
      expect(pageUri, isNotNull);

      transport.attachBridge((script) async => scripts.add(script));

      // Simulate HTML5 <video> loadedmetadata + playing + buffering + timeupdate.
      transport.handleJsEvent({
        'type': 'loadedmetadata',
        'playing': false,
        'currentTime': 0,
        'duration': 120.0,
        'bufferedEnd': 30.0,
        'buffering': false,
        'ended': false,
        'width': 1920,
        'height': 1080,
      });
      await pumpEventQueue();
      expect(controller.snapshot.phase, VideoEnginePhase.ready);
      expect(controller.snapshot.duration, const Duration(seconds: 120));
      expect(controller.snapshot.bufferedPosition, const Duration(seconds: 30));
      expect(scripts.any((s) => s.contains('setVolume(0.750)')), isTrue);
      expect(scripts.any((s) => s.contains('setRate(1.250)')), isTrue);
      expect(scripts.any((s) => s.contains('seek(12.000)')), isTrue);
      expect(scripts.any((s) => s.contains('play()')), isTrue);

      transport.handleJsEvent({
        'type': 'waiting',
        'playing': true,
        'currentTime': 12.5,
        'duration': 120.0,
        'bufferedEnd': 35.0,
        'buffering': true,
        'ended': false,
      });
      await pumpEventQueue();
      expect(controller.snapshot.buffering, isTrue);

      transport.handleJsEvent({
        'type': 'playing',
        'playing': true,
        'currentTime': 25.0,
        'duration': 120.0,
        'bufferedEnd': 60.0,
        'buffering': false,
        'ended': false,
      });
      await pumpEventQueue();
      expect(controller.snapshot.buffering, isFalse);
      expect(controller.snapshot.playing, isTrue);
      expect(controller.snapshot.currentTime, const Duration(seconds: 25));

      await controller.setPlaybackRate(1.5);
      await controller.toggleMute();
      await controller.seek(const Duration(seconds: 40));
      expect(scripts.any((s) => s.contains('setRate(1.500)')), isTrue);
      expect(scripts.any((s) => s.contains('setMuted(true)')), isTrue);
      expect(scripts.any((s) => s.contains('seek(40.000)')), isTrue);

      controller.flushProgress();
      expect(host.updates, isNotEmpty);
      expect(host.updates.last.position, const Duration(seconds: 40));

      await transport.close();
      expect(scripts.any((s) => s.contains('dispose()')), isTrue);
      await expectLater(
        Socket.connect(pageUri!.host, pageUri.port),
        throwsA(isA<SocketException>()),
      );
    });

    test('surfaces startup timeout cleanly as VideoEnginePhase.failed', () async {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      final transport = WebViewVideoTransport(
        startupTimeout: const Duration(milliseconds: 60),
      );
      addTearDown(transport.close);
      final phases = <VideoEnginePhase>[];
      final sub = transport.phaseStream.listen(phases.add);
      addTearDown(sub.cancel);

      await transport.open('http://127.0.0.1:${server.port}/slow.mp4');
      await Future<void>.delayed(const Duration(milliseconds: 120));
      expect(phases, contains(VideoEnginePhase.failed));
      expect(transport.failureReason, contains('Timed out'));
    });
  });

  group('FushiHostVideoTransport exception isolation', () {
    test('catches port open/play/seek errors without throwing uncaught exceptions', () async {
      final notifier = ChangeNotifier();
      addTearDown(notifier.dispose);
      final port = FushiVideoControllerPort(
        listenable: notifier,
        readIsPlaying: () => false,
        readPositionMs: () => 0,
        readDurationMs: () => 0,
        readSpeed: () => 1.0,
        readSubtitleDelayMs: () => 0,
        onOpen: (_, {resumeAt, autoplay = true, hardwareDecode = true, deinterlace = false, headers = const {}}) async {
          throw StateError('HTTP 403 Forbidden from upstream');
        },
        onClose: () async {},
        onPlay: () async => throw StateError('play boom'),
        onPause: () async {},
        onSeekMs: (_) async => throw StateError('seek boom'),
      );
      final transport = FushiHostVideoTransport(port);
      addTearDown(transport.close);
      final phases = <VideoEnginePhase>[];
      final sub = transport.phaseStream.listen(phases.add);
      addTearDown(sub.cancel);

      await transport.open('https://example.invalid/gated.mp4');
      await pumpEventQueue();
      expect(phases, contains(VideoEnginePhase.failed));
      expect(transport.failureReason, contains('403'));
      await expectLater(transport.play(), completes);
      await expectLater(transport.seek(const Duration(seconds: 5)), completes);
    });
  });

  group('VideoPageSurface failure fallback & retry', () {
    testWidgets(
      'displays error detail, retries cleanly, and offers WebView fallback',
      (tester) async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        final created = <_FailingTransport>[];
        MediaPlayerBackendKind? switchedTo;
        final backend = _StubBackend('rossi.failing', () {
          final t = _FailingTransport(failure: 'Access denied (HTTP 403)');
          created.add(t);
          return t;
        });

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: VideoPageTarget(
                  sourcePath: 'https://example.invalid/protected.mp4',
                  entryName: 'protected.mp4',
                  pageIndex: 0,
                  progressKey: 'fail-fallback-test',
                  resolveDirectPath: () async =>
                      'https://example.invalid/protected.mp4',
                  readBytes: () async => null,
                ),
                backend: backend,
                settings: const VideoPageSettings(
                  autoplay: false,
                  playerBackend: MediaPlayerBackendKind.rossi,
                ),
                onBackendChanged: (next) => switchedTo = next,
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();

        expect(find.byKey(const ValueKey('video-error-detail')), findsOneWidget);
        expect(find.text('Access denied (HTTP 403)'), findsOneWidget);
        expect(find.byKey(const ValueKey('video-retry-button')), findsOneWidget);
        expect(
          find.byKey(const ValueKey('video-fallback-webview-button')),
          findsOneWidget,
        );

        await tester.tap(find.byKey(const ValueKey('video-retry-button')));
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();
        expect(created, hasLength(2));
        expect(created.first.isClosed, isTrue);

        await tester.tap(
          find.byKey(const ValueKey('video-fallback-webview-button')),
        );
        await tester.pump();
        expect(switchedTo, MediaPlayerBackendKind.webview);

        await tester.pumpWidget(const SizedBox.shrink());
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
        await tester.pump();
      },
    );
  });
}
