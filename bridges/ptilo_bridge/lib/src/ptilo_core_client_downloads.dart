part of 'ptilo_core_client.dart';

mixin _PtiloCoreClientDownloads {
  PtiloCoreTransport get transport;
  void _ensureOk(PtiloBridgeResponse response);
  void _ensureEnvelopeOk(PtiloBridgeResponse response);
  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response);

  Future<Map<String, Object?>> downloadIllustration(
    int illustId, {
    String? outputDir,
    String? relativePath,
    String? title,
    String size = 'original',
    bool? writeTagsToImageExif,
    bool? autoExportIllustCaption,
  }) async {
    final resp = await transport.invoke('download.illust', {
      'illustId': illustId,
      if (outputDir != null && outputDir.trim().isNotEmpty)
        'outputDir': outputDir.trim(),
      if (relativePath != null && relativePath.trim().isNotEmpty)
        'relativePath': relativePath.trim(),
      if (title != null && title.trim().isNotEmpty) 'title': title.trim(),
      if (size.isNotEmpty) 'size': size,
      if (writeTagsToImageExif != null)
        'writeTagsToImageExif': writeTagsToImageExif,
      if (autoExportIllustCaption != null)
        'autoExportIllustCaption': autoExportIllustCaption,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
    return _unwrapDataMap(resp);
  }

  Future<Map<String, Object?>> downloadNovel(
    int novelId, {
    String? outputDir,
    String? destPath,
    String? relativePath,
    String? title,
    String? authorName,
    List<String> tags = const [],
  }) async {
    final response = await transport.invoke('download.novel', {
      'novelId': novelId,
      if (destPath != null && destPath.trim().isNotEmpty)
        'destPath': destPath.trim(),
      if (outputDir != null && outputDir.trim().isNotEmpty)
        'outputDir': outputDir.trim(),
      if (relativePath != null && relativePath.trim().isNotEmpty)
        'relativePath': relativePath.trim(),
      if (title != null) 'title': title,
      if (authorName != null) 'authorName': authorName,
      'tags': tags,
    });
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    return _unwrapDataMap(response);
  }

  Future<Map<String, Object?>?> getSharedWorkMetadata({
    required String source,
    required String workId,
  }) async {
    try {
      final resp = await transport.invoke('download.get_work_metadata', {
        'source': source,
        'workId': workId,
      });
      _ensureOk(resp);
      return _unwrapDataMap(resp);
    } catch (_) {
      return null;
    }
  }

  Future<String?> findDownloadedExternalVideo({
    required String source,
    required String workId,
    required String mediaUrl,
  }) async {
    final result = await getSharedWorkMetadata(source: source, workId: workId);
    final assets = result?['assets'];
    if (assets is! List) return null;
    String? fallbackVideoPath;
    for (final asset in assets.whereType<Map>()) {
      final path = asset['path'];
      if (asset['kind'] != 'video' || path is! String || path.isEmpty) {
        continue;
      }
      if (asset['sourceUrl'] == mediaUrl) {
        return path;
      }
      fallbackVideoPath ??= path;
    }
    return fallbackVideoPath;
  }

  /// Resolves an already-downloaded local file for an external work's page or
  /// attachment from Freya's shared asset index.
  Future<String?> findDownloadedExternalAsset({
    required String source,
    required String workId,
    String? mediaUrl,
    String? slot,
    String? kind,
  }) async {
    final result = await getSharedWorkMetadata(source: source, workId: workId);
    final assets = result?['assets'];
    if (assets is! List) return null;
    final cleanUrl = mediaUrl?.trim() ?? '';
    final cleanSlot = slot?.trim() ?? '';
    final cleanKind = kind?.trim() ?? '';
    if (cleanUrl.isNotEmpty) {
      for (final asset in assets.whereType<Map>()) {
        final path = asset['path'];
        if (path is String &&
            path.isNotEmpty &&
            asset['sourceUrl'] == cleanUrl) {
          return path;
        }
      }
    }
    if (cleanSlot.isNotEmpty) {
      for (final asset in assets.whereType<Map>()) {
        final path = asset['path'];
        if (path is String && path.isNotEmpty && asset['slot'] == cleanSlot) {
          return path;
        }
      }
    }
    if (cleanKind.isNotEmpty) {
      for (final asset in assets.whereType<Map>()) {
        final path = asset['path'];
        if (path is String && path.isNotEmpty && asset['kind'] == cleanKind) {
          return path;
        }
      }
    }
    return null;
  }

  Future<bool> saveSharedWorkMetadata({
    required String source,
    required String workId,
    required Map<String, Object?> metadata,
  }) async {
    try {
      final resp = await transport.invoke('download.save_work_metadata', {
        'source': source,
        'workId': workId,
        'metadata': metadata,
      });
      _ensureOk(resp);
      return _unwrapDataMap(resp)['saved'] == true;
    } catch (_) {
      return false;
    }
  }

  Future<String> getDefaultDownloadDir() async {
    try {
      final resp = await transport.invoke('download.default_dir');
      _ensureOk(resp);
      final data = _unwrapDataMap(resp);
      final path = (data['path'] as String?)?.trim() ?? '';
      if (path.isNotEmpty) return path;
    } catch (_) {}
    final home = Platform.environment['HOME'] ?? '';
    if (home.isNotEmpty) {
      return '$home/.freya/projects/ptilo/downloads';
    }
    return '';
  }

  /// Returns paths aligned with the original URL list, not a guessed page
  /// ordering from directory contents. Older daemons only expose their first
  /// output, so reuse that record only for a single-page work.
  Future<List<String?>> findDownloadedIllustrationPages(
    int illustId,
    List<String> pageUrls,
  ) async {
    try {
      final resp = await transport.invoke('download.local_pages', {
        'illustId': illustId,
        'pageUrls': pageUrls,
      });
      _ensureOk(resp);
      final raw = _unwrapDataMap(resp)['pages'];
      if (raw is List && raw.length == pageUrls.length) {
        final paths = raw
            .map((value) => value is String ? value : null)
            .toList();
        if (paths.any((path) => path != null) || pageUrls.length != 1) {
          return paths;
        }
      }
    } catch (_) {
      // Legacy daemons do not implement this lookup.
    }
    final paths = List<String?>.filled(pageUrls.length, null);
    if (pageUrls.length == 1) {
      for (final task in await listDownloadTasks()) {
        if (task.workId == illustId &&
            task.status == 'completed' &&
            task.outputPath.isNotEmpty) {
          paths[0] = task.outputPath;
          break;
        }
      }
    }
    return paths;
  }

  Future<String?> findSharedAsset({
    required String source,
    required String workId,
    required String slot,
    List<String> preferredFormats = const [],
  }) async {
    try {
      final resp = await transport.invoke('download.find_shared_asset', {
        'source': source,
        'workId': workId,
        'slot': slot,
        if (preferredFormats.isNotEmpty) 'preferredFormats': preferredFormats,
      });
      _ensureOk(resp);
      final raw = _unwrapDataMap(resp)['path'];
      return raw is String && raw.trim().isNotEmpty ? raw.trim() : null;
    } catch (_) {
      return null;
    }
  }

  Future<bool> registerSharedAsset({
    required String source,
    required String workId,
    required String slot,
    required String path,
    String? variant,
    String? kind,
    String? format,
    String? sourceUrl,
  }) async {
    try {
      final resp = await transport.invoke('download.register_shared_asset', {
        'source': source,
        'workId': workId,
        'slot': slot,
        'path': path,
        if (variant != null) 'variant': variant,
        if (kind != null) 'kind': kind,
        if (format != null) 'format': format,
        if (sourceUrl != null) 'sourceUrl': sourceUrl,
      });
      _ensureOk(resp);
      return _unwrapDataMap(resp)['registered'] == true;
    } catch (_) {
      return false;
    }
  }

  Future<List<PtiloDownloadTaskSummary>> listDownloadTasks() async {
    final resp = await transport.invoke('tasks.list');
    _ensureOk(resp);
    final env = resp.result as Map<String, Object?>?;
    final data = env?['data'];
    final rawList = switch (data) {
      List<Object?> list => list,
      Map<String, Object?> map => map['items'] as List<Object?>? ?? const [],
      _ => const <Object?>[],
    };
    return [
      for (final m in rawList.whereType<Map<String, Object?>>())
        PtiloDownloadTaskSummary(
          taskId: ((m['taskId'] ?? m['canonicalKey']) as String?) ?? '',
          title: (m['title'] as String?) ?? '',
          workId:
              (m['workId'] as num?)?.toInt() ??
              int.tryParse((m['nativeId'] as String?) ?? '') ??
              0,
          status: _normalizeStatus(
            ((m['status'] ?? m['state']) as String?) ?? 'queued',
          ),
          outputPath: ((m['outputPath'] ?? m['destFilePath']) as String?) ?? '',
          progress:
              (m['progress'] as num?)?.toDouble() ??
              _calcProgress(
                (m['downloadedBytes'] as num?)?.toDouble() ?? 0,
                (m['totalBytes'] as num?)?.toDouble() ?? 0,
                ((m['status'] ?? m['state']) as String?) ?? '',
              ),
          totalBytes: (m['totalBytes'] as num?)?.toInt() ?? 0,
          downloadedBytes: (m['downloadedBytes'] as num?)?.toInt() ?? 0,
          sourceId: (m['sourceId'] as String?) ?? 'pixiv',
          sourceDisplayName: (m['sourceDisplayName'] as String?) ?? '',
          nativeId: (m['nativeId'] as String?) ?? '',
          mediaUrl: (m['mediaUrl'] as String?) ?? '',
          errorMessage: m['errorMessage'] as String?,
          downloadedBy: (m['downloadedBy'] as String?) ?? '',
          tags: (m['tags'] as List<Object?>? ?? const [])
              .whereType<String>()
              .map((s) => s.trim())
              .where((s) => s.isNotEmpty)
              .toList(growable: false),
          createdAt: (m['createdAt'] as num?)?.toInt() ?? 0,
          updatedAt: (m['updatedAt'] as num?)?.toInt() ?? 0,
        ),
    ];
  }

  Future<void> cancelDownloadTask(String taskId) async {
    final resp = await transport.invoke('tasks.cancel', {'taskId': taskId});
    _ensureOk(resp);
  }

  Future<void> pauseDownloadTask(String taskId) async {
    final resp = await transport.invoke('tasks.pause', {'taskId': taskId});
    _ensureOk(resp);
  }

  Future<void> resumeDownloadTask(String taskId) async {
    final resp = await transport.invoke('tasks.resume', {'taskId': taskId});
    _ensureOk(resp);
  }

  Future<void> retryDownloadTask(String taskId) async {
    final resp = await transport.invoke('tasks.retry', {'taskId': taskId});
    _ensureOk(resp);
  }

  Future<int> retryAllFailedDownloadTasks() async {
    final resp = await transport.invoke('tasks.retry_all');
    _ensureOk(resp);
    return (_unwrapDataMap(resp)['retriedCount'] as num?)?.toInt() ?? 0;
  }

  Future<void> deleteDownloadTask(String taskId) async {
    final resp = await transport.invoke('tasks.delete', {'taskId': taskId});
    _ensureOk(resp);
  }

  Future<int> clearCompletedDownloadTasks({
    String? sourceId,
    List<String>? taskIds,
  }) async {
    final resp = await transport.invoke('tasks.clear_completed', {
      if (sourceId != null && sourceId.trim().isNotEmpty)
        'sourceId': sourceId.trim(),
      if (taskIds != null) 'taskIds': taskIds,
    });
    _ensureOk(resp);
    return (_unwrapDataMap(resp)['removedCount'] as num?)?.toInt() ?? 0;
  }

  Future<PtiloDownloadHistoryPage> listDownloadHistory({
    String? sourceId,
    String? query,
    String? state,
    String? fileStatus,
    int limit = 200,
    int offset = 0,
  }) async {
    final resp = await transport.invoke('tasks.history.list', {
      if (sourceId != null && sourceId.trim().isNotEmpty)
        'sourceId': sourceId.trim(),
      if (query != null && query.trim().isNotEmpty) 'query': query.trim(),
      if (state != null && state.trim().isNotEmpty) 'state': state.trim(),
      if (fileStatus != null && fileStatus.trim().isNotEmpty)
        'fileStatus': fileStatus.trim(),
      'limit': limit,
      'offset': offset,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final rawItems = data['items'] as List<Object?>? ?? const [];
    final items = <PtiloDownloadHistoryItem>[
      for (final m in rawItems.whereType<Map<Object?, Object?>>())
        PtiloDownloadHistoryItem(
          taskId: ((m['taskId'] ?? m['canonicalKey']) as String?) ?? '',
          canonicalKey: ((m['canonicalKey'] ?? m['taskId']) as String?) ?? '',
          sourceId: (m['sourceId'] as String?) ?? 'pixiv',
          sourceDisplayName: (m['sourceDisplayName'] as String?) ?? '',
          nativeId: (m['nativeId'] as String?) ?? '',
          workId:
              (m['workId'] as num?)?.toInt() ??
              int.tryParse((m['nativeId'] as String?) ?? '') ??
              0,
          title: (m['title'] as String?) ?? '',
          mediaUrl: (m['mediaUrl'] as String?) ?? '',
          mediaReferer: m['mediaReferer'] as String?,
          destFilePath: ((m['destFilePath'] ?? m['outputPath']) as String?) ?? '',
          lastState: (m['lastState'] as String?) ?? 'COMPLETED',
          status: _normalizeStatus(
            ((m['status'] ?? m['lastState']) as String?) ?? 'completed',
          ),
          downloadedBytes: (m['downloadedBytes'] as num?)?.toInt() ?? 0,
          totalBytes: (m['totalBytes'] as num?)?.toInt() ?? 0,
          errorMessage: m['errorMessage'] as String?,
          downloadCount: (m['downloadCount'] as num?)?.toInt() ?? 1,
          firstDownloadedAt: (m['firstDownloadedAt'] as num?)?.toInt() ?? 0,
          lastDownloadedAt: (m['lastDownloadedAt'] as num?)?.toInt() ?? 0,
          clearedFromQueueAt: (m['clearedFromQueueAt'] as num?)?.toInt(),
          fileExists: m['fileExists'] == true,
        ),
    ];
    return PtiloDownloadHistoryPage(
      items: items,
      totalCount: (data['totalCount'] as num?)?.toInt() ?? items.length,
      existingCount: (data['existingCount'] as num?)?.toInt() ?? 0,
      missingCount: (data['missingCount'] as num?)?.toInt() ?? 0,
    );
  }

  Future<bool> deleteDownloadHistoryEntry(String taskId) async {
    final resp = await transport.invoke('tasks.history.delete', {
      'taskId': taskId,
    });
    _ensureOk(resp);
    return _unwrapDataMap(resp)['deleted'] == true;
  }

  Future<int> clearDownloadHistory({
    String? sourceId,
    List<String>? taskIds,
  }) async {
    final resp = await transport.invoke('tasks.history.clear', {
      if (sourceId != null && sourceId.trim().isNotEmpty)
        'sourceId': sourceId.trim(),
      if (taskIds != null) 'taskIds': taskIds,
    });
    _ensureOk(resp);
    return (_unwrapDataMap(resp)['removedCount'] as num?)?.toInt() ?? 0;
  }

  Future<Map<String, Object?>> enqueueAndExecuteExternalDownload({
    required String sourceId,
    required String nativeId,
    required String title,
    required String mediaUrl,
    String? canonicalKeyOverride,
    String? slot,
    String? sourceDisplayName,
    String? rootDir,
    String? destFilePath,
    String? ext,
    bool videoAttachment = false,
    bool fileAttachment = false,
    bool forceRedownload = false,
    Map<String, String> headers = const {},
    Map<String, String> mediaHeaders = const {},
    String? existingCachePath,
  }) async {
    String? publicReferer;
    for (final entry in mediaHeaders.entries) {
      final uri = Uri.tryParse(entry.value);
      if (entry.key.toLowerCase() != 'referer' ||
          publicReferer != null ||
          uri == null ||
          !const {'http', 'https'}.contains(uri.scheme) ||
          uri.host.isEmpty ||
          uri.userInfo.isNotEmpty ||
          uri.hasQuery ||
          uri.hasFragment ||
          (uri.path.isNotEmpty && uri.path != '/') ||
          entry.value.contains(RegExp(r'[\s\\%]'))) {
        throw const PtiloBridgeError(
          code: 'INVALID_ARGUMENT',
          message: 'Expected a public site origin as media Referer',
        );
      }
      publicReferer = '${uri.origin}/';
    }
    var canonicalKey =
        canonicalKeyOverride != null && canonicalKeyOverride.trim().isNotEmpty
        ? canonicalKeyOverride.trim()
        : '$sourceId:$nativeId';
    if (videoAttachment) {
      final cached = await findDownloadedExternalVideo(
        source: sourceId,
        workId: nativeId,
        mediaUrl: mediaUrl,
      );
      if (cached != null &&
          (!forceRedownload || File(cached).existsSync())) {
        return {'destFilePath': cached, 'state': 'COMPLETED'};
      }
    }
    final enq = await transport.invoke('booru_download.enqueue', {
      'canonicalKey': canonicalKey,
      'sourceId': sourceId,
      'nativeId': nativeId,
      'sourceDisplayName': sourceDisplayName ?? sourceId,
      'title': title,
      'mediaUrl': mediaUrl,
      if (publicReferer != null) 'mediaHeaders': {'Referer': publicReferer},
      if (videoAttachment) 'videoAttachment': true,
      if (fileAttachment) 'fileAttachment': true,
      if (forceRedownload) 'forceRedownload': true,
      if (rootDir != null && rootDir.trim().isNotEmpty) 'rootDir': rootDir,
      if (destFilePath != null && destFilePath.trim().isNotEmpty)
        'destFilePath': destFilePath,
      if (ext != null && ext.trim().isNotEmpty) 'ext': ext,
    });
    _ensureOk(enq);
    final taskMap = _unwrapDataMap(enq)['task'];
    if (taskMap is Map && taskMap['canonicalKey'] is String) {
      canonicalKey = taskMap['canonicalKey'] as String;
    }
    final requestHeaders = {
      for (final entry in headers.entries) entry.key.toLowerCase(): entry.value,
      if (publicReferer != null) 'referer': publicReferer,
    };
    final resolvedDest = taskMap is Map
        ? ((taskMap['destFilePath'] as String?) ?? destFilePath ?? '')
        : (destFilePath ?? '');
    if (resolvedDest.isEmpty) {
      throw const PtiloBridgeError(
        code: 'INVALID_ARGUMENT',
        message: '未能解析外部下载目标路径',
      );
    }
    if (fileAttachment &&
        !canonicalKey.startsWith('$sourceId:$nativeId:file-')) {
      throw const PtiloBridgeError(
        code: 'UNSUPPORTED',
        message: 'File attachment tasks require an updated backend.',
      );
    }
    if (videoAttachment &&
        !canonicalKey.startsWith('$sourceId:$nativeId:video-')) {
      throw const PtiloBridgeError(
        code: 'UNSUPPORTED',
        message: 'The download backend does not support video attachments.',
      );
    }
    final exec = await transport.invoke('booru_download.execute_one', {
      'canonicalKey': canonicalKey,
      'sourceId': sourceId,
      'workId': nativeId,
      'mediaUrl': mediaUrl,
      'destFilePath': resolvedDest,
      if (slot != null && slot.trim().isNotEmpty) 'slot': slot.trim(),
      if (requestHeaders['referer'] case final referer?) 'referer': referer,
      if (requestHeaders['cookie'] case final cookie?) 'cookieHeader': cookie,
      if (requestHeaders['user-agent'] case final ua?) 'userAgent': ua,
      if (existingCachePath != null && existingCachePath.trim().isNotEmpty)
        'existingCachePath': existingCachePath.trim(),
    });
    _ensureOk(exec);
    _ensureEnvelopeOk(exec);
    return _unwrapDataMap(exec);
  }

  static String _normalizeStatus(String raw) {
    return switch (raw.trim().toLowerCase()) {
      'running' || 'downloading' => 'downloading',
      'completed' || 'skipped' => 'completed',
      'failed' => 'failed',
      'paused' => 'paused',
      'cancelled' || 'canceled' => 'cancelled',
      _ => 'queued',
    };
  }

  static double _calcProgress(double done, double total, String state) {
    if (state.toLowerCase() == 'completed') return 1.0;
    if (total <= 0) return 0.0;
    return (done / total).clamp(0.0, 1.0);
  }
}
