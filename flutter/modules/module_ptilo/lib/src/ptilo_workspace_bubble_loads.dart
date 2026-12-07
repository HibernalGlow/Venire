part of 'ptilo_workspace_controller.dart';

extension PtiloWorkspaceBubbleLoads on PtiloWorkspaceController {
  ({Object token, int accountId}) _beginBubbleLoad(String workspaceId) {
    final token = Object();
    _bubbleRequests[workspaceId] = (
      token: token,
      inBubble: bubbles.workspaces.any(
        (item) => item.workspaceId == workspaceId,
      ),
    );
    return (token: token, accountId: _activeReviewAccountId);
  }

  bool _isCurrentBubbleLoad(
    String workspaceId,
    ({Object token, int accountId}) request,
  ) =>
      !_disposed &&
      identical(_bubbleRequests[workspaceId]?.token, request.token) &&
      request.accountId == _activeReviewAccountId;

  void _finishBubbleLoad(String workspaceId, Object token) {
    if (identical(_bubbleRequests[workspaceId]?.token, token)) {
      _bubbleRequests.remove(workspaceId);
    }
  }

  void _discardClosedBubbleLoads() {
    final openIds = {
      for (final workspace in bubbles.workspaces) workspace.workspaceId,
    };
    _bubbleRequests.removeWhere(
      (id, req) => req.inBubble && !openIds.contains(id),
    );
    final detailKeys = {
      for (final workspace in bubbles.workspaces)
        for (final workId in workspace.localDetailStack)
          (workspace.workspaceId, workId),
    };
    _bubbleDetails.removeWhere((key, _) => !detailKeys.contains(key));
  }

  void openBubbleDetail(
    String workspaceId,
    PtiloArtworkItem artwork, {
    int page = 0,
  }) {
    if (!bubbles.workspaces.any((item) => item.workspaceId == workspaceId))
      return;
    _bubbleDetails[(workspaceId, artwork.id)] = (artwork: artwork, page: page);
    bubbles.openLocalDetail(workspaceId, artwork.id);
  }

  ({PtiloArtworkItem artwork, int page})? bubbleDetail(
    String workspaceId,
    String workId,
  ) => _bubbleDetails[(workspaceId, workId)];

  Future<void> loadArtistWorkspace(String artistId) async {
    if (!isLiveBackend) return;
    final raw = artistId.startsWith('artist:')
        ? artistId.substring('artist:'.length)
        : artistId;
    final uid = int.tryParse(raw);
    if (uid == null || uid <= 0) return;

    final request = _beginBubbleLoad(artistId);

    // These independent reads use the existing Rust-first user.* RPCs. Treat
    // Future.wait as request cleanup, not as a barrier to rendering any section.
    Future<void> publish<T>(
      Future<T> Function() fetch,
      void Function(T) apply,
    ) async {
      final data = await _safeCall(fetch);
      if (data == null || !_isCurrentBubbleLoad(artistId, request)) return;
      apply(data);
      _notifyWorkspaceListeners();
    }

    try {
      await Future.wait([
        publish(() => client.getUserProfile(uid), (profile) {
          artistProfileCache[artistId] = profile;
          if (profile.isFollowed) {
            followedArtistIds.add(artistId);
          } else {
            followedArtistIds.remove(artistId);
          }
        }),
        publish(() => client.getUserIllustrations(uid, limit: 30), (illusts) {
          artistIllustsCache[artistId] = _mapSummaries(illusts.items);
        }),
        publish(() => client.getUserManga(uid, limit: 20), (manga) {
          artistMangaCache[artistId] = _mapSummaries(manga.items);
        }),
        publish(() => client.getUserBookmarks(uid, limit: 20), (bookmarks) {
          artistBookmarksCache[artistId] = _mapSummaries(bookmarks.items);
        }),
      ]);
    } finally {
      _finishBubbleLoad(artistId, request.token);
    }
  }

  Future<void> loadNovelContent(String workspaceId) async {
    final raw = workspaceId.startsWith('novel:')
        ? workspaceId.substring('novel:'.length)
        : workspaceId;
    final nid = int.tryParse(raw);
    if (nid == null || nid <= 0) return;
    final request = _beginBubbleLoad(workspaceId);
    final read = await _safeCall(() => client.readNovel(nid));
    final isCurrent = _isCurrentBubbleLoad(workspaceId, request);
    _finishBubbleLoad(workspaceId, request.token);
    if (isCurrent && read != null) {
      novelReadCache[workspaceId] = read;
      _notifyWorkspaceListeners();
    }
  }
}
