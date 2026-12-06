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

  bool _acceptBubbleLoad(
    String workspaceId,
    ({Object token, int accountId}) request,
  ) {
    if (_disposed ||
        !identical(_bubbleRequests[workspaceId]?.token, request.token)) {
      return false;
    }
    _bubbleRequests.remove(workspaceId);
    return request.accountId == _activeReviewAccountId;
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
    final results = await Future.wait([
      _safeCall(() => client.getUserProfile(uid)),
      _safeCall(() => client.getUserIllustrations(uid, limit: 30)),
      _safeCall(() => client.getUserManga(uid, limit: 20)),
      _safeCall(() => client.getUserBookmarks(uid, limit: 20)),
    ]);

    if (!_acceptBubbleLoad(artistId, request)) return;
    final profile = results[0] as PtiloUserDetail?;
    if (profile != null) {
      artistProfileCache[artistId] = profile;
      if (profile.isFollowed) {
        followedArtistIds.add(artistId);
      } else {
        followedArtistIds.remove(artistId);
      }
    }
    final illusts = results[1] as PtiloPagedResult<PtiloIllustSummary>?;
    if (illusts != null) {
      artistIllustsCache[artistId] = _mapSummaries(illusts.items);
    }
    final manga = results[2] as PtiloPagedResult<PtiloIllustSummary>?;
    if (manga != null) {
      artistMangaCache[artistId] = _mapSummaries(manga.items);
    }
    final bookmarks = results[3] as PtiloPagedResult<PtiloIllustSummary>?;
    if (bookmarks != null) {
      artistBookmarksCache[artistId] = _mapSummaries(bookmarks.items);
    }
    _notifyWorkspaceListeners();
  }

  Future<void> loadNovelContent(String workspaceId) async {
    final raw = workspaceId.startsWith('novel:')
        ? workspaceId.substring('novel:'.length)
        : workspaceId;
    final nid = int.tryParse(raw);
    if (nid == null || nid <= 0) return;
    final request = _beginBubbleLoad(workspaceId);
    final read = await _safeCall(() => client.readNovel(nid));
    if (!_acceptBubbleLoad(workspaceId, request)) return;
    if (read != null) {
      novelReadCache[workspaceId] = read;
      _notifyWorkspaceListeners();
    }
  }
}
