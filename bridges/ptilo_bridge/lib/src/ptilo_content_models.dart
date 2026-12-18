/// Ptilo 内容领域强类型桥接 DTO（纯 JSON 编解码，与 Kotlin `core:contracts` 1:1 对齐）。

final class PtiloAuthStatus {
  const PtiloAuthStatus({
    required this.authenticated,
    this.activeUserId,
    this.activeUserName,
    this.activeUserAccount,
    this.activeAvatarUrl = '',
    this.totalAccounts = 0,
  });

  factory PtiloAuthStatus.fromJson(Map<String, Object?> json) {
    final active = json['activeAccount'] as Map<String, Object?>?;
    return PtiloAuthStatus(
      authenticated: (json['authenticated'] as bool?) ?? false,
      activeUserId: (active?['userId'] as num?)?.toInt(),
      activeUserName: active?['userName'] as String?,
      activeUserAccount: active?['userAccount'] as String?,
      activeAvatarUrl: (active?['avatarUrl'] as String?) ?? '',
      totalAccounts: (json['totalAccounts'] as num?)?.toInt() ?? 0,
    );
  }

  final bool authenticated;
  final int? activeUserId;
  final String? activeUserName;
  final String? activeUserAccount;
  final String activeAvatarUrl;
  final int totalAccounts;
}

final class PtiloPkceLoginStart {
  const PtiloPkceLoginStart({
    required this.loginUrl,
    required this.codeVerifier,
  });

  factory PtiloPkceLoginStart.fromJson(Map<String, Object?> json) =>
      PtiloPkceLoginStart(
        loginUrl: (json['loginUrl'] as String?) ?? '',
        codeVerifier: (json['codeVerifier'] as String?) ?? '',
      );

  final String loginUrl;
  final String codeVerifier;
}

final class PtiloWorkTag {
  const PtiloWorkTag({required this.name, this.translatedName});

  factory PtiloWorkTag.fromJson(Map<String, Object?> json) => PtiloWorkTag(
    name: (json['name'] as String?) ?? '',
    translatedName: json['translatedName'] as String?,
  );

  final String name;
  final String? translatedName;

  String get displayLabel =>
      (translatedName != null && translatedName!.isNotEmpty)
      ? translatedName!
      : name;
}

final class PtiloIllustSummary {
  const PtiloIllustSummary({
    required this.id,
    required this.title,
    required this.authorId,
    required this.authorName,
    this.authorFollowed,
    required this.width,
    required this.height,
    required this.pageCount,
    required this.totalBookmarks,
    this.totalViews = 0,
    this.isBookmarked = false,
    this.isAi = false,
    this.isR18 = false,
    this.tags = const [],
    this.tagDetails = const [],
    this.previewUrl = '',
    this.pageUrls = const [],
    this.pagePreviewUrls = const [],
    this.seriesId,
    this.seriesTitle,
    this.type = 'illust',
    this.authorAvatarUrl = '',
    this.createDate = '',
  });

  factory PtiloIllustSummary.fromJson(Map<String, Object?> json) {
    final rawTags = json['tags'] as List<Object?>? ?? const [];
    final rawTagDetails = json['tagDetails'] as List<Object?>? ?? const [];
    final rawPageUrls = json['pageUrls'] as List<Object?>? ?? const [];
    return PtiloIllustSummary(
      id: (json['id'] as num?)?.toInt() ?? 0,
      title: (json['title'] as String?) ?? '',
      authorId: (json['authorId'] as num?)?.toInt() ?? 0,
      authorFollowed: json['authorFollowed'] as bool?,
      authorName: (json['authorName'] as String?) ?? '',
      width: (json['width'] as num?)?.toInt() ?? 0,
      height: (json['height'] as num?)?.toInt() ?? 0,
      pageCount: (json['pageCount'] as num?)?.toInt() ?? 1,
      totalBookmarks: (json['totalBookmarks'] as num?)?.toInt() ?? 0,
      totalViews: (json['totalViews'] as num?)?.toInt() ?? 0,
      isBookmarked: (json['isBookmarked'] as bool?) ?? false,
      isAi: (json['isAi'] as bool?) ?? false,
      isR18: (json['isR18'] as bool?) ?? false,
      tags: rawTags.whereType<String>().toList(growable: false),
      tagDetails: rawTagDetails
          .whereType<Map<String, Object?>>()
          .map(PtiloWorkTag.fromJson)
          .toList(growable: false),
      previewUrl: (json['previewUrl'] as String?) ?? '',
      pageUrls: rawPageUrls.whereType<String>().toList(growable: false),
      pagePreviewUrls: (json['pagePreviewUrls'] as List<Object?>? ?? const [])
          .map((url) => url is String ? url : '')
          .toList(growable: false),
      seriesId: (json['seriesId'] as num?)?.toInt(),
      seriesTitle: json['seriesTitle'] as String?,
      type: (json['type'] as String?) ?? 'illust',
      authorAvatarUrl: (json['authorAvatarUrl'] as String?) ?? '',
      createDate: (json['createDate'] as String?) ?? '',
    );
  }

  final int id;
  final String title;
  final int authorId;
  final String authorName;
  final bool? authorFollowed;
  final int width;
  final int height;
  final int pageCount;
  final int totalBookmarks;
  final int totalViews;
  final bool isBookmarked;
  final bool isAi;
  final bool isR18;
  final List<String> tags;
  final List<PtiloWorkTag> tagDetails;
  final String previewUrl;
  final List<String> pageUrls;
  final List<String> pagePreviewUrls;
  final int? seriesId;
  final String? seriesTitle;
  final String type;
  final String authorAvatarUrl;
  final String createDate;

  bool get isUgoira => type.toLowerCase() == 'ugoira';
  bool get isManga => type.toLowerCase() == 'manga';
}

final class PtiloIllustDetail {
  const PtiloIllustDetail({
    required this.summary,
    this.caption = '',
    this.pageUrls = const [],
    this.pageSlots,
  });

  factory PtiloIllustDetail.fromJson(Map<String, Object?> json) {
    final summaryMap = json['summary'] as Map<String, Object?>? ?? const {};
    final rawUrls = json['pageUrls'] as List<Object?>? ?? const [];
    return PtiloIllustDetail(
      summary: PtiloIllustSummary.fromJson(summaryMap),
      caption: (json['caption'] as String?) ?? '',
      pageUrls: rawUrls.whereType<String>().toList(growable: false),
      pageSlots: (json['pageSlots'] as List? ?? json['pageUrls'] as List?)
          ?.map((url) => url is String ? url : '')
          .toList(growable: false),
    );
  }

  final PtiloIllustSummary summary;
  final String caption;
  final List<String> pageUrls;
  final List<String>? pageSlots;
}

final class PtiloPagedResult<T> {
  const PtiloPagedResult({
    required this.items,
    this.nextCursor,
    this.effectiveSort,
    this.noticeCode,
  });

  final List<T> items;
  final String? nextCursor;
  final String? effectiveSort;
  final String? noticeCode;
}

final class PtiloTrendingTag {
  const PtiloTrendingTag({
    required this.tag,
    this.translatedName,
    this.previewUrl = '',
    this.workId,
    this.workTitle = '',
  });

  factory PtiloTrendingTag.fromJson(Map<String, Object?> json) =>
      PtiloTrendingTag(
        tag: (json['tag'] as String?) ?? '',
        translatedName: json['translatedName'] as String?,
        previewUrl: (json['previewUrl'] as String?) ?? '',
        workId: (json['workId'] as num?)?.toInt(),
        workTitle: (json['workTitle'] as String?) ?? '',
      );

  final String tag;
  final String? translatedName;
  final String previewUrl;
  final int? workId;
  final String workTitle;

  String get displayName =>
      (translatedName != null && translatedName!.isNotEmpty)
      ? translatedName!
      : tag;
}

final class PtiloAutocompleteTag {
  const PtiloAutocompleteTag({required this.name, this.translatedName});

  factory PtiloAutocompleteTag.fromJson(Map<String, Object?> json) =>
      PtiloAutocompleteTag(
        name: (json['name'] as String?) ?? '',
        translatedName: json['translatedName'] as String?,
      );

  final String name;
  final String? translatedName;
}

final class PtiloIllustComment {
  const PtiloIllustComment({
    required this.id,
    required this.comment,
    required this.date,
    required this.userId,
    required this.userName,
    this.userAvatarUrl = '',
    this.stampUrl,
  });

  factory PtiloIllustComment.fromJson(Map<String, Object?> json) =>
      PtiloIllustComment(
        id: (json['id'] as num?)?.toInt() ?? 0,
        comment: (json['comment'] as String?) ?? '',
        date: (json['date'] as String?) ?? '',
        userId: (json['userId'] as num?)?.toInt() ?? 0,
        userName: (json['userName'] as String?) ?? '',
        userAvatarUrl: (json['userAvatarUrl'] as String?) ?? '',
        stampUrl: json['stampUrl'] as String?,
      );

  final int id;
  final String comment;
  final String date;
  final int userId;
  final String userName;
  final String userAvatarUrl;
  final String? stampUrl;
}

final class PtiloUserDetail {
  const PtiloUserDetail({
    required this.id,
    required this.name,
    this.account = '',
    this.avatarUrl = '',
    this.comment = '',
    this.isFollowed = false,
    this.totalIllusts = 0,
    this.totalManga = 0,
    this.totalNovels = 0,
    this.totalFollowUsers = 0,
    this.totalIllustBookmarksPublic = 0,
    this.backgroundImageUrl = '',
    this.region = '',
    this.webpage = '',
    this.twitterAccount = '',
    this.isPremium = false,
  });

  factory PtiloUserDetail.fromJson(Map<String, Object?> json) =>
      PtiloUserDetail(
        id: (json['id'] as num?)?.toInt() ?? 0,
        name: (json['name'] as String?) ?? '',
        account: (json['account'] as String?) ?? '',
        avatarUrl: (json['avatarUrl'] as String?) ?? '',
        comment: (json['comment'] as String?) ?? '',
        isFollowed: (json['isFollowed'] as bool?) ?? false,
        totalIllusts: (json['totalIllusts'] as num?)?.toInt() ?? 0,
        totalManga: (json['totalManga'] as num?)?.toInt() ?? 0,
        totalNovels: (json['totalNovels'] as num?)?.toInt() ?? 0,
        totalFollowUsers: (json['totalFollowUsers'] as num?)?.toInt() ?? 0,
        totalIllustBookmarksPublic:
            (json['totalIllustBookmarksPublic'] as num?)?.toInt() ?? 0,
        backgroundImageUrl: (json['backgroundImageUrl'] as String?) ?? '',
        region: (json['region'] as String?) ?? '',
        webpage: (json['webpage'] as String?) ?? '',
        twitterAccount: (json['twitterAccount'] as String?) ?? '',
        isPremium: (json['isPremium'] as bool?) ?? false,
      );

  final int id;
  final String name;
  final String account;
  final String avatarUrl;
  final String comment;
  final bool isFollowed;
  final int totalIllusts;
  final int totalManga;
  final int totalNovels;
  final int totalFollowUsers;
  final int totalIllustBookmarksPublic;
  final String backgroundImageUrl;
  final String region;
  final String webpage;
  final String twitterAccount;
  final bool isPremium;
}

final class PtiloUserSearchSummary {
  const PtiloUserSearchSummary({
    required this.id,
    required this.name,
    this.account = '',
    this.avatarUrl = '',
    this.isFollowed = false,
    this.sampleIllustUrls = const [],
    this.artistKey,
    this.sourceId,
    this.sharedTags = const [],
  });

  factory PtiloUserSearchSummary.fromJson(Map<String, Object?> json) =>
      PtiloUserSearchSummary(
        id: (json['id'] as num?)?.toInt() ?? 0,
        name: (json['name'] as String?) ?? '',
        account: (json['account'] as String?) ?? '',
        avatarUrl: (json['avatarUrl'] as String?) ?? '',
        isFollowed: (json['isFollowed'] as bool?) ?? false,
        sampleIllustUrls:
            (json['sampleIllustUrls'] as List<Object?>? ?? const [])
                .whereType<String>()
                .toList(growable: false),
        artistKey: json['artistKey'] as String?,
        sourceId: json['sourceId'] as String?,
        sharedTags: (json['sharedTags'] as List<Object?>? ?? const [])
            .whereType<String>()
            .toList(growable: false),
      );

  final int id;
  final String name;
  final String account;
  final String avatarUrl;
  final bool isFollowed;
  final List<String> sampleIllustUrls;
  final String? artistKey;
  final String? sourceId;
  final List<String> sharedTags;

  /// Canonical artist identifier usable with workspace follow / bubble APIs.
  /// External sites populate [artistKey] (e.g. `booru:pawchive:fanbox:123` or
  /// `booru:danbooru:artist_tag`); Pixiv falls back to `artist:<id>`.
  String get resolvedArtistId =>
      (artistKey != null && artistKey!.trim().isNotEmpty)
      ? artistKey!.trim()
      : 'artist:$id';
}

final class PtiloNovelSummary {
  const PtiloNovelSummary({
    required this.id,
    required this.title,
    required this.authorId,
    required this.authorName,
    this.authorFollowed,
    this.textLength = 0,
    this.totalBookmarks = 0,
    this.isBookmarked = false,
    this.seriesId,
    this.seriesTitle,
    this.tags = const [],
    this.tagDetails = const [],
    this.coverUrl = '',
    this.caption = '',
    this.authorAvatarUrl = '',
  });

  factory PtiloNovelSummary.fromJson(Map<String, Object?> json) =>
      PtiloNovelSummary(
        id: (json['id'] as num?)?.toInt() ?? 0,
        title: (json['title'] as String?) ?? '',
        authorId: (json['authorId'] as num?)?.toInt() ?? 0,
        authorFollowed: json['authorFollowed'] as bool?,
        authorName: (json['authorName'] as String?) ?? '',
        textLength: (json['textLength'] as num?)?.toInt() ?? 0,
        totalBookmarks: (json['totalBookmarks'] as num?)?.toInt() ?? 0,
        isBookmarked: (json['isBookmarked'] as bool?) ?? false,
        seriesId: (json['seriesId'] as num?)?.toInt(),
        seriesTitle: json['seriesTitle'] as String?,
        tags: (json['tags'] as List<Object?>? ?? const [])
            .whereType<String>()
            .toList(growable: false),
        tagDetails: (json['tagDetails'] as List<Object?>? ?? const [])
            .whereType<Map<String, Object?>>()
            .map(PtiloWorkTag.fromJson)
            .toList(growable: false),
        coverUrl: (json['coverUrl'] as String?) ?? '',
        caption: (json['caption'] as String?) ?? '',
        authorAvatarUrl: (json['authorAvatarUrl'] as String?) ?? '',
      );

  final int id;
  final String title;
  final int authorId;
  final String authorName;
  final bool? authorFollowed;
  final int textLength;
  final int totalBookmarks;
  final bool isBookmarked;
  final int? seriesId;
  final String? seriesTitle;
  final List<String> tags;
  final List<PtiloWorkTag> tagDetails;
  final String coverUrl;
  final String caption;
  final String authorAvatarUrl;
}

final class PtiloNovelRead {
  const PtiloNovelRead({
    required this.id,
    required this.title,
    required this.authorName,
    required this.text,
    this.prevNovelId,
    this.nextNovelId,
    this.isBookmarked = false,
    this.seriesId,
    this.seriesTitle,
    this.embeddedImageUrls = const {},
  });

  factory PtiloNovelRead.fromJson(Map<String, Object?> json) => PtiloNovelRead(
    id: (json['id'] as num?)?.toInt() ?? 0,
    title: (json['title'] as String?) ?? '',
    authorName: (json['authorName'] as String?) ?? '',
    text: (json['text'] as String?) ?? '',
    prevNovelId: (json['prevNovelId'] as num?)?.toInt(),
    nextNovelId: (json['nextNovelId'] as num?)?.toInt(),
    isBookmarked: (json['isBookmarked'] as bool?) ?? false,
    seriesId: (json['seriesId'] as num?)?.toInt(),
    seriesTitle: json['seriesTitle'] as String?,
    embeddedImageUrls: {
      if (json['images'] case final Map<String, Object?> images)
        for (final entry in images.entries)
          if (entry.value case final String url) entry.key: url,
    },
  );

  final int id;
  final String title;
  final String authorName;
  final String text;
  final int? prevNovelId;
  final int? nextNovelId;
  final bool isBookmarked;
  final int? seriesId;
  final String? seriesTitle;
  final Map<String, String> embeddedImageUrls;
}

final class PtiloBrowseHistoryItem {
  const PtiloBrowseHistoryItem({
    required this.workId,
    required this.title,
    required this.authorId,
    required this.authorName,
    this.coverUrl = '',
    this.workType = 'illust',
    this.visitedAt = 0,
    this.pageCount = 1,
    this.width = 0,
    this.height = 0,
    this.tags = const [],
    this.sourceId = 'pixiv',
  });

  factory PtiloBrowseHistoryItem.fromJson(Map<String, Object?> json) =>
      PtiloBrowseHistoryItem(
        workId: (json['workId'] as num?)?.toInt() ?? 0,
        title: (json['title'] as String?) ?? '',
        authorId: (json['authorId'] as num?)?.toInt() ?? 0,
        authorName: (json['authorName'] as String?) ?? '',
        coverUrl: (json['coverUrl'] as String?) ?? '',
        workType: (json['workType'] as String?) ?? 'illust',
        visitedAt: (json['visitedAt'] as num?)?.toInt() ?? 0,
        pageCount: (json['pageCount'] as num?)?.toInt() ?? 1,
        width: (json['width'] as num?)?.toInt() ?? 0,
        height: (json['height'] as num?)?.toInt() ?? 0,
        tags: (json['tags'] as List<Object?>? ?? const [])
            .whereType<String>()
            .toList(growable: false),
        sourceId: ((json['sourceId'] as String?) ?? '').isEmpty
            ? 'pixiv'
            : (json['sourceId'] as String),
      );

  final int workId;
  final String title;
  final int authorId;
  final String authorName;
  final String coverUrl;
  final String workType;
  final int visitedAt;
  final int pageCount;
  final int width;
  final int height;
  final List<String> tags;
  final String sourceId;
}

final class PtiloSpotlightArticle {
  const PtiloSpotlightArticle({
    required this.id,
    required this.title,
    this.category = '',
    this.subcategoryLabel = '',
    this.publishDate = '',
    this.thumbnailUrl = '',
    this.articleUrl = '',
  });

  factory PtiloSpotlightArticle.fromJson(Map<String, Object?> json) =>
      PtiloSpotlightArticle(
        id: (json['id'] as num?)?.toInt() ?? 0,
        title: (json['title'] as String?) ?? '',
        category: (json['category'] as String?) ?? '',
        subcategoryLabel: (json['subcategoryLabel'] as String?) ?? '',
        publishDate: (json['publishDate'] as String?) ?? '',
        thumbnailUrl: (json['thumbnailUrl'] as String?) ?? '',
        articleUrl: (json['articleUrl'] as String?) ?? '',
      );

  final int id;
  final String title;
  final String category;
  final String subcategoryLabel;
  final String publishDate;
  final String thumbnailUrl;
  final String articleUrl;
}

final class PtiloCachedImage {
  const PtiloCachedImage({
    required this.url,
    required this.path,
    this.sizeBytes = 0,
    this.cached = false,
  });

  factory PtiloCachedImage.fromJson(Map<String, Object?> json) =>
      PtiloCachedImage(
        url: (json['url'] as String?) ?? '',
        path: (json['path'] as String?) ?? '',
        sizeBytes: (json['sizeBytes'] as num?)?.toInt() ?? 0,
        cached: (json['cached'] as bool?) ?? false,
      );

  final String url;
  final String path;
  final int sizeBytes;
  final bool cached;
}
