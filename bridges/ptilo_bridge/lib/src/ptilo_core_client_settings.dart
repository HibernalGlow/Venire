part of 'ptilo_core_client.dart';

mixin _PtiloCoreClientSettings {
  PtiloCoreTransport get transport;
  void _ensureOk(PtiloBridgeResponse response);
  void _ensureEnvelopeOk(PtiloBridgeResponse response);
  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response);

  /// 读单个配置项。key 取值见后端 SettingsKeyAccess（如 `ui.theme`、`download.concurrent`）。
  Future<String?> getSetting(String key) async {
    final resp = await transport.invoke('settings.get', {'key': key});
    try {
      _checkSettingsResponse(resp);
    } on PtiloBridgeError catch (e) {
      if (e.code == 'NOT_FOUND') return null;
      rethrow;
    }
    final data = _unwrapDataMap(resp);
    return data['value'] as String?;
  }

  /// 写单个配置项。后端返回 NOT_FOUND / INVALID_ARGUMENT 时抛错，由调用方决定是否回滚 UI。
  Future<void> setSetting(String key, String value) async {
    final resp = await transport.invoke('settings.set', {
      'key': key,
      'value': value,
    });
    _checkSettingsResponse(resp);
  }

  /// 导出为 Shaft 兼容 JSON（含桌面段，不含账号凭据）。
  Future<String> exportSettingsJson() async {
    final resp = await transport.invoke('settings.export');
    _checkSettingsResponse(resp);
    return _unwrapDataMap(resp)['json'] as String? ?? '{}';
  }

  /// 从 Shaft 兼容 JSON 导入。返回后端统计（保留未知字段数 / 剔除敏感键数 / 恢复账号数）。
  Future<Map<String, Object?>> importSettingsJson(String rawJson) async {
    final resp = await transport.invoke('settings.import', {'json': rawJson});
    _checkSettingsResponse(resp);
    return _unwrapDataMap(resp);
  }

  /// 记录一次本机设置修改活动（不参与云同步或备份导入导出，ADR-0029）。
  Future<int> recordSettingActivity({String? key, List<String>? keys}) async {
    final resp = await transport.invoke('settings.activity.record', {
      if (key != null && key.isNotEmpty) 'key': key,
      if (keys != null && keys.isNotEmpty) 'keys': keys,
    });
    _checkSettingsResponse(resp);
    final data = _unwrapDataMap(resp);
    return (data['recorded'] as num?)?.toInt() ?? 0;
  }

  /// 查询本机「最近更新」(`recent`) 或「最常使用」(`frequent`) 的设置条目排序（ADR-0029）。
  Future<List<({String id, int editCount, int lastEditedAt, double score})>>
  fetchTopSettingsActivity({
    required String mode,
    int limit = 6,
    List<({String id, List<String> keys})>? entries,
  }) async {
    final resp = await transport.invoke('settings.activity.top', {
      'mode': mode,
      'limit': limit,
      if (entries != null)
        'entries': [
          for (final e in entries) {'id': e.id, 'keys': e.keys},
        ],
    });
    _checkSettingsResponse(resp);
    final data = _unwrapDataMap(resp);
    final rawItems = data['items'];
    if (rawItems is! List) return const [];
    return [
      for (final raw in rawItems)
        if (raw is Map)
          (
            id: '${raw['id'] ?? ''}',
            editCount: (raw['editCount'] as num?)?.toInt() ?? 0,
            lastEditedAt: (raw['lastEditedAt'] as num?)?.toInt() ?? 0,
            score: (raw['score'] as num?)?.toDouble() ?? 0.0,
          ),
    ];
  }

  void _checkSettingsResponse(PtiloBridgeResponse response) {
    // The Kotlin daemon can successfully dispatch an RPC whose settings
    // operation failed. Validate its inner envelope as well as the transport.
    _ensureOk(response);
    _ensureEnvelopeOk(response);
  }

  // ── Cloud Sync & ZIP Backup（纯血 Kotlin PtiloSyncCoordinator：WebDAV / GitHub / ZIP）──

  Future<Map<String, Object?>> getSyncStatus() async {
    final resp = await transport.invoke('sync.status');
    _ensureOk(resp);
    return _unwrapDataMap(resp);
  }

  Future<Map<String, Object?>> saveSyncConfig(
    Map<String, Object?> config,
  ) async {
    final resp = await transport.invoke('sync.config.save', config);
    _ensureOk(resp);
    return _unwrapDataMap(resp);
  }

  Future<({bool ok, String message})> testSyncConnection({
    Map<String, Object?>? draft,
    String? githubToken,
  }) async {
    final resp = await transport.invoke('sync.test', {
      if (draft != null) 'draft': draft,
      if (githubToken != null) 'githubToken': githubToken,
    });
    if (!resp.ok && resp.error?.code == 'SYNC_FAILED') {
      return (ok: false, message: resp.error!.message);
    }
    _ensureOk(resp);
    final env = resp.result as Map<String, Object?>? ?? const {};
    final data = env['data'] as Map<String, Object?>? ?? const {};
    return (
      ok: (data['ok'] as bool?) ?? (env['ok'] as bool?) ?? false,
      message: (data['message'] as String?) ?? '连接测试完成',
    );
  }

  Future<
    ({
      bool ok,
      String direction,
      String message,
      int lastTimestamp,
      String lastSummary,
      bool localDirtyDuringSync,
      List<({String key, String previous, String applied})> overwrittenSettings,
    })
  >
  runCloudSyncNow({String? conflictPolicy, String? githubToken}) async {
    final resp = await transport.invoke('sync.now', {
      if (githubToken != null) 'githubToken': githubToken,
      if (conflictPolicy != null) 'conflictPolicy': conflictPolicy,
    });
    if (!resp.ok && resp.error?.code == 'SYNC_FAILED') {
      return (
        ok: false,
        direction: 'ERROR',
        message: resp.error!.message,
        lastTimestamp: 0,
        lastSummary: resp.error!.message,
        localDirtyDuringSync: false,
        overwrittenSettings:
            const <({String key, String previous, String applied})>[],
      );
    }
    _ensureOk(resp);
    final env = resp.result as Map<String, Object?>? ?? const {};
    final data = env['data'] as Map<String, Object?>? ?? const {};
    return (
      ok: (data['ok'] as bool?) ?? (env['ok'] as bool?) ?? false,
      direction: (data['direction'] as String?) ?? 'NO_OP',
      message: (data['message'] as String?) ?? '同步完成',
      lastTimestamp: (data['lastTimestamp'] as num?)?.toInt() ?? 0,
      lastSummary: (data['lastSummary'] as String?) ?? '',
      localDirtyDuringSync: (data['localDirtyDuringSync'] as bool?) ?? false,
      overwrittenSettings: [
        for (final raw in (data['overwrittenSettings'] as List?) ?? const [])
          if (raw is Map)
            (
              key: '${raw['key'] ?? ''}',
              previous: '${raw['previous'] ?? ''}',
              applied: '${raw['applied'] ?? ''}',
            ),
      ],
    );
  }

  Future<({bool ok, String fullName, String message})> createGithubSyncRepo(
    String repoName, {
    String? githubToken,
  }) async {
    final resp = await transport.invoke('sync.github.create_repo', {
      'repoName': repoName,
      if (githubToken != null) 'githubToken': githubToken,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    return (
      ok: true,
      fullName: (data['fullName'] as String?) ?? '',
      message: (data['message'] as String?) ?? '已创建私有仓库',
    );
  }

  Future<({String path, int sizeBytes, int widgetBoardCount})> exportBackupZip({
    String? destPath,
  }) async {
    final resp = await transport.invoke('sync.export_zip', {
      if (destPath != null && destPath.isNotEmpty) 'destPath': destPath,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    return (
      path: (data['path'] as String?) ?? '',
      sizeBytes: (data['sizeBytes'] as num?)?.toInt() ?? 0,
      widgetBoardCount: (data['widgetBoardCount'] as num?)?.toInt() ?? 0,
    );
  }

  Future<({String message, int widgetBoardCount})> importBackupZip(
    String sourcePath,
  ) async {
    final resp = await transport.invoke('sync.import_zip', {
      'sourcePath': sourcePath,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    return (
      message: (data['message'] as String?) ?? '已从 ZIP 恢复',
      widgetBoardCount: (data['widgetBoardCount'] as num?)?.toInt() ?? 0,
    );
  }

  Future<({String json, String path, int widgetBoardCount})>
  exportWidgetBoardsJson({String? destPath}) async {
    final resp = await transport.invoke('sync.widget_boards.export', {
      if (destPath != null) 'destPath': destPath,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    return (
      json: (data['json'] as String?) ?? '{}',
      path: (data['path'] as String?) ?? '',
      widgetBoardCount: (data['widgetBoardCount'] as num?)?.toInt() ?? 0,
    );
  }

  Future<({String message, int widgetBoardCount})> importWidgetBoardsJson({
    String? rawJson,
    String? sourcePath,
  }) async {
    final resp = await transport.invoke('sync.widget_boards.import', {
      if (rawJson != null) 'json': rawJson,
      if (sourcePath != null) 'sourcePath': sourcePath,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    return (
      message: (data['message'] as String?) ?? '已恢复小组件布局',
      widgetBoardCount: (data['widgetBoardCount'] as num?)?.toInt() ?? 0,
    );
  }
}
