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

  Future<void> loadArtistWorkspace(
    String artistId, {
    bool forceRefresh = false,
  }) async {
    if (!isLiveBackend) return;
    // External Booru artist workspace (`booru:<engine>:<artistTag>`)
    if (artistId.startsWith('booru:')) {
      final parts = artistId.split(':');
      final engine = parts.length >= 2 && parts[1].isNotEmpty
          ? parts[1]
          : 'danbooru';
      final artistTag = parts.length >= 3
          ? parts.sublist(2).join(':')
          : artistId.replaceFirst('booru:', '');
      if (artistTag.trim().isEmpty) return;
      final request = _beginBubbleLoad(artistId);
      try {
        final resp = await _safeCall(
          () => client.transport.invoke('booru.search', {
            'engine': engine,
            'sourceId': engine,
            'tags': [artistTag.trim()],
            'page': 1,
            'limit': 30,
          }),
        );
        final rawData = resp?.result is Map
            ? ((resp!.result as Map)['data'] ?? resp.result)
            : null;
        final rawItems = rawData is Map ? rawData['items'] : null;
        if (rawItems is List && _isCurrentBubbleLoad(artistId, request)) {
          final summaries = rawItems
              .whereType<Map>()
              .map(
                (m) => PtiloIllustSummary.fromJson(
                  Map<String, Object?>.from(m),
                ),
              )
              .toList(growable: false);
          artistIllustsCache[artistId] = _mapSummaries(summaries);
          _notifyWorkspaceListeners();
        }
      } finally {
        _finishBubbleLoad(artistId, request.token);
      }
      return;
    }
    final raw = artistId.startsWith('artist:')
        ? artistId.substring('artist:'.length)
        : artistId;
    final uid = int.tryParse(raw);
    if (uid == null || uid <= 0) return;

    final request = _beginBubbleLoad(artistId);

    try {
      // Fast path: single Rust roundtrip fetches profile + illusts in parallel
      // over HTTP/2 with TTL/singleflight cache and auto-prefetches thumbnails.
      final bundle = await _safeCall(
        () => client.getUserWorkspaceBundleRust(
          uid,
          forceRefresh: forceRefresh,
        ),
      );
      if (bundle != null &&
          bundle['profile'] is Map<String, Object?> &&
          _isCurrentBubbleLoad(artistId, request)) {
        final profileMap = bundle['profile'] as Map<String, Object?>;
        final profile = PtiloUserDetail.fromJson(profileMap);
        artistProfileCache[artistId] = profile;
        if (profile.isFollowed) {
          followedArtistIds.add(artistId);
        } else {
          followedArtistIds.remove(artistId);
        }
        final illustsMap = bundle['illusts'];
        if (illustsMap is Map<String, Object?>) {
          final rawItems = illustsMap['items'];
          if (rawItems is List) {
            final summaries = rawItems
                .whereType<Map<String, Object?>>()
                .map(PtiloIllustSummary.fromJson)
                .toList(growable: false);
            artistIllustsCache[artistId] = _mapSummaries(summaries);
          }
        }
        final rawArtistTags = bundle['artistTags'];
        if (rawArtistTags is List) {
          artistTagsCache[artistId] = [
            for (final entry in rawArtistTags.whereType<Map>())
              if ((entry['name']?.toString().trim() ?? '').isNotEmpty)
                (
                  name: entry['name'].toString().trim(),
                  translatedName: entry['translatedName']?.toString().trim(),
                  count: (entry['count'] as num?)?.toInt() ?? 1,
                ),
          ];
        }
        _notifyWorkspaceListeners();
        return;
      }

      // Compatibility fallback for legacy Kotlin daemon: fetch only visible
      // Tab 0 (profile + illusts) immediately instead of contending with
      // hidden Manga/Bookmarks tabs.
      Future<void> publish<T>(
        Future<T> Function() fetch,
        void Function(T) apply,
      ) async {
        final data = await _safeCall(fetch);
        if (data == null || !_isCurrentBubbleLoad(artistId, request)) return;
        apply(data);
        _notifyWorkspaceListeners();
      }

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
      ]);
    } finally {
      _finishBubbleLoad(artistId, request.token);
    }
  }

  /// Lazily loads Manga (tab 1) or Public Bookmarks (tab 2) only when the user
  /// activates that tab, avoiding network contention during initial artist open.
  Future<void> loadArtistTab(
    String artistId,
    int tabIndex, {
    bool forceRefresh = false,
  }) async {
    if (!isLiveBackend) return;
    final raw = artistId.startsWith('artist:')
        ? artistId.substring('artist:'.length)
        : artistId;
    final uid = int.tryParse(raw);
    if (uid == null || uid <= 0) return;

    if (tabIndex == 1) {
      if (!forceRefresh && (artistMangaCache[artistId]?.isNotEmpty ?? false)) {
        return;
      }
      final manga = await _safeCall(() => client.getUserManga(uid, limit: 20));
      if (manga != null && !_disposed) {
        artistMangaCache[artistId] = _mapSummaries(manga.items);
        _notifyWorkspaceListeners();
      }
    } else if (tabIndex == 2) {
      if (!forceRefresh &&
          (artistBookmarksCache[artistId]?.isNotEmpty ?? false)) {
        return;
      }
      final bookmarks = await _safeCall(
        () => client.getUserBookmarks(uid, limit: 20),
      );
      if (bookmarks != null && !_disposed) {
        artistBookmarksCache[artistId] = _mapSummaries(bookmarks.items);
        _notifyWorkspaceListeners();
      }
    }
  }

  Future<void> loadArtistRelated(
    String artistId, {
    bool forceRefresh = false,
  }) async {
    if (!isLiveBackend) return;
    final raw = artistId.startsWith('artist:')
        ? artistId.substring('artist:'.length)
        : artistId;
    final uid = int.tryParse(raw);
    if (uid == null || uid <= 0) return;
    if (!forceRefresh && (artistRelatedCache[artistId]?.isNotEmpty ?? false)) {
      return;
    }
    if (loadingArtistRelatedIds.contains(artistId)) return;
    loadingArtistRelatedIds.add(artistId);
    _notifyWorkspaceListeners();
    try {
      final res = await _safeCall(
        () => client.getUserRelatedRust(uid, forceRefresh: forceRefresh),
      );
      final rawItems = res?['items'];
      if (rawItems is List && !_disposed) {
        artistRelatedCache[artistId] = [
          for (final entry in rawItems.whereType<Map<String, Object?>>())
            PtiloUserSearchSummary.fromJson(entry),
        ];
      }
    } finally {
      loadingArtistRelatedIds.remove(artistId);
      if (!_disposed) _notifyWorkspaceListeners();
    }
  }

  void setArtistTagFilter(String artistId, String? tag) {
    final normalized = tag?.trim();
    if (normalized == null || normalized.isEmpty) {
      artistActiveTagFilter.remove(artistId);
    } else {
      artistActiveTagFilter[artistId] = normalized;
    }
    _notifyWorkspaceListeners();
  }

  List<({String name, String? translatedName, int count})> artistTagFacetsFor(
    String artistId,
    List<PtiloArtworkItem> works,
  ) {
    final cached = artistTagsCache[artistId];
    if (cached != null && cached.isNotEmpty) return cached;
    final counts = <String, int>{};
    for (final w in works) {
      for (final tag in w.tags) {
        final clean = tag.trim();
        if (clean.isNotEmpty) {
          counts[clean] = (counts[clean] ?? 0) + 1;
        }
      }
    }
    final sorted = counts.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    return [
      for (final e in sorted.take(24))
        (name: e.key, translatedName: null, count: e.value),
    ];
  }

  List<PtiloArtworkItem> filterArtistWorksLocally(
    String artistId,
    List<PtiloArtworkItem> works,
  ) {
    final activeTag = artistActiveTagFilter[artistId]?.trim().toLowerCase();
    if (activeTag == null || activeTag.isEmpty) return works;
    return works
        .where((w) => w.tags.any((t) => t.trim().toLowerCase() == activeTag))
        .toList(growable: false);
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
