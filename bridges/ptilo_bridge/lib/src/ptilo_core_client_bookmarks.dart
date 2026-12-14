part of 'ptilo_core_client.dart';

mixin _PtiloCoreClientBookmarks {
  PtiloCoreTransport get transport;
  void _ensureOk(PtiloBridgeResponse response);
  void _ensureEnvelopeOk(PtiloBridgeResponse response);
  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response);
  PtiloPagedResult<PtiloIllustSummary> _unwrapPagedIllusts(
    PtiloBridgeResponse response,
  );

  Future<Map<String, Object?>> bookmarkSimilarity(
    String operation, {
    required String scope,
    Map<String, Object?> params = const {},
  }) async {
    final response = await transport.invoke('bookmark_similarity.$operation', {
      ...params,
      'scope': scope,
    });
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    return _unwrapDataMap(response);
  }

  Future<Map<String, Object?>> syncIllustrationMirror({
    int? accountId,
    String? restrict,
    bool automatic = false,
  }) async {
    final response = await transport.invoke('mirror.sync', {
      'mode': automatic ? 'auto' : 'full',
      if (accountId != null) 'accountId': accountId,
      if (restrict != null) 'restrict': restrict,
    });
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    return _unwrapDataMap(response);
  }

  Future<Map<String, Object?>> onlineIllustrationBookmarks({
    required int accountId,
    required String restrict,
    int? maxBookmarkId,
  }) async {
    final response = await transport.invoke('bookmark.list', {
      'accountId': accountId,
      'restrict': restrict,
      if (maxBookmarkId != null) 'maxBookmarkId': maxBookmarkId,
    });
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    return _unwrapDataMap(response);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> listBookmarks({
    int limit = 30,
    int? maxBookmarkId,
  }) async {
    final resp = await transport.invoke('bookmark.list', {
      'limit': limit,
      if (maxBookmarkId != null) 'maxBookmarkId': maxBookmarkId,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<void> addBookmark(
    int illustId, {
    String restrict = 'public',
    Map<String, Object?>? summary,
  }) async {
    final resp = await transport.invoke('bookmark.add', {
      'illustId': illustId,
      'restrict': restrict,
      if (summary != null) 'summary': summary,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<void> removeBookmark(int illustId) async {
    final resp = await transport.invoke('bookmark.remove', {
      'illustId': illustId,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<void> addNovelBookmark(
    int novelId, {
    String restrict = 'public',
  }) async {
    final response = await transport.invoke('novel.bookmarks.add', {
      'novelId': novelId,
      'restrict': restrict,
    });
    _ensureOk(response);
    _ensureEnvelopeOk(response);
  }

  Future<void> removeNovelBookmark(int novelId) async {
    final response = await transport.invoke('novel.bookmarks.remove', {
      'novelId': novelId,
    });
    _ensureOk(response);
    _ensureEnvelopeOk(response);
  }

  /// 本机持久化的收藏状态（含 `false` 墓碑），用于云同步后回灌界面。
  Future<Map<int, bool>> listBookmarkStates({required int accountId}) async {
    final resp = await transport.invoke('bookmark_state.list', {
      'accountId': accountId,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final out = <int, bool>{};
    for (final entry in data.entries) {
      final id = int.tryParse(entry.key);
      final value = entry.value;
      if (id != null && value is bool) out[id] = value;
    }
    return out;
  }

  Future<Set<int>> listKeptIds({int? accountId, String? sourceId}) async {
    final resp = await transport.invoke('keep.list', {
      if (accountId != null) 'accountId': accountId,
      if (sourceId != null) 'sourceId': sourceId,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final items = data['items'] as List<Object?>? ?? const [];
    final out = <int>{};
    for (final item in items.whereType<Map<String, Object?>>()) {
      if (item['artworkId'] is num) {
        out.add((item['artworkId']! as num).toInt());
      } else if (item['nativeId'] is String) {
        final parsed = int.tryParse(item['nativeId']! as String);
        if (parsed != null) out.add(parsed);
      }
    }
    return out;
  }

  Future<Set<String>> listKeptKeys({
    int accountId = 0,
    String? sourceId,
  }) async {
    final resp = await transport.invoke('keep.list', {
      'accountId': accountId,
      if (sourceId != null) 'sourceId': sourceId,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final items = data['items'] as List<Object?>? ?? const [];
    final out = <String>{};
    for (final item in items.whereType<Map<String, Object?>>()) {
      final canonical = item['canonicalKey'] as String?;
      if (canonical != null && canonical.isNotEmpty) {
        out.add(canonical);
        continue;
      }
      final sid = (item['sourceId'] as String?) ?? 'pixiv';
      final nid = item['nativeId']?.toString() ?? item['artworkId']?.toString();
      if (nid != null && nid.isNotEmpty) {
        out.add('$sid:$nid');
      }
    }
    return out;
  }

  Future<PtiloKeepStatus> toggleKeep(
    int artworkId, {
    int accountId = 0,
    String sourceId = 'pixiv',
    String? nativeId,
  }) async {
    final resp = await transport.invoke('keep.toggle', {
      'accountId': accountId,
      'sourceId': sourceId,
      if (nativeId != null && nativeId.isNotEmpty) 'nativeId': nativeId,
      'artworkId': artworkId,
    });
    _ensureOk(resp);
    return PtiloKeepStatus.fromJson(_unwrapDataMap(resp));
  }
}
