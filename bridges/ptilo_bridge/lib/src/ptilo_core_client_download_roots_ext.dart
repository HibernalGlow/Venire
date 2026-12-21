import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';
import 'ptilo_download_roots_models.dart';

extension PtiloCoreClientDownloadRootsExt on PtiloCoreClient {
  Future<FreyaDownloadRootsSnapshot> getDownloadRootsSnapshot() async {
    final data = await _invokeDownloadRoots('download.roots.get');
    return FreyaDownloadRootsSnapshot.fromJson(data);
  }

  Future<FreyaDownloadRootsSnapshot> registerDownloadRoot({
    required String rootId,
    required String location,
    String? label,
    FreyaDownloadRootKind kind = FreyaDownloadRootKind.fsPath,
    String? treeUri,
    bool permissionOk = true,
    bool setActive = true,
  }) async {
    final data = await _invokeDownloadRoots('download.roots.register', {
      'rootId': rootId,
      'location': location,
      if (label != null && label.trim().isNotEmpty) 'label': label.trim(),
      'kind': kind.wireValue,
      if (treeUri != null && treeUri.trim().isNotEmpty)
        'treeUri': treeUri.trim(),
      'permissionOk': permissionOk,
      'setActive': setActive,
    });
    return FreyaDownloadRootsSnapshot.fromJson(data);
  }

  Future<FreyaDownloadRootsSnapshot> setActiveDownloadRoot(
    String rootId,
  ) async {
    final data = await _invokeDownloadRoots('download.roots.set_active', {
      'rootId': rootId,
    });
    return FreyaDownloadRootsSnapshot.fromJson(data);
  }

  Future<FreyaDownloadRootsSnapshot> setDownloadDeliveryMode(
    FreyaDownloadDeliveryMode mode,
  ) async {
    final data = await _invokeDownloadRoots(
      'download.roots.set_delivery_mode',
      {'mode': mode.wireValue},
    );
    return FreyaDownloadRootsSnapshot.fromJson(data);
  }

  Future<FreyaDownloadRootsSnapshot> setAndroidUnifiedDownloads(
    bool unified,
  ) async {
    final data = await _invokeDownloadRoots(
      'download.roots.set_android_unified',
      {'unified': unified},
    );
    return FreyaDownloadRootsSnapshot.fromJson(data);
  }

  Future<FreyaDownloadRootsSnapshot> updateDownloadRootHealth({
    required String rootId,
    required bool permissionOk,
    int? fileCount,
  }) async {
    final data = await _invokeDownloadRoots('download.roots.update_health', {
      'rootId': rootId,
      'permissionOk': permissionOk,
      if (fileCount != null) 'fileCount': fileCount,
    });
    return FreyaDownloadRootsSnapshot.fromJson(data);
  }

  Future<FreyaMigrationPlan> planDownloadMigration({
    required String targetRootId,
    String? sourceRootId,
    String? sourceDir,
    bool deleteSourceAfterVerify = false,
    bool resumeFromCheckpoint = true,
  }) async {
    final data = await _invokeDownloadRoots('download.migration.plan', {
      'targetRootId': targetRootId,
      if (sourceRootId != null && sourceRootId.trim().isNotEmpty)
        'sourceRootId': sourceRootId.trim(),
      if (sourceDir != null && sourceDir.trim().isNotEmpty)
        'sourceDir': sourceDir.trim(),
      'deleteSourceAfterVerify': deleteSourceAfterVerify,
      'resumeFromCheckpoint': resumeFromCheckpoint,
    });
    final plan = (data['plan'] as Map?)?.cast<String, Object?>() ?? const {};
    return FreyaMigrationPlan.fromJson(plan);
  }

  Future<FreyaMigrationReport> executeDownloadMigration({
    required String targetRootId,
    String? sourceRootId,
    String? sourceDir,
    bool deleteSourceAfterVerify = false,
    bool resumeFromCheckpoint = true,
  }) async {
    final data = await _invokeDownloadRoots('download.migration.execute', {
      'targetRootId': targetRootId,
      if (sourceRootId != null && sourceRootId.trim().isNotEmpty)
        'sourceRootId': sourceRootId.trim(),
      if (sourceDir != null && sourceDir.trim().isNotEmpty)
        'sourceDir': sourceDir.trim(),
      'deleteSourceAfterVerify': deleteSourceAfterVerify,
      'resumeFromCheckpoint': resumeFromCheckpoint,
    });
    final report =
        (data['report'] as Map?)?.cast<String, Object?>() ?? const {};
    return FreyaMigrationReport.fromJson(report);
  }

  Future<List<FreyaNomediaEntry>> listNomediaEntries() async {
    final data = await _invokeDownloadRoots('download.nomedia.list');
    final raw = data['entries'] as List<Object?>? ?? const [];
    return [
      for (final item in raw.whereType<Map>())
        FreyaNomediaEntry.fromJson(item.cast<String, Object?>()),
    ];
  }

  Future<FreyaNomediaMutationResult> setDirectoryNomedia({
    required String path,
    required bool hidden,
    bool force = false,
  }) async {
    final data = await _invokeDownloadRoots('download.nomedia.set', {
      'path': path,
      'hidden': hidden,
      'force': force,
    });
    final result =
        (data['result'] as Map?)?.cast<String, Object?>() ?? const {};
    return FreyaNomediaMutationResult.fromJson(result);
  }

  Future<Map<String, Object?>> _invokeDownloadRoots(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    if (!resp.ok) {
      throw resp.error ??
          PtiloBridgeError(code: 'BRIDGE_ERROR', message: '$method failed');
    }
    final env = resp.result;
    if (env is Map) {
      if (env['ok'] == false) {
        final msg = (env['error'] as String?) ?? '$method failed';
        throw PtiloBridgeError(code: 'RPC_ERROR', message: msg);
      }
      final data = env['data'];
      if (data is Map) {
        return data.cast<String, Object?>();
      }
      return env.cast<String, Object?>();
    }
    return const {};
  }
}
