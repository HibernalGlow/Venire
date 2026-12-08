part of 'ptilo_core_client.dart';

mixin _PtiloCoreClientDownloads {
  PtiloCoreTransport get transport;
  void _ensureOk(PtiloBridgeResponse response);
  void _ensureEnvelopeOk(PtiloBridgeResponse response);
  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response);

  Future<void> downloadIllustration(int illustId, {String? outputDir}) async {
    final resp = await transport.invoke('download.illust', {
      'illustId': illustId,
      if (outputDir != null) 'outputDir': outputDir,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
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
        if (paths.any((path) => path != null) || pageUrls.length != 1)
          return paths;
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
          taskId: (m['taskId'] as String?) ?? '',
          title: (m['title'] as String?) ?? '',
          workId: (m['workId'] as num?)?.toInt() ?? 0,
          status: ((m['state'] ?? m['status']) as String? ?? 'pending')
              .toLowerCase(),
          outputPath: (m['destFilePath'] as String?) ?? '',
          progress: _calcProgress(
            (m['downloadedBytes'] as num?)?.toDouble() ?? 0,
            (m['totalBytes'] as num?)?.toDouble() ?? 0,
            (m['state'] as String?) ?? '',
          ),
          totalBytes: (m['totalBytes'] as num?)?.toInt() ?? 0,
        ),
    ];
  }

  Future<void> cancelDownloadTask(String taskId) async {
    final resp = await transport.invoke('tasks.cancel', {'taskId': taskId});
    _ensureOk(resp);
  }

  static double _calcProgress(double done, double total, String state) {
    if (state.toLowerCase() == 'completed') return 1.0;
    if (total <= 0) return 0.0;
    return (done / total).clamp(0.0, 1.0);
  }
}
