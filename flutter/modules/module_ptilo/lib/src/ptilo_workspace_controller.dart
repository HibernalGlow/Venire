import 'package:flutter/material.dart';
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
        const WorkspaceBubbleItem(
          workspaceId: 'artist:ptilopsis',
          displayTitle: '白面鸮画师',
          kind: WorkspaceBubbleKind.artist,
          itemCount: 18,
        ),
      );
      bubbles.openOrFocus(
        const WorkspaceBubbleItem(
          workspaceId: 'novel:fuyunjian',
          displayTitle: '抚云间设定集',
          kind: WorkspaceBubbleKind.novel,
          progress: 0.64,
        ),
      );
      bubbles.unfocusToMain();
    }
  }

  final PtiloCoreClient client;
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
  String? rankingNextCursor;
  bool loadingRanking = false;

  List<PtiloArtworkItem> followingItems = [];
  String? followingNextCursor;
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
  final Set<String> favoriteTags = {'白面鸮', '厚涂', '风景'};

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
  final List<String> pinnedKeywords = ['白面鸮', '厚涂', '雨夜'];
  final List<String> searchHistory = ['明日方舟', '风景', '漫画'];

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
    '○': '收藏当前作品',
    '>': '回到顶部',
    'V': '加入稍后再看',
    '←': '返回上一级',
  };

  bool get isLiveBackend => client.isLiveKotlinDaemon;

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

  Future<void> loadFollowingFeed({bool refresh = false}) async {
    if (!isLiveBackend || loadingFollowing) return;
    loadingFollowing = true;
    notifyListeners();
    try {
      final page = await client.getFollowingFeed(
        limit: 30,
        cursor: refresh ? null : followingNextCursor,
      );
      final mapped = _mapSummaries(page.items);
      followingItems = refresh ? mapped : [...followingItems, ...mapped];
      followingNextCursor = page.nextCursor;
    } catch (e) {
      lastBackendError = '$e';
    } finally {
      loadingFollowing = false;
      notifyListeners();
    }
  }

  Future<void> executeRemoteSearch({bool refresh = true}) async {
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
    if (related != null) relatedCache[art.id] = _mapSummaries(related.items);
    notifyListeners();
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

  List<PtiloArtworkItem> get visibleFeedArtworks =>
      activeRecommendList.where((art) {
        if (art.tags.any((t) => mutedTags.contains(t))) return false;
        if (mediaLens != PtiloMediaLens.all && art.mediaType != mediaLens) {
          return false;
        }
        return true;
      }).toList(growable: false);

  List<PtiloArtworkItem> get filteredRankingArtworks {
    final base = rankingItems.isNotEmpty || isLiveBackend
        ? rankingItems
        : catalog;
    return base.where((art) {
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
    }).toList(growable: false);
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
    if (isLiveBackend) return followingItems;
    return catalog
        .where((a) => followedArtistIds.contains(a.artistId))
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

  Future<void> enqueueDownload(PtiloArtworkItem art) async {
    if (isLiveBackend && art.numericId > 0) {
      await _safeCall(() => client.downloadIllustration(art.numericId));
      downloadTasks =
          await _safeCall(() => client.listDownloadTasks()) ?? downloadTasks;
      notifyListeners();
      return;
    }
    if (downloadTasks.any((t) => t.workId == art.numericId)) return;
    downloadTasks = [
      PtiloDownloadTaskSummary(
        taskId: 'dl_${art.id}_${downloadTasks.length}',
        title: '${art.title} (${art.pageCount}P)',
        workId: art.numericId,
        status: 'downloading',
        outputPath: downloadPathTemplate
            .replaceAll('{source}', art.sourceId)
            .replaceAll('{artist}', art.artistName)
            .replaceAll('{id}', art.id)
            .replaceAll('{title}', art.title)
            .replaceAll('{page}', '0')
            .replaceAll('{ext}', 'png'),
        progress: 0.25,
        totalBytes: art.pageCount * 1600000,
      ),
      ...downloadTasks,
    ];
    notifyListeners();
  }

  void togglePauseDownload(String taskId) {
    final idx = downloadTasks.indexWhere((t) => t.taskId == taskId);
    if (idx < 0) return;
    final curr = downloadTasks[idx];
    downloadTasks = [
      for (var i = 0; i < downloadTasks.length; i++)
        if (i == idx)
          curr.copyWith(
            status: curr.status == 'paused' ? 'downloading' : 'paused',
          )
        else
          downloadTasks[i],
    ];
    notifyListeners();
  }

  Future<void> cancelDownload(String taskId) async {
    if (isLiveBackend) {
      await _safeCall(() => client.cancelDownloadTask(taskId));
    }
    downloadTasks = downloadTasks
        .where((t) => t.taskId != taskId)
        .toList(growable: false);
    notifyListeners();
  }

  void updateDownloadPathTemplate(String template) {
    if (template.trim().isEmpty || template == downloadPathTemplate) return;
    previousPathTemplate = downloadPathTemplate;
    downloadPathTemplate = template.trim();
    notifyListeners();
  }

  void rollbackDownloadPathTemplate() {
    if (previousPathTemplate == null) return;
    downloadPathTemplate = previousPathTemplate!;
    previousPathTemplate = null;
    notifyListeners();
  }

  void setDirectNetworkConfig(DirectTransportConfig config) {
    directNetworkConfig = config;
    notifyListeners();
  }

  void setTranslationStyle(PtiloTranslationDisplayStyle style) {
    translationStyle = style;
    notifyListeners();
  }

  void toggleTranslationEnabled(bool enabled) {
    translationEnabled = enabled;
    notifyListeners();
  }

  void toggleDanmakuSpamFilter(bool enabled) {
    danmakuSpamFilterEnabled = enabled;
    notifyListeners();
  }

  void toggleDanmakuSource(DanmakuSource src, bool selected) {
    if (selected) {
      danmakuSources.add(src);
    } else {
      danmakuSources.remove(src);
    }
    notifyListeners();
  }

  Future<void> addComment(String workId, String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    customCommentsByWorkId.putIfAbsent(workId, () => []).insert(0, trimmed);
    notifyListeners();
    final iid = int.tryParse(workId);
    if (isLiveBackend && iid != null && iid > 0) {
      await _safeCall(() => client.postIllustComment(iid, trimmed));
      final latest = await _safeCall(() => client.getIllustComments(iid));
      if (latest != null) {
        commentsCache[workId] = latest;
        notifyListeners();
      }
    }
  }

  void setSilentAutoRestore(bool enabled) {
    silentAutoRestoreProgress = enabled;
    notifyListeners();
  }

  bool _cloudSyncing = false;

  /// 触发真实云端同步（直连纯血 Kotlin `sync.now` / `PtiloSyncCoordinator`），
  /// 同步完成后自动刷新后端状态与账号/收藏/历史数据。
  Future<void> triggerCloudSync() async {
    if (_cloudSyncing) return;
    _cloudSyncing = true;
    lastSyncStatus = '正在执行云端双向同步…';
    notifyListeners();
    try {
      final res = await client.runCloudSyncNow();
      lastSyncStatus = res.lastSummary.isNotEmpty
          ? res.lastSummary
          : res.message;
      if (res.ok) {
        await hydrateFromBackend();
      }
    } catch (e) {
      lastSyncStatus = '云同步失败：$e';
    } finally {
      _cloudSyncing = false;
      notifyListeners();
    }
  }

  Future<void> testSampleCircleGesture() async {
    lastGestureResult = await client.recognizeGesture(const [
      (x: 60, y: 0),
      (x: 120, y: 60),
      (x: 60, y: 120),
      (x: 0, y: 60),
      (x: 60, y: 0),
    ]);
    notifyListeners();
  }

  void openArtistBubble(String artistId, String artistName) {
    bookmarkCue.dismiss();
    bubbles.openOrFocus(
      WorkspaceBubbleItem(
        workspaceId: artistId,
        displayTitle: artistName,
        kind: WorkspaceBubbleKind.artist,
        itemCount: knownArtworksPool.where((a) => a.artistId == artistId).length,
      ),
    );
    loadArtistWorkspace(artistId);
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
