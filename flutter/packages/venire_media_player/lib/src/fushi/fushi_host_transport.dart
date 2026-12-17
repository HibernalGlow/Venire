/// Runtime adapter connecting the playback-kit `fushi_video_player` package's
/// [FushiVideoControllerPort] into `venire_media_player`'s [VideoTransport].
library;

import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:fushi_video_player/fushi_video_player.dart';
import 'package:media_kit/media_kit.dart' show SubtitleTrack, AudioTrack;
import 'package:media_kit_video/media_kit_video.dart' show VideoController;

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/controller/mpv_video_transport.dart';
import 'package:venire_media_player/src/model/web_media_source.dart';

/// Concrete [VideoTransport] backed directly by a [FushiVideoControllerPort]
/// bridged to Fushi's live `VideoPlayerController`.
class FushiHostVideoTransport implements VideoTransport {
  FushiHostVideoTransport(
    this.port, {
    this.prerollTimeout = const Duration(seconds: 20),
  });

  final FushiVideoControllerPort port;
  final Duration prerollTimeout;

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

  final ValueNotifier<int> tracksRevision = ValueNotifier(0);
  final List<StreamSubscription<dynamic>> _playerSubs =
      <StreamSubscription<dynamic>>[];

  bool _attached = false;
  bool _closed = false;
  int _openGeneration = 0;
  bool? _lastPlaying;
  bool? _lastCompleted;
  bool _buffering = false;
  Duration _bufferedPosition = Duration.zero;
  Duration? _lastPos;
  Duration? _lastDur;
  String? _lastTrackSignature;
  String? _localFailure;
  String? _lastNetworkLogError;
  Timer? _startupTimer;
  VideoEnginePhase _phase = VideoEnginePhase.idle;

  VideoController? get videoController => port.readVideoController?.call();

  void _attachPlayerStreams() {
    if (_playerSubs.isNotEmpty) return;
    final player = videoController?.player;
    if (player == null) return;
    _playerSubs.add(
      player.stream.buffering.listen((value) {
        if (_closed || _buffering == value) return;
        _buffering = value;
        if (!_bufferingCtrl.isClosed) _bufferingCtrl.add(value);
      }),
    );
    _playerSubs.add(
      player.stream.buffer.listen((buffered) {
        if (!_closed) _bufferedPosition = buffered;
      }),
    );
    _playerSubs.add(
      player.stream.log.listen((entry) {
        if (_closed) return;
        final classified = classifyMpvNetworkFailure(entry.text);
        if (classified != null) {
          _lastNetworkLogError = classified;
          if (isFatalMpvHttpStatus(classified) &&
              (_phase == VideoEnginePhase.opening ||
                  _phase == VideoEnginePhase.prerolling)) {
            _fail(classified);
          }
        }
      }),
    );
  }

  void _fail(String reason) {
    if (_closed) return;
    _startupTimer?.cancel();
    _localFailure = reason;
    if (_buffering) {
      _buffering = false;
      if (!_bufferingCtrl.isClosed) _bufferingCtrl.add(false);
    }
    _setPhase(VideoEnginePhase.failed);
  }

  void _syncFromPort() {
    if (_closed) return;
    final portFailure = port.readFailureReason?.call();
    if (portFailure != null && portFailure.trim().isNotEmpty) {
      final classified =
          _lastNetworkLogError ??
          classifyMpvNetworkFailure(portFailure) ??
          portFailure;
      _fail(classified);
      return;
    }
    final playing = port.isPlaying;
    if (_lastPlaying != playing && !_playingCtrl.isClosed) {
      _lastPlaying = playing;
      _playingCtrl.add(playing);
    }
    final completed = port.readCompleted?.call() ?? false;
    if (_lastCompleted != completed && !_completedCtrl.isClosed) {
      _lastCompleted = completed;
      _completedCtrl.add(completed);
    }
    final pos = position;
    if (!_positionCtrl.isClosed &&
        (_lastPos == null ||
            !playing ||
            (pos - _lastPos!).abs() >= const Duration(milliseconds: 200))) {
      _lastPos = pos;
      _positionCtrl.add(pos);
    }
    final dur = duration;
    if (_lastDur != dur && !_durationCtrl.isClosed) {
      _lastDur = dur;
      _durationCtrl.add(dur);
    }
    final trackSig = _computeTrackSignature();
    if (trackSig != _lastTrackSignature) {
      _lastTrackSignature = trackSig;
      tracksRevision.value++;
    }
    final hasMedia =
        dur > Duration.zero ||
        pos > Duration.zero ||
        (port.readWidth?.call() ?? 0) > 0;
    if (hasMedia &&
        (_phase == VideoEnginePhase.opening ||
            _phase == VideoEnginePhase.prerolling)) {
      _startupTimer?.cancel();
      _setPhase(VideoEnginePhase.ready);
    }
  }

  String _computeTrackSignature() {
    final subs = subtitleTracks
        .map((t) => '${t.id}:${t.selected}')
        .join(',');
    final auds = audioTracks.map((t) => '${t.id}:${t.selected}').join(',');
    return '$subs|$auds';
  }

  void _setPhase(VideoEnginePhase next) {
    if (_closed || _phase == next) return;
    _phase = next;
    if (!_phaseCtrl.isClosed) _phaseCtrl.add(next);
  }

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
  VideoMetadata get metadata {
    final chapters =
        port.readChapters
            ?.call()
            .map(
              (c) => VideoChapter(index: c.index, title: c.title, at: c.start),
            )
            .toList(growable: false) ??
        const <VideoChapter>[];
    return VideoMetadata(
      duration: duration,
      width: port.readWidth?.call() ?? 0,
      height: port.readHeight?.call() ?? 0,
      frameRate: port.readFrameRate?.call(),
      bitrateKbps: port.readBitrateKbps?.call(),
      videoCodec: port.readVideoCodec?.call(),
      audioCodec: port.readAudioCodec?.call(),
      rotate: port.readRotate?.call(),
      chapters: chapters,
    );
  }

  @override
  Duration get position =>
      Duration(milliseconds: (port.positionMs ?? 0).clamp(0, 1 << 50));
  @override
  Duration get duration =>
      Duration(milliseconds: (port.durationMs ?? 0).clamp(0, 1 << 50));
  @override
  Duration get bufferedPosition => _bufferedPosition;
  @override
  bool get isPlaying => port.isPlaying;
  @override
  bool get isBuffering => _buffering;
  @override
  bool get isSeeking => false;
  @override
  String? get failureReason => _localFailure ?? port.readFailureReason?.call();

  @override
  List<VideoMediaTrack> get subtitleTracks =>
      port.readSubtitleTracks
          ?.call()
          .map(
            (t) => VideoMediaTrack(
              id: t.id,
              title: t.title,
              language: t.language,
              external: t.external,
              selected: t.selected,
            ),
          )
          .toList(growable: false) ??
      const <VideoMediaTrack>[];

  @override
  List<VideoMediaTrack> get audioTracks =>
      port.readAudioTracks
          ?.call()
          .map(
            (t) => VideoMediaTrack(
              id: t.id,
              title: t.title,
              language: t.language,
              external: t.external,
              selected: t.selected,
            ),
          )
          .toList(growable: false) ??
      const <VideoMediaTrack>[];

  @override
  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  }) async {
    if (_closed) return;
    final rejection = detectUntransferableSource(
      uri,
      mimeType: options.mimeType,
    );
    if (rejection != null) {
      ++_openGeneration;
      _startupTimer?.cancel();
      _fail(untransferableReasonMessage(rejection));
      return;
    }
    final generation = ++_openGeneration;
    _startupTimer?.cancel();
    _localFailure = null;
    _lastNetworkLogError = null;
    _bufferedPosition = Duration.zero;
    if (_buffering) {
      _buffering = false;
      if (!_bufferingCtrl.isClosed) _bufferingCtrl.add(false);
    }
    if (!_attached) {
      _attached = true;
      port.addListener(_syncFromPort);
    }
    _attachPlayerStreams();
    _setPhase(VideoEnginePhase.opening);
    try {
      await port.onOpen(
        uri,
        resumeAt: options.resumeAt,
        autoplay: options.autoplay,
        hardwareDecode: options.hardwareDecode,
        deinterlace: options.deinterlace,
        headers: options.headers,
      );
    } catch (e) {
      if (!_closed && generation == _openGeneration) {
        _fail(classifyMpvNetworkFailure(e.toString()) ?? e.toString());
      }
      return;
    }
    if (_closed || generation != _openGeneration) return;
    _syncFromPort();
    if (_phase == VideoEnginePhase.opening) {
      if (isMpvNetworkUri(uri) && videoController != null) {
        _setPhase(VideoEnginePhase.prerolling);
        _startupTimer = Timer(prerollTimeout, () {
          if (_closed || generation != _openGeneration) return;
          if (_phase == VideoEnginePhase.opening ||
              _phase == VideoEnginePhase.prerolling) {
            _fail(
              _lastNetworkLogError ??
                  port.readFailureReason?.call() ??
                  'Timed out waiting for Fushi video stream',
            );
          }
        });
      } else {
        _setPhase(VideoEnginePhase.ready);
      }
    }
  }

  Future<void> _safeOp(Future<void> Function() op) async {
    if (_closed) return;
    try {
      await op();
    } catch (_) {}
  }

  @override
  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    ++_openGeneration;
    _startupTimer?.cancel();
    for (final sub in _playerSubs) {
      await sub.cancel();
    }
    _playerSubs.clear();
    if (_attached) {
      port.removeListener(_syncFromPort);
      _attached = false;
    }
    tracksRevision.dispose();
    try {
      await port.onClose();
    } catch (_) {}
    await Future.wait<void>(<Future<void>>[
      _playingCtrl.close(),
      _positionCtrl.close(),
      _durationCtrl.close(),
      _completedCtrl.close(),
      _phaseCtrl.close(),
      _bufferingCtrl.close(),
    ]);
  }

  @override
  Future<void> play() => _safeOp(port.onPlay);
  @override
  Future<void> pause() => _safeOp(port.onPause);
  @override
  Future<void> playOrPause() => isPlaying ? pause() : play();
  @override
  Future<void> setPlaying(bool playing) => playing ? play() : pause();
  @override
  Future<void> seek(Duration to) => _safeOp(() => port.onSeekMs(to.inMilliseconds));

  @override
  Future<RelativeSeekOutcome> seekRelative(Duration delta) async {
    final total = duration;
    if (total <= Duration.zero) return RelativeSeekOutcome.noMedia;
    final next = position + delta;
    if (next < Duration.zero) {
      await seek(Duration.zero);
      return RelativeSeekOutcome.clampedToStart;
    }
    if (next > total) {
      await seek(total);
      return RelativeSeekOutcome.clampedToEnd;
    }
    await seek(next);
    return RelativeSeekOutcome.applied;
  }

  @override
  Future<void> seekPaused(Duration to) async {
    await pause();
    await seek(to);
  }

  @override
  Future<void> stepFrame(int direction) =>
      _safeOp(() async => await port.onStepFrame?.call(direction));
  @override
  Future<void> jumpChapter(int direction) => _safeOp(() async {
    if (port.onJumpChapter != null) {
      await port.onJumpChapter!(direction);
      return;
    }
    final list = metadata.chapters;
    if (list.isEmpty) return;
    final now = position;
    final currentIdx = list.lastIndexWhere((c) => c.at <= now);
    final nextIdx = ((currentIdx < 0 ? 0 : currentIdx) + (direction < 0 ? -1 : 1))
        .clamp(0, list.length - 1);
    await port.onSeekToChapter?.call(nextIdx);
  });

  @override
  Future<void> setRate(double rate) =>
      _safeOp(() async => await port.onSetSpeed?.call(rate));
  @override
  Future<void> setVolume(int percent) =>
      _safeOp(() async => await port.onSetVolume?.call(percent.toDouble()));
  @override
  Future<void> setMuted(bool muted) =>
      _safeOp(() async => await port.onSetMuted?.call(muted));
  @override
  Future<void> setLoopFile(bool enabled) =>
      _safeOp(() async => await port.onSetLoopFile?.call(enabled));
  @override
  Future<void> setAbLoop(VideoAbLoop? range) =>
      _safeOp(() async => await port.onSetAbLoop?.call(range?.a, range?.b));
  @override
  Future<void> setFilter(VideoFilterState filter) => _safeOp(
    () async => await port.onSetFilter?.call(
      brightness: filter.brightness,
      contrast: filter.contrast,
      saturation: filter.saturation,
    ),
  );
  @override
  Future<void> setSubtitleStyle(VideoSubtitleStyle style) => _safeOp(
    () async => await port.onSetSubtitleStyle?.call(
      sizeEm: style.sizeEm,
      colorHex: style.colorHex,
      backgroundOpacityPercent: style.backgroundOpacityPercent,
      bottomPercent: style.bottomPercent,
    ),
  );
  @override
  Future<void> setSubtitleDelay(Duration delay) =>
      _safeOp(() async => await port.onSetSubtitleDelayMs?.call(delay.inMilliseconds));

  @override
  Future<void> selectSubtitleTrack(String? id) => _safeOp(() async {
    final handler = port.onSelectSubtitleTrack;
    if (handler == null) return;
    if (id == null) {
      await handler(SubtitleTrack.no());
      return;
    }
    final match = subtitleTracks.where((t) => t.id == id).firstOrNull;
    final isTrackNumber = int.tryParse(id) != null;
    if (match != null && match.external && !isTrackNumber) {
      await handler(
        SubtitleTrack.uri(id, title: match.title, language: match.language),
      );
      return;
    }
    await handler(SubtitleTrack(id, null, null));
  });

  @override
  Future<void> selectAudioTrack(String? id) => _safeOp(() async {
    final handler = port.onSelectAudioTrack;
    if (handler == null) return;
    await handler(id == null ? AudioTrack.no() : AudioTrack(id, null, null));
  });

  @override
  Future<void> addSubtitleFile(String path) =>
      _safeOp(() async => await port.onAddSubtitleFile?.call(path));
  @override
  Future<void> setVideoEnabled(bool enabled) =>
      _safeOp(() async => await port.onSetVideoEnabled?.call(enabled));

  @override
  Future<String?> screenshot(String path) async {
    if (_closed) return null;
    try {
      final bytes = await port.onScreenshotBytes?.call();
      if (bytes == null || bytes.isEmpty) return null;
      final file = File(path);
      await file.parent.create(recursive: true);
      await file.writeAsBytes(bytes, flush: true);
      return path;
    } catch (_) {
      return null;
    }
  }

  @override
  Future<double> avDriftMs() async {
    if (_closed) return 0.0;
    try {
      return await port.onAvDriftMs?.call() ?? 0.0;
    } catch (_) {
      return 0.0;
    }
  }
}

/// Extracted real Fushi backend instantiating [FushiStandaloneVideoController]
/// from the playback-kit `fushi_video_player` package and adapting it via
/// [FushiHostVideoTransport].
class FushiExtractedMediaBackend extends FushiMediaAdapter {
  const FushiExtractedMediaBackend({
    this.resumeMode = MediaResumeMode.all,
    this.options = const FushiStandaloneMpvOptions(),
  });

  @override
  final MediaResumeMode resumeMode;
  final FushiStandaloneMpvOptions options;

  @override
  String get backendId => 'fushi.video_player';

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities(
    supportsPiP: true,
    supportsChapters: true,
    supportsSubtitles: true,
    supportsExternalSubtitles: true,
    supportsFilters: true,
    supportsAudioTracks: true,
    supportsFrameStep: true,
    supportsScreenshot: true,
  );

  @override
  FushiHostVideoTransport createTransport() {
    final controller = FushiStandaloneVideoController(options: options);
    return FushiHostVideoTransport(controller.asPort());
  }
}

/// Concrete [FushiMediaAdapter] instantiating [FushiHostVideoTransport] from a
/// live [FushiVideoControllerPort] provided by Fushi host code.
class FushiHostMediaAdapter extends FushiMediaAdapter {
  const FushiHostMediaAdapter({
    required this.portFactory,
    this.resumeMode = MediaResumeMode.all,
  });

  final FushiVideoControllerPort Function() portFactory;
  @override
  final MediaResumeMode resumeMode;

  @override
  String get backendId => 'fushi.host_port';

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities(
    supportsPiP: true,
    supportsChapters: true,
    supportsSubtitles: true,
    supportsExternalSubtitles: true,
    supportsFilters: true,
    supportsAudioTracks: true,
    supportsFrameStep: true,
    supportsScreenshot: true,
  );

  @override
  FushiHostVideoTransport createTransport() =>
      FushiHostVideoTransport(portFactory());
}
