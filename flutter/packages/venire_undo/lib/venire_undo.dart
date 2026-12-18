import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:undo/undo.dart';

import 'src/i18n/strings.g.dart';

/// Each workspace owns its undo target and rebuilds from its normal state.
abstract interface class VenireUndo {
  bool get canUndo;
  FutureOr<void> undo();
}

/// For synchronous edits. Supply immutable values and the workspace's normal
/// update callback. Undo uses the same callback without adding another edit.
final class VenireEditHistory<T> implements VenireUndo {
  VenireEditHistory(this._apply, {this.capacity = 50})
    : assert(capacity > 0),
      // ChangeStack counts the current change in addition to its limit.
      _changes = ChangeStack(limit: capacity - 1);

  final ValueChanged<T> _apply;
  final int capacity;
  final ChangeStack _changes;
  int _length = 0;
  int get length => _length;

  @override
  bool get canUndo => _changes.canUndo;

  void apply(T before, T after) {
    if (before == after) return;
    _changes.add(Change<T>(before, () => _apply(after), _apply));
    if (_length < capacity) _length++;
  }

  @override
  void undo() {
    if (!canUndo) return;
    _length--;
    _changes.undo();
  }

  void clear() {
    _changes.clearHistory();
    _length = 0;
  }
}

/// For persistent histories. The owner decides when to consume an entry and
/// how to recover after a failed write. Never mirror its stack in the UI.
final class VenireDelegatedUndo implements VenireUndo {
  VenireDelegatedUndo({
    required bool Function() available,
    required FutureOr<void> Function() perform,
  }) : _available = available,
       _perform = perform;

  final bool Function() _available;
  final FutureOr<void> Function() _perform;
  bool _running = false;

  @override
  bool get canUndo => !_running && _available();

  @override
  Future<void> undo() async {
    if (!canUndo) return;
    _running = true;
    try {
      await _perform();
    } finally {
      _running = false;
    }
  }
}

Translations venireUndoLabels(BuildContext context) {
  final code = Localizations.maybeLocaleOf(context)?.languageCode;
  return AppLocale.values
      .firstWhere(
        (locale) => locale.languageCode == code,
        orElse: () => AppLocale.zhCn,
      )
      .translations;
}
