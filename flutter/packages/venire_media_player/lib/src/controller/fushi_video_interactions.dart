part of 'reader_video_controller.dart';

extension ReaderFushiInteractions on ReaderVideoController {
  bool get hasFushiTools => !_disposed && transport is FushiHostVideoTransport;

  Duration? get fushiReturnTarget => _jumpTime(_fushiJumps.history.backTarget);
  Duration? get fushiAdvanceTarget =>
      _jumpTime(_fushiJumps.history.forwardTarget);
  bool get canReturnFromFushiJump => _fushiJumps.history.canGoBack;
  bool get canAdvanceFushiJump => _fushiJumps.history.canGoForward;
  int get fushiJumpBackCount => _fushiJumps.history.backEntries.length;
  int get fushiJumpForwardCount => _fushiJumps.history.forwardEntries.length;
  List<Duration> get fushiJumpBackTargets => _fushiJumps.history.backEntries
      .map((e) => Duration(milliseconds: e.point))
      .toList(growable: false);
  List<Duration> get fushiJumpForwardTargets => _fushiJumps
      .history
      .forwardEntries
      .map((e) => Duration(milliseconds: e.point))
      .toList(growable: false);
  bool get isFushiHoldSpeedActive => _fushiHoldOriginalRate != null;

  Duration? _jumpTime(int? point) =>
      point == null ? null : Duration(milliseconds: point);

  Future<void> returnFromFushiJump() => _fushiJumps.navigate(back: true);
  Future<void> advanceFushiJump() => _fushiJumps.navigate(back: false);

  /// Performs a non-contiguous seek and records the departure into Fushi's
  /// jump history when the Fushi backend is active.
  Future<bool> jumpWithFushiHistory(
    Duration target, {
    JumpSource source = JumpSource.positionJump,
  }) async {
    final origin = snapshot.currentTime;
    final landed = await seek(target);
    if (landed && hasFushiTools) {
      _fushiJumps.record(origin, target, source);
    }
    return landed;
  }

  void beginFushiTimelineScrub() {
    if (hasFushiTools) _fushiJumps.beginScrub();
  }

  void endFushiTimelineScrub() {
    if (hasFushiTools) unawaited(_fushiJumps.endScrub());
  }

  void cancelFushiTimelineScrub() {
    if (hasFushiTools) _fushiJumps.cancelScrub();
  }

  ReaderVideoSnapshot get backendHandoffSnapshot => _snapshot.copyWith(
    playbackRate: _fushiHoldOriginalRate ?? _snapshot.playbackRate,
  );

  bool beginFushiSpeedHold() {
    if (!hasFushiTools ||
        !_snapshot.playing ||
        _snapshot.duration <= Duration.zero) {
      return false;
    }
    _fushiHoldOriginalRate ??= _snapshot.playbackRate;
    return true;
  }

  Future<bool> setTemporaryFushiRate(double rate) =>
      _fushiHoldOriginalRate != null
      ? _applyPlaybackRate(rate, temporary: true)
      : Future.value(false);

  Future<void> endFushiSpeedHold() async {
    final restore = _fushiHoldOriginalRate;
    _fushiHoldOriginalRate = null;
    if (restore != null) await _applyPlaybackRate(restore, temporary: true);
  }

  String? get fushiPrimarySubtitleText => switch (transport) {
    FushiHostVideoTransport(:final port) => port.primarySubtitleText,
    _ => null,
  };
}

/// Adapts the shared timeline events to Fushi's original navigation history.
class _FushiJumpSession {
  _FushiJumpSession(this.controller);

  final ReaderVideoController controller;
  final JumpHistory<int> history = createVideoJumpHistory();
  Duration? _scrubOrigin;
  ({Duration target, Future<bool> result})? _scrubSeek;
  bool _navigating = false;

  void beginScrub() {
    if (_scrubOrigin != null) return;
    _scrubOrigin = controller.snapshot.currentTime;
  }

  void cancelScrub() {
    _scrubOrigin = null;
    _scrubSeek = null;
  }

  Future<void> endScrub() async {
    final origin = _scrubOrigin;
    final lastSeek = _scrubSeek;
    cancelScrub();
    if (origin != null && lastSeek != null && await lastSeek.result) {
      record(origin, lastSeek.target, JumpSource.progressBar);
    }
  }

  Future<bool> seekTimeline(Duration target) async {
    final origin = controller.snapshot.currentTime;
    final result = controller.seek(target);
    if (_scrubOrigin != null) {
      _scrubSeek = (target: target, result: result);
      return result;
    }
    final landed = await result;
    if (landed) record(origin, target, JumpSource.progressBar);
    return landed;
  }

  void record(Duration origin, Duration target, JumpSource source) {
    if (!controller.hasFushiTools ||
        _navigating ||
        !isVideoPositionJump(
          fromMs: origin.inMilliseconds,
          toMs: target.inMilliseconds,
        )) {
      return;
    }
    history.recordDeparture(origin.inMilliseconds, source: source);
    controller._notifyFushiJump();
  }

  Future<void> navigate({required bool back}) async {
    final target = back ? history.backTarget : history.forwardTarget;
    if (target == null || _navigating || !controller.hasFushiTools) return;
    cancelScrub();
    final origin = controller.snapshot.currentTime.inMilliseconds;
    _navigating = true;
    try {
      if (await controller.seek(Duration(milliseconds: target)) &&
          controller.hasFushiTools) {
        if (back) {
          history.goBack(origin);
        } else {
          history.goForward(origin);
        }
        controller._notifyFushiJump();
      }
    } finally {
      _navigating = false;
    }
  }
}
