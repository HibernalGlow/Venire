import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:venire_undo/venire_undo.dart';

void main() {
  test('bounded local history keeps edits independent and drops no-ops', () {
    final values = <int>[];
    final history = VenireEditHistory<int>(values.add, capacity: 2);
    history
      ..apply(0, 1)
      ..apply(1, 2)
      ..apply(2, 2)
      ..apply(2, 3);
    expect(history.length, 2);
    history
      ..undo()
      ..undo()
      ..undo();
    expect(values, [1, 2, 3, 2, 1]);
    expect(history.canUndo, isFalse);
    history
      ..apply(1, 4)
      ..clear()
      ..undo();
    expect(history.length, 0);
    expect(values.last, 4);
  });

  test(
    'delegate protects pending work and permits retry after errors',
    () async {
      var attempts = 0;
      var available = true;
      final done = Completer<void>();
      final undo = VenireDelegatedUndo(
        available: () => available,
        perform: () async {
          if (++attempts == 1) await done.future;
          available = false;
        },
      );
      final first = undo.undo();
      expect(undo.canUndo, isFalse);
      await undo.undo();
      expect(attempts, 1);
      done.completeError(StateError('failed'));
      await expectLater(first, throwsStateError);
      expect(undo.canUndo, isTrue);
      await undo.undo();
      await undo.undo();
      expect(attempts, 2);
      expect(undo.canUndo, isFalse);
    },
  );
}
