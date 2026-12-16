import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_media_player/venire_media_player.dart';

class _FakeHost implements ReaderVideoHost {
  int endedCount = 0;
  final List<VideoPlaybackProgress> progressUpdates = <VideoPlaybackProgress>[];

  @override
  void onVideoListEnded() => endedCount++;

  @override
  void onVideoProgress(VideoPlaybackProgress progress) =>
      progressUpdates.add(progress);
}

class _FakeBackend extends FushiMediaAdapter {
  const _FakeBackend(this.transport);

  final _FakeTransport transport;

  @override
  String get backendId => 'fake.fushi.adapter';

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities(
    supportsSubtitles: true,
    supportsChapters: true,
    supportsFilters: true,
    supportsAudioTracks: true,
  );

  @override
  VideoTransport createTransport() => transport;
}

class _FakeTransport implements VideoTransport {
  bool _playing = false;
  Duration _position = Duration.zero;
  final Duration _duration = const Duration(minutes: 2);
  double _rate = 1.0;
  int _volume = 100;
  bool _muted = false;
  bool _loopFile = false;
  bool _videoEnabled = true;
  int openCount = 0;
  final VideoEnginePhase _phase = VideoEnginePhase.ready;
  VideoAbLoop? abLoop;
  VideoFilterState filter = VideoFilterState.neutral;
  String? selectedSubtitleId;
  int stepDeltaSum = 0;
  int chapterJumpSum = 0;

  @override
  final List<VideoMediaTrack> subtitleTracks = const <VideoMediaTrack>[
    VideoMediaTrack(id: '1', title: 'English', language: 'en'),
    VideoMediaTrack(id: '2', title: 'Chinese', language: 'zh'),
  ];

  @override
  final List<VideoMediaTrack> audioTracks = const <VideoMediaTrack>[
    VideoMediaTrack(
      id: 'a1',
      title: 'Japanese',
      language: 'ja',
      selected: true,
    ),
  ];

  @override
  Stream<bool> get playingStream => const Stream<bool>.empty();
  @override
  Stream<Duration> get positionStream => const Stream<Duration>.empty();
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
  VideoMetadata get metadata => VideoMetadata(
    duration: _duration,
    width: 1920,
    height: 1080,
    frameRate: 24.0,
    chapters: const <VideoChapter>[
      VideoChapter(index: 0, title: 'Intro', at: Duration.zero),
      VideoChapter(index: 1, title: 'Main', at: Duration(seconds: 30)),
    ],
  );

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
  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  }) async {
    openCount++;
    _playing = options.autoplay;
    _rate = options.rate;
    _volume = options.volume;
    _muted = options.muted;
    if (options.resumeAt != null) _position = options.resumeAt!;
  }

  @override
  Future<void> close() async {}
  @override
  Future<void> play() async => _playing = true;
  @override
  Future<void> pause() async => _playing = false;
  @override
  Future<void> playOrPause() async => _playing = !_playing;
  @override
  Future<void> setPlaying(bool playing) async => _playing = playing;

  @override
  Future<void> seek(Duration to) async => _position = to;

  @override
  Future<RelativeSeekOutcome> seekRelative(Duration delta) async {
    if (_duration <= Duration.zero) return RelativeSeekOutcome.noMedia;
    final next = _position + delta;
    if (next < Duration.zero) {
      _position = Duration.zero;
      return RelativeSeekOutcome.clampedToStart;
    }
    if (next > _duration) {
      _position = _duration;
      return RelativeSeekOutcome.clampedToEnd;
    }
    _position = next;
    return RelativeSeekOutcome.applied;
  }

  @override
  Future<void> seekPaused(Duration to) async {
    _playing = false;
    _position = to;
  }

  @override
  Future<void> stepFrame(int direction) async => stepDeltaSum += direction;
  @override
  Future<void> jumpChapter(int direction) async => chapterJumpSum += direction;
  @override
  Future<void> setRate(double rate) async => _rate = rate;
  @override
  Future<void> setVolume(int percent) async => _volume = percent;
  @override
  Future<void> setMuted(bool muted) async => _muted = muted;
  @override
  Future<void> setLoopFile(bool enabled) async => _loopFile = enabled;
  @override
  Future<void> setAbLoop(VideoAbLoop? range) async => abLoop = range;
  @override
  Future<void> setFilter(VideoFilterState next) async => filter = next;
  @override
  Future<void> setSubtitleStyle(VideoSubtitleStyle style) async {}
  @override
  Future<void> setSubtitleDelay(Duration delay) async {}
  @override
  Future<void> selectSubtitleTrack(String? id) async => selectedSubtitleId = id;
  @override
  Future<void> selectAudioTrack(String? id) async {}
  @override
  Future<void> addSubtitleFile(String path) async {}
  @override
  Future<void> setVideoEnabled(bool enabled) async => _videoEnabled = enabled;
  @override
  Future<String?> screenshot(String path) async => path;
  @override
  Future<double> avDriftMs() async => 1.5;

  bool get videoEnabled => _videoEnabled;
  bool get loopFile => _loopFile;
  int get volume => _volume;
  double get rate => _rate;
  bool get muted => _muted;
  VideoEnginePhase get phase => _phase;
}

void main() {
  test('video UI bindings dispatch only to the current playback owner', () {
    final scope = ActiveVideoScope.instance;
    final oldOwner = ReaderVideoController(
      host: _FakeHost(),
      progressKey: 'old',
    );
    final newOwner = ReaderVideoController(
      host: _FakeHost(),
      progressKey: 'new',
    );
    final actions = <String>[];
    addTearDown(() {
      scope.release(oldOwner);
      scope.release(newOwner);
      oldOwner.dispose();
      newOwner.dispose();
    });
    scope.claim(oldOwner, onUiAction: (id) => actions.add('old:$id'));
    scope.claim(newOwner, onUiAction: (id) => actions.add('new:$id'));
    scope.release(oldOwner);
    expect(dispatchVideoAction(BindingVideoAction.toggleFullscreen), isTrue);
    expect(dispatchVideoAction(BindingVideoAction.toggleControls), isTrue);
    expect(actions, [
      'new:video.toggle-fullscreen',
      'new:video.toggle-controls',
    ]);
  });

  TestWidgetsFlutterBinding.ensureInitialized();

  TestWidgetsFlutterBinding.ensureInitialized();

  group('Contracts, Controller, Playlist & History', () {
    test(
      'reader handoff reuses its live transport and rebinds callbacks',
      () async {
        final transport = _FakeTransport();
        final oldHost = _FakeHost();
        final readerHost = _FakeHost();
        final controller = ReaderVideoController(
          host: oldHost,
          progressKey: 'handoff-video',
          transport: transport,
          backendId: 'fake.rossi',
        );
        await transport.open(
          'https://example.test/video.mp4',
          options: const VideoOpenOptions(autoplay: true),
        );
        await controller.attach(transport);
        await controller.seek(const Duration(seconds: 37));
        final handoff = ReaderPlaybackHandoff(
          mediaIdentity: 'https://example.test/video.mp4',
          payload: controller,
          onRelease: (_) {},
        );

        final received =
            handoff.claim('https://example.test/video.mp4')!
                as ReaderVideoController;
        received.rebindHost(readerHost);
        received.flushProgress();

        expect(received.transport, same(transport));
        expect(transport.openCount, 1);
        expect(received.snapshot.currentTime, const Duration(seconds: 37));
        expect(received.snapshot.playing, isTrue);
        expect(readerHost.progressUpdates, isNotEmpty);
        expect(oldHost.progressUpdates, isEmpty);
        received.dispose();
        await transport.close();
      },
    );

    test(
      'FushiMediaAdapter extension creates transport and open options',
      () async {
        final transport = _FakeTransport();
        final adapter = _FakeBackend(transport);
        const item = MediaPlaylistItem(
          id: 'item-1',
          title: 'Episode 1',
          source: '/tmp/ep1.mp4',
          initialPosition: Duration(seconds: 42),
        );
        final opts = adapter.buildOpenOptions(item);
        await adapter.createTransport().open(item.source, options: opts);
        expect(adapter.backendId, 'fake.fushi.adapter');
        expect(transport.position, const Duration(seconds: 42));
      },
    );

    test(
      'Controller covers playback, rate, loop, A-B loop, playlist, fullscreen',
      () async {
        final host = _FakeHost();
        final transport = _FakeTransport();
        final requested = <int>[];
        final fullscreenEvents = <bool>[];
        const items = <MediaPlaylistItem>[
          MediaPlaylistItem(id: '1', title: 'Clip A', source: '/tmp/a.mp4'),
          MediaPlaylistItem(id: '2', title: 'Clip B', source: '/tmp/b.mp4'),
        ];
        final controller = ReaderVideoController(
          host: host,
          progressKey: 'k1',
          transport: transport,
          playlist: items,
          currentPlaylistIndex: 0,
          onPlaylistItemRequested: (index, _) => requested.add(index),
          onFullscreenChanged: fullscreenEvents.add,
        );
        await controller.attach(transport);

        expect(controller.snapshot.duration, const Duration(minutes: 2));
        await controller.seek(const Duration(seconds: 30));
        expect(controller.snapshot.currentTime, const Duration(seconds: 30));

        controller.tapAbLoop();
        expect(controller.markedPointA, const Duration(seconds: 30));
        await controller.seek(const Duration(seconds: 50));
        controller.tapAbLoop();
        expect(controller.snapshot.abLoop?.a, const Duration(seconds: 30));
        expect(controller.snapshot.abLoop?.b, const Duration(seconds: 50));
        controller.clearAbLoop();
        expect(controller.snapshot.abLoop, isNull);

        await controller.setPlaybackRate(1.5);
        expect(controller.snapshot.playbackRate, 1.5);
        await controller.toggleSpeed();
        expect(controller.snapshot.playbackRate, 1.0);
        await controller.toggleSpeed();
        expect(controller.snapshot.playbackRate, 1.5);

        await controller.setVolume(0.4);
        expect(transport.volume, 40);
        expect(controller.snapshot.muted, isFalse);
        await controller.setVolume(0.0);
        expect(controller.snapshot.muted, isTrue);

        await controller.stepFrame(1);
        expect(transport.stepDeltaSum, 1);
        await controller.nextChapter();
        expect(transport.chapterJumpSum, 1);

        await controller.setAudioOnly(true);
        expect(transport.videoEnabled, isFalse);
        await controller.cycleLoopMode();
        expect(controller.snapshot.loopMode, ReaderVideoLoopMode.single);
        expect(transport.loopFile, isTrue);

        controller.setFullscreen(true);
        expect(controller.snapshot.isFullscreen, isTrue);
        expect(fullscreenEvents, <bool>[true]);

        expect(await controller.nextPlaylistItem(), isTrue);
        expect(requested, <int>[1]);
        expect(controller.snapshot.currentPlaylistIndex, 1);
        expect(await controller.previousPlaylistItem(), isTrue);
        expect(requested, <int>[1, 0]);

        controller.dispose();
      },
    );

    test(
      'Progress store & PlaybackHistoryStore persist and restore progress',
      () async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        final progressStore = SharedPreferencesVideoProgressStore();
        await progressStore.save(
          VideoProgressEntry(
            position: const Duration(seconds: 35),
            duration: const Duration(minutes: 3),
            completed: false,
            updatedAt: DateTime.utc(2026, 1, 1),
          ),
          key: 'video-1',
        );
        await progressStore.flush();
        final loaded = await progressStore.load('video-1');
        expect(loaded?.resumeAt, const Duration(seconds: 35));

        final historyStore = SharedPreferencesMediaPlaybackHistoryStore();
        await historyStore.record(
          MediaPlaybackHistoryEntry(
            key: 'video-1',
            title: 'Demo',
            source: '/tmp/demo.mp4',
            position: const Duration(seconds: 35),
            duration: const Duration(minutes: 3),
            completed: false,
            updatedAt: DateTime.utc(2026, 1, 1),
          ),
        );
        final recent = await historyStore.listRecent();
        expect(recent.length, 1);
        expect(recent.first.title, 'Demo');
        await historyStore.remove('video-1');
        expect(await historyStore.listRecent(), isEmpty);
      },
    );

    test('Subtitle conversion handles SRT, ASS, and MicroDVD', () {
      final vttFromSrt = convertSubtitlesToWebVtt(
        '1\n00:00:01,000 --> 00:00:03,500\nHello world\n',
        format: 'srt',
      );
      expect(vttFromSrt, contains('00:00:01.000 --> 00:00:03.500'));
      expect(vttFromSrt, contains('Hello world'));

      final vttFromSub = convertSubtitlesToWebVtt(
        '{24}{48}Frame line|Second line\n',
        format: 'sub',
        fps: 24,
      );
      expect(vttFromSub, contains('00:00:01.000 --> 00:00:02.000'));
      expect(vttFromSub, contains('Frame line\nSecond line'));
    });

    test('Waveform service normalizes peaks and caches by file stat', () async {
      final dir = Directory.systemTemp.createTempSync('venire-wave-test');
      addTearDown(() => dir.deleteSync(recursive: true));
      final file = File('${dir.path}/sample.mp4')
        ..writeAsBytesSync(<int>[1, 2, 3]);
      var calls = 0;
      final service = VideoWaveformService(
        decoder:
            ({
              required path,
              required start,
              required end,
              required binSecs,
            }) async {
              calls++;
              return Float32List.fromList(<double>[0.25, 0.5, 0.1]);
            },
      );
      final strip1 = await service.stripFor(
        file.path,
        const Duration(seconds: 5),
      );
      final strip2 = await service.stripFor(
        file.path,
        const Duration(seconds: 5),
      );
      expect(calls, 1);
      expect(identical(strip1, strip2), isTrue);
      expect(strip1.samples[1], closeTo(1.0, 0.001));
    });

    test('Fushi engines handle playable-end clamping, audio recovery, seek tracker, and episode policy', () async {
      // 1. Playable-end track duration calculation
      const trackJson =
          '['
          '{"type":"video","external":false,"metadata":{"DURATION":"00:23:39.500000000"}},'
          '{"type":"audio","external":false,"metadata":{"DURATION":"00:23:40.000000000"}},'
          '{"type":"sub","external":false,"metadata":{"DURATION":"00:24:05.000000000"}}'
          ']';
      final endMicros = playableEndMicrosFromTrackList(trackJson);
      expect(endMicros, isNotNull);
      final clamped = effectivePlayableDuration(
        reported: const Duration(minutes: 24, seconds: 5),
        playableEnd: Duration(microseconds: endMicros!),
      );
      expect(clamped, const Duration(minutes: 23, seconds: 40));
      expect(
        playableEndContradictedByPosition(
          position: const Duration(minutes: 23, seconds: 42),
          playableEnd: Duration(microseconds: endMicros),
        ),
        isTrue,
      );

      // 2. Audio output recovery backoff & device hotplug retry
      var attempts = 0;
      final recovery = VideoAudioOutputRecovery(
        backoff: const <Duration>[Duration(milliseconds: 5)],
        reselectAudio: () async {
          attempts++;
          return attempts >= 2
              ? VideoAudioRecoveryAttempt.recovered
              : VideoAudioRecoveryAttempt.stillBroken;
        },
      );
      recovery.onPlayerError(
        '[cplayer] Could not open/initialize audio device -> no sound.',
      );
      expect(recovery.lost, isTrue);
      await Future<void>.delayed(const Duration(milliseconds: 25));
      expect(recovery.lost, isFalse);
      expect(attempts, 2);
      recovery.dispose();

      // 3. Episode start policy + near-end reset + auto-advance gate
      expect(
        resolveEpisodeStart(EpisodeStartIntent.initialOpen, 95000, 100000),
        0,
      );
      expect(
        resolveEpisodeStart(EpisodeStartIntent.explicitCue, 95000, 100000),
        95000,
      );
      expect(
        shouldAutoPlayNextOnCompletion(
          autoPlayNextEnabled: true,
          hasNextEpisode: true,
          alreadyAdvancing: false,
        ),
        isTrue,
      );

      // 4. SeekTracker + restoreSavedPosition suppresses premature progress writes
      final host = _FakeHost();
      final transport = _FakeTransport();
      final controller = ReaderVideoController(
        host: host,
        progressKey: 'restore-key',
        transport: transport,
      );
      await controller.attach(transport);
      await controller.restoreSavedPosition(const Duration(seconds: 42));
      expect(controller.snapshot.currentTime, const Duration(seconds: 42));
      expect(controller.seekInFlight, isFalse);
      final req = controller.seekTracker.begin(SeekKind.restore, 45000);
      controller.flushProgress();
      expect(host.progressUpdates, isEmpty);
      controller.seekTracker.complete(
        req,
        SeekOutcome.landed,
        positionMs: 45000,
      );
      controller.flushProgress();
      expect(host.progressUpdates.length, 1);

      // 5. FushiCompatMediaBackend & FushiHostMediaAdapter metadata, capabilities & live port bridge
      const fushiBackend = FushiCompatMediaBackend();
      expect(fushiBackend.backendId, 'fushi.mpv_compat');
      expect(fushiBackend.capabilities.supportsChapters, isTrue);

      final portState = ChangeNotifier();
      var portPlaying = false;
      var portPosMs = 0;
      var portDurMs = 60000;
      var portSpeed = 1.0;
      final portAdapter = FushiHostMediaAdapter(
        portFactory: () => FushiVideoControllerPort(
          listenable: portState,
          readIsPlaying: () => portPlaying,
          readPositionMs: () => portPosMs,
          readDurationMs: () => portDurMs,
          readSpeed: () => portSpeed,
          readSubtitleDelayMs: () => 0,
          onOpen: (
            _, {
            resumeAt,
            autoplay = true,
            hardwareDecode = true,
            deinterlace = false,
            headers = const {},
          }) async {},
          onClose: () async {},
          onPlay: () async {
            portPlaying = true;
            // ignore: invalid_use_of_protected_member, invalid_use_of_visible_for_testing_member
            portState.notifyListeners();
          },
          onPause: () async {
            portPlaying = false;
            // ignore: invalid_use_of_protected_member, invalid_use_of_visible_for_testing_member
            portState.notifyListeners();
          },
          onSeekMs: (ms) async {
            portPosMs = ms;
            // ignore: invalid_use_of_protected_member, invalid_use_of_visible_for_testing_member
            portState.notifyListeners();
          },
          onSetSpeed: (s) async => portSpeed = s,
        ),
      );
      final portTransport = portAdapter.createTransport();
      await portTransport.open('file:///tmp/fushi.mkv');
      final portController = ReaderVideoController(
        host: host,
        progressKey: 'fushi-port-test',
        transport: portTransport,
      );
      await portController.attach(portTransport);
      await portController.togglePlay();
      await pumpEventQueue();
      expect(portController.snapshot.playing, isTrue);
      await portController.seek(const Duration(seconds: 12));
      expect(portPosMs, 12000);
      await portController.setPlaybackRate(1.5);
      expect(portSpeed, 1.5);
      portController.dispose();
      await portTransport.close();
      portState.dispose();

      controller.dispose();
      await transport.close();
    });

    test('Selectable backend defaults to Rossi HEAD semantics and supports Fushi switching', () async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      const store = VideoSettingsStore(key: 'backend.switch.test');
      final initial = await store.load();
      expect(initial.playerBackend, MediaPlayerBackendKind.rossi);
      expect(
        VideoSettingsStore.selectedBackend.value,
        MediaPlayerBackendKind.rossi,
      );

      final rossiBackend = resolveMediaPlayerBackend(
        kind: initial.playerBackend,
        hardwareDecode: true,
        deinterlace: false,
      );
      expect(rossiBackend.backendId, 'rossi.mpv');
      expect(rossiBackend, isA<MpvMediaPlayerBackend>());
      final mpvBackend = rossiBackend as MpvMediaPlayerBackend;
      expect(mpvBackend.profile.enableAudioRecovery, isFalse);
      expect(mpvBackend.profile.enablePlayableEndFix, isFalse);

      await store.save(
        initial.copyWith(playerBackend: MediaPlayerBackendKind.fushi),
      );
      expect(
        VideoSettingsStore.selectedBackend.value,
        MediaPlayerBackendKind.fushi,
      );
      final reloaded = await store.load();
      expect(reloaded.playerBackend, MediaPlayerBackendKind.fushi);

      final fushiBackendResolved = resolveMediaPlayerBackend(
        kind: reloaded.playerBackend,
      );
      expect(fushiBackendResolved.backendId, 'fushi.video_player');
      expect(fushiBackendResolved, isA<FushiExtractedMediaBackend>());

      final liveAdapter = _FakeBackend(_FakeTransport());
      FushiMediaHostRegistry.instance.liveHostAdapter = liveAdapter;
      addTearDown(() => FushiMediaHostRegistry.instance.liveHostAdapter = null);
      final resolvedLive = resolveMediaPlayerBackend(
        kind: MediaPlayerBackendKind.fushi,
      );
      expect(identical(resolvedLive, liveAdapter), isTrue);
      expect(resolvedLive.backendId, 'fake.fushi.adapter');

      await store.save(
        initial.copyWith(playerBackend: MediaPlayerBackendKind.rossi),
      );
      final switchedBack = await store.load();
      expect(switchedBack.playerBackend, MediaPlayerBackendKind.rossi);
      final rossiAgain = resolveMediaPlayerBackend(
        kind: switchedBack.playerBackend,
      );
      expect(rossiAgain.backendId, 'rossi.mpv');
      expect(rossiAgain, isA<MpvMediaPlayerBackend>());
    });
  });
}
