import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_media_player/venire_media_player.dart';

class _UiHost implements ReaderVideoHost {
  @override
  void onVideoListEnded() {}

  @override
  void onVideoProgress(VideoPlaybackProgress progress) {}
}

class _UiTransport implements VideoTransport {
  _UiTransport({this.playing = false});

  bool playing;
  Duration _position = const Duration(seconds: 15);
  final Duration _duration = const Duration(minutes: 2);
  double _rate = 1.0;
  int _volume = 80;
  bool _muted = false;
  bool isClosed = false;
  int screenshotCalls = 0;
  String? openedUri;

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
    duration: Duration(minutes: 2),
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
  List<VideoMediaTrack> get subtitleTracks => const <VideoMediaTrack>[
    VideoMediaTrack(id: 'sub-1', title: 'English', language: 'en'),
  ];
  @override
  List<VideoMediaTrack> get audioTracks => const <VideoMediaTrack>[
    VideoMediaTrack(id: 'aud-1', title: 'Main Audio', selected: true),
  ];

  @override
  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  }) async => openedUri = uri;

  @override
  Future<void> close() async {
    isClosed = true;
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
  Future<String?> screenshot(String path) async {
    screenshotCalls++;
    return path;
  }

  @override
  Future<double> avDriftMs() async => 0.0;

  double get rate => _rate;
  int get volume => _volume;
  bool get muted => _muted;
}

void main() {
  testWidgets('uses the network source when direct path lookup is empty', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    const source =
        'http://127.0.0.1:62859/telegram-media/media?venire_media=video';
    final transport = _UiTransport();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: VideoPageSurface(
            target: VideoPageTarget(
              sourcePath: source,
              entryName: 'telegram.mp4',
              pageIndex: 0,
              progressKey: 'telegram-network-source-fallback',
              resolveDirectPath: () async => null,
              readBytes: () async => null,
            ),
            settings: const VideoPageSettings(autoplay: false),
            backend: _TestBackend('rossi.test', () => transport),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 40)),
    );
    await tester.pump();

    expect(transport.openedUri, source);
    expect(find.byKey(const ValueKey('video-error-detail')), findsNothing);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets('Embedded video actions remain in the lower control region', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 720);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.binding.setSurfaceSize(const Size(360, 720));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    SharedPreferences.setMockInitialValues(<String, Object>{});
    const source = 'https://example.invalid/embedded.mp4';
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(splashFactory: NoSplash.splashFactory),
        home: Scaffold(
          body: VideoPageSurface(
            target: VideoPageTarget(
              sourcePath: source,
              entryName: 'embedded.mp4',
              pageIndex: 0,
              progressKey: 'embedded-actions',
              resolveDirectPath: () async => source,
              readBytes: () async => null,
            ),
            settings: const VideoPageSettings(controlsPinned: true),
            backend: _TestBackend('rossi.test', () => _UiTransport()),
            onBackendChanged: (_) {},
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 350));

    final switchAction = find.byKey(const ValueKey('switch-video-backend'));
    expect(switchAction, findsOneWidget);
    expect(find.text('Rossi'), findsOneWidget);
    expect(tester.getTopLeft(switchAction).dy, greaterThan(300));
    expect(
      tester.getRect(switchAction).right,
      lessThanOrEqualTo(tester.view.physicalSize.width),
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('Fushi Desktop handoff button is omitted and backend pill switches cleanly', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final transport = _UiTransport(playing: true);
    final desktop = _DesktopPlayerProbe();
    MediaPlayerBackendKind? requestedBackend;
    const source = 'https://example.invalid/fixture.mp4';
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(splashFactory: NoSplash.splashFactory),
        home: Scaffold(
          body: VideoPageSurface(
            target: VideoPageTarget(
              sourcePath: source,
              entryName: 'fixture.mp4',
              pageIndex: 0,
              progressKey: 'fushi-desktop-fixture',
              resolveDirectPath: () async => source,
              readBytes: () async => null,
              headers: const {'Referer': 'https://example.invalid/'},
            ),
            settings: const VideoPageSettings(controlsPinned: true),
            backend: _TestBackend('rossi.test', () => transport),
            onBackendChanged: (next) => requestedBackend = next,
            fushiDesktopPlayer: desktop,
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(transport.playing, isTrue);
    expect(find.text('Rossi'), findsOneWidget);
    expect(find.byType(M3EChip), findsNothing);
    expect(find.byTooltip('Open in Fushi Desktop'), findsNothing);
    expect(find.byTooltip('Switch to Fushi'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('switch-video-backend')));
    await tester.pump();
    expect(requestedBackend, MediaPlayerBackendKind.fushi);
    expect(desktop.openCount, 0);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  for (final brightness in <Brightness>[Brightness.light, Brightness.dark]) {
    testWidgets(
      'Overlay renders Expressive widgets in ${brightness.name} mode and exposes low-freq menu',
      (tester) async {
        final transport = _UiTransport(playing: false);
        final controller = ReaderVideoController(
          host: _UiHost(),
          progressKey: 'ui-test',
          transport: transport,
          playlist: const <MediaPlaylistItem>[
            MediaPlaylistItem(id: '1', title: 'Track 1', source: '/tmp/1.mp4'),
            MediaPlaylistItem(id: '2', title: 'Track 2', source: '/tmp/2.mp4'),
          ],
          currentPlaylistIndex: 0,
        );
        await controller.attach(transport);
        final panels = VideoPanelController();
        var pinned = false;
        var screenshotCalled = false;
        var filterState = VideoFilterState.neutral;
        const labels = VideoLabels();

        await tester.pumpWidget(
          MaterialApp(
            theme: ThemeData(
              useMaterial3: true,
              brightness: brightness,
              colorSchemeSeed: Colors.teal,
            ),
            home: StatefulBuilder(
              builder: (context, setState) => Scaffold(
                body: Center(
                  child: SizedBox(
                    width: 960,
                    child: VideoControlOverlay(
                      snapshot: controller.snapshot,
                      controller: controller,
                      labels: labels,
                      pinned: pinned,
                      panelsOpen: panels,
                      filter: filterState,
                      onFilterChanged: (next) =>
                          setState(() => filterState = next),
                      onTogglePin: () => setState(() => pinned = !pinned),
                      onScreenshot: () async => screenshotCalled = true,
                      onOpenInfo: () => showVideoInfoSheet(
                        context,
                        controller: controller,
                        labels: labels,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.byType(M3ESlider), findsOneWidget);
        expect(find.byType(M3EIconButton), findsWidgets);
        expect(find.byType(ConnectedButtonGroup), findsWidgets);

        await tester.tap(find.byTooltip(labels.speed));
        await tester.pumpAndSettle();
        expect(find.byType(M3EButtonGroup), findsOneWidget);
        await tester.tap(find.text('1.5x').first);
        await tester.pumpAndSettle();
        expect(controller.snapshot.playbackRate, 1.5);
        await tester.sendKeyEvent(LogicalKeyboardKey.escape);
        await tester.pumpAndSettle();

        await tester.tap(find.byTooltip(labels.more));
        await tester.pumpAndSettle();
        expect(find.text(labels.screenshot), findsOneWidget);
        expect(find.text(labels.seekMode), findsOneWidget);
        expect(find.text(labels.info), findsOneWidget);
        await tester.tap(find.text(labels.screenshot));
        await tester.pumpAndSettle();
        expect(screenshotCalled, isTrue);

        panels.dispose();
        controller.dispose();
        await transport.close();
      },
    );
  }

  testWidgets(
    'Wavy track plays dynamically and switches to flat on reduced motion',
    (tester) async {
      final transport = _UiTransport(playing: true);
      final controller = ReaderVideoController(
        host: _UiHost(),
        progressKey: 'wavy-test',
        transport: transport,
      );
      await controller.attach(transport);
      final panels = VideoPanelController();

      Widget buildApp({required bool disableAnimations}) => MediaQuery(
        data: MediaQueryData(disableAnimations: disableAnimations),
        child: MaterialApp(
          theme: ThemeData(useMaterial3: true),
          home: Scaffold(
            body: VideoControlOverlay(
              snapshot: controller.snapshot,
              controller: controller,
              labels: const VideoLabels(),
              pinned: true,
              panelsOpen: panels,
              onTogglePin: () {},
            ),
          ),
        ),
      );

      await tester.pumpWidget(buildApp(disableAnimations: false));
      await tester.pump(const Duration(milliseconds: 120));
      final wavySlider = tester.widget<M3ESlider>(
        find.byKey(const ValueKey('video-progress-bar')),
      );
      expect(wavySlider.wavy, isTrue);

      await tester.pumpWidget(buildApp(disableAnimations: true));
      await tester.pumpAndSettle();
      final flatSlider = tester.widget<M3ESlider>(
        find.byKey(const ValueKey('video-progress-bar')),
      );
      expect(flatSlider.wavy, isFalse);

      panels.dispose();
      controller.dispose();
      await transport.close();
    },
  );

  for (final size in const <Size>[Size(320, 640), Size(900, 600)]) {
    testWidgets(
      'VenireMediaPlayerShell switches floating navigation, files, history, and shortcuts (${size.width}x${size.height})',
      (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final transport = _UiTransport(playing: false);
        final switched = <int>[];
        final controller = ReaderVideoController(
          host: _UiHost(),
          progressKey: 'shell-test',
          transport: transport,
          playlist: const <MediaPlaylistItem>[
            MediaPlaylistItem(
              id: '1',
              title: 'Alpha Clip',
              source: '/tmp/1.mp4',
            ),
            MediaPlaylistItem(
              id: '2',
              title: 'Beta Clip',
              source: '/tmp/2.mp4',
            ),
          ],
          currentPlaylistIndex: 0,
          onPlaylistItemRequested: (index, _) => switched.add(index),
        );
        await controller.attach(transport);
        final history = <MediaPlaybackHistoryEntry>[
          MediaPlaybackHistoryEntry(
            key: 'hist-1',
            title: 'Previous Session Clip',
            source: '/tmp/prev.mp4',
            position: const Duration(seconds: 40),
            duration: const Duration(minutes: 4),
            completed: false,
            updatedAt: DateTime.utc(2026, 1, 2),
          ),
        ];

        await tester.pumpWidget(
          MaterialApp(
            theme: ThemeData(
              useMaterial3: true,
              colorSchemeSeed: Colors.indigo,
            ),
            home: VenireMediaPlayerShell(
              controller: controller,
              historyEntries: history,
              stageBuilder: (_) => const SizedBox.expand(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final navigation = find.byType(VenireFloatingNavigation);
        expect(navigation, findsOneWidget);
        Finder destination(String label) =>
            find.descendant(of: navigation, matching: find.byTooltip(label));
        const labels = VideoLabels();
        await tester.tap(destination(labels.playlist));
        await tester.pumpAndSettle();
        await tester.tap(destination(labels.history));
        await tester.pumpAndSettle();
        expect(find.text('Previous Session Clip'), findsOneWidget);

        await tester.tap(destination(labels.playlist));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Beta Clip'));
        await tester.pumpAndSettle();
        expect(switched, <int>[1]);

        await tester.tap(destination(labels.playerTab));
        await tester.pumpAndSettle();
        await tester.sendKeyEvent(LogicalKeyboardKey.keyM);
        await tester.pumpAndSettle();
        expect(controller.snapshot.muted, isTrue);

        expect(tester.takeException(), isNull);
        controller.dispose();
        await transport.close();
      },
    );
  }

  testWidgets(
    'Narrow 360px overlay opens subtitle, filter, and info sheet with M3EList cleanly',
    (tester) async {
      tester.view.physicalSize = const Size(360, 640);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final transport = _UiTransport(playing: false);
      final controller = ReaderVideoController(
        host: _UiHost(),
        progressKey: 'narrow-ui-test',
        transport: transport,
      );
      await controller.attach(transport);
      final panels = VideoPanelController();
      var filterState = VideoFilterState.neutral;
      var subtitleStyle = const VideoSubtitleStyle();
      const labels = VideoLabels();

      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.teal),
          home: StatefulBuilder(
            builder: (context, setState) => Scaffold(
              body: Align(
                alignment: Alignment.bottomCenter,
                child: SizedBox(
                  width: 360,
                  child: VideoControlOverlay(
                    snapshot: controller.snapshot,
                    controller: controller,
                    labels: labels,
                    pinned: true,
                    panelsOpen: panels,
                    filter: filterState,
                    onFilterChanged: (next) =>
                        setState(() => filterState = next),
                    subtitleStyle: subtitleStyle,
                    onSubtitleStyleChanged: (next) =>
                        setState(() => subtitleStyle = next),
                    onTogglePin: () {},
                    onOpenInfo: () => showVideoInfoSheet(
                      context,
                      controller: controller,
                      labels: labels,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byTooltip(labels.subtitles));
      await tester.pumpAndSettle();
      final largeYellow = find.text(labels.subLargeYellow);
      expect(largeYellow, findsOneWidget);
      await tester.ensureVisible(largeYellow);
      await tester.pumpAndSettle();
      await tester.tap(largeYellow);
      await tester.pumpAndSettle();
      expect(subtitleStyle.sizeEm, 1.6);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();

      await tester.tap(find.byTooltip(labels.filters));
      await tester.pumpAndSettle();
      expect(find.text(labels.brightness), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();

      await tester.tap(find.byTooltip(labels.more));
      await tester.pumpAndSettle();
      final infoItem = find.text(labels.info);
      expect(infoItem, findsOneWidget);
      await tester.ensureVisible(infoItem);
      await tester.pumpAndSettle();
      await tester.tap(infoItem);
      await tester.pumpAndSettle();
      expect(find.byType(M3EList), findsOneWidget);
      expect(find.text('1280×720'), findsOneWidget);
      expect(tester.takeException(), isNull);

      panels.dispose();
      controller.dispose();
      await transport.close();
    },
  );

  testWidgets(
    'VideoPageSurface rebuilds transport cleanly when switching backend at runtime',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final rossiTransports = <_UiTransport>[];
      final rossiBackend = _TestBackend('rossi.test', () {
        final transport = _UiTransport(playing: false);
        rossiTransports.add(transport);
        return transport;
      });

      final portState = ChangeNotifier();
      Duration? fushiResumeAt;
      bool? fushiAutoplay;
      var fushiOpens = 0;
      var fushiCloses = 0;
      var fushiPauses = 0;
      final fushiAdapter = FushiHostMediaAdapter(
        portFactory: () => FushiVideoControllerPort(
          listenable: portState,
          readIsPlaying: () => false,
          readPositionMs: () => 0,
          readDurationMs: () => 30000,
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
                fushiResumeAt = resumeAt;
                fushiAutoplay = autoplay;
              },
          onClose: () async => fushiCloses++,
          onPlay: () async {},
          onPause: () async => fushiPauses++,
          onSeekMs: (_) async {},
        ),
      );

      final tmpDir = Directory.systemTemp.createTempSync('venire-switch-test');
      final videoFile = File('${tmpDir.path}/clip.mp4')
        ..writeAsBytesSync(<int>[1, 2]);
      addTearDown(() async {
        if (tmpDir.existsSync()) tmpDir.deleteSync(recursive: true);
        portState.dispose();
      });

      final target = VideoPageTarget(
        sourcePath: tmpDir.path,
        entryName: 'clip.mp4',
        pageIndex: 0,
        progressKey: 'switch-test-key',
        resolveDirectPath: () async => videoFile.path,
        readBytes: () async => null,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              target: target,
              backend: rossiBackend,
              settings: const VideoPageSettings(
                autoplay: false,
                playerBackend: MediaPlayerBackendKind.rossi,
              ),
            ),
          ),
        ),
      );
      Future<void> waitForBackend(String expectedId) async {
        for (var i = 0; i < 30; i++) {
          if (ActiveVideoScope.instance.controller?.snapshot.backendId ==
                  expectedId &&
              (expectedId != 'fushi.host_port' || fushiOpens > 0)) {
            return;
          }
          await tester.runAsync(
            () => Future<void>.delayed(const Duration(milliseconds: 10)),
          );
          await tester.pump(const Duration(milliseconds: 10));
        }
      }

      await tester.pump();
      await waitForBackend('rossi.test');
      expect(
        ActiveVideoScope.instance.controller?.snapshot.backendId,
        'rossi.test',
      );
      expect(rossiTransports, hasLength(1));
      expect(rossiTransports.first.isClosed, isFalse);
      await rossiTransports.first.seek(const Duration(seconds: 21));
      await tester.pump();

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              target: target,
              backend: fushiAdapter,
              settings: const VideoPageSettings(
                autoplay: false,
                playerBackend: MediaPlayerBackendKind.fushi,
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      await waitForBackend('fushi.host_port');
      expect(rossiTransports.first.isClosed, isTrue);
      expect(
        ActiveVideoScope.instance.controller?.snapshot.backendId,
        'fushi.host_port',
      );
      expect(find.text('Fushi'), findsOneWidget);
      await tester.pump();
      expect(fushiOpens, 1);
      expect(fushiResumeAt, const Duration(seconds: 21));
      expect(fushiAutoplay, isFalse);
      expect(fushiPauses, 0);

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VideoPageSurface(
              target: target,
              backend: rossiBackend,
              settings: const VideoPageSettings(
                autoplay: false,
                playerBackend: MediaPlayerBackendKind.rossi,
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      await waitForBackend('rossi.test');
      expect(
        ActiveVideoScope.instance.controller?.snapshot.backendId,
        'rossi.test',
      );
      expect(find.text('Rossi'), findsOneWidget);
      expect(rossiTransports, hasLength(2));
      expect(fushiCloses, 1);
      expect(rossiTransports.last.isClosed, isFalse);

      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump(const Duration(seconds: 3));
    },
  );
  testWidgets(
    'WebView network playback releases the native transport and can switch back',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final transports = <_UiTransport>[];
      final native = _TestBackend('rossi.test', () {
        final transport = _UiTransport(playing: false);
        transports.add(transport);
        return transport;
      });
      const source = 'https://video.example.invalid/clip.mp4';
      final target = VideoPageTarget(
        sourcePath: source,
        entryName: 'clip.mp4',
        pageIndex: 0,
        progressKey: 'webview-switch-test',
        resolveDirectPath: () async => source,
        readBytes: () async => null,
      );
      Future<void> switchTo(MediaPlayerBackendKind kind) async {
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VideoPageSurface(
                target: target,
                backend: native,
                settings: VideoPageSettings(
                  playerBackend: kind,
                  autoplay: false,
                ),
              ),
            ),
          ),
        );
        await tester.pump();
      }

      await switchTo(MediaPlayerBackendKind.rossi);
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump();
      expect(transports, hasLength(1));
      expect(transports.single.isClosed, isFalse);
      await switchTo(MediaPlayerBackendKind.webview);
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 30)),
      );
      await tester.pump();
      expect(find.byType(WebViewVideoSurface), findsOneWidget);
      expect(find.byType(VideoControlOverlay), findsOneWidget);
      expect(find.text('WebView'), findsOneWidget);
      expect(transports, hasLength(1));
      expect(transports.single.isClosed, isTrue);
      expect(
        ActiveVideoScope.instance.controller?.snapshot.backendId,
        'webview.html5',
      );
      await switchTo(MediaPlayerBackendKind.rossi);
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 30)),
      );
      await tester.pump();
      expect(find.byType(WebViewVideoSurface), findsNothing);
      expect(transports, hasLength(2));
      expect(transports.last.isClosed, isFalse);
      expect(
        ActiveVideoScope.instance.controller?.snapshot.backendId,
        'rossi.test',
      );
      expect(find.text('Rossi'), findsOneWidget);
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump(const Duration(seconds: 3));
    },
    // Avoid instantiating a real native platform view in the widget test.
    variant: const TargetPlatformVariant({TargetPlatform.linux}),
  );

  testWidgets(
    'Compact controls mode shows slim single-row bar without full reader controls or top-right buttons',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final transport = _UiTransport(playing: false);
      final desktop = _DesktopPlayerProbe();
      var fullscreenCalls = 0;
      const source = 'https://example.invalid/compact.mp4';
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData(splashFactory: NoSplash.splashFactory),
          home: Scaffold(
            body: Center(
              child: SizedBox(
                width: 360,
                height: 220,
                child: VideoPageSurface(
                  target: VideoPageTarget(
                    sourcePath: source,
                    entryName: 'compact.mp4',
                    pageIndex: 0,
                    progressKey: 'compact-fixture',
                    resolveDirectPath: () async => source,
                    readBytes: () async => null,
                  ),
                  compactControls: true,
                  backend: _TestBackend('rossi.test', () => transport),
                  onBackendChanged: (_) {},
                  fushiDesktopPlayer: desktop,
                  onFullscreen: () => fullscreenCalls++,
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(
        find.byKey(const ValueKey('video-compact-controls')),
        findsOneWidget,
      );
      expect(find.byKey(const ValueKey('video-progress-bar')), findsOneWidget);
      expect(find.byKey(const ValueKey('video-progress-time')), findsOneWidget);
      expect(
        find.byKey(const ValueKey('video-compact-fullscreen')),
        findsOneWidget,
      );
      // Full reader controls and top-right external player buttons must be hidden.
      expect(
        find.byKey(const ValueKey('video-controls-surface')),
        findsNothing,
      );
      expect(find.byKey(const ValueKey('video-pin-controls')), findsNothing);
      expect(find.text('1×'), findsNothing);
      expect(find.text('Subtitles'), findsNothing);
      expect(
        find.byWidgetPredicate(
          (w) =>
              w is M3EIconButton && w.semanticLabel == 'Open in Fushi Desktop',
        ),
        findsNothing,
      );

      await tester.tap(find.byKey(const ValueKey('video-compact-fullscreen')));
      await tester.pump();
      expect(fullscreenCalls, 1);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump(const Duration(seconds: 3));
    },
  );

  testWidgets(
    'Partial VideoLabels fills all remaining controls and menu entries in zh locale',
    (tester) async {
      final transport = _UiTransport(playing: false);
      final controller = ReaderVideoController(
        host: _UiHost(),
        progressKey: 'zh-partial-labels',
        transport: transport,
      );
      await controller.attach(transport);
      final panels = VideoPanelController();

      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => Localizations.override(
              context: context,
              locale: const Locale('zh', 'CN'),
              child: Scaffold(
                body: Center(
                  child: SizedBox(
                    width: 960,
                    child: VideoControlOverlay(
                      snapshot: controller.snapshot,
                      controller: controller,
                      labels: const VideoLabels(more: '更多', subtitles: '字幕'),
                      pinned: true,
                      panelsOpen: panels,
                      filter: VideoFilterState.neutral,
                      onFilterChanged: (_) {},
                      onTogglePin: () {},
                      onScreenshot: () async {},
                      onTogglePip: () {},
                      onOpenHistory: () {},
                      onOpenInfo: () {},
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('字幕'), findsOneWidget);
      expect(find.text('画面滤镜'), findsOneWidget);
      expect(find.text('Color filters'), findsNothing);

      await tester.tap(find.byTooltip('更多'));
      await tester.pumpAndSettle();
      expect(find.text('播放历史'), findsOneWidget);
      expect(find.text('上一帧'), findsOneWidget);
      expect(find.text('下一帧'), findsOneWidget);
      expect(find.text('截图'), findsOneWidget);
      expect(find.text('精细定位'), findsOneWidget);
      expect(find.text('仅音频'), findsOneWidget);
      expect(find.text('画中画'), findsOneWidget);
      expect(find.text('History'), findsNothing);
      expect(find.text('Screenshot'), findsNothing);

      panels.dispose();
      controller.dispose();
      await transport.close();
    },
  );

  testWidgets(
    'VideoPageSurface switches backend locally when onBackendChanged is omitted',
    (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final portState = ChangeNotifier();
      var fushiOpens = 0;
      FushiMediaHostRegistry.instance.liveHostAdapter = FushiHostMediaAdapter(
        portFactory: () => FushiVideoControllerPort(
          listenable: portState,
          readIsPlaying: () => false,
          readPositionMs: () => 0,
          readDurationMs: () => 11000,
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
          onClose: () async {},
          onPlay: () async {},
          onPause: () async {},
          onSeekMs: (_) async {},
        ),
      );
      addTearDown(() {
        FushiMediaHostRegistry.instance.liveHostAdapter = null;
        portState.dispose();
      });

      const source = 'https://example.invalid/x-clip.mp4';
      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => Localizations.override(
              context: context,
              locale: const Locale('zh', 'CN'),
              child: Scaffold(
                body: VideoPageSurface(
                  target: VideoPageTarget(
                    sourcePath: 'X',
                    entryName: 'x-clip',
                    pageIndex: 0,
                    progressKey: 'x-local-switch',
                    resolveDirectPath: () async => source,
                    readBytes: () async => null,
                  ),
                  settings: const VideoPageSettings(
                    controlsPinned: true,
                    autoplay: false,
                    playerBackend: MediaPlayerBackendKind.fushi,
                  ),
                  participatesInReaderBindings: false,
                ),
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
      expect(find.byKey(const ValueKey('switch-video-backend')), findsOneWidget);
      expect(find.text('Fushi'), findsOneWidget);
      expect(find.byTooltip('切换到 WebView'), findsOneWidget);

      // Switch locally from Fushi -> WebView without onBackendChanged.
      await tester.tap(find.byKey(const ValueKey('switch-video-backend')));
      await tester.pump();
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 40)),
      );
      await tester.pump();
      expect(find.byType(WebViewVideoSurface), findsOneWidget);
      expect(find.text('WebView'), findsOneWidget);
      expect(find.byTooltip('切换到 Rossi'), findsOneWidget);

      await tester.pumpWidget(const SizedBox.shrink());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump(const Duration(seconds: 3));
    },
    variant: const TargetPlatformVariant({TargetPlatform.linux}),
  );
}

class _TestBackend implements MediaPlayerBackend {
  const _TestBackend(this.backendId, this._factory);

  @override
  final String backendId;
  final VideoTransport Function() _factory;

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities();

  @override
  VideoTransport createTransport() => _factory();
}

class _DesktopPlayerProbe extends FushiDesktopPlayer {
  int openCount = 0;
  bool fail = true;
  String? source;
  Duration? position;
  Map<String, String>? headers;

  @override
  bool get isSupported => true;

  @override
  Future<void> open({
    required String source,
    required Duration? position,
    Map<String, String> headers = const {},
  }) async {
    openCount++;
    this.source = source;
    this.position = position;
    this.headers = headers;
    if (fail) throw const FushiDesktopOpenException();
  }
}
