import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';
import 'ptilo_curation_models.dart';

extension PtiloCoreClientCurationExt on PtiloCoreClient {
  Future<Object?> _invokeCurationRaw(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    if (!resp.ok) {
      throw resp.error ??
          PtiloBridgeError(code: 'BRIDGE_ERROR', message: '$method failed');
    }
    final raw = resp.result;
    if (raw is Map) {
      final env = Map<String, Object?>.from(raw);
      if (env['ok'] == false) {
        final err = env['error'] is Map
            ? Map<String, Object?>.from(env['error'] as Map)
            : const <String, Object?>{};
        throw PtiloBridgeError(
          code: '${err['code'] ?? 'PTILO_ERROR'}',
          message: '${err['message'] ?? '$method failed'}',
          retryable: err['retryable'] == true,
        );
      }
      return env['data'];
    }
    return raw;
  }

  Future<Map<String, Object?>> _invokeCurationMap(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final data = await _invokeCurationRaw(method, params);
    if (data is Map) return Map<String, Object?>.from(data);
    return const {};
  }

  Future<List<Map<String, Object?>>> _invokeCurationList(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final data = await _invokeCurationRaw(method, params);
    if (data is List) {
      return [
        for (final entry in data.whereType<Map>())
          Map<String, Object?>.from(entry),
      ];
    }
    return const [];
  }

  // ── Groups ──

  Future<List<PtiloCurationGroup>> listCurationGroups() async {
    final rows = await _invokeCurationList('curation.groups.list');
    return rows.map(PtiloCurationGroup.fromJson).toList(growable: false);
  }

  Future<PtiloCurationGroup> upsertCurationGroup({
    String? groupKey,
    required String name,
    int? sortOrder,
  }) async {
    final data = await _invokeCurationMap('curation.groups.upsert', {
      if (groupKey != null && groupKey.trim().isNotEmpty)
        'groupKey': groupKey.trim(),
      'name': name.trim(),
      if (sortOrder != null) 'sortOrder': sortOrder,
    });
    return PtiloCurationGroup.fromJson(data);
  }

  Future<({bool deleted, int ungroupedFolders})> deleteCurationGroup(
    String groupKey,
  ) async {
    final data = await _invokeCurationMap('curation.groups.delete', {
      'groupKey': groupKey,
    });
    return (
      deleted: data['deleted'] == true,
      ungroupedFolders: (data['ungroupedFolders'] as num?)?.toInt() ?? 0,
    );
  }

  Future<void> reorderCurationGroups(List<String> groupKeys) async {
    await _invokeCurationMap('curation.groups.reorder', {
      'groupKeys': groupKeys,
    });
  }

  // ── Folders ──

  Future<List<PtiloCurationFolder>> listCurationFolders({
    String? groupKey,
    String? query,
  }) async {
    final rows = await _invokeCurationList('curation.folders.list', {
      if (groupKey != null) 'groupKey': groupKey,
      if (query != null && query.trim().isNotEmpty) 'query': query.trim(),
    });
    return rows.map(PtiloCurationFolder.fromJson).toList(growable: false);
  }

  Future<({PtiloCurationFolder folder, List<PtiloCurationItem> items})>
  getCurationFolder(String folderId, {int limit = 50}) async {
    final data = await _invokeCurationMap('curation.folders.get', {
      'id': folderId,
      'limit': limit,
    });
    final folderMap = data['folder'] is Map
        ? Map<String, Object?>.from(data['folder'] as Map)
        : const <String, Object?>{};
    final rawItems = data['items'] as List<Object?>? ?? const [];
    return (
      folder: PtiloCurationFolder.fromJson(folderMap),
      items: [
        for (final entry in rawItems.whereType<Map>())
          PtiloCurationItem.fromJson(Map<String, Object?>.from(entry)),
      ],
    );
  }

  Future<PtiloCurationFolder> createCurationFolder({
    String? id,
    required String name,
    String description = '',
    String groupKey = '',
    bool isPinned = false,
    int? sortOrder,
    String? coverSourceId,
    String? coverWorkId,
    String? coverUrl,
    String? coverLocalPath,
  }) async {
    final data = await _invokeCurationMap('curation.folders.create', {
      if (id != null && id.trim().isNotEmpty) 'id': id.trim(),
      'name': name.trim(),
      if (description.trim().isNotEmpty) 'description': description.trim(),
      'groupKey': groupKey.trim(),
      'isPinned': isPinned,
      if (sortOrder != null) 'sortOrder': sortOrder,
      if (coverSourceId != null) 'coverSourceId': coverSourceId,
      if (coverWorkId != null) 'coverWorkId': coverWorkId,
      if (coverUrl != null) 'coverUrl': coverUrl,
      if (coverLocalPath != null) 'coverLocalPath': coverLocalPath,
    });
    return PtiloCurationFolder.fromJson(data);
  }

  Future<PtiloCurationFolder> updateCurationFolder({
    required String id,
    String? name,
    String? description,
    String? groupKey,
    bool? isPinned,
    int? sortOrder,
    bool clearCover = false,
    String? coverSourceId,
    String? coverWorkId,
    String? coverUrl,
    String? coverLocalPath,
  }) async {
    final data = await _invokeCurationMap('curation.folders.update', {
      'id': id,
      if (name != null) 'name': name.trim(),
      if (description != null) 'description': description.trim(),
      if (groupKey != null) 'groupKey': groupKey.trim(),
      if (isPinned != null) 'isPinned': isPinned,
      if (sortOrder != null) 'sortOrder': sortOrder,
      if (clearCover) ...{
        'coverSourceId': null,
        'coverWorkId': null,
        'coverUrl': null,
        'coverLocalPath': null,
      } else ...{
        if (coverSourceId != null) 'coverSourceId': coverSourceId,
        if (coverWorkId != null) 'coverWorkId': coverWorkId,
        if (coverUrl != null) 'coverUrl': coverUrl,
        if (coverLocalPath != null) 'coverLocalPath': coverLocalPath,
      },
    });
    return PtiloCurationFolder.fromJson(data);
  }

  Future<({bool deleted, int removedItems})> deleteCurationFolder(
    String id,
  ) async {
    final data = await _invokeCurationMap('curation.folders.delete', {
      'id': id,
    });
    return (
      deleted: data['deleted'] == true,
      removedItems: (data['removedItems'] as num?)?.toInt() ?? 0,
    );
  }

  Future<void> reorderCurationFolders(List<String> folderIds) async {
    await _invokeCurationMap('curation.folders.reorder', {
      'folderIds': folderIds,
    });
  }

  // ── Items & Memberships ──

  Future<({List<PtiloCurationItem> items, int total})> listCurationItems(
    String folderId, {
    String sort = 'manual',
    int limit = 100,
    int offset = 0,
  }) async {
    final data = await _invokeCurationMap('curation.items.list', {
      'folderId': folderId,
      'sort': sort,
      'limit': limit,
      'offset': offset,
    });
    final rawItems = data['items'] as List<Object?>? ?? const [];
    return (
      items: [
        for (final entry in rawItems.whereType<Map>())
          PtiloCurationItem.fromJson(Map<String, Object?>.from(entry)),
      ],
      total: (data['total'] as num?)?.toInt() ?? rawItems.length,
    );
  }

  Future<PtiloCurationBatchResult> batchAddCurationItems({
    required String folderId,
    required List<PtiloCurationItem> items,
  }) async {
    final data = await _invokeCurationMap('curation.items.batch_add', {
      'folderId': folderId,
      'items': [for (final item in items) item.toJson()],
    });
    return PtiloCurationBatchResult(
      added: (data['added'] as num?)?.toInt() ?? 0,
      skipped: (data['skipped'] as num?)?.toInt() ?? 0,
      total: (data['total'] as num?)?.toInt() ?? 0,
    );
  }

  Future<PtiloCurationBatchResult> batchRemoveCurationItems({
    required String folderId,
    required List<PtiloCurationItem> items,
  }) async {
    final data = await _invokeCurationMap('curation.items.batch_remove', {
      'folderId': folderId,
      'items': [
        for (final item in items)
          {'sourceId': item.sourceId, 'workId': item.workId},
      ],
    });
    return PtiloCurationBatchResult(
      removed: (data['removed'] as num?)?.toInt() ?? 0,
      total: (data['total'] as num?)?.toInt() ?? 0,
    );
  }

  Future<PtiloCurationBatchResult> moveCurationItems({
    required String fromFolderId,
    required String toFolderId,
    required List<PtiloCurationItem> items,
  }) async {
    final data = await _invokeCurationMap('curation.items.move', {
      'fromFolderId': fromFolderId,
      'toFolderId': toFolderId,
      'items': [
        for (final item in items)
          {'sourceId': item.sourceId, 'workId': item.workId},
      ],
    });
    return PtiloCurationBatchResult(
      moved: (data['moved'] as num?)?.toInt() ?? 0,
      deduped: (data['deduped'] as num?)?.toInt() ?? 0,
      total: (data['toTotal'] as num?)?.toInt() ?? 0,
    );
  }

  Future<void> reorderCurationItems({
    required String folderId,
    required List<({String sourceId, String workId})> orderedKeys,
  }) async {
    await _invokeCurationMap('curation.items.reorder', {
      'folderId': folderId,
      'items': [
        for (final k in orderedKeys)
          {'sourceId': k.sourceId, 'workId': k.workId},
      ],
    });
  }

  Future<List<String>> getWorkCurationMemberships({
    required String workId,
    String sourceId = 'pixiv',
  }) async {
    final data = await _invokeCurationMap('curation.work.memberships', {
      'sourceId': sourceId,
      'workId': workId,
    });
    final ids = data['folderIds'] as List<Object?>? ?? const [];
    return [
      for (final id in ids)
        if ('${id ?? ''}'.trim().isNotEmpty) '$id'.trim(),
    ];
  }
}
