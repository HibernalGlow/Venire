import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_network_direct/venire_network_direct.dart';
import 'package:venire_quick_review/venire_quick_review.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_external_sources_mixin.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_workspace_models.dart';

export 'ptilo_workspace_models.dart';

part 'ptilo_workspace_controller_actions.dart';
part 'ptilo_workspace_sync_actions.dart';

final class PtiloWorkspaceController extends ChangeNotifier
    with PtiloExternalSourcesMixin {
  PtiloWorkspaceController({
    PtiloCoreClient? client,
    ContentSourceRegistry? sourceRegistry,
  }) : client = client ?? PtiloCoreClient(),
       sourceRegistry = sourceRegistry ?? ContentSourceRegistry.instance {
    attachExternalSourceListener();
    if (!this.client.isLiveKotlinDaemon) {
      bookmarkedIds.addAll([
        for (final art in catalog)
          if (art.initialBookmarked) art.id,
      ]);
      bubbles.openOrFocus(
        WorkspaceBubbleItem(
          workspaceId: 'artist:ptilopsis',
          displayTitle: t.ptilo.ptilopsis_artist,
          kind: WorkspaceBubbleKind.artist,
          itemCount: 18,
        ),
      );
      bubbles.openOrFocus(
        WorkspaceBubbleItem(
          workspaceId: 'novel:fuyunjian',
          displayTitle: t.ptilo.fuyun_jian_artbook,
          kind: WorkspaceBubbleKind.novel,
          progress: 0.64,
        ),
      );
      bubbles.unfocusToMain();
    }
  }

  final PtiloCoreClient client;

  void _notifyWorkspaceListeners() => notifyListeners();
  @override
  final ContentSourceRegistry sourceRegistry;
  final WorkspaceBubbleController bubbles = WorkspaceBubbleController();
  final QuickReviewController quickReview = QuickReviewController(
    useStackMode: true,
  );
  final BookmarkArtistCueStore bookmarkCue = BookmarkArtistCueStore();

  /// 仅供无 JVM 离线预览 / Widget 测试回退使用；连接真实 Kotlin 守护进程后主列表 100% 来自后端。
  static const List<PtiloArtworkItem> catalog = ptiloOfflineFallbackCatalog;

  // ── 实时后端连接与数据状态 ──
  bool isBootstrapping = false;
  String? lastBackendError;
  PtiloCapabilities? capabilities;
  PtiloAuthStatus? authStatus;

  List<PtiloArtworkItem> recommendItems = [];
  String? recommendNextCursor;
  bool loadingRecommend = false;

  List<PtiloArtworkItem> discoverHotItems = [];
  List<PtiloArtworkItem> discoverMonthlyItems = [];
  List<PtiloArtworkItem> discoverNewItems = [];
  List<PtiloTrendingTag> trendingTags = [];
  List<PtiloSpotlightArticle> spotlightArticles = [];

  List<PtiloArtworkItem> rankingItems = [];
  String? rankingDate;
  String? rankingNextCursor;
  bool loadingRanking = false;

  List<PtiloArtworkItem> followingItems = [];
  List<PtiloArtworkItem> followingNovelItems = [];
  String followingRestrict = 'all';
  String? followingNextCursor;
  String? followingNovelNextCursor;
  bool loadingFollowing = false;

  List<PtiloArtworkItem> remoteSearchItems = [];
  String? searchNextCursor;
  bool loadingSearch = false;
  List<String> autocompleteSuggestions = [];

  List<PtiloArtworkItem> remoteBookmarkItems = [];
  List<PtiloBrowseHistoryItem> browseHistory = [];

  // ── 详情页与气泡工作区实时数据 ──
  final Map<String, PtiloIllustDetail> detailCache = {};
  final Map<String, List<PtiloIllustComment>> commentsCache = {};
  final Map<String, List<PtiloArtworkItem>> relatedCache = {};
  final Map<String, String?> relatedNextCursorCache = {};
  bool loadingMoreRelated = false;
  final Map<String, PtiloUserDetail> artistProfileCache = {};
  final Map<String, List<PtiloArtworkItem>> artistIllustsCache = {};
  final Map<String, List<PtiloArtworkItem>> artistMangaCache = {};
  final Map<String, List<PtiloArtworkItem>> artistBookmarksCache = {};
  final Map<String, PtiloNovelRead> novelReadCache = {};

  // ── 卡片排版与密度设置（对齐原版 PtiloFeedPresentationSettings）──
  PtiloFeedLayoutMode layoutMode = PtiloFeedLayoutMode.masonry;
  PtiloCardAspectMode cardAspectMode = PtiloCardAspectMode.masonry;
  PtiloCardInfoStyle cardInfoStyle = PtiloCardInfoStyle.overlay;
  int densityOffset = 0;
  bool masonryMultiImageCarousel = true;

  // ── 收藏 / Keep / 稍后再看 / 屏蔽 / 本地标签池 / 账号 / 手势 ──
  final Set<String> bookmarkedIds = {};
  final Set<int> keptIds = {120002};
  List<PtiloWatchLaterItem> watchLaterItems = [];
  List<String> mutedTags = ['R-18G'];
  List<PtiloLocalPoolSummary> localPools = [];
  List<PtiloAccountSummary> accounts = [];
  List<PtiloGestureTemplate> gestureTemplates = [];
  PtiloGestureRecognition? lastGestureResult;
  final Set<String> followedArtistIds = {
    'artist:ptilopsis',
    'artist:ink_leaf',
    'artist:maki',
  };
  final Set<String> favoriteTags = {
    t.ptilo.ptilopsis,
    t.ptilo.impasto,
    t.ptilo.landscape_2,
  };

  PtiloMediaLens mediaLens = PtiloMediaLens.all;
  PtiloRankingDimension activeRanking = PtiloRankingDimension.day;
  String secondaryKeyword = '';
  PtiloMediaLens secondaryMediaType = PtiloMediaLens.all;
  bool secondaryHideAi = false;
  bool secondaryHideBookmarked = false;
  int? secondaryMinBookmarks;

  String searchQuery = '';
  PtiloMediaLens searchMediaType = PtiloMediaLens.all;
  String searchSort = 'popular_desc';
  bool searchHideAi = false;
  bool searchHideR18 = true;
  PtiloSearchProviderOverride searchEntryOverride =
      PtiloSearchProviderOverride.autoFollowWorkspace;
  PtiloSearchProviderOverride searchHistoryOverride =
      PtiloSearchProviderOverride.autoFollowWorkspace;
  final List<String> pinnedKeywords = [
    t.ptilo.ptilopsis,
    t.ptilo.impasto,
    t.ptilo.rainy_night,
  ];
  final List<String> searchHistory = [
    t.ptilo.arknights,
    t.ptilo.landscape_2,
    t.ptilo.manga,
  ];
  final List<PtiloSearchPreset> searchPresets = [
    const PtiloSearchPreset(
      id: 'preset_ptilopsis',
      name: '白面鸮 · 1000+',
      query: '白面鸮',
      unreadNewCount: 3,
      collectedCount: 128,
    ),
    const PtiloSearchPreset(
      id: 'preset_arknights_landscape',
      name: '明日方舟 风景',
      query: '明日方舟 风景',
      autoCheckEnabled: false,
    ),
  ];
  String? activeSearchPresetId;

  String downloadPathTemplate = '{source}/{artist}/{id}_{title}_p{page}.{ext}';
  String? previousPathTemplate;
  List<PtiloDownloadTaskSummary> downloadTasks = [];

  bool translationEnabled = true;
  PtiloTranslationDisplayStyle translationStyle =
      PtiloTranslationDisplayStyle.sideBySide;
  bool danmakuSpamFilterEnabled = true;
  final Set<DanmakuSource> danmakuSources = {
    DanmakuSource.comments,
    DanmakuSource.tags,
  };
  final Map<String, List<String>> customCommentsByWorkId = {};
  DirectTransportConfig directNetworkConfig = const DirectTransportConfig();
  bool silentAutoRestoreProgress = true;
  String? lastSyncStatus;
  final Map<String, String> gestureBindings = {
    '○': t.ptilo.bookmark_this_artwork,
    '>': t.ptilo.back_to_top,
    'V': t.ptilo.add_to_watch_later,
    '←': t.ptilo.back_one_level_2,
  };

  bool _cloudSyncing = false;

  bool get isLiveBackend => client.isLiveKotlinDaemon;

  List<PtiloArtworkItem> _mapNovelSummaries(List<PtiloNovelSummary> list) {
    final muteSet = mutedTags.toSet();
    final mapped = <PtiloArtworkItem>[];
    for (final dto in list) {
      if (dto.isBookmarked) bookmarkedIds.add('novel:${dto.id}');
      mapped.add(
        PtiloArtworkItem.fromNovelSummary(
          dto,
          followedArtistIds: followedArtistIds,
          bookmarkedIds: bookmarkedIds,
          mutedTags: muteSet,
        ),
      );
    }
    return mapped;
  }

  List<PtiloArtworkItem> _mapSummaries(List<PtiloIllustSummary> list) {
    final muteSet = mutedTags.toSet();
    final mapped = <PtiloArtworkItem>[];
    for (final dto in list) {
      if (dto.isBookmarked) bookmarkedIds.add(dto.id.toString());
      mapped.add(
        PtiloArtworkItem.fromSummary(
          dto,
          followedArtistIds: followedArtistIds,
          bookmarkedIds: bookmarkedIds,
          mutedTags: muteSet,
        ),
      );
    }
    return mapped;
  }

  /// 初始化并从纯血 Kotlin 后端拉取真实账号、发现货架、推荐流、本地存储状态。
  Future<void> hydrateFromBackend() async {
    isBootstrapping = true;
    lastBackendError = null;
    notifyListeners();

    try {
      await client.connect();
      capabilities = await client.getCapabilities();
      authStatus = await _safeCall(() => client.getAuthStatus());
      accounts = await _safeCall(() => client.listAccounts()) ?? accounts;
      keptIds
        ..clear()
        ..addAll(await _safeCall(() => client.listKeptIds()) ?? const {});
      watchLaterItems =
          await _safeCall(() => client.listWatchLater()) ?? watchLaterItems;
      final mutes = await _safeCall(() => client.getMutes());
      if (mutes != null) mutedTags = mutes.tags;
      localPools = await _safeCall(() => client.listLocalPools()) ?? localPools;
      gestureTemplates =
          await _safeCall(() => client.listGestureTemplates()) ??
          gestureTemplates;
      downloadTasks =
          await _safeCall(() => client.listDownloadTasks()) ?? downloadTasks;
      browseHistory =
          await _safeCall(() => client.listBrowseHistory()) ?? browseHistory;

      if (isLiveBackend) {
        await Future.wait([
          loadRecommendFeed(refresh: true),
          _loadDiscoverShelves(),
          loadRankingFeed(activeRanking, refresh: true),
        ]);
      }
    } catch (e) {
      lastBackendError = '$e';
    } finally {
      isBootstrapping = false;
      notifyListeners();
    }
  }

  Future<T?> _safeCall<T>(Future<T> Function() fn) async {
    try {
      return await fn();
    } catch (_) {
      return null;
    }
  }

  Future<void> _loadDiscoverShelves() async {
    final results = await Future.wait([
      _safeCall(() => client.getTrendingTags()),
      _safeCall(() => client.getRankingFeed(mode: 'day', limit: 24)),
      _safeCall(() => client.getRankingFeed(mode: 'month', limit: 24)),
      _safeCall(() => client.getNewIllusts(limit: 20)),
      _safeCall(() => client.getSpotlightArticles(limit: 10)),
    ]);

    final tags = results[0] as List<PtiloTrendingTag>?;
    if (tags != null && tags.isNotEmpty) trendingTags = tags;

    final hot = results[1] as PtiloPagedResult<PtiloIllustSummary>?;
    if (hot != null && hot.items.isNotEmpty) {
      discoverHotItems = _mapSummaries(hot.items);
    }

    final monthly = results[2] as PtiloPagedResult<PtiloIllustSummary>?;
    if (monthly != null && monthly.items.isNotEmpty) {
      discoverMonthlyItems = _mapSummaries(monthly.items);
    }

    final newest = results[3] as PtiloPagedResult<PtiloIllustSummary>?;
    if (newest != null && newest.items.isNotEmpty) {
      discoverNewItems = _mapSummaries(newest.items);
    }

    final spots = results[4] as PtiloPagedResult<PtiloSpotlightArticle>?;
    if (spots != null && spots.items.isNotEmpty) {
      spotlightArticles = spots.items;
    }
    notifyListeners();
  }

  Future<void> loadRecommendFeed({bool refresh = false}) async {
    if (loadingRecommend) return;
    loadingRecommend = true;
    notifyListeners();
    try {
      final page = await client.getHomeFeed(
        mode: 'recommended',
        limit: 30,
        cursor: refresh ? null : recommendNextCursor,
      );
      final mapped = _mapSummaries(page.items);
      if (refresh) {
        recommendItems = mapped;
      } else {
        final existingIds = recommendItems.map((e) => e.id).toSet();
        recommendItems = [
          ...recommendItems,
          ...mapped.where((e) => !existingIds.contains(e.id)),
        ];
      }
      recommendNextCursor = page.nextCursor;
      lastBackendError = null;
    } catch (e) {
      lastBackendError = '$e';
    } finally {
      loadingRecommend = false;
      notifyListeners();
    }
  }

  Future<void> loadRankingFeed(
    PtiloRankingDimension dim, {
    bool refresh = false,
  }) async {
    activeRanking = dim;
    if (!isLiveBackend) {
      notifyListeners();
      return;
    }
    if (loadingRanking) return;
    loadingRanking = true;
    notifyListeners();
    try {
      final page = await client.getRankingFeed(
        mode: dim.apiMode,
        date: rankingDate,
        limit: 30,
        cursor: refresh ? null : rankingNextCursor,
      );
      final mapped = _mapSummaries(page.items);
      if (refresh) {
        rankingItems = mapped;
      } else {
        rankingItems = [...rankingItems, ...mapped];
      }
      rankingNextCursor = page.nextCursor;
    } catch (e) {
      lastBackendError = '$e';
    } finally {
      loadingRanking = false;
      notifyListeners();
    }
  }

  Future<void> loadFollowingFeed({
    bool refresh = false,
    String? restrict,
  }) async {
    if (restrict != null) followingRestrict = restrict;
    if (!isLiveBackend || loadingFollowing) return;
    loadingFollowing = true;
    notifyListeners();
    try {
      final results = await Future.wait([
        _safeCall(
          () => client.getFollowingFeed(
            restrict: followingRestrict,
            limit: 30,
            cursor: refresh ? null : followingNextCursor,
          ),
        ),
        _safeCall(
          () => client.getFollowingNovels(
            restrict: followingRestrict,
            limit: 30,
            cursor: refresh ? null : followingNovelNextCursor,
          ),
        ),
      ]);
      final illustPage = results[0] as PtiloPagedResult<PtiloIllustSummary>?;
      if (illustPage != null) {
        final mapped = _mapSummaries(illustPage.items);
        followingItems = refresh ? mapped : [...followingItems, ...mapped];
        followingNextCursor = illustPage.nextCursor;
      }
      final novelPage = results[1] as PtiloPagedResult<PtiloNovelSummary>?;
      if (novelPage != null) {
        final mappedNovels = _mapNovelSummaries(novelPage.items);
        followingNovelItems = refresh
            ? mappedNovels
            : [...followingNovelItems, ...mappedNovels];
        followingNovelNextCursor = novelPage.nextCursor;
      }
    } catch (e) {
      lastBackendError = '$e';
    } finally {
      loadingFollowing = false;
      notifyListeners();
    }
  }

  Future<void> executeRemoteSearch({bool refresh = true}) async {
    if (activeSearchSourceId != 'pixiv') {
      if (loadingSearch) return;
      loadingSearch = true;
      notifyListeners();
      try {
        await refreshExternalSearch(loadMore: !refresh);
      } finally {
        loadingSearch = false;
        notifyListeners();
      }
      return;
    }
    final kw = searchQuery.trim();
    if (!isLiveBackend || kw.isEmpty || loadingSearch) return;
    loadingSearch = true;
    notifyListeners();
    try {
      final page = await client.searchIllustrations(
        query: kw,
        contentType: searchMediaType.apiValue,
        sort: searchSort,
        aiMode: searchHideAi ? 'hide_ai' : 'all',
        r18Mode: searchHideR18 ? 'safe' : 'all',
        limit: 30,
        cursor: refresh ? null : searchNextCursor,
      );
      final mapped = _mapSummaries(page.items);
      remoteSearchItems = refresh ? mapped : [...remoteSearchItems, ...mapped];
      searchNextCursor = page.nextCursor;
    } catch (e) {
      lastBackendError = '$e';
    } finally {
      loadingSearch = false;
      notifyListeners();
    }
  }

  Future<void> fetchAutocomplete(String word) async {
    if (activeSearchSourceId != 'pixiv') {
      autocompleteSuggestions = await autocompleteExternalTags(word);
      notifyListeners();
      return;
    }
    if (!isLiveBackend || word.trim().isEmpty) {
      autocompleteSuggestions = [];
      notifyListeners();
      return;
    }
    final list = await _safeCall(() => client.searchAutocomplete(word));
    autocompleteSuggestions = list ?? [];
    notifyListeners();
  }

  Future<void> loadBookmarksAndHistory() async {
    if (!isLiveBackend) return;
    final bm = await _safeCall(() => client.listBookmarks(limit: 40));
    if (bm != null) remoteBookmarkItems = _mapSummaries(bm.items);
    final hist = await _safeCall(() => client.listBrowseHistory(limit: 60));
    if (hist != null) browseHistory = hist;
    notifyListeners();
  }

  Future<void> loadArtworkDetailExtras(PtiloArtworkItem art) async {
    if (art.sourceId != 'pixiv') {
      await loadExternalArtworkDetailExtras(art);
      return;
    }
    if (!isLiveBackend || art.numericId <= 0) return;
    final id = art.numericId;
    final results = await Future.wait([
      _safeCall(() => client.getIllustrationDetail(id)),
      _safeCall(() => client.getIllustComments(id)),
      _safeCall(() => client.getRelatedIllustrations(id, limit: 12)),
    ]);
    final detail = results[0] as PtiloIllustDetail?;
    if (detail != null) detailCache[art.id] = detail;
    final comments = results[1] as List<PtiloIllustComment>?;
    if (comments != null) commentsCache[art.id] = comments;
    final related = results[2] as PtiloPagedResult<PtiloIllustSummary>?;
    if (related != null) {
      relatedCache[art.id] = _mapSummaries(related.items);
      relatedNextCursorCache[art.id] = related.nextCursor;
    }
    notifyListeners();
  }

  /// 分页加载更多相关推荐作品（对齐原版 `aec0be7bc`）。
  Future<void> loadMoreRelatedArtworks(PtiloArtworkItem art) async {
    if (!isLiveBackend || art.numericId <= 0 || loadingMoreRelated) return;
    final cursor = relatedNextCursorCache[art.id];
    if (cursor == null || cursor.isEmpty) return;
    loadingMoreRelated = true;
    notifyListeners();
    try {
      final page = await client.getRelatedIllustrations(
        art.numericId,
        limit: 12,
        cursor: cursor,
      );
      final existing = relatedCache[art.id] ?? const <PtiloArtworkItem>[];
      final seen = {for (final a in existing) a.id};
      final merged = [
        ...existing,
        for (final item in _mapSummaries(page.items))
          if (seen.add(item.id)) item,
      ];
      relatedCache[art.id] = merged;
      relatedNextCursorCache[art.id] = page.nextCursor;
    } catch (e) {
      lastBackendError = '$e';
    } finally {
      loadingMoreRelated = false;
      notifyListeners();
    }
  }

  Future<void> loadArtistWorkspace(String artistId) async {
    if (!isLiveBackend) return;
    final raw = artistId.startsWith('artist:')
        ? artistId.substring('artist:'.length)
        : artistId;
    final uid = int.tryParse(raw);
    if (uid == null || uid <= 0) return;

    final results = await Future.wait([
      _safeCall(() => client.getUserProfile(uid)),
      _safeCall(() => client.getUserIllustrations(uid, limit: 30)),
      _safeCall(() => client.getUserManga(uid, limit: 20)),
      _safeCall(() => client.getUserBookmarks(uid, limit: 20)),
    ]);

    final profile = results[0] as PtiloUserDetail?;
    if (profile != null) {
      artistProfileCache[artistId] = profile;
      if (profile.isFollowed) {
        followedArtistIds.add(artistId);
      } else {
        followedArtistIds.remove(artistId);
      }
    }
    final illusts = results[1] as PtiloPagedResult<PtiloIllustSummary>?;
    if (illusts != null) {
      artistIllustsCache[artistId] = _mapSummaries(illusts.items);
    }
    final manga = results[2] as PtiloPagedResult<PtiloIllustSummary>?;
    if (manga != null) {
      artistMangaCache[artistId] = _mapSummaries(manga.items);
    }
    final bookmarks = results[3] as PtiloPagedResult<PtiloIllustSummary>?;
    if (bookmarks != null) {
      artistBookmarksCache[artistId] = _mapSummaries(bookmarks.items);
    }
    notifyListeners();
  }

  Future<void> loadNovelContent(String workspaceId) async {
    final raw = workspaceId.startsWith('novel:')
        ? workspaceId.substring('novel:'.length)
        : workspaceId;
    final nid = int.tryParse(raw);
    if (nid == null || nid <= 0) return;
    final read = await _safeCall(() => client.readNovel(nid));
    if (read != null) {
      novelReadCache[workspaceId] = read;
      notifyListeners();
    }
  }

  // ── 统一数据源 Getter（真实后端优先，离线回环回退 sample catalog）──

  List<PtiloArtworkItem> get activeRecommendList =>
      recommendItems.isNotEmpty || isLiveBackend ? recommendItems : catalog;

  List<PtiloArtworkItem> get activeHotShelfList =>
      discoverHotItems.isNotEmpty || isLiveBackend ? discoverHotItems : catalog;

  List<PtiloArtworkItem> get activeMonthlyShelfList =>
      discoverMonthlyItems.isNotEmpty || isLiveBackend
      ? discoverMonthlyItems
      : catalog.reversed.toList(growable: false);

  List<PtiloArtworkItem> get visibleFeedArtworks => activeRecommendList
      .where((art) {
        if (art.tags.any((t) => mutedTags.contains(t))) return false;
        if (mediaLens != PtiloMediaLens.all && art.mediaType != mediaLens) {
          return false;
        }
        return true;
      })
      .toList(growable: false);

  List<PtiloArtworkItem> get filteredRankingArtworks {
    final base = rankingItems.isNotEmpty || isLiveBackend
        ? rankingItems
        : catalog;
    return base
        .where((art) {
          if (secondaryHideBookmarked && bookmarkedIds.contains(art.id)) {
            return false;
          }
          if (secondaryHideAi && art.isAi) return false;
          if (secondaryMediaType != PtiloMediaLens.all &&
              art.mediaType != secondaryMediaType) {
            return false;
          }
          if (secondaryMinBookmarks != null &&
              art.bookmarkCount < secondaryMinBookmarks!) {
            return false;
          }
          final kw = secondaryKeyword.trim().toLowerCase();
          if (kw.isNotEmpty) {
            final match =
                art.title.toLowerCase().contains(kw) ||
                art.artistName.toLowerCase().contains(kw) ||
                art.tags.any((t) => t.toLowerCase().contains(kw));
            if (!match) return false;
          }
          return true;
        })
        .toList(growable: false);
  }

  List<PtiloArtworkItem> get searchResultArtworks {
    if (isLiveBackend && searchQuery.trim().isNotEmpty) {
      return remoteSearchItems;
    }
    final kw = searchQuery.trim().toLowerCase();
    final base = recommendItems.isNotEmpty ? recommendItems : catalog;
    final filtered = base.where((art) {
      if (art.tags.any((t) => mutedTags.contains(t))) return false;
      if (searchHideAi && art.isAi) return false;
      if (searchHideR18 && art.isR18) return false;
      if (searchMediaType != PtiloMediaLens.all &&
          art.mediaType != searchMediaType) {
        return false;
      }
      if (kw.isEmpty) return true;
      return art.title.toLowerCase().contains(kw) ||
          art.translatedTitle.toLowerCase().contains(kw) ||
          art.artistName.toLowerCase().contains(kw) ||
          art.tags.any((t) => t.toLowerCase().contains(kw));
    }).toList();
    if (searchSort == 'popular_desc') {
      filtered.sort((a, b) => b.bookmarkCount.compareTo(a.bookmarkCount));
    }
    return filtered;
  }

  List<PtiloArtworkItem> get activeFollowingList {
    if (isLiveBackend) {
      if (followingNovelItems.isEmpty) return followingItems;
      if (followingItems.isEmpty) return followingNovelItems;
      final merged = <PtiloArtworkItem>[];
      final maxLen = followingItems.length > followingNovelItems.length
          ? followingItems.length
          : followingNovelItems.length;
      for (var i = 0; i < maxLen; i++) {
        if (i < followingItems.length) merged.add(followingItems[i]);
        if (i < followingNovelItems.length) merged.add(followingNovelItems[i]);
      }
      return merged;
    }
    return catalog
        .where(
          (a) =>
              followedArtistIds.contains(a.artistId) ||
              a.mediaType == PtiloMediaLens.novel,
        )
        .toList(growable: false);
  }

  List<PtiloArtworkItem> get activeBookmarkList {
    if (isLiveBackend && remoteBookmarkItems.isNotEmpty) {
      return remoteBookmarkItems;
    }
    final all = <String, PtiloArtworkItem>{
      for (final a in catalog) a.id: a,
      for (final a in recommendItems) a.id: a,
      for (final a in discoverHotItems) a.id: a,
      for (final a in rankingItems) a.id: a,
    };
    return [
      for (final id in bookmarkedIds)
        if (all.containsKey(id)) all[id]!,
    ];
  }

  List<PtiloArtworkItem> get knownArtworksPool {
    final map = <String, PtiloArtworkItem>{};
    for (final list in [
      recommendItems,
      discoverHotItems,
      discoverMonthlyItems,
      rankingItems,
      followingItems,
      remoteSearchItems,
      remoteBookmarkItems,
      if (!isLiveBackend) catalog,
    ]) {
      for (final item in list) {
        map.putIfAbsent(item.id, () => item);
      }
    }
    return map.values.toList(growable: false);
  }

  // ── 排版与密度控制 ──

  void cycleLayoutMode() {
    layoutMode = layoutMode.next;
    notifyListeners();
  }

  void setLayoutMode(PtiloFeedLayoutMode mode) {
    layoutMode = mode;
    notifyListeners();
  }

  void setCardAspectMode(PtiloCardAspectMode mode) {
    cardAspectMode = mode;
    notifyListeners();
  }

  void setCardInfoStyle(PtiloCardInfoStyle style) {
    cardInfoStyle = style;
    notifyListeners();
  }

  void setDensityOffset(int offset) {
    densityOffset = offset.clamp(-1, 2);
    notifyListeners();
  }

  void setMasonryMultiImageCarousel(bool enabled) {
    masonryMultiImageCarousel = enabled;
    notifyListeners();
  }

  // ── 业务操作（直连纯血 Kotlin 后端）──

  Future<void> toggleBookmark(PtiloArtworkItem art) async {
    final wasBookmarked = bookmarkedIds.contains(art.id);
    if (wasBookmarked) {
      bookmarkedIds.remove(art.id);
    } else {
      bookmarkedIds.add(art.id);
    }
    notifyListeners();
    if (art.numericId > 0) {
      await _safeCall(
        () => wasBookmarked
            ? client.removeBookmark(art.numericId)
            : client.addBookmark(art.numericId),
      );
    }
  }

  Future<void> toggleKeep(PtiloArtworkItem art) async {
    final status = await client.toggleKeep(art.numericId);
    if (status.kept) {
      keptIds.add(art.numericId);
    } else {
      keptIds.remove(art.numericId);
    }
    notifyListeners();
  }

  Future<void> toggleWatchLater(PtiloArtworkItem art) async {
    final exists = watchLaterItems.any((e) => e.workId == art.numericId);
    if (exists) {
      await client.removeWatchLater(art.numericId);
    } else {
      await client.addWatchLater(
        workId: art.numericId,
        title: art.title,
        authorName: art.artistName,
        workType: art.mediaType.apiValue,
        coverUrl: art.previewUrl,
      );
    }
    watchLaterItems = await client.listWatchLater();
    notifyListeners();
  }

  Future<void> addMuteTag(String tag) async {
    final trimmed = tag.trim();
    if (trimmed.isEmpty) return;
    await client.addMuteTag(trimmed);
    mutedTags = (await client.getMutes()).tags;
    notifyListeners();
  }

  Future<void> removeMuteTag(String tag) async {
    await client.removeMuteTag(tag);
    mutedTags = (await client.getMutes()).tags;
    notifyListeners();
  }

  Future<void> createLocalPool({
    required String sourceId,
    required String seedQuery,
    required String name,
  }) async {
    await client.createLocalPool(
      sourceId: sourceId,
      seedQuery: seedQuery,
      name: name,
    );
    localPools = await client.listLocalPools();
    notifyListeners();
  }

  Future<void> deleteLocalPool(String poolId) async {
    await client.deleteLocalPool(poolId);
    localPools = await client.listLocalPools();
    notifyListeners();
  }

  Future<void> switchAccount(int userId) async {
    await client.switchAccount(userId);
    accounts = await client.listAccounts();
    authStatus = await _safeCall(() => client.getAuthStatus());
    if (isLiveBackend) {
      await hydrateFromBackend();
    } else {
      notifyListeners();
    }
  }

  Future<String?> loginWithRefreshToken(String refreshToken) async {
    try {
      await client.loginWithRefreshToken(refreshToken.trim());
      await hydrateFromBackend();
      return null;
    } catch (e) {
      return '$e';
    }
  }

  Future<PtiloPkceLoginStart?> startPkceLogin() =>
      _safeCall(() => client.startPkceLogin());

  Future<String?> completePkceLogin({
    required String codeOrCallbackUrl,
    required String codeVerifier,
  }) async {
    try {
      await client.completePkceLogin(
        codeOrCallbackUrl: codeOrCallbackUrl.trim(),
        codeVerifier: codeVerifier,
      );
      await hydrateFromBackend();
      return null;
    } catch (e) {
      return '$e';
    }
  }

  Future<void> toggleFollowArtist(String artistId) async {
    final wasFollowed = followedArtistIds.contains(artistId);
    if (wasFollowed) {
      followedArtistIds.remove(artistId);
    } else {
      followedArtistIds.add(artistId);
    }
    notifyListeners();
    final raw = artistId.startsWith('artist:')
        ? artistId.substring('artist:'.length)
        : artistId;
    final uid = int.tryParse(raw);
    if (uid != null && uid > 0) {
      await _safeCall(
        () => wasFollowed ? client.unfollowUser(uid) : client.followUser(uid),
      );
    }
  }

  void toggleFavoriteTag(String tag) {
    if (favoriteTags.contains(tag)) {
      favoriteTags.remove(tag);
    } else {
      favoriteTags.add(tag);
    }
    notifyListeners();
  }

  void setMediaLens(PtiloMediaLens lens) {
    mediaLens = lens;
    notifyListeners();
  }

  void setActiveRanking(PtiloRankingDimension dim) {
    loadRankingFeed(dim, refresh: true);
  }

  void setRankingDate(String? date) {
    rankingDate = date;
    loadRankingFeed(activeRanking, refresh: true);
  }

  void updateSecondaryFilter({
    String? keyword,
    PtiloMediaLens? mediaType,
    bool? hideAi,
    bool? hideBookmarked,
    int? minBookmarks,
    bool clearMinBookmarks = false,
  }) {
    if (keyword != null) secondaryKeyword = keyword;
    if (mediaType != null) secondaryMediaType = mediaType;
    if (hideAi != null) secondaryHideAi = hideAi;
    if (hideBookmarked != null) secondaryHideBookmarked = hideBookmarked;
    if (clearMinBookmarks) {
      secondaryMinBookmarks = null;
    } else if (minBookmarks != null) {
      secondaryMinBookmarks = minBookmarks;
    }
    notifyListeners();
  }

  void setSearchQuery(String query) {
    searchQuery = query;
    final trimmed = query.trim();
    if (trimmed.isNotEmpty && !searchHistory.contains(trimmed)) {
      searchHistory.insert(0, trimmed);
    }
    notifyListeners();
    if (activeSearchSourceId != 'pixiv') {
      refreshExternalSearch();
    }
  }

  void setSearchMediaType(PtiloMediaLens lens) {
    searchMediaType = lens;
    notifyListeners();
    if (searchQuery.trim().isNotEmpty) executeRemoteSearch(refresh: true);
  }

  void setSearchSort(String sort) {
    searchSort = sort;
    notifyListeners();
    if (searchQuery.trim().isNotEmpty) executeRemoteSearch(refresh: true);
  }

  void setSearchFilters({bool? hideAi, bool? hideR18}) {
    if (hideAi != null) searchHideAi = hideAi;
    if (hideR18 != null) searchHideR18 = hideR18;
    notifyListeners();
    if (searchQuery.trim().isNotEmpty) executeRemoteSearch(refresh: true);
  }

  void setSearchProviderOverrides({
    PtiloSearchProviderOverride? entry,
    PtiloSearchProviderOverride? history,
  }) {
    if (entry != null) searchEntryOverride = entry;
    if (history != null) searchHistoryOverride = history;
    notifyListeners();
  }

  void togglePinKeyword(String term) {
    final trimmed = term.trim();
    if (trimmed.isEmpty) return;
    if (pinnedKeywords.contains(trimmed)) {
      pinnedKeywords.remove(trimmed);
    } else {
      pinnedKeywords.insert(0, trimmed);
    }
    notifyListeners();
  }

  void removeSearchHistoryItem(String term) {
    searchHistory.remove(term);
    notifyListeners();
  }

  void clearSearchHistory() {
    searchHistory.clear();
    notifyListeners();
  }

  void saveSearchPreset({
    required String name,
    required String query,
    bool autoCheck = true,
    String? updatePresetId,
  }) {
    final trimmedQuery = query.trim();
    if (trimmedQuery.isEmpty) return;
    final finalName = name.trim().isEmpty ? trimmedQuery : name.trim();
    if (updatePresetId != null) {
      final idx = searchPresets.indexWhere((p) => p.id == updatePresetId);
      if (idx >= 0) {
        searchPresets[idx] = searchPresets[idx].copyWith(
          name: finalName,
          query: trimmedQuery,
          autoCheckEnabled: autoCheck,
          hideAi: searchHideAi,
          hideR18: searchHideR18,
          sort: searchSort,
        );
        activeSearchPresetId = updatePresetId;
        notifyListeners();
        return;
      }
    }
    final id = 'preset_${DateTime.now().microsecondsSinceEpoch}';
    searchPresets.insert(
      0,
      PtiloSearchPreset(
        id: id,
        name: finalName,
        query: trimmedQuery,
        autoCheckEnabled: autoCheck,
        hideAi: searchHideAi,
        hideR18: searchHideR18,
        sort: searchSort,
      ),
    );
    activeSearchPresetId = id;
    notifyListeners();
  }

  void applySearchPreset(PtiloSearchPreset preset) {
    activeSearchPresetId = preset.id;
    searchHideAi = preset.hideAi;
    searchHideR18 = preset.hideR18;
    searchSort = preset.sort;
    final idx = searchPresets.indexWhere((p) => p.id == preset.id);
    if (idx >= 0 && searchPresets[idx].unreadNewCount > 0) {
      searchPresets[idx] = searchPresets[idx].copyWith(unreadNewCount: 0);
    }
    setSearchQuery(preset.query);
    executeRemoteSearch(refresh: true);
  }

  void toggleSearchPresetAutoCheck(String presetId) {
    final idx = searchPresets.indexWhere((p) => p.id == presetId);
    if (idx < 0) return;
    searchPresets[idx] = searchPresets[idx].copyWith(
      autoCheckEnabled: !searchPresets[idx].autoCheckEnabled,
    );
    notifyListeners();
  }

  void deleteSearchPreset(String presetId) {
    searchPresets.removeWhere((p) => p.id == presetId);
    if (activeSearchPresetId == presetId) activeSearchPresetId = null;
    notifyListeners();
  }

  @override
  void dispose() {
    detachExternalSourceListener();
    bubbles.dispose();
    quickReview.dispose();
    bookmarkCue.dispose();
    super.dispose();
  }
}
