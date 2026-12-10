import 'dart:async';
import 'dart:convert';
import 'dart:isolate';

import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'pawchive_creators_disk_cache.dart';
import 'pawchive_models.dart';
import 'pawchive_post_mapper.dart';
import 'prisma_http_transport.dart';

/// Pawchive 真实 HTTP 内容源适配器。
/// 完整复刻 `vendor/Prisma/lib/sources/artist/pawchive_provider.dart` 的 API v1 协议、
/// 0-based 分页、多域名分离（`pawchive.pw` / `img.pawchive.pw` / `file.pawchive.pw`）、
/// 媒体类型识别、多附件/云盘提取、详情缓存、评论与创作者接口。
final class PawchiveSourceAdapter
    implements
        ContentSource,
        MediaHeaderProvider,
        WorkCommentProvider,
        CreatorArchiveProvider {
  PawchiveSourceAdapter({
    PrismaHttpTransport? transport,
    ContentSourceDescriptor? descriptor,
    int maxDetailCacheEntries = 250,
    Duration creatorsCacheTtl = const Duration(minutes: 30),
    PawchiveCreatorsDiskCache? diskCache,
  }) : _diskCache = diskCache,
       _transport = transport ?? DartIoPrismaHttpTransport(),
       descriptor = descriptor ?? defaultDescriptor,
       _maxDetailCacheEntries = maxDetailCacheEntries,
       _creatorsCacheTtl = creatorsCacheTtl;

  static const ContentSourceDescriptor defaultDescriptor =
      ContentSourceDescriptor(
        id: 'pawchive',
        displayName: 'Pawchive',
        category: ContentSourceCategory.creatorArchive,
        baseUrl: PawchiveEndpoints.defaultBaseUrl,
        originProvider: 'prisma',
        description:
            '创作者聚合归档（https://pawchive.pw · Patreon / Fanbox / 多附件 / 评论 / 创作者接口）',
        capabilities: ProviderCapabilities(
          creatorArchives: CapabilitySupport.native,
          multiAttachments: CapabilitySupport.native,
          md5Deduplication: CapabilitySupport.emulated,
        ),
        supportedServices: [
          CreatorArchiveService.all,
          CreatorArchiveService.patreon,
          CreatorArchiveService.fanbox,
          CreatorArchiveService.fantia,
          CreatorArchiveService.gumroad,
          CreatorArchiveService.subscribestar,
          CreatorArchiveService.discord,
        ],
        accentColorHex: 0xFF6A5ACD,
        zeroBasedPagination: true,
      );

  static const List<String> defaultTagVocabulary = [
    'fanbox',
    'patreon',
    'fantia',
    'psd',
    'ptilopsis',
  ];

  final PrismaHttpTransport _transport;
  @override
  final ContentSourceDescriptor descriptor;
  final int _maxDetailCacheEntries;
  final Duration _creatorsCacheTtl;

  final Map<String, MediaWork> _detailCache = {};
  final Map<String, List<SourceWorkComment>> _commentsCache = {};
  List<SourceCreatorProfile>? _cachedCreators;
  DateTime? _lastCreatorsFetchAt;
  final PawchiveCreatorsDiskCache? _diskCache;
  Future<List<SourceCreatorProfile>?>? _diskRead;
  Future<List<SourceCreatorProfile>>? _creatorsInflight;
  final StreamController<void> _refreshedController =
      StreamController<void>.broadcast();

  /// 网络刷新成功（全量列表已更新）时触发，供 UI 静默重拉。
  Stream<void> get creatorsRefreshed => _refreshedController.stream;

  void clearCaches() {
    _detailCache.clear();
    _commentsCache.clear();
    _cachedCreators = null;
    _lastCreatorsFetchAt = null;
  }

  MediaWork? peekCachedDetail(String workId) {
    final key = _canonicalPostKey(workId);
    if (key == null) return null;
    return _detailCache[key];
  }

  @override
  TranslatedSiteQuery translateQuery(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  }) {
    final effectiveBase = _resolveBaseUrl(credentials);
    final q = query.query.trim();
    final offset = query.page.clamp(0, 999999) * query.limit;
    final uri = Uri.parse('$effectiveBase/api/v1/posts').replace(
      queryParameters: {
        if (q.isNotEmpty) 'q': q,
        'o': '$offset',
      },
    );
    final notes = <String>[];
    if (query.creatorService != CreatorArchiveService.all) {
      notes.add(
        '已按平台筛选：${query.creatorService.label}（/api/v1/posts 响应后按 service 过滤）',
      );
    }
    final wire = [
      if (query.creatorService != CreatorArchiveService.all)
        'service:${query.creatorService.name}',
      if (q.isNotEmpty) q,
    ].join(' ');
    return TranslatedSiteQuery(
      sourceId: descriptor.id,
      effectiveBaseUrl: effectiveBase,
      wireQuery: wire,
      requestPreview: uri.toString(),
      notes: notes,
    );
  }

  @override
  Future<SourceSearchResult> search(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  }) async {
    final effectiveBase = _resolveBaseUrl(credentials);
    final translated = translateQuery(query, credentials: credentials);
    final uri = Uri.parse(translated.requestPreview);
    final response = await _transport.get(
      uri,
      headers: _requestHeaders(effectiveBase, credentials),
    );
    final rawPosts = PawchivePostMapper.extractPostItems(response.parseJson());
    final mapped = <MediaWork>[];

    for (final raw in rawPosts.whereType<Map>()) {
      final json = Map<String, dynamic>.from(raw);
      final service = (json['service'] ?? 'fanbox').toString().trim();
      final artistId = (json['user'] ?? '').toString().trim();
      final work = PawchivePostMapper.mapPostToMediaWork(
        json,
        sourceId: descriptor.id,
        sourceDisplayName: descriptor.displayName,
        service: service,
        artistId: artistId,
        baseUrl: effectiveBase,
        cachedCreators: _cachedCreators,
      );
      if (work == null) continue;
      if (query.creatorService != CreatorArchiveService.all &&
          work.creatorService != query.creatorService) {
        continue;
      }
      if (query.hideAi && work.isAi) continue;
      if (query.minScore != null && work.score < query.minScore!) continue;
      mapped.add(work);
    }

    if (query.sort == 'popular_desc') {
      mapped.sort((a, b) => b.score.compareTo(a.score));
    }

    return SourceSearchResult(
      sourceId: descriptor.id,
      translated: translated,
      works: mapped,
      totalEstimate: mapped.length,
      hasNextPage: query.limit > 0 && rawPosts.length >= query.limit,
    );
  }

  @override
  Future<List<String>> autocompleteTags(String prefix, {int limit = 10}) async {
    final p = prefix.trim().toLowerCase();
    if (p.isEmpty) {
      return defaultTagVocabulary.take(limit).toList(growable: false);
    }
    return defaultTagVocabulary
        .where((t) => t.toLowerCase().contains(p))
        .take(limit)
        .toList(growable: false);
  }

  @override
  Future<MediaWork?> fetchWorkDetail(
    String workId, {
    SourceSiteCredentials? credentials,
  }) async {
    final parsed = _parsePostId(workId);
    if (parsed == null) return null;

    final postKey = '${parsed.service}:${parsed.artistId}:${parsed.postId}';
    final cached = _detailCache[postKey];
    if (cached != null) return cached;

    final effectiveBase = _resolveBaseUrl(credentials);
    final headers = _requestHeaders(effectiveBase, credentials);
    Map<String, dynamic>? postJson;

    try {
      final uri = Uri.parse(
        '$effectiveBase/api/v1/${parsed.service}/user/${parsed.artistId}/post/${parsed.postId}',
      );
      final resp = await _transport.get(uri, headers: headers);
      final decoded = resp.parseJson();
      if (decoded is Map) {
        final rawMap = Map<String, dynamic>.from(decoded);
        final nested = rawMap['post'];
        postJson = nested is Map
            ? Map<String, dynamic>.from(nested)
            : rawMap;
      }
    } catch (_) {
      // 对齐 PawchiveProvider.getPost：单帖接口失败时回退至创作者帖子列表查找。
      try {
        final fallbackUri = Uri.parse(
          '$effectiveBase/api/v1/${parsed.service}/user/${parsed.artistId}/posts',
        ).replace(queryParameters: const {'o': '0'});
        final resp = await _transport.get(fallbackUri, headers: headers);
        final items = PawchivePostMapper.extractPostItems(resp.parseJson());
        for (final item in items.whereType<Map>()) {
          final map = Map<String, dynamic>.from(item);
          final id = (map['id'] ?? map['post_id'] ?? '').toString();
          if (id == parsed.postId) {
            postJson = map;
            break;
          }
        }
      } catch (_) {}
    }

    if (postJson == null) return null;

    final mapped = PawchivePostMapper.mapPostToMediaWork(
      postJson,
      sourceId: descriptor.id,
      sourceDisplayName: descriptor.displayName,
      service: parsed.service,
      artistId: parsed.artistId,
      baseUrl: effectiveBase,
      cachedCreators: _cachedCreators,
    );
    if (mapped == null) return null;

    final comments = await fetchWorkComments(
      postKey,
      credentials: credentials,
    );
    final enriched = mapped.copyWith(comments: comments);
    _storeDetailCache(postKey, enriched);
    return enriched;
  }

  @override
  Future<List<SourceWorkComment>> fetchWorkComments(
    String workId, {
    SourceSiteCredentials? credentials,
  }) async {
    final parsed = _parsePostId(workId);
    if (parsed == null) return const [];
    final postKey = '${parsed.service}:${parsed.artistId}:${parsed.postId}';
    final cached = _commentsCache[postKey];
    if (cached != null) return cached;

    final effectiveBase = _resolveBaseUrl(credentials);
    final uri = Uri.parse(
      '$effectiveBase/api/v1/${parsed.service}/user/${parsed.artistId}/post/${parsed.postId}/comments',
    );
    try {
      final resp = await _transport.get(
        uri,
        headers: _requestHeaders(effectiveBase, credentials),
      );
      final comments = PawchivePostMapper.parseComments(
        resp.parseJson(),
        postId: parsed.postId,
        sourceId: descriptor.id,
      );
      _storeCommentsCache(postKey, comments);
      return comments;
    } on PrismaHttpException catch (e) {
      if (e.statusCode == 404) {
        return const [];
      }
      return const [];
    } catch (_) {
      return const [];
    }
  }

  @override
  Map<String, String> mediaHeadersForWork(
    MediaWork work, {
    SourceSiteCredentials? credentials,
  }) {
    final effectiveBase = _resolveBaseUrl(credentials);
    return PrismaHttpHeaders.pawchiveMediaHeaders(referer: '$effectiveBase/');
  }

  @override
  Future<List<SourceCreatorProfile>> listCreators({
    CreatorArchiveService service = CreatorArchiveService.all,
    String? query,
    int page = 1,
    int limit = 30,
    SourceSiteCredentials? credentials,
  }) async {
    final all = await _ensureCreatorsLoaded(credentials: credentials);
    final q = (query ?? '').trim().toLowerCase();
    final filtered = all
        .where((creator) {
          final s = creator.service.toLowerCase();
          if (s != 'patreon' && s != 'fanbox') return false;
          if (service != CreatorArchiveService.all &&
              s != service.name.toLowerCase()) {
            return false;
          }
          if (q.isEmpty) return true;
          return creator.displayName.toLowerCase().contains(q) ||
              creator.id.toLowerCase().contains(q);
        })
        .toList(growable: false);

    final ranked = PawchivePostMapper.rankCreators(filtered, q);
    final offset = (page - 1).clamp(0, 999999) * limit;
    return ranked.skip(offset).take(limit).toList(growable: false);
  }

  @override
  Future<SourceCreatorProfile?> getCreatorProfile(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  }) async {
    final creators = await _ensureCreatorsLoaded(credentials: credentials);
    final s = service.trim().toLowerCase();
    final id = artistId.trim().toLowerCase();
    for (final creator in creators) {
      if (creator.service.toLowerCase() == s &&
          creator.id.toLowerCase() == id) {
        return creator;
      }
    }
    return null;
  }

  @override
  Future<List<MediaWork>> fetchCreatorPosts(
    SourceCreatorPostsQuery query, {
    SourceSiteCredentials? credentials,
  }) async {
    final effectiveBase = _resolveBaseUrl(credentials);
    final offset = query.page.clamp(0, 999999) * query.limit;
    final uri = Uri.parse(
      '$effectiveBase/api/v1/${query.service}/user/${query.artistId}/posts',
    ).replace(
      queryParameters: {
        'o': '$offset',
        if (query.tagFilter != null && query.tagFilter!.isNotEmpty)
          'tag': query.tagFilter!,
        if (query.queryText != null && query.queryText!.isNotEmpty)
          'q': query.queryText!,
      },
    );
    final resp = await _transport.get(
      uri,
      headers: _requestHeaders(effectiveBase, credentials),
    );
    final items = PawchivePostMapper.extractPostItems(resp.parseJson());
    final mapped = <MediaWork>[];
    for (final item in items.whereType<Map>()) {
      final work = PawchivePostMapper.mapPostToMediaWork(
        Map<String, dynamic>.from(item),
        sourceId: descriptor.id,
        sourceDisplayName: descriptor.displayName,
        service: query.service,
        artistId: query.artistId,
        artistNameOverride: query.artistName,
        baseUrl: effectiveBase,
        cachedCreators: _cachedCreators,
      );
      if (work != null) {
        mapped.add(work);
      }
    }
    mapped.sort((a, b) {
      final da = a.publishedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      final db = b.publishedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      return db.compareTo(da);
    });
    return mapped;
  }

  @override
  Future<List<SourceCreatorTag>> fetchCreatorTags(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  }) async {
    final effectiveBase = _resolveBaseUrl(credentials);
    final uri = Uri.parse(
      '$effectiveBase/api/v1/$service/user/$artistId/tags',
    );
    try {
      final resp = await _transport.get(
        uri,
        headers: _requestHeaders(effectiveBase, credentials),
        timeout: const Duration(seconds: 15),
      );
      final data = resp.parseJson();
      if (data is List) {
        return data
            .whereType<Map>()
            .map(
              (item) => SourceCreatorTag(
                tag: (item['tag'] ?? '').toString(),
                postCount: (item['post_count'] as num?)?.toInt() ?? 0,
              ),
            )
            .where((t) => t.tag.isNotEmpty)
            .toList(growable: false);
      }
    } catch (_) {}
    return const [];
  }

  @override
  Future<List<SourceCreatorLink>> fetchCreatorLinks(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  }) async {
    final effectiveBase = _resolveBaseUrl(credentials);
    final uri = Uri.parse(
      '$effectiveBase/api/v1/$service/user/$artistId/links',
    );
    try {
      final resp = await _transport.get(
        uri,
        headers: _requestHeaders(effectiveBase, credentials),
        timeout: const Duration(seconds: 15),
      );
      final data = resp.parseJson();
      if (data is List) {
        return data
            .whereType<Map>()
            .map(
              (item) => SourceCreatorLink(
                id: (item['id'] ?? '').toString(),
                service: (item['service'] ?? '').toString(),
                name: (item['name'] ?? '').toString(),
                publicId: (item['public_id'] ?? '').toString(),
                indexedAt: PawchiveMediaClassifier.parseDate(item['indexed']),
                updatedAt: PawchiveMediaClassifier.parseDate(item['updated']),
              ),
            )
            .where((l) => l.id.isNotEmpty)
            .toList(growable: false);
      }
    } catch (_) {}
    return const [];
  }

  @override
  Future<List<SourceCreatorAnnouncement>> fetchCreatorAnnouncements(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  }) async {
    final effectiveBase = _resolveBaseUrl(credentials);
    final uri = Uri.parse(
      '$effectiveBase/api/v1/$service/user/$artistId/announcements',
    );
    try {
      final resp = await _transport.get(
        uri,
        headers: _requestHeaders(effectiveBase, credentials),
        timeout: const Duration(seconds: 15),
      );
      final data = resp.parseJson();
      if (data is List) {
        return data
            .whereType<Map>()
            .map(
              (item) => SourceCreatorAnnouncement(
                service: (item['service'] ?? '').toString(),
                userId: (item['user_id'] ?? '').toString(),
                content: (item['content'] ?? '').toString(),
                addedAt: PawchiveMediaClassifier.parseDate(item['added']),
                hash: (item['hash'] ?? '').toString(),
              ),
            )
            .where((a) => a.content.isNotEmpty)
            .toList(growable: false);
      }
    } catch (_) {}
    return const [];
  }

  Future<PawchiveHealthStatus> checkHealth({
    SourceSiteCredentials? credentials,
  }) async {
    final effectiveBase = _resolveBaseUrl(credentials);
    final startedAt = DateTime.now();
    try {
      final resp = await _transport.get(
        Uri.parse('$effectiveBase/api/v1/app_version'),
        headers: _requestHeaders(effectiveBase, credentials),
        timeout: const Duration(seconds: 10),
      );
      final version = resp.body.trim().isEmpty ? 'ok' : resp.body.trim();
      return PawchiveHealthStatus(
        online: true,
        pingMs: DateTime.now().difference(startedAt).inMilliseconds,
        apiVersion: 'pawchive-$version',
      );
    } catch (error) {
      return PawchiveHealthStatus(
        online: false,
        pingMs: DateTime.now().difference(startedAt).inMilliseconds,
        apiVersion: 'pawchive',
        errorMessage: error.toString(),
      );
    }
  }

  /// 冷启动：内存为空时先返回磁盘快照（stale），同时后台刷新；并发请求合并为一次。
  Future<List<SourceCreatorProfile>> _ensureCreatorsLoaded({
    SourceSiteCredentials? credentials,
  }) async {
    final disk = _diskCache;
    if (_cachedCreators == null && disk != null) {
      // 所有并发调用方共享同一次读盘，避免后到者落空去等网络。
      final first = _diskRead == null;
      final snapshot = await (_diskRead ??= disk.read());
      if (snapshot != null && snapshot.isNotEmpty) {
        _cachedCreators ??= snapshot; // _lastCreatorsFetchAt 为 null → 视为过期
        if (first) {
          unawaited(
            _fetchCreatorsDeduped(credentials).then((_) {}, onError: (_) {}),
          );
        }
        return _cachedCreators!;
      }
    }
    return _fetchCreatorsDeduped(credentials);
  }

  Future<List<SourceCreatorProfile>> _fetchCreatorsDeduped(
    SourceSiteCredentials? credentials,
  ) => _creatorsInflight ??= _fetchCreatorsFromNetwork(
    credentials: credentials,
  ).whenComplete(() => _creatorsInflight = null);

  Future<List<SourceCreatorProfile>> _fetchCreatorsFromNetwork({
    SourceSiteCredentials? credentials,
  }) async {
    final cached = _cachedCreators;
    final lastFetch = _lastCreatorsFetchAt;
    if (cached != null &&
        lastFetch != null &&
        DateTime.now().difference(lastFetch) < _creatorsCacheTtl) {
      return cached;
    }

    final effectiveBase = _resolveBaseUrl(credentials);
    try {
      final resp = await _transport.get(
        Uri.parse('$effectiveBase/api/v1/creators'),
        headers: _requestHeaders(effectiveBase, credentials),
        timeout: const Duration(seconds: 25),
      );
      final sourceId = descriptor.id;
      final List<SourceCreatorProfile> creators;
      if (resp.decodedJson != null) {
        // 测试/注入传输层已给出解码结果，直接映射。
        creators = PawchivePostMapper.parseCreators(
          resp.decodedJson,
          sourceId: sourceId,
          baseUrl: effectiveBase,
        );
      } else {
        // 全量创作者 JSON 体积大：解码 + 映射放到后台 isolate，避免 UI 掉帧。
        final body = resp.body;
        creators = await Isolate.run(() {
          final trimmed = body.trim();
          return PawchivePostMapper.parseCreators(
            trimmed.isEmpty ? null : jsonDecode(trimmed),
            sourceId: sourceId,
            baseUrl: effectiveBase,
          );
        });
      }
      _cachedCreators = creators;
      _lastCreatorsFetchAt = DateTime.now();
      if (_diskCache != null) unawaited(_diskCache.write(creators));
      if (!_refreshedController.isClosed) _refreshedController.add(null);
      return creators;
    } catch (error) {
      if (cached != null) return cached;
      rethrow;
    }
  }

  Map<String, String> _requestHeaders(
    String effectiveBase,
    SourceSiteCredentials? credentials,
  ) {
    return PrismaHttpHeaders.apiHeaders(
      extra: {
        'Referer': '$effectiveBase/',
        if (credentials != null && credentials.apiKey.trim().isNotEmpty)
          'Cookie': credentials.apiKey.trim(),
      },
    );
  }

  String _resolveBaseUrl(SourceSiteCredentials? credentials) {
    final custom = credentials?.customBaseUrl.trim() ?? '';
    if (custom.isNotEmpty) {
      return custom.replaceAll(RegExp(r'/+$'), '');
    }
    return descriptor.baseUrl.replaceAll(RegExp(r'/+$'), '');
  }

  ({String service, String artistId, String postId})? _parsePostId(
    String workId,
  ) {
    final parts = workId.split(':');
    if (parts.length < 3) return null;
    final service = parts[0].trim();
    final artistId = parts[1].trim();
    final postId = parts[2].trim();
    if (service.isEmpty || artistId.isEmpty || postId.isEmpty) return null;
    return (service: service, artistId: artistId, postId: postId);
  }

  String? _canonicalPostKey(String workId) {
    final parsed = _parsePostId(workId);
    if (parsed == null) return null;
    return '${parsed.service}:${parsed.artistId}:${parsed.postId}';
  }

  void _storeDetailCache(String key, MediaWork work) {
    if (_detailCache.length >= _maxDetailCacheEntries &&
        !_detailCache.containsKey(key)) {
      _detailCache.remove(_detailCache.keys.first);
    }
    _detailCache[key] = work;
  }

  void _storeCommentsCache(String key, List<SourceWorkComment> comments) {
    if (_commentsCache.length >= _maxDetailCacheEntries &&
        !_commentsCache.containsKey(key)) {
      _commentsCache.remove(_commentsCache.keys.first);
    }
    _commentsCache[key] = comments;
  }
}
