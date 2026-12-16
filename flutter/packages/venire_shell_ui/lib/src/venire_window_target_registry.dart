import 'venire_window_target.dart';

/// Result of removing a tracked window target.
enum VenireWindowRemovalResult { notFound, removed, lastWindow }

/// Small identity registry used by the desktop host to coordinate windows.
///
/// It keeps creation idempotent and makes stale destroy callbacks harmless by
/// requiring the expected window object during removal.
final class VenireWindowTargetRegistry<T extends Object> {
  final Map<VenireWindowTarget, T> _windows = {};
  VenireWindowTarget? _focusedTarget;

  int get length => _windows.length;

  bool get isEmpty => _windows.isEmpty;

  Iterable<T> get values => List.unmodifiable(_windows.values);

  Iterable<MapEntry<VenireWindowTarget, T>> get entries =>
      List.unmodifiable(_windows.entries);

  Iterable<VenireWindowTarget> get targets => List.unmodifiable(_windows.keys);

  VenireWindowTarget? get focusedTarget => _focusedTarget;

  T? operator [](VenireWindowTarget target) => _windows[target];

  T getOrCreate(VenireWindowTarget target, T Function() create) {
    final existing = _windows[target];
    if (existing != null) return existing;

    final created = create();
    _windows[target] = created;
    _focusedTarget ??= target;
    return created;
  }

  bool focus(VenireWindowTarget target) {
    if (!_windows.containsKey(target)) return false;
    _focusedTarget = target;
    return true;
  }

  void clear() {
    _windows.clear();
    _focusedTarget = null;
  }

  VenireWindowRemovalResult remove(
    VenireWindowTarget target, {
    required T expected,
  }) {
    final current = _windows[target];
    if (current == null || !identical(current, expected)) {
      return VenireWindowRemovalResult.notFound;
    }

    _windows.remove(target);
    if (_focusedTarget == target) {
      _focusedTarget = _windows.isEmpty ? null : _windows.keys.first;
    }
    return _windows.isEmpty
        ? VenireWindowRemovalResult.lastWindow
        : VenireWindowRemovalResult.removed;
  }
}
