part of 'ptilo_core_transport.dart';

bool _loopbackMatchesDownloadFilters(
  Map<String, Object?> row, {
  String? sourceFilter,
  Set<String>? taskIdsLower,
}) {
  final key = ((row['taskId'] ?? row['canonicalKey']) as String? ?? '')
      .trim()
      .toLowerCase();
  final src = (row['sourceId'] as String? ?? '').trim().toLowerCase();
  if (taskIdsLower != null) return taskIdsLower.contains(key);
  if (sourceFilter != null && sourceFilter.isNotEmpty) {
    return src == sourceFilter;
  }
  return true;
}

Set<String>? _loopbackTaskIdsFilter(Map<String, Object?> params) {
  final raw = params['taskIds'];
  if (raw is! List) return null;
  return {
    for (final v in raw)
      if ('$v'.trim().isNotEmpty) '$v'.trim().toLowerCase(),
  };
}

String? _loopbackSourceFilter(Map<String, Object?> params) {
  final raw = (params['sourceId'] as String?)?.trim().toLowerCase() ?? '';
  return raw.isEmpty ? null : raw;
}

void _loopbackArchiveDownloadTask(
  LoopbackPtiloTransport transport,
  Map<String, Object?> task, {
  int? clearedAt,
}) {
  final key = ((task['taskId'] ?? task['canonicalKey']) as String? ?? '').trim();
  if (key.isEmpty) return;
  final sourceId = (task['sourceId'] as String?) ?? 'pixiv';
  final isWebpage = sourceId.toLowerCase() == 'webpage';
  final nowMs = DateTime.now().millisecondsSinceEpoch;
  final existing = transport._downloadHistory[key];
  final dest = ((task['outputPath'] ?? task['destFilePath']) as String?) ?? '';
  final rawState = ((task['state'] ?? task['status']) as String?) ?? 'COMPLETED';
  final stateUpper = rawState.toUpperCase();
  final status = switch (stateUpper) {
    'COMPLETED' || 'SKIPPED' => 'completed',
    'FAILED' => 'failed',
    'CANCELLED' || 'CANCELED' => 'cancelled',
    _ => 'completed',
  };
  final rawReferer = task['mediaReferer'] as String?;
  final safeReferer = isWebpage
      ? null
      : ((rawReferer != null && rawReferer.trim().isNotEmpty)
            ? rawReferer.trim()
            : existing?['mediaReferer'] as String?);
  final prevTs = (existing?['firstDownloadedAt'] as num?)?.toInt() ?? 0;
  final incomingTs = (task['updatedAt'] as num?)?.toInt() ?? nowMs;
  final effectiveTs = incomingTs > 0 ? incomingTs : nowMs;
  transport._downloadHistory[key] = {
    'taskId': key,
    'canonicalKey': key,
    'sourceId': sourceId,
    'sourceDisplayName':
        ((task['sourceDisplayName'] as String?)?.isNotEmpty == true)
        ? task['sourceDisplayName']
        : (existing?['sourceDisplayName'] ?? sourceId),
    'nativeId': ((task['nativeId'] as String?)?.isNotEmpty == true)
        ? task['nativeId']
        : (existing?['nativeId'] ?? ''),
    'workId': (task['workId'] as num?)?.toInt() ?? 0,
    'title': ((task['title'] as String?)?.isNotEmpty == true)
        ? task['title']
        : (existing?['title'] ?? ''),
    'mediaUrl': ((task['mediaUrl'] as String?)?.isNotEmpty == true)
        ? task['mediaUrl']
        : (existing?['mediaUrl'] ?? ''),
    'mediaReferer': safeReferer,
    'destFilePath': dest.isNotEmpty ? dest : (existing?['destFilePath'] ?? ''),
    'outputPath': dest.isNotEmpty ? dest : (existing?['outputPath'] ?? ''),
    'lastState': stateUpper,
    'status': status,
    'downloadedBytes': (task['downloadedBytes'] as num?)?.toInt() ?? 0,
    'totalBytes': (task['totalBytes'] as num?)?.toInt() ?? 0,
    'errorMessage': stateUpper == 'COMPLETED' ? null : task['errorMessage'],
    'downloadCount': (existing?['downloadCount'] as num?)?.toInt() ?? 1,
    'firstDownloadedAt': prevTs > 0
        ? (prevTs < effectiveTs ? prevTs : effectiveTs)
        : effectiveTs,
    'lastDownloadedAt': effectiveTs,
    'clearedFromQueueAt': clearedAt ?? existing?['clearedFromQueueAt'],
  };
}

bool _loopbackFileExists(String path) {
  final trimmed = path.trim();
  if (trimmed.isEmpty) return false;
  if (trimmed.startsWith('content://')) return true;
  return File(trimmed).existsSync();
}

PtiloBridgeResponse _invokeLoopbackDeleteTask(
  LoopbackPtiloTransport transport,
  String id,
  Map<String, Object?> params,
) {
  final tid = (params['taskId'] as String?) ?? '';
  final nowMs = DateTime.now().millisecondsSinceEpoch;
  for (final task in transport._downloadTasks) {
    if (task['taskId'] == tid) {
      _loopbackArchiveDownloadTask(transport, task, clearedAt: nowMs);
    }
  }
  transport._downloadTasks.removeWhere((t) => t['taskId'] == tid);
  return PtiloBridgeResponse(
    id: id,
    ok: true,
    result: {
      'ok': true,
      'data': {'taskId': tid, 'deleted': true},
    },
  );
}

PtiloBridgeResponse _invokeLoopbackClearCompletedTasks(
  LoopbackPtiloTransport transport,
  String id,
  Map<String, Object?> params,
) {
  final sourceFilter = _loopbackSourceFilter(params);
  final taskIdsFilter = _loopbackTaskIdsFilter(params);
  final nowMs = DateTime.now().millisecondsSinceEpoch;
  final toRemove = <Map<String, Object?>>[
    for (final t in transport._downloadTasks)
      if (((t['status'] as String?) ?? '').toLowerCase() == 'completed' &&
          _loopbackMatchesDownloadFilters(
            t,
            sourceFilter: sourceFilter,
            taskIdsLower: taskIdsFilter,
          ))
        t,
  ];
  for (final t in toRemove) {
    _loopbackArchiveDownloadTask(transport, t, clearedAt: nowMs);
  }
  final removedKeys = {for (final t in toRemove) t['taskId']};
  transport._downloadTasks.removeWhere((t) => removedKeys.contains(t['taskId']));
  return PtiloBridgeResponse(
    id: id,
    ok: true,
    result: {
      'ok': true,
      'data': {'removedCount': toRemove.length},
    },
  );
}

PtiloBridgeResponse _invokeLoopbackListDownloadHistory(
  LoopbackPtiloTransport transport,
  String id,
  Map<String, Object?> params,
) {
  final sourceFilter = _loopbackSourceFilter(params);
  final stateFilter = (params['state'] as String?)?.trim().toLowerCase() ?? '';
  final query = (params['query'] as String?)?.trim().toLowerCase() ?? '';
  final fileStatus =
      (params['fileStatus'] as String?)?.trim().toLowerCase() ?? '';
  final limit = ((params['limit'] as num?)?.toInt() ?? 200).clamp(1, 1000);
  final offset = ((params['offset'] as num?)?.toInt() ?? 0).clamp(0, 1000000);

  final rows = transport._downloadHistory.values.toList()
    ..sort(
      (a, b) => ((b['lastDownloadedAt'] as num?)?.toInt() ?? 0).compareTo(
        (a['lastDownloadedAt'] as num?)?.toInt() ?? 0,
      ),
    );
  final matched = <Map<String, Object?>>[];
  var existingCount = 0;
  var missingCount = 0;
  for (final row in rows) {
    if (sourceFilter != null &&
        ((row['sourceId'] as String?) ?? '').toLowerCase() != sourceFilter) {
      continue;
    }
    if (stateFilter.isNotEmpty &&
        ((row['status'] as String?) ?? '').toLowerCase() != stateFilter) {
      continue;
    }
    if (query.isNotEmpty) {
      final hay = [
        row['title'],
        row['nativeId'],
        row['canonicalKey'],
        row['sourceDisplayName'],
        row['destFilePath'],
      ].whereType<String>().join(' ').toLowerCase();
      if (!hay.contains(query)) continue;
    }
    final exists = _loopbackFileExists((row['destFilePath'] as String?) ?? '');
    if (exists) {
      existingCount++;
    } else {
      missingCount++;
    }
    matched.add({...row, 'fileExists': exists});
  }
  final filtered = [
    for (final item in matched)
      if (fileStatus == 'exists'
          ? item['fileExists'] == true
          : (fileStatus == 'missing' ? item['fileExists'] != true : true))
        item,
  ];
  final page = filtered.skip(offset).take(limit).toList(growable: false);
  return PtiloBridgeResponse(
    id: id,
    ok: true,
    result: {
      'ok': true,
      'data': {
        'items': page,
        'totalCount': matched.length,
        'existingCount': existingCount,
        'missingCount': missingCount,
      },
    },
  );
}

PtiloBridgeResponse _invokeLoopbackDeleteDownloadHistory(
  LoopbackPtiloTransport transport,
  String id,
  Map<String, Object?> params,
) {
  final tid = ((params['taskId'] ?? params['canonicalKey']) as String?) ?? '';
  final deleted = transport._downloadHistory.remove(tid) != null;
  return PtiloBridgeResponse(
    id: id,
    ok: true,
    result: {
      'ok': true,
      'data': {'taskId': tid, 'deleted': deleted},
    },
  );
}

PtiloBridgeResponse _invokeLoopbackClearDownloadHistory(
  LoopbackPtiloTransport transport,
  String id,
  Map<String, Object?> params,
) {
  final sourceFilter = _loopbackSourceFilter(params);
  final taskIdsFilter = _loopbackTaskIdsFilter(params);
  final keysToDelete = [
    for (final entry in transport._downloadHistory.entries)
      if (_loopbackMatchesDownloadFilters(
        entry.value,
        sourceFilter: sourceFilter,
        taskIdsLower: taskIdsFilter,
      ))
        entry.key,
  ];
  for (final k in keysToDelete) {
    transport._downloadHistory.remove(k);
  }
  return PtiloBridgeResponse(
    id: id,
    ok: true,
    result: {
      'ok': true,
      'data': {'removedCount': keysToDelete.length},
    },
  );
}
