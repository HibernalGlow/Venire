import 'ptilo_core_client.dart';

/// P2 Rust-Core Bridge extensions for [PtiloCoreClient].
extension PtiloCoreClientP2Ext on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeP2Data(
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

  /// GAP-WS-005 / GAP-DISC-008: Save & load account-isolated recommended artist batches & cache.
  Future<Map<String, Object?>> saveRecommendedArtistsBatch({
    required int accountId,
    required List<Map<String, Object?>> items,
    int generation = 0,
    int? activeGeneration,
    int previewCount = 3,
    String? batchId,
  }) => _invokeP2Data('recommended_artists.save_batch', {
    'accountId': accountId,
    'items': items,
    'generation': generation,
    if (activeGeneration != null) 'activeGeneration': activeGeneration,
    'previewCount': previewCount,
    if (batchId != null) 'batchId': batchId,
  });

  Future<Map<String, Object?>> loadRecommendedArtistsBatches({
    required int accountId,
    int limit = 20,
  }) => _invokeP2Data('recommended_artists.load', {
    'accountId': accountId,
    'limit': limit,
  });

  Future<Map<String, Object?>> putRecommendedArtistsCache({
    required int accountId,
    required String cacheKey,
    required List<Map<String, Object?>> items,
    int generation = 0,
    int previewCount = 3,
  }) => _invokeP2Data('recommended_artists.cache_put', {
    'accountId': accountId,
    'cacheKey': cacheKey,
    'items': items,
    'generation': generation,
    'previewCount': previewCount,
  });

  Future<Map<String, Object?>> getRecommendedArtistsCache({
    required int accountId,
    required String cacheKey,
    int ttlMs = 600000,
  }) => _invokeP2Data('recommended_artists.cache_get', {
    'accountId': accountId,
    'cacheKey': cacheKey,
    'ttlMs': ttlMs,
  });

  /// GAP-DET-010: Detail multi-tag compose search.
  Future<Map<String, Object?>> composeDetailTagSearch({
    required List<String> selected,
    String? toggleTag,
  }) => _invokeP2Data('tags.compose_detail_search', {
    'selected': selected,
    if (toggleTag != null) 'toggleTag': toggleTag,
  });

  /// GAP-TAG-011: Paste tokenization & dedup.
  Future<Map<String, Object?>> tokenizeTagPaste({
    required String text,
    List<String> existing = const [],
  }) => _invokeP2Data('tags.tokenize_paste', {
    'text': text,
    'existing': existing,
  });

  /// GAP-TAG-012: Parse Prime tags JSON (or read from settings truth source).
  Future<Map<String, Object?>> parsePrimeTagsJson([String? rawJson]) =>
      _invokeP2Data('tags.parse_prime_json', {
        if (rawJson != null) 'json': rawJson,
      });

  /// GAP-DET-014: Danmaku multi-region scheduling & language detection.
  Future<Map<String, Object?>> scheduleDanmakuRegions({
    required List<Map<String, Object?>> items,
    bool allowEmptyText = false,
    List<String> regions = const ['top', 'middle', 'bottom'],
    int tracksPerRegion = 3,
  }) => _invokeP2Data('danmaku.schedule_regions', {
    'items': items,
    'allowEmptyText': allowEmptyText,
    'regions': regions,
    'tracksPerRegion': tracksPerRegion,
  });

  Future<Map<String, Object?>> detectDanmakuLanguage({
    required String text,
    String targetLang = 'zh',
  }) => _invokeP2Data('danmaku.detect_language', {
    'text': text,
    'targetLang': targetLang,
  });

  /// GAP-DET-017 / GAP-DET-018: Ugoira frame scheduler, GIF quantization, cache & RIFE status.
  Future<Map<String, Object?>> scheduleUgoiraFrame({
    required List<int> delaysMs,
    required int elapsedMs,
  }) => _invokeP2Data('ugoira.schedule_frame', {
    'delaysMs': delaysMs,
    'elapsedMs': elapsedMs,
  });

  Future<Map<String, Object?>> quantizeUgoiraGifDelays(List<int> delaysMs) =>
      _invokeP2Data('ugoira.quantize_gif_delays', {'delaysMs': delaysMs});

  Future<Map<String, Object?>> putUgoiraCache({
    required int illustId,
    required String filePath,
    required int byteSize,
    String checksum = '',
    bool corrupt = false,
  }) => _invokeP2Data('ugoira.cache_put', {
    'illustId': illustId,
    'filePath': filePath,
    'byteSize': byteSize,
    'checksum': checksum,
    'corrupt': corrupt,
  });

  Future<Map<String, Object?>> getUgoiraCache(int illustId) =>
      _invokeP2Data('ugoira.cache_get', {'illustId': illustId});

  Future<Map<String, Object?>> pruneCorruptUgoiraCache() =>
      _invokeP2Data('ugoira.cache_prune_corrupt');

  Future<Map<String, Object?>> getUgoiraRifeStatus() =>
      _invokeP2Data('ugoira.rife_status');

  /// Fetches Pixiv ugoira metadata (zipUrl + frames/delays).
  Future<Map<String, Object?>> getUgoiraMetadata(int illustId) =>
      _invokeP2Data('illustration.ugoira_metadata', {'illustId': illustId});

  /// Downloads, unpacks, encodes and disk-caches a Pixiv ugoira as an animated GIF.
  Future<Map<String, Object?>> resolveUgoiraGif(
    int illustId, {
    String? cacheDir,
  }) => _invokeP2Data('illustration.ugoira_resolve_gif', {
    'illustId': illustId,
    if (cacheDir != null && cacheDir.isNotEmpty) 'cacheDir': cacheDir,
  });

  /// GAP-DET-019 / GAP-READ-014: Export format & directory route resolver.
  Future<Map<String, Object?>> resolveExportRoute({
    required String kind,
    required String workId,
    required String title,
    String artist = 'unknown',
    String? format,
    String? baseDir,
  }) => _invokeP2Data('download.resolve_export_route', {
    'kind': kind,
    'workId': workId,
    'title': title,
    'artist': artist,
    if (format != null) 'format': format,
    if (baseDir != null) 'baseDir': baseDir,
  });

  /// GAP-READ-007 / GAP-READ-008: Novel embedded images & full-text/regex search.
  Future<Map<String, Object?>> parseNovelEmbeddedImages(String text) =>
      _invokeP2Data('novel.parse_embedded_images', {'text': text});

  Future<Map<String, Object?>> searchNovelText({
    required String text,
    required String query,
    bool regex = false,
    bool caseSensitive = false,
  }) => _invokeP2Data('novel.search_text', {
    'text': text,
    'query': query,
    'regex': regex,
    'caseSensitive': caseSensitive,
  });

  /// GAP-REV-008: Quick Review multi-source recall engine.
  Future<Map<String, Object?>> recallQuickReviewCandidates({
    required List<Map<String, Object?>> sources,
    List<String> seenKeys = const [],
    int limit = 30,
  }) => _invokeP2Data('quick_review.recall_candidates', {
    'sources': sources,
    'seenKeys': seenKeys,
    'limit': limit,
  });

  /// GAP-NAV-005 / GAP-SRCH-014: Unified multi-source search merge & fault isolation.
  Future<Map<String, Object?>> mergeUnifiedSearchBatches(
    List<Map<String, Object?>> batches,
  ) => _invokeP2Data('search.unified_merge', {'batches': batches});

  /// GAP-ME-008: Local pool growth ranking & cross-source dedup.
  Future<Map<String, Object?>> rankPoolGrowthAndDedup(
    List<Map<String, Object?>> items,
  ) => _invokeP2Data('pool.rank_growth_and_dedup', {'items': items});

  /// GAP-SRCH-013: Collected ranking snapshot with cooldown & heat score.
  Future<Map<String, Object?>> snapshotCollectedRanking({
    required String presetId,
    String mode = 'incremental',
    int cooldownSec = 300,
    bool force = false,
    List<Map<String, Object?>> items = const [],
  }) => _invokeP2Data('ranking.collected_snapshot', {
    'presetId': presetId,
    'mode': mode,
    'cooldownSec': cooldownSec,
    'force': force,
    'items': items,
  });
}
