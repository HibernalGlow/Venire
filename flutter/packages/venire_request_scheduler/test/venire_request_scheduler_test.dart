import 'dart:async';

import 'package:test/test.dart';
import 'package:venire_request_scheduler/venire_request_scheduler.dart';

const focus = VenireRequestPriority.focused;
const high = VenireRequestPriority.high;
const background = VenireRequestPriority.background;

void main() {
  test(
    'a full grid leaves room for metadata and media, then drains gradually',
    () async {
      final scheduler = VenireRequestScheduler();
      final grid = List.generate(9, (_) => Completer<void>());
      final detail = Completer<void>();
      var started = 0;
      final futures = [
        for (final item in grid)
          scheduler.run(() {
            started++;
            return item.future;
          }),
        for (var i = 0; i < 2; i++)
          scheduler.run(() => detail.future, priority: focus),
      ];
      expect(scheduler.activeCount, 10);
      expect(scheduler.queuedCount, 1);
      for (final item in grid.take(6)) {
        item.complete();
      }
      await Future.wait(futures.take(6));
      expect(started, 8);
      expect(scheduler.activeCount, 4);
      detail.complete();
      await futures.last;
      expect(started, 9);
      for (final item in grid.skip(6)) {
        item.complete();
      }
      await Future.wait(futures);
      expect(scheduler.activeCount, 0);
      expect(scheduler.queuedCount, 0);
    },
  );

  test(
    'same-key consumers promote one queued job into reserved capacity',
    () async {
      final scheduler = VenireRequestScheduler(maxConcurrent: 3, reserved: 1);
      final group = VenireRequestGroup<String, int>(scheduler: scheduler);
      final barrier = Completer<int>();
      final grid = List.generate(2, (_) => scheduler.run(() => barrier.future));
      var count = 0;
      final tile = VenireRequestScope();
      final a = group.run('a', () async => ++count, scope: tile);
      expect(count, 0);
      final b = group.run('a', () async => 999, priority: focus);
      tile.dispose();
      expect(await a, 1);
      expect(await b, 1);
      expect(count, 1);
      barrier.complete(0);
      await Future.wait(grid);
    },
  );

  test('retained views can lose and regain focus without competing for reserved slots', () async {
    final scheduler = VenireRequestScheduler(
      maxConcurrent: 2,
      reserved: 1,
      secondaryDuringFocus: 1,
    );
    final group = VenireRequestGroup<String, int>(scheduler: scheduler);
    final barrier = Completer<int>();
    final grid = scheduler.run(() => barrier.future);
    final view = VenireRequestScope(ceiling: background);
    final waiting = group.run(
      'page',
      () async => 42,
      priority: focus,
      scope: view,
    );
    expect(scheduler.queuedCount, 1);
    view.ceiling = focus;
    expect(await waiting, 42);
    barrier.complete(0);
    await grid;
  });

  test(
    'last queued owner withdraws, shared and running reads survive',
    () async {
      final scheduler = VenireRequestScheduler(
        maxConcurrent: 2,
        reserved: 1,
        secondaryDuringFocus: 1,
      );
      final group = VenireRequestGroup<String, int>(scheduler: scheduler);
      final barrier = Completer<int>();
      final first = VenireRequestScope();
      final second = VenireRequestScope();
      final running = scheduler.run(() => barrier.future, scope: first);
      final shared = group.run('a', () async => 1, scope: first);
      final joined = group.run('a', () async => 2, scope: second);
      final discard = group.run('b', () => fail('cancelled'), scope: first);
      final cancelled = expectLater(
        discard,
        throwsA(isA<VenireRequestCancelled>()),
      );
      first.dispose();
      first.dispose();
      await cancelled;
      expect(scheduler.queuedCount, 1);
      final retry = group.run('b', () async => 3);
      barrier.complete(0);
      expect(await Future.wait([running, shared, joined, retry]), [0, 1, 1, 3]);
    },
  );

  test(
    'FIFO per priority and bounded bypass across secondary queues',
    () async {
      final scheduler = VenireRequestScheduler(
        maxConcurrent: 1,
        reserved: 0,
        secondaryDuringFocus: 1,
      );
      final barrier = Completer<void>();
      final order = <int>[];
      final jobs = [
        scheduler.run(() => barrier.future),
        for (var i = 0; i < 9; i++)
          scheduler.run(
            () async => order.add(i),
            priority: i < 2 ? background : high,
          ),
        scheduler.run(() async => order.add(9), priority: focus),
      ];
      barrier.complete();
      await Future.wait(jobs);
      expect(order, [9, 2, 3, 4, 5, 0, 6, 7, 8, 1]);
    },
  );

  test(
    'a shared job leaves the focused queue when its inspector is hidden',
    () async {
      final scheduler = VenireRequestScheduler(
        maxConcurrent: 2,
        reserved: 1,
        secondaryDuringFocus: 1,
      );
      final group = VenireRequestGroup<String, int>(scheduler: scheduler);
      final grid = Completer<int>();
      final focused = Completer<int>();
      final activeGrid = scheduler.run(() => grid.future);
      final activeDetail = scheduler.run(() => focused.future, priority: focus);
      final view = VenireRequestScope();
      final tile = VenireRequestScope();
      final order = <String>[];
      final first = group.run('a', () async {
        order.add('tile');
        return 1;
      }, scope: tile);
      final joined = group.run(
        'a',
        () async => 999,
        priority: focus,
        scope: view,
      );
      final replacement = scheduler.run(() async {
        order.add('new detail');
      }, priority: focus);
      view.ceiling = background;
      focused.complete(0);
      await activeDetail;
      await replacement;
      expect(order, ['new detail']);
      expect(group.isPending('a'), isTrue);
      view.dispose();
      grid.complete(0);
      await activeGrid;
      expect(await Future.wait([first, joined]), [1, 1]);
      expect(order, ['new detail', 'tile']);
      expect(group.isPending('a'), isFalse);
    },
  );

  test(
    'rapid switching drops obsolete reads and keeps active work bounded',
    () async {
      final scheduler = VenireRequestScheduler();
      final blocked = Completer<int>();
      final work = [
        for (var i = 0; i < 10; i++)
          scheduler.run(() => blocked.future, priority: i < 8 ? high : focus),
      ];
      final started = <int>[];
      final withdrawn = <Future<void>>[];
      for (var i = 0; i < 100; i++) {
        final view = VenireRequestScope();
        final request = scheduler.run(
          () async => started.add(i),
          scope: view,
          priority: focus,
        );
        withdrawn.add(
          expectLater(request, throwsA(isA<VenireRequestCancelled>())),
        );
        view.dispose();
        expect(scheduler.activeCount, 10);
        expect(scheduler.queuedCount, 0);
      }
      final current = scheduler.run(
        () async => started.add(100),
        priority: focus,
      );
      blocked.complete(0);
      await Future.wait([...work, ...withdrawn, current]);
      expect(started, [100]);
      expect(scheduler.activeCount, 0);
      expect(scheduler.queuedCount, 0);
    },
  );

  test(
    'invalidating a key detaches older writers, and errors restore slots',
    () async {
      final scheduler = VenireRequestScheduler();
      final group = VenireRequestGroup<String, int>(scheduler: scheduler);
      final old = Completer<int>();
      final next = Completer<int>();
      final first = group.run('x', () => old.future);
      group.forget('x');
      final second = group.run('x', () => next.future);
      old.complete(1);
      expect(await first, 1);
      final third = group.run('x', () async => 999);
      next.complete(2);
      expect(await Future.wait([second, third]), [2, 2]);
      await expectLater(
        group.run('x', () => throw StateError('error')),
        throwsStateError,
      );
      await expectLater(
        group.run('x', () async => throw StateError('error')),
        throwsStateError,
      );
      expect(await group.run('x', () async => 3), 3);
      expect(scheduler.activeCount, 0);
      expect(() => VenireRequestScheduler(reserved: 10), throwsArgumentError);
    },
  );
}
