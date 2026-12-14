import 'dart:async';
import 'dart:convert';

import 'package:meta/meta.dart';

/// Mirror of `venire_state_core::DownloadStatus`.
enum VenireDownloadStatus {
  queued,
  running,
  paused,
  completed,
  failed,
  cancelled;

  static VenireDownloadStatus parse(String? raw) {
    return switch (raw) {
      'queued' => VenireDownloadStatus.queued,
      'running' => VenireDownloadStatus.running,
      'paused' => VenireDownloadStatus.paused,
      'completed' => VenireDownloadStatus.completed,
      'failed' => VenireDownloadStatus.failed,
      'cancelled' => VenireDownloadStatus.cancelled,
      _ => VenireDownloadStatus.queued,
    };
  }
}

@immutable
final class VenireAccountProfile {
  const VenireAccountProfile({
    required this.accountId,
    required this.displayName,
    required this.provider,
  });

  final String accountId;
  final String displayName;
  final String provider;

  factory VenireAccountProfile.fromJson(Map<String, Object?> json) {
    return VenireAccountProfile(
      accountId: (json['account_id'] as String?) ?? '',
      displayName: (json['display_name'] as String?) ?? '',
      provider: (json['provider'] as String?) ?? '',
    );
  }
}

@immutable
final class VenireAccountSyncView {
  const VenireAccountSyncView({
    this.activeAccountId,
    this.accounts = const [],
    this.syncKind = 'idle',
    this.syncProgress,
    this.syncError,
  });

  final String? activeAccountId;
  final List<VenireAccountProfile> accounts;
  final String syncKind;
  final double? syncProgress;
  final String? syncError;

  factory VenireAccountSyncView.fromJson(Map<String, Object?> json) {
    final rawAccounts = json['accounts'];
    final accounts = <VenireAccountProfile>[
      if (rawAccounts is List)
        for (final item in rawAccounts)
          if (item is Map<String, Object?>) VenireAccountProfile.fromJson(item),
    ];
    final status = json['sync_status'] as Map<String, Object?>? ?? const {};
    return VenireAccountSyncView(
      activeAccountId: json['active_account_id'] as String?,
      accounts: List.unmodifiable(accounts),
      syncKind: (status['kind'] as String?) ?? 'idle',
      syncProgress: (status['progress'] as num?)?.toDouble(),
      syncError: status['message'] as String?,
    );
  }
}

@immutable
final class VenireLibraryGuardView {
  const VenireLibraryGuardView({
    this.accountId,
    this.keptKeys = const {},
    this.bookmarkedIds = const {},
    this.mutedTags = const {},
    this.mutedPixivUserIds = const {},
    this.mutedPixivWorkIds = const {},
    this.mutedExternalKeys = const {},
  });

  final String? accountId;
  final Set<String> keptKeys;
  final Set<String> bookmarkedIds;
  final Set<String> mutedTags;
  final Set<String> mutedPixivUserIds;
  final Set<String> mutedPixivWorkIds;
  final Set<String> mutedExternalKeys;

  factory VenireLibraryGuardView.fromJson(Map<String, Object?> json) {
    Set<String> readSet(String key) {
      final raw = json[key];
      if (raw is! List) return const {};
      return Set.unmodifiable({
        for (final e in raw)
          if (e is String) e,
      });
    }

    return VenireLibraryGuardView(
      accountId: json['account_id'] as String?,
      keptKeys: readSet('kept_keys'),
      bookmarkedIds: readSet('bookmarked_ids'),
      mutedTags: readSet('muted_tags'),
      mutedPixivUserIds: readSet('muted_pixiv_user_ids'),
      mutedPixivWorkIds: readSet('muted_pixiv_work_ids'),
      mutedExternalKeys: readSet('muted_external_keys'),
    );
  }

  /// Mirrors `AccountLibraryState::is_artwork_muted` with exact Pixiv vs.
  /// external source isolation.
  bool isArtworkMuted({
    required String source,
    required String workId,
    String? userId,
    Iterable<String> tags = const [],
  }) {
    for (final tag in tags) {
      if (mutedTags.contains(tag.trim().toLowerCase())) {
        return true;
      }
    }
    final normalizedSource = source.trim().toLowerCase();
    final trimmedWork = workId.trim();
    if (normalizedSource.isEmpty || normalizedSource == 'pixiv') {
      if (trimmedWork.isNotEmpty && mutedPixivWorkIds.contains(trimmedWork)) {
        return true;
      }
      final trimmedUser = userId?.trim() ?? '';
      if (trimmedUser.isNotEmpty && mutedPixivUserIds.contains(trimmedUser)) {
        return true;
      }
      return false;
    }
    return mutedExternalKeys.contains('$normalizedSource:$trimmedWork');
  }
}

@immutable
final class VenireDownloadTaskView {
  const VenireDownloadTaskView({
    required this.taskId,
    required this.source,
    required this.title,
    required this.targetPath,
    required this.status,
    required this.progress,
    required this.bytesDownloaded,
    this.totalBytes,
    this.error,
    required this.attempt,
  });

  final String taskId;
  final String source;
  final String title;
  final String targetPath;
  final VenireDownloadStatus status;
  final double progress;
  final int bytesDownloaded;
  final int? totalBytes;
  final String? error;
  final int attempt;

  factory VenireDownloadTaskView.fromJson(Map<String, Object?> json) {
    return VenireDownloadTaskView(
      taskId: (json['task_id'] as String?) ?? '',
      source: (json['source'] as String?) ?? '',
      title: (json['title'] as String?) ?? '',
      targetPath: (json['target_path'] as String?) ?? '',
      status: VenireDownloadStatus.parse(json['status'] as String?),
      progress: (json['progress'] as num?)?.toDouble() ?? 0.0,
      bytesDownloaded: (json['bytes_downloaded'] as num?)?.toInt() ?? 0,
      totalBytes: (json['total_bytes'] as num?)?.toInt(),
      error: json['error'] as String?,
      attempt: (json['attempt'] as num?)?.toInt() ?? 0,
    );
  }
}

@immutable
final class VenireDownloadQueueView {
  const VenireDownloadQueueView({
    this.total = 0,
    this.queued = 0,
    this.running = 0,
    this.paused = 0,
    this.completed = 0,
    this.failed = 0,
    this.cancelled = 0,
    this.overallProgress = 0.0,
    this.tasks = const [],
  });

  final int total;
  final int queued;
  final int running;
  final int paused;
  final int completed;
  final int failed;
  final int cancelled;
  final double overallProgress;
  final List<VenireDownloadTaskView> tasks;

  factory VenireDownloadQueueView.fromJson(Map<String, Object?> json) {
    final summary = json['summary'] as Map<String, Object?>? ?? const {};
    final rawTasks = json['tasks'];
    final tasks = <VenireDownloadTaskView>[
      if (rawTasks is List)
        for (final item in rawTasks)
          if (item is Map<String, Object?>) VenireDownloadTaskView.fromJson(item),
    ];
    return VenireDownloadQueueView(
      total: (summary['total'] as num?)?.toInt() ?? 0,
      queued: (summary['queued'] as num?)?.toInt() ?? 0,
      running: (summary['running'] as num?)?.toInt() ?? 0,
      paused: (summary['paused'] as num?)?.toInt() ?? 0,
      completed: (summary['completed'] as num?)?.toInt() ?? 0,
      failed: (summary['failed'] as num?)?.toInt() ?? 0,
      cancelled: (summary['cancelled'] as num?)?.toInt() ?? 0,
      overallProgress: (summary['overall_progress'] as num?)?.toDouble() ?? 0.0,
      tasks: List.unmodifiable(tasks),
    );
  }
}

@immutable
final class VenireNovelProgressEntry {
  const VenireNovelProgressEntry({
    required this.novelId,
    required this.chapterIndex,
    required this.charOffset,
    this.totalChars,
    required this.progress,
    required this.finished,
  });

  final String novelId;
  final int chapterIndex;
  final int charOffset;
  final int? totalChars;
  final double progress;
  final bool finished;

  factory VenireNovelProgressEntry.fromJson(Map<String, Object?> json) {
    return VenireNovelProgressEntry(
      novelId: (json['novel_id'] as String?) ?? '',
      chapterIndex: (json['chapter_index'] as num?)?.toInt() ?? 0,
      charOffset: (json['char_offset'] as num?)?.toInt() ?? 0,
      totalChars: (json['total_chars'] as num?)?.toInt(),
      progress: (json['progress'] as num?)?.toDouble() ?? 0.0,
      finished: (json['finished'] as bool?) ?? false,
    );
  }
}

@immutable
final class VenireNovelProgressView {
  const VenireNovelProgressView({
    this.lastReadNovelId,
    this.totalTracked = 0,
    this.finishedCount = 0,
    this.entries = const [],
  });

  final String? lastReadNovelId;
  final int totalTracked;
  final int finishedCount;
  final List<VenireNovelProgressEntry> entries;

  factory VenireNovelProgressView.fromJson(Map<String, Object?> json) {
    final rawEntries = json['entries'];
    return VenireNovelProgressView(
      lastReadNovelId: json['last_read_novel_id'] as String?,
      totalTracked: (json['total_tracked'] as num?)?.toInt() ?? 0,
      finishedCount: (json['finished_count'] as num?)?.toInt() ?? 0,
      entries: List.unmodifiable([
        if (rawEntries is List)
          for (final item in rawEntries)
            if (item is Map<String, Object?>)
              VenireNovelProgressEntry.fromJson(item),
      ]),
    );
  }
}

@immutable
final class VenireActiveArtistSummary {
  const VenireActiveArtistSummary({
    required this.sourceId,
    required this.artistId,
    required this.displayName,
    required this.activeTab,
    this.tagFilter,
    required this.isFollowing,
  });

  final String sourceId;
  final String artistId;
  final String displayName;
  final String activeTab;
  final String? tagFilter;
  final bool isFollowing;

  factory VenireActiveArtistSummary.fromJson(Map<String, Object?> json) {
    return VenireActiveArtistSummary(
      sourceId: (json['source_id'] as String?) ?? 'pixiv',
      artistId: (json['artist_id'] as String?) ?? '',
      displayName: (json['display_name'] as String?) ?? '',
      activeTab: (json['active_tab'] as String?) ?? 'illusts',
      tagFilter: json['tag_filter'] as String?,
      isFollowing: (json['is_following'] as bool?) ?? false,
    );
  }
}

@immutable
final class VenireArtistWorkspaceView {
  const VenireArtistWorkspaceView({
    this.active,
    this.followedArtistKeys = const {},
    this.recentArtistKeys = const [],
  });

  final VenireActiveArtistSummary? active;
  final Set<String> followedArtistKeys;
  final List<String> recentArtistKeys;

  factory VenireArtistWorkspaceView.fromJson(Map<String, Object?> json) {
    final rawActive = json['active'];
    final rawFollowed = json['followed_artist_keys'];
    final rawRecent = json['recent_artist_keys'];
    return VenireArtistWorkspaceView(
      active: rawActive is Map<String, Object?>
          ? VenireActiveArtistSummary.fromJson(rawActive)
          : null,
      followedArtistKeys: Set.unmodifiable({
        if (rawFollowed is List)
          for (final e in rawFollowed)
            if (e is String) e,
      }),
      recentArtistKeys: List.unmodifiable([
        if (rawRecent is List)
          for (final e in rawRecent)
            if (e is String) e,
      ]),
    );
  }
}

@immutable
final class VenireStateSnapshot {
  const VenireStateSnapshot({
    this.revision = 0,
    this.accountSync = const VenireAccountSyncView(),
    this.libraryGuard = const VenireLibraryGuardView(),
    this.downloads = const VenireDownloadQueueView(),
    this.novelProgress = const VenireNovelProgressView(),
    this.artistWorkspace = const VenireArtistWorkspaceView(),
    this.lastHostError,
    this.activeOpaqueSurfaceHandle,
  });

  final int revision;
  final VenireAccountSyncView accountSync;
  final VenireLibraryGuardView libraryGuard;
  final VenireDownloadQueueView downloads;
  final VenireNovelProgressView novelProgress;
  final VenireArtistWorkspaceView artistWorkspace;
  final String? lastHostError;
  final int? activeOpaqueSurfaceHandle;

  factory VenireStateSnapshot.fromJson(Map<String, Object?> json) {
    final data = json['data'] as Map<String, Object?>? ?? const {};
    return VenireStateSnapshot(
      revision: (json['revision'] as num?)?.toInt() ?? 0,
      accountSync: VenireAccountSyncView.fromJson(
        data['account_sync'] as Map<String, Object?>? ?? const {},
      ),
      libraryGuard: VenireLibraryGuardView.fromJson(
        data['library_guard'] as Map<String, Object?>? ?? const {},
      ),
      downloads: VenireDownloadQueueView.fromJson(
        data['downloads'] as Map<String, Object?>? ?? const {},
      ),
      novelProgress: VenireNovelProgressView.fromJson(
        data['novel_progress'] as Map<String, Object?>? ?? const {},
      ),
      artistWorkspace: VenireArtistWorkspaceView.fromJson(
        data['artist_workspace'] as Map<String, Object?>? ?? const {},
      ),
      lastHostError: data['last_host_error'] as String?,
      activeOpaqueSurfaceHandle:
          (data['active_opaque_surface_handle'] as num?)?.toInt(),
    );
  }

  static VenireStateSnapshot fromJsonString(String raw) {
    final decoded = jsonDecode(raw);
    if (decoded is! Map<String, Object?>) {
      throw const FormatException('Expected Revisioned<VenireViewModel> object');
    }
    return VenireStateSnapshot.fromJson(decoded);
  }
}

/// Thin framework-agnostic Dart adapter for `venire_state_core` (ADR-0028 M1).
///
/// Deduplicates snapshots in O(1) using monotonic `revision`, supports both
/// push streams (FRB `StreamSink` / EventChannel) and RPC dispatch, and avoids
/// any Flutter/Riverpod/BLoC lock-in.
final class VenireStateStore {
  VenireStateStore({
    required Future<VenireStateSnapshot> Function(Map<String, Object?> event)
    dispatchEventFn,
    required Future<VenireStateSnapshot> Function() fetchViewFn,
    Stream<String>? pushJsonStream,
  }) : _dispatchEventFn = dispatchEventFn,
       _fetchViewFn = fetchViewFn {
    if (pushJsonStream != null) {
      _pushSub = pushJsonStream.listen((raw) {
        try {
          applySnapshot(VenireStateSnapshot.fromJsonString(raw));
        } catch (_) {
          // Ignore malformed frames on push channel; next revision heals state.
        }
      });
    }
  }

  final Future<VenireStateSnapshot> Function(Map<String, Object?> event)
  _dispatchEventFn;
  final Future<VenireStateSnapshot> Function() _fetchViewFn;
  final _controller = StreamController<VenireStateSnapshot>.broadcast();
  StreamSubscription<String>? _pushSub;
  VenireStateSnapshot _current = const VenireStateSnapshot();
  bool _disposed = false;

  VenireStateSnapshot get current => _current;
  int get revision => _current.revision;
  Stream<VenireStateSnapshot> get stream => _controller.stream;

  /// Applies an incoming snapshot only if `snapshot.revision > _current.revision`
  /// (or if `snapshot.revision == 0 && _current.revision == 0` is forced on hydrate).
  bool applySnapshot(VenireStateSnapshot snapshot, {bool forceZero = false}) {
    if (_disposed) return false;
    if (snapshot.revision < _current.revision) return false;
    if (snapshot.revision == _current.revision && !forceZero) return false;
    _current = snapshot;
    _controller.add(snapshot);
    return true;
  }

  Future<VenireStateSnapshot> hydrate() async {
    final snap = await _fetchViewFn();
    applySnapshot(snap, forceZero: snap.revision == 0 && _current.revision == 0);
    return _current;
  }

  Future<VenireStateSnapshot> dispatch(Map<String, Object?> event) async {
    final snap = await _dispatchEventFn(event);
    applySnapshot(snap);
    return _current;
  }

  Future<VenireStateSnapshot> upsertAccount({
    required String accountId,
    required String displayName,
    String provider = 'pixiv',
    bool activate = true,
  }) => dispatch({
    'domain': 'account_sync',
    'payload': {
      'type': 'register_account',
      'profile': {
        'account_id': accountId,
        'display_name': displayName,
        'provider': provider,
      },
      'activate': activate,
    },
  });

  Future<VenireStateSnapshot> switchAccount(String accountId) => dispatch({
    'domain': 'account_sync',
    'payload': {'type': 'switch_account', 'account_id': accountId},
  });

  Future<VenireStateSnapshot> hydrateAccountLibrary({
    required String accountId,
    Iterable<String> keptKeys = const [],
    Iterable<String> bookmarkedIds = const [],
    Iterable<String> mutedTags = const [],
    Iterable<String> mutedPixivUserIds = const [],
    Iterable<String> mutedPixivWorkIds = const [],
    Iterable<String> mutedExternalKeys = const [],
  }) => dispatch({
    'domain': 'library_guard',
    'payload': {
      'type': 'hydrate_account_library',
      'account_id': accountId,
      'state': {
        'kept_keys': keptKeys.toList(),
        'bookmarked_ids': bookmarkedIds.toList(),
        'muted_tags': mutedTags.toList(),
        'muted_pixiv_user_ids': mutedPixivUserIds.toList(),
        'muted_pixiv_work_ids': mutedPixivWorkIds.toList(),
        'muted_external_keys': mutedExternalKeys.toList(),
      },
    },
  });

  Future<VenireStateSnapshot> setKept(String key, bool kept) => dispatch({
    'domain': 'library_guard',
    'payload': {'type': 'set_kept', 'key': key, 'kept': kept},
  });

  Future<VenireStateSnapshot> setBookmarked(String artworkId, bool bookmarked) =>
      dispatch({
        'domain': 'library_guard',
        'payload': {
          'type': 'set_bookmarked',
          'artwork_id': artworkId,
          'bookmarked': bookmarked,
        },
      });

  Future<VenireStateSnapshot> addMutedTag(String tag) => dispatch({
    'domain': 'library_guard',
    'payload': {'type': 'add_muted_tag', 'tag': tag},
  });

  Future<VenireStateSnapshot> removeMutedTag(String tag) => dispatch({
    'domain': 'library_guard',
    'payload': {'type': 'remove_muted_tag', 'tag': tag},
  });

  Future<VenireStateSnapshot> addMutedPixivUser(String userId) => dispatch({
    'domain': 'library_guard',
    'payload': {'type': 'add_muted_pixiv_user', 'user_id': userId},
  });

  Future<VenireStateSnapshot> removeMutedPixivUser(String userId) => dispatch({
    'domain': 'library_guard',
    'payload': {'type': 'remove_muted_pixiv_user', 'user_id': userId},
  });

  Future<VenireStateSnapshot> addMutedPixivWork(String workId) => dispatch({
    'domain': 'library_guard',
    'payload': {'type': 'add_muted_pixiv_work', 'work_id': workId},
  });

  Future<VenireStateSnapshot> removeMutedPixivWork(String workId) => dispatch({
    'domain': 'library_guard',
    'payload': {'type': 'remove_muted_pixiv_work', 'work_id': workId},
  });

  Future<VenireStateSnapshot> updateNovelProgress({
    required String novelId,
    int chapterIndex = 0,
    int charOffset = 0,
    int? totalChars,
    required double progress,
  }) => dispatch({
    'domain': 'novel_progress',
    'payload': {
      'type': 'update_progress',
      'novel_id': novelId,
      'chapter_index': chapterIndex,
      'char_offset': charOffset,
      if (totalChars != null) 'total_chars': totalChars,
      'progress': progress,
    },
  });

  Future<VenireStateSnapshot> setArtistFollow({
    required String sourceId,
    required String artistId,
    required bool following,
  }) => dispatch({
    'domain': 'artist_workspace',
    'payload': {
      'type': 'set_follow',
      'source_id': sourceId,
      'artist_id': artistId,
      'following': following,
    },
  });

  Future<VenireStateSnapshot> enqueueDownload({
    required String taskId,
    required String source,
    required String title,
    required String targetPath,
  }) => dispatch({
    'domain': 'download',
    'payload': {
      'type': 'enqueue',
      'task_id': taskId,
      'source': source,
      'title': title,
      'target_path': targetPath,
    },
  });

  Future<VenireStateSnapshot> pauseDownload(String taskId) => dispatch({
    'domain': 'download',
    'payload': {'type': 'pause', 'task_id': taskId},
  });

  Future<VenireStateSnapshot> resumeDownload(String taskId) => dispatch({
    'domain': 'download',
    'payload': {'type': 'resume', 'task_id': taskId},
  });

  Future<VenireStateSnapshot> cancelDownload(String taskId) => dispatch({
    'domain': 'download',
    'payload': {'type': 'cancel', 'task_id': taskId},
  });

  Future<VenireStateSnapshot> clearFinishedDownloads() => dispatch({
    'domain': 'download',
    'payload': {'type': 'clear_finished'},
  });

  Future<VenireStateSnapshot> openArtist({
    required String sourceId,
    required String artistId,
    required String displayName,
  }) => dispatch({
    'domain': 'artist_workspace',
    'payload': {
      'type': 'open_artist',
      'source_id': sourceId,
      'artist_id': artistId,
      'display_name': displayName,
    },
  });

  Future<VenireStateSnapshot> selectArtistTab(String tab) => dispatch({
    'domain': 'artist_workspace',
    'payload': {'type': 'select_tab', 'tab': tab},
  });

  Future<VenireStateSnapshot> setArtistTagFilter(String? tag) => dispatch({
    'domain': 'artist_workspace',
    'payload': {'type': 'set_tag_filter', 'tag': tag},
  });

  Future<VenireStateSnapshot> closeArtist() => dispatch({
    'domain': 'artist_workspace',
    'payload': {'type': 'close_artist'},
  });

  Future<void> dispose() async {
    _disposed = true;
    await _pushSub?.cancel();
    await _controller.close();
  }
}

@immutable
final class VenireShadowDiff {
  const VenireShadowDiff({
    required this.field,
    required this.legacyValue,
    required this.rustValue,
  });

  final String field;
  final Object? legacyValue;
  final Object? rustValue;

  @override
  String toString() =>
      'VenireShadowDiff($field: legacy=$legacyValue, rust=$rustValue)';
}

/// Shadow Mode comparator for ADR-0028 M1: verifies parity between legacy
/// Dart controller state and `VenireStateSnapshot` from `venire_state_core`.
abstract final class VenireShadowComparator {
  static List<VenireShadowDiff> compare({
    required VenireStateSnapshot rustSnapshot,
    required Set<String> legacyKeptKeys,
    required Set<String> legacyBookmarkedIds,
    required Iterable<String> legacyMutedTags,
    required Set<int> legacyMutedUserIds,
    required Set<int> legacyMutedWorkIds,
    required Map<String, VenireDownloadStatus> legacyDownloadStatuses,
  }) {
    final diffs = <VenireShadowDiff>[];
    final guard = rustSnapshot.libraryGuard;

    void checkSet(String field, Set<String> legacy, Set<String> rust) {
      if (legacy.length != rust.length || !legacy.containsAll(rust)) {
        diffs.add(
          VenireShadowDiff(
            field: field,
            legacyValue: legacy.toList()..sort(),
            rustValue: rust.toList()..sort(),
          ),
        );
      }
    }

    checkSet('kept_keys', legacyKeptKeys, guard.keptKeys);
    checkSet('bookmarked_ids', legacyBookmarkedIds, guard.bookmarkedIds);

    final normalizedLegacyTags = {
      for (final t in legacyMutedTags)
        if (t.trim().isNotEmpty) t.trim().toLowerCase(),
    };
    checkSet('muted_tags', normalizedLegacyTags, guard.mutedTags);

    checkSet(
      'muted_pixiv_user_ids',
      {for (final id in legacyMutedUserIds) '$id'},
      guard.mutedPixivUserIds,
    );
    checkSet(
      'muted_pixiv_work_ids',
      {for (final id in legacyMutedWorkIds) '$id'},
      guard.mutedPixivWorkIds,
    );

    final rustStatuses = {
      for (final t in rustSnapshot.downloads.tasks) t.taskId: t.status,
    };
    if (legacyDownloadStatuses.length != rustStatuses.length ||
        legacyDownloadStatuses.entries.any(
          (e) => rustStatuses[e.key] != e.value,
        )) {
      diffs.add(
        VenireShadowDiff(
          field: 'download_statuses',
          legacyValue: legacyDownloadStatuses,
          rustValue: rustStatuses,
        ),
      );
    }

    return diffs;
  }
}
