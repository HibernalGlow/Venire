import 'dart:io';

import 'ptilo_backend_router.dart';
import 'ptilo_bridge_models.dart';
import 'ptilo_content_models.dart';
import 'ptilo_core_transport.dart';
import 'ptilo_daemon_locator.dart';
import 'ptilo_rust_frb_transport.dart';

part 'ptilo_core_client_downloads.dart';
part 'ptilo_core_client_translation.dart';
part 'ptilo_core_client_settings.dart';

/// Ptilo 纯血 Kotlin 后端强类型薄客户端（ADR-0011）。
/// 统一封装发现/推荐/榜单/关注/搜索/详情/评论/收藏/画师/小说/Keep/稍后再看/屏蔽/
/// 多账号/按需标签池/手势识别与图片直连缓存代理。
final class PtiloCoreClient
    with _PtiloCoreClientSettings, _PtiloCoreClientDownloads, _PtiloCoreClientTranslation {
  PtiloCoreClient({PtiloCoreTransport? transport})
    : transport = transport ?? PtiloDaemonLocator.createDefaultTransport();

  final PtiloCoreTransport transport;

  bool get isLiveKotlinDaemon =>
      transport.transportName == 'desktop-kotlin-ndjson-daemon' ||
      transport.transportName == 'android-kotlin-method-channel' ||
      transport.transportName.startsWith('strangler-router(') ||
      transport.transportName.startsWith('rust-frb');

  Future<void> connect() => transport.connect();
  Future<void> disconnect() => transport.disconnect();

  Future<PtiloCapabilities> getCapabilities() async {
    final resp = await transport.invoke('system.capabilities');
    _ensureOk(resp);
    return PtiloCapabilities.fromJson(resp.result! as Map<String, Object?>);
  }

  // ── Auth ──

  Future<PtiloAuthStatus> getAuthStatus() async {
    final resp = await transport.invoke('auth.status');
    _ensureOk(resp);
    return PtiloAuthStatus.fromJson(_unwrapDataMap(resp));
  }

  Future<List<PtiloAccountSummary>> listAccounts() async {
    final resp = await transport.invoke('auth.list');
    _ensureOk(resp);
    return _unwrapDataList(resp)
        .map(PtiloAccountSummary.fromJson)
        .toList(growable: false);
  }

  Future<void> switchAccount(int userId) async {
    final resp = await transport.invoke('auth.switch', {'userId': userId});
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<void> removeAccount(int userId) async {
    final resp = await transport.invoke('auth.remove', {'userId': userId});
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<PtiloAccountSummary> loginWithRefreshToken(String refreshToken) async {
    final resp = await transport.invoke('auth.login_refresh_token', {
      'refreshToken': refreshToken,
    });
    _ensureOk(resp);
    return PtiloAccountSummary.fromJson(_unwrapDataMap(resp));
  }

  Future<PtiloPkceLoginStart> startPkceLogin() async {
    final resp = await transport.invoke('auth.login_start');
    _ensureOk(resp);
    return PtiloPkceLoginStart.fromJson(_unwrapDataMap(resp));
  }

  Future<PtiloAccountSummary> completePkceLogin({
    required String codeOrCallbackUrl,
    required String codeVerifier,
  }) async {
    final resp = await transport.invoke('auth.login_complete', {
      'codeOrCallbackUrl': codeOrCallbackUrl,
      'codeVerifier': codeVerifier,
    });
    _ensureOk(resp);
    return PtiloAccountSummary.fromJson(_unwrapDataMap(resp));
  }

  // ── Feeds, Ranking & Spotlight ──

  Future<PtiloPagedResult<PtiloIllustSummary>> getHomeFeed({
    String mode = 'recommended',
    int limit = 30,
    String? cursor,
    String? date,
  }) async {
    final resp = await transport.invoke('feed.home', {
      'mode': mode,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
      if (date != null) 'date': date,
      'filterMuted': true,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getNewIllusts({
    String contentType = 'illust',
    int limit = 30,
    String? cursor,
  }) async {
    final resp = await transport.invoke('feed.new_illusts', {
      'contentType': contentType,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getRankingFeed({
    String mode = 'day',
    String? date,
    int limit = 30,
    int offset = 0,
    String? cursor,
  }) async {
    final resp = await transport.invoke('ranking.feed', {
      'mode': mode,
      if (date != null) 'date': date,
      'limit': limit,
      'offset': offset,
      if (cursor != null) 'cursor': cursor,
      'filterMuted': true,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getFollowingFeed({
    String restrict = 'all',
    int limit = 30,
    String? cursor,
  }) async {
    final resp = await transport.invoke('feed.following', {
      'restrict': restrict,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloSpotlightArticle>> getSpotlightArticles({
    String category = 'all',
    int limit = 12,
    String? cursor,
  }) async {
    final resp = await transport.invoke('spotlight.articles', {
      'category': category,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final raw = data['items'] as List<Object?>? ?? const [];
    return PtiloPagedResult(
      items: raw
          .whereType<Map<String, Object?>>()
          .map(PtiloSpotlightArticle.fromJson)
          .toList(growable: false),
      nextCursor: data['nextCursor'] as String?,
    );
  }

  // ── Search V3 & Trending Tags ──

  Future<List<PtiloTrendingTag>> getTrendingTags() async {
    final resp = await transport.invoke('search.trending_tags');
    _ensureOk(resp);
    return _unwrapDataList(resp)
        .map(PtiloTrendingTag.fromJson)
        .toList(growable: false);
  }

  Future<List<PtiloAutocompleteTag>> searchAutocompleteTags(String word) async {
    if (word.trim().isEmpty) return const [];
    final resp = await transport.invoke('search.autocomplete', {'word': word});
    _ensureOk(resp);
    return [
      for (final item in _unwrapDataList(resp))
        if (item['name'] is String && (item['name']! as String).isNotEmpty)
          PtiloAutocompleteTag.fromJson(item),
    ];
  }

  Future<List<String>> searchAutocomplete(String word) async {
    final tags = await searchAutocompleteTags(word);
    return [for (final t in tags) t.name];
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> searchIllustrations({
    required String query,
    String contentType = 'all',
    String searchTarget = 'partial',
    String sort = 'popular_desc',
    String aiMode = 'all',
    String r18Mode = 'all',
    int? minBookmarks,
    String? startDate,
    String? endDate,
    String? ratioPattern,
    String? resolutionBucket,
    bool hideBookmarked = false,
    int limit = 30,
    int offset = 0,
    String? cursor,
  }) async {
    final resp = await transport.invoke('search.illustrations', {
      'query': query,
      'contentType': contentType,
      'searchTarget': searchTarget,
      'sort': sort,
      'aiMode': aiMode,
      'r18Mode': r18Mode,
      if (minBookmarks != null) 'minBookmarks': minBookmarks,
      if (startDate != null && startDate.isNotEmpty) 'startDate': startDate,
      if (endDate != null && endDate.isNotEmpty) 'endDate': endDate,
      if (ratioPattern != null &&
          ratioPattern.isNotEmpty &&
          ratioPattern != 'all')
        'ratioPattern': ratioPattern,
      if (resolutionBucket != null &&
          resolutionBucket.isNotEmpty &&
          resolutionBucket != 'all')
        'resolutionBucket': resolutionBucket,
      'hideBookmarked': hideBookmarked,
      'limit': limit,
      'offset': offset,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloUserSearchSummary>> searchUsers({
    required String query,
    int limit = 20,
    int offset = 0,
    String? cursor,
  }) async {
    final resp = await transport.invoke('search.users', {
      'query': query,
      'limit': limit,
      'offset': offset,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final raw = data['items'] as List<Object?>? ?? const [];
    return PtiloPagedResult(
      items: raw
          .whereType<Map<String, Object?>>()
          .map(PtiloUserSearchSummary.fromJson)
          .toList(growable: false),
      nextCursor: data['nextCursor'] as String?,
    );
  }

  Future<PtiloPagedResult<PtiloNovelSummary>> searchNovels({
    required String query,
    String sort = 'date_desc',
    String searchTarget = 'partial',
    int limit = 20,
    int offset = 0,
    String? cursor,
  }) async {
    final resp = await transport.invoke('search.novels', {
      'query': query,
      'sort': sort,
      'searchTarget': searchTarget,
      'limit': limit,
      'offset': offset,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedNovels(resp);
  }

  // ── Artwork Detail, Related, Comments, Bookmarks ──

  Future<PtiloIllustDetail> getIllustrationDetail(int illustId) async {
    final resp = await transport.invoke('illustration.detail', {
      'illustId': illustId,
    });
    _ensureOk(resp);
    return PtiloIllustDetail.fromJson(_unwrapDataMap(resp));
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getRelatedIllustrations(
    int illustId, {
    int limit = 18,
    String? cursor,
  }) async {
    final resp = await transport.invoke('illustration.related', {
      'illustId': illustId,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<List<PtiloIllustComment>> getIllustComments(int illustId) async {
    final resp = await transport.invoke('illustration.comments', {
      'illustId': illustId,
    });
    _ensureOk(resp);
    return _unwrapDataList(resp)
        .map(PtiloIllustComment.fromJson)
        .toList(growable: false);
  }

  Future<void> postIllustComment(int illustId, String comment) async {
    final resp = await transport.invoke('illustration.comment.add', {
      'illustId': illustId,
      'comment': comment,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> listBookmarks({
    int limit = 30,
    int? maxBookmarkId,
  }) async {
    final resp = await transport.invoke('bookmark.list', {
      'limit': limit,
      if (maxBookmarkId != null) 'maxBookmarkId': maxBookmarkId,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<void> addBookmark(int illustId, {String restrict = 'public'}) async {
    final resp = await transport.invoke('bookmark.add', {
      'illustId': illustId,
      'restrict': restrict,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<void> removeBookmark(int illustId) async {
    final resp = await transport.invoke('bookmark.remove', {
      'illustId': illustId,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  // ── User / Artist ──

  Future<PtiloUserDetail> getUserProfile(
    int userId, {
    bool forceRefresh = false,
  }) async {
    final resp = await transport.invoke('user.detail', {
      'userId': userId,
      if (forceRefresh) 'forceRefresh': true,
    });
    _ensureOk(resp);
    return PtiloUserDetail.fromJson(_unwrapDataMap(resp));
  }

  // The legacy RPC accepts `cursor`; Rust user.* currently reads the offset
  // carried inside the same Pixiv continuation URL.
  int? _artistCursorOffset(String? cursor) => cursor == null
      ? null
      : int.tryParse(Uri.tryParse(cursor)?.queryParameters['offset'] ?? '');

  Future<PtiloPagedResult<PtiloIllustSummary>> getUserIllustrations(
    int userId, {
    int limit = 30,
    bool forceRefresh = false,
    String? cursor,
  }) async {
    final resp = await transport.invoke('user.illustrations', {
      'userId': userId,
      'limit': limit,
      if (forceRefresh) 'forceRefresh': true,
      if (cursor != null) 'cursor': cursor,
      if (_artistCursorOffset(cursor) case final offset?) 'offset': offset,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getUserManga(
    int userId, {
    int limit = 30,
    bool forceRefresh = false,
    String? cursor,
  }) async {
    final resp = await transport.invoke('user.manga', {
      'userId': userId,
      'limit': limit,
      if (forceRefresh) 'forceRefresh': true,
      if (cursor != null) 'cursor': cursor,
      if (_artistCursorOffset(cursor) case final offset?) 'offset': offset,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloNovelSummary>> getUserNovels(
    int userId, {
    int limit = 30,
    bool forceRefresh = false,
    String? cursor,
  }) async {
    final resp = await transport.invoke('user.novels', {
      'userId': userId,
      'limit': limit,
      if (forceRefresh) 'forceRefresh': true,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedNovels(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getUserBookmarks(
    int userId, {
    int limit = 30,
    bool forceRefresh = false,
    int? maxBookmarkId,
  }) async {
    final resp = await transport.invoke('user.bookmarks', {
      'userId': userId,
      'limit': limit,
      if (forceRefresh) 'forceRefresh': true,
      if (maxBookmarkId != null) 'maxBookmarkId': maxBookmarkId,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<void> followUser(int userId, {String restrict = 'public'}) async {
    final resp = await transport.invoke('user.follow', {
      'userId': userId,
      'restrict': restrict,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<void> unfollowUser(int userId) async {
    final resp = await transport.invoke('user.unfollow', {'userId': userId});
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  // ── Novels ──

  Future<PtiloPagedResult<PtiloNovelSummary>> getRecommendedNovels({
    int limit = 30,
    String? cursor,
  }) async {
    final resp = await transport.invoke('novel.recommended', {
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedNovels(resp);
  }

  Future<PtiloPagedResult<PtiloNovelSummary>> getFollowingNovels({
    String restrict = 'all',
    int limit = 30,
    String? cursor,
  }) async {
    final resp = await transport.invoke('novel.following', {
      'restrict': restrict,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedNovels(resp);
  }

  Future<PtiloNovelRead> readNovel(int novelId) async {
    final resp = await transport.invoke('novel.read', {'novelId': novelId});
    _ensureOk(resp);
    return PtiloNovelRead.fromJson(_unwrapDataMap(resp));
  }

  /// 调用 Rust 引擎执行智能搜索路由解析（URL / 前缀 ID / 纯数字）。
  Future<({String kind, String id})?> parseSmartSearchRoute(
    String input,
  ) async {
    final resp = await transport.invoke('search.parse_smart_route', {
      'input': input,
    });
    if (!resp.ok) return null;
    final data = _unwrapDataMap(resp);
    if (data['matched'] != true) return null;
    return (
      kind: (data['kind'] as String?) ?? 'artwork',
      id: (data['id'] as String?) ?? '',
    );
  }

  /// 调用 Rust 引擎执行跨系列小说自然数字排序与 TXT/Markdown 合并导出。
  Future<({int chapterCount, int charCount, String text})> mergeNovels({
    required List<Map<String, Object?>> items,
    bool smartSort = true,
    String format = 'txt',
    String? outputPath,
  }) async {
    final resp = await transport.invoke('novel.merge', {
      'items': items,
      'smartSort': smartSort,
      'format': format,
      if (outputPath != null) 'outputPath': outputPath,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    return (
      chapterCount: (data['chapterCount'] as num?)?.toInt() ?? items.length,
      charCount: (data['charCount'] as num?)?.toInt() ?? 0,
      text: (data['text'] as String?) ?? '',
    );
  }

  /// 调用 Rust 引擎预览/规划带非法字符清洗的下载路径。
  Future<String> planDownloadPath({
    required String template,
    required String source,
    required String artist,
    required String id,
    required String title,
    int page = 0,
    String ext = 'png',
  }) async {
    final resp = await transport.invoke('download.plan_path', {
      'template': template,
      'source': source,
      'artist': artist,
      'id': id,
      'title': title,
      'page': page,
      'ext': ext,
    });
    _ensureOk(resp);
    return (_unwrapDataMap(resp)['path'] as String?) ?? '';
  }

  /// 调用 Rust 引擎执行多源 Booru HTTP 检索（自动按站点标签上限拆包并本地二次过滤）。
  Future<Map<String, Object?>> searchBooru({
    required String engine,
    required String baseUrl,
    required List<String> tags,
    int page = 1,
    int limit = 30,
  }) async {
    final resp = await transport.invoke('booru.search', {
      'engine': engine,
      'baseUrl': baseUrl,
      'tags': tags,
      'page': page,
      'limit': limit,
    });
    _ensureOk(resp);
    return _unwrapDataMap(resp);
  }

  /// 调用 Rust 引擎执行按需本地标签池采集（分页抓取 Booru 并落盘 SQLite 5 表）。
  Future<Map<String, Object?>> collectLocalPool({
    required String poolId,
    required String engine,
    required String baseUrl,
    required List<String> tags,
    int maxPages = 3,
    int limitPerPage = 40,
  }) async {
    final resp = await transport.invoke('pool.collect', {
      'poolId': poolId,
      'engine': engine,
      'baseUrl': baseUrl,
      'tags': tags,
      'maxPages': maxPages,
      'limitPerPage': limitPerPage,
    });
    _ensureOk(resp);
    return _unwrapDataMap(resp);
  }

  /// 调用 Rust 引擎执行原生 DoH IPv4 解析与延迟探测。
  Future<Map<String, Object?>> dohResolve(
    String host, {
    String? endpoint,
  }) async {
    final resp = await transport.invoke('network.doh_resolve', {
      'host': host,
      if (endpoint != null) 'endpoint': endpoint,
    });
    _ensureOk(resp);
    return _unwrapDataMap(resp);
  }

  // ── History ──

  Future<List<PtiloBrowseHistoryItem>> listBrowseHistory({
    int limit = 60,
  }) async {
    final resp = await transport.invoke('history.list', {'limit': limit});
    _ensureOk(resp);
    return _unwrapDataList(resp)
        .map(PtiloBrowseHistoryItem.fromJson)
        .toList(growable: false);
  }

  Future<void> clearBrowseHistory() async {
    final resp = await transport.invoke('history.clear');
    _ensureOk(resp);
  }

  // ── Keep, Watch Later, Mute, Local Pools, Gestures ──

  Future<Set<int>> listKeptIds({int? accountId, String? sourceId}) async {
    final resp = await transport.invoke('keep.list', {
      if (accountId != null) 'accountId': accountId,
      if (sourceId != null) 'sourceId': sourceId,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final items = data['items'] as List<Object?>? ?? const [];
    final out = <int>{};
    for (final item in items.whereType<Map<String, Object?>>()) {
      if (item['artworkId'] is num) {
        out.add((item['artworkId']! as num).toInt());
      } else if (item['nativeId'] is String) {
        final parsed = int.tryParse(item['nativeId']! as String);
        if (parsed != null) out.add(parsed);
      }
    }
    return out;
  }

  Future<Set<String>> listKeptKeys({
    int accountId = 0,
    String? sourceId,
  }) async {
    final resp = await transport.invoke('keep.list', {
      'accountId': accountId,
      if (sourceId != null) 'sourceId': sourceId,
    });
    _ensureOk(resp);
    final data = _unwrapDataMap(resp);
    final items = data['items'] as List<Object?>? ?? const [];
    final out = <String>{};
    for (final item in items.whereType<Map<String, Object?>>()) {
      final canonical = item['canonicalKey'] as String?;
      if (canonical != null && canonical.isNotEmpty) {
        out.add(canonical);
        continue;
      }
      final sid = (item['sourceId'] as String?) ?? 'pixiv';
      final nid = item['nativeId']?.toString() ?? item['artworkId']?.toString();
      if (nid != null && nid.isNotEmpty) {
        out.add('$sid:$nid');
      }
    }
    return out;
  }

  Future<PtiloKeepStatus> toggleKeep(
    int artworkId, {
    int accountId = 0,
    String sourceId = 'pixiv',
    String? nativeId,
  }) async {
    final resp = await transport.invoke('keep.toggle', {
      'accountId': accountId,
      'sourceId': sourceId,
      if (nativeId != null && nativeId.isNotEmpty) 'nativeId': nativeId,
      'artworkId': artworkId,
    });
    _ensureOk(resp);
    return PtiloKeepStatus.fromJson(_unwrapDataMap(resp));
  }

  Future<List<PtiloWatchLaterItem>> listWatchLater({int accountId = 0}) async {
    final resp = await transport.invoke('watch_later.list', {
      'accountId': accountId,
    });
    _ensureOk(resp);
    return _unwrapDataList(resp)
        .map(PtiloWatchLaterItem.fromJson)
        .toList(growable: false);
  }

  Future<void> addWatchLater({
    required int workId,
    required String title,
    required String authorName,
    String workType = 'illust',
    String coverUrl = '',
    int accountId = 0,
  }) async {
    final resp = await transport.invoke('watch_later.add', {
      'accountId': accountId,
      'workId': workId,
      'workType': workType,
      'title': title,
      'authorName': authorName,
      'coverUrl': coverUrl,
    });
    _ensureOk(resp);
  }

  Future<void> removeWatchLater(
    int workId, {
    String workType = 'illust',
    int accountId = 0,
  }) async {
    final resp = await transport.invoke('watch_later.remove', {
      'accountId': accountId,
      'workId': workId,
      'workType': workType,
    });
    _ensureOk(resp);
  }

  Future<void> clearAccountKeeps(int accountId) async {
    final resp = await transport.invoke('keep.clear_account', {
      'accountId': accountId,
    });
    _ensureOk(resp);
  }

  Future<void> clearAccountWatchLater(int accountId) async {
    final resp = await transport.invoke('watch_later.clear_account', {
      'accountId': accountId,
    });
    _ensureOk(resp);
  }

  Future<void> clearAccountBookmarkStates(int accountId) async {
    final resp = await transport.invoke('bookmark_state.clear_account', {
      'accountId': accountId,
    });
    _ensureOk(resp);
  }

  Future<PtiloMuteSnapshot> getMutes() async {
    final resp = await transport.invoke('mute.list');
    _ensureOk(resp);
    final map = resp.result as Map<String, Object?>? ?? const {};
    final tagItems =
        (map['tags'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    final userItems =
        (map['users'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    final workItems =
        (map['works'] as Map<String, Object?>?)?['data'] as List<Object?>? ??
        const [];
    return PtiloMuteSnapshot(
      tags: [
        for (final t in tagItems.whereType<Map<String, Object?>>())
          if (t['tagName'] is String) t['tagName']! as String,
      ],
      userIds: [
        for (final u in userItems.whereType<Map<String, Object?>>())
          if (u['userId'] is num) (u['userId']! as num).toInt(),
      ],
      workIds: [
        for (final w in workItems.whereType<Map<String, Object?>>())
          if (w['workId'] is num) (w['workId']! as num).toInt(),
      ],
    );
  }

  Future<void> addMuteTag(String tag) async {
    final resp = await transport.invoke('mute.tag.add', {'tag': tag});
    _ensureOk(resp);
  }

  Future<void> removeMuteTag(String tag) async {
    final resp = await transport.invoke('mute.tag.remove', {'tag': tag});
    _ensureOk(resp);
  }

  Future<void> addMuteUser(int userId, {String userName = ''}) async {
    final resp = await transport.invoke('mute.user.add', {
      'userId': userId,
      'userName': userName,
    });
    _ensureOk(resp);
  }

  Future<void> removeMuteUser(int userId) async {
    final resp = await transport.invoke('mute.user.remove', {'userId': userId});
    _ensureOk(resp);
  }

  Future<void> addMuteWork(
    int workId, {
    String workType = 'illust',
    String title = '',
  }) async {
    final resp = await transport.invoke('mute.work.add', {
      'workId': workId,
      'workType': workType,
      'title': title,
    });
    _ensureOk(resp);
  }

  Future<void> removeMuteWork(int workId, {String workType = 'illust'}) async {
    final resp = await transport.invoke('mute.work.remove', {
      'workId': workId,
      'workType': workType,
    });
    _ensureOk(resp);
  }

  Future<List<PtiloLocalPoolSummary>> listLocalPools({String? sourceId}) async {
    final resp = await transport.invoke('pool.list', {
      if (sourceId != null) 'sourceId': sourceId,
    });
    _ensureOk(resp);
    return _unwrapDataList(resp)
        .map(PtiloLocalPoolSummary.fromJson)
        .toList(growable: false);
  }

  Future<PtiloLocalPoolSummary> createLocalPool({
    required String sourceId,
    required String seedQuery,
    required String name,
  }) async {
    final resp = await transport.invoke('pool.create', {
      'sourceId': sourceId,
      'seedQuery': seedQuery,
      'name': name,
    });
    _ensureOk(resp);
    return PtiloLocalPoolSummary.fromJson(resp.result! as Map<String, Object?>);
  }

  Future<void> deleteLocalPool(String poolId) async {
    final resp = await transport.invoke('pool.delete', {'poolId': poolId});
    _ensureOk(resp);
  }

  Future<List<PtiloGestureTemplate>> listGestureTemplates() async {
    final resp = await transport.invoke('gesture.templates');
    _ensureOk(resp);
    final list = resp.result as List<Object?>? ?? const [];
    return list
        .whereType<Map<String, Object?>>()
        .map(PtiloGestureTemplate.fromJson)
        .toList(growable: false);
  }

  Future<Map<String, Object?>> getGestureConfig() async {
    final resp = await transport.invoke('gesture.config.get');
    _ensureOk(resp);
    final res = resp.result;
    if (res is Map) return res.cast<String, Object?>();
    return const <String, Object?>{};
  }

  Future<Map<String, Object?>> setGestureConfig(
    Map<String, Object?> config,
  ) async {
    final resp = await transport.invoke('gesture.config.set', {
      'config': config,
    });
    _ensureOk(resp);
    final res = resp.result;
    if (res is Map) return res.cast<String, Object?>();
    return const <String, Object?>{};
  }

  Future<Map<String, Object?>> previewGesturePoints(
    List<Map<String, Object?>> points, {
    List<String> activeScopes = const ['global'],
  }) async {
    final resp = await transport.invoke('gesture.preview', {
      'points': points,
      'activeScopes': activeScopes,
    });
    _ensureOk(resp);
    final res = resp.result;
    if (res is Map) return res.cast<String, Object?>();
    return const <String, Object?>{};
  }

  Future<Map<String, Object?>> recognizeGesturePoints(
    List<Map<String, Object?>> points, {
    List<String> activeScopes = const ['global'],
  }) async {
    final resp = await transport.invoke('gesture.recognize', {
      'points': points,
      'activeScopes': activeScopes,
    });
    _ensureOk(resp);
    final res = resp.result;
    if (res is Map) return res.cast<String, Object?>();
    return const <String, Object?>{};
  }

  Future<PtiloGestureRecognition> recognizeGesture(
    List<({double x, double y})> points, {
    bool preview = false,
  }) async {
    final resp = await transport.invoke(
      preview ? 'gesture.preview' : 'gesture.recognize',
      {
        'preview': preview,
        'points': [
          for (final p in points) {'x': p.x, 'y': p.y, 'timestampMs': 0},
        ],
      },
    );
    _ensureOk(resp);
    return PtiloGestureRecognition.fromJson(
      resp.result! as Map<String, Object?>,
    );
  }

  PtiloRustFrbTransport? get _directRustTransport {
    final current = transport;
    if (current is PtiloRustFrbTransport) return current;
    if (current is PtiloBackendRouter &&
        current.rustTransport is PtiloRustFrbTransport) {
      return current.rustTransport as PtiloRustFrbTransport;
    }
    return null;
  }

  /// 优先走 Rust 直连快速通道（零 JSON 编解码 + 12 路并发 + Singleflight 去重），
  /// 非 Rust 传输层（如单测回环桩）自动走统一 RPC 通道。
  Future<PtiloCachedImage> fetchImageToCache(String url) async {
    final direct = _directRustTransport;
    if (direct != null) {
      return direct.fetchImageDirect(url);
    }
    final resp = await transport.invoke('media.fetch_image', {'url': url});
    _ensureOk(resp);
    return PtiloCachedImage.fromJson(resp.result! as Map<String, Object?>);
  }

  /// 批量预取发现页/瀑布流缩略图（零 JSON 直连优先，自动回退 RPC）。
  Future<int> prefetchImagesToCache(List<String> urls, {int maxCount = 12}) async {
    if (urls.isEmpty) return 0;
    final direct = _directRustTransport;
    if (direct != null) {
      return direct.prefetchImagesDirect(urls, maxCount: maxCount);
    }
    final resp = await transport.invoke('media.prefetch_images', {
      'urls': urls,
      'maxCount': maxCount,
    });
    if (!resp.ok) return 0;
    return (_unwrapDataMap(resp)['scheduled'] as num?)?.toInt() ?? 0;
  }

  // ── Internal helpers ──

  void _ensureOk(PtiloBridgeResponse response) {
    if (!response.ok) {
      throw response.error ??
          const PtiloBridgeError(code: 'BRIDGE_ERROR', message: '桥接调用失败');
    }
  }

  void _ensureEnvelopeOk(PtiloBridgeResponse response) {
    final env = response.result;
    if (env is Map<String, Object?> && env['ok'] == false) {
      final err = env['error'] as Map<String, Object?>?;
      throw PtiloBridgeError(
        code: (err?['code'] as String?) ?? 'PTILO_ERROR',
        message: (err?['message'] as String?) ?? '操作失败',
        retryable: (err?['retryable'] as bool?) ?? false,
      );
    }
  }

  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response) {
    _ensureEnvelopeOk(response);
    final env = response.result as Map<String, Object?>?;
    final data = env?['data'];
    if (data is Map<String, Object?>) return data;
    return const {};
  }

  List<Map<String, Object?>> _unwrapDataList(PtiloBridgeResponse response) {
    _ensureEnvelopeOk(response);
    final env = response.result as Map<String, Object?>?;
    final data = env?['data'];
    if (data is List<Object?>) {
      return data.whereType<Map<String, Object?>>().toList(growable: false);
    }
    return const [];
  }

  PtiloPagedResult<PtiloIllustSummary> _unwrapPagedIllusts(
    PtiloBridgeResponse response,
  ) {
    final data = _unwrapDataMap(response);
    final raw = data['items'] as List<Object?>? ?? const [];
    return PtiloPagedResult(
      items: raw
          .whereType<Map<String, Object?>>()
          .map(PtiloIllustSummary.fromJson)
          .toList(growable: false),
      nextCursor: data['nextCursor'] as String?,
    );
  }

  PtiloPagedResult<PtiloNovelSummary> _unwrapPagedNovels(
    PtiloBridgeResponse response,
  ) {
    final data = _unwrapDataMap(response);
    final raw = data['items'] as List<Object?>? ?? const [];
    return PtiloPagedResult(
      items: raw
          .whereType<Map<String, Object?>>()
          .map(PtiloNovelSummary.fromJson)
          .toList(growable: false),
      nextCursor: data['nextCursor'] as String?,
    );
  }
}
