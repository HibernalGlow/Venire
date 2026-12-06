import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'pawchive_models.dart';
import 'prisma_cloud_link_extractor.dart';
import 'prisma_http_transport.dart';

/// Pawchive JSON 响应到统一契约模型（`MediaWork` / `SourceCreatorProfile` / `SourceWorkComment`）的映射器。
abstract final class PawchivePostMapper {
  static List<dynamic> extractPostItems(Object? data) {
    if (data is List) return data;
    if (data is Map) {
      final posts = data['posts'] ?? data['data'] ?? data['results'];
      if (posts is List) return posts;
    }
    return const [];
  }

  static MediaWork? mapPostToMediaWork(
    Map<String, dynamic> json, {
    required String sourceId,
    required String sourceDisplayName,
    required String service,
    required String artistId,
    required String baseUrl,
    String artistNameOverride = '',
    List<SourceCreatorProfile>? cachedCreators,
  }) {
    final postId = (json['id'] ?? json['post_id'] ?? '').toString().trim();
    if (postId.isEmpty) return null;

    final rawTitle = (json['title'] ?? '').toString().trim();
    final published =
        PawchiveMediaClassifier.parseDate(json['published']) ??
        PawchiveMediaClassifier.parseDate(json['added']) ??
        PawchiveMediaClassifier.parseDate(json['edited']);
    final postSource = PawchiveEndpoints.postSourceUrl(
      service,
      artistId,
      postId,
      baseUrl: baseUrl,
    );
    final rawContent = (json['content'] ?? '').toString();
    final embed = json['embed'] is Map
        ? Map<String, dynamic>.from(json['embed'] as Map)
        : null;
    final cloudLinks = PrismaCloudLinkExtractor.extractLinks(
      content: rawContent,
      source: postSource,
      embed: embed,
    );
    final cleanDesc = PrismaCloudLinkExtractor.cleanCommentary(rawContent);
    final description = cleanDesc.isNotEmpty ? cleanDesc : rawContent.trim();

    final files = _collectDedupedFiles(json);
    final postCoverUrl = _findFirstImageThumbnail(files);
    final mappedAttachments = <CreatorPostAttachment>[];
    final photoPageUrls = <String>[];
    var primaryFileType = '';
    var hasVideoOrAudio = false;

    for (final fileMap in files) {
      final rawPath = (fileMap['path'] ?? '').toString();
      final fileName = (fileMap['name'] ?? '').toString();
      final server = (fileMap['server'] ?? '').toString();
      final previewOnly = fileMap['preview_only'] == true;
      final sizeBytes = (fileMap['size'] as num?)?.toInt() ?? 0;

      final type = PawchiveMediaClassifier.classifyFileTypeFor(
        rawPath,
        fileName,
      );
      final isPhoto = type == 'photo' || type == 'gif';
      // img.pawchive.pw/thumbnail 仅对 photo/gif 生成缩略图；音视频与压缩包不可直接请求缩略图域名。
      final thumb = isPhoto
          ? PawchiveEndpoints.thumbnailUrl(rawPath)
          : (postCoverUrl ?? '');
      final original = PawchiveEndpoints.fileDownloadUrl(
        rawPath,
        fileName,
        server,
      );
      final fileUrl = previewOnly && isPhoto ? thumb : original;
      if (fileUrl.isEmpty) continue;

      if (primaryFileType.isEmpty) primaryFileType = type;
      if (type == 'video' || type == 'audio') hasVideoOrAudio = true;
      if (isPhoto) {
        photoPageUrls.add(fileUrl);
      }

      final displayName =
          fileName.isNotEmpty ? fileName : rawPath.split('/').last;
      mappedAttachments.add(
        CreatorPostAttachment(
          name: displayName,
          url: fileUrl,
          kind: type,
          sizeBytes: sizeBytes,
          previewUrl: thumb,
          previewOnly: previewOnly,
        ),
      );
    }

    for (final link in cloudLinks) {
      final isDirectVideo =
          link.isStreamable &&
          (link.service == PrismaCloudServiceType.genericVideo ||
              PawchiveMediaClassifier.classifyFileTypeFor(
                    link.url,
                    link.title,
                  ) ==
                  'video');
      final linkUrl = link.directStreamUrl ?? link.url;
      if (mappedAttachments.any((a) => a.url == linkUrl)) continue;
      mappedAttachments.add(
        CreatorPostAttachment(
          name: link.title,
          url: linkUrl,
          kind: isDirectVideo ? 'video' : 'link',
        ),
      );
      if (primaryFileType.isEmpty) {
        primaryFileType = isDirectVideo ? 'video' : 'link';
      }
      if (isDirectVideo) hasVideoOrAudio = true;
    }

    if (mappedAttachments.isEmpty && description.isEmpty && rawTitle.isEmpty) {
      return null;
    }
    if (primaryFileType.isEmpty) {
      primaryFileType = cloudLinks.isEmpty ? 'text' : 'link';
    }

    final resolvedArtistName = _resolveArtistName(
      json,
      service: service,
      artistId: artistId,
      overrideName: artistNameOverride,
      cachedCreators: cachedCreators,
    );
    final uniqueTags = _buildTags(
      json: json,
      service: service,
      artistName: resolvedArtistName,
      primaryFileType: primaryFileType,
      hasFiles: files.isNotEmpty,
      hasCloudLinks: cloudLinks.isNotEmpty,
    );

    final originalUrl = photoPageUrls.isNotEmpty
        ? photoPageUrls.first
        : (mappedAttachments.isNotEmpty ? mappedAttachments.first.url : '');
    final kind = photoPageUrls.length > 1
        ? MediaWorkKind.imageGallery
        : (hasVideoOrAudio && photoPageUrls.isEmpty)
        ? MediaWorkKind.audioVideo
        : mappedAttachments.length > 1
        ? MediaWorkKind.imageGallery
        : MediaWorkKind.singleImage;

    final parsedService = PawchiveMediaClassifier.parseService(service);
    final title = rawTitle.isNotEmpty
        ? rawTitle
        : (description.isNotEmpty ? description : postId);
    final score =
        (json['favorited'] as num?)?.toInt() ??
        (json['score'] as num?)?.toInt() ??
        0;

    return MediaWork(
      id: '$service:$artistId:$postId',
      sourceId: sourceId,
      sourceDisplayName: sourceDisplayName,
      category: ContentSourceCategory.creatorArchive,
      kind: kind,
      title: title,
      artistId: '$service:$artistId',
      artistName: resolvedArtistName,
      tags: uniqueTags,
      pageCount: photoPageUrls.isNotEmpty
          ? photoPageUrls.length
          : (mappedAttachments.isNotEmpty ? mappedAttachments.length : 1),
      score: score,
      bookmarkCount: score,
      md5: json['md5']?.toString(),
      previewUrl: postCoverUrl ?? '',
      originalUrl: originalUrl,
      pageUrls: photoPageUrls,
      description: description,
      sourceUrl: postSource,
      publishedAt: published,
      artistAvatarUrl: PawchiveEndpoints.creatorAvatarUrl(
        service,
        artistId,
        baseUrl: baseUrl,
      ),
      primaryFileType: primaryFileType,
      mediaHeaders: PrismaHttpHeaders.pawchiveMediaHeaders(
        referer: '$baseUrl/',
      ),
      creatorService: parsedService == CreatorArchiveService.all
          ? null
          : parsedService,
      attachments: mappedAttachments,
      accentTopHex: 0xFF5C4B99,
      accentBottomHex: 0xFF231D42,
    );
  }

  static List<SourceWorkComment> parseComments(
    Object? data, {
    required String postId,
    required String sourceId,
  }) {
    final items = data is Map ? (data['comments'] ?? data['data']) : data;
    if (items is! List) return const [];
    return items
        .whereType<Map>()
        .map((item) {
          final json = Map<String, dynamic>.from(item);
          return SourceWorkComment(
            id: (json['id'] ?? json['comment_id'] ?? '').toString(),
            workId: postId,
            sourceId: sourceId,
            authorName:
                (json['commenter'] ??
                        json['author'] ??
                        json['username'] ??
                        'user')
                    .toString(),
            body: (json['content'] ?? json['body'] ?? json['comment'] ?? '')
                .toString(),
            publishedAt:
                PawchiveMediaClassifier.parseDate(json['published']) ??
                PawchiveMediaClassifier.parseDate(json['added']),
          );
        })
        .where((c) => c.id.isNotEmpty && c.body.isNotEmpty)
        .toList(growable: false);
  }

  static List<SourceCreatorProfile> parseCreators(
    Object? data, {
    required String sourceId,
    required String baseUrl,
  }) {
    final items = data is Map ? data['data'] : data;
    if (items is! List) return const [];
    return items
        .whereType<Map>()
        .map((item) {
          final json = Map<String, dynamic>.from(item);
          final service = (json['service'] ?? '').toString();
          final artistId =
              (json['id'] ?? json['creator_id'] ?? json['user_id'] ?? '')
                  .toString();
          final name =
              (json['name'] ??
                      json['display_name'] ??
                      json['username'] ??
                      artistId)
                  .toString();
          return SourceCreatorProfile(
            id: artistId,
            sourceId: sourceId,
            service: service,
            name: name,
            displayName: name,
            avatarUrl: PawchiveEndpoints.creatorAvatarUrl(
              service,
              artistId,
              baseUrl: baseUrl,
            ),
            bannerUrl: PawchiveEndpoints.creatorBannerUrl(
              service,
              artistId,
              baseUrl: baseUrl,
            ),
            updatedAt: PawchiveMediaClassifier.parseDate(json['updated']),
            postCount: (json['favorited'] as num?)?.toInt(),
            url: PawchiveEndpoints.creatorProfileUrl(
              service,
              artistId,
              baseUrl: baseUrl,
            ),
          );
        })
        .where((creator) {
          if (creator.id.isEmpty) return false;
          final s = creator.service.toLowerCase();
          return s == 'patreon' || s == 'fanbox';
        })
        .toList(growable: false);
  }

  static List<SourceCreatorProfile> rankCreators(
    List<SourceCreatorProfile> creators,
    String query, [
    PawchiveCreatorSortOrder sort = PawchiveCreatorSortOrder.popularityDesc,
  ]) {
    final ranked = [...creators];
    ranked.sort((a, b) {
      if (query.isNotEmpty) {
        final aExact = a.displayName.toLowerCase() == query;
        final bExact = b.displayName.toLowerCase() == query;
        if (aExact != bExact) return aExact ? -1 : 1;

        final aStarts = a.displayName.toLowerCase().startsWith(query);
        final bStarts = b.displayName.toLowerCase().startsWith(query);
        if (aStarts != bStarts) return aStarts ? -1 : 1;
      }
      switch (sort) {
        case PawchiveCreatorSortOrder.postsAsc:
          final pA = a.postCount ?? 0;
          final pB = b.postCount ?? 0;
          if (pA != pB) return pA.compareTo(pB);
          break;
        case PawchiveCreatorSortOrder.postsDesc:
        case PawchiveCreatorSortOrder.popularityDesc:
          final pA = a.postCount ?? 0;
          final pB = b.postCount ?? 0;
          if (pA != pB) return pB.compareTo(pA);
          break;
        case PawchiveCreatorSortOrder.recentPosts:
          final uA = a.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
          final uB = b.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
          if (uA != uB) return uB.compareTo(uA);
          break;
        case PawchiveCreatorSortOrder.oldestPosts:
          final uA = a.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
          final uB = b.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
          if (uA != uB) return uA.compareTo(uB);
          break;
        case PawchiveCreatorSortOrder.nameAsc:
          return a.displayName.toLowerCase().compareTo(
            b.displayName.toLowerCase(),
          );
      }
      final uA = a.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      final uB = b.updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      return uB.compareTo(uA);
    });
    return ranked;
  }

  static List<Map<String, dynamic>> _collectDedupedFiles(
    Map<String, dynamic> json,
  ) {
    final files = <Map<String, dynamic>>[];
    final file = json['file'];
    if (file is Map && file.isNotEmpty) {
      files.add(Map<String, dynamic>.from(file));
    }
    final attachmentsRaw = json['attachments'];
    if (attachmentsRaw is List) {
      for (final att in attachmentsRaw.whereType<Map>()) {
        final m = Map<String, dynamic>.from(att);
        final path = (m['path'] ?? '').toString();
        if (path.isNotEmpty &&
            files.any((e) => (e['path'] ?? '').toString() == path)) {
          continue;
        }
        files.add(m);
      }
    }
    return files;
  }

  static String? _findFirstImageThumbnail(List<Map<String, dynamic>> files) {
    for (final f in files) {
      final p = (f['path'] ?? '').toString();
      final n = (f['name'] ?? '').toString();
      if (PawchiveMediaClassifier.isPhotoOrGif(p, n) && p.isNotEmpty) {
        return PawchiveEndpoints.thumbnailUrl(p);
      }
    }
    return null;
  }

  static String _resolveArtistName(
    Map<String, dynamic> json, {
    required String service,
    required String artistId,
    required String overrideName,
    required List<SourceCreatorProfile>? cachedCreators,
  }) {
    if (overrideName.trim().isNotEmpty) return overrideName.trim();
    final direct =
        (json['username'] ??
                json['user_name'] ??
                json['author'] ??
                json['artist_name'] ??
                '')
            .toString()
            .trim();
    if (direct.isNotEmpty) return direct;
    if (cachedCreators != null) {
      for (final creator in cachedCreators) {
        if (creator.service.toLowerCase() == service.toLowerCase() &&
            creator.id.toLowerCase() == artistId.toLowerCase()) {
          return creator.displayName;
        }
      }
    }
    return artistId;
  }

  static List<String> _buildTags({
    required Map<String, dynamic> json,
    required String service,
    required String artistName,
    required String primaryFileType,
    required bool hasFiles,
    required bool hasCloudLinks,
  }) {
    final rawTags = <String>[
      if (service.isNotEmpty) service,
      if (artistName.isNotEmpty) artistName,
      if (json['tags'] is List)
        for (final t in json['tags'] as List)
          if (t != null && t.toString().trim().isNotEmpty)
            t.toString().trim(),
      if (primaryFileType == 'audio') 'audio',
      if (!hasFiles && hasCloudLinks) 'cloud_mirror',
      if (!hasFiles && !hasCloudLinks) 'text_post',
    ];
    final uniqueTags = <String>[];
    final seenTags = <String>{};
    for (final tag in rawTags) {
      if (seenTags.add(tag)) uniqueTags.add(tag);
    }
    return uniqueTags;
  }
}
