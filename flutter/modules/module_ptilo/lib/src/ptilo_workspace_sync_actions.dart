part of 'ptilo_workspace_controller.dart';

extension PtiloWorkspaceSyncActions on PtiloWorkspaceController {
  Future<void> addComment(String workId, String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    customCommentsByWorkId.putIfAbsent(workId, () => []).insert(0, trimmed);
    _notifyWorkspaceListeners();
    final iid = int.tryParse(workId);
    if (isLiveBackend && iid != null && iid > 0) {
      await _safeCall(() => client.postIllustComment(iid, trimmed));
      final latest = await _safeCall(() => client.getIllustComments(iid));
      if (latest != null) {
        commentsCache[workId] = latest;
        _notifyWorkspaceListeners();
      }
    }
  }

  void setSilentAutoRestore(bool enabled) {
    silentAutoRestoreProgress = enabled;
    _notifyWorkspaceListeners();
  }

  /// 触发真实云端同步（直连纯血 Kotlin `sync.now` / `PtiloSyncCoordinator`），
  /// 同步完成后自动刷新后端状态与账号/收藏/历史数据。
  Future<void> triggerCloudSync() async {
    if (_cloudSyncing) return;
    _cloudSyncing = true;
    lastSyncStatus = t.ptilo.running_cloud_two_way_sync;
    _notifyWorkspaceListeners();
    try {
      final res = await client.runCloudSyncNow();
      lastSyncStatus = res.lastSummary.isNotEmpty
          ? res.lastSummary
          : res.message;
      if (res.ok) {
        await hydrateFromBackend();
      }
    } catch (e) {
      lastSyncStatus = t.ptilo.cloud_sync_failed_e(ph1: e);
    } finally {
      _cloudSyncing = false;
      _notifyWorkspaceListeners();
    }
  }

  Future<void> testSampleCircleGesture() async {
    lastGestureResult = await client.recognizeGesture(const [
      (x: 60, y: 0),
      (x: 120, y: 60),
      (x: 60, y: 120),
      (x: 0, y: 60),
      (x: 60, y: 0),
    ]);
    _notifyWorkspaceListeners();
  }

  void openArtistBubble(String artistId, String artistName) {
    bookmarkCue.dismiss();
    bubbles.openOrFocus(
      WorkspaceBubbleItem(
        workspaceId: artistId,
        displayTitle: artistName,
        kind: WorkspaceBubbleKind.artist,
        itemCount: knownArtworksPool
            .where((a) => a.artistId == artistId)
            .length,
      ),
    );
    loadArtistWorkspace(artistId);
  }
}
