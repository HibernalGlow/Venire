/// Media playback controller, playlist sequence state, and progress/completion rules.
library;

import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:fushi_video_player/fushi_video_player.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/fushi/fushi_host_transport.dart';

part 'fushi_video_interactions.dart';

enum ReaderVideoLoopMode {
  list,
  single,
  none;

  ReaderVideoLoopMode next() => switch (this) {
    ReaderVideoLoopMode.list => ReaderVideoLoopMode.single,
    ReaderVideoLoopMode.single => ReaderVideoLoopMode.none,
    ReaderVideoLoopMode.none => ReaderVideoLoopMode.list,
  };
}

/// Immutable state snapshot observed by media player widgets and bindings.
@immutable
class ReaderVideoSnapshot {
  const ReaderVideoSnapshot({
    required this.playing,
    required this.currentTime,
    required this.duration,
    required this.volume,
    required this.muted,
    required this.playbackRate,
    required this.minimumPlaybackRate,
    required this.maximumPlaybackRate,
    required this.playbackRateStep,
    required this.loopMode,
    required this.seekMode,
    required this.active,
    this.phase = VideoEnginePhase.idle,
    this.buffering = false,
    this.bufferedPosition = Duration.zero,
    this.abLoop,
    this.audioOnly = false,
    this.failureReason,
    this.playlist = const <MediaPlaylistItem>[],
    this.currentPlaylistIndex = -1,
    this.isFullscreen = false,
    this.chapters = const <VideoChapter>[],
    this.backendId,
  });

  static const ReaderVideoSnapshot empty = ReaderVideoSnapshot(
    playing: false,
    currentTime: Duration.zero,
    duration: Duration.zero,
    volume: 1.0,
    muted: false,
    playbackRate: 1.0,
    minimumPlaybackRate: 0.25,
    maximumPlaybackRate: 16.0,
    playbackRateStep: 0.25,
    loopMode: ReaderVideoLoopMode.list,
    seekMode: false,
    active: false,
  );

  final bool playing;
  final Duration currentTime;
  final Duration duration;
  final double volume;
  final bool muted;
  final double playbackRate;
  final double minimumPlaybackRate;
  final double maximumPlaybackRate;
  final double playbackRateStep;
  final ReaderVideoLoopMode loopMode;
  final bool seekMode;
  final bool active;
  final VideoEnginePhase phase;
  final bool buffering;
  final Duration bufferedPosition;
  final VideoAbLoop? abLoop;
  final bool audioOnly;
  final String? failureReason;
  final List<MediaPlaylistItem> playlist;
  final int currentPlaylistIndex;
  final bool isFullscreen;
  final List<VideoChapter> chapters;
  final String? backendId;

  MediaPlaylistItem? get currentItem =>
      currentPlaylistIndex >= 0 && currentPlaylistIndex < playlist.length
      ? playlist[currentPlaylistIndex]
      : null;

  bool get hasNextItem =>
      currentPlaylistIndex >= 0 && currentPlaylistIndex + 1 < playlist.length;

  bool get hasPreviousItem => currentPlaylistIndex > 0;

  bool get ready =>
      phase == VideoEnginePhase.ready || phase == VideoEnginePhase.prerolling;

  double get progress => duration.inMilliseconds == 0
      ? 0
      : (currentTime.inMilliseconds / duration.inMilliseconds).clamp(0.0, 1.0);

  ReaderVideoSnapshot copyWith({
    bool? playing,
    Duration? currentTime,
    Duration? duration,
    double? volume,
    bool? muted,
    double? playbackRate,
    ReaderVideoLoopMode? loopMode,
    bool? seekMode,
    bool? active,
    VideoEnginePhase? phase,
    bool? buffering,
    Duration? bufferedPosition,
    VideoAbLoop? abLoop,
    bool clearAbLoop = false,
    bool? audioOnly,
    String? failureReason,
    bool clearFailureReason = false,
    List<MediaPlaylistItem>? playlist,
    int? currentPlaylistIndex,
    bool? isFullscreen,
    List<VideoChapter>? chapters,
    String? backendId,
  }) => ReaderVideoSnapshot(
    playing: playing ?? this.playing,
    currentTime: currentTime ?? this.currentTime,
    duration: duration ?? this.duration,
    volume: volume ?? this.volume,
    muted: muted ?? this.muted,
    playbackRate: playbackRate ?? this.playbackRate,
    minimumPlaybackRate: minimumPlaybackRate,
    maximumPlaybackRate: maximumPlaybackRate,
    playbackRateStep: playbackRateStep,
    loopMode: loopMode ?? this.loopMode,
    seekMode: seekMode ?? this.seekMode,
    active: active ?? this.active,
    phase: phase ?? this.phase,
    buffering: buffering ?? this.buffering,
    bufferedPosition: bufferedPosition ?? this.bufferedPosition,
    abLoop: clearAbLoop ? null : (abLoop ?? this.abLoop),
    audioOnly: audioOnly ?? this.audioOnly,
    failureReason: clearFailureReason
        ? null
        : (failureReason ?? this.failureReason),
    playlist: playlist ?? this.playlist,
    currentPlaylistIndex: currentPlaylistIndex ?? this.currentPlaylistIndex,
    isFullscreen: isFullscreen ?? this.isFullscreen,
    chapters: chapters ?? this.chapters,
    backendId: backendId ?? this.backendId,
  );

  @override
  bool operator ==(Object other) =>
      other is ReaderVideoSnapshot &&
      other.playing == playing &&
      other.currentTime == currentTime &&
      other.duration == duration &&
      other.volume == volume &&
      other.muted == muted &&
      other.playbackRate == playbackRate &&
      other.loopMode == loopMode &&
      other.seekMode == seekMode &&
      other.active == active &&
      other.phase == phase &&
      other.buffering == buffering &&
      other.bufferedPosition == bufferedPosition &&
      other.failureReason == failureReason &&
      other.abLoop?.a == abLoop?.a &&
      other.abLoop?.b == abLoop?.b &&
      other.audioOnly == audioOnly &&
      other.currentPlaylistIndex == currentPlaylistIndex &&
      other.isFullscreen == isFullscreen &&
      other.backendId == backendId &&
      listEquals(other.playlist, playlist) &&
      listEquals(other.chapters, chapters);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    playing,
    currentTime,
    duration,
    volume,
    muted,
    playbackRate,
    loopMode,
    seekMode,
    active,
    phase,
    buffering,
    bufferedPosition,
    failureReason,
    abLoop?.a,
    abLoop?.b,
    audioOnly,
    currentPlaylistIndex,
    isFullscreen,
    backendId,
    Object.hashAll(playlist),
    Object.hashAll(chapters),
  ]);
}

({double min, double max, double step}) normalizePlaybackRateRuntime({
  double min = 0.25,
  double max = 16,
  double step = 0.25,
}) {
  final normalizedMin = min < 0.05 ? 0.05 : min;
  final normalizedMax = max < normalizedMin ? normalizedMin : max;
  final normalizedStep = step < 0.01 ? 0.01 : step;
  return (min: normalizedMin, max: normalizedMax, step: normalizedStep);
}

abstract interface class ReaderVideoHost {
  void onVideoListEnded();
  void onVideoProgress(VideoPlaybackProgress progress);
}

class VideoPlaybackProgress {
  const VideoPlaybackProgress({
    required this.key,
    required this.position,
    required this.duration,
    required this.completed,
  });

  final String key;
  final Duration position;
  final Duration duration;
  final bool completed;

  static bool isCompletedAt({
    required Duration position,
    required Duration duration,
  }) {
    if (duration <= Duration.zero) return false;
    const fiveSeconds = Duration(seconds: 5);
    final fivePercent = Duration(
      milliseconds: (duration.inMilliseconds * 0.05).round(),
    );
    final tolerance = fiveSeconds < fivePercent ? fiveSeconds : fivePercent;
    return position >= duration - tolerance;
  }

  static Duration? restorePosition({
    required Duration position,
    required Duration duration,
    required bool completed,
  }) {
    if (completed) return null;
    if (position <= Duration.zero) return null;
    if (position >= duration - const Duration(seconds: 5)) return null;
    return position;
  }
}

class ReaderVideoController extends ChangeNotifier {
  ReaderVideoController({
    required this.host,
    required this.progressKey,
    VideoTransport? transport,
    ({double min, double max, double step})? rateRuntime,
    List<MediaPlaylistItem> playlist = const <MediaPlaylistItem>[],
    int currentPlaylistIndex = -1,
    this.onPlaylistItemRequested,
    this.onFullscreenChanged,
    String? backendId,
  }) : _transport = transport {
    final r = normalizePlaybackRateRuntime(
      min: rateRuntime?.min ?? 0.25,
      max: rateRuntime?.max ?? 16,
      step: rateRuntime?.step ?? 0.25,
    );
    final clampedIndex = playlist.isEmpty
        ? -1
        : currentPlaylistIndex.clamp(0, playlist.length - 1);
    _snapshot = ReaderVideoSnapshot(
      playing: false,
      currentTime: Duration.zero,
      duration: Duration.zero,
      volume: 1.0,
      muted: false,
      playbackRate: 1.0,
      minimumPlaybackRate: r.min,
      maximumPlaybackRate: r.max,
      playbackRateStep: r.step,
      loopMode: ReaderVideoLoopMode.list,
      seekMode: false,
      active: transport != null,
      phase: VideoEnginePhase.idle,
      playlist: List<MediaPlaylistItem>.unmodifiable(playlist),
      currentPlaylistIndex: clampedIndex,
      backendId: backendId,
    );
  }

  ReaderVideoHost host;
  final String progressKey;
  final FutureOr<void> Function(int index, MediaPlaylistItem item)?
  onPlaylistItemRequested;
  final ValueChanged<bool>? onFullscreenChanged;

  VideoTransport? _transport;
  ReaderVideoSnapshot _snapshot = ReaderVideoSnapshot.empty;
  Timer? _progressTimer;
  double _previousPlaybackRate = 1.0;
  double? _fushiHoldOriginalRate;
  bool _endedFired = false;
  final List<StreamSubscription<dynamic>> _subs =
      <StreamSubscription<dynamic>>[];
  Duration _lastReported = Duration.zero;
  bool _disposed = false;
  bool _advancingPlaylist = false;
  Duration? _pointA;
  Duration _subtitleDelay = Duration.zero;
  Map<String, String>? _handoffHeaders;
  late final _FushiJumpSession _fushiJumps = _FushiJumpSession(this);

  /// Fushi-derived seek reconciliation tracker (`SeekKind.restore` / `SeekKind.plain`).
  late final SeekTracker seekTracker = SeekTracker(
    livePositionMs: () => _snapshot.currentTime.inMilliseconds,
  );

  ReaderVideoSnapshot get snapshot => _snapshot;
  VideoTransport? get transport => _transport;
  bool get isDisposed => _disposed;
  Duration get subtitleDelay => _subtitleDelay;
  Map<String, String>? get handoffHeaders => _handoffHeaders;
  void recordHandoffHeaders(Map<String, String> headers) {
    _handoffHeaders = Map<String, String>.unmodifiable(headers);
  }
  void rebindHost(ReaderVideoHost nextHost) {
    host = nextHost;
  }

  Duration? get markedPointA => _pointA;
  bool get seekInFlight => seekTracker.inFlight != null;
  int? get bestKnownPositionMs => seekTracker.bestKnownPositionMs();

  /// Resolves resume checkpoint using Fushi `resolveEpisodeStart` policy.
  Duration resolveResumePosition(
    Duration? savedPosition, {
    Duration? duration,
    EpisodeStartIntent intent = EpisodeStartIntent.initialOpen,
    double nearEndProgress = kEpisodeStartNearEndProgress,
  }) {
    final resolvedMs = resolveEpisodeStart(
      intent,
      savedPosition?.inMilliseconds ?? 0,
      (duration ?? _snapshot.duration).inMilliseconds,
      nearEndProgress: nearEndProgress,
    );
    return Duration(milliseconds: resolvedMs);
  }

  /// Restores a saved checkpoint while holding back progress overwrites in [seekTracker].
  Future<bool> restoreSavedPosition(
    Duration? savedPosition, {
    EpisodeStartIntent intent = EpisodeStartIntent.initialOpen,
    Duration? duration,
  }) async {
    final target = resolveResumePosition(
      savedPosition,
      duration: duration,
      intent: intent,
    );
    if (target <= Duration.zero) return false;
    final t = _transport;
    if (t == null) return false;
    final req = seekTracker.begin(SeekKind.restore, target.inMilliseconds);
    try {
      await t.seek(target);
      seekTracker.complete(
        req,
        SeekOutcome.landed,
        positionMs: target.inMilliseconds,
      );
      _update(_snapshot.copyWith(currentTime: target));
      return true;
    } catch (_) {
      seekTracker.complete(req, SeekOutcome.failed);
      return false;
    }
  }

  Future<void> attach(VideoTransport transport) async {
    await detach();
    if (_disposed) return;
    _transport = transport;
    _endedFired = false;
    if (transport is FushiHostVideoTransport) {
      _subtitleDelay = Duration(milliseconds: transport.port.subtitleDelayMs);
    } else {
      _subtitleDelay = Duration.zero;
    }
    _update(
      _snapshot.copyWith(
        duration: transport.duration,
        currentTime: transport.position,
        playing: transport.isPlaying,
        buffering: transport.isBuffering,
        bufferedPosition: transport.bufferedPosition,
        chapters: List<VideoChapter>.unmodifiable(transport.metadata.chapters),
        clearFailureReason: true,
        active: true,
      ),
    );
    _subs.add(
      transport.playingStream.listen((p) {
        _update(_snapshot.copyWith(playing: p));
      }),
    );
    _subs.add(
      transport.bufferingStream.listen((b) {
        _update(
          _snapshot.copyWith(
            buffering: b,
            bufferedPosition: transport.bufferedPosition,
          ),
        );
      }),
    );
    _subs.add(transport.positionStream.listen(_onPosition));
    _subs.add(
      transport.durationStream.listen(
        (d) => _update(
          _snapshot.copyWith(
            duration: d,
            chapters: List<VideoChapter>.unmodifiable(
              transport.metadata.chapters,
            ),
          ),
        ),
      ),
    );
    _subs.add(
      transport.completedStream.listen((done) {
        if (!done) {
          _endedFired = false;
          return;
        }
        _onEnded();
      }),
    );
    _subs.add(
      transport.phaseStream.listen(
        (phase) => _update(
          _snapshot.copyWith(
            phase: phase,
            playing: phase == VideoEnginePhase.failed ? false : null,
            buffering: phase == VideoEnginePhase.failed ? false : null,
            chapters: List<VideoChapter>.unmodifiable(
              transport.metadata.chapters,
            ),
            failureReason: phase == VideoEnginePhase.failed
                ? transport.failureReason
                : null,
            clearFailureReason: phase != VideoEnginePhase.failed,
          ),
        ),
      ),
    );
    _update(_snapshot.copyWith(active: true));
    _startProgressTimer();
  }

  Future<void> detach() async {
    _progressTimer?.cancel();
    _progressTimer = null;
    seekTracker.clear();
    for (final sub in _subs) {
      await sub.cancel();
    }
    _subs.clear();
    flushProgress();
    _transport = null;
    _update(_snapshot.copyWith(active: false, playing: false));
  }

  @override
  void dispose() {
    _disposed = true;
    _handoffHeaders = null;
    unawaited(seekTracker.dispose());
    unawaited(detach());
    super.dispose();
  }

  void _update(ReaderVideoSnapshot next) {
    if (_disposed || next == _snapshot) return;
    _snapshot = next;
    notifyListeners();
  }

  void _onPosition(Duration position) {
    final ab = _snapshot.abLoop;
    if (ab != null && position > ab.b && ab.contains(_lastReported)) {
      _transport?.seek(ab.a);
      position = ab.a;
    }
    _lastReported = position;
    _update(
      _snapshot.copyWith(
        currentTime: position,
        bufferedPosition: _transport?.bufferedPosition,
      ),
    );
  }

  void _onEnded() {
    if (_endedFired) return;
    _endedFired = true;
    flushProgress();
    if (_snapshot.loopMode == ReaderVideoLoopMode.list) {
      if (shouldAutoPlayNextOnCompletion(
        autoPlayNextEnabled: onPlaylistItemRequested != null,
        hasNextEpisode: _snapshot.hasNextItem,
        alreadyAdvancing: _advancingPlaylist,
      )) {
        _advancingPlaylist = true;
        unawaited(
          nextPlaylistItem().whenComplete(() => _advancingPlaylist = false),
        );
        return;
      }
      host.onVideoListEnded();
    } else {
      _update(_snapshot.copyWith(playing: false));
    }
  }

  void _startProgressTimer() {
    _progressTimer?.cancel();
    _progressTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      _reportProgress();
    });
  }

  void _reportProgress() {
    if (seekTracker.inFlight?.kind == SeekKind.restore) return;
    final duration = _snapshot.duration;
    if (duration <= Duration.zero) return;
    final position = _snapshot.currentTime;
    host.onVideoProgress(
      VideoPlaybackProgress(
        key: progressKey,
        position: position,
        duration: duration,
        completed: VideoPlaybackProgress.isCompletedAt(
          position: position,
          duration: duration,
        ),
      ),
    );
  }

  void flushProgress() => _reportProgress();

  void setPlaylist(List<MediaPlaylistItem> items, {int currentIndex = 0}) {
    final nextIndex = items.isEmpty
        ? -1
        : currentIndex.clamp(0, items.length - 1);
    _update(
      _snapshot.copyWith(
        playlist: List<MediaPlaylistItem>.unmodifiable(items),
        currentPlaylistIndex: nextIndex,
      ),
    );
  }

  Future<bool> selectPlaylistIndex(int index) async {
    final items = _snapshot.playlist;
    if (index < 0 || index >= items.length) return false;
    flushProgress();
    _update(_snapshot.copyWith(currentPlaylistIndex: index));
    await onPlaylistItemRequested?.call(index, items[index]);
    return true;
  }

  Future<bool> nextPlaylistItem() async {
    if (!_snapshot.hasNextItem) return false;
    return selectPlaylistIndex(_snapshot.currentPlaylistIndex + 1);
  }

  Future<bool> previousPlaylistItem() async {
    if (!_snapshot.hasPreviousItem) return false;
    return selectPlaylistIndex(_snapshot.currentPlaylistIndex - 1);
  }

  void setFullscreen(bool value) {
    if (_snapshot.isFullscreen == value) return;
    _update(_snapshot.copyWith(isFullscreen: value));
    onFullscreenChanged?.call(value);
  }

  void toggleFullscreen() => setFullscreen(!_snapshot.isFullscreen);

  Future<bool> togglePlay() async {
    final t = _transport;
    if (t == null) return false;
    if (_snapshot.playing) {
      await t.pause();
    } else {
      await t.play();
    }
    return true;
  }

  Future<bool> setPlaying(bool playing) async {
    final t = _transport;
    if (t == null) return false;
    await t.setPlaying(playing);
    return true;
  }

  Future<bool> seek(Duration to) async {
    final t = _transport;
    if (t == null) return false;
    final clamped = to < Duration.zero
        ? Duration.zero
        : (to > _snapshot.duration ? _snapshot.duration : to);
    _endedFired = false;
    final req = seekTracker.begin(SeekKind.plain, clamped.inMilliseconds);
    try {
      await t.seek(clamped);
      seekTracker.complete(
        req,
        SeekOutcome.landed,
        positionMs: clamped.inMilliseconds,
      );
      _update(_snapshot.copyWith(currentTime: clamped));
      return true;
    } catch (_) {
      seekTracker.complete(req, SeekOutcome.failed);
      return false;
    }
  }

  Future<bool> seekFraction(double fraction) {
    final target = _snapshot.duration * fraction.clamp(0.0, 1.0);
    if (!hasFushiTools) return seek(target);
    return _fushiJumps.seekTimeline(target);
  }

  Future<bool> seekRelative(Duration delta) async {
    final t = _transport;
    if (t == null) return false;
    _endedFired = false;
    final target = _clampToRange(_snapshot.currentTime + delta);
    final req = seekTracker.begin(SeekKind.plain, target.inMilliseconds);
    final outcome = await t.seekRelative(delta);
    final resolved = _afterRelativeSeek(delta, outcome);
    seekTracker.complete(
      req,
      outcome == RelativeSeekOutcome.noMedia
          ? SeekOutcome.failed
          : SeekOutcome.landed,
      positionMs: resolved.inMilliseconds,
    );
    _update(_snapshot.copyWith(currentTime: resolved));
    return true;
  }

  Duration _afterRelativeSeek(Duration delta, RelativeSeekOutcome outcome) {
    switch (outcome) {
      case RelativeSeekOutcome.clampedToStart:
        return Duration.zero;
      case RelativeSeekOutcome.clampedToEnd:
        return _snapshot.duration;
      case RelativeSeekOutcome.applied:
        return _clampToRange(_snapshot.currentTime + delta);
      case RelativeSeekOutcome.noMedia:
        return _snapshot.currentTime;
    }
  }

  Duration _clampToRange(Duration at) {
    if (at < Duration.zero) return Duration.zero;
    return at > _snapshot.duration ? _snapshot.duration : at;
  }

  Future<bool> seekBackward() => seekRelative(const Duration(seconds: -10));

  Future<bool> seekForward() => seekRelative(const Duration(seconds: 10));

  Future<bool> stepFrame(int direction) async {
    final t = _transport;
    if (t == null) return false;
    final step = direction < 0 ? -1 : 1;
    await t.stepFrame(step);
    final fps = t.metadata.frameRate;
    if (fps == null || fps <= 0) {
      _update(_snapshot.copyWith(currentTime: _clampToRange(t.position)));
    } else {
      final oneFrame = Duration(microseconds: (1000000 / fps).round());
      _update(
        _snapshot.copyWith(
          currentTime: _clampToRange(_snapshot.currentTime + oneFrame * step),
        ),
      );
    }
    return true;
  }

  Future<bool> jumpChapter(int direction) async {
    final t = _transport;
    if (t == null) return false;
    if (t.metadata.chapters.isEmpty) return false;
    _endedFired = false;
    final origin = _snapshot.currentTime;
    await t.jumpChapter(direction);
    final landed = _clampToRange(t.position);
    _update(_snapshot.copyWith(currentTime: landed));
    if (hasFushiTools) _fushiJumps.record(origin, landed, JumpSource.chapter);
    return true;
  }

  /// Seeks directly to a container [VideoChapter] boundary.
  Future<bool> jumpToChapter(VideoChapter chapter) async {
    final origin = _snapshot.currentTime;
    final target = _clampToRange(chapter.at);
    final landed = await seek(target);
    if (landed && hasFushiTools) {
      _fushiJumps.record(origin, target, JumpSource.chapter);
    }
    return landed;
  }

  Future<bool> nextChapter() => jumpChapter(1);

  Future<bool> previousChapter() => jumpChapter(-1);

  Future<bool> setVolume(double volume) async {
    final t = _transport;
    if (t == null) return false;
    final clamped = volume.clamp(0.0, 1.0);
    _update(_snapshot.copyWith(volume: clamped, muted: clamped == 0));
    await t.setVolume((clamped * 100).round());
    await t.setMuted(clamped == 0);
    return true;
  }

  Future<bool> toggleMute() async {
    final t = _transport;
    if (t == null) return false;
    final next = !_snapshot.muted;
    _update(_snapshot.copyWith(muted: next));
    await t.setMuted(next);
    return true;
  }

  double clampPlaybackRate(double rate) {
    final s = _snapshot;
    final step = s.playbackRateStep;
    final snapped = (rate / step).roundToDouble() * step;
    return snapped.clamp(s.minimumPlaybackRate, s.maximumPlaybackRate);
  }

  Future<bool> setPlaybackRate(double rate) {
    _fushiHoldOriginalRate = null;
    return _applyPlaybackRate(rate);
  }

  void _notifyFushiJump() => notifyListeners();

  Future<bool> _applyPlaybackRate(double rate, {bool temporary = false}) async {
    final t = _transport;
    if (_disposed || t == null) return false;
    final clamped = clampPlaybackRate(rate);
    if (!temporary && clamped != 1.0) {
      _previousPlaybackRate = clamped;
    }
    _update(_snapshot.copyWith(playbackRate: clamped));
    await t.setRate(clamped);
    return true;
  }

  Future<bool> toggleSpeed() => setPlaybackRate(
    _snapshot.playbackRate == 1.0 ? _previousPlaybackRate : 1.0,
  );

  Future<void> cycleLoopMode() async {
    final next = _snapshot.loopMode.next();
    _update(_snapshot.copyWith(loopMode: next));
    final t = _transport;
    if (t != null) await t.setLoopFile(next == ReaderVideoLoopMode.single);
  }

  Future<bool> setLoopMode(ReaderVideoLoopMode mode) async {
    _update(_snapshot.copyWith(loopMode: mode));
    final t = _transport;
    if (t == null) return false;
    await t.setLoopFile(mode == ReaderVideoLoopMode.single);
    return true;
  }

  void toggleSeekMode() =>
      _update(_snapshot.copyWith(seekMode: !_snapshot.seekMode));

  void _setPendingA(Duration? at, {bool clearRange = false}) {
    _pointA = at;
    if (clearRange) _snapshot = _snapshot.copyWith(clearAbLoop: true);
    if (!_disposed) notifyListeners();
  }

  void tapAbLoop() {
    final now = _snapshot.currentTime;
    final a = _pointA;
    if (a == null) {
      _setPendingA(now, clearRange: true);
      return;
    }
    if (now <= a) {
      _setPendingA(null, clearRange: true);
      _transport?.setAbLoop(null);
      return;
    }
    final range = VideoAbLoop(a: a, b: now);
    _setPendingA(null);
    _update(_snapshot.copyWith(abLoop: range));
    _transport?.setAbLoop(range);
  }

  void clearAbLoop() {
    _setPendingA(null, clearRange: true);
    _transport?.setAbLoop(null);
  }

  Future<bool> setAudioOnly(bool enabled) async {
    final t = _transport;
    _update(_snapshot.copyWith(audioOnly: enabled));
    if (t == null) return false;
    await t.setVideoEnabled(!enabled);
    return true;
  }

  Future<bool> setFilter(VideoFilterState filter) async {
    final t = _transport;
    if (t == null) return false;
    await t.setFilter(filter);
    return true;
  }

  Future<bool> setSubtitleDelay(Duration delay) async {
    final t = _transport;
    if (_disposed || t == null) return false;
    _subtitleDelay = delay;
    notifyListeners();
    await t.setSubtitleDelay(delay);
    return true;
  }

  Future<bool> nudgeSubtitleDelay(Duration delta) =>
      setSubtitleDelay(_subtitleDelay + delta);

  Future<bool> selectSubtitleTrack(String? id) async {
    final t = _transport;
    if (_disposed || t == null) return false;
    await t.selectSubtitleTrack(id);
    notifyListeners();
    return true;
  }

  Future<bool> selectAudioTrack(String? id) async {
    final t = _transport;
    if (_disposed || t == null) return false;
    await t.selectAudioTrack(id);
    notifyListeners();
    return true;
  }

  Future<bool> addSubtitleFile(String path) async {
    final t = _transport;
    if (_disposed || t == null) return false;
    await t.addSubtitleFile(path);
    notifyListeners();
    return true;
  }

  Future<double> readAvDriftMs() async => await _transport?.avDriftMs() ?? 0.0;

  Future<String?> screenshot(String path) async =>
      await _transport?.screenshot(path);
}

String formatVideoTime(Duration d) {
  final total = d.isNegative ? Duration.zero : d;
  String two(int v) => v.toString().padLeft(2, '0');
  final h = total.inHours;
  final m = total.inMinutes % 60;
  final s = total.inSeconds % 60;
  return h > 0 ? '$h:${two(m)}:${two(s)}' : '${two(m)}:${two(s)}';
}
