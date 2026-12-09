import 'dart:convert';

import 'ptilo_core_client.dart';

/// Batch 2–4 P1 Rust-Core Bridge extensions for [PtiloCoreClient].
extension PtiloCoreClientP1Ext on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeDataMap(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    final res = resp.result;
    if (res is Map) {
      final data = res['data'];
      if (data is Map) return data.cast<String, Object?>();
      return res.cast<String, Object?>();
    }
    return const <String, Object?>{};
  }

  /// GAP-NET-006: Validates proxy URL via Rust `network.validate_proxy`.
  Future<bool> validateProxyUrl(String url) async {
    final trimmed = url.trim();
    if (trimmed.isEmpty) return true;
    final data = await _invokeDataMap('network.validate_proxy', {'url': trimmed});
    final valid = data['valid'];
    if (valid is bool) return valid;
    final uri = Uri.tryParse(trimmed);
    return uri != null &&
        (uri.scheme == 'http' ||
            uri.scheme == 'https' ||
            uri.scheme == 'socks5') &&
        uri.host.isNotEmpty;
  }

  /// GAP-NAV-003: Recognizes a gesture stroke via Rust `gesture.recognize` with explicit [activeScopes].
  Future<Map<String, Object?>> recognizeGestureWithScopes(
    List<Map<String, double>> points, {
    List<String> activeScopes = const ['global'],
  }) => _invokeDataMap('gesture.recognize', {
    'points': points,
    'activeScopes': activeScopes,
  });

  /// GAP-ME-004 / GAP-ME-005: Account + source scoped Keep toggle and account clear.
  Future<bool> toggleKeepScoped({
    required String nativeId,
    String sourceId = 'pixiv',
    int accountId = 0,
  }) async {
    final data = await _invokeDataMap('keep.toggle', {
      'accountId': accountId,
      'sourceId': sourceId,
      'nativeId': nativeId,
    });
    return (data['kept'] as bool?) ?? false;
  }

  Future<void> clearAccountKeeps(int accountId) async {
    await _invokeDataMap('keep.clear_account', {'accountId': accountId});
  }

  Future<void> clearAccountWatchLater(int accountId) async {
    await _invokeDataMap('watch_later.clear_account', {'accountId': accountId});
  }

  /// GAP-ME-006: Stats event & session recording/querying.
  Future<Map<String, Object?>> recordStatsEvent({
    required String eventType,
    String sessionId = 'default',
    int accountId = 0,
    int workId = 0,
    String workType = 'illust',
    String sourceId = 'pixiv',
    int durationMs = 0,
    Map<String, Object?> metadata = const {},
  }) => _invokeDataMap('stats.record_event', {
    'eventType': eventType,
    'sessionId': sessionId,
    'accountId': accountId,
    'workId': workId,
    'workType': workType,
    'sourceId': sourceId,
    'durationMs': durationMs,
    'metadata': metadata,
  });

  Future<Map<String, Object?>> queryStatsEvents({
    int accountId = 0,
    String? eventType,
    int limit = 200,
  }) => _invokeDataMap('stats.query_events', {
    'accountId': accountId,
    if (eventType != null) 'eventType': eventType,
    'limit': limit,
  });

  /// GAP-WS-006: Notification hub claim/release/should_emit.
  Future<Map<String, Object?>> claimNotificationHost(
    String hostId, {
    String owner = 'ptilo',
  }) => _invokeDataMap('notification_hub.claim', {
    'hostId': hostId,
    'owner': owner,
  });

  Future<Map<String, Object?>> releaseNotificationHost(String hostId) =>
      _invokeDataMap('notification_hub.release', {'hostId': hostId});

  Future<bool> isNotificationHostClaimed(String hostId) async {
    final data = await _invokeDataMap('notification_hub.is_claimed', {
      'hostId': hostId,
    });
    return (data['claimed'] as bool?) ?? false;
  }

  Future<Map<String, Object?>> shouldEmitNotification({
    String hostId = '',
    bool globalEnabled = true,
    bool channelEnabled = true,
    bool sessionDnd = false,
    bool progressControllerActive = false,
  }) => _invokeDataMap('notification_hub.should_emit', {
    'hostId': hostId,
    'globalEnabled': globalEnabled,
    'channelEnabled': channelEnabled,
    'sessionDnd': sessionDnd,
    'progressControllerActive': progressControllerActive,
  });

  /// GAP-TAG-010: Rust tag catalog grouping & representative works.
  Future<Map<String, Object?>> browseTagCatalog(
    List<Map<String, Object?>> items,
  ) => _invokeDataMap('tags.browse_catalog', {'items': items});

  /// GAP-SRCH-001 / GAP-SRCH-002: Per-bubble search session CRUD & hibernation.
  Future<Map<String, Object?>> upsertSearchSession({
    required String sessionId,
    required String query,
    String cursor = '',
    Map<String, Object?> filters = const {},
    List<Object?> results = const [],
    bool hibernated = false,
  }) => _invokeDataMap('search_session.upsert', {
    'sessionId': sessionId,
    'query': query,
    'cursor': cursor,
    'filters': filters,
    'results': results,
    'hibernated': hibernated,
  });

  Future<Map<String, Object?>> getSearchSession(String sessionId) =>
      _invokeDataMap('search_session.get', {'sessionId': sessionId});

  Future<Map<String, Object?>> hibernateSearchSession(String sessionId) =>
      _invokeDataMap('search_session.hibernate', {'sessionId': sessionId});

  /// GAP-SRCH-006 / GAP-SRCH-007: Search V3 local Rust fallback filter & free-account sort resolution.
  Future<Map<String, Object?>> filterSearchV3Local({
    required List<Map<String, Object?>> items,
    int minBookmarks = 0,
    String ratioPattern = 'all',
    String aiMode = 'all',
    String startDate = '',
    String endDate = '',
  }) => _invokeDataMap('search.filter_v3_local', {
    'items': items,
    'minBookmarks': minBookmarks,
    'ratioPattern': ratioPattern,
    'aiMode': aiMode,
    'startDate': startDate,
    'endDate': endDate,
  });

  static String resolveSearchSortForAccount({
    required String requestedSort,
    required bool isPremium,
  }) {
    if (requestedSort == 'popular_desc' && !isPremium) {
      return 'popular_preview';
    }
    return requestedSort;
  }

  /// GAP-SRCH-009: Preset inspector snapshot/mark_read/reset/last.
  Future<Map<String, Object?>> snapshotPresetInspector({
    required String presetId,
    required List<String> workIds,
  }) => _invokeDataMap('preset_inspector.snapshot', {
    'presetId': presetId,
    'workIds': workIds,
  });

  Future<Map<String, Object?>> markPresetInspectorRead({
    required String presetId,
    required List<String> workIds,
  }) => _invokeDataMap('preset_inspector.mark_read', {
    'presetId': presetId,
    'workIds': workIds,
  });

  Future<Map<String, Object?>> resetPresetInspector(String presetId) =>
      _invokeDataMap('preset_inspector.reset', {'presetId': presetId});

  Future<String?> getLastPresetInspector() async {
    final data = await _invokeDataMap('preset_inspector.last');
    return data['lastPresetId'] as String?;
  }

  /// GAP-DISC-003: Per-destination feed layout mode.
  Future<String> getFeedLayoutMode(String destination) async {
    final data = await _invokeDataMap('feed.layout.get', {
      'destination': destination,
    });
    return (data['layoutMode'] as String?) ?? 'masonry';
  }

  Future<void> setFeedLayoutMode(String destination, String layoutMode) async {
    await _invokeDataMap('feed.layout.set', {
      'destination': destination,
      'layoutMode': layoutMode,
    });
  }

  /// GAP-DET-016: Ugoira frame timetable from Rust.
  Future<Map<String, Object?>> getUgoiraFrameTimetable(
    List<Map<String, Object?>> frames,
  ) => _invokeDataMap('illustration.ugoira_frames', {'frames': frames});

  /// GAP-READ-003: Account-isolated reader progress & bookmarks.
  Future<void> saveReaderProgress({
    required int accountId,
    required String workKey,
    String workType = 'novel',
    required int position,
    int total = 0,
    int chapterIndex = 0,
    double scrollRatio = 0.0,
  }) async {
    await _invokeDataMap('reader_progress.save', {
      'accountId': accountId,
      'workKey': workKey,
      'workType': workType,
      'position': position,
      'total': total,
      'chapterIndex': chapterIndex,
      'scrollRatio': scrollRatio,
    });
  }

  Future<Map<String, Object?>?> getReaderProgress({
    required int accountId,
    required String workKey,
  }) async {
    final data = await _invokeDataMap('reader_progress.get', {
      'accountId': accountId,
      'workKey': workKey,
    });
    return data.isEmpty ? null : data;
  }

  Future<void> clearReaderProgress({
    required int accountId,
    String? workKey,
  }) async {
    await _invokeDataMap('reader_progress.clear', {
      'accountId': accountId,
      if (workKey != null) 'workKey': workKey,
    });
  }

  Future<Map<String, Object?>> addReaderBookmark({
    required int accountId,
    required String workKey,
    required int position,
    String label = '',
    String excerpt = '',
  }) => _invokeDataMap('reader_bookmark.add', {
    'accountId': accountId,
    'workKey': workKey,
    'position': position,
    'label': label,
    'excerpt': excerpt,
  });

  Future<List<Map<String, Object?>>> listReaderBookmarks({
    required int accountId,
    required String workKey,
  }) async {
    final resp = await transport.invoke('reader_bookmark.list', {
      'accountId': accountId,
      'workKey': workKey,
    });
    final res = resp.result;
    final raw = res is Map ? res['data'] : res;
    if (raw is List) {
      return [
        for (final e in raw)
          if (e is Map) e.cast<String, Object?>(),
      ];
    }
    return const [];
  }

  /// Same as [addReaderBookmark] but keeps the reader's own id (sync identity).
  Future<void> addReaderBookmarkWithId({
    required int accountId,
    required String workKey,
    required String bookmarkId,
    required int position,
    String label = '',
    String excerpt = '',
  }) async {
    await _invokeDataMap('reader_bookmark.add', {
      'accountId': accountId,
      'workKey': workKey,
      'bookmarkId': bookmarkId,
      'position': position,
      'label': label,
      'excerpt': excerpt,
    });
  }

  Future<Map<String, Object?>> removeReaderBookmark({
    required int accountId,
    required String workKey,
    required String bookmarkId,
  }) => _invokeDataMap('reader_bookmark.remove', {
    'accountId': accountId,
    'workKey': workKey,
    'bookmarkId': bookmarkId,
  });

  /// Reader highlights (Night Reader `Highlight` fields), synced via reader archive.
  Future<Map<String, Object?>> saveReaderHighlight({
    required int accountId,
    required String workKey,
    String? highlightId,
    int chapterIndex = 0,
    int charOffset = 0,
    String anchor = '',
    String quote = '',
    String color = 'amber',
    String style = 'fill',
    String note = '',
    int? createdAt,
  }) => _invokeDataMap('reader_highlight.save', {
    'accountId': accountId,
    'workKey': workKey,
    if (highlightId != null) 'highlightId': highlightId,
    'chapterIndex': chapterIndex,
    'charOffset': charOffset,
    'anchor': anchor,
    'quote': quote,
    'color': color,
    'style': style,
    'note': note,
    if (createdAt != null) 'createdAt': createdAt,
  });

  Future<Map<String, Object?>> removeReaderHighlight({
    required int accountId,
    required String workKey,
    required String highlightId,
  }) => _invokeDataMap('reader_highlight.remove', {
    'accountId': accountId,
    'workKey': workKey,
    'highlightId': highlightId,
  });

  Future<List<Map<String, Object?>>> listReaderHighlights({
    required int accountId,
    required String workKey,
  }) async {
    final resp = await transport.invoke('reader_highlight.list', {
      'accountId': accountId,
      'workKey': workKey,
    });
    final res = resp.result;
    final raw = res is Map ? res['data'] : res;
    if (raw is List) {
      return [
        for (final e in raw)
          if (e is Map) e.cast<String, Object?>(),
      ];
    }
    return const [];
  }

  /// GAP-READ-005: Merge novels with explicit sortMode (smart_auto / publish_asc / publish_desc / custom) & format.
  Future<Map<String, Object?>> mergeNovelsWithMode({
    required List<Map<String, Object?>> items,
    String sortMode = 'smart_auto',
    String format = 'txt',
    String? outputPath,
  }) => _invokeDataMap('novel.merge', {
    'items': items,
    'sortMode': sortMode,
    'smartSort': sortMode == 'smart_auto',
    'format': format,
    if (outputPath != null) 'outputPath': outputPath,
  });

  /// GAP-READ-009: Novel recommendation history batches.
  Future<Map<String, Object?>> saveNovelRecBatch({
    required int accountId,
    String recType = 'recommended',
    required List<Map<String, Object?>> items,
    String? batchId,
  }) => _invokeDataMap('novel_rec_batches.save', {
    'accountId': accountId,
    'recType': recType,
    'items': items,
    if (batchId != null) 'batchId': batchId,
  });

  Future<Map<String, Object?>> loadNovelRecBatches({
    required int accountId,
    String recType = 'recommended',
    bool refreshFailed = false,
  }) => _invokeDataMap('novel_rec_batches.load', {
    'accountId': accountId,
    'recType': recType,
    'refreshFailed': refreshFailed,
  });

  /// Helper for serializing arbitrary JSON payloads cleanly.
  static String encodeJson(Object value) => jsonEncode(value);
}
