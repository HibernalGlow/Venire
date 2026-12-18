import 'dart:async';
import 'dart:collection';

/// Increasing demand, from retained views to the user's current request.
enum VenireRequestPriority { background, normal, high, focused }

/// Only returned when a request loses its last consumer before dispatch.
final class VenireRequestCancelled implements Exception {
  const VenireRequestCancelled();
}

/// One view's interest in any number of requests. Lower [ceiling] when the
/// view loses focus, restore it on return, and [dispose] it on permanent exit.
final class VenireRequestScope {
  VenireRequestScope({
    VenireRequestPriority ceiling = VenireRequestPriority.focused,
  }) : _ceiling = ceiling;

  final _jobs = <_Job<dynamic>>{};
  VenireRequestPriority _ceiling;
  bool _disposed = false;

  bool get isDisposed => _disposed;
  VenireRequestPriority get ceiling => _ceiling;

  set ceiling(VenireRequestPriority value) {
    if (_disposed || value == _ceiling) return;
    _ceiling = value;
    _refresh();
  }

  void dispose() {
    if (_disposed) return;
    _disposed = true;
    _refresh();
    _jobs.clear();
  }

  void _refresh() {
    final schedulers = <VenireRequestScheduler>{};
    for (final job in _jobs) {
      if (_disposed) job.consumers.remove(this);
      job.reprioritize();
      schedulers.add(job.scheduler);
    }
    for (final scheduler in schedulers) {
      scheduler._drain();
    }
  }
}

/// Admission control for leaf operations. Do not await another job in the same
/// scheduler from inside an admitted operation. Transport owns its timeouts.
final class VenireRequestScheduler {
  VenireRequestScheduler({
    this.maxConcurrent = 10,
    this.reserved = 2,
    this.secondaryDuringFocus = 2,
  }) {
    if (maxConcurrent < 1 ||
        reserved < 0 ||
        reserved >= maxConcurrent ||
        secondaryDuringFocus < 1 ||
        secondaryDuringFocus > maxConcurrent - reserved) {
      throw ArgumentError('Invalid concurrency limits');
    }
  }

  /// Shared by all participating modules in the current isolate.
  static final shared = VenireRequestScheduler();

  final int maxConcurrent;
  final int reserved;
  final int secondaryDuringFocus;

  final _queues = {
    for (final priority in VenireRequestPriority.values)
      priority: LinkedHashSet<_Job<dynamic>>(),
  };
  final _active = <_Job<dynamic>>{};
  int _sequence = 0;
  int _bypasses = 0;
  bool _draining = false;

  int get activeCount => _active.length;
  int get queuedCount => _queues.values.fold(0, (n, q) => n + q.length);

  Future<T> run<T>(
    Future<T> Function() load, {
    VenireRequestPriority priority = VenireRequestPriority.normal,
    VenireRequestScope? scope,
  }) => _Job<T>(this, load).attach(priority, scope);

  void _drain() {
    if (_draining) return;
    _draining = true;
    try {
      while (_active.length < maxConcurrent) {
        final next = _next();
        if (next == null) break;
        _queues[next.priority]!.remove(next);
        _active.add(next);
        unawaited(next.start());
      }
    } finally {
      _draining = false;
    }
  }

  _Job<dynamic>? _next() {
    const focus = VenireRequestPriority.focused;
    final urgent = _queues[focus]!;
    if (urgent.isNotEmpty) return urgent.first;

    final focused = _active.where((job) => job.priority == focus).length;
    final limit = focused == 0
        ? maxConcurrent - reserved
        : secondaryDuringFocus;
    if (_active.length - focused >= limit) return null;

    // FIFO within each class. Every fifth contested secondary slot goes to
    // the oldest head, so a stream of adjacent pages cannot starve thumbnails.
    _Job<dynamic>? oldest;
    _Job<dynamic>? highest;
    for (final queue in _queues.values) {
      if (queue.isEmpty) continue;
      highest = queue.first;
      if (oldest == null || highest.sequence < oldest.sequence) {
        oldest = highest;
      }
    }
    if (highest == oldest || _bypasses >= 4) {
      _bypasses = 0;
      return oldest;
    }
    _bypasses++;
    return highest;
  }
}

/// A typed, caller-owned namespace for coalescing equivalent reads. Include
/// account, source and request headers in [K] where they affect the result.
/// Completed results are never cached by the scheduler.
final class VenireRequestGroup<K extends Object, T> {
  VenireRequestGroup({VenireRequestScheduler? scheduler})
    : scheduler = scheduler ?? VenireRequestScheduler.shared;

  final VenireRequestScheduler scheduler;
  final _pending = <K, _Job<T>>{};

  Future<T> run(
    K key,
    Future<T> Function() load, {
    VenireRequestPriority priority = VenireRequestPriority.normal,
    VenireRequestScope? scope,
  }) {
    if (scope?._disposed == true) {
      return Future.error(const VenireRequestCancelled());
    }
    final job = _pending.putIfAbsent(key, () {
      final created = _Job<T>(scheduler, load);
      created.onDone = () {
        if (identical(_pending[key], created)) _pending.remove(key);
      };
      return created;
    });
    return job.attach(priority, scope);
  }

  /// Whether an equivalent read is still queued or running.
  bool isPending(K key) => _pending.containsKey(key);

  /// Detach invalidated reads. Existing callers still get their result.
  void forget(K key) => _pending.remove(key);
  void clear() => _pending.clear();
}

final class _Job<T> {
  _Job(this.scheduler, this.load);

  final VenireRequestScheduler scheduler;
  final Future<T> Function() load;
  final _result = Completer<T>();
  final consumers = <VenireRequestScope?, VenireRequestPriority>{};
  void Function()? onDone;
  VenireRequestPriority? priority;
  int sequence = 0;

  Future<T> attach(VenireRequestPriority demand, VenireRequestScope? scope) {
    if (scope?._disposed == true) {
      return Future.error(const VenireRequestCancelled());
    }
    scope?._jobs.add(this);
    final previous = consumers[scope];
    if (previous == null || previous.index < demand.index) {
      consumers[scope] = demand;
    }
    reprioritize();
    scheduler._drain();
    return _result.future;
  }

  void reprioritize() {
    var next = VenireRequestPriority.background;
    consumers.forEach((scope, demand) {
      final cap = scope?.ceiling ?? demand;
      final effective = cap.index < demand.index ? cap : demand;
      if (effective.index > next.index) next = effective;
    });
    if (scheduler._active.contains(this)) {
      priority = next;
      return;
    }
    if (consumers.isNotEmpty && priority == next) return;
    scheduler._queues[priority]?.remove(this);
    if (consumers.isEmpty) {
      onDone?.call();
      _result.completeError(const VenireRequestCancelled());
      return;
    }
    priority = next;
    sequence = scheduler._sequence++;
    scheduler._queues[next]!.add(this);
  }

  Future<void> start() async {
    try {
      _result.complete(await load());
    } catch (error, stack) {
      _result.completeError(error, stack);
    } finally {
      for (final scope in consumers.keys) {
        scope?._jobs.remove(this);
      }
      consumers.clear();
      onDone?.call();
      scheduler._active.remove(this);
      scheduler._drain();
    }
  }
}
