part of 'ptilo_core_client_rust_ext.dart';

/// Series loading (novel & manga/illust, cached in Rust) and batch/merge novel
/// download studio RPCs.
extension PtiloCoreClientSeriesDownloadExtensions on PtiloCoreClient {
  Future<Map<String, Object?>> sortNovelsForMerge({
    required List<Map<String, Object?>> items,
    String sortMode = 'smart_auto',
    List<String> customOrderIds = const [],
  }) => _invokeDataMap('novel.merge.sort', {
    'items': items,
    'sortMode': sortMode,
    if (customOrderIds.isNotEmpty) 'customOrderIds': customOrderIds,
  });

  Future<Map<String, Object?>> loadNovelSeriesDetail(
    int seriesId, {
    bool forceRefresh = false,
  }) => _invokeDataMap('novel.series', {
    'seriesId': seriesId,
    if (forceRefresh) 'forceRefresh': true,
  });

  Future<List<Map<String, Object?>>> loadNovelSeriesForDownload(
    int seriesId, {
    bool forceRefresh = false,
  }) async {
    final result = await loadNovelSeriesDetail(
      seriesId,
      forceRefresh: forceRefresh,
    );
    final items = (result['items'] as List<Object?>? ?? const [])
        .cast<Map<String, Object?>>();
    return [
      for (final item in items)
        {
          ...item,
          'id': '${item['id']}',
          'seriesTitle': item['seriesTitle'] ?? result['seriesTitle'],
        },
    ];
  }

  Future<Map<String, Object?>> loadIllustSeries(
    int seriesId, {
    bool forceRefresh = false,
  }) => _invokeDataMap('illust.series', {
    'seriesId': seriesId,
    if (forceRefresh) 'forceRefresh': true,
  });

  Future<Map<String, Object?>> downloadNovels({
    required List<Map<String, Object?>> items,
    required bool merge,
    required String format,
    String? mode,
    String? bookTitle,
    bool skipFailed = false,
    bool fastTextOnly = false,
    int? concurrency,
  }) => _invokeDataMap('download.novels', {
    'items': items,
    'mode': mode ?? (merge ? 'merge' : 'individual'),
    'format': format,
    if (bookTitle != null) 'bookTitle': bookTitle,
    if (skipFailed) 'skipFailed': true,
    if (fastTextOnly) 'fastTextOnly': true,
    if (concurrency != null && concurrency > 1) 'concurrency': concurrency,
  });
}
