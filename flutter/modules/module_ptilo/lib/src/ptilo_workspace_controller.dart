import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_network_direct/venire_network_direct.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_artist_and_tag_badges.dart';

enum PtiloMediaLens {
  all('全部'),
  illust('插画'),
  manga('漫画'),
  ugoira('动图'),
  novel('小说');

  const PtiloMediaLens(this.label);
  final String label;
}

enum PtiloRankingDimension {
  day('今日综合'),
  week('本周综合'),
  month('本月综合'),
  dayMale('男性向'),
  dayFemale('女性向'),
  weekOriginal('本周原创'),
  weekRookie('新人榜'),
  dayManga('今日漫画'),
  weekManga('本周漫画'),
  monthManga('本月漫画'),
  dayAi('AI 榜'),
  dayR18('R-18 榜'),
  localPopularity('本地热度榜');

  const PtiloRankingDimension(this.label);
  final String label;
}

enum PtiloSearchProviderOverride {
  autoFollowWorkspace('自动跟随工作空间'),
  forceShow('强制显示'),
  forceHide('强制隐藏');

  const PtiloSearchProviderOverride(this.label);
  final String label;
}

enum PtiloTranslationDisplayStyle {
  directReplace('直接替换'),
  sideBySide('双语对照');

  const PtiloTranslationDisplayStyle(this.label);
  final String label;
}

final class PtiloArtworkItem {
  const PtiloArtworkItem({
    required this.id,
    required this.title,
    required this.translatedTitle,
    required this.artistId,
    required this.artistName,
    required this.translatedArtistName,
    required this.aspectRatio,
    required this.pageCount,
    required this.bookmarkCount,
    required this.tags,
    required this.topColor,
    required this.bottomColor,
    required this.artistStatus,
    this.mediaType = PtiloMediaLens.illust,
    this.isAi = false,
    this.isR18 = false,
    this.initialBookmarked = false,
    this.sourceId = 'pixiv',
  });

  final String id;
  final String title;
  final String translatedTitle;
  final String artistId;
  final String artistName;
  final String translatedArtistName;
  final double aspectRatio;
  final int pageCount;
  final int bookmarkCount;
  final List<String> tags;
  final Color topColor;
  final Color bottomColor;
  final ArtistStatusSnapshot artistStatus;
  final PtiloMediaLens mediaType;
  final bool isAi;
  final bool isR18;
  final bool initialBookmarked;
  final String sourceId;

  int get numericId => int.tryParse(id) ?? 0;

  String displayTitle(PtiloTranslationDisplayStyle style, bool enabled) {
    if (!enabled || translatedTitle == title) return title;
    return style == PtiloTranslationDisplayStyle.directReplace
        ? translatedTitle
        : '$title / $translatedTitle';
  }

  String displayArtist(PtiloTranslationDisplayStyle style, bool enabled) {
    if (!enabled || translatedArtistName == artistName) return artistName;
    return style == PtiloTranslationDisplayStyle.directReplace
        ? translatedArtistName
        : '$artistName ($translatedArtistName)';
  }
}

final class PtiloWorkspaceController extends ChangeNotifier {
  PtiloWorkspaceController({PtiloCoreClient? client})
    : client = client ?? PtiloCoreClient() {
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

  final PtiloCoreClient client;
  final WorkspaceBubbleController bubbles = WorkspaceBubbleController();
  final BookmarkArtistCueStore bookmarkCue = BookmarkArtistCueStore();

  static const List<PtiloArtworkItem> catalog = [
    PtiloArtworkItem(
      id: '120001',
      title: '抚云间 · 晨雾中的白面鸮',
      translatedTitle: 'Fuyunjian · Ptilopsis in Morning Mist',
      artistId: 'artist:ptilopsis',
      artistName: '白面鸮画师',
      translatedArtistName: 'Ptilopsis Atelier',
      aspectRatio: 0.72,
      pageCount: 3,
      bookmarkCount: 4180,
      tags: ['白面鸮', '抚云间', '明日方舟', '厚涂'],
      topColor: Color(0xFF4A6648),
      bottomColor: Color(0xFF222E21),
      artistStatus: ArtistStatusSnapshot(
        state: ArtistRelationshipState.followed,
        isFollowed: true,
      ),
      mediaType: PtiloMediaLens.illust,
      initialBookmarked: false,
    ),
    PtiloArtworkItem(
      id: '120002',
      title: '小游戏与雨夜霓虹站台',
      translatedTitle: 'Mini-Game & Rainy Neon Platform',
      artistId: 'artist:night_rail',
      artistName: '夜轨',
      translatedArtistName: 'Night Rail',
      aspectRatio: 0.76,
      pageCount: 4,
      bookmarkCount: 3300,
      tags: ['风景', '赛博', '雨夜', '霓虹'],
      topColor: Color(0xFF4A6B1A),
      bottomColor: Color(0xFF1E2D0F),
      artistStatus: ArtistStatusSnapshot(
        state: ArtistRelationshipState.hasBookmarkedWorks,
        hasBookmarkedWorks: true,
      ),
      mediaType: PtiloMediaLens.ugoira,
      initialBookmarked: true,
    ),
    PtiloArtworkItem(
      id: '120003',
      title: '海岸物语 第4话 漫画特辑',
      translatedTitle: 'Seaside Story Ch.4 Manga Special',
      artistId: 'artist:ink_leaf',
      artistName: '墨叶',
      translatedArtistName: 'Ink Leaf',
      aspectRatio: 0.78,
      pageCount: 12,
      bookmarkCount: 5120,
      tags: ['漫画', '日常', '海岸'],
      topColor: Color(0xFF1F6366),
      bottomColor: Color(0xFF102E31),
      artistStatus: ArtistStatusSnapshot(
        state: ArtistRelationshipState.followed,
        isFollowed: true,
      ),
      mediaType: PtiloMediaLens.manga,
      initialBookmarked: true,
    ),
    PtiloArtworkItem(
      id: '120004',
      title: '玻璃花房里的微风与白昼',
      translatedTitle: 'Breeze & Daylight in the Glass Conservatory',
      artistId: 'artist:sakura',
      artistName: '汐月',
      translatedArtistName: 'Shizuki',
      aspectRatio: 0.82,
      pageCount: 2,
      bookmarkCount: 1850,
      tags: ['原创', '厚涂', '花房'],
      topColor: Color(0xFF566B36),
      bottomColor: Color(0xFF232C18),
      artistStatus: ArtistStatusSnapshot(
        state: ArtistRelationshipState.neutral,
      ),
      mediaType: PtiloMediaLens.illust,
      initialBookmarked: false,
    ),
    PtiloArtworkItem(
      id: '120005',
      title: '夏きあちゃん · 海风中的白色草帽',
      translatedTitle: '夏希亚 · 海风中的白色草帽',
      artistId: 'artist:maki',
      artistName: '街子まき',
      translatedArtistName: '街子真希',
      aspectRatio: 0.74,
      pageCount: 3,
      bookmarkCount: 2400,
      tags: ['水着', '海边', '青髪'],
      topColor: Color(0xFF2D6C70),
      bottomColor: Color(0xFF143235),
      artistStatus: ArtistStatusSnapshot(
        state: ArtistRelationshipState.followed,
        isFollowed: true,
      ),
      mediaType: PtiloMediaLens.illust,
      initialBookmarked: true,
    ),
    PtiloArtworkItem(
      id: '120006',
      title: 'たまご寿司と朝ごはん',
      translatedTitle: '玉子寿司与清晨早餐',
      artistId: 'artist:chai',
      artistName: 'チャイ',
      translatedArtistName: 'Chai',
      aspectRatio: 0.8,
      pageCount: 1,
      bookmarkCount: 940,
      tags: ['オリジナル', '日常'],
      topColor: Color(0xFF5B634E),
      bottomColor: Color(0xFF272B21),
      artistStatus: ArtistStatusSnapshot(
        state: ArtistRelationshipState.neutral,
      ),
      mediaType: PtiloMediaLens.novel,
      initialBookmarked: false,
    ),
  ];

  PtiloCapabilities? capabilities;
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
  final List<PtiloDownloadTaskSummary> downloadTasks = [
    const PtiloDownloadTaskSummary(
      taskId: 'dl_120001',
      title: '抚云间 · 晨雾中的白面鸮 (3P)',
      workId: 120001,
      status: 'completed',
      outputPath: 'pixiv/白面鸮画师/120001_抚云间_p0.png',
      progress: 1.0,
      totalBytes: 4820000,
    ),
    const PtiloDownloadTaskSummary(
      taskId: 'dl_120003',
      title: '海岸物语 第4话 漫画特辑 (12P)',
      workId: 120003,
      status: 'paused',
      outputPath: 'pixiv/墨叶/120003_海岸物语_p0.png',
      progress: 0.45,
      totalBytes: 18400000,
    ),
  ];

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

  Future<void> hydrateFromBackend() async {
    try {
      capabilities = await client.getCapabilities();
      keptIds
        ..clear()
        ..addAll(await client.listKeptIds());
      watchLaterItems = await client.listWatchLater();
      mutedTags = (await client.getMutes()).tags;
      localPools = await client.listLocalPools();
      accounts = await client.listAccounts();
      gestureTemplates = await client.listGestureTemplates();
      notifyListeners();
    } catch (_) {
      // 故障隔离降级
    }
  }

  List<PtiloArtworkItem> get visibleFeedArtworks => catalog.where((art) {
    if (art.tags.any((t) => mutedTags.contains(t))) return false;
    if (mediaLens != PtiloMediaLens.all && art.mediaType != mediaLens) {
      return false;
    }
    return true;
  }).toList(growable: false);

  List<PtiloArtworkItem> get filteredRankingArtworks => catalog.where((art) {
    if (secondaryHideBookmarked && bookmarkedIds.contains(art.id)) return false;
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

  List<PtiloArtworkItem> get searchResultArtworks {
    final kw = searchQuery.trim().toLowerCase();
    final filtered = catalog.where((art) {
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

  void toggleBookmark(PtiloArtworkItem art) {
    if (bookmarkedIds.contains(art.id)) {
      bookmarkedIds.remove(art.id);
    } else {
      bookmarkedIds.add(art.id);
    }
    notifyListeners();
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
        workType: art.mediaType.name,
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
    notifyListeners();
  }

  void toggleFollowArtist(String artistId) {
    if (followedArtistIds.contains(artistId)) {
      followedArtistIds.remove(artistId);
    } else {
      followedArtistIds.add(artistId);
    }
    notifyListeners();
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
    activeRanking = dim;
    notifyListeners();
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
  }

  void setSearchMediaType(PtiloMediaLens lens) {
    searchMediaType = lens;
    notifyListeners();
  }

  void setSearchProviderOverrides({
    PtiloSearchProviderOverride? entry,
    PtiloSearchProviderOverride? history,
  }) {
    if (entry != null) searchEntryOverride = entry;
    if (history != null) searchHistoryOverride = history;
    notifyListeners();
  }

  void enqueueDownload(PtiloArtworkItem art) {
    if (downloadTasks.any((t) => t.workId == art.numericId)) return;
    downloadTasks.insert(
      0,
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
    );
    notifyListeners();
  }

  void togglePauseDownload(String taskId) {
    final idx = downloadTasks.indexWhere((t) => t.taskId == taskId);
    if (idx < 0) return;
    final curr = downloadTasks[idx];
    downloadTasks[idx] = curr.copyWith(
      status: curr.status == 'paused' ? 'downloading' : 'paused',
    );
    notifyListeners();
  }

  void cancelDownload(String taskId) {
    downloadTasks.removeWhere((t) => t.taskId == taskId);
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

  void addComment(String workId, String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    customCommentsByWorkId.putIfAbsent(workId, () => []).add(trimmed);
    notifyListeners();
  }

  void setSilentAutoRestore(bool enabled) {
    silentAutoRestoreProgress = enabled;
    notifyListeners();
  }

  void triggerCloudSync() {
    lastSyncStatus = '已同步统一压缩快照（含收藏/Keep/标签池/手势/Booru账号）';
    notifyListeners();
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
        itemCount: catalog.where((a) => a.artistId == artistId).length,
      ),
    );
  }

  @override
  void dispose() {
    bubbles.dispose();
    bookmarkCue.dispose();
    super.dispose();
  }
}
