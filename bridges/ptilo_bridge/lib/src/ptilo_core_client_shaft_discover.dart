part of 'ptilo_core_client_rust_ext.dart';

/// Pure-Rust Shaft Discover & Ranking RPC methods on [PtiloCoreClient].
/// Routed exclusively to `ptilo-engine` (`shaft_discover.*`), with zero Kotlin fallback.
extension PtiloCoreClientShaftDiscoverExtensions on PtiloCoreClient {
  /// Fetches Shaft Discover overview (`site` + `recent` sections).
  Future<Map<String, Object?>> fetchShaftDiscoverOverviewRust({
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.discover', {
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });

  /// Fetches Shaft Artist Rankings (`sort`: `'total'` | `'avg'`).
  Future<Map<String, Object?>> fetchShaftArtistRanksRust({
    String sort = 'total',
    int limit = 30,
    String? cursor,
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.artists', {
    'sort': sort,
    'limit': limit,
    if (cursor != null && cursor.trim().isNotEmpty) 'cursor': cursor.trim(),
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });

  /// Fetches Shaft Trending Artists (`window`: `'day'` | `'week'` | `'month'`).
  Future<Map<String, Object?>> fetchShaftTrendingArtistsRust({
    String window = 'week',
    int limit = 30,
    String? cursor,
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.trending_artists', {
    'window': window,
    'limit': limit,
    if (cursor != null && cursor.trim().isNotEmpty) 'cursor': cursor.trim(),
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });

  /// Fetches Shaft Series Rankings (`type`: `'manga'` | `'novel'`).
  Future<Map<String, Object?>> fetchShaftSeriesRanksRust({
    String type = 'manga',
    int limit = 30,
    String? cursor,
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.series', {
    'type': type,
    'limit': limit,
    if (cursor != null && cursor.trim().isNotEmpty) 'cursor': cursor.trim(),
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });

  /// Fetches Shaft Work / Novel Rankings for a specific channel:
  /// `view_rank`, `bookmark_rank`, `ai_rank`, `year_rank`, `month_rank`,
  /// `tag_rank`, `wallpaper_rank`, `recent_hot`, `site_recommend`,
  /// `sfw_rank`, `ugoira_rank`, `novel_length_rank`.
  Future<Map<String, Object?>> fetchShaftWorkRanksRust({
    required String channel,
    String type = 'illust',
    int limit = 30,
    String? window,
    String? screen,
    String? year,
    String? month,
    String? tag,
    String? query,
    String? length,
    String? cursor,
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.works', {
    'channel': channel,
    'workType': type,
    'limit': limit,
    if (window != null && window.trim().isNotEmpty) 'window': window.trim(),
    if (screen != null && screen.trim().isNotEmpty) 'screen': screen.trim(),
    if (year != null && year.trim().isNotEmpty) 'year': year.trim(),
    if (month != null && month.trim().isNotEmpty) 'month': month.trim(),
    if (tag != null && tag.trim().isNotEmpty) 'tag': tag.trim(),
    if (query != null && query.trim().isNotEmpty) 'query': query.trim(),
    if (length != null && length.trim().isNotEmpty) 'length': length.trim(),
    if (cursor != null && cursor.trim().isNotEmpty) 'cursor': cursor.trim(),
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });

  /// Fetches available years for Shaft Era Ranking.
  Future<Map<String, Object?>> fetchShaftDiscoverYearsRust({
    String type = 'illust',
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.years', {
    'type': type,
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });

  /// Fetches available months for Shaft Era Ranking.
  Future<Map<String, Object?>> fetchShaftDiscoverMonthsRust({
    String type = 'illust',
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.months', {
    'type': type,
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });

  /// Fetches available tags for Shaft Tag Ranking.
  Future<Map<String, Object?>> fetchShaftDiscoverTagsRust({
    String type = 'illust',
    int limit = 50,
    String? query,
    bool forceRefresh = false,
    String? baseUrl,
  }) => _invokeDataMap('shaft_discover.tags', {
    'type': type,
    'limit': limit,
    if (query != null && query.trim().isNotEmpty) 'query': query.trim(),
    if (forceRefresh) 'forceRefresh': true,
    if (baseUrl != null && baseUrl.trim().isNotEmpty) 'baseUrl': baseUrl.trim(),
  });
}
