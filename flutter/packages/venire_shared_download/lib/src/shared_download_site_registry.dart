import 'dart:async';

import 'package:meta/meta.dart';

/// Unified download task snapshot contributed by an external/special site
/// (for example, Rossi manga chapters) into the shared Venire Download Center.
@immutable
final class SharedDownloadSiteTask {
  const SharedDownloadSiteTask({
    required this.siteId,
    required this.siteDisplayName,
    required this.taskId,
    required this.nativeTaskKey,
    required this.workId,
    required this.title,
    required this.status,
    this.nativeNumericId,
    this.progress = 0.0,
    this.completedUnits = 0,
    this.totalUnits = 0,
    this.errorMessage,
    this.outputPath = '',
    this.coverUrl = '',
    this.tags = const <String>[],
    this.sourcePlugin = '',
    this.updatedAtMs = 0,
  });

  /// Canonical site identifier (e.g. `rossi`).
  final String siteId;

  /// Human-readable site display name (e.g. `Rossi`).
  final String siteDisplayName;

  /// Globally unique task identifier prefixed by site (e.g. `rossi:42`).
  final String taskId;

  /// Native queue key used by the owning module for pause/resume operations.
  final String nativeTaskKey;

  /// Optional native numeric row ID used by the owning module for retry/cancel.
  final int? nativeNumericId;

  final String workId;
  final String title;

  /// Normalized status: `downloading`, `queued`, `paused`, `completed`, `failed`, or `cancelled`.
  final String status;

  final double progress;
  final int completedUnits;
  final int totalUnits;
  final String? errorMessage;
  final String outputPath;
  final String coverUrl;
  final List<String> tags;
  final String sourcePlugin;
  final int updatedAtMs;
}

/// Bridge contract implemented by any special site (such as Rossi) to expose
/// live download tasks and queue controls to the unified Download Center.
abstract interface class SharedDownloadSiteProvider {
  String get siteId;
  String get displayName;

  List<SharedDownloadSiteTask> get tasks;

  Future<void> pauseTask(SharedDownloadSiteTask task);
  Future<void> resumeTask(SharedDownloadSiteTask task);
  Future<void> retryTask(SharedDownloadSiteTask task);
  Future<void> cancelTask(SharedDownloadSiteTask task);
}

/// Process-wide reactive registry aggregating special-site download providers
/// (e.g., Rossi) into the unified Venire Download Center without tight coupling.
final class SharedDownloadSiteRegistry {
  SharedDownloadSiteRegistry._();

  static final SharedDownloadSiteRegistry instance =
      SharedDownloadSiteRegistry._();

  final Map<String, SharedDownloadSiteProvider> _providers =
      <String, SharedDownloadSiteProvider>{};
  final Set<void Function()> _listeners = <void Function()>{};
  final StreamController<void> _changes = StreamController<void>.broadcast();

  Stream<void> get onChanged => _changes.stream;

  void addListener(void Function() listener) {
    _listeners.add(listener);
  }

  void removeListener(void Function() listener) {
    _listeners.remove(listener);
  }

  void _notify() {
    if (!_changes.isClosed) {
      _changes.add(null);
    }
    for (final listener in List<void Function()>.of(_listeners)) {
      listener();
    }
  }

  void registerProvider(SharedDownloadSiteProvider provider) {
    _providers[provider.siteId] = provider;
    _notify();
  }

  void unregisterProvider(String siteId) {
    if (_providers.remove(siteId) != null) {
      _notify();
    }
  }

  void notifySiteUpdated(String siteId) {
    if (_providers.containsKey(siteId)) {
      _notify();
    }
  }

  List<SharedDownloadSiteProvider> get providers =>
      List<SharedDownloadSiteProvider>.unmodifiable(_providers.values);

  bool hasSite(String siteId) => _providers.containsKey(siteId);

  List<SharedDownloadSiteTask> tasksForSite(String siteId) {
    final provider = _providers[siteId];
    if (provider == null) return const <SharedDownloadSiteTask>[];
    return List<SharedDownloadSiteTask>.unmodifiable(provider.tasks);
  }

  List<SharedDownloadSiteTask> get allTasks {
    final out = <SharedDownloadSiteTask>[];
    for (final provider in _providers.values) {
      out.addAll(provider.tasks);
    }
    return List<SharedDownloadSiteTask>.unmodifiable(out);
  }

  SharedDownloadSiteTask? findTask(String taskId) {
    for (final provider in _providers.values) {
      for (final task in provider.tasks) {
        if (task.taskId == taskId) return task;
      }
    }
    return null;
  }

  bool handlesTaskId(String taskId) => findTask(taskId) != null;

  Future<bool> togglePauseTask(String taskId) async {
    for (final provider in _providers.values) {
      for (final task in provider.tasks) {
        if (task.taskId == taskId) {
          if (task.status == 'paused') {
            await provider.resumeTask(task);
          } else {
            await provider.pauseTask(task);
          }
          _notify();
          return true;
        }
      }
    }
    return false;
  }

  Future<bool> retryTask(String taskId) async {
    for (final provider in _providers.values) {
      for (final task in provider.tasks) {
        if (task.taskId == taskId) {
          await provider.retryTask(task);
          _notify();
          return true;
        }
      }
    }
    return false;
  }

  Future<bool> cancelTask(String taskId) async {
    for (final provider in _providers.values) {
      for (final task in provider.tasks) {
        if (task.taskId == taskId) {
          await provider.cancelTask(task);
          _notify();
          return true;
        }
      }
    }
    return false;
  }
}
