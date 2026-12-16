import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';

/// Unified `social_cache.*` RPC wrappers backed by `ptilo-engine::social_cache`.
///
/// All read methods return local SQLite/disk snapshots immediately without
/// hitting Telegram MTProto or X HTTP endpoints, enabling instant cold-start
/// first paint and offline search.
extension PtiloCoreClientSocialCacheExt on PtiloCoreClient {
  Future<Map<String, Object?>> _socialCache(
    String operation, [
    Map<String, Object?> params = const {},
  ]) async {
    final response = await transport.invoke('social_cache.$operation', params);
    if (response.result
        case {'ok': true, 'data': final Map<String, Object?> data}
        when response.ok) {
      return data;
    }
    throw response.error ??
        const PtiloBridgeError(
          code: 'SOCIAL_CACHE_UNAVAILABLE',
          message: 'Social cache response unavailable',
        );
  }

  Future<Map<String, Object?>> socialCacheStats() => _socialCache('stats');

  Future<Map<String, Object?>> socialCachePrune({
    int? maxImageBytes,
    int? maxVideoBytes,
  }) => _socialCache('prune', {
    if (maxImageBytes != null) 'maxImageBytes': maxImageBytes,
    if (maxVideoBytes != null) 'maxVideoBytes': maxVideoBytes,
  });

  Future<Map<String, Object?>> socialCacheClear({
    String? site,
    String? accountId,
  }) => _socialCache('clear', {
    if (site != null && site.isNotEmpty) 'site': site,
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
  });

  Future<Map<String, Object?>> socialCacheTelegramChats({
    String? accountId,
    String? query,
    int? limit,
  }) => _socialCache('telegram.chats', {
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (query != null && query.isNotEmpty) 'query': query,
    if (limit != null) 'limit': limit,
  });

  Future<Map<String, Object?>> socialCacheTelegramHistory(
    int chatId, {
    String? accountId,
    int? beforeMessageId,
    int? limit,
  }) => _socialCache('telegram.history', {
    'chatId': chatId,
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (beforeMessageId != null) 'beforeMessageId': beforeMessageId,
    if (limit != null) 'limit': limit,
  });

  Future<Map<String, Object?>> socialCacheTelegramSearch(
    String query, {
    String? accountId,
    int? chatId,
    int? limit,
  }) => _socialCache('telegram.search', {
    'query': query,
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (chatId != null) 'chatId': chatId,
    if (limit != null) 'limit': limit,
  });

  Future<Map<String, Object?>> socialCacheTelegramUsers({
    String? accountId,
    String? query,
    int? limit,
  }) => _socialCache('telegram.users', {
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (query != null && query.isNotEmpty) 'query': query,
    if (limit != null) 'limit': limit,
  });

  Future<Map<String, Object?>> socialCacheXTimeline(
    String feedKey, {
    String? accountId,
    int? limit,
  }) => _socialCache('x.timeline', {
    'feedKey': feedKey,
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (limit != null) 'limit': limit,
  });

  Future<Map<String, Object?>> socialCacheXPost(
    String postId, {
    String? accountId,
  }) => _socialCache('x.post', {
    'postId': postId,
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
  });

  Future<Map<String, Object?>> socialCacheXUser({
    String? accountId,
    String? userId,
    String? handle,
  }) => _socialCache('x.user', {
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (userId != null && userId.isNotEmpty) 'userId': userId,
    if (handle != null && handle.isNotEmpty) 'handle': handle,
  });

  Future<Map<String, Object?>> socialCacheXSearch(
    String query, {
    String? accountId,
    int? limit,
  }) => _socialCache('x.search', {
    'query': query,
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (limit != null) 'limit': limit,
  });

  Future<Map<String, Object?>> socialCacheXDmMessages(
    String roomId, {
    String? accountId,
    int? limit,
  }) => _socialCache('x.dm_messages', {
    'roomId': roomId,
    if (accountId != null && accountId.isNotEmpty) 'accountId': accountId,
    if (limit != null) 'limit': limit,
  });
}
