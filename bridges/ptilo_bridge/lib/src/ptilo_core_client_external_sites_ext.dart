import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';

/// External-site RPC extension methods on [PtiloCoreClient] backed by
/// `ptilo-engine::external_sites` (Prisma Pawchive/Kemono/Coomer/e621 +
/// BooruFlow Wallhaven/Anime-Pictures/Danbooru/Moebooru/Gelbooru).
extension PtiloCoreClientExternalSitesExtensions on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeExternalDataMap(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    if (!resp.ok) {
      throw PtiloBridgeError(
        code: resp.error?.code ?? 'RUST_RPC_ERROR',
        message: resp.error?.message ?? 'Rust RPC failed: $method',
      );
    }
    final result = resp.result;
    if (result is Map<String, Object?>) {
      final data = result['data'];
      if (data is Map<String, Object?>) return data;
      return result;
    }
    return const {};
  }

  Future<Map<String, Object?>> searchExternalSiteRust({
    required String engine,
    String? sourceId,
    String? baseUrl,
    List<String> tags = const [],
    String query = '',
    int page = 1,
    int limit = 30,
    String sort = 'date_desc',
    String? cursor,
    String? creatorService,
    List<String> ratings = const [],
    String? apiKey,
    String? userId,
    String? login,
    String? cookie,
    String? userAgent,
    String? proxyUrl,
    String? imgHost,
    String? fileHost,
  }) => _invokeExternalDataMap('booru.search', {
    'engine': engine,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (tags.isNotEmpty) 'tags': tags,
    if (query.isNotEmpty) 'query': query,
    'page': page,
    'limit': limit,
    'sort': sort,
    if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
    if (creatorService != null && creatorService.isNotEmpty)
      'creatorService': creatorService,
    if (ratings.isNotEmpty) 'ratings': ratings,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (userId != null && userId.isNotEmpty) 'userId': userId,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (userAgent != null && userAgent.isNotEmpty) 'userAgent': userAgent,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
    if (imgHost != null && imgHost.isNotEmpty) 'imgHost': imgHost,
    if (fileHost != null && fileHost.isNotEmpty) 'fileHost': fileHost,
  });

  Future<Map<String, Object?>> fetchExternalPostDetailRust({
    required String engine,
    required String postId,
    String? sourceId,
    String? baseUrl,
    String? apiKey,
    String? userId,
    String? login,
    String? cookie,
    String? userAgent,
    String? proxyUrl,
    String? imgHost,
    String? fileHost,
  }) => _invokeExternalDataMap('booru.post_detail', {
    'engine': engine,
    'postId': postId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (userId != null && userId.isNotEmpty) 'userId': userId,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (userAgent != null && userAgent.isNotEmpty) 'userAgent': userAgent,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
    if (imgHost != null && imgHost.isNotEmpty) 'imgHost': imgHost,
    if (fileHost != null && fileHost.isNotEmpty) 'fileHost': fileHost,
  });

  Future<Map<String, Object?>> fetchExternalPostCommentsRust({
    String engine = 'pawchive',
    required String postId,
    String? sourceId,
    String? baseUrl,
    String? proxyUrl,
    String? userAgent,
  }) => _invokeExternalDataMap('booru.post_comments', {
    'engine': engine,
    'postId': postId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
    if (userAgent != null && userAgent.isNotEmpty) 'userAgent': userAgent,
  });

  Future<Map<String, Object?>> listPawchiveCreatorsRust({
    String engine = 'pawchive',
    String? sourceId,
    String? baseUrl,
    String? service,
    String query = '',
    int page = 1,
    int limit = 30,
    String? proxyUrl,
  }) => _invokeExternalDataMap('pawchive.creators', {
    'engine': engine,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (service != null && service.isNotEmpty) 'service': service,
    if (query.isNotEmpty) 'query': query,
    'page': page,
    'limit': limit,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchPawchiveCreatorPostsRust({
    String engine = 'pawchive',
    required String service,
    required String artistId,
    String? sourceId,
    String? baseUrl,
    int page = 0,
    int limit = 50,
    String? tag,
    String? query,
    String? proxyUrl,
  }) => _invokeExternalDataMap('pawchive.creator_posts', {
    'engine': engine,
    'service': service,
    'artistId': artistId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    'page': page,
    'limit': limit,
    if (tag != null && tag.isNotEmpty) 'tag': tag,
    if (query != null && query.isNotEmpty) 'query': query,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchPawchiveCreatorTagsRust({
    String engine = 'pawchive',
    required String service,
    required String artistId,
    String? sourceId,
    String? baseUrl,
    String? proxyUrl,
  }) => _invokeExternalDataMap('pawchive.creator_tags', {
    'engine': engine,
    'service': service,
    'artistId': artistId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchPawchiveCreatorLinksRust({
    String engine = 'pawchive',
    required String service,
    required String artistId,
    String? sourceId,
    String? baseUrl,
    String? proxyUrl,
  }) => _invokeExternalDataMap('pawchive.creator_links', {
    'engine': engine,
    'service': service,
    'artistId': artistId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchPawchiveCreatorAnnouncementsRust({
    String engine = 'pawchive',
    required String service,
    required String artistId,
    String? sourceId,
    String? baseUrl,
    String? proxyUrl,
  }) => _invokeExternalDataMap('pawchive.creator_announcements', {
    'engine': engine,
    'service': service,
    'artistId': artistId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> checkPawchiveHealthRust({
    String engine = 'pawchive',
    String? sourceId,
    String? baseUrl,
    String? proxyUrl,
  }) => _invokeExternalDataMap('pawchive.health', {
    'engine': engine,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> getExternalSiteCapabilitiesRust({
    required String engine,
    String? sourceId,
  }) => _invokeExternalDataMap('booru.capabilities', {
    'engine': engine,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
  });

  Future<Map<String, Object?>> autocompleteExternalTagsRust({
    required String engine,
    required String query,
    String? sourceId,
    String? baseUrl,
    int limit = 20,
    String? apiKey,
    String? userId,
    String? login,
    String? cookie,
    String? proxyUrl,
  }) => _invokeExternalDataMap('booru.autocomplete', {
    'engine': engine,
    'query': query,
    'limit': limit,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (userId != null && userId.isNotEmpty) 'userId': userId,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchExternalPopularPostsRust({
    required String engine,
    String? sourceId,
    String? baseUrl,
    String range = 'day',
    String? date,
    int page = 1,
    int limit = 30,
    String? apiKey,
    String? userId,
    String? login,
    String? cookie,
    String? proxyUrl,
  }) => _invokeExternalDataMap('booru.popular', {
    'engine': engine,
    'range': range,
    'page': page,
    'limit': limit,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (date != null && date.isNotEmpty) 'date': date,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (userId != null && userId.isNotEmpty) 'userId': userId,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchExternalPostNotesRust({
    required String engine,
    required String postId,
    String? sourceId,
    String? baseUrl,
    String? apiKey,
    String? login,
    String? cookie,
    String? proxyUrl,
  }) => _invokeExternalDataMap('booru.post_notes', {
    'engine': engine,
    'postId': postId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchExternalRelatedPostsRust({
    required String engine,
    required String postId,
    String? sourceId,
    String? baseUrl,
    List<String> tags = const [],
    int limit = 18,
    String? apiKey,
    String? userId,
    String? login,
    String? cookie,
    String? proxyUrl,
  }) => _invokeExternalDataMap('booru.related_posts', {
    'engine': engine,
    'postId': postId,
    'limit': limit,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (tags.isNotEmpty) 'tags': tags,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (userId != null && userId.isNotEmpty) 'userId': userId,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> evaluateExternalBlacklistRust({
    required List<String> rules,
    List<Map<String, Object?>>? posts,
    Map<String, Object?>? post,
  }) => _invokeExternalDataMap('booru.blacklist_eval', {
    'rules': rules,
    if (posts != null) 'posts': posts,
    if (post != null) 'post': post,
  });

  Future<Map<String, Object?>> parseDtextRust({
    required String text,
    String? baseUrl,
  }) => _invokeExternalDataMap('booru.parse_dtext', {
    'text': text,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
  });

  Future<Map<String, Object?>> extractCloudLinksRust({
    String? content,
    String? source,
    String? embedUrl,
    String? embedTitle,
  }) => _invokeExternalDataMap('booru.extract_cloud_links', {
    if (content != null) 'content': content,
    if (source != null) 'source': source,
    if (embedUrl != null) 'embedUrl': embedUrl,
    if (embedTitle != null) 'embedTitle': embedTitle,
  });

  Future<Map<String, Object?>> fanoutSearchExternalSitesRust({
    required List<Map<String, Object?>> sources,
    List<String> tags = const [],
    String query = '',
    int page = 1,
    int limitPerSource = 24,
    String sort = 'date_desc',
    String? creatorService,
    List<String> ratings = const [],
    bool deduplicateByMd5 = true,
    bool interleave = true,
    bool softRetry = true,
    int concurrency = 4,
    List<String> blacklistRules = const [],
  }) => _invokeExternalDataMap('booru.fanout_search', {
    'sources': sources,
    if (tags.isNotEmpty) 'tags': tags,
    if (query.isNotEmpty) 'query': query,
    'page': page,
    'limitPerSource': limitPerSource,
    'sort': sort,
    if (creatorService != null && creatorService.isNotEmpty)
      'creatorService': creatorService,
    if (ratings.isNotEmpty) 'ratings': ratings,
    'deduplicateByMd5': deduplicateByMd5,
    'interleave': interleave,
    'softRetry': softRetry,
    'concurrency': concurrency,
    if (blacklistRules.isNotEmpty) 'blacklistRules': blacklistRules,
  });

  Future<Map<String, Object?>> fetchExternalArtistCommentaryRust({
    required String engine,
    required String postId,
    String? sourceId,
    String? baseUrl,
    String? apiKey,
    String? login,
    String? cookie,
    String? proxyUrl,
  }) => _invokeExternalDataMap('booru.artist_commentary', {
    'engine': engine,
    'postId': postId,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> fetchExternalWikiPageRust({
    required String engine,
    required String title,
    String? sourceId,
    String? baseUrl,
    String? apiKey,
    String? login,
    String? cookie,
    String? proxyUrl,
  }) => _invokeExternalDataMap('booru.wiki', {
    'engine': engine,
    'title': title,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (apiKey != null && apiKey.isNotEmpty) 'apiKey': apiKey,
    if (login != null && login.isNotEmpty) 'login': login,
    if (cookie != null && cookie.isNotEmpty) 'cookie': cookie,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  // ── Wave 4: Canonical Web Links, Bulk Download Orchestrator, WebView Session Sync ──

  Future<Map<String, Object?>> fetchCanonicalWebLinksRust({
    required String engine,
    String? sourceId,
    String? baseUrl,
    String? postId,
    String? tag,
    String? artist,
    String? creatorService,
  }) => _invokeExternalDataMap('booru.web_links', {
    'engine': engine,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
    if (postId != null && postId.isNotEmpty) 'postId': postId,
    if (tag != null && tag.isNotEmpty) 'tag': tag,
    if (artist != null && artist.isNotEmpty) 'artist': artist,
    if (creatorService != null && creatorService.isNotEmpty)
      'creatorService': creatorService,
  });

  Future<Map<String, Object?>> planBulkDownloadRust({
    required List<Map<String, Object?>> items,
    String? rootDir,
    String? template,
    String conflictPolicy = 'skip',
  }) => _invokeExternalDataMap('booru_download.plan_bulk', {
    'items': items,
    if (rootDir != null && rootDir.isNotEmpty) 'rootDir': rootDir,
    if (template != null && template.isNotEmpty) 'template': template,
    'conflictPolicy': conflictPolicy,
  });

  Future<Map<String, Object?>> executeBulkDownloadBatchRust({
    List<Map<String, Object?>>? items,
    String? sourceId,
    String? rootDir,
    String? template,
    String conflictPolicy = 'skip',
    int concurrency = 3,
    int maxTasks = 20,
    String? proxyUrl,
  }) => _invokeExternalDataMap('booru_download.execute_batch', {
    if (items != null && items.isNotEmpty) 'items': items,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (rootDir != null && rootDir.isNotEmpty) 'rootDir': rootDir,
    if (template != null && template.isNotEmpty) 'template': template,
    'conflictPolicy': conflictPolicy,
    'concurrency': concurrency,
    'maxTasks': maxTasks,
    if (proxyUrl != null && proxyUrl.isNotEmpty) 'proxyUrl': proxyUrl,
  });

  Future<Map<String, Object?>> saveExternalSiteSessionRust({
    required String sourceId,
    required String cookie,
    String? userAgent,
    String? referer,
    int? ttlSeconds,
    bool? challengeCleared,
  }) => _invokeExternalDataMap('booru.session.save', {
    'sourceId': sourceId,
    'cookie': cookie,
    if (userAgent != null && userAgent.isNotEmpty) 'userAgent': userAgent,
    if (referer != null && referer.isNotEmpty) 'referer': referer,
    if (ttlSeconds != null) 'ttlSeconds': ttlSeconds,
    if (challengeCleared != null) 'challengeCleared': challengeCleared,
  });

  Future<Map<String, Object?>> getExternalSiteSessionRust({
    required String sourceId,
  }) => _invokeExternalDataMap('booru.session.get', {'sourceId': sourceId});

  Future<Map<String, Object?>> clearExternalSiteSessionRust({
    required String sourceId,
  }) => _invokeExternalDataMap('booru.session.clear', {'sourceId': sourceId});

  Future<Map<String, Object?>> listExternalSiteSessionsRust() =>
      _invokeExternalDataMap('booru.session.list');

  Future<Map<String, Object?>> planWebChallengeRust({
    required String engine,
    String? sourceId,
    String? baseUrl,
  }) => _invokeExternalDataMap('booru.challenge_plan', {
    'engine': engine,
    if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
    if (baseUrl != null && baseUrl.isNotEmpty) 'baseUrl': baseUrl,
  });
}
