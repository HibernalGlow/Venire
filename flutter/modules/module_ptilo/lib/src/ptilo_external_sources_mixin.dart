import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';

import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_workspace_controller.dart';

/// 为 `PtiloWorkspaceController` 注入跨模块共享内容源（继承自 `module_prisma` 的全 13 站点适配）。
/// 零直接 import `module_prisma`，全部通过 `venire_source_contracts` 的 `ContentSourceRegistry` 解耦。
mixin PtiloExternalSourcesMixin on ChangeNotifier {
  ContentSourceRegistry get sourceRegistry;
  String get searchQuery;
  bool get searchHideR18;
  bool get searchHideAi;
  String get searchSort;
  Map<String, PtiloIllustDetail> get detailCache;
  Map<String, List<PtiloIllustComment>> get commentsCache;

  Future<void> createLocalPool({
    required String sourceId,
    required String seedQuery,
    required String name,
  });

  String activeSearchSourceId = 'pixiv';
  CreatorArchiveService activeCreatorService = CreatorArchiveService.all;
  bool prismaDeduplicateByMd5 = true;
  TranslatedSiteQuery? activeTranslatedQuery;
  List<MediaWork> activeExternalWorks = const [];
  int activeExternalPage = 0;
  bool activeExternalHasNextPage = false;
  String? activeExternalError;

  List<ContentSource> get inheritedExternalSources => sourceRegistry.all;
  List<ContentSource> get enabledExternalSources =>
      sourceRegistry.enabledSources;

  void attachExternalSourceListener() {
    sourceRegistry.addListener(_onSourceRegistryChanged);
  }

  void detachExternalSourceListener() {
    sourceRegistry.removeListener(_onSourceRegistryChanged);
  }

  void _onSourceRegistryChanged() => notifyListeners();

  Future<void> onSearchSourceSelected(String sourceId) async {}

  Future<void> selectSearchSource(String sourceId) async {
    activeSearchSourceId = sourceId;
    activeCreatorService = CreatorArchiveService.all;
    activeExternalPage = 0;
    activeExternalHasNextPage = false;
    activeExternalError = null;
    await onSearchSourceSelected(sourceId);
    if (sourceId == 'pixiv') {
      activeTranslatedQuery = null;
      activeExternalWorks = const [];
      notifyListeners();
      return;
    }
    await refreshExternalSearch();
  }

  Future<List<String>> autocompleteExternalTags(String word) async {
    if (activeSearchSourceId == 'pixiv' ||
        activeSearchSourceId == 'all_prisma' ||
        word.trim().isEmpty) {
      return const [];
    }
    final source = sourceRegistry.byId(activeSearchSourceId);
    if (source == null) return const [];
    try {
      return await source.autocompleteTags(word.trim());
    } catch (_) {
      return const [];
    }
  }

  Future<void> selectCreatorService(CreatorArchiveService service) async {
    activeCreatorService = service;
    await refreshExternalSearch();
  }

  Future<void> togglePrismaMd5Deduplication(bool enabled) async {
    prismaDeduplicateByMd5 = enabled;
    if (activeSearchSourceId == 'all_prisma') {
      await refreshExternalSearch();
    } else {
      notifyListeners();
    }
  }

  Future<void> refreshExternalSearch({bool loadMore = false}) async {
    if (activeSearchSourceId == 'pixiv') return;
    activeExternalError = null;
    if (activeSearchSourceId == 'all_prisma') {
      activeTranslatedQuery = null;
      activeExternalHasNextPage = false;
      try {
        activeExternalWorks = await sourceRegistry.searchAcrossSources(
          query: searchQuery,
          includeR18: !searchHideR18,
          hideAi: searchHideAi,
          creatorService: activeCreatorService,
          deduplicateByMd5: prismaDeduplicateByMd5,
        );
      } catch (e) {
        activeExternalError = e.toString();
      }
      notifyListeners();
      return;
    }
    final source = sourceRegistry.byId(activeSearchSourceId);
    if (source == null) {
      activeTranslatedQuery = null;
      activeExternalWorks = const [];
      activeExternalHasNextPage = false;
      notifyListeners();
      return;
    }
    final initialPage = source.descriptor.zeroBasedPagination ? 0 : 1;
    final targetPage = loadMore ? activeExternalPage + 1 : initialPage;
    try {
      final res = await source.search(
        SourceSearchQuery(
          sourceId: activeSearchSourceId,
          query: searchQuery,
          page: targetPage,
          includeR18: !searchHideR18,
          hideAi: searchHideAi,
          sort: searchSort,
          creatorService: activeCreatorService,
        ),
        credentials: sourceRegistry.credentialsFor(activeSearchSourceId),
      );
      activeTranslatedQuery = res.translated;
      activeExternalPage = targetPage;
      activeExternalHasNextPage = res.hasNextPage;
      activeExternalWorks = loadMore
          ? [...activeExternalWorks, ...res.works]
          : res.works;
    } catch (e) {
      activeExternalError = e.toString();
      if (!loadMore) {
        activeExternalWorks = const [];
        activeExternalHasNextPage = false;
      }
    }
    notifyListeners();
  }

  Future<void> loadExternalArtworkDetailExtras(PtiloArtworkItem art) async {
    final source = sourceRegistry.byId(art.sourceId);
    if (source == null) return;
    try {
      final detailed = await source.fetchWorkDetail(art.id);
      List<SourceWorkComment> comments = detailed?.comments ?? const [];
      if (comments.isEmpty && source is WorkCommentProvider) {
        comments = await (source as WorkCommentProvider).fetchWorkComments(
          art.id,
          credentials: sourceRegistry.credentialsFor(art.sourceId),
        );
      }
      if (detailed != null) {
        final resolvedPages = detailed.resolvedPageUrls.isNotEmpty
            ? detailed.resolvedPageUrls
            : art.resolvedMediaUrls;
        detailCache[art.id] = PtiloIllustDetail(
          summary: PtiloIllustSummary(
            id: art.numericId,
            title: detailed.title,
            authorId: art.numericArtistId,
            authorName: detailed.artistName,
            width: art.width,
            height: art.height,
            pageCount: resolvedPages.isNotEmpty
                ? resolvedPages.length
                : detailed.pageCount,
            totalBookmarks: detailed.bookmarkCount,
            tags: detailed.tags,
            previewUrl: detailed.previewUrl.isNotEmpty
                ? detailed.previewUrl
                : art.previewUrl,
            pageUrls: resolvedPages,
            authorAvatarUrl: detailed.artistAvatarUrl.isNotEmpty
                ? detailed.artistAvatarUrl
                : art.authorAvatarUrl,
            createDate: detailed.publishedAt?.toIso8601String() ?? '',
          ),
          caption: detailed.description,
          pageUrls: resolvedPages,
        );
      }
      if (comments.isNotEmpty) {
        commentsCache[art.id] = [
          for (var i = 0; i < comments.length; i++)
            PtiloIllustComment(
              id: int.tryParse(comments[i].id) ?? (i + 1),
              comment: comments[i].body,
              date: comments[i].publishedAt?.toIso8601String() ?? '',
              userId: 0,
              userName: comments[i].authorName,
            ),
        ];
      }
      notifyListeners();
    } catch (_) {}
  }

  void toggleExternalSiteEnabled(String sourceId, bool enabled) {
    final curr = sourceRegistry.credentialsFor(sourceId);
    sourceRegistry.updateCredentials(sourceId, curr.copyWith(enabled: enabled));
  }

  void updateExternalSiteMirror(String sourceId, String customBaseUrl) {
    final curr = sourceRegistry.credentialsFor(sourceId);
    sourceRegistry.updateCredentials(
      sourceId,
      curr.copyWith(customBaseUrl: customBaseUrl.trim()),
    );
  }

  Future<void> createLocalPoolFromActiveSource() async {
    final srcId = activeSearchSourceId == 'all_prisma'
        ? 'danbooru'
        : activeSearchSourceId;
    final seed = searchQuery.trim().isEmpty ? 'ptilopsis' : searchQuery.trim();
    await createLocalPool(
      sourceId: srcId,
      seedQuery: seed,
      name: t.ptilo.tag_pool_srcid_seed(ph1: srcId, ph2: seed),
    );
  }

  PtiloArtworkItem externalWorkToArtworkItem(MediaWork work) {
    final lens = switch (work.kind) {
      MediaWorkKind.chapteredManga => PtiloMediaLens.manga,
      MediaWorkKind.novel => PtiloMediaLens.novel,
      _ => PtiloMediaLens.illust,
    };
    final safeRatio = work.aspectRatio > 0 ? work.aspectRatio : 0.75;
    final width = 900;
    final height = (width / safeRatio).round().clamp(480, 2000);
    final resolvedPageUrls = work.resolvedPageUrls;
    return PtiloArtworkItem(
      id: work.id,
      title: work.title,
      translatedTitle: work.translatedTitle ?? work.title,
      artistId: work.artistId,
      artistName: '${work.artistName} [${work.sourceDisplayName}]',
      translatedArtistName:
          '${work.translatedArtistName ?? work.artistName} [${work.sourceDisplayName}]',
      width: width,
      height: height,
      pageCount: work.pageCount,
      bookmarkCount: work.bookmarkCount,
      tags: work.tags,
      topColor: Color(work.accentTopHex),
      bottomColor: Color(work.accentBottomHex),
      artistStatus: const ArtistStatusSnapshot(
        state: ArtistRelationshipState.neutral,
      ),
      previewUrl: work.previewUrl,
      pageUrls: resolvedPageUrls,
      authorAvatarUrl: work.artistAvatarUrl,
      createDate: work.publishedAt?.toIso8601String() ?? '',
      caption: work.description,
      mediaType: lens,
      isAi: work.isAi,
      isR18: work.isR18,
      sourceId: work.sourceId,
      mediaHeaders: work.mediaHeaders,
    );
  }
}
