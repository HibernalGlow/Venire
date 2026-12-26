part of 'ptilo_core_client_rust_ext.dart';

extension PtiloCoreClientRanking on PtiloCoreClient {
  // ── Search Presets, Favorite Tags & Local Popularity Ranking ──

  Future<Map<String, Object?>> listSearchPresetsRust() =>
      _invokeDataMap('search.presets.list');

  Future<Map<String, Object?>> saveSearchPresetRust(
    Map<String, Object?> preset,
  ) => _invokeDataMap('search.presets.save', {'preset': preset});

  Future<Map<String, Object?>> deleteSearchPresetRust(String id) =>
      _invokeDataMap('search.presets.delete', {'id': id});

  Future<Map<String, Object?>> reorderSearchPresetsRust(List<String> ids) =>
      _invokeDataMap('search.presets.reorder', {'ids': ids});

  Future<Map<String, Object?>> markSearchPresetReadRust(String id) =>
      _invokeDataMap('search.presets.mark_read', {'id': id});

  Future<Map<String, Object?>> listFavoriteTagsRust() =>
      _invokeDataMap('tags.favorites.list');

  Future<Map<String, Object?>> toggleFavoriteTagRust(String tag) =>
      _invokeDataMap('tags.favorites.toggle', {'tag': tag});

  Future<Map<String, Object?>> listLocalRankingWorksRust({
    String? sourceId,
    required String presetId,
    String sort = 'bookmarks',
    String keyword = '',
    bool hideAi = false,
    bool hideR18 = false,
    int minBookmarks = 0,
    String mediaType = 'all',
    int limit = 60,
    int offset = 0,
    String timeRange = 'all',
    String? startDate,
    String? endDate,
    List<Map<String, Object?>> sortRules = const [],
    Map<String, Object?>? collectionFilter,
  }) => _invokeDataMap('local_ranking.list', {
    if (sourceId != null) 'sourceId': sourceId,
    'presetId': presetId,
    'sort': sort,
    if (keyword.isNotEmpty) 'keyword': keyword,
    'hideAi': hideAi,
    'hideR18': hideR18,
    if (minBookmarks > 0) 'minBookmarks': minBookmarks,
    'mediaType': mediaType,
    'limit': limit,
    'offset': offset,
    if (timeRange != 'all' && timeRange.isNotEmpty) 'timeRange': timeRange,
    if (startDate != null && startDate.isNotEmpty) 'startDate': startDate,
    if (endDate != null && endDate.isNotEmpty) 'endDate': endDate,
    if (sortRules.isNotEmpty) 'sortRules': sortRules,
    if (collectionFilter != null) 'collectionFilter': collectionFilter,
  });

  Future<Map<String, Object?>> collectLocalRankingPresetRust({
    required String presetId,
    String? query,
    String? sourceId,
    Map<String, Object?>? credentials,

    /// 单次运行页预算；为 null 时由 Rust 读取预设 `collectionConfig.maxPages`（默认 40，钳制 1–200）。
    int? maxPages,
    String mode = 'INCREMENTAL',
    String? fromDate,
    String? toDate,
    bool unrestricted = false,
    bool resume = true,
    String? autoResumeRunId,
  }) => _invokeDataMap('local_ranking.collect', {
    'presetId': presetId,
    if (query != null && query.isNotEmpty) 'query': query,
    if (sourceId != null) 'sourceId': sourceId,
    if (credentials != null) 'credentials': credentials,
    if (maxPages != null) 'maxPages': maxPages,
    'mode': mode,
    if (fromDate != null) 'fromDate': fromDate,
    if (toDate != null) 'toDate': toDate,
    'unrestricted': unrestricted,
    'resume': resume,
    if (autoResumeRunId != null) 'autoResumeRunId': autoResumeRunId,
  });

  /// 最近一次采集任务（状态、页数、断点、日期窗口）。
  Future<Map<String, Object?>> localRankingRunStatusRust(
    String presetId, {
    String? sourceId,
  }) => _invokeDataMap('local_ranking.run.status', {
    if (sourceId != null) 'sourceId': sourceId,
    'presetId': presetId,
  });

  /// action: `pause` / `resume` / `cancel`。
  Future<Map<String, Object?>> controlLocalRankingRunRust(
    String presetId,
    String action, {
    String? sourceId,
  }) => _invokeDataMap('local_ranking.run.control', {
    if (sourceId != null) 'sourceId': sourceId,
    'presetId': presetId,
    'action': action,
  });

  /// 采集历史版本（筛选条件变化时旧版本归档）。
  Future<Map<String, Object?>> listLocalRankingRevisionsRust(String presetId) =>
      _invokeDataMap('local_ranking.revisions.list', {'presetId': presetId});

  /// 预设采集配置（Rust 合并默认值；未保存时返回原版 `PresetCollectionConfig` 默认）。
  Future<Map<String, Object?>> localRankingConfigRust(String presetId) =>
      _invokeDataMap('local_ranking.config.get', {'presetId': presetId});

  /// 只合并 patch 中的已知字段，并由 Rust 做范围钳制。
  Future<Map<String, Object?>> saveLocalRankingConfigRust(
    String presetId,
    Map<String, Object?> patch,
  ) => _invokeDataMap('local_ranking.config.set', {
    'presetId': presetId,
    'config': patch,
  });

  Future<Map<String, Object?>> clearLocalRankingPresetRust(
    String presetId, {
    String? sourceId,
  }) => _invokeDataMap('local_ranking.clear', {
    if (sourceId != null) 'sourceId': sourceId,
    'presetId': presetId,
  });
}
