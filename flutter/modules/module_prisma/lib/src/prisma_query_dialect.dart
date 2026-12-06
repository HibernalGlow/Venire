import 'package:venire_source_contracts/venire_source_contracts.dart';

/// Prisma 跨站点查询方言类型。
enum PrismaApiDialect {
  danbooruV2,
  gelbooruV02,
  e621Json,
  moebooruJson,
  creatorArchiveRest,
  mangaDexV5,
  libMeApi,
}

/// 将统一搜索条件转译为各站点原生查询方言与实际请求预览。
final class PrismaQueryDialectTranslator {
  const PrismaQueryDialectTranslator._();

  static TranslatedSiteQuery translate({
    required ContentSourceDescriptor descriptor,
    required PrismaApiDialect dialect,
    required SourceSearchQuery query,
    SourceSiteCredentials? credentials,
  }) {
    final effectiveBase = _resolveBaseUrl(descriptor, credentials);
    final allowNsfw = query.includeR18 || (credentials?.allowNsfw ?? false);
    final rawTokens = query.query
        .trim()
        .split(RegExp(r'\s+'))
        .where((t) => t.isNotEmpty)
        .toList();
    final notes = <String>[];

    switch (dialect) {
      case PrismaApiDialect.danbooruV2:
        final tags = <String>[...rawTokens];
        if (!allowNsfw && !tags.any((t) => t.startsWith('rating:'))) {
          tags.add('rating:general');
          notes.add('Danbooru v2 自动附加 rating:general（SFW 保护）');
        }
        if (query.minScore != null && !tags.any((t) => t.startsWith('score:'))) {
          tags.add('score:>=${query.minScore}');
        }
        if (query.hideAi) {
          tags.add('-ai-generated');
        }
        if (query.sort == 'popular_desc' &&
            !tags.any((t) => t.startsWith('order:'))) {
          tags.add('order:score');
        }
        final wire = tags.join(' ').trim();
        final encoded = Uri.encodeQueryComponent(wire);
        return TranslatedSiteQuery(
          sourceId: descriptor.id,
          effectiveBaseUrl: effectiveBase,
          wireQuery: wire,
          requestPreview:
              '$effectiveBase/posts.json?page=${query.page}&limit=${query.limit}&tags=$encoded',
          notes: notes,
        );

      case PrismaApiDialect.gelbooruV02:
        final tags = <String>[...rawTokens];
        if (!allowNsfw && !tags.any((t) => t.startsWith('rating:'))) {
          tags.add('rating:general');
          notes.add('${descriptor.displayName} v0.2 已附加 rating:general');
        }
        if (query.minScore != null) {
          tags.add('score:>=${query.minScore}');
        }
        if (query.hideAi) {
          tags.add('-ai_generated');
        }
        if (query.sort == 'popular_desc' &&
            !tags.any((t) => t.startsWith('sort:'))) {
          tags.add('sort:score:desc');
        }
        final wire = tags.join(' ').trim();
        final authSuffix = (credentials?.hasCredentials ?? false)
            ? '&api_key=***&user_id=${credentials!.userId}'
            : '';
        if (descriptor.capabilities.requiresCredentials &&
            !(credentials?.hasCredentials ?? false)) {
          notes.add('提示：${descriptor.displayName} 建议配置 API Key + User ID 以解除速率限制');
        }
        final pid = query.page > 0 ? query.page - 1 : 0;
        return TranslatedSiteQuery(
          sourceId: descriptor.id,
          effectiveBaseUrl: effectiveBase,
          wireQuery: wire,
          requestPreview:
              '$effectiveBase/index.php?page=dapi&s=post&q=index&json=1&pid=$pid&limit=${query.limit}&tags=${Uri.encodeQueryComponent(wire)}$authSuffix',
          notes: notes,
        );

      case PrismaApiDialect.e621Json:
        final tags = <String>[...rawTokens];
        if (!allowNsfw && !tags.any((t) => t.startsWith('rating:'))) {
          tags.add('rating:s');
          notes.add('e621 使用 rating:s 映射全年龄筛选');
        }
        if (query.minScore != null) {
          tags.add('score:>=${query.minScore}');
        }
        if (query.sort == 'popular_desc' &&
            !tags.any((t) => t.startsWith('order:'))) {
          tags.add('order:favcount');
        }
        final wire = tags.join(' ').trim();
        return TranslatedSiteQuery(
          sourceId: descriptor.id,
          effectiveBaseUrl: effectiveBase,
          wireQuery: wire,
          requestPreview:
              '$effectiveBase/posts.json?page=${query.page}&limit=${query.limit}&tags=${Uri.encodeQueryComponent(wire)}',
          notes: notes,
        );

      case PrismaApiDialect.moebooruJson:
        final tags = <String>[...rawTokens];
        if (!allowNsfw && !tags.any((t) => t.startsWith('rating:'))) {
          tags.add('rating:safe');
          notes.add('Moebooru (Yande.re) 自动附加 rating:safe');
        }
        if (query.minScore != null) {
          tags.add('score:>=${query.minScore}');
        }
        if (query.sort == 'popular_desc' &&
            !tags.any((t) => t.startsWith('order:'))) {
          tags.add('order:score');
        }
        final wire = tags.join(' ').trim();
        return TranslatedSiteQuery(
          sourceId: descriptor.id,
          effectiveBaseUrl: effectiveBase,
          wireQuery: wire,
          requestPreview:
              '$effectiveBase/post.json?page=${query.page}&limit=${query.limit}&tags=${Uri.encodeQueryComponent(wire)}',
          notes: notes,
        );

      case PrismaApiDialect.creatorArchiveRest:
        final q = query.query.trim();
        final isPawchive = descriptor.id == 'pawchive';
        final serviceSegment =
            isPawchive || query.creatorService == CreatorArchiveService.all
            ? ''
            : '&service=${query.creatorService.name}';
        if (query.creatorService != CreatorArchiveService.all) {
          notes.add(
            isPawchive
                ? '已按平台筛选：${query.creatorService.label}（/api/v1/posts 响应后按 service 过滤）'
                : '已锁定创作者归档平台：${query.creatorService.label}',
          );
        }
        final offset = descriptor.zeroBasedPagination
            ? query.page.clamp(0, 999999) * query.limit
            : (query.page - 1).clamp(0, 999999) * query.limit;
        final wire = [
          if (query.creatorService != CreatorArchiveService.all)
            'service:${query.creatorService.name}',
          if (q.isNotEmpty) q,
        ].join(' ');
        final uri = Uri.parse('$effectiveBase/api/v1/posts').replace(
          queryParameters: {
            'o': '$offset',
            if (q.isNotEmpty) 'q': q,
          },
        );
        final preview = serviceSegment.isEmpty
            ? uri.toString()
            : '${uri.toString()}$serviceSegment';
        return TranslatedSiteQuery(
          sourceId: descriptor.id,
          effectiveBaseUrl: effectiveBase,
          wireQuery: wire,
          requestPreview: preview,
          notes: notes,
        );

      case PrismaApiDialect.mangaDexV5:
        final q = query.query.trim();
        final ratings = allowNsfw
            ? 'contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica'
            : 'contentRating[]=safe&contentRating[]=suggestive';
        if (query.language != 'all') {
          notes.add('已按译文语言筛选：${query.language}');
        }
        final offset = (query.page - 1) * query.limit;
        return TranslatedSiteQuery(
          sourceId: descriptor.id,
          effectiveBaseUrl: effectiveBase,
          wireQuery: q,
          requestPreview:
              '$effectiveBase/manga?title=${Uri.encodeQueryComponent(q)}&limit=${query.limit}&offset=$offset&$ratings',
          notes: notes,
        );

      case PrismaApiDialect.libMeApi:
        final q = query.query.trim();
        final siteId = descriptor.id == 'ranobelib' ? '3' : '1';
        notes.add(
          descriptor.id == 'ranobelib'
              ? 'RanobeLib 轻小说 API（支持移交 Fushi 小说阅读器或气泡阅读）'
              : 'MangaLib 漫画 API（支持章节目录直通 Rossi 阅读器）',
        );
        return TranslatedSiteQuery(
          sourceId: descriptor.id,
          effectiveBaseUrl: effectiveBase,
          wireQuery: q,
          requestPreview:
              '$effectiveBase/api/manga?site_id[]=$siteId&page=${query.page}&q=${Uri.encodeQueryComponent(q)}',
          notes: notes,
        );
    }
  }

  static String _resolveBaseUrl(
    ContentSourceDescriptor descriptor,
    SourceSiteCredentials? credentials,
  ) {
    final custom = credentials?.customBaseUrl.trim() ?? '';
    if (custom.isNotEmpty) {
      return custom.endsWith('/')
          ? custom.substring(0, custom.length - 1)
          : custom;
    }
    return descriptor.baseUrl;
  }
}
