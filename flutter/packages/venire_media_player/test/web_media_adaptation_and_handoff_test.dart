import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_media_player/venire_media_player.dart';

class _ProbeTransport implements VideoTransport {
  _ProbeTransport();

  bool _playing = false;
  Duration _position = Duration.zero;
  final Duration _duration = const Duration(minutes: 2);
  double _rate = 1.0;
  int _volume = 100;
  bool _muted = false;
  bool isClosed = false;
  int openCount = 0;
  int pauseCalls = 0;
  final List<({String uri, VideoOpenOptions options})> openHistory =
      <({String uri, VideoOpenOptions options})>[];

  final _playingCtrl = StreamController<bool>.broadcast();
  final _posCtrl = StreamController<Duration>.broadcast();
  final _durCtrl = StreamController<Duration>.broadcast();
  final _phaseCtrl = StreamController<VideoEnginePhase>.broadcast();
  final _bufferingCtrl = StreamController<bool>.broadcast();

  @override
  Stream<bool> get playingStream => _playingCtrl.stream;
  @override
  Stream<Duration> get positionStream => _posCtrl.stream;
  @override
  Stream<Duration> get durationStream => _durCtrl.stream;
  @override
  Stream<bool> get completedStream => const Stream<bool>.empty();
  @override
  Stream<VideoEnginePhase> get phaseStream => _phaseCtrl.stream;
  @override
  Stream<bool> get bufferingStream => _bufferingCtrl.stream;

  @override
  VideoMetadata get metadata =>
      VideoMetadata(duration: _duration, width: 1280, height: 720);
  @override
  Duration get position => _position;
  @override
  Duration get duration => _duration;
  @override
  Duration get bufferedPosition => Duration.zero;
  @override
  bool get isPlaying => _playing;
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
  }) async {
    openCount++;
    openHistory.add((uri: uri, options: options));
    _playing = options.autoplay;
    _rate = options.rate;
    _volume = options.volume;
    _muted = options.muted;
    if (options.resumeAt != null) _position = options.resumeAt!;
    _durCtrl.add(_duration);
    _posCtrl.add(_position);
    _playingCtrl.add(_playing);
    _phaseCtrl.add(VideoEnginePhase.ready);
  }

  @override
  Future<void> close() async {
    if (isClosed) return;
    isClosed = true;
    await _playingCtrl.close();
    await _posCtrl.close();
    await _durCtrl.close();
    await _phaseCtrl.close();
    await _bufferingCtrl.close();
  }

  @override
  Future<void> play() async {
    _playing = true;
    _playingCtrl.add(true);
  }

  @override
  Future<void> pause() async {
    pauseCalls++;
    _playing = false;
    _playingCtrl.add(false);
  }

  @override
  Future<void> playOrPause() => _playing ? pause() : play();
  @override
  Future<void> setPlaying(bool playing) => playing ? play() : pause();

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
  Future<void> seekPaused(Duration to) async {
    await pause();
    await seek(to);
  }

  @override
  Future<void> stepFrame(int direction) async {}
  @override
  Future<void> jumpChapter(int direction) async {}
  @override
  Future<void> setRate(double rate) async => _rate = rate;
  @override
  Future<void> setVolume(int percent) async => _volume = percent;
  @override
  Future<void> setMuted(bool muted) async => _muted = muted;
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

  double get rate => _rate;
  int get volume => _volume;
  bool get muted => _muted;
}

class _ProbeBackend implements MediaPlayerBackend {
  const _ProbeBackend(this.backendId, this._factory);

  @override
  final String backendId;
  final VideoTransport Function() _factory;

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities();

  @override
  VideoTransport createTransport() => _factory();
}

void main() {
  group('Web media classification & untransferable boundaries', () {
    test('classifies direct MP4, WebM, HLS, query/MIME hints, and reuses image paths', () {
      expect(
        isVideoName('https://cdn.example/clip.mp4?poster=thumb.jpg#t=5'),
        isTrue,
      );
      expect(
        isImageName('https://cdn.example/clip.mp4?poster=thumb.jpg#t=5'),
        isFalse,
      );
      expect(isVideoName('https://cdn.example/clip.webm?v=2'), isTrue);
      expect(isVideoName('https://cdn.example/live/master.m3u8?sig=1'), isTrue);
      expect(
        isImageName('https://img.example/photo.webp?next=clip.mp4'),
        isTrue,
      );
      expect(
        isVideoName('https://img.example/photo.webp?next=clip.mp4'),
        isFalse,
      );
      expect(mimeTypeForExtension('m3u8'), 'application/vnd.apple.mpegurl');

      final poisonedOnly = assessWebMediaSource(
        'https://cdn.example/media/clip.mp4?token=1',
        headers: const {'referer': 'https://site.example/post/1\r\nEvil: 1'},
      );
      expect(poisonedOnly.sanitizedHeaders, isEmpty);

      final mp4 = assessWebMediaSource(
        'https://cdn.example/media/clip.mp4?token=1',
        headers: const {'referer': 'https://site.example/post/1\r\nEvil: 1'},
        pageReferer: 'https://user:pass@site.example/post/1#frag',
      );
      expect(mp4.isPlayableVideo, isTrue);
      expect(mp4.isHls, isFalse);
      expect(mp4.supportsWebViewFallback, isTrue);
      expect(mp4.resolvedExtension, 'mp4');
      expect(mp4.resolvedMimeType, 'video/mp4');
      expect(mp4.sanitizedHeaders, const <String, String>{
        'Referer': 'https://site.example/post/1',
      });

      final webm = assessWebMediaSource(
        'https://cdn.example/video.webm?token=abc',
        pageReferer: 'https://user:pass@site.example/watch?v=9#player',
      );
      expect(webm.isPlayableVideo, isTrue);
      expect(webm.resolvedExtension, 'webm');
      expect(webm.resolvedMimeType, 'video/webm');
      expect(
        webm.sanitizedHeaders['Referer'],
        'https://site.example/watch?v=9',
      );

      final hls = assessWebMediaSource(
        'https://cdn.example/stream?id=42',
        mimeType: 'application/vnd.apple.mpegurl; charset=utf-8',
      );
      expect(hls.isPlayableVideo, isTrue);
      expect(hls.isHls, isTrue);
      expect(hls.supportsWebViewFallback, isTrue);

      final markerVideo = assessWebMediaSource(
        'https://cdn.example/stream?venire_media=video',
      );
      expect(markerVideo.isPlayableVideo, isTrue);

      final image = assessWebMediaSource(
        'https://img.example/artwork.png?w=1200',
      );
      expect(image.isReusableImage, isTrue);
      expect(image.isPlayableVideo, isFalse);
      expect(image.kind, WebMediaKind.image);

      final gif = assessWebMediaSource(
        'https://img.example/anim',
        mimeType: 'image/gif',
      );
      expect(gif.isReusableImage, isTrue);
      expect(gif.kind, WebMediaKind.animatedImage);
    });

    test('rejects blob:, mediastream:, data:, DRM, and MSE-only boundaries', () {
      final blob = assessWebMediaSource(
        'blob:https://video.example/550e8400-e29b-41d4-a716-446655440000',
      );
      expect(blob.transferable, isFalse);
      expect(blob.supportsWebViewFallback, isFalse);
      expect(blob.rejection, WebMediaTransferRejection.blobUrl);

      final mediaStream = assessWebMediaSource('mediastream:live-cam-1');
      expect(mediaStream.transferable, isFalse);
      expect(mediaStream.rejection, WebMediaTransferRejection.mediaStreamUrl);

      final data = assessWebMediaSource('data:video/mp4;base64,AAAA');
      expect(data.transferable, isFalse);
      expect(data.rejection, WebMediaTransferRejection.dataUrl);

      final skd = assessWebMediaSource('skd://license.example/asset-1');
      expect(skd.transferable, isFalse);
      expect(skd.rejection, WebMediaTransferRejection.drmProtected);

      final drmFlag = assessWebMediaSource(
        'https://cdn.example/master.m3u8',
        drmProtected: true,
      );
      expect(drmFlag.transferable, isFalse);
      expect(drmFlag.rejection, WebMediaTransferRejection.drmProtected);

      final mseFlag = assessWebMediaSource(
        'https://player.example/watch',
        mseOnly: true,
      );
      expect(mseFlag.transferable, isFalse);
      expect(mseFlag.rejection, WebMediaTransferRejection.mseOnly);

      final dash = assessWebMediaSource(
        'https://cdn.example/manifest.mpd',
        mimeType: 'application/dash+xml',
      );
      expect(dash.supportsWebViewFallback, isFalse);

      expect(
        isDrmHlsPlaylist(
          '#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="https://a/k.key"\nseg.ts\n',
        ),
        isFalse,
      );
      expect(
        isDrmHlsPlaylist(
          '#EXTM3U\n#EXT-X-KEY:METHOD=SAMPLE-AES,URI="skd://fairplay"\nseg.ts\n',
        ),
        isTrue,
      );
      expect(
        isDrmHlsPlaylist(
          '#EXTM3U\n#EXT-X-SESSION-KEY:METHOD=SAMPLE-AES-CTR,KEYFORMAT="urn:uuid:edef8ba9-79d6-4ace-a3c8-27dcd51d21ed",URI="https://lic.example"\n',
        ),
        isTrue,
      );
    });

    test('transports fail fast on untransferable blob:/DRM URIs', () async {
      final mpvTransport = MpvVideoTransport();
      addTearDown(mpvTransport.close);
      final mpvPhases = <VideoEnginePhase>[];
      final mpvSub = mpvTransport.phaseStream.listen(mpvPhases.add);
      addTearDown(mpvSub.cancel);
      await mpvTransport.open('blob:https://example.test/abc');
      await pumpEventQueue();
      expect(mpvPhases, contains(VideoEnginePhase.failed));
      expect(mpvTransport.failureReason, contains('Blob'));

      final webTransport = WebViewVideoTransport();
      addTearDown(webTransport.close);
      final webPhases = <VideoEnginePhase>[];
      final webSub = webTransport.phaseStream.listen(webPhases.add);
      addTearDown(webSub.cancel);
      await webTransport.open('mediastream:abc');
      await pumpEventQueue();
      expect(webPhases, contains(VideoEnginePhase.failed));
      expect(webTransport.failureReason, contains('MediaStream'));
    });
  });

  group('VideoPageSurface headers, untransferable UI, and session handoff', () {
    testWidgets(
      'preserves headers/Referer across Rossi -> Fushi -> WebView -> Rossi switching',
      (tester) async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        final rossiTransports = <_ProbeTransport>[];
        final rossiBackend = _ProbeBackend('rossi.probe', () {
          final t = _ProbeTransport();
          rossiTransports.add(t);
          return t;
        });
        final openedFushiHeaders = <Map<String, String>>[];
        final portState = ChangeNotifier();
        addTearDown(portState.dispose);
        final fushiBackend = FushiHostMediaAdapter(
          portFactory: () => FushiVideoControllerPort(
            listenable: portState,
            readIsPlaying: () => false,
            readPositionMs: () => 0,
            readDurationMs: () => 60000,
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
                  openedFushiHeaders.add(Map.of(headers));
                },
            onClose: () async {},
            onPlay: () async {},
            onPause: () async {},
            onSeekMs: (_) async {},
          ),
        );

        const source = 'https://cdn.example.invalid/gated/master.m3u8?k=1';
        const headers = <String, String>{
          'Referer': 'https://site.example.invalid/post/99',
          'User-Agent': 'FushiBrowser/1.0',
          'Cookie': 'session=abc',
        };
        final target = VideoPageTarget(
          sourcePath: source,
          entryName: 'master.m3u8',
          pageIndex: 0,
          progressKey: 'headers-switch-test',
          headers: headers,
          resolveDirectPath: () async => null,
          readBytes: () async => null,
        );

        Future<void> pumpBackend(
          MediaPlayerBackendKind kind,
          MediaPlayerBackend backend,
        ) async {
          await tester.pumpWidget(
            MaterialApp(
              home: Scaffold(
                body: VideoPageSurface(
                  target: target,
                  backend: backend,
                  settings: VideoPageSettings(
                    autoplay: false,
                    playerBackend: kind,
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
        }

        await pumpBackend(MediaPlayerBackendKind.rossi, rossiBackend);
        expect(rossiTransports.single.openHistory.single.uri, source);
        expect(
          rossiTransports.single.openHistory.single.options.headers,
          headers,
        );

        await pumpBackend(MediaPlayerBackendKind.fushi, fushiBackend);
        expect(rossiTransports.single.isClosed, isTrue);
        expect(openedFushiHeaders.single, headers);

        await pumpBackend(
          MediaPlayerBackendKind.webview,
          const WebViewMediaPlayerBackend(),
        );
        final webTransport =
            ActiveVideoScope.instance.controller?.transport
                as WebViewVideoTransport;
        expect(webTransport.session, isNotNull);
        expect(find.text('WebView'), findsOneWidget);

        await pumpBackend(MediaPlayerBackendKind.rossi, rossiBackend);
        expect(rossiTransports, hasLength(2));
        expect(
          rossiTransports.last.openHistory.single.options.headers,
          headers,
        );

        await tester.pumpWidget(const SizedBox.shrink());
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
        await tester.pump(const Duration(seconds: 3));
      },
      variant: const TargetPlatformVariant({TargetPlatform.linux}),
    );

    testWidgets(
      'rejects blob:/DRM targets without materializing or offering WebView fallback',
      (tester) async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        var readBytesCalls = 0;
        var backendCalls = 0;
        var handoffReleased = 0;
        final handoff = ReaderPlaybackHandoff(
          mediaIdentity: 'blob:https://site.example/uuid-1',
          payload: Object(),
          onRelease: (_) => handoffReleased++,
        );

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: VideoPageTarget(
                  sourcePath: 'blob:https://site.example/uuid-1',
                  entryName: 'uuid-1',
                  pageIndex: 0,
                  progressKey: 'blob-boundary',
                  resolveDirectPath: () async => null,
                  readBytes: () async {
                    readBytesCalls++;
                    return null;
                  },
                ),
                playbackHandoff: handoff,
                backend: _ProbeBackend('rossi.probe', () {
                  backendCalls++;
                  return _ProbeTransport();
                }),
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

        expect(readBytesCalls, 0);
        expect(backendCalls, 0);
        expect(handoffReleased, 1);
        expect(
          find.text('Browser blob video cannot be handed off'),
          findsOneWidget,
        );
        expect(
          find.byKey(const ValueKey('video-fallback-webview-button')),
          findsNothing,
        );
        expect(
          find.byKey(const ValueKey('switch-video-backend')),
          findsNothing,
        );

        await tester.pumpWidget(const SizedBox.shrink());
      },
    );

    testWidgets(
      'moves the same VideoPageSurface element between detail and Reader regions',
      (tester) async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        const sourceUrl = 'https://cdn.example.invalid/movable.mp4';
        final transports = <_ProbeTransport>[];
        final backend = _ProbeBackend('rossi.probe', () {
          final transport = _ProbeTransport();
          transports.add(transport);
          return transport;
        });
        final portal = VideoSurfacePortalController(mediaIdentity: sourceUrl);
        addTearDown(portal.dispose);
        final location = ValueNotifier<bool>(false);
        addTearDown(location.dispose);
        final readerActive = ValueNotifier<bool>(true);
        addTearDown(readerActive.dispose);
        final surfaceKey = GlobalKey();
        final target = VideoPageTarget(
          sourcePath: sourceUrl,
          entryName: 'movable.mp4',
          pageIndex: 0,
          progressKey: 'movable-video',
          resolveDirectPath: () async => sourceUrl,
          readBytes: () async => null,
        );

        Widget surface() => VideoPageSurface(
          key: surfaceKey,
          target: target,
          backend: backend,
          settings: const VideoPageSettings(autoplay: true),
        );

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: ValueListenableBuilder<bool>(
                valueListenable: location,
                builder: (context, inReader, _) => Column(
                  children: [
                    Expanded(
                      child: Offstage(
                        offstage: inReader,
                        child: KeyedSubtree(
                          key: const ValueKey('detail-region'),
                          child: Center(
                            child: SizedBox(
                              width: 500,
                              height: 300,
                              child: VideoSurfacePortal(
                                controller: portal,
                                child: surface(),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    if (inReader)
                      Expanded(
                        child: KeyedSubtree(
                          key: const ValueKey('reader-region'),
                          child: Padding(
                            padding: const EdgeInsets.all(8),
                            child: ValueListenableBuilder<bool>(
                              valueListenable: readerActive,
                              builder: (context, active, _) =>
                                  VideoSurfacePortalSlot(
                                    controller: portal,
                                    active: active,
                                    fallback: const SizedBox.shrink(),
                                  ),
                            ),
                          ),
                        ),
                      ),
                  ],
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
        await tester.runAsync(
          () => transports.single.seek(const Duration(seconds: 37)),
        );
        await tester.pump();

        final originalState = surfaceKey.currentState;
        final originalController = ActiveVideoScope.instance.controller;
        expect(originalState, isNotNull);
        expect(originalController, isNotNull);
        expect(transports, hasLength(1));
        expect(transports.single.openCount, 1);
        expect(transports.single.isPlaying, isTrue);
        expect(transports.single.position, const Duration(seconds: 37));
        expect(
          originalController!.snapshot.currentTime,
          const Duration(seconds: 37),
        );

        location.value = true;
        await tester.pump();
        await tester.pump();

        expect(
          find.descendant(
            of: find.byKey(const ValueKey('reader-region')),
            matching: find.byType(VideoSurfacePortalSlot),
          ),
          findsOneWidget,
        );
        expect(portal.isReaderOwned, isTrue);
        expect(surfaceKey.currentState, same(originalState));
        expect(ActiveVideoScope.instance.controller, same(originalController));
        expect(originalController.transport, same(transports.single));
        expect(transports.single.openCount, 1);
        expect(transports.single.pauseCalls, 0);
        expect(transports.single.isPlaying, isTrue);
        expect(transports.single.position, const Duration(seconds: 37));
        expect(
          originalController.snapshot.currentTime,
          const Duration(seconds: 37),
        );
        expect(transports.single.isClosed, isFalse);

        readerActive.value = false;
        await tester.pump();
        await tester.pump();
        expect(surfaceKey.currentState, same(originalState));
        expect(transports.single.pauseCalls, 1);
        expect(transports.single.isClosed, isFalse);

        readerActive.value = true;
        await tester.pump();
        await tester.pump();
        expect(surfaceKey.currentState, same(originalState));
        expect(ActiveVideoScope.instance.controller, same(originalController));
        expect(transports.single.openCount, 1);

        await tester.runAsync(() => originalController.setPlaying(true));
        await tester.pump();
        await portal.releaseFromReader();
        await tester.pump();
        await tester.pump();
        expect(portal.isReaderOwned, isFalse);
        expect(surfaceKey.currentState, same(originalState));
        expect(ActiveVideoScope.instance.controller, same(originalController));
        expect(transports.single.openCount, 1);
        expect(transports.single.pauseCalls, 1);
        expect(transports.single.isPlaying, isTrue);

        location.value = false;
        await tester.pump();
        await tester.pump();
        expect(surfaceKey.currentState, same(originalState));
        expect(ActiveVideoScope.instance.controller, same(originalController));
        expect(transports.single.pauseCalls, 1);
        expect(transports.single.isPlaying, isTrue);

        await tester.pumpWidget(const SizedBox.shrink());
        await portal.releaseSource();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        expect(transports.single.isClosed, isTrue);
        await tester.pump(const Duration(seconds: 3));
      },
    );

    testWidgets(
      'transfers live session via ActiveVideoScope.export -> Reader VideoPageSurface without reopening or pausing',
      (tester) async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        const sourceUrl = 'https://cdn.example.invalid/handoff.mp4';
        const headers = <String, String>{
          'Referer': 'https://site.example/',
          'User-Agent': 'FushiBrowser/2.0',
          'Cookie': 'sid=ephemeral-mem-only',
        };
        final transports = <_ProbeTransport>[];
        final backend = _ProbeBackend('rossi.probe', () {
          final t = _ProbeTransport();
          transports.add(t);
          return t;
        });

        final target = VideoPageTarget(
          sourcePath: sourceUrl,
          entryName: 'handoff.mp4',
          pageIndex: 0,
          progressKey: 'detail-handoff',
          headers: headers,
          resolveDirectPath: () async => sourceUrl,
          readBytes: () async => null,
        );
        final detailKey = GlobalKey();
        final readerKey = GlobalKey();

        // 1. Mount source surface (detail page) and seek while playing.
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                key: detailKey,
                target: target,
                backend: backend,
                settings: const VideoPageSettings(autoplay: true),
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 40)),
        );
        await tester.pump();

        expect(transports, hasLength(1));
        final liveTransport = transports.single;
        expect(liveTransport.openCount, 1);
        final detailController = ActiveVideoScope.instance.controller!;
        expect(detailController.handoffHeaders, headers);
        await detailController.seek(const Duration(seconds: 28));
        await tester.pump();
        expect(detailController.snapshot.playing, isTrue);
        expect(
          detailController.snapshot.currentTime,
          const Duration(seconds: 28),
        );

        // 2. Export session before opening Reader.
        final handoff = ActiveVideoScope.instance.export();
        expect(handoff, isNotNull);
        expect(handoff!.mediaIdentity, sourceUrl);

        // Source surface kept mounted via GlobalKey becomes inactive behind Reader
        // route and must NOT pause or reopen.
        await tester.pumpWidget(
          MaterialApp(
            home: Column(
              children: <Widget>[
                Expanded(
                  child: VideoPageSurface(
                    key: detailKey,
                    target: target,
                    active: false,
                    backend: backend,
                    settings: const VideoPageSettings(autoplay: true),
                  ),
                ),
                Expanded(
                  child: VideoPageSurface(
                    key: readerKey,
                    target: VideoPageTarget(
                      sourcePath: sourceUrl,
                      entryName: 'handoff.mp4',
                      pageIndex: 2,
                      progressKey: 'reader-handoff',
                      headers: headers,
                      resolveDirectPath: () async => sourceUrl,
                      readBytes: () async => null,
                    ),
                    playbackHandoff: handoff,
                    backend: backend,
                    settings: const VideoPageSettings(autoplay: true),
                  ),
                ),
              ],
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 40)),
        );
        await tester.pump();

        expect(transports, hasLength(1));
        expect(liveTransport.openCount, 1);
        expect(liveTransport.pauseCalls, 0);
        expect(liveTransport.isClosed, isFalse);
        expect(handoff.isAvailable, isFalse);
        final readerController = ActiveVideoScope.instance.controller!;
        expect(readerController.transport, same(liveTransport));
        expect(readerController.handoffHeaders, headers);
        expect(
          readerController.snapshot.currentTime,
          const Duration(seconds: 28),
        );
        expect(readerController.snapshot.playing, isTrue);

        // Disposing the source surface alone must keep the Reader session alive.
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                key: readerKey,
                target: VideoPageTarget(
                  sourcePath: sourceUrl,
                  entryName: 'handoff.mp4',
                  pageIndex: 2,
                  progressKey: 'reader-handoff',
                  headers: headers,
                  resolveDirectPath: () async => sourceUrl,
                  readBytes: () async => null,
                ),
                playbackHandoff: handoff,
                backend: backend,
                settings: const VideoPageSettings(autoplay: true),
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();

        expect(transports, hasLength(1));
        expect(liveTransport.isClosed, isFalse);
        expect(liveTransport.openCount, 1);

        // Closing Reader disposes controller + releases Cookie/UA/Referer from
        // memory and never writes headers/cookies into SharedPreferences.
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump(const Duration(seconds: 3));
        expect(liveTransport.isClosed, isTrue);
        expect(readerController.isDisposed, isTrue);
        expect(readerController.handoffHeaders, isNull);

        final prefs = await SharedPreferences.getInstance();
        final serializedPrefs = <String>[
          for (final k in prefs.getKeys()) '$k=${prefs.get(k)}',
        ].join('\n');
        expect(serializedPrefs, isNot(contains('ephemeral-mem-only')));
        expect(serializedPrefs, isNot(contains('FushiBrowser')));
        expect(serializedPrefs, isNot(contains('https://site.example/')));
      },
    );

    testWidgets(
      'releases old session and opens fresh transport on URL or header mismatch',
      (tester) async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        final transports = <_ProbeTransport>[];
        final backend = _ProbeBackend('rossi.probe', () {
          final t = _ProbeTransport();
          transports.add(t);
          return t;
        });

        const urlA = 'https://cdn.example.invalid/a.mp4';
        const urlB = 'https://cdn.example.invalid/b.mp4';

        // Case 1: URL mismatch
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: VideoPageTarget(
                  sourcePath: urlA,
                  entryName: 'a.mp4',
                  pageIndex: 0,
                  progressKey: 'src-a',
                  headers: const {'Referer': 'https://a.example/'},
                  resolveDirectPath: () async => urlA,
                  readBytes: () async => null,
                ),
                backend: backend,
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();

        final oldTransportA = transports.single;
        final mismatchHandoff = ActiveVideoScope.instance.export()!;

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: VideoPageTarget(
                  sourcePath: urlB,
                  entryName: 'b.mp4',
                  pageIndex: 0,
                  progressKey: 'reader-b',
                  headers: const {'Referer': 'https://b.example/'},
                  resolveDirectPath: () async => urlB,
                  readBytes: () async => null,
                ),
                playbackHandoff: mismatchHandoff,
                backend: backend,
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();

        expect(oldTransportA.isClosed, isTrue);
        expect(transports, hasLength(2));
        expect(transports.last.openHistory.single.uri, urlB);
        expect(transports.last.isClosed, isFalse);

        // Case 2: Same URL but different Referer header rejects handoff safely.
        final oldTransportB = transports.last;
        final headerMismatchHandoff = ActiveVideoScope.instance.export()!;
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: VideoPageTarget(
                  sourcePath: urlB,
                  entryName: 'b.mp4',
                  pageIndex: 0,
                  progressKey: 'reader-b-diff-hdr',
                  headers: const {'Referer': 'https://other.example/'},
                  resolveDirectPath: () async => urlB,
                  readBytes: () async => null,
                ),
                playbackHandoff: headerMismatchHandoff,
                backend: backend,
              ),
            ),
          ),
        );
        await tester.pump();
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump();

        expect(oldTransportB.isClosed, isTrue);
        expect(transports, hasLength(3));
        expect(
          transports.last.openHistory.single.options.headers['Referer'],
          'https://other.example/',
        );

        await tester.pumpWidget(const SizedBox.shrink());
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 30)),
        );
        await tester.pump(const Duration(seconds: 3));
      },
    );
  });
}
