part of 'ptilo_workspace_controller.dart';

/// 回顾取数（Rust `quick_review.start/advance`）与气泡持久化（`bubbles.load/save`）。
extension PtiloWorkspaceRustReviewBubbles on PtiloWorkspaceController {
  /// 浏览历史条目（workId/coverUrl）归一化为 `PtiloIllustSummary.fromJson` 字段。
  Map<String, Object?> _normalizeReviewWork(Map<String, Object?> raw) {
    final m = Map<String, Object?>.of(raw);
    if (m['id'] == null && m['workId'] != null) {
      final w = m['workId'];
      m['id'] = w is num ? w : int.tryParse('$w');
    }
    if ((m['previewUrl'] as String?)?.isNotEmpty != true &&
        m['coverUrl'] is String) {
      m['previewUrl'] = m['coverUrl'];
    }
    if (m['type'] == null && m['workType'] is String) m['type'] = m['workType'];
    return m;
  }

  Future<void> _applyReviewResponse(Map<String, Object?> data, int accountId) async {
    final rawWorks = data['works'];
    if (rawWorks is List) {
      final dtos = rawWorks
          .whereType<Map>()
          .map((w) => PtiloIllustSummary.fromJson(
                _normalizeReviewWork(w.cast<String, Object?>()),
              ))
          .where((d) => d.id != 0)
          .toList(growable: false);
      quickReviewWorks = _mapSummaries(dtos);
    }
    final loaded = await client.loadQuickReviewStateRust(accountId: accountId);
    if (_disposed || accountId != _activeReviewAccountId) return;
    final state = loaded['state'];
    if (state is Map<String, Object?>) {
      quickReview.restoreFromJson(state, accountId: accountId);
    }
    quickReview.setExternalError(data['error'] as String?);
  }

  /// 开始回顾批次；`refresh` 时忽略已有批次重新取数。
  Future<void> startQuickReviewFromRust({bool refresh = false}) async {
    final accountId = _activeReviewAccountId;
    try {
      final data = await client.quickReviewStartRust(
        accountId: accountId,
        refresh: refresh,
      );
      if (_disposed || accountId != _activeReviewAccountId) return;
      await _applyReviewResponse(data, accountId);
    } catch (e) {
      if (!_disposed) quickReview.setExternalError('$e');
    } finally {
      if (!_disposed) _notifyWorkspaceListeners();
    }
  }

  /// 进入下一批（先走已存批次，否则排除当前批重新取数）。
  Future<void> advanceQuickReviewFromRust() async {
    final accountId = _activeReviewAccountId;
    try {
      final data = await client.quickReviewAdvanceRust(accountId: accountId);
      if (_disposed || accountId != _activeReviewAccountId) return;
      await _applyReviewResponse(data, accountId);
    } catch (e) {
      if (!_disposed) quickReview.setExternalError('$e');
    } finally {
      if (!_disposed) _notifyWorkspaceListeners();
    }
  }

  /// 更新「启动时恢复工作区气泡」开关并同步至气泡控制器。
  void setRestoreBubblesOnStartup(bool enabled) {
    final changed = restoreBubblesOnStartup != enabled;
    restoreBubblesOnStartup = enabled;
    bubbles.setRestoreOnStartup(enabled);
    if (!enabled) {
      _bubbleSaveTimer?.cancel();
    } else if (changed && client.isLiveKotlinDaemon && _bubblePersistAccountId != null) {
      _scheduleBubbleSave();
    }
    if (changed && !_disposed) _notifyWorkspaceListeners();
  }

  /// 账号切换或冷启动后恢复气泡；若开关关闭则跳过恢复且不覆盖已有持久化快照。
  Future<void> syncBubblesForActiveAccount() async {
    if (!client.isLiveKotlinDaemon) return;
    final accountId = _activeReviewAccountId;
    final generation = ++_bubbleLoadGeneration;
    _bubblePersistAccountId = null;
    _bubbleSaveTimer?.cancel();
    try {
      var shouldRestore = restoreBubblesOnStartup;
      try {
        final rawSetting = await client.getSetting(
          'navigation.restoreBubblesOnStartup',
        );
        if (rawSetting != null && rawSetting.trim().isNotEmpty) {
          shouldRestore = rawSetting.trim().toLowerCase() != 'false';
          restoreBubblesOnStartup = shouldRestore;
          bubbles.setRestoreOnStartup(shouldRestore);
        }
      } catch (_) {}
      if (_disposed || generation != _bubbleLoadGeneration) return;
      if (!shouldRestore) {
        _bubblePersistAccountId = accountId;
        return;
      }
      final loaded = await client.loadBubblesStateRust(accountId: accountId);
      if (_disposed || generation != _bubbleLoadGeneration) return;
      final state = loaded['state'];
      _restoringBubbles = true;
      try {
        bubbles.restoreFromJson(
          state is Map<String, Object?> ? state : null,
          collapseWindowOnRestore: true,
        );
      } finally {
        _restoringBubbles = false;
      }
      _bubblePersistAccountId = accountId;
    } catch (e) {
      if (!_disposed) lastBackendError = '$e';
    }
  }

  /// 气泡变化后 600ms 防抖保存（仅在启用启动恢复持久化时写回）。
  void _scheduleBubbleSave() {
    final accountId = _bubblePersistAccountId;
    if (_disposed ||
        _restoringBubbles ||
        !restoreBubblesOnStartup ||
        accountId == null) {
      return;
    }
    _bubbleSaveTimer?.cancel();
    _bubbleSaveTimer = Timer(const Duration(milliseconds: 600), () async {
      if (_disposed ||
          !restoreBubblesOnStartup ||
          _bubblePersistAccountId != accountId) {
        return;
      }
      try {
        await client.saveBubblesStateRust(
          accountId: accountId,
          state: bubbles.toJson(),
        );
      } catch (e) {
        if (!_disposed) lastBackendError = '$e';
      }
    });
  }
}
