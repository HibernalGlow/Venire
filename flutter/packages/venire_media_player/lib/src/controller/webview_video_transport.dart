/// WebView-backed [VideoTransport] and [MediaPlayerBackend] powered by a
/// private same-origin [WebViewVideoSession] and HTML5 `<video>` bridge.
library;

import 'dart:async';

import 'package:flutter/foundation.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/service/webview_video_session.dart';

typedef WebViewJsExecutor = Future<void> Function(String script);

/// Playback backend that renders via the platform WebView (WKWebView / Chromium)
/// without initializing libmpv or loading any native media libraries.
class WebViewMediaPlayerBackend implements MediaPlayerBackend {
  const WebViewMediaPlayerBackend();

  @override
  String get backendId => 'webview.html5';

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities(
    supportsSubtitles: false,
    supportsExternalSubtitles: false,
    supportsChapters: false,
    supportsFilters: false,
    supportsAudioTracks: false,
    supportsFrameStep: false,
    supportsScreenshot: false,
    supportsPiP: true,
  );

  @override
  WebViewVideoTransport createTransport() => WebViewVideoTransport();
}

/// [VideoTransport] bridging a local [WebViewVideoSession] loopback server
/// and the embedded HTML5 `<video>` element to [ReaderVideoController].
class WebViewVideoTransport implements VideoTransport {
  WebViewVideoTransport({this.startupTimeout = const Duration(seconds: 20)});

  final Duration startupTimeout;

  final StreamController<bool> _playingCtrl =
      StreamController<bool>.broadcast();
  final StreamController<Duration> _positionCtrl =
      StreamController<Duration>.broadcast();
  final StreamController<Duration> _durationCtrl =
      StreamController<Duration>.broadcast();
  final StreamController<bool> _completedCtrl =
      StreamController<bool>.broadcast();
  final StreamController<VideoEnginePhase> _phaseCtrl =
      StreamController<VideoEnginePhase>.broadcast();
  final StreamController<bool> _bufferingCtrl =
      StreamController<bool>.broadcast();

  final ValueNotifier<Uri?> pageUriListenable = ValueNotifier<Uri?>(null);

  WebViewVideoSession? _session;
  WebViewJsExecutor? _jsExecutor;
  final List<String> _pendingScripts = <String>[];

  VideoMetadata _metadata = VideoMetadata.unknown;
  Duration _position = Duration.zero;
  Duration _duration = Duration.zero;
  Duration _bufferedPosition = Duration.zero;
  bool _playing = false;
  bool _buffering = false;
  bool _seeking = false;
  bool _completed = false;
  bool _closed = false;
  VideoEnginePhase _phase = VideoEnginePhase.idle;
  String? _failure;

  int _openGeneration = 0;
  VideoOpenOptions _options = const VideoOpenOptions();
  bool _appliedInitialOptions = false;
  Timer? _startupTimer;
  Timer? _seekClear;

  WebViewVideoSession? get session => _session;

  @override
  Stream<bool> get playingStream => _playingCtrl.stream;
  @override
  Stream<Duration> get positionStream => _positionCtrl.stream;
  @override
  Stream<Duration> get durationStream => _durationCtrl.stream;
  @override
  Stream<bool> get completedStream => _completedCtrl.stream;
  @override
  Stream<VideoEnginePhase> get phaseStream => _phaseCtrl.stream;
  @override
  Stream<bool> get bufferingStream => _bufferingCtrl.stream;

  @override
  VideoMetadata get metadata => _metadata;
  @override
  Duration get position => _position;
  @override
  Duration get duration => _duration;
  @override
  Duration get bufferedPosition => _bufferedPosition;
  @override
  bool get isPlaying => _playing;
  @override
  bool get isBuffering => _buffering;
  @override
  bool get isSeeking => _seeking;
  @override
  String? get failureReason => _failure;
  @override
  List<VideoMediaTrack> get subtitleTracks => const <VideoMediaTrack>[];
  @override
  List<VideoMediaTrack> get audioTracks => const <VideoMediaTrack>[];

  void attachBridge(WebViewJsExecutor executor) {
    if (_closed) return;
    _jsExecutor = executor;
    if (_pendingScripts.isEmpty) return;
    final queued = List<String>.of(_pendingScripts);
    _pendingScripts.clear();
    for (final script in queued) {
      unawaited(_runJs(script));
    }
  }

  void detachBridge(WebViewJsExecutor executor) {
    if (identical(_jsExecutor, executor)) {
      _jsExecutor = null;
    }
  }

  void reportSurfaceFailure(String message) {
    if (_closed) return;
    _fail(_session?.lastUpstreamError ?? message);
  }

  void handleJsEvent(Map<String, Object?> payload) {
    if (_closed) return;
    final type = payload['type'] as String? ?? '';
    final playing = payload['playing'] == true;
    final currentSec = _asDouble(payload['currentTime']);
    final durationSec = _asDouble(payload['duration']);
    final bufferedSec = _asDouble(payload['bufferedEnd']);
    final buffering = payload['buffering'] == true;
    final ended = payload['ended'] == true;
    final width = _asInt(payload['width']);
    final height = _asInt(payload['height']);

    if (durationSec > 0) {
      final nextDuration = Duration(milliseconds: (durationSec * 1000).round());
      if (nextDuration != _duration) {
        _duration = nextDuration;
        if (!_durationCtrl.isClosed) _durationCtrl.add(nextDuration);
      }
      _metadata = VideoMetadata(
        duration: _duration,
        width: width > 0 ? width : _metadata.width,
        height: height > 0 ? height : _metadata.height,
      );
    } else if (width > 0 && height > 0) {
      _metadata = VideoMetadata(
        duration: _duration,
        width: width,
        height: height,
      );
    }

    if (bufferedSec >= 0) {
      _bufferedPosition = Duration(milliseconds: (bufferedSec * 1000).round());
    }

    final nextPos = Duration(
      milliseconds: (currentSec.clamp(0.0, double.infinity) * 1000).round(),
    );
    if (nextPos != _position) {
      _position = nextPos;
      if (!_positionCtrl.isClosed) _positionCtrl.add(nextPos);
    }

    if (playing != _playing) {
      _playing = playing;
      if (!_playingCtrl.isClosed) _playingCtrl.add(playing);
    }

    if (buffering != _buffering) {
      _buffering = buffering;
      if (!_bufferingCtrl.isClosed) _bufferingCtrl.add(buffering);
    }

    if (ended != _completed) {
      _completed = ended;
      if (!_completedCtrl.isClosed) _completedCtrl.add(ended);
    }

    if (type == 'error') {
      final code = _asInt(payload['errorCode']);
      final msg = (payload['errorMessage'] as String?)?.trim() ?? '';
      final upstream = _session?.lastUpstreamError;
      final reason = upstream ??
          (msg.isNotEmpty
              ? msg
              : switch (code) {
                  1 => 'Playback aborted',
                  2 => 'Network error while loading video',
                  3 => 'Video decoding error',
                  4 => 'Video format or source not supported by WebView',
                  _ => 'WebView playback error',
                });
      _fail(reason);
      return;
    }

    if (type == 'loadedmetadata' ||
        type == 'canplay' ||
        type == 'playing' ||
        _duration > Duration.zero) {
      _startupTimer?.cancel();
      if (!_appliedInitialOptions) {
        _appliedInitialOptions = true;
        unawaited(_applyInitialOptions());
      }
      if (_phase != VideoEnginePhase.failed) {
        _setPhase(VideoEnginePhase.ready);
      }
    }
  }

  Future<void> _applyInitialOptions() async {
    if (_closed) return;
    await setVolume(_options.volume);
    await setMuted(_options.muted);
    if (_options.rate != 1.0) await setRate(_options.rate);
    final resume = _options.resumeAt;
    if (resume != null && resume > Duration.zero) {
      await seek(resume);
    }
    if (_options.autoplay) {
      await play();
    } else {
      await pause();
    }
  }

  void _setPhase(VideoEnginePhase next) {
    if (_closed || _phase == next) return;
    _phase = next;
    if (!_phaseCtrl.isClosed) _phaseCtrl.add(next);
  }

  void _fail(String reason) {
    if (_closed) return;
    _startupTimer?.cancel();
    _failure = reason;
    if (_buffering) {
      _buffering = false;
      if (!_bufferingCtrl.isClosed) _bufferingCtrl.add(false);
    }
    if (_playing) {
      _playing = false;
      if (!_playingCtrl.isClosed) _playingCtrl.add(false);
    }
    _setPhase(VideoEnginePhase.failed);
  }

  @override
  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  }) async {
    if (_closed) return;
    final generation = ++_openGeneration;
    _startupTimer?.cancel();
    _failure = null;
    _options = options;
    _appliedInitialOptions = false;
    _completed = false;
    _playing = false;
    _buffering = false;
    _position = Duration.zero;
    _duration = Duration.zero;
    _bufferedPosition = Duration.zero;
    _metadata = VideoMetadata.unknown;
    _pendingScripts.clear();
    _setPhase(VideoEnginePhase.opening);

    final oldSession = _session;
    _session = null;
    pageUriListenable.value = null;
    if (oldSession != null) {
      await oldSession.close();
    }
    if (_closed || generation != _openGeneration) return;

    try {
      final session = await WebViewVideoSession.start(
        source: uri,
        headers: options.headers,
        autoplay: options.autoplay,
        playbackError: 'Unable to play media',
        useNativeControls: false,
        onUpstreamError: (err) {
          if (!_closed && generation == _openGeneration) {
            _failure ??= err;
          }
        },
      );
      if (_closed || generation != _openGeneration) {
        await session.close();
        return;
      }
      _session = session;
      pageUriListenable.value = session.pageUri;
      _setPhase(VideoEnginePhase.prerolling);
      _startupTimer = Timer(startupTimeout, () {
        if (_closed || generation != _openGeneration) return;
        if (_phase == VideoEnginePhase.opening ||
            _phase == VideoEnginePhase.prerolling) {
          _fail(
            _session?.lastUpstreamError ??
                'Timed out waiting for WebView video',
          );
        }
      });
    } catch (e) {
      if (!_closed && generation == _openGeneration) {
        _fail(e.toString());
      }
    }
  }

  Future<void> _runJs(String script) async {
    if (_closed) return;
    final executor = _jsExecutor;
    if (executor == null) {
      if (_pendingScripts.length < 32) _pendingScripts.add(script);
      return;
    }
    try {
      await executor(script);
    } catch (_) {
      // Never allow a disposed or crashed WebView to throw uncaught errors.
    }
  }

  @override
  Future<void> play() => _runJs('window.__venirePlayer?.play();');

  @override
  Future<void> pause() => _runJs('window.__venirePlayer?.pause();');

  @override
  Future<void> playOrPause() => _playing ? pause() : play();

  @override
  Future<void> setPlaying(bool playing) => playing ? play() : pause();

  @override
  Future<void> seek(Duration to) async {
    _seeking = true;
    _seekClear?.cancel();
    _seekClear = Timer(const Duration(milliseconds: 500), () {
      _seeking = false;
    });
    final seconds = (to.inMilliseconds / 1000.0).clamp(0.0, double.infinity);
    _position = to;
    if (!_positionCtrl.isClosed) _positionCtrl.add(to);
    await _runJs('window.__venirePlayer?.seek(${seconds.toStringAsFixed(3)});');
  }

  @override
  Future<RelativeSeekOutcome> seekRelative(Duration delta) async {
    if (_duration <= Duration.zero) return RelativeSeekOutcome.noMedia;
    final next = _position + delta;
    if (next < Duration.zero) {
      await seek(Duration.zero);
      return RelativeSeekOutcome.clampedToStart;
    }
    if (next > _duration) {
      await seek(_duration);
      return RelativeSeekOutcome.clampedToEnd;
    }
    await seek(next);
    return RelativeSeekOutcome.applied;
  }

  @override
  Future<void> seekPaused(Duration to) async {
    if (_playing) await pause();
    await seek(to);
  }

  @override
  Future<void> stepFrame(int direction) async {
    await seekRelative(Duration(milliseconds: direction < 0 ? -40 : 40));
  }

  @override
  Future<void> jumpChapter(int direction) async {}

  @override
  Future<void> setRate(double rate) =>
      _runJs('window.__venirePlayer?.setRate(${rate.toStringAsFixed(3)});');

  @override
  Future<void> setVolume(int percent) {
    final normalized = (percent.clamp(0, 100) / 100.0).toStringAsFixed(3);
    return _runJs('window.__venirePlayer?.setVolume($normalized);');
  }

  @override
  Future<void> setMuted(bool muted) =>
      _runJs('window.__venirePlayer?.setMuted(${muted ? 'true' : 'false'});');

  @override
  Future<void> setLoopFile(bool enabled) =>
      _runJs('window.__venirePlayer?.setLoop(${enabled ? 'true' : 'false'});');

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

  @override
  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    ++_openGeneration;
    _startupTimer?.cancel();
    _seekClear?.cancel();
    final executor = _jsExecutor;
    _jsExecutor = null;
    _pendingScripts.clear();
    if (executor != null) {
      try {
        await executor('window.__venirePlayer?.dispose();');
      } catch (_) {}
    }
    final session = _session;
    _session = null;
    pageUriListenable.value = null;
    pageUriListenable.dispose();
    if (session != null) {
      await session.close();
    }
    await Future.wait<void>(<Future<void>>[
      _playingCtrl.close(),
      _positionCtrl.close(),
      _durationCtrl.close(),
      _completedCtrl.close(),
      _phaseCtrl.close(),
      _bufferingCtrl.close(),
    ]);
  }

  static double _asDouble(Object? value) =>
      value is num ? value.toDouble() : 0.0;

  static int _asInt(Object? value) => value is num ? value.toInt() : 0;
}
