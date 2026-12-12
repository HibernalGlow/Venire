import 'source_models.dart';

/// 创作者唯一引用：(providerId, service, creatorId)。
final class CreatorRef {
  const CreatorRef({
    required this.providerId,
    required this.service,
    required this.creatorId,
  });

  final String providerId;
  final String service;
  final String creatorId;

  String get pairKey => '${service.toLowerCase()}:${creatorId.toLowerCase()}';

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CreatorRef &&
          providerId == other.providerId &&
          service.toLowerCase() == other.service.toLowerCase() &&
          creatorId.toLowerCase() == other.creatorId.toLowerCase();

  @override
  int get hashCode => Object.hash(
    providerId,
    service.toLowerCase(),
    creatorId.toLowerCase(),
  );

  @override
  String toString() => 'CreatorRef($providerId/$service/$creatorId)';
}

/// 创作者目录排序方式。
enum CreatorCatalogSort {
  popularityDesc('按热度'),
  updatedDesc('最近更新'),
  nameAsc('按名称');

  const CreatorCatalogSort(this.label);
  final String label;
}

/// 创作者作品过滤维度。
enum CreatorWorkFilter {
  all('全部'),
  images('插画'),
  video('视频'),
  attachments('附件'),
  text('文字帖');

  const CreatorWorkFilter(this.label);
  final String label;
}

/// 创作者目录查询参数。
final class CreatorQuery {
  const CreatorQuery({
    this.query = '',
    this.service = CreatorArchiveService.all,
    this.sort = CreatorCatalogSort.popularityDesc,
    this.page = 1,
    this.limit = 30,
  });

  final String query;
  final CreatorArchiveService service;
  final CreatorCatalogSort sort;
  final int page;
  final int limit;

  CreatorQuery copyWith({
    String? query,
    CreatorArchiveService? service,
    CreatorCatalogSort? sort,
    int? page,
    int? limit,
  }) {
    return CreatorQuery(
      query: query ?? this.query,
      service: service ?? this.service,
      sort: sort ?? this.sort,
      page: page ?? this.page,
      limit: limit ?? this.limit,
    );
  }
}

/// 创作者列表/推荐卡片摘要。
final class CreatorSummary {
  const CreatorSummary({
    required this.ref,
    required this.name,
    this.displayName = '',
    this.url = '',
    this.avatarUrl = '',
    this.bannerUrl = '',
    this.postCount,
    this.updatedAt,
    this.previewWorks = const [],
  });

  final CreatorRef ref;
  final String name;
  final String displayName;
  final String url;
  final String avatarUrl;
  final String bannerUrl;
  final int? postCount;
  final DateTime? updatedAt;
  final List<MediaWork> previewWorks;

  String get effectiveName => displayName.trim().isNotEmpty ? displayName : name;
}

/// 创作者目录分页结果。
final class CreatorPage {
  const CreatorPage({
    required this.items,
    required this.page,
    required this.hasMore,
    this.totalCount,
  });

  final List<CreatorSummary> items;
  final int page;
  final bool hasMore;
  final int? totalCount;
}

/// 创作者主页完整档案（含标签、关联账号与公告）。
final class CreatorProfile {
  const CreatorProfile({
    required this.ref,
    required this.name,
    this.displayName = '',
    this.url = '',
    this.avatarUrl = '',
    this.bannerUrl = '',
    this.postCount,
    this.updatedAt,
    this.tags = const [],
    this.links = const [],
    this.announcements = const [],
  });

  final CreatorRef ref;
  final String name;
  final String displayName;
  final String url;
  final String avatarUrl;
  final String bannerUrl;
  final int? postCount;
  final DateTime? updatedAt;
  final List<SourceCreatorTag> tags;
  final List<SourceCreatorLink> links;
  final List<SourceCreatorAnnouncement> announcements;

  String get effectiveName => displayName.trim().isNotEmpty ? displayName : name;
}

/// 创作者作品分页结果。
final class CreatorWorksPage {
  const CreatorWorksPage({
    required this.items,
    required this.offset,
    required this.hasMore,
  });

  final List<MediaWork> items;
  final int offset;
  final bool hasMore;
}

/// 可选能力：按关键词搜索创作者的作品（帖子），让目录搜索同时覆盖画师与作品。
///
/// 只实现 [CreatorCatalogCapability] 的目录仍可只搜画师；实现本接口后，
/// 目录搜索框会在画师结果之外追加「相关作品」。
abstract interface class CreatorWorkSearchCapability {
  Future<CreatorWorksPage> searchWorks({
    required String query,
    CreatorArchiveService service = CreatorArchiveService.all,
    int page = 1,
    int limit = 30,
  });
}

/// 与界面无关的创作者目录能力契约（Pawchive / Kemono / Coomer 复用）。
abstract interface class CreatorCatalogCapability {
  Future<CreatorPage> listCreators({CreatorQuery query = const CreatorQuery()});
  Future<List<CreatorSummary>> recommendedCreators();
  Future<CreatorProfile> fetchCreator(CreatorRef ref);
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  });
  Stream<Set<CreatorRef>> watchFavorites();
  Future<void> toggleFavorite(CreatorRef ref);
}
