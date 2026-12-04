import 'package:flutter/material.dart';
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

  Future<void> selectSearchSource(String sourceId) async {
    activeSearchSourceId = sourceId;
    activeCreatorService = CreatorArchiveService.all;
    if (sourceId == 'pixiv') {
      activeTranslatedQuery = null;
      activeExternalWorks = const [];
      notifyListeners();
      return;
    }
    await refreshExternalSearch();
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

  Future<void> refreshExternalSearch() async {
    if (activeSearchSourceId == 'pixiv') return;
    if (activeSearchSourceId == 'all_prisma') {
      activeTranslatedQuery = null;
      activeExternalWorks = await sourceRegistry.searchAcrossSources(
        query: searchQuery,
        includeR18: !searchHideR18,
        hideAi: searchHideAi,
        creatorService: activeCreatorService,
        deduplicateByMd5: prismaDeduplicateByMd5,
      );
      notifyListeners();
      return;
    }
    final source = sourceRegistry.byId(activeSearchSourceId);
    if (source == null) {
      activeTranslatedQuery = null;
      activeExternalWorks = const [];
      notifyListeners();
      return;
    }
    final res = await source.search(
      SourceSearchQuery(
        sourceId: activeSearchSourceId,
        query: searchQuery,
        includeR18: !searchHideR18,
        hideAi: searchHideAi,
        sort: searchSort,
        creatorService: activeCreatorService,
      ),
      credentials: sourceRegistry.credentialsFor(activeSearchSourceId),
    );
    activeTranslatedQuery = res.translated;
    activeExternalWorks = res.works;
    notifyListeners();
  }

  void toggleExternalSiteEnabled(String sourceId, bool enabled) {
    final curr = sourceRegistry.credentialsFor(sourceId);
    sourceRegistry.updateCredentials(
      sourceId,
      curr.copyWith(enabled: enabled),
    );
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
      name: '标签池 · $srcId · $seed',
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
      pageUrls: work.originalUrl.isNotEmpty ? [work.originalUrl] : const [],
      mediaType: lens,
      isAi: work.isAi,
      isR18: work.isR18,
      sourceId: work.sourceId,
    );
  }
}
