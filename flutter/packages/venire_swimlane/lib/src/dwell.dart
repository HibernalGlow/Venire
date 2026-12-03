import 'dart:math' as math;

/// 驻留到点触发一次的纯逻辑计时器（60ms 静置窗口 + 可配置 delay）。
class WorkspaceDwell {
  String? _pendingId;
  int _armedMs = 0;
  int _deadlineMs = 0;
  int _delayMs = 0;
  bool _suppressed = false;

  static const int settleMs = 60;

  String? get pendingId => _pendingId;
  bool get isPending => _pendingId != null;
  bool get isSuppressed => _suppressed;

  void enter(String id, {required int nowMs, required int delayMs}) {
    if (_pendingId == id) return;
    _pendingId = id;
    _delayMs = math.max(1, delayMs);
    _retime(nowMs);
  }

  void noteMotion(int nowMs) {
    if (_pendingId == null) return;
    _retime(nowMs);
  }

  void _retime(int nowMs) {
    _armedMs = nowMs + WorkspaceDwell.settleMs;
    _deadlineMs = _armedMs + _delayMs;
  }

  bool isArmed(int nowMs) =>
      !_suppressed && _pendingId != null && nowMs >= _armedMs;

  void leave(String id) {
    if (_pendingId == id) _pendingId = null;
  }

  void cancel() {
    _pendingId = null;
  }

  void setSuppressed(bool value) {
    if (_suppressed == value) return;
    _suppressed = value;
    if (value) _pendingId = null;
  }

  bool isDue(int nowMs) =>
      !_suppressed && _pendingId != null && nowMs >= _deadlineMs;

  String? takeDue(int nowMs) {
    if (!isDue(nowMs)) return null;
    final id = _pendingId;
    _pendingId = null;
    return id;
  }

  int? remainingMs(int nowMs) =>
      _pendingId == null ? null : math.max(0, _deadlineMs - nowMs);
}
