import 'package:flutter/foundation.dart';

part 'quick_review_undo_entry.dart';

/// 1:1 对齐 Ptilo `QuickReviewModels.kt` 的 `QuickReviewReadState`。
enum QuickReviewReadState {
  unread('未读'),
  viewed('部分已读'),
  read('已读'),
  skipped('已跳过');

  const QuickReviewReadState(this.label);

  final String label;
}

/// 1:1 对齐 Ptilo `QuickReviewPreferences.kt` 的 `QuickReviewLayout`。
enum QuickReviewLayout {
  grid('网格总览'),
  focused('逐件回顾');

  const QuickReviewLayout(this.label);

  final String label;
}

/// 1:1 对齐 Ptilo `QuickReviewPreferences.kt` 的 `QuickReviewSource`。
enum QuickReviewSource {
  following('关注动态'),
  bookmarks('收藏'),
  history('浏览历史'),
  both('收藏与历史');

  const QuickReviewSource(this.label);

  final String label;
}

/// 1:1 对齐 Ptilo `QuickReviewPreferences.kt` 的 `QuickReviewMedia`。
enum QuickReviewMedia {
  illustrations('仅图片'),
  novels('仅小说'),
  both('图片与小说');

  const QuickReviewMedia(this.label);

  final String label;
}

/// 1:1 对齐 Ptilo `QuickReviewReset.kt` 的 `QuickReviewResetScope`。
enum QuickReviewResetScope { currentBatch, account }

/// 1:1 对齐 Ptilo `QuickReviewPage.kt` 的 `QuickReviewAction`。
enum QuickReviewAction {
  start,
  previous,
  next,
  previousBatch,
  nextBatch,
  completeBatch,
  open,
  read,
  skip,
  undo,
  clear,
  loadImages,
}

/// 1:1 对齐 Ptilo `QuickReviewSettings.kt` 的 `parseReviewSize`。
int? parseReviewSize(String text) {
  if (text.trim().isEmpty) return 0;
  final parsed = int.tryParse(text.trim());
  return (parsed != null && parsed > 0) ? parsed : null;
}

/// 1:1 对齐 Ptilo `QuickReviewPreferences`。
@immutable
final class QuickReviewPreferences {
  const QuickReviewPreferences({
    this.layout = QuickReviewLayout.grid,
    this.source = QuickReviewSource.following,
    this.batchSize = 100,
    this.filterRead = true,
    this.includePartialImages = true,
    this.media = QuickReviewMedia.illustrations,
    this.openDetailOnImageTap = true,
  });

  final QuickReviewLayout layout;
  final QuickReviewSource source;
  final int batchSize;
  final bool filterRead;
  final bool includePartialImages;
  final QuickReviewMedia media;
  final bool openDetailOnImageTap;

  Map<String, Object?> toJson() => {
    'layout': layout.name,
    'source': source.name,
    'batchSize': batchSize,
    'filterRead': filterRead,
    'includePartialImages': includePartialImages,
    'media': media.name,
    'openDetailOnImageTap': openDetailOnImageTap,
  };

  int get limit =>
      batchSize == 0 ? 0x7fffffff : (batchSize < 1 ? 1 : batchSize);

  QuickReviewPreferences normalized() =>
      copyWith(batchSize: batchSize < 0 ? 0 : batchSize);

  QuickReviewPreferences copyWith({
    QuickReviewLayout? layout,
    QuickReviewSource? source,
    int? batchSize,
    bool? filterRead,
    bool? includePartialImages,
    QuickReviewMedia? media,
    bool? openDetailOnImageTap,
  }) {
    return QuickReviewPreferences(
      layout: layout ?? this.layout,
      source: source ?? this.source,
      batchSize: batchSize ?? this.batchSize,
      filterRead: filterRead ?? this.filterRead,
      includePartialImages: includePartialImages ?? this.includePartialImages,
      media: media ?? this.media,
      openDetailOnImageTap: openDetailOnImageTap ?? this.openDetailOnImageTap,
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is QuickReviewPreferences &&
          layout == other.layout &&
          source == other.source &&
          batchSize == other.batchSize &&
          filterRead == other.filterRead &&
          includePartialImages == other.includePartialImages &&
          media == other.media &&
          openDetailOnImageTap == other.openDetailOnImageTap;

  @override
  int get hashCode => Object.hash(
    layout,
    source,
    batchSize,
    filterRead,
    includePartialImages,
    media,
    openDetailOnImageTap,
  );
}

/// 领域无关的快速回顾批次快照。
@immutable
final class QuickReviewBatchSnapshot {
  const QuickReviewBatchSnapshot({
    required this.id,
    required this.workIds,
    this.source,
    this.media = QuickReviewMedia.illustrations,
    this.currentIndex = 0,
    this.scrollIndex = 0,
    this.scrollOffset = 0,
  });

  final String id;
  final List<String> workIds;
  final QuickReviewSource? source;
  final QuickReviewMedia media;
  final int currentIndex;
  final int scrollIndex;
  final int scrollOffset;

  int get totalItemCount => workIds.length;

  QuickReviewBatchSnapshot copyWith({
    int? currentIndex,
    int? scrollIndex,
    int? scrollOffset,
  }) {
    return QuickReviewBatchSnapshot(
      id: id,
      workIds: workIds,
      source: source,
      media: media,
      currentIndex: currentIndex ?? this.currentIndex,
      scrollIndex: scrollIndex ?? this.scrollIndex,
      scrollOffset: scrollOffset ?? this.scrollOffset,
    );
  }
}

/// 快速回顾状态管理器：完整复刻 Ptilo 批次历史栈、已读/跳过标记、撤销与重置作用域，
/// 并支持按 accountId 隔离持久化到 Rust SQLite 引擎（含损坏备份回退）。
final class QuickReviewController extends ChangeNotifier {
  QuickReviewController({
    QuickReviewPreferences initialPreferences = const QuickReviewPreferences(),
    bool useStackMode = false,
    bool autoAdvance = false,
    int accountId = 0,
    this.onPersistState,
    this.onPersistError,
  }) : _preferences = initialPreferences,
       _useStackMode = useStackMode,
       _autoAdvance = autoAdvance,
       _accountId = accountId,
       _initialPreferences = initialPreferences,
       _initialUseStackMode = useStackMode,
       _initialAutoAdvance = autoAdvance;

  Future<void> Function(int accountId, Map<String, Object?> state)?
  onPersistState;
  void Function(int accountId, Object error)? onPersistError;

  final QuickReviewPreferences _initialPreferences;
  final bool _initialUseStackMode;
  final bool _initialAutoAdvance;
  Future<void> _pendingPersistence = Future.value();
  Future<void> get pendingPersistence => _pendingPersistence;

  int _accountId;
  QuickReviewPreferences _preferences;
  bool _useStackMode;
  bool _autoAdvance;
  bool _busy = false;
  String? _error;

  final List<QuickReviewBatchSnapshot> _batchHistory = [];
  int _batchHistoryIndex = -1;
  final Map<String, QuickReviewReadState> _statuses = {};
  final Map<String, Set<int>> _seenPages = {};
  final Map<String, bool> _ignoreBookmarkRead = {};
  final List<_ReviewUndoEntry> _undoStack = [];
  int _batchSeq = 0;
  int? _resetWatermarkMs;
  final Map<String, int> _resetTombstones = {};

  int get accountId => _accountId;
  QuickReviewPreferences get preferences => _preferences;
  bool get useStackMode => _useStackMode;
  bool get autoAdvance => _autoAdvance;
  bool get busy => _busy;
  String? get error => _error;
  Map<String, QuickReviewReadState> get statuses => Map.unmodifiable(_statuses);
  Map<String, Set<int>> get seenPages => {
    for (final e in _seenPages.entries) e.key: Set.unmodifiable(e.value),
  };
  bool get canUndo => _undoStack.isNotEmpty;
  int? get resetWatermarkMs => _resetWatermarkMs;
  Map<String, int> get resetTombstones => Map.unmodifiable(_resetTombstones);

  Set<int> seenPagesOf(String workId) =>
      Set.unmodifiable(_seenPages[workId] ?? const <int>{});

  bool ignoresBookmarkRead(String workId) =>
      _ignoreBookmarkRead[workId] == true;

  QuickReviewBatchSnapshot? get currentBatch =>
      (_batchHistoryIndex >= 0 && _batchHistoryIndex < _batchHistory.length)
      ? _batchHistory[_batchHistoryIndex]
      : null;

  bool get canGoPreviousBatch => _batchHistoryIndex > 0;
  bool get canGoNextSavedBatch =>
      _batchHistoryIndex >= 0 && _batchHistoryIndex < _batchHistory.length - 1;
  int get batchIndex => _batchHistoryIndex >= 0 ? _batchHistoryIndex + 1 : 0;
  int get batchHistoryCount => _batchHistory.length;

  int get reviewedCount {
    final batch = currentBatch;
    if (batch == null) return 0;
    var count = 0;
    for (final id in batch.workIds) {
      final st = _statuses[id] ?? QuickReviewReadState.unread;
      if (st == QuickReviewReadState.read ||
          st == QuickReviewReadState.viewed ||
          st == QuickReviewReadState.skipped ||
          (_seenPages[id]?.isNotEmpty ?? false)) {
        count++;
      }
    }
    return count;
  }

  Map<String, Object?> toJson() => {
    'accountId': _accountId,
    'batchSeq': _batchSeq,
    'batchHistoryIndex': _batchHistoryIndex,
    'useStackMode': _useStackMode,
    'autoAdvance': _autoAdvance,
    'preferences': _preferences.toJson(),
    'batchHistory': [
      for (final b in _batchHistory)
        {
          'id': b.id,
          'workIds': b.workIds,
          if (b.source != null) 'source': b.source!.name,
          'media': b.media.name,
          'currentIndex': b.currentIndex,
          'scrollIndex': b.scrollIndex,
          'scrollOffset': b.scrollOffset,
        },
    ],
    'statuses': {for (final e in _statuses.entries) e.key: e.value.name},
    'seenPages': {
      for (final e in _seenPages.entries)
        if (e.value.isNotEmpty) e.key: (e.value.toList()..sort()),
    },
    'ignoreBookmarkRead': {
      for (final e in _ignoreBookmarkRead.entries)
        if (e.value) e.key: true,
    },
    'undoStack': [for (final u in _undoStack) u.toJson()],
    if (_resetWatermarkMs != null) 'resetWatermarkMs': _resetWatermarkMs,
    'resetTombstones': Map<String, int>.of(_resetTombstones),
  };

  /// 从 Rust 持久化快照恢复指定账号的回顾状态；若快照为空则清空当前内存状态以保证账号隔离。
  void restoreFromJson(Map<String, Object?>? json, {int? accountId}) {
    final targetAccount = accountId ?? _accountId;
    final embeddedAccount = json?['accountId'];
    if (embeddedAccount != null && embeddedAccount != targetAccount) {
      throw const FormatException('Quick Review snapshot account mismatch');
    }

    // Parse before committing so malformed stored data cannot destroy live state.
    var batchSeq = 0;
    var batchHistoryIndex = -1;
    var useStackMode = _initialUseStackMode;
    var autoAdvance = _initialAutoAdvance;
    var preferences = _initialPreferences;
    int? resetWatermarkMs;
    final batchHistory = <QuickReviewBatchSnapshot>[];
    final statuses = <String, QuickReviewReadState>{};
    final seenPages = <String, Set<int>>{};
    final ignoreBookmarkRead = <String, bool>{};
    final undoStack = <_ReviewUndoEntry>[];
    final resetTombstones = <String, int>{};

    if (json != null) {
      batchSeq = (json['batchSeq'] as num?)?.toInt() ?? 0;
      useStackMode = (json['useStackMode'] as bool?) ?? useStackMode;
      autoAdvance = (json['autoAdvance'] as bool?) ?? autoAdvance;
      resetWatermarkMs = (json['resetWatermarkMs'] as num?)?.toInt();

      final prefRaw = json['preferences'];
      if (prefRaw is Map) {
        preferences = QuickReviewPreferences(
          layout: QuickReviewLayout.values.firstWhere(
            (e) => e.name == prefRaw['layout'],
            orElse: () => preferences.layout,
          ),
          source: QuickReviewSource.values.firstWhere(
            (e) => e.name == prefRaw['source'],
            orElse: () => preferences.source,
          ),
          batchSize:
              (prefRaw['batchSize'] as num?)?.toInt() ?? preferences.batchSize,
          filterRead:
              (prefRaw['filterRead'] as bool?) ?? preferences.filterRead,
          includePartialImages:
              (prefRaw['includePartialImages'] as bool?) ??
              preferences.includePartialImages,
          media: QuickReviewMedia.values.firstWhere(
            (e) => e.name == prefRaw['media'],
            orElse: () => preferences.media,
          ),
          openDetailOnImageTap:
              (prefRaw['openDetailOnImageTap'] as bool?) ??
              preferences.openDetailOnImageTap,
        ).normalized();
      }

      final histRaw = json['batchHistory'];
      if (histRaw is List) {
        for (final entry in histRaw) {
          if (entry is! Map) continue;
          final id = '${entry['id'] ?? ''}'.trim();
          if (id.isEmpty) continue;
          final workIds = [
            if (entry['workIds'] is List)
              for (final w in entry['workIds'] as List) '$w',
          ];
          final srcName = entry['source']?.toString();
          final source = srcName == null
              ? null
              : QuickReviewSource.values.cast<QuickReviewSource?>().firstWhere(
                  (e) => e?.name == srcName,
                  orElse: () => null,
                );
          final media = QuickReviewMedia.values.firstWhere(
            (e) => e.name == entry['media'],
            orElse: () => QuickReviewMedia.illustrations,
          );
          batchHistory.add(
            QuickReviewBatchSnapshot(
              id: id,
              workIds: workIds,
              source: source,
              media: media,
              currentIndex: (entry['currentIndex'] as num?)?.toInt() ?? 0,
              scrollIndex: (entry['scrollIndex'] as num?)?.toInt() ?? 0,
              scrollOffset: (entry['scrollOffset'] as num?)?.toInt() ?? 0,
            ),
          );
        }
      }
      final idxRaw = (json['batchHistoryIndex'] as num?)?.toInt() ?? -1;
      batchHistoryIndex = (idxRaw >= 0 && idxRaw < batchHistory.length)
          ? idxRaw
          : -1;

      final statusRaw = json['statuses'];
      if (statusRaw is Map) {
        for (final entry in statusRaw.entries) {
          final st = QuickReviewReadState.values.firstWhere(
            (e) => e.name == entry.value?.toString(),
            orElse: () => QuickReviewReadState.unread,
          );
          statuses['${entry.key}'] = st;
        }
      }

      final seenRaw = json['seenPages'];
      if (seenRaw is Map) {
        for (final entry in seenRaw.entries) {
          if (entry.value is List) {
            final set = <int>{
              for (final p in entry.value as List)
                if (p is num && p.toInt() >= 0) p.toInt(),
            };
            if (set.isNotEmpty) {
              seenPages['${entry.key}'] = set;
            }
          }
        }
      }

      final ignoreBmRaw = json['ignoreBookmarkRead'];
      if (ignoreBmRaw is Map) {
        for (final entry in ignoreBmRaw.entries) {
          if (entry.value == true) {
            ignoreBookmarkRead['${entry.key}'] = true;
          }
        }
      }

      final undoRaw = json['undoStack'];
      if (undoRaw is List) {
        for (final u in undoRaw.skip(
          (undoRaw.length - _maxUndo).clamp(0, undoRaw.length),
        )) {
          final entry = _ReviewUndoEntry.parse(u, batchHistory);
          if (entry != null) undoStack.add(entry);
        }
      }

      final tombRaw = json['resetTombstones'];
      if (tombRaw is Map) {
        for (final entry in tombRaw.entries) {
          final ts = (entry.value as num?)?.toInt();
          if (ts != null) resetTombstones['${entry.key}'] = ts;
        }
      }
    }
    _accountId = targetAccount;
    _batchSeq = batchSeq;
    _batchHistoryIndex = batchHistoryIndex;
    _useStackMode = useStackMode;
    _autoAdvance = autoAdvance;
    _preferences = preferences;
    _resetWatermarkMs = resetWatermarkMs;
    _batchHistory
      ..clear()
      ..addAll(batchHistory);
    _statuses
      ..clear()
      ..addAll(statuses);
    _seenPages
      ..clear()
      ..addAll(seenPages);
    _ignoreBookmarkRead
      ..clear()
      ..addAll(ignoreBookmarkRead);
    _undoStack
      ..clear()
      ..addAll(undoStack);
    _resetTombstones
      ..clear()
      ..addAll(resetTombstones);
    _error = null;
    notifyListeners();
  }

  void _persistSnapshot() {
    final cb = onPersistState;
    if (cb == null) return;
    final account = _accountId;
    final snapshot = toJson();
    _pendingPersistence = _pendingPersistence.then((_) async {
      try {
        await cb(account, snapshot);
      } catch (error) {
        onPersistError?.call(account, error);
      }
    });
  }

  void startBatch(List<String> candidateWorkIds) {
    final filtered = _preferences.filterRead
        ? candidateWorkIds
              .where((id) {
                final st = _statuses[id] ?? QuickReviewReadState.unread;
                if (st == QuickReviewReadState.read ||
                    st == QuickReviewReadState.skipped) {
                  return false;
                }
                if (st == QuickReviewReadState.viewed &&
                    !_preferences.includePartialImages) {
                  return false;
                }
                return true;
              })
              .take(_preferences.limit)
              .toList(growable: false)
        : candidateWorkIds.take(_preferences.limit).toList(growable: false);

    final batch = QuickReviewBatchSnapshot(
      id: 'qr-batch-${++_batchSeq}',
      workIds: filtered,
      source: _preferences.source,
      media: _preferences.media,
    );
    if (_batchHistoryIndex < _batchHistory.length - 1) {
      _batchHistory.removeRange(_batchHistoryIndex + 1, _batchHistory.length);
    }
    _batchHistory.add(batch);
    if (_batchHistory.length > maxBatchHistory) {
      _batchHistory.removeRange(0, _batchHistory.length - maxBatchHistory);
    }
    final retained = _batchHistory.map((b) => b.id).toSet();
    _undoStack.removeWhere(
      (u) => u.batchId != null && !retained.contains(u.batchId),
    );
    _batchHistoryIndex = _batchHistory.length - 1;
    _error = null;
    notifyListeners();
    _persistSnapshot();
  }

  void previousBatch() {
    if (!canGoPreviousBatch) return;
    _batchHistoryIndex--;
    notifyListeners();
    _persistSnapshot();
  }

  void nextBatch(List<String> candidateWorkIds) {
    if (canGoNextSavedBatch) {
      _batchHistoryIndex++;
      notifyListeners();
      _persistSnapshot();
      return;
    }
    startBatch(candidateWorkIds);
  }

  /// 完成当前批次：
  /// - 不自动进下一批时刻意静默更新状态、不发冗余的“已将本批标为已读”提示，
  ///   因为高频连续回顾下界面状态切换本身已是明确反馈，多余提示条会打断操作节奏（见 Ptilo `5e9cd0086`）。
  void completeBatch(List<String> nextCandidates, {bool? autoAdvance}) {
    final batch = currentBatch;
    if (batch == null || _busy) return;
    final advance = autoAdvance ?? _autoAdvance;
    final before = <String, QuickReviewReadState>{};
    for (final id in batch.workIds) {
      final prev = _statuses[id] ?? QuickReviewReadState.unread;
      if (prev == QuickReviewReadState.unread ||
          prev == QuickReviewReadState.viewed) {
        before[id] = prev;
        _statuses[id] = QuickReviewReadState.read;
      }
    }
    if (before.isEmpty && !advance) return;
    _pushUndo(_ReviewUndoEntry(batch.id, before));
    if (advance) {
      nextBatch(nextCandidates);
    } else {
      notifyListeners();
      _persistSnapshot();
    }
  }

  /// 无锁视口偏移持久化（1:1 对齐 Ptilo `PtiloQuickReviewRoute.kt` / `9eeadb18a`）：
  /// - 刻意不置 `busy`、不清空 `_undoStack`、不触发全局重绘，避免滚动保存引发界面闪烁或丢失撤销栈；
  /// - 写入前二次校验 `current.id == targetBatchId`，防止切批瞬间把上一批的滚动偏移错写进新批次。
  void saveViewportForBatch({
    required String targetBatchId,
    required int scrollIndex,
    required int scrollOffset,
    int? currentIndex,
  }) {
    if (_busy) return;
    final current = currentBatch;
    if (current == null || current.id != targetBatchId) return;
    if ((currentIndex == null || current.currentIndex == currentIndex) &&
        current.scrollIndex == scrollIndex &&
        current.scrollOffset == scrollOffset) {
      return;
    }
    _batchHistory[_batchHistoryIndex] = current.copyWith(
      currentIndex: currentIndex,
      scrollIndex: scrollIndex,
      scrollOffset: scrollOffset,
    );
    _persistSnapshot();
  }

  void endBatch() {
    _batchHistoryIndex = -1;
    notifyListeners();
    _persistSnapshot();
  }

  void markWorkStatus(String workId, QuickReviewReadState status) {
    final prev = _statuses[workId] ?? QuickReviewReadState.unread;
    if (prev == status) return;
    _pushUndo(_ReviewUndoEntry(null, {workId: prev}));
    _statuses[workId] = status;
    notifyListeners();
    _persistSnapshot();
  }

  static const _maxUndo = 200;

  void _pushUndo(_ReviewUndoEntry entry) {
    _undoStack.add(entry);
    if (_undoStack.length > _maxUndo) _undoStack.removeAt(0);
  }

  bool undoLast() {
    if (_busy || !canUndo) return false;
    final last = _undoStack.removeLast();
    if (last.batchId != null) {
      final index = _batchHistory.indexWhere((b) => b.id == last.batchId);
      if (index < 0) return false;
      _batchHistoryIndex = index;
    }
    for (final e in last.previous.entries) {
      if (last.batchId == null ||
          _statuses[e.key] == QuickReviewReadState.read) {
        _statuses[e.key] = e.value;
      }
    }
    notifyListeners();
    _persistSnapshot();
    return true;
  }

  void savePreferences(QuickReviewPreferences next) {
    final normalized = next.normalized();
    if (_preferences == normalized) return;
    _preferences = normalized;
    _undoStack.clear();
    _batchHistory.clear();
    _batchHistoryIndex = -1;
    notifyListeners();
    _persistSnapshot();
  }

  void setUseStackMode(bool enabled) {
    if (_useStackMode == enabled) return;
    _useStackMode = enabled;
    notifyListeners();
    _persistSnapshot();
  }

  void setAutoAdvance(bool enabled) {
    if (_autoAdvance == enabled) return;
    _autoAdvance = enabled;
    notifyListeners();
    _persistSnapshot();
  }

  void setBusy(bool value) {
    if (_busy == value) return;
    _busy = value;
    notifyListeners();
  }

  /// 外部（如 Rust `quick_review.start` 返回的 `error`）设置的空状态/错误提示。
  void setExternalError(String? message) {
    if (_error == message) return;
    _error = message;
    notifyListeners();
  }

  /// GAP-REV-007: 结构化错误捕获并在 finally 中强制清理 busy 状态。
  Future<void> runBusyAction(Future<void> Function() action) async {
    if (_busy) return;
    _busy = true;
    _error = null;
    notifyListeners();
    try {
      await action();
    } catch (e) {
      _error = e.toString();
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  /// GAP-WS-004: 批次历史上限，防止长会话内存无限增长。
  static const int maxBatchHistory = 20;

  /// GAP-REV-006: 复合已读键 `{sourceId}:{workType}:{workId}` 与页级已见追踪。
  static String compositeWorkKey(
    String workId, {
    required String sourceId,
    String workType = 'illust',
  }) {
    if (workId.contains(':')) return workId;
    final src = sourceId.trim().isEmpty ? 'pixiv' : sourceId.trim();
    final wt = workType.trim().isEmpty ? 'illust' : workType.trim();
    return '$src:$wt:$workId';
  }

  /// 1:1 对齐原版 Ptilo `QuickReviewActivityStore.recordSeenPage` + `QuickReviewReadFilter`：
  /// - 记录单页已看（`seenPages`），单页作品看过第 0 页即升为 `read`；
  /// - 多页作品仅看首张记为 `viewed`（部分已读），看完所有页后自动升为 `read`；
  /// - 同步清除该作品的重重置墓碑，使后续云同步与 Rust 过滤立即可见。
  bool recordSeenPage(String workId, int pageIndex, {int pageCount = 1}) {
    final id = workId.trim();
    if (id.isEmpty || pageIndex < 0) return false;
    final total = pageCount < 1 ? 1 : pageCount;
    final pages = _seenPages.putIfAbsent(id, () => <int>{});
    final added = pages.add(pageIndex);
    final clearedTombstone = _resetTombstones.remove(id) != null;
    final prev = _statuses[id] ?? QuickReviewReadState.unread;
    var next = prev;
    if (prev != QuickReviewReadState.skipped) {
      final allSeen = Iterable<int>.generate(total).every(pages.contains);
      if (allSeen) {
        next = QuickReviewReadState.read;
      } else if (prev == QuickReviewReadState.unread) {
        next = QuickReviewReadState.viewed;
      }
    }
    final statusChanged = next != prev;
    if (!added && !statusChanged && !clearedTombstone) return false;
    if (statusChanged) {
      _statuses[id] = next;
    }
    notifyListeners();
    _persistSnapshot();
    return true;
  }

  /// 1:1 对齐原版 Ptilo `QuickReviewReadFilter`：收藏作品即视为已看过首张（单图直接已读，多图首张已看）。
  bool recordBookmarked(String workId, {int pageCount = 1}) {
    final id = workId.trim();
    if (id.isEmpty) return false;
    final clearedIgnore = _ignoreBookmarkRead.remove(id) != null;
    final recorded = recordSeenPage(id, 0, pageCount: pageCount);
    if (!recorded && clearedIgnore) {
      notifyListeners();
      _persistSnapshot();
      return true;
    }
    return recorded;
  }

  /// 计算作品的有效已看页集合（融合 `seenPages`、`viewed` 兜底首张与收藏首张语义）。
  Set<int> effectiveSeenPages(String workId, {bool isBookmarked = false}) {
    final st = _statuses[workId] ?? QuickReviewReadState.unread;
    if (st == QuickReviewReadState.unread &&
        _resetTombstones.containsKey(workId)) {
      return const <int>{};
    }
    final pages = <int>{...?_seenPages[workId]};
    if (st == QuickReviewReadState.viewed && pages.isEmpty) {
      pages.add(0);
    }
    if (isBookmarked && !ignoresBookmarkRead(workId)) {
      pages.add(0);
    }
    return pages;
  }

  /// 1:1 对齐原版 Ptilo `QuickReviewWorkState.firstUnseen`：
  /// 返回该作品第一张尚未看过的页码；若已全部看完或已跳过则返回 null。
  int? firstUnseenPage(
    String workId,
    int pageCount, {
    bool isBookmarked = false,
  }) {
    final st = _statuses[workId] ?? QuickReviewReadState.unread;
    if (st == QuickReviewReadState.read || st == QuickReviewReadState.skipped) {
      return null;
    }
    final total = pageCount < 1 ? 1 : pageCount;
    final seen = effectiveSeenPages(workId, isBookmarked: isBookmarked);
    for (var p = 0; p < total; p++) {
      if (!seen.contains(p)) return p;
    }
    return null;
  }

  /// 1:1 对齐原版 Ptilo `followingImageBadges` 的作品级已读角标文案。
  String? readBadgeLabel(
    String workId, {
    int pageCount = 1,
    bool isBookmarked = false,
  }) {
    final st = _statuses[workId] ?? QuickReviewReadState.unread;
    if (st == QuickReviewReadState.skipped) return '已跳过';
    final total = pageCount < 1 ? 1 : pageCount;
    if (st == QuickReviewReadState.read) return '已读';
    final seen = effectiveSeenPages(workId, isBookmarked: isBookmarked);
    if (seen.isEmpty) return null;
    if (Iterable<int>.generate(total).every(seen.contains)) {
      return '已读';
    }
    if (total > 1) {
      return '已看 ${seen.length}/${total}P';
    }
    return '已读';
  }

  QuickReviewReadState markPageSeen(
    String workId,
    int pageIndex,
    int pageCount, {
    required String sourceId,
    String workType = 'illust',
  }) {
    final key = (sourceId == 'pixiv' && workType == 'illust')
        ? workId
        : compositeWorkKey(workId, sourceId: sourceId, workType: workType);
    recordSeenPage(key, pageIndex, pageCount: pageCount);
    return _statuses[key] ?? QuickReviewReadState.unread;
  }

  /// 按作用域重置已读状态（GAP-REV-003）：
  /// - 任意重置均使 `_undoStack` 失效并记录墓碑与水位线；
  /// - 同时清空逐页 `seenPages` 并置 `ignoreBookmarkRead`，允许已收藏作品重新进入回顾；
  /// - `currentBatch` 仅移除/重置当前批次，保留历史栈中的其他批次；
  /// - `account` 清空当前账号的全部批次历史与非跳过已读状态。
  void resetRead(QuickReviewResetScope scope) {
    final nowMs = DateTime.now().millisecondsSinceEpoch;
    final targets = switch (scope) {
      QuickReviewResetScope.currentBatch =>
        currentBatch?.workIds.toSet() ?? const <String>{},
      QuickReviewResetScope.account => {..._statuses.keys, ..._seenPages.keys},
    };
    for (final id in targets) {
      if (_statuses[id] != QuickReviewReadState.skipped) {
        _statuses[id] = QuickReviewReadState.unread;
        _seenPages.remove(id);
        _ignoreBookmarkRead[id] = true;
        _resetTombstones[id] = nowMs;
      }
    }
    _undoStack.clear();
    _resetWatermarkMs = nowMs;
    if (scope == QuickReviewResetScope.account) {
      _batchHistory.clear();
      _batchHistoryIndex = -1;
    } else if (_batchHistoryIndex >= 0 &&
        _batchHistoryIndex < _batchHistory.length) {
      _batchHistory.removeAt(_batchHistoryIndex);
      if (_batchHistory.isEmpty) {
        _batchHistoryIndex = -1;
      } else {
        _batchHistoryIndex = (_batchHistoryIndex - 1).clamp(
          0,
          _batchHistory.length - 1,
        );
      }
    }
    notifyListeners();
    _persistSnapshot();
  }
}
