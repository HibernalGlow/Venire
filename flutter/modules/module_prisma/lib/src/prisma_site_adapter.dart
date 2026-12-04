import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'prisma_query_dialect.dart';

/// 单个 Prisma 站点适配器：负责方言转译、标签补全、结构化过滤与详情读取。
final class PrismaSiteAdapter implements ContentSource {
  PrismaSiteAdapter({
    required this.descriptor,
    required this.dialect,
    required List<MediaWork> seedWorks,
    required List<String> tagVocabulary,
  }) : _seedWorks = List.unmodifiable(seedWorks),
       _tagVocabulary = List.unmodifiable(tagVocabulary);

  @override
  final ContentSourceDescriptor descriptor;
  final PrismaApiDialect dialect;
  final List<MediaWork> _seedWorks;
  final List<String> _tagVocabulary;

  @override
  TranslatedSiteQuery translateQuery(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  }) {
    return PrismaQueryDialectTranslator.translate(
      descriptor: descriptor,
      dialect: dialect,
      query: query,
      credentials: credentials,
    );
  }

  @override
  Future<SourceSearchResult> search(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  }) async {
    final translated = translateQuery(query, credentials: credentials);
    final allowNsfw = query.includeR18 || (credentials?.allowNsfw ?? false);
    final tokens = query.query
        .trim()
        .toLowerCase()
        .split(RegExp(r'\s+'))
        .where((t) => t.isNotEmpty)
        .toList();

    final includeTokens = <String>[];
    final excludeTokens = <String>[];
    for (final token in tokens) {
      if (token.startsWith('rating:') ||
          token.startsWith('score:') ||
          token.startsWith('order:') ||
          token.startsWith('sort:') ||
          token.startsWith('service:')) {
        continue;
      }
      if (token.startsWith('-') && token.length > 1) {
        excludeTokens.add(token.substring(1));
      } else {
        includeTokens.add(token);
      }
    }

    final filtered = _seedWorks.where((work) {
      if (!allowNsfw && work.isR18) return false;
      if (query.hideAi && work.isAi) return false;
      if (query.minScore != null && work.score < query.minScore!) return false;
      if (query.creatorService != CreatorArchiveService.all &&
          work.creatorService != null &&
          work.creatorService != query.creatorService) {
        return false;
      }
      final haystack = [
        work.title,
        work.translatedTitle ?? '',
        work.artistName,
        work.translatedArtistName ?? '',
        ...work.tags,
      ].join(' ').toLowerCase();

      for (final ex in excludeTokens) {
        if (haystack.contains(ex)) return false;
      }
      for (final inc in includeTokens) {
        if (!haystack.contains(inc)) return false;
      }
      return true;
    }).toList();

    if (query.sort == 'popular_desc') {
      filtered.sort((a, b) => b.score.compareTo(a.score));
    }

    return SourceSearchResult(
      sourceId: descriptor.id,
      translated: translated,
      works: filtered,
      totalEstimate: filtered.length,
      hasNextPage: false,
    );
  }

  @override
  Future<List<String>> autocompleteTags(String prefix, {int limit = 10}) async {
    final p = prefix.trim().toLowerCase();
    if (p.isEmpty) return _tagVocabulary.take(limit).toList(growable: false);
    return _tagVocabulary
        .where((t) => t.toLowerCase().contains(p))
        .take(limit)
        .toList(growable: false);
  }

  @override
  Future<MediaWork?> fetchWorkDetail(String workId) async {
    for (final work in _seedWorks) {
      if (work.id == workId) return work;
    }
    return null;
  }
}
