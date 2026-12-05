import 'package:flutter/foundation.dart';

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
enum QuickReviewResetScope {
  currentBatch,
  account,
}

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

  int get limit => batchSize == 0 ? 0x7fffffff : (batchSize < 1 ? 1 : batchSize);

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

/// 快速回顾状态管理器：完整复刻 Ptilo 批次历史栈、已读/跳过标记、撤销与重置作用域。
final class QuickReviewController extends ChangeNotifier {
  QuickReviewController({
    QuickReviewPreferences initialPreferences = const QuickReviewPreferences(),
    bool useStackMode = false,
    bool autoAdvance = false,
  }) : _preferences = initialPreferences,
       _useStackMode = useStackMode,
       _autoAdvance = autoAdvance;

  QuickReviewPreferences _preferences;
  bool _useStackMode;
  bool _autoAdvance;
  bool _busy = false;
  String? _error;

  final List<QuickReviewBatchSnapshot> _batchHistory = [];
  int _batchHistoryIndex = -1;
  final Map<String, QuickReviewReadState> _statuses = {};
  final List<({String workId, QuickReviewReadState prev})> _undoStack = [];
  int _batchSeq = 0;

  QuickReviewPreferences get preferences => _preferences;
  bool get useStackMode => _useStackMode;
  bool get autoAdvance => _autoAdvance;
  bool get busy => _busy;
  String? get error => _error;
  Map<String, QuickReviewReadState> get statuses => Map.unmodifiable(_statuses);
  bool get canUndo => _undoStack.isNotEmpty;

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
          st == QuickReviewReadState.skipped) {
        count++;
      }
    }
    return count;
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
    _batchHistoryIndex = _batchHistory.length - 1;
    _error = null;
    notifyListeners();
  }

  void previousBatch() {
    if (!canGoPreviousBatch) return;
    _batchHistoryIndex--;
    notifyListeners();
  }

  void nextBatch(List<String> candidateWorkIds) {
    if (canGoNextSavedBatch) {
      _batchHistoryIndex++;
      notifyListeners();
      return;
    }
    startBatch(candidateWorkIds);
  }

  /// 完成当前批次：
  /// - 不自动进下一批时刻意静默更新状态、不发冗余的“已将本批标为已读”提示，
  ///   因为高频连续回顾下界面状态切换本身已是明确反馈，多余提示条会打断操作节奏（见 Ptilo `5e9cd0086`）。
  void completeBatch(List<String> nextCandidates) {
    final batch = currentBatch;
    if (batch == null) return;
    for (final id in batch.workIds) {
      final prev = _statuses[id] ?? QuickReviewReadState.unread;
      if (prev != QuickReviewReadState.skipped) {
        _statuses[id] = QuickReviewReadState.read;
      }
    }
    if (_autoAdvance) {
      nextBatch(nextCandidates);
    } else {
      notifyListeners();
    }
  }

  /// 无锁视口偏移持久化（1:1 对齐 Ptilo `PtiloQuickReviewRoute.kt` / `9eeadb18a`）：
  /// - 刻意不置 `busy`、不清空 `_undoStack`、不触发全局重绘，避免滚动保存引发界面闪烁或丢失撤销栈；
  /// - 写入前二次校验 `current.id == targetBatchId`，防止切批瞬间把上一批的滚动偏移错写进新批次。
  void saveViewportForBatch({
    required String targetBatchId,
    required int scrollIndex,
    required int scrollOffset,
  }) {
    if (_busy) return;
    final current = currentBatch;
    if (current == null || current.id != targetBatchId) return;
    if (current.scrollIndex == scrollIndex &&
        current.scrollOffset == scrollOffset) {
      return;
    }
    _batchHistory[_batchHistoryIndex] = current.copyWith(
      scrollIndex: scrollIndex,
      scrollOffset: scrollOffset,
    );
  }

  void endBatch() {
    _batchHistoryIndex = -1;
    notifyListeners();
  }

  void markWorkStatus(String workId, QuickReviewReadState status) {
    final prev = _statuses[workId] ?? QuickReviewReadState.unread;
    if (prev == status) return;
    _undoStack.add((workId: workId, prev: prev));
    _statuses[workId] = status;
    notifyListeners();
  }

  bool undoLast() {
    if (_undoStack.isEmpty) return false;
    final last = _undoStack.removeLast();
    _statuses[last.workId] = last.prev;
    notifyListeners();
    return true;
  }

  void savePreferences(QuickReviewPreferences next) {
    final normalized = next.normalized();
    if (_preferences == normalized) return;
    _preferences = normalized;
    _batchHistory.clear();
    _batchHistoryIndex = -1;
    notifyListeners();
  }

  void setUseStackMode(bool enabled) {
    if (_useStackMode == enabled) return;
    _useStackMode = enabled;
    notifyListeners();
  }

  void setAutoAdvance(bool enabled) {
    if (_autoAdvance == enabled) return;
    _autoAdvance = enabled;
    notifyListeners();
  }

  void setBusy(bool value) {
    if (_busy == value) return;
    _busy = value;
    notifyListeners();
  }

  void resetRead(QuickReviewResetScope scope) {
    final targets = switch (scope) {
      QuickReviewResetScope.currentBatch =>
        currentBatch?.workIds.toSet() ?? const <String>{},
      QuickReviewResetScope.account => _statuses.keys.toSet(),
    };
    for (final id in targets) {
      if (_statuses[id] != QuickReviewReadState.skipped) {
        _statuses[id] = QuickReviewReadState.unread;
      }
    }
    _batchHistory.clear();
    _batchHistoryIndex = -1;
    notifyListeners();
  }
}
