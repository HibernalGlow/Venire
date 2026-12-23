part of 'ptilo_core_client.dart';

mixin _PtiloCoreClientAllowlist {
  PtiloCoreTransport get transport;
  void _ensureOk(PtiloBridgeResponse response);
  void _ensureEnvelopeOk(PtiloBridgeResponse response);
  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response);
  List<Map<String, Object?>> _unwrapDataList(PtiloBridgeResponse response);

  Future<PtiloMuteSnapshot> getMutes() async {
    final resp = await transport.invoke('mute.list');
    _ensureOk(resp);
    final map = resp.result as Map<String, Object?>? ?? const {};
    final tagItems =
        (map['tags'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    final allowTagItems =
        (map['allowTags'] as Map<String, Object?>?)?['data']
            as List<Object?>? ??
        const [];
    final userItems =
        (map['users'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    final workItems =
        (map['works'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    return PtiloMuteSnapshot(
      tags: [
        for (final t in tagItems.whereType<Map<String, Object?>>())
          if (t['tagName'] is String) t['tagName']! as String,
      ],
      allowTags: [
        for (final a in allowTagItems.whereType<Map<String, Object?>>())
          if (a['tagName'] is String && (a['tagName']! as String).isNotEmpty)
            PtiloAllowTagRule.fromJson(a),
      ],
      userIds: [
        for (final u in userItems.whereType<Map<String, Object?>>())
          if (u['userId'] is num) (u['userId']! as num).toInt(),
      ],
      workIds: [
        for (final w in workItems.whereType<Map<String, Object?>>())
          if (w['workId'] is num) (w['workId']! as num).toInt(),
      ],
    );
  }

  Future<List<PtiloAllowTagRule>> listAllowTags({String? sourceId}) async {
    final resp = await transport.invoke('mute.allow_tags.list', {
      if (sourceId != null && sourceId.trim().isNotEmpty)
        'sourceId': sourceId.trim(),
    });
    _ensureOk(resp);
    return _unwrapDataList(resp)
        .map(PtiloAllowTagRule.fromJson)
        .where((r) => r.tagName.isNotEmpty)
        .toList(growable: false);
  }

  Future<void> addAllowTag(
    String tag, {
    String sourceId = 'pixiv',
    int filterMode = 0,
    bool enabled = true,
  }) async {
    final resp = await transport.invoke('mute.allow_tags.add', {
      'sourceId': sourceId,
      'tag': tag,
      'filterMode': filterMode,
      'enabled': enabled,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<void> updateAllowTag({
    required String sourceId,
    required String oldTag,
    required int oldFilterMode,
    String? newTag,
    int? newFilterMode,
    bool enabled = true,
  }) async {
    final resp = await transport.invoke('mute.allow_tags.update', {
      'sourceId': sourceId,
      'oldTag': oldTag,
      'oldFilterMode': oldFilterMode,
      if (newTag != null) 'newTag': newTag,
      if (newFilterMode != null) 'newFilterMode': newFilterMode,
      'enabled': enabled,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<void> removeAllowTag(
    String tag, {
    String sourceId = 'pixiv',
    int? filterMode,
  }) async {
    final resp = await transport.invoke('mute.allow_tags.remove', {
      'sourceId': sourceId,
      'tag': tag,
      if (filterMode != null) 'filterMode': filterMode,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<List<PtiloTagConflictHit>> checkTagConflicts({
    required String tag,
    required bool incomingAllow,
    String sourceId = 'pixiv',
    int filterMode = 0,
    String? oldTag,
    int? oldFilterMode,
  }) async {
    final params = <String, Object?>{
      'sourceId': sourceId,
      'incomingAllow': incomingAllow,
      if (oldTag != null && oldTag.trim().isNotEmpty) ...{
        'oldRule': {'tag': oldTag.trim(), 'filterMode': oldFilterMode ?? 0},
        'newRule': {'tag': tag.trim(), 'filterMode': filterMode},
      } else ...{
        'tag': tag.trim(),
        'filterMode': filterMode,
      },
    };
    final resp = await transport.invoke('mute.check_conflicts', params);
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final hits = data['hits'] as List<Object?>? ?? const [];
    return hits
        .whereType<Map<String, Object?>>()
        .map(PtiloTagConflictHit.fromJson)
        .toList(growable: false);
  }
}
