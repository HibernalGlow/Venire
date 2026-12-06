import 'source_models.dart';

/// 所有外部图站、创作者归档站、漫画站与轻小说站统一实现的适配器接口。
abstract interface class ContentSource {
  ContentSourceDescriptor get descriptor;

  /// 将统一查询条件转译为目标站点的原生查询方言与请求预览。
  TranslatedSiteQuery translateQuery(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  });

  /// 执行搜索并返回标准化作品列表。
  Future<SourceSearchResult> search(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  });

  /// 标签补全建议。
  Future<List<String>> autocompleteTags(String prefix, {int limit = 10});

  /// 读取单条作品详情（含附件列表与章节目录）。
  Future<MediaWork?> fetchWorkDetail(String workId);
}

/// 可选能力：为作品图片/文件提供防盗链请求头（如 `Referer` / `User-Agent`）。
abstract interface class MediaHeaderProvider {
  Map<String, String> mediaHeadersForWork(
    MediaWork work, {
    SourceSiteCredentials? credentials,
  });
}

/// 可选能力：读取作品评论列表。
abstract interface class WorkCommentProvider {
  Future<List<SourceWorkComment>> fetchWorkComments(
    String workId, {
    SourceSiteCredentials? credentials,
  });
}

/// 可选能力：创作者归档列表、档案、标签、外链与公告。
abstract interface class CreatorArchiveProvider {
  Future<List<SourceCreatorProfile>> listCreators({
    CreatorArchiveService service = CreatorArchiveService.all,
    String? query,
    int page = 1,
    int limit = 30,
    SourceSiteCredentials? credentials,
  });

  Future<SourceCreatorProfile?> getCreatorProfile(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  });

  Future<List<MediaWork>> fetchCreatorPosts(
    SourceCreatorPostsQuery query, {
    SourceSiteCredentials? credentials,
  });

  Future<List<SourceCreatorTag>> fetchCreatorTags(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  });

  Future<List<SourceCreatorLink>> fetchCreatorLinks(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  });

  Future<List<SourceCreatorAnnouncement>> fetchCreatorAnnouncements(
    String service,
    String artistId, {
    SourceSiteCredentials? credentials,
  });
}

typedef RegistryChangeListener = void Function();

/// 跨模块共享的内容源注册中心：
/// - `module_prisma` 将全部站点适配器注册到此中心；
/// - `module_ptilo` 仅依赖 `venire_source_contracts` 即可零耦合继承全部 Prisma 站点适配。
final class ContentSourceRegistry {
  ContentSourceRegistry();

  /// 进程级默认共享注册中心（测试中可独立实例化避免串味）。
  static final ContentSourceRegistry instance = ContentSourceRegistry();

  final Map<String, ContentSource> _sources = {};
  final Map<String, SourceSiteCredentials> _credentials = {};
  final List<RegistryChangeListener> _listeners = [];

  void addListener(RegistryChangeListener listener) {
    if (!_listeners.contains(listener)) {
      _listeners.add(listener);
    }
  }

  void removeListener(RegistryChangeListener listener) {
    _listeners.remove(listener);
  }

  void _notify() {
    for (final listener in List<RegistryChangeListener>.of(_listeners)) {
      listener();
    }
  }

  void register(ContentSource source) {
    final id = source.descriptor.id;
    _sources[id] = source;
    _credentials.putIfAbsent(
      id,
      () => SourceSiteCredentials(
        enabled: true,
        allowNsfw: source.descriptor.defaultNsfw,
      ),
    );
    _notify();
  }

  void registerAll(Iterable<ContentSource> sources) {
    for (final source in sources) {
      final id = source.descriptor.id;
      _sources[id] = source;
      _credentials.putIfAbsent(
        id,
        () => SourceSiteCredentials(
          enabled: true,
          allowNsfw: source.descriptor.defaultNsfw,
        ),
      );
    }
    _notify();
  }

  void unregister(String sourceId) {
    if (_sources.remove(sourceId) != null) {
      _notify();
    }
  }

  void clear() {
    _sources.clear();
    _credentials.clear();
    _notify();
  }

  ContentSource? byId(String sourceId) => _sources[sourceId];

  List<ContentSource> get all => List.unmodifiable(_sources.values);

  List<ContentSource> byCategory(ContentSourceCategory category) =>
      _sources.values
          .where((s) => s.descriptor.category == category)
          .toList(growable: false);

  List<ContentSource> byOrigin(String originProvider) => _sources.values
      .where((s) => s.descriptor.originProvider == originProvider)
      .toList(growable: false);

  List<ContentSource> get enabledSources => _sources.values
      .where((s) => credentialsFor(s.descriptor.id).enabled)
      .toList(growable: false);

  SourceSiteCredentials credentialsFor(String sourceId) =>
      _credentials[sourceId] ?? const SourceSiteCredentials();

  void updateCredentials(String sourceId, SourceSiteCredentials credentials) {
    _credentials[sourceId] = credentials;
    _notify();
  }

  /// 跨多个已启用站点执行并发聚合搜索，并按 MD5 自动去重。
  Future<List<MediaWork>> searchAcrossSources({
    required String query,
    Iterable<String>? sourceIds,
    bool includeR18 = false,
    bool hideAi = false,
    int? minScore,
    CreatorArchiveService creatorService = CreatorArchiveService.all,
    bool deduplicateByMd5 = true,
  }) async {
    final targets = sourceIds == null
        ? enabledSources
        : sourceIds
              .map((id) => _sources[id])
              .whereType<ContentSource>()
              .where((s) => credentialsFor(s.descriptor.id).enabled)
              .toList(growable: false);

    final results = await Future.wait([
      for (final source in targets)
        source.search(
          SourceSearchQuery(
            sourceId: source.descriptor.id,
            query: query,
            page: source.descriptor.zeroBasedPagination ? 0 : 1,
            includeR18: includeR18,
            hideAi: hideAi,
            minScore: minScore,
            creatorService: creatorService,
          ),
          credentials: credentialsFor(source.descriptor.id),
        ),
    ]);

    final seenMd5 = <String>{};
    final merged = <MediaWork>[];
    for (final res in results) {
      for (final work in res.works) {
        final md5 = work.md5;
        if (deduplicateByMd5 && md5 != null && md5.isNotEmpty) {
          if (!seenMd5.add(md5)) continue;
        }
        merged.add(work);
      }
    }
    merged.sort((a, b) => b.score.compareTo(a.score));
    return merged;
  }
}
