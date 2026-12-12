import 'dart:async';

import 'package:dio/dio.dart' show CancelToken;
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'package:module_prisma/src/creator_ui/creator_catalog_refreshable.dart';
import 'package:module_prisma/src/pawchive_source_adapter.dart';
import 'package:module_prisma/src/prisma_port/shim/backend.dart';

/// Bridges Venire's [PawchiveSourceAdapter] to [CreatorCatalogCapability]
/// (and legacy [ArtistProvider] during migration).
class PawchiveArtistBridge extends ContentProvider
    implements
        ArtistProvider,
        CreatorCatalogCapability,
        CreatorWorkSearchCapability,
        CreatorCatalogRefreshable {
  PawchiveArtistBridge(
    this._adapter, {
    Set<CreatorRef> initialFavorites = const {},
    Future<void> Function(Set<CreatorRef> favorites)? onFavoritesChanged,
  }) : _favorites = Set<CreatorRef>.from(initialFavorites),
       _onFavoritesChanged = onFavoritesChanged;

  final PawchiveSourceAdapter _adapter;
  final Set<CreatorRef> _favorites;
  final Future<void> Function(Set<CreatorRef> favorites)? _onFavoritesChanged;
  final StreamController<Set<CreatorRef>> _favoritesController =
      StreamController<Set<CreatorRef>>.broadcast();

  @override
  Stream<void> get catalogRefreshed => _adapter.creatorsRefreshed;

  static const providerId = 'pawchive';
  static const int _defaultWorksPageSize = 50;

  static ContentProviderConfig config({DateTime? now}) {
    final ts = now ?? DateTime.fromMillisecondsSinceEpoch(0);
    return ContentProviderConfig(
      id: providerId,
      name: 'Pawchive',
      baseUrl: PawchiveSourceAdapter.defaultDescriptor.baseUrl,
      apiType: 'pawchive',
      enabled: true,
      priority: 0,
      timeoutSeconds: 25,
      customHeaders: const {},
      createdAt: ts,
      updatedAt: ts,
    );
  }

  @override
  String get id => providerId;
  @override
  String get name => _adapter.descriptor.displayName;
  @override
  String get baseUrl => _adapter.descriptor.baseUrl;

  @override
  Set<TopPeriodFilter> get supportedTopPeriods => const {TopPeriodFilter.none};

  // ---------------- CreatorCatalogCapability ----------------

  @override
  Future<CreatorPage> listCreators({
    CreatorQuery query = const CreatorQuery(),
  }) async {
    final creators = await _adapter.listCreators(
      service: query.service,
      query: query.query.trim().isEmpty ? null : query.query.trim(),
      page: query.page,
      limit: query.limit,
    );
    final sorted = List<SourceCreatorProfile>.of(creators);
    switch (query.sort) {
      case CreatorCatalogSort.popularityDesc:
        break;
      case CreatorCatalogSort.updatedDesc:
        sorted.sort((a, b) {
          final da = a.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
          final db = b.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
          return db.compareTo(da);
        });
      case CreatorCatalogSort.nameAsc:
        sorted.sort(
          (a, b) => a.displayName.toLowerCase().compareTo(
            b.displayName.toLowerCase(),
          ),
        );
    }
    return CreatorPage(
      items: sorted.map(_toSummary).toList(growable: false),
      page: query.page,
      hasMore: creators.length >= query.limit,
    );
  }

  @override
  Future<CreatorWorksPage> searchWorks({
    required String query,
    CreatorArchiveService service = CreatorArchiveService.all,
    int page = 1,
    int limit = 30,
  }) async {
    final text = query.trim();
    if (text.isEmpty) {
      return const CreatorWorksPage(items: [], offset: 0, hasMore: false);
    }
    final result = await _adapter.search(
      SourceSearchQuery(
        sourceId: PawchiveSourceAdapter.defaultDescriptor.id,
        query: text,
        // SourceSearchQuery 的 page 从 0 起，目录分页从 1 起。
        page: page <= 0 ? 0 : page - 1,
        limit: limit,
        creatorService: service,
      ),
    );
    return CreatorWorksPage(
      items: result.works,
      offset: (page <= 0 ? 0 : page - 1) * limit,
      hasMore: result.works.length >= limit,
    );
  }

  @override
  Future<List<CreatorSummary>> recommendedCreators() async {
    final creators = await _adapter.listCreators(
      service: CreatorArchiveService.all,
      page: 1,
      limit: 12,
    );
    Future<CreatorSummary> withPreviews(SourceCreatorProfile c) async {
      try {
        final posts = await _adapter.fetchCreatorPosts(
          SourceCreatorPostsQuery(
            service: c.service,
            artistId: c.id,
            artistName: c.displayName,
            page: 0,
            limit: 4,
          ),
        );
        return _toSummary(
          c,
          previewWorks: posts
              .where((w) => w.previewUrl.isNotEmpty)
              .take(3)
              .toList(growable: false),
        );
      } catch (_) {
        return _toSummary(c);
      }
    }

    // 限并发 6 的分批并行：总耗时 ≈ ceil(N/6) 次往返，而不是 N 次串行。
    const batch = 6;
    final summaries = <CreatorSummary>[];
    for (var i = 0; i < creators.length; i += batch) {
      final end = (i + batch).clamp(0, creators.length);
      summaries.addAll(
        await Future.wait(creators.sublist(i, end).map(withPreviews)),
      );
    }
    return summaries;
  }

  @override
  Future<CreatorProfile> fetchCreator(CreatorRef ref) async {
    final results = await Future.wait([
      _adapter.getCreatorProfile(ref.service, ref.creatorId),
      _adapter.fetchCreatorTags(ref.service, ref.creatorId),
      _adapter.fetchCreatorLinks(ref.service, ref.creatorId),
      _adapter.fetchCreatorAnnouncements(ref.service, ref.creatorId),
    ]);
    final profile = results[0] as SourceCreatorProfile?;
    final tags = results[1] as List<SourceCreatorTag>;
    final links = results[2] as List<SourceCreatorLink>;
    final announcements = results[3] as List<SourceCreatorAnnouncement>;
    return CreatorProfile(
      ref: ref,
      name: profile?.name ?? ref.creatorId,
      displayName: profile?.displayName ?? ref.creatorId,
      url: profile?.url ?? '',
      avatarUrl: profile?.avatarUrl ?? '',
      bannerUrl: profile?.bannerUrl ?? '',
      postCount: profile?.postCount,
      updatedAt: profile?.updatedAt,
      tags: tags,
      links: links,
      announcements: announcements,
    );
  }

  @override
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  }) async {
    final page = offset < 0 ? 0 : offset ~/ _defaultWorksPageSize;
    final works = await _adapter.fetchCreatorPosts(
      SourceCreatorPostsQuery(
        service: ref.service,
        artistId: ref.creatorId,
        page: page,
        limit: _defaultWorksPageSize,
      ),
    );
    final filtered = works
        .where((w) => _matchesFilter(w, filter))
        .toList(growable: false);
    return CreatorWorksPage(
      items: filtered,
      offset: offset,
      hasMore: works.length >= _defaultWorksPageSize,
    );
  }

  @override
  Stream<Set<CreatorRef>> watchFavorites() async* {
    yield Set<CreatorRef>.unmodifiable(_favorites);
    yield* _favoritesController.stream;
  }

  @override
  Future<void> toggleFavorite(CreatorRef ref) async {
    if (!_favorites.remove(ref)) {
      _favorites.add(ref);
    }
    final snapshot = Set<CreatorRef>.unmodifiable(_favorites);
    _favoritesController.add(snapshot);
    if (_onFavoritesChanged != null) {
      await _onFavoritesChanged(snapshot);
    }
  }

  void replaceFavorites(Set<CreatorRef> next) {
    _favorites
      ..clear()
      ..addAll(next);
    _favoritesController.add(Set<CreatorRef>.unmodifiable(_favorites));
  }

  void dispose() {
    _favoritesController.close();
  }

  bool _matchesFilter(MediaWork work, CreatorWorkFilter filter) {
    return switch (filter) {
      CreatorWorkFilter.all => true,
      CreatorWorkFilter.images =>
        work.kind == MediaWorkKind.singleImage ||
            work.kind == MediaWorkKind.imageGallery ||
            work.kind == MediaWorkKind.chapteredManga,
      CreatorWorkFilter.video => work.kind == MediaWorkKind.audioVideo,
      CreatorWorkFilter.attachments => work.attachments.any(
        (a) => a.kind != 'photo' && a.kind != 'gif',
      ),
      CreatorWorkFilter.text =>
        work.kind == MediaWorkKind.novel ||
            (work.previewUrl.isEmpty &&
                work.originalUrl.isEmpty &&
                work.description.trim().isNotEmpty),
    };
  }

  CreatorSummary _toSummary(
    SourceCreatorProfile p, {
    List<MediaWork> previewWorks = const [],
  }) => CreatorSummary(
    ref: CreatorRef(
      providerId: providerId,
      service: p.service,
      creatorId: p.id,
    ),
    name: p.name,
    displayName: p.displayName,
    url: p.url,
    avatarUrl: p.avatarUrl,
    bannerUrl: p.bannerUrl,
    postCount: p.postCount,
    updatedAt: p.updatedAt,
    previewWorks: previewWorks,
  );

  // ---------------- ContentProvider ----------------

  @override
  Future<List<Post>> searchPosts({
    required List<String> tags,
    required int page,
    int limit = 50,
    String? rating,
    TopPeriodFilter topPeriod = TopPeriodFilter.none,
    CancelToken? cancelToken,
  }) async {
    final result = await _adapter.search(
      SourceSearchQuery(
        sourceId: _adapter.descriptor.id,
        query: tags.join(' '),
        page: page,
        limit: limit,
      ),
    );
    return result.works.map(_toPost).toList(growable: false);
  }

  @override
  Future<Post?> getPost(String id) async {
    final work = await _adapter.fetchWorkDetail(id);
    return work == null ? null : _toPost(work);
  }

  @override
  Future<ProviderHealth> checkHealth() async {
    final h = await _adapter.checkHealth();
    return ProviderHealth(
      providerId: providerId,
      status: h.online ? ProviderStatus.online : ProviderStatus.offline,
      pingMs: h.pingMs,
      lastCheckedAt: DateTime.now(),
      errorMessage: h.errorMessage,
      apiVersion: h.apiVersion,
    );
  }

  // ---------------- ArtistProvider ----------------

  @override
  Future<List<ArtistProfile>> listArtists({
    String? service,
    List<String>? services,
    String? query,
    ArtistSortOrder sort = ArtistSortOrder.popularityDesc,
    int page = 1,
    int limit = 30,
  }) async {
    final creators = await _adapter.listCreators(
      service: _resolveService(service, services),
      query: query,
      page: page,
      limit: limit,
    );
    return creators.map(_toProfile).toList(growable: false);
  }

  @override
  Future<List<ArtistProfile>> searchArtists(
    String query, {
    String? service,
    List<String>? services,
    ArtistSortOrder sort = ArtistSortOrder.popularityDesc,
    int page = 1,
    int limit = 30,
  }) => listArtists(
    service: service,
    services: services,
    query: query,
    sort: sort,
    page: page,
    limit: limit,
  );

  @override
  Future<List<Post>> getArtistPosts({
    required ArtistWorkQuery query,
    int page = 0,
    int limit = 50,
  }) async {
    final works = await _adapter.fetchCreatorPosts(
      SourceCreatorPostsQuery(
        service: query.service,
        artistId: query.artistId,
        artistName: query.artistName,
        page: page,
        limit: limit,
        queryText: query.queryText,
        tagFilter: query.tagFilter,
      ),
    );
    return works.map(_toPost).toList(growable: false);
  }

  @override
  Future<List<PostComment>> getArtistPostComments(
    String service,
    String artistId,
    String postId,
  ) async {
    final comments = await _adapter.fetchWorkComments(
      '$service:$artistId:$postId',
    );
    return comments
        .map(
          (c) => PostComment(
            id: c.id,
            postId: postId,
            providerId: providerId,
            authorName: c.authorName,
            body: c.body,
            createdAt: c.publishedAt ?? DateTime.fromMillisecondsSinceEpoch(0),
          ),
        )
        .toList(growable: false);
  }

  @override
  Future<List<ArtistTag>> getArtistTags(String service, String artistId) async {
    final tags = await _adapter.fetchCreatorTags(service, artistId);
    return tags
        .map((t) => ArtistTag(tag: t.tag, postCount: t.postCount))
        .toList(growable: false);
  }

  @override
  Future<List<ArtistLink>> getArtistLinks(
    String service,
    String artistId,
  ) async {
    final links = await _adapter.fetchCreatorLinks(service, artistId);
    return links
        .map(
          (l) => ArtistLink(
            id: l.id,
            service: l.service,
            name: l.name,
            publicId: l.publicId.isEmpty ? null : l.publicId,
            indexed: l.indexedAt,
            updated: l.updatedAt,
          ),
        )
        .toList(growable: false);
  }

  @override
  Future<List<ArtistAnnouncement>> getArtistAnnouncements(
    String service,
    String artistId,
  ) async {
    final items = await _adapter.fetchCreatorAnnouncements(service, artistId);
    return items
        .map(
          (a) => ArtistAnnouncement(
            service: a.service,
            userId: a.userId,
            content: a.content,
            hash: a.hash.isEmpty ? null : a.hash,
            added: a.addedAt,
          ),
        )
        .toList(growable: false);
  }

  @override
  Future<ArtistProfile?> getArtistProfile(
    String service,
    String artistId,
  ) async {
    final p = await _adapter.getCreatorProfile(service, artistId);
    return p == null ? null : _toProfile(p);
  }

  @override
  Future<int?> getArtistsCount({
    String? service,
    List<String>? services,
    String? query,
  }) async => null;

  // ---------------- mapping ----------------

  CreatorArchiveService _resolveService(
    String? service,
    List<String>? services,
  ) {
    final candidates = <String>[
      if (service != null && service.isNotEmpty) service,
      ...?services,
    ];
    if (candidates.length != 1) return CreatorArchiveService.all;
    final key = candidates.single.toLowerCase();
    for (final s in CreatorArchiveService.values) {
      if (s.name.toLowerCase() == key) return s;
    }
    return CreatorArchiveService.all;
  }

  ArtistProfile _toProfile(SourceCreatorProfile p) => ArtistProfile(
    id: p.id,
    providerId: providerId,
    service: p.service,
    name: p.name,
    displayName: p.displayName,
    url: p.url,
    avatarUrl: p.avatarUrl.isEmpty ? null : p.avatarUrl,
    bannerUrl: p.bannerUrl.isEmpty ? null : p.bannerUrl,
    updatedAt: p.updatedAt,
    postCount: p.postCount,
  );

  Post _toPost(MediaWork w) {
    final ratio = w.aspectRatio > 0 ? w.aspectRatio : 0.75;
    const width = 1000;
    final height = (width / ratio).round();
    final file = w.originalUrl.isNotEmpty ? w.originalUrl : w.previewUrl;
    return Post(
      id: w.id,
      providerId: providerId,
      providerName: w.sourceDisplayName,
      previewUrl: w.previewUrl,
      sampleUrl: w.previewUrl.isNotEmpty ? w.previewUrl : file,
      fileUrl: file,
      tags: w.tags,
      rating: w.rating.name,
      width: width,
      height: height,
      source: w.sourceUrl.isEmpty ? null : w.sourceUrl,
      createdAt: w.publishedAt ?? DateTime.fromMillisecondsSinceEpoch(0),
      fileType: w.primaryFileType,
      score: w.score,
      tagGroups: {
        'title': [w.title],
        'artist': [w.artistName],
        if (w.description.isNotEmpty) 'description': [w.description],
        'page_count': ['${w.pageCount}'],
        if (w.pageUrls.isNotEmpty) 'page_urls': w.pageUrls,
        if (w.md5 != null) 'md5': [w.md5!],
        'fav_count': ['${w.bookmarkCount}'],
      },
    );
  }
}
