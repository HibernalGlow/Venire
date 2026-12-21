/// 内容源分类（按 ADR-0004 四路聚合规范）。
enum ContentSourceCategory {
  pixiv('Pixiv'),
  booru('Booru 图站'),
  creatorArchive('创作者归档'),
  manga('章节漫画'),
  lightNovel('轻小说'),
  local('本地文件库');

  const ContentSourceCategory(this.label);
  final String label;
}

/// 统一媒体作品形态（ADR-0004）。
enum MediaWorkKind {
  singleImage('单图'),
  imageGallery('多图集'),
  chapteredManga('章节漫画'),
  novel('轻小说'),
  audioVideo('音视频');

  const MediaWorkKind(this.label);
  final String label;
}

/// 能力支持程度声明。
enum CapabilitySupport { native, emulated, unsupported }

/// 创作者归档平台筛选（适用于 Pawchive / Kemono / Coomer）。
enum CreatorArchiveService {
  all('全部平台'),
  patreon('Patreon'),
  fanbox('Pixiv Fanbox'),
  fantia('Fantia'),
  gumroad('Gumroad'),
  subscribestar('SubscribeStar'),
  discord('Discord'),
  boosty('Boosty'),
  onlyfans('OnlyFans'),
  fansly('Fansly');

  const CreatorArchiveService(this.label);
  final String label;
}

/// 内容分级。
enum ContentRating {
  general('全年龄'),
  sensitive('敏感'),
  questionable('存疑'),
  explicit('R-18');

  const ContentRating(this.label);
  final String label;
}

/// 各图源声明的能力矩阵。
final class ProviderCapabilities {
  const ProviderCapabilities({
    this.tagSearch = CapabilitySupport.native,
    this.tagAutocomplete = CapabilitySupport.native,
    this.creatorArchives = CapabilitySupport.unsupported,
    this.multiAttachments = CapabilitySupport.unsupported,
    this.chapterNavigation = CapabilitySupport.unsupported,
    this.ranking = CapabilitySupport.emulated,
    this.md5Deduplication = CapabilitySupport.native,
    this.directNetworkBypass = CapabilitySupport.native,
    this.requiresCredentials = false,
  });

  final CapabilitySupport tagSearch;
  final CapabilitySupport tagAutocomplete;
  final CapabilitySupport creatorArchives;
  final CapabilitySupport multiAttachments;
  final CapabilitySupport chapterNavigation;
  final CapabilitySupport ranking;
  final CapabilitySupport md5Deduplication;
  final CapabilitySupport directNetworkBypass;
  final bool requiresCredentials;
}

/// 每站点独立凭据、镜像域名与开关配置。
final class SourceSiteCredentials {
  const SourceSiteCredentials({
    this.enabled = true,
    this.customBaseUrl = '',
    this.apiKey = '',
    this.userId = '',
    this.username = '',
    this.cookie = '',
    this.allowNsfw = false,
  });

  final bool enabled;
  final String customBaseUrl;
  final String apiKey;
  final String userId;
  final String username;

  /// 站点会话或过盾 Cookie（仅存钥匙串，不落 SQLite）。
  final String cookie;
  final bool allowNsfw;

  bool get hasCredentials =>
      apiKey.trim().isNotEmpty ||
      userId.trim().isNotEmpty ||
      username.trim().isNotEmpty ||
      cookie.trim().isNotEmpty;

  SourceSiteCredentials copyWith({
    bool? enabled,
    String? customBaseUrl,
    String? apiKey,
    String? userId,
    String? username,
    String? cookie,
    bool? allowNsfw,
  }) {
    return SourceSiteCredentials(
      enabled: enabled ?? this.enabled,
      customBaseUrl: customBaseUrl ?? this.customBaseUrl,
      apiKey: apiKey ?? this.apiKey,
      userId: userId ?? this.userId,
      username: username ?? this.username,
      cookie: cookie ?? this.cookie,
      allowNsfw: allowNsfw ?? this.allowNsfw,
    );
  }
}

/// 单个内容源的静态描述符。
final class ContentSourceDescriptor {
  const ContentSourceDescriptor({
    required this.id,
    required this.displayName,
    required this.category,
    required this.baseUrl,
    required this.originProvider,
    required this.description,
    required this.capabilities,
    this.supportedServices = const [],
    this.accentColorHex = 0xFF5D7A44,
    this.supportsCustomMirror = true,
    this.defaultNsfw = false,
    this.zeroBasedPagination = false,
  });

  final String id;
  final String displayName;
  final ContentSourceCategory category;
  final String baseUrl;
  final String originProvider;
  final String description;
  final ProviderCapabilities capabilities;
  final List<CreatorArchiveService> supportedServices;
  final int accentColorHex;
  final bool supportsCustomMirror;
  final bool defaultNsfw;
  final bool zeroBasedPagination;
}

/// 创作者归档帖子的多附件条目（如 ZIP / PSD / 原图 / 音频 / 外链）。
final class CreatorPostAttachment {
  const CreatorPostAttachment({
    required this.name,
    required this.url,
    required this.kind,
    this.sizeBytes = 0,
    this.previewUrl = '',
    this.previewOnly = false,
  });

  final String name;
  final String url;
  final String kind;
  final int sizeBytes;
  final String previewUrl;
  final bool previewOnly;
}

/// 作品评论条目（用于 Pawchive 等支持评论的站点）。
final class SourceWorkComment {
  const SourceWorkComment({
    required this.id,
    required this.workId,
    required this.sourceId,
    required this.authorName,
    required this.body,
    this.publishedAt,
  });

  final String id;
  final String workId;
  final String sourceId;
  final String authorName;
  final String body;
  final DateTime? publishedAt;
}

/// 创作者档案摘要（对应 Pawchive /api/v1/creators 等）。
final class SourceCreatorProfile {
  const SourceCreatorProfile({
    required this.id,
    required this.sourceId,
    required this.service,
    required this.name,
    required this.displayName,
    required this.url,
    this.avatarUrl = '',
    this.bannerUrl = '',
    this.updatedAt,
    this.postCount,
  });

  final String id;
  final String sourceId;
  final String service;
  final String name;
  final String displayName;
  final String url;
  final String avatarUrl;
  final String bannerUrl;
  final DateTime? updatedAt;
  final int? postCount;
}

/// 创作者标签统计（对应 /api/v1/{service}/user/{id}/tags）。
final class SourceCreatorTag {
  const SourceCreatorTag({required this.tag, this.postCount = 0});

  final String tag;
  final int postCount;
}

/// 创作者关联账号（对应 /api/v1/{service}/user/{id}/links）。
final class SourceCreatorLink {
  const SourceCreatorLink({
    required this.id,
    required this.service,
    required this.name,
    this.publicId = '',
    this.indexedAt,
    this.updatedAt,
  });

  final String id;
  final String service;
  final String name;
  final String publicId;
  final DateTime? indexedAt;
  final DateTime? updatedAt;
}

/// 创作者公告（对应 /api/v1/{service}/user/{id}/announcements）。
final class SourceCreatorAnnouncement {
  const SourceCreatorAnnouncement({
    required this.service,
    required this.userId,
    required this.content,
    this.addedAt,
    this.hash = '',
  });

  final String service;
  final String userId;
  final String content;
  final DateTime? addedAt;
  final String hash;
}

/// 创作者作品列表查询参数。
final class SourceCreatorPostsQuery {
  const SourceCreatorPostsQuery({
    required this.service,
    required this.artistId,
    this.artistName = '',
    this.page = 0,
    this.limit = 50,
    this.queryText,
    this.tagFilter,
  });

  final String service;
  final String artistId;
  final String artistName;
  final int page;
  final int limit;
  final String? queryText;
  final String? tagFilter;
}

/// 漫画或轻小说的章节摘要。
final class MediaChapterSummary {
  const MediaChapterSummary({
    required this.chapterId,
    required this.number,
    required this.title,
    this.volume = '',
    this.language = 'zh',
    this.scanlationGroup = '',
    this.pageCount = 0,
  });

  final String chapterId;
  final String number;
  final String title;
  final String volume;
  final String language;
  final String scanlationGroup;
  final int pageCount;
}

/// 统一跨源作品模型，供 Ptilo / Prisma / Rossi 共享。
final class MediaWork {
  const MediaWork({
    required this.id,
    required this.sourceId,
    required this.sourceDisplayName,
    required this.category,
    required this.kind,
    required this.title,
    required this.artistId,
    required this.artistName,
    required this.tags,
    this.translatedTitle,
    this.translatedArtistName,
    this.aspectRatio = 0.75,
    this.width,
    this.height,
    this.fileSize,
    this.originUrl = '',
    this.uploaderName = '',
    this.tagGroups = const {},
    this.pageCount = 1,
    this.score = 0,
    this.bookmarkCount = 0,
    this.md5,
    this.rating = ContentRating.general,
    this.isAi = false,
    this.previewUrl = '',
    this.sampleUrl = '',
    this.originalUrl = '',
    this.pageUrls = const [],
    this.description = '',
    this.sourceUrl = '',
    this.publishedAt,
    this.artistAvatarUrl = '',
    this.primaryFileType = '',
    this.mediaHeaders = const {},
    this.comments = const [],
    this.creatorService,
    this.attachments = const [],
    this.chapters = const [],
    this.accentTopHex = 0xFF4A6648,
    this.accentBottomHex = 0xFF222E21,
  });

  final String id;
  final String sourceId;
  final String sourceDisplayName;
  final ContentSourceCategory category;
  final MediaWorkKind kind;
  final String title;
  final String? translatedTitle;
  final String artistId;
  final String artistName;
  final String? translatedArtistName;
  final double aspectRatio;
  final int? width;
  final int? height;
  final int? fileSize;
  final String originUrl;
  final String uploaderName;
  final Map<String, List<String>> tagGroups;
  final int pageCount;
  final int score;
  final int bookmarkCount;
  final List<String> tags;
  final String? md5;
  final ContentRating rating;
  final bool isAi;
  final String previewUrl;
  final String sampleUrl;
  final String originalUrl;
  final List<String> pageUrls;
  final String description;
  final String sourceUrl;
  final DateTime? publishedAt;
  final String artistAvatarUrl;
  final String primaryFileType;
  final Map<String, String> mediaHeaders;
  final List<SourceWorkComment> comments;
  final CreatorArchiveService? creatorService;
  final List<CreatorPostAttachment> attachments;
  final List<MediaChapterSummary> chapters;
  final int accentTopHex;
  final int accentBottomHex;

  bool get isR18 => rating == ContentRating.explicit;
  String get canonicalKey => '$sourceId:$id';

  List<String> get resolvedPageUrls {
    if (pageUrls.isNotEmpty) return pageUrls;
    if (originalUrl.isNotEmpty) return [originalUrl];
    return const [];
  }

  MediaWork copyWith({
    String? id,
    String? sourceId,
    String? sourceDisplayName,
    ContentSourceCategory? category,
    MediaWorkKind? kind,
    String? title,
    String? translatedTitle,
    String? artistId,
    String? artistName,
    String? translatedArtistName,
    double? aspectRatio,
    int? width,
    int? height,
    int? fileSize,
    String? originUrl,
    String? uploaderName,
    Map<String, List<String>>? tagGroups,
    int? pageCount,
    int? score,
    int? bookmarkCount,
    List<String>? tags,
    String? md5,
    ContentRating? rating,
    bool? isAi,
    String? previewUrl,
    String? sampleUrl,
    String? originalUrl,
    List<String>? pageUrls,
    String? description,
    String? sourceUrl,
    DateTime? publishedAt,
    String? artistAvatarUrl,
    String? primaryFileType,
    Map<String, String>? mediaHeaders,
    List<SourceWorkComment>? comments,
    CreatorArchiveService? creatorService,
    List<CreatorPostAttachment>? attachments,
    List<MediaChapterSummary>? chapters,
    int? accentTopHex,
    int? accentBottomHex,
  }) {
    return MediaWork(
      id: id ?? this.id,
      sourceId: sourceId ?? this.sourceId,
      sourceDisplayName: sourceDisplayName ?? this.sourceDisplayName,
      category: category ?? this.category,
      kind: kind ?? this.kind,
      title: title ?? this.title,
      translatedTitle: translatedTitle ?? this.translatedTitle,
      artistId: artistId ?? this.artistId,
      artistName: artistName ?? this.artistName,
      translatedArtistName: translatedArtistName ?? this.translatedArtistName,
      aspectRatio: aspectRatio ?? this.aspectRatio,
      width: width ?? this.width,
      height: height ?? this.height,
      fileSize: fileSize ?? this.fileSize,
      originUrl: originUrl ?? this.originUrl,
      uploaderName: uploaderName ?? this.uploaderName,
      tagGroups: tagGroups ?? this.tagGroups,
      pageCount: pageCount ?? this.pageCount,
      score: score ?? this.score,
      bookmarkCount: bookmarkCount ?? this.bookmarkCount,
      tags: tags ?? this.tags,
      md5: md5 ?? this.md5,
      rating: rating ?? this.rating,
      isAi: isAi ?? this.isAi,
      previewUrl: previewUrl ?? this.previewUrl,
      sampleUrl: sampleUrl ?? this.sampleUrl,
      originalUrl: originalUrl ?? this.originalUrl,
      pageUrls: pageUrls ?? this.pageUrls,
      description: description ?? this.description,
      sourceUrl: sourceUrl ?? this.sourceUrl,
      publishedAt: publishedAt ?? this.publishedAt,
      artistAvatarUrl: artistAvatarUrl ?? this.artistAvatarUrl,
      primaryFileType: primaryFileType ?? this.primaryFileType,
      mediaHeaders: mediaHeaders ?? this.mediaHeaders,
      comments: comments ?? this.comments,
      creatorService: creatorService ?? this.creatorService,
      attachments: attachments ?? this.attachments,
      chapters: chapters ?? this.chapters,
      accentTopHex: accentTopHex ?? this.accentTopHex,
      accentBottomHex: accentBottomHex ?? this.accentBottomHex,
    );
  }
}

/// 跨源统一搜索请求。
final class SourceSearchQuery {
  const SourceSearchQuery({
    required this.sourceId,
    this.query = '',
    this.page = 1,
    this.limit = 24,
    this.includeR18 = false,
    this.hideAi = false,
    this.minScore,
    this.sort = 'popular_desc',
    this.creatorService = CreatorArchiveService.all,
    this.language = 'all',
  });

  final String sourceId;
  final String query;
  final int page;
  final int limit;
  final bool includeR18;
  final bool hideAi;
  final int? minScore;
  final String sort;
  final CreatorArchiveService creatorService;
  final String language;
}

/// 方言转译结果，用于搜索前向用户透明展示目标站点实际执行的查询语法。
final class TranslatedSiteQuery {
  const TranslatedSiteQuery({
    required this.sourceId,
    required this.effectiveBaseUrl,
    required this.wireQuery,
    required this.requestPreview,
    this.notes = const [],
  });

  final String sourceId;
  final String effectiveBaseUrl;
  final String wireQuery;
  final String requestPreview;
  final List<String> notes;
}

/// 跨源搜索响应。
final class SourceSearchResult {
  const SourceSearchResult({
    required this.sourceId,
    required this.translated,
    required this.works,
    this.totalEstimate = 0,
    this.hasNextPage = false,
  });

  final String sourceId;
  final TranslatedSiteQuery translated;
  final List<MediaWork> works;
  final int totalEstimate;
  final bool hasNextPage;
}
