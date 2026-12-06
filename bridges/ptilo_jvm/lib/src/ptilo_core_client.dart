import 'ptilo_bridge_models.dart';
import 'ptilo_content_models.dart';
import 'ptilo_core_transport.dart';
import 'ptilo_daemon_locator.dart';

/// Ptilo 纯血 Kotlin 后端强类型薄客户端（ADR-0011）。
/// 统一封装发现/推荐/榜单/关注/搜索/详情/评论/收藏/画师/小说/Keep/稍后再看/屏蔽/
/// 多账号/按需标签池/手势识别与图片直连缓存代理。
final class PtiloCoreClient {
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

  Future<List<String>> searchAutocomplete(String word) async {
    if (word.trim().isEmpty) return const [];
    final resp = await transport.invoke('search.autocomplete', {'word': word});
    _ensureOk(resp);
    return [
      for (final item in _unwrapDataList(resp))
        if (item['name'] is String) item['name']! as String,
    ];
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> searchIllustrations({
    required String query,
    String contentType = 'all',
    String searchTarget = 'partial',
    String sort = 'popular_desc',
    String aiMode = 'all',
    String r18Mode = 'all',
    int? minBookmarks,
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
      'hideBookmarked': hideBookmarked,
      'limit': limit,
      'offset': offset,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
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

  Future<PtiloUserDetail> getUserProfile(int userId) async {
    final resp = await transport.invoke('user.detail', {'userId': userId});
    _ensureOk(resp);
    return PtiloUserDetail.fromJson(_unwrapDataMap(resp));
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getUserIllustrations(
    int userId, {
    int limit = 30,
    String? cursor,
  }) async {
    final resp = await transport.invoke('user.illustrations', {
      'userId': userId,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getUserManga(
    int userId, {
    int limit = 30,
    String? cursor,
  }) async {
    final resp = await transport.invoke('user.manga', {
      'userId': userId,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedIllusts(resp);
  }

  Future<PtiloPagedResult<PtiloNovelSummary>> getUserNovels(
    int userId, {
    int limit = 30,
    String? cursor,
  }) async {
    final resp = await transport.invoke('user.novels', {
      'userId': userId,
      'limit': limit,
      if (cursor != null) 'cursor': cursor,
    });
    _ensureOk(resp);
    return _unwrapPagedNovels(resp);
  }

  Future<PtiloPagedResult<PtiloIllustSummary>> getUserBookmarks(
    int userId, {
    int limit = 30,
    int? maxBookmarkId,
  }) async {
    final resp = await transport.invoke('user.bookmarks', {
      'userId': userId,
      'limit': limit,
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

  // ── History & Downloads ──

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

  Future<void> downloadIllustration(int illustId, {String? outputDir}) async {
    final resp = await transport.invoke('download.illust', {
      'illustId': illustId,
      if (outputDir != null) 'outputDir': outputDir,
    });
    _ensureOk(resp);
    _ensureEnvelopeOk(resp);
  }

  Future<List<PtiloDownloadTaskSummary>> listDownloadTasks() async {
    final resp = await transport.invoke('tasks.list');
    _ensureOk(resp);
    final env = resp.result as Map<String, Object?>?;
    final data = env?['data'];
    final rawList = switch (data) {
      List<Object?> list => list,
      Map<String, Object?> map => map['items'] as List<Object?>? ?? const [],
      _ => const <Object?>[],
    };
    return [
      for (final m in rawList.whereType<Map<String, Object?>>())
        PtiloDownloadTaskSummary(
          taskId: (m['taskId'] as String?) ?? '',
          title: (m['title'] as String?) ?? '',
          workId: (m['workId'] as num?)?.toInt() ?? 0,
          status: ((m['state'] ?? m['status']) as String? ?? 'pending')
              .toLowerCase(),
          outputPath: (m['destFilePath'] as String?) ?? '',
          progress: _calcProgress(
            (m['downloadedBytes'] as num?)?.toDouble() ?? 0,
            (m['totalBytes'] as num?)?.toDouble() ?? 0,
            (m['state'] as String?) ?? '',
          ),
          totalBytes: (m['totalBytes'] as num?)?.toInt() ?? 0,
        ),
    ];
  }

  Future<void> cancelDownloadTask(String taskId) async {
    final resp = await transport.invoke('tasks.cancel', {'taskId': taskId});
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
    final resp = await transport.invoke('mute.user.remove', {
      'userId': userId,
    });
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
    return PtiloLocalPoolSummary.fromJson(
      resp.result! as Map<String, Object?>,
    );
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

  Future<PtiloGestureRecognition> recognizeGesture(
    List<({double x, double y})> points, {
    bool preview = false,
  }) async {
    final resp = await transport.invoke('gesture.recognize', {
      'preview': preview,
      'points': [
        for (final p in points) {'x': p.x, 'y': p.y, 'timestampMs': 0},
      ],
    });
    _ensureOk(resp);
    return PtiloGestureRecognition.fromJson(
      resp.result! as Map<String, Object?>,
    );
  }

  /// 经纯血 Kotlin 图片缓存代理下载并落盘图片（继承 ECH / DirectSocket / Referer）。
  Future<PtiloCachedImage> fetchImageToCache(String url) async {
    final resp = await transport.invoke('media.fetch_image', {'url': url});
    _ensureOk(resp);
    return PtiloCachedImage.fromJson(resp.result! as Map<String, Object?>);
  }

  // ── Settings（纯血 Kotlin SettingsUseCases 持久化）──

  /// 读单个配置项。key 取值见后端 SettingsKeyAccess（如 `ui.theme`、`download.concurrent`）。
  Future<String?> getSetting(String key) async {
    final resp = await transport.invoke('settings.get', {'key': key});
    if (!resp.ok) return null;
    final data = _unwrapDataMap(resp);
    return data['value'] as String?;
  }

  /// 写单个配置项。后端返回 NOT_FOUND / INVALID_ARGUMENT 时抛错，由调用方决定是否回滚 UI。
  Future<void> setSetting(String key, String value) async {
    final resp = await transport.invoke('settings.set', {
      'key': key,
      'value': value,
    });
    _ensureOk(resp);
  }

  /// 导出为 Shaft 兼容 JSON（含桌面段，不含账号凭据）。
  Future<String> exportSettingsJson() async {
    final resp = await transport.invoke('settings.export');
    _ensureOk(resp);
    return _unwrapDataMap(resp)['json'] as String? ?? '{}';
  }

  /// 从 Shaft 兼容 JSON 导入。返回后端统计（保留未知字段数 / 剔除敏感键数 / 恢复账号数）。
  Future<Map<String, Object?>> importSettingsJson(String rawJson) async {
    final resp = await transport.invoke('settings.import', {'json': rawJson});
    _ensureOk(resp);
    return _unwrapDataMap(resp);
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

  Future<({bool ok, String message})> testSyncConnection() async {
    final resp = await transport.invoke('sync.test');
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
    })
  >
  runCloudSyncNow({String? conflictPolicy}) async {
    final resp = await transport.invoke('sync.now', {
      if (conflictPolicy != null) 'conflictPolicy': conflictPolicy,
    });
    _ensureOk(resp);
    final env = resp.result as Map<String, Object?>? ?? const {};
    final data = env['data'] as Map<String, Object?>? ?? const {};
    return (
      ok: (data['ok'] as bool?) ?? (env['ok'] as bool?) ?? false,
      direction: (data['direction'] as String?) ?? 'NO_OP',
      message: (data['message'] as String?) ?? '同步完成',
      lastTimestamp: (data['lastTimestamp'] as num?)?.toInt() ?? 0,
      lastSummary: (data['lastSummary'] as String?) ?? '',
    );
  }

  Future<({bool ok, String fullName, String message})> createGithubSyncRepo(
    String repoName,
  ) async {
    final resp = await transport.invoke('sync.github.create_repo', {
      'repoName': repoName,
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

  static double _calcProgress(double done, double total, String state) {
    if (state.toLowerCase() == 'completed') return 1.0;
    if (total <= 0) return 0.0;
    return (done / total).clamp(0.0, 1.0);
  }
}
