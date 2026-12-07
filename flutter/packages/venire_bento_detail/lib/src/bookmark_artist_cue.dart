import 'package:flutter/foundation.dart';

// 1:1 移植自 Ptilo `PtiloBookmarkArtistCue.kt` 的核心状态与协调规则：
// - 全局同时最多仅存在 1 枚收藏后画师快跳胶囊；
// - 仅在「未收藏 -> 已收藏」且存在画师目标时触发；
// - 3.2 秒自动弹性收回，桌面悬停暂停倒计时，移出后 800ms 宽限收回。

const Duration kBookmarkArtistCueDuration = Duration(milliseconds: 3200);
const Duration kBookmarkArtistCueHoverGrace = Duration(milliseconds: 800);

enum BookmarkArtistCuePlacement {
  startAttached,
  aboveCenter,
}

@immutable
final class ActiveBookmarkArtistCue {
  const ActiveBookmarkArtistCue({
    required this.sourceKey,
    required this.workId,
    required this.artistName,
    required this.token,
  });

  final String sourceKey;
  final String workId;
  final String artistName;
  final int token;
}

bool shouldTriggerBookmarkArtistCue({
  required bool wasBookmarked,
  required bool nowBookmarked,
  required bool hasArtistTarget,
}) => !wasBookmarked && nowBookmarked && hasArtistTarget;

/// 全局单一活跃收藏快跳胶囊协调器。
final class BookmarkArtistCueStore extends ChangeNotifier {
  int _nextToken = 1;
  ActiveBookmarkArtistCue? _activeCue;
  bool _disposed = false;

  ActiveBookmarkArtistCue? get activeCue => _activeCue;

  void show({
    required String sourceKey,
    required String workId,
    required String artistName,
  }) {
    if (_disposed) return;
    _activeCue = ActiveBookmarkArtistCue(
      sourceKey: sourceKey,
      workId: workId,
      artistName: artistName,
      token: _nextToken++,
    );
    notifyListeners();
  }

  void dismiss([String? sourceKey]) {
    if (_disposed) return;
    final current = _activeCue;
    if (current == null) return;
    if (sourceKey == null || current.sourceKey == sourceKey) {
      _activeCue = null;
      notifyListeners();
    }
  }

  bool isActive(String sourceKey, String workId) {
    final current = _activeCue;
    return current != null &&
        current.sourceKey == sourceKey &&
        current.workId == workId;
  }

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    _activeCue = null;
    super.dispose();
  }
}
