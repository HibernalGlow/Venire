import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_media_player/venire_media_player.dart';

class _BoundaryTransport implements VideoTransport {
  _BoundaryTransport({this.shouldFailOnOpen = false, this.failure});

  final bool shouldFailOnOpen;
  final String? failure;
  bool isClosed = false;
  int openCount = 0;
  final List<({String uri, VideoOpenOptions options})> openHistory =
      <({String uri, VideoOpenOptions options})>[];

  final _phaseCtrl = StreamController<VideoEnginePhase>.broadcast();
  final _posCtrl = StreamController<Duration>.broadcast();

  @override
  Stream<bool> get playingStream => const Stream<bool>.empty();
  @override
  Stream<Duration> get positionStream => _posCtrl.stream;
  @override
  Stream<Duration> get durationStream => const Stream<Duration>.empty();
  @override
  Stream<bool> get completedStream => const Stream<bool>.empty();
  @override
  Stream<VideoEnginePhase> get phaseStream => _phaseCtrl.stream;
  @override
  Stream<bool> get bufferingStream => const Stream<bool>.empty();

  @override
  VideoMetadata get metadata =>
      const VideoMetadata(duration: Duration(minutes: 1));
  @override
  Duration get position => Duration.zero;
  @override
  Duration get duration => const Duration(minutes: 1);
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
    openHistory.add((uri: uri, options: options));
    if (shouldFailOnOpen) {
      _phaseCtrl.add(VideoEnginePhase.failed);
      return;
    }
    _phaseCtrl.add(VideoEnginePhase.ready);
  }

  @override
  Future<void> close() async {
    if (isClosed) return;
    isClosed = true;
    await _phaseCtrl.close();
    await _posCtrl.close();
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
  Future<double> avDriftMs() async => 0.0;
}

class _BoundaryBackend implements MediaPlayerBackend {
  const _BoundaryBackend(this.backendId, this._factory);

  @override
  final String backendId;
  final VideoTransport Function() _factory;

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities();

  @override
  VideoTransport createTransport() => _factory();
}

void main() {
  testWidgets(
    'rejects resolveDirectPath blob:, DRM mimeType, and MSE untransferableReason cleanly',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      var transportBuilds = 0;
      final backend = _BoundaryBackend('rossi.probe', () {
        transportBuilds++;
        return _BoundaryTransport();
      });

      Future<void> pumpTarget(VideoPageTarget target) async {
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: target,
                backend: backend,
                onBackendChanged: (_) {},
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();
      }

      await pumpTarget(
        VideoPageTarget(
          sourcePath: 'FushiBrowser',
          entryName: 'stream',
          pageIndex: 0,
          progressKey: 'direct-blob',
          resolveDirectPath: () async => 'blob:https://site.example/99',
          readBytes: () async => null,
        ),
      );
      expect(transportBuilds, 0);
      expect(
        find.text('Browser blob video cannot be handed off'),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('video-fallback-webview-button')),
        findsNothing,
      );

      await pumpTarget(
        VideoPageTarget(
          sourcePath: 'https://cdn.example/master.m3u8',
          entryName: 'master.m3u8',
          pageIndex: 0,
          progressKey: 'drm-mime',
          mimeType: 'application/vnd.apple.fps',
          resolveDirectPath: () async => 'https://cdn.example/master.m3u8',
          readBytes: () async => null,
        ),
      );
      expect(transportBuilds, 0);
      expect(
        find.text('DRM-protected video cannot be handed off'),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('video-fallback-webview-button')),
        findsNothing,
      );

      await pumpTarget(
        VideoPageTarget(
          sourcePath: 'https://player.example/watch',
          entryName: 'watch',
          pageIndex: 0,
          progressKey: 'mse-explicit',
          untransferableReason: 'MSE stream has no direct media URL',
          resolveDirectPath: () async => null,
          readBytes: () async => null,
        ),
      );
      expect(transportBuilds, 0);
      expect(
        find.text('MSE stream has no direct media URL'),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('video-fallback-webview-button')),
        findsNothing,
      );

      await tester.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets(
    'cross-backend Fushi handoff survives source disposal and switches back to Rossi cleanly',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      const url = 'https://cdn.example.invalid/live.m3u8';
      final portState = ChangeNotifier();
      addTearDown(portState.dispose);
      var fushiOpens = 0;
      var fushiCloses = 0;
      final fushiBackend = FushiHostMediaAdapter(
        portFactory: () => FushiVideoControllerPort(
          listenable: portState,
          readIsPlaying: () => false,
          readPositionMs: () => 5000,
          readDurationMs: () => 45000,
          readSpeed: () => 1.0,
          readSubtitleDelayMs: () => 0,
          onOpen:
              (
                _, {
                resumeAt,
                autoplay = true,
                hardwareDecode = true,
                deinterlace = false,
                headers = const {},
              }) async {
                fushiOpens++;
              },
          onClose: () async => fushiCloses++,
          onPlay: () async {},
          onPause: () async {},
          onSeekMs: (_) async {},
        ),
      );

      // 1. Source surface plays using Fushi backend with placeholder sourcePath.
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              key: const ValueKey('source-fushi'),
              target: VideoPageTarget(
                sourcePath: 'FushiBrowser',
                entryName: 'live.m3u8',
                pageIndex: 0,
                progressKey: 'source-fushi-k',
                resolveDirectPath: () async => url,
                readBytes: () async => null,
              ),
              backend: fushiBackend,
              settings: const VideoPageSettings(
                autoplay: false,
                playerBackend: MediaPlayerBackendKind.fushi,
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 40)),
      );
      await tester.pump();

      expect(fushiOpens, 1);
      expect(ActiveVideoScope.instance.mediaIdentity, url);

      // 2. Export session and dispose source surface BEFORE Reader mounts.
      final handoff = ActiveVideoScope.instance.export()!;
      expect(handoff.mediaIdentity, url);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 30)),
      );
      await tester.pump();
      expect(fushiCloses, 0);

      // 3. Mount Reader surface with default Rossi preference + handoff.
      final rossiTransports = <_BoundaryTransport>[];
      MediaPlayerBackendKind? callbackKind;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              key: const ValueKey('reader-rossi'),
              target: VideoPageTarget(
                sourcePath: url,
                entryName: 'live.m3u8',
                pageIndex: 0,
                progressKey: 'reader-rossi-k',
                resolveDirectPath: () async => url,
                readBytes: () async => null,
              ),
              playbackHandoff: handoff,
              backend: _BoundaryBackend('rossi.probe', () {
                final t = _BoundaryTransport();
                rossiTransports.add(t);
                return t;
              }),
              settings: const VideoPageSettings(
                autoplay: false,
                controlsPinned: true,
                playerBackend: MediaPlayerBackendKind.rossi,
              ),
              onBackendChanged: (k) => callbackKind = k,
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 40)),
      );
      await tester.pump();

      // Preserves Fushi transport and shows Fushi pill without opening Rossi.
      expect(fushiOpens, 1);
      expect(fushiCloses, 0);
      expect(rossiTransports, isEmpty);
      expect(find.text('Fushi'), findsOneWidget);
      expect(find.byTooltip('Switch to WebView'), findsOneWidget);

      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 30)),
      );
      await tester.pump(const Duration(seconds: 3));
      expect(fushiCloses, 1);
      expect(callbackKind, isNull);
    },
  );

  testWidgets(
    'failed native HLS playback offers WebView fallback and switches cleanly',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final nativeTransports = <_BoundaryTransport>[];
      const hlsUrl = 'https://cdn.example.invalid/stream/index.m3u8';
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              target: VideoPageTarget(
                sourcePath: hlsUrl,
                entryName: 'index.m3u8',
                pageIndex: 0,
                progressKey: 'hls-webview-fallback',
                resolveDirectPath: () async => hlsUrl,
                readBytes: () async => null,
              ),
              backend: _BoundaryBackend('rossi.failing', () {
                final t = _BoundaryTransport(
                  shouldFailOnOpen: true,
                  failure: 'HTTP 403 Forbidden',
                );
                nativeTransports.add(t);
                return t;
              }),
              settings: const VideoPageSettings(autoplay: false),
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 40)),
      );
      await tester.pump();

      expect(find.text('HTTP 403 Forbidden'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('video-fallback-webview-button')),
        findsOneWidget,
      );

      await tester.tap(
        find.byKey(const ValueKey('video-fallback-webview-button')),
      );
      await tester.pump();
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 40)),
      );
      await tester.pump();

      expect(nativeTransports.single.isClosed, isTrue);
      expect(find.byType(WebViewVideoSurface), findsOneWidget);
      expect(find.text('WebView'), findsOneWidget);

      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 30)),
      );
      await tester.pump(const Duration(seconds: 3));
    },
    variant: const TargetPlatformVariant({TargetPlatform.linux}),
  );

  testWidgets(
    'post-open DRM or MSE failure shows reason and hides WebView fallback',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      const hlsUrl = 'https://cdn.example.invalid/protected/master.m3u8';
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              target: VideoPageTarget(
                sourcePath: hlsUrl,
                entryName: 'master.m3u8',
                pageIndex: 0,
                progressKey: 'post-open-drm',
                resolveDirectPath: () async => hlsUrl,
                readBytes: () async => null,
              ),
              backend: _BoundaryBackend(
                'rossi.drm',
                () => _BoundaryTransport(
                  shouldFailOnOpen: true,
                  failure: 'DRM-protected HLS stream cannot be played or handed off',
                ),
              ),
              onBackendChanged: (_) {},
              settings: const VideoPageSettings(autoplay: false),
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 30)),
      );
      await tester.pump();

      expect(
        find.text('DRM-protected HLS stream cannot be played or handed off'),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('video-fallback-webview-button')),
        findsNothing,
      );

      await tester.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets(
    'mixed-origin resolveHeaders isolates per-URL Cookie and ReaderSessionDelegate.onReaderClosed releases memory',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final creds = WebMediaSessionCredentials();
      const urlA = 'https://origin-a.example.invalid/videoA.mp4';
      const urlB = 'https://cdn-b.example.invalid/videoB.mp4';

      creds.setForUrl(
        urlA,
        userAgent: 'Fushi/3.0',
        referer: 'https://origin-a.example.invalid/post/1',
        cookie: 'token=only-for-a',
        cookieDomain: 'origin-a.example.invalid',
      );
      creds.setForUrl(
        urlB,
        userAgent: 'Fushi/3.0',
        referer: 'https://page.example.invalid/list',
      );

      final delegate = ReaderSessionDelegate(
        onReaderClosed: creds.bindToReaderClose(),
      );

      final opened = <_BoundaryTransport>[];
      final backend = _BoundaryBackend('rossi.per_url', () {
        final t = _BoundaryTransport();
        opened.add(t);
        return t;
      });

      const collectionHeaders = <String, String>{
        'Referer': 'https://page.example.invalid/list',
        'Cookie': 'stale-collection=must-not-leak',
      };

      Future<void> pumpVideo(String url, String key) async {
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: VideoPageTarget(
                  sourcePath: url,
                  entryName: '$key.mp4',
                  pageIndex: 0,
                  progressKey: key,
                  headers: collectionHeaders,
                  allowCollectionCookies: false,
                  resolveHeaders: creds.resolveForUrl,
                  resolveDirectPath: () async => url,
                  readBytes: () async => null,
                ),
                backend: backend,
                settings: const VideoPageSettings(autoplay: false),
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();
      }

      // Video A receives only its own domain-scoped Cookie + UA + Referer.
      await pumpVideo(urlA, 'mixed-a');
      expect(opened.single.openHistory.single.options.headers, <String, String>{
        'Referer': 'https://origin-a.example.invalid/post/1',
        'User-Agent': 'Fushi/3.0',
        'Cookie': 'token=only-for-a',
      });
      final controllerA = ActiveVideoScope.instance.controller!;
      expect(controllerA.handoffHeaders?['Cookie'], 'token=only-for-a');

      // Video B never receives collection Cookie OR origin-a Cookie.
      await pumpVideo(urlB, 'mixed-b');
      expect(opened, hasLength(2));
      expect(opened.last.openHistory.single.options.headers, <String, String>{
        'Referer': 'https://page.example.invalid/list',
        'User-Agent': 'Fushi/3.0',
      });
      expect(
        opened.last.openHistory.single.options.headers.containsKey('Cookie'),
        isFalse,
      );

      // Reader closes -> ReaderSessionDelegate.onReaderClosed releases memory.
      await delegate.onReaderClosed?.call();
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 30)),
      );
      await tester.pump(const Duration(seconds: 3));

      expect(creds.isEmpty, isTrue);
      expect(creds.resolveForUrl(urlA), isEmpty);
      expect(controllerA.handoffHeaders, isNull);
      expect(opened.every((t) => t.isClosed), isTrue);

      final prefs = await SharedPreferences.getInstance();
      final dumped = <String>[
        for (final k in prefs.getKeys()) '$k=${prefs.get(k)}',
      ].join('\n');
      expect(dumped, isNot(contains('only-for-a')));
      expect(dumped, isNot(contains('must-not-leak')));
      expect(dumped, isNot(contains('Fushi/3.0')));
    },
  );
}
