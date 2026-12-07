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
}
