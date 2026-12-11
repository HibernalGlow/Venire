/// Runtime adapter connecting `vendor/Fushi/packages/fushi_video_player`'s
/// [FushiVideoControllerPort] into `venire_media_player`'s [VideoTransport].
library;

import 'dart:async';
import 'dart:io';

import 'package:fushi_video_player/fushi_video_player.dart';
import 'package:media_kit/media_kit.dart' show SubtitleTrack, AudioTrack;
import 'package:media_kit_video/media_kit_video.dart' show VideoController;

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';

/// Concrete [VideoTransport] backed directly by a [FushiVideoControllerPort]
/// bridged to Fushi's live `VideoPlayerController`.
class FushiHostVideoTransport implements VideoTransport {
  FushiHostVideoTransport(this.port);

  final FushiVideoControllerPort port;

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

  bool _attached = false;
  bool _closed = false;
  bool? _lastPlaying;
  bool? _lastCompleted;
  Duration? _lastPos;
  Duration? _lastDur;
  VideoEnginePhase _phase = VideoEnginePhase.idle;

  VideoController? get videoController => port.readVideoController?.call();

  void _syncFromPort() {
    if (_closed) return;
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
    if (dur > Duration.zero && _phase == VideoEnginePhase.opening) {
      _setPhase(VideoEnginePhase.ready);
    }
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
  bool get isPlaying => port.isPlaying;
  @override
  bool get isSeeking => false;
  @override
  String? get failureReason => port.readFailureReason?.call();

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
    if (!_attached) {
      _attached = true;
      port.addListener(_syncFromPort);
    }
    _setPhase(VideoEnginePhase.opening);
    await port.onOpen(
      uri,
      resumeAt: options.resumeAt,
      autoplay: options.autoplay,
      hardwareDecode: options.hardwareDecode,
      deinterlace: options.deinterlace,
      headers: options.headers,
    );
    _syncFromPort();
    if (_phase == VideoEnginePhase.opening) {
      _setPhase(VideoEnginePhase.ready);
    }
  }

  @override
  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    if (_attached) {
      port.removeListener(_syncFromPort);
      _attached = false;
    }
    await port.onClose();
    await Future.wait<void>(<Future<void>>[
      _playingCtrl.close(),
      _positionCtrl.close(),
      _durationCtrl.close(),
      _completedCtrl.close(),
      _phaseCtrl.close(),
    ]);
  }

  @override
  Future<void> play() => port.onPlay();
  @override
  Future<void> pause() => port.onPause();
  @override
  Future<void> playOrPause() => isPlaying ? pause() : play();
  @override
  Future<void> setPlaying(bool playing) => playing ? play() : pause();
  @override
  Future<void> seek(Duration to) => port.onSeekMs(to.inMilliseconds);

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
  Future<void> stepFrame(int direction) async =>
      await port.onStepFrame?.call(direction);
  @override
  Future<void> jumpChapter(int direction) async {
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
  }

  @override
  Future<void> setRate(double rate) async => await port.onSetSpeed?.call(rate);
  @override
  Future<void> setVolume(int percent) async =>
      await port.onSetVolume?.call(percent.toDouble());
  @override
  Future<void> setMuted(bool muted) async =>
      await port.onSetMuted?.call(muted);
  @override
  Future<void> setLoopFile(bool enabled) async =>
      await port.onSetLoopFile?.call(enabled);
  @override
  Future<void> setAbLoop(VideoAbLoop? range) async =>
      await port.onSetAbLoop?.call(range?.a, range?.b);
  @override
  Future<void> setFilter(VideoFilterState filter) async =>
      await port.onSetFilter?.call(
        brightness: filter.brightness,
        contrast: filter.contrast,
        saturation: filter.saturation,
      );
  @override
  Future<void> setSubtitleStyle(VideoSubtitleStyle style) async =>
      await port.onSetSubtitleStyle?.call(
        sizeEm: style.sizeEm,
        colorHex: style.colorHex,
        backgroundOpacityPercent: style.backgroundOpacityPercent,
        bottomPercent: style.bottomPercent,
      );
  @override
  Future<void> setSubtitleDelay(Duration delay) async =>
      await port.onSetSubtitleDelayMs?.call(delay.inMilliseconds);

  @override
  Future<void> selectSubtitleTrack(String? id) async {
    final handler = port.onSelectSubtitleTrack;
    if (handler == null) return;
    await handler(
      id == null ? SubtitleTrack.no() : SubtitleTrack(id, null, null),
    );
  }

  @override
  Future<void> selectAudioTrack(String? id) async {
    final handler = port.onSelectAudioTrack;
    if (handler == null) return;
    await handler(id == null ? AudioTrack.no() : AudioTrack(id, null, null));
  }

  @override
  Future<void> addSubtitleFile(String path) async =>
      await port.onAddSubtitleFile?.call(path);
  @override
  Future<void> setVideoEnabled(bool enabled) async =>
      await port.onSetVideoEnabled?.call(enabled);

  @override
  Future<String?> screenshot(String path) async {
    final bytes = await port.onScreenshotBytes?.call();
    if (bytes == null || bytes.isEmpty) return null;
    final file = File(path);
    await file.parent.create(recursive: true);
    await file.writeAsBytes(bytes, flush: true);
    return path;
  }

  @override
  Future<double> avDriftMs() async => await port.onAvDriftMs?.call() ?? 0.0;
}

/// Extracted real Fushi backend instantiating [FushiStandaloneVideoController]
/// from `vendor/Fushi/packages/fushi_video_player` and adapting it via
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
