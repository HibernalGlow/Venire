part of 'ptilo_workspace_controller.dart';

extension PtiloWorkspaceSearchActions on PtiloWorkspaceController {
  /// 从真实 Rust/Kotlin 后端拉取搜索历史、置顶词、搜索预设、收藏标签与上次本地榜采集数据。
  Future<void> hydrateSearchAndPresetsFromBackend() async {
    if (!isLiveBackend) return;
    final providerId = activeSearchSourceId;
    final results = await Future.wait([
      _safeCall(() => client.getProviderSearchHistory(providerId: providerId)),
      _safeCall(() => client.listSearchPresetsRust()),
      _safeCall(() => client.listFavoriteTagsRust()),
    ]);

    final histMap = results[0];
    if (histMap != null) {
      final hist = histMap['history'];
      if (hist is List) {
        searchHistory
          ..clear()
          ..addAll(hist.whereType<String>());
      }
      final pinned = histMap['pinned'];
      if (pinned is List) {
        pinnedKeywords
          ..clear()
          ..addAll(pinned.whereType<String>());
      }
    }

    final presetMap = results[1];
    if (presetMap != null) {
      final items = presetMap['items'];
      if (items is List) {
        searchPresets
          ..clear()
          ..addAll([
            for (final raw in items)
              if (raw is Map) _parseSearchPreset(raw),
          ]);
      }
      final lastId = presetMap['lastLocalRankingPresetId'] as String?;
      if (lastId != null &&
          lastId.isNotEmpty &&
          searchPresets.any((p) => p.id == lastId)) {
        activeSearchPresetId = lastId;
      } else if ((activeSearchPresetId == null ||
              !searchPresets.any((p) => p.id == activeSearchPresetId)) &&
          searchPresets.isNotEmpty) {
        activeSearchPresetId = searchPresets.first.id;
      } else if (searchPresets.isEmpty) {
        activeSearchPresetId = null;
        localRankingItems = [];
        localRankingTotalCount = 0;
      }
    }

    final favMap = results[2];
    if (favMap != null) {
      final tags = favMap['tags'];
      if (tags is List) {
        favoriteTags
          ..clear()
          ..addAll(tags.whereType<String>());
      }
    }

    _notifyWorkspaceListeners();
    if (activeSearchPresetId != null && activeSearchPresetId!.isNotEmpty) {
      await loadLocalRankingForPreset(activeSearchPresetId!);
    }
  }

  /// 切换图源时刷新该图源隔离的搜索历史与置顶词。
  Future<void> reloadSearchHistoryForActiveSource() async {
    if (!isLiveBackend) return;
    final histMap = await _safeCall(
      () => client.getProviderSearchHistory(providerId: activeSearchSourceId),
    );
    if (histMap == null) return;
    final hist = histMap['history'];
    if (hist is List) {
      searchHistory
        ..clear()
        ..addAll(hist.whereType<String>());
    }
    final pinned = histMap['pinned'];
    if (pinned is List) {
      pinnedKeywords
        ..clear()
        ..addAll(pinned.whereType<String>());
    }
    _notifyWorkspaceListeners();
  }

  /// 仅更新输入草稿，不将未提交的中间前缀写入搜索历史。
  void setSearchDraft(String query) {
    searchQuery = query;
    _notifyWorkspaceListeners();
  }

  void setSearchQuery(
    String query, {
    bool recordHistory = true,
    bool triggerExternal = true,
  }) {
    final normalized = query.trim().replaceFirst(RegExp(r'^#+'), '').trim();
    searchQuery = normalized.isEmpty ? query.trim() : normalized;
    final trimmed = searchQuery.trim();
    if (recordHistory && trimmed.isNotEmpty) {
      searchHistory.remove(trimmed);
      searchHistory.insert(0, trimmed);
      if (isLiveBackend) {
        _safeCall(
          () => client.recordProviderSearchHistory(
            term: trimmed,
            providerId: activeSearchSourceId,
          ),
        );
      }
    }
    _notifyWorkspaceListeners();
    if (triggerExternal && activeSearchSourceId != 'pixiv') {
      refreshExternalSearch();
    }
  }

  void setSearchMediaType(PtiloMediaLens lens) {
    searchMediaType = lens;
    _notifyWorkspaceListeners();
    if (searchQuery.trim().isNotEmpty) executeRemoteSearch(refresh: true);
  }

  void setSearchSort(String sort) {
    searchSort = sort;
    _notifyWorkspaceListeners();
    if (searchQuery.trim().isNotEmpty) executeRemoteSearch(refresh: true);
  }

  void setSearchFilters({bool? hideAi, bool? hideR18}) {
    if (hideAi != null) searchHideAi = hideAi;
    if (hideR18 != null) searchHideR18 = hideR18;
    _notifyWorkspaceListeners();
    if (searchQuery.trim().isNotEmpty) executeRemoteSearch(refresh: true);
  }

  void setSearchProviderOverrides({
    PtiloSearchProviderOverride? entry,
    PtiloSearchProviderOverride? history,
  }) {
    if (entry != null) searchEntryOverride = entry;
    if (history != null) searchHistoryOverride = history;
    _notifyWorkspaceListeners();
  }

  Future<void> togglePinKeyword(String term) async {
    final trimmed = term.trim();
    if (trimmed.isEmpty) return;
    if (pinnedKeywords.contains(trimmed)) {
      pinnedKeywords.remove(trimmed);
    } else {
      pinnedKeywords.insert(0, trimmed);
    }
    _notifyWorkspaceListeners();
    if (isLiveBackend) {
      await _safeCall(
        () => client.toggleProviderPinnedSearch(
          term: trimmed,
          providerId: activeSearchSourceId,
        ),
      );
    }
  }

  Future<void> removeSearchHistoryItem(String term) async {
    searchHistory.remove(term);
    _notifyWorkspaceListeners();
    if (isLiveBackend) {
      await _safeCall(
        () => client.removeProviderSearchHistory(
          term: term,
          providerId: activeSearchSourceId,
        ),
      );
    }
  }

  Future<void> clearSearchHistory() async {
    searchHistory.clear();
    _notifyWorkspaceListeners();
    if (isLiveBackend) {
      await _safeCall(
        () => client.clearProviderSearchHistory(
          providerId: activeSearchSourceId,
        ),
      );
    }
  }

  Future<void> saveSearchPreset({
    required String name,
    required String query,
    bool autoCheck = true,
    String? updatePresetId,
  }) async {
    final trimmedQuery = query.trim();
    if (trimmedQuery.isEmpty) return;
    final finalName = name.trim().isEmpty ? trimmedQuery : name.trim();
    PtiloSearchPreset saved;
    if (updatePresetId != null) {
      final idx = searchPresets.indexWhere((p) => p.id == updatePresetId);
      if (idx >= 0) {
        saved = searchPresets[idx].copyWith(
          name: finalName,
          query: trimmedQuery,
          autoCheckEnabled: autoCheck,
          hideAi: searchHideAi,
          hideR18: searchHideR18,
          sort: searchSort,
        );
        searchPresets[idx] = saved;
        activeSearchPresetId = updatePresetId;
        _notifyWorkspaceListeners();
        if (isLiveBackend) {
          await _safeCall(
            () => client.saveSearchPresetRust(_presetToJson(saved)),
          );
        }
        return;
      }
    }
    final id = 'preset_${DateTime.now().microsecondsSinceEpoch}';
    saved = PtiloSearchPreset(
      id: id,
      name: finalName,
      query: trimmedQuery,
      autoCheckEnabled: autoCheck,
      hideAi: searchHideAi,
      hideR18: searchHideR18,
      sort: searchSort,
    );
    searchPresets.insert(0, saved);
    activeSearchPresetId = id;
    _notifyWorkspaceListeners();
    if (isLiveBackend) {
      await _safeCall(() => client.saveSearchPresetRust(_presetToJson(saved)));
    }
  }

  void applySearchPreset(PtiloSearchPreset preset) {
    activeSearchPresetId = preset.id;
    searchHideAi = preset.hideAi;
    searchHideR18 = preset.hideR18;
    searchSort = preset.sort;
    final idx = searchPresets.indexWhere((p) => p.id == preset.id);
    if (idx >= 0 && searchPresets[idx].unreadNewCount > 0) {
      searchPresets[idx] = searchPresets[idx].copyWith(unreadNewCount: 0);
    }
    if (isLiveBackend) {
      _safeCall(() => client.markSearchPresetReadRust(preset.id));
    }
    setSearchQuery(preset.query);
    executeRemoteSearch(refresh: true);
  }

  Future<void> toggleSearchPresetAutoCheck(String presetId) async {
    final idx = searchPresets.indexWhere((p) => p.id == presetId);
    if (idx < 0) return;
    final updated = searchPresets[idx].copyWith(
      autoCheckEnabled: !searchPresets[idx].autoCheckEnabled,
    );
    searchPresets[idx] = updated;
    _notifyWorkspaceListeners();
    if (isLiveBackend) {
      await _safeCall(() => client.saveSearchPresetRust(_presetToJson(updated)));
    }
  }

  Future<void> deleteSearchPreset(String presetId) async {
    searchPresets.removeWhere((p) => p.id == presetId);
    if (activeSearchPresetId == presetId) {
      activeSearchPresetId = searchPresets.isNotEmpty
          ? searchPresets.first.id
          : null;
      localRankingItems = [];
      localRankingTotalCount = 0;
    }
    _notifyWorkspaceListeners();
    if (isLiveBackend) {
      await _safeCall(() => client.deleteSearchPresetRust(presetId));
    }
  }

  /// 加载指定搜索预设已采集的本地热度榜作品列表。
  Future<void> loadLocalRankingForPreset(
    String presetId, {
    String? sort,
    String? keyword,
  }) async {
    activeSearchPresetId = presetId;
    if (sort != null) localRankingSort = sort;
    if (keyword != null) localRankingKeyword = keyword;
    lastLocalRankingError = null;

    if (!isLiveBackend) {
      final preset = searchPresets.where((p) => p.id == presetId).firstOrNull;
      final q = (preset?.query ?? '').trim().toLowerCase();
      final kw = localRankingKeyword.trim().toLowerCase();
      localRankingItems = PtiloWorkspaceController.catalog
          .where((art) {
            final hay =
                '${art.title} ${art.artistName} ${art.tags.join(' ')}'.toLowerCase();
            if (q.isNotEmpty && !hay.contains(q.split(' ').first)) return false;
            if (kw.isNotEmpty && !hay.contains(kw)) return false;
            return true;
          })
          .toList(growable: false);
      localRankingTotalCount = localRankingItems.length;
      _notifyWorkspaceListeners();
      return;
    }

    loadingLocalRanking = true;
    _notifyWorkspaceListeners();
    try {
      await _safeCall(() => client.markSearchPresetReadRust(presetId));
      final res = await client.listLocalRankingWorksRust(
        presetId: presetId,
        sort: localRankingSort,
        keyword: localRankingKeyword,
        limit: 80,
      );
      localRankingTotalCount = (res['totalCount'] as num?)?.toInt() ?? 0;
      localRankingItems = _mapLocalRankingItems(res['items']);
    } catch (e) {
      lastLocalRankingError = '$e';
    } finally {
      loadingLocalRanking = false;
      _notifyWorkspaceListeners();
    }
  }

  /// 立即从 Pixiv 采集指定搜索预设的作品并持久化至本地热度榜库。
  Future<void> collectLocalRankingForPreset(
    String presetId, {
    int maxPages = 3,
  }) async {
    if (collectingLocalRanking) return;
    activeSearchPresetId = presetId;
    lastLocalRankingError = null;
    if (!isLiveBackend) {
      await loadLocalRankingForPreset(presetId);
      return;
    }
    collectingLocalRanking = true;
    _notifyWorkspaceListeners();
    try {
      final preset = searchPresets.where((p) => p.id == presetId).firstOrNull;
      final res = await client.collectLocalRankingPresetRust(
        presetId: presetId,
        query: preset?.query,
        maxPages: maxPages,
      );
      localRankingTotalCount = (res['totalCount'] as num?)?.toInt() ?? 0;
      localRankingItems = _mapLocalRankingItems(res['items']);
      final idx = searchPresets.indexWhere((p) => p.id == presetId);
      if (idx >= 0) {
        searchPresets[idx] = searchPresets[idx].copyWith(
          collectedCount: localRankingTotalCount,
          unreadNewCount: 0,
        );
      }
    } catch (e) {
      lastLocalRankingError = '$e';
    } finally {
      collectingLocalRanking = false;
      _notifyWorkspaceListeners();
    }
  }

  Future<void> clearLocalRankingForPreset(String presetId) async {
    if (isLiveBackend) {
      await _safeCall(() => client.clearLocalRankingPresetRust(presetId));
    }
    if (activeSearchPresetId == presetId) {
      localRankingItems = [];
      localRankingTotalCount = 0;
    }
    final idx = searchPresets.indexWhere((p) => p.id == presetId);
    if (idx >= 0) {
      searchPresets[idx] = searchPresets[idx].copyWith(collectedCount: 0);
    }
    _notifyWorkspaceListeners();
  }

  List<PtiloArtworkItem> _mapLocalRankingItems(Object? rawList) {
    if (rawList is! List) return const [];
    final summaries = <PtiloIllustSummary>[];
    for (final entry in rawList) {
      if (entry is Map) {
        summaries.add(
          PtiloIllustSummary.fromJson(entry.cast<String, Object?>()),
        );
      }
    }
    return _mapSummaries(summaries);
  }

  PtiloSearchPreset _parseSearchPreset(Map<dynamic, dynamic> raw) {
    return PtiloSearchPreset(
      id: (raw['id'] as String?) ?? '',
      name: (raw['name'] as String?) ?? (raw['query'] as String?) ?? '',
      query: (raw['query'] as String?) ?? '',
      autoCheckEnabled: (raw['autoCheckEnabled'] as bool?) ?? true,
      unreadNewCount: (raw['unreadNewCount'] as num?)?.toInt() ?? 0,
      collectedCount: (raw['collectedCount'] as num?)?.toInt(),
      hideAi: (raw['hideAi'] as bool?) ?? false,
      hideR18: (raw['hideR18'] as bool?) ?? true,
      sort: (raw['sort'] as String?) ?? 'popular_desc',
    );
  }

  Map<String, Object?> _presetToJson(PtiloSearchPreset preset) => {
    'id': preset.id,
    'name': preset.name,
    'query': preset.query,
    'autoCheckEnabled': preset.autoCheckEnabled,
    'unreadNewCount': preset.unreadNewCount,
    'collectedCount': preset.collectedCount ?? 0,
    'hideAi': preset.hideAi,
    'hideR18': preset.hideR18,
    'sort': preset.sort,
  };

  void setActiveRanking(PtiloRankingDimension dim) {
    loadRankingFeed(dim, refresh: true);
  }

  void setRankingDate(String? date) {
    rankingDate = date;
    loadRankingFeed(activeRanking, refresh: true);
  }

  void updateSecondaryFilter({
    String? keyword,
    PtiloMediaLens? mediaType,
    bool? hideAi,
    bool? hideBookmarked,
    int? minBookmarks,
    bool clearMinBookmarks = false,
  }) {
    if (keyword != null) secondaryKeyword = keyword;
    if (mediaType != null) secondaryMediaType = mediaType;
    if (hideAi != null) secondaryHideAi = hideAi;
    if (hideBookmarked != null) secondaryHideBookmarked = hideBookmarked;
    if (clearMinBookmarks) {
      secondaryMinBookmarks = null;
    } else if (minBookmarks != null) {
      secondaryMinBookmarks = minBookmarks;
    }
    _notifyWorkspaceListeners();
  }
}
