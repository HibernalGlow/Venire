import 'dart:async';

import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:zephyr/network/http/picture/picture.dart';
import 'package:zephyr/network/http/plugin/unauthorized_payload.dart';
import 'package:zephyr/network/http/plugin/unified_comic_plugin.dart';
import 'package:zephyr/page/comic_info/method/get_plugin_detail.dart';
import 'package:zephyr/page/comic_read/method/get_plugin_read_snapshot.dart';
import 'package:zephyr/page/plugin_home/plugin_home_bundle.dart';
import 'package:zephyr/page/search_result/models/unified_plugin_search.dart';
import 'package:zephyr/plugin/local_comic_plugin.dart';
import 'package:zephyr/plugin/plugin_registry_service.dart';
import 'package:zephyr/type/enum.dart';
import 'package:zephyr/util/json/json_value.dart';

typedef RossiOpenPluginCallback =
    Future<bool> Function(String pluginId, {String? comicId});

/// `module_rossi` implementation of [VenireBreezePluginBridge].
///
/// Lazily initializes Rossi's runtime only when Ptilo's Breeze sites toggle is
/// actually enabled and invokes a bridge method, keeping cold-start overhead
/// strictly zero when the feature toggle is off.
final class RossiBreezePluginBridge implements VenireBreezePluginBridge {
  RossiBreezePluginBridge({
    required this.ensureRuntimeReady,
    this.onOpenPluginInRossi,
  });

  final Future<void> Function() ensureRuntimeReady;
  final RossiOpenPluginCallback? onOpenPluginInRossi;

  final StreamController<void> _pluginsChanged =
      StreamController<void>.broadcast();
  StreamSubscription<dynamic>? _registrySub;
  StreamSubscription<dynamic>? _infoSub;
  bool _listenersAttached = false;

  final Map<String, PluginHomeBundle> _homeBundles = {};
  final Map<String, PluginComicDetailSource> _detailSources = {};
  final Map<String, List<UnifiedComicChapterRef>> _chapterRefs = {};

  @override
  Stream<void> get onPluginsChanged => _pluginsChanged.stream;

  Future<void> _prepareRuntime() async {
    await ensureRuntimeReady();
    if (!_listenersAttached) {
      _listenersAttached = true;
      _registrySub = PluginRegistryService.I.stream.listen((_) {
        _homeBundles.clear();
        if (!_pluginsChanged.isClosed) _pluginsChanged.add(null);
      });
      _infoSub = PluginRegistryService.I.infoStream.listen((_) {
        if (!_pluginsChanged.isClosed) _pluginsChanged.add(null);
      });
    }
  }

  void dispose() {
    unawaited(_registrySub?.cancel());
    unawaited(_infoSub?.cancel());
    _registrySub = null;
    _infoSub = null;
    _listenersAttached = false;
    _homeBundles.clear();
    _detailSources.clear();
    _chapterRefs.clear();
    unawaited(_pluginsChanged.close());
  }

  String _pluginDisplayName(String pluginId) {
    final info = PluginRegistryService.I.getCachedPluginInfo(pluginId);
    final name = info?['name']?.toString().trim() ?? '';
    if (name.isNotEmpty) return name;
    return pluginId;
  }

  @override
  Future<List<BreezePluginSummary>> listEnabledPlugins({
    bool refresh = false,
  }) async {
    await _prepareRuntime();
    await PluginRegistryService.I.init();
    if (refresh) {
      await PluginRegistryService.I.refreshFromDb();
    }
    final active = PluginRegistryService.I.orderedPlugins();
    final summaries = <BreezePluginSummary>[];
    for (final plugin in active) {
      final uuid = plugin.uuid.trim();
      if (uuid.isEmpty || !plugin.isActive || isLocalComicPluginId(uuid)) {
        continue;
      }
      final info = PluginRegistryService.I.getCachedPluginInfo(uuid);
      final infoName = info?['name']?.toString().trim() ?? '';
      final name = infoName.isNotEmpty ? infoName : uuid;
      final desc = info?['describe']?.toString().trim() ?? '';
      final infoVersion = info?['version']?.toString().trim() ?? '';
      final version = infoVersion.isNotEmpty
          ? infoVersion
          : plugin.version.trim();
      final iconUrl = info?['iconUrl']?.toString().trim() ?? '';
      summaries.add(
        BreezePluginSummary(
          pluginId: uuid,
          name: name,
          description: desc,
          version: version,
          iconUrl: iconUrl,
          isEnabled: plugin.isEnabled,
        ),
      );
    }
    return List.unmodifiable(summaries);
  }

  Future<PluginHomeBundle> _loadHomeBundle(
    String pluginId, {
    bool forceRefresh = false,
  }) async {
    if (!forceRefresh && _homeBundles.containsKey(pluginId)) {
      return _homeBundles[pluginId]!;
    }
    await _prepareRuntime();
    try {
      final response = await callUnifiedComicPlugin(
        pluginId: pluginId,
        fnPath: 'getPluginHomePagesBundle',
        core: const <String, dynamic>{},
        suppressNeedLoginEvent: true,
      );
      final bundle = PluginHomeBundle.fromResponse(response.data, pluginId);
      _homeBundles[pluginId] = bundle;
      return bundle;
    } on PluginUnauthorizedException catch (e) {
      throw BreezePluginAuthRequiredException(
        pluginId: pluginId,
        message: e.message.trim().isNotEmpty
            ? e.message.trim()
            : '该插件需要登录后访问，请在 Rossi 插件页完成登录',
      );
    }
  }

  @override
  Future<List<BreezeHomeTabDescriptor>> fetchHomeTabs(String pluginId) async {
    final bundle = await _loadHomeBundle(pluginId);
    return List.unmodifiable([
      for (final tab in bundle.tabs)
        BreezeHomeTabDescriptor(
          id: tab.id,
          title: tab.title.trim().isNotEmpty ? tab.title.trim() : tab.id,
          isStandardList:
              tab.isScene &&
              (tab.scene?.body.request?.fnPath.trim().isNotEmpty ?? false),
        ),
    ]);
  }

  @override
  Future<BreezeComicListPage> fetchHomeTabPage({
    required String pluginId,
    required String tabId,
    required int page,
    Map<String, Object?> extern = const {},
  }) async {
    await _prepareRuntime();
    PluginHomeBundle? bundle;
    try {
      bundle = await _loadHomeBundle(pluginId);
    } on BreezePluginAuthRequiredException {
      rethrow;
    } catch (_) {
      bundle = null;
    }

    PluginHomeTab? tab;
    if (bundle != null && bundle.tabs.isNotEmpty) {
      for (final candidate in bundle.tabs) {
        if (candidate.id == tabId &&
            candidate.isScene &&
            (candidate.scene?.body.request?.fnPath.trim().isNotEmpty ??
                false)) {
          tab = candidate;
          break;
        }
      }
      tab ??= bundle.tabs
          .where(
            (t) =>
                t.isScene &&
                (t.scene?.body.request?.fnPath.trim().isNotEmpty ?? false),
          )
          .firstOrNull;
    }

    final req = tab?.scene?.body.request;
    if (req == null || req.fnPath.trim().isEmpty) {
      return searchComics(
        pluginId: pluginId,
        keyword: '',
        page: page,
        extern: extern,
      );
    }

    try {
      final response = await callUnifiedComicPlugin(
        pluginId: pluginId,
        fnPath: req.fnPath,
        core: <String, dynamic>{...req.core, 'page': page},
        extern: <String, dynamic>{...req.extern, ...extern},
        suppressNeedLoginEvent: true,
      );
      return _parseComicListResponse(
        pluginId: pluginId,
        displayName: _pluginDisplayName(pluginId),
        responseData: response.data,
        page: page,
      );
    } on PluginUnauthorizedException catch (e) {
      throw BreezePluginAuthRequiredException(
        pluginId: pluginId,
        message: e.message.trim().isNotEmpty
            ? e.message.trim()
            : '该插件需要登录后访问，请在 Rossi 插件页完成登录',
      );
    }
  }

  @override
  Future<BreezeComicListPage> searchComics({
    required String pluginId,
    required String keyword,
    required int page,
    Map<String, Object?> extern = const {},
  }) async {
    await _prepareRuntime();
    try {
      final response = await callUnifiedComicPlugin(
        pluginId: pluginId,
        fnPath: 'searchComic',
        core: <String, dynamic>{
          'keyword': keyword,
          'page': page,
          'isSearchAggregate': false,
        },
        extern: Map<String, dynamic>.from(extern),
        suppressNeedLoginEvent: true,
      );
      final parsed = UnifiedPluginSearchResponse.fromMap(
        response.data,
        source: response.source,
      );
      final displayName = _pluginDisplayName(pluginId);
      final items = <MediaWork>[
        for (final entry in parsed.items)
          _mapRawListItemToWork(
            pluginId: pluginId,
            displayName: displayName,
            rawMap: entry.data,
          ),
      ];
      return BreezeComicListPage(
        items: List.unmodifiable(items),
        page: parsed.paging.page > 0 ? parsed.paging.page : page,
        hasNextPage: !parsed.paging.hasReachedMax && items.isNotEmpty,
        nextExtern: Map<String, Object?>.unmodifiable(parsed.extern),
      );
    } on PluginUnauthorizedException catch (e) {
      throw BreezePluginAuthRequiredException(
        pluginId: pluginId,
        message: e.message.trim().isNotEmpty
            ? e.message.trim()
            : '该插件需要登录后访问，请在 Rossi 插件页完成登录',
      );
    }
  }

  @override
  Future<MediaWork> fetchComicDetail({
    required String pluginId,
    required String comicId,
  }) async {
    await _prepareRuntime();
    try {
      final detail = await getComicDetailByPlugin(
        comicId,
        pluginId,
        pluginId: pluginId,
      );
      final cacheKey = '$pluginId::$comicId';
      _detailSources[cacheKey] = detail.source;
      final chapterRefs = resolveUnifiedComicChapters(detail.source, pluginId);
      _chapterRefs[cacheKey] = chapterRefs;

      final info = detail.normalInfo.comicInfo;
      final displayName = _pluginDisplayName(pluginId);
      final coverUrl = _encodeCoverRef(
        pluginId: pluginId,
        comicId: comicId,
        url: info.cover.url,
        path: info.cover.path,
        extern: info.cover.extern,
      );

      final tags = <String>[];
      final tagGroups = <String, List<String>>{};
      final authorNames = <String>[];
      if (info.creator.name.trim().isNotEmpty) {
        authorNames.add(info.creator.name.trim());
      }
      for (final meta in info.metadata) {
        final values = [
          for (final item in meta.value)
            if (item.name.trim().isNotEmpty) item.name.trim(),
        ];
        if (values.isEmpty) continue;
        final groupKey = meta.name.trim().isNotEmpty
            ? meta.name.trim()
            : meta.type.trim();
        final lowerType = meta.type.trim().toLowerCase();
        if (lowerType == 'author' || lowerType == 'artist') {
          for (final v in values) {
            if (!authorNames.contains(v)) authorNames.add(v);
          }
          tagGroups['artist'] = [
            ...?tagGroups['artist'],
            ...values.where((v) => !(tagGroups['artist']?.contains(v) ?? false)),
          ];
        } else if (groupKey.isNotEmpty) {
          tagGroups[groupKey] = [
            ...?tagGroups[groupKey],
            ...values.where(
              (v) => !(tagGroups[groupKey]?.contains(v) ?? false),
            ),
          ];
        }
        for (final v in values) {
          if (!tags.contains(v)) tags.add(v);
        }
      }

      final chapters = <MediaChapterSummary>[
        for (var i = 0; i < chapterRefs.length; i++)
          MediaChapterSummary(
            chapterId: chapterRefs[i].requestId.isNotEmpty
                ? chapterRefs[i].requestId
                : (chapterRefs[i].id.isNotEmpty
                      ? chapterRefs[i].id
                      : '${chapterRefs[i].order > 0 ? chapterRefs[i].order : i + 1}'),
            number: '${chapterRefs[i].order > 0 ? chapterRefs[i].order : i + 1}',
            title: chapterRefs[i].name.trim().isNotEmpty
                ? chapterRefs[i].name.trim()
                : '第 ${chapterRefs[i].order > 0 ? chapterRefs[i].order : i + 1} 话',
            volume: chapterRefs[i].groupTitle,
            scanlationGroup: chapterRefs[i].storageChapterId,
          ),
      ];

      final artistName = authorNames.join(', ');
      return MediaWork(
        id: comicId,
        sourceId: venireBreezeSourceId(pluginId),
        sourceDisplayName: displayName,
        category: ContentSourceCategory.manga,
        kind: MediaWorkKind.chapteredManga,
        title: info.title.trim().isNotEmpty ? info.title.trim() : comicId,
        description: info.description.trim(),
        artistId: info.creator.id.trim().isNotEmpty
            ? 'breeze:$pluginId:${info.creator.id.trim()}'
            : (artistName.isNotEmpty ? 'breeze:$pluginId:$artistName' : ''),
        artistName: artistName,
        artistAvatarUrl: info.creator.avatar.url.trim().isNotEmpty
            ? _encodeCoverRef(
                pluginId: pluginId,
                comicId: comicId,
                url: info.creator.avatar.url,
                path: info.creator.avatar.path,
                extern: info.creator.avatar.extern,
              )
            : '',
        previewUrl: coverUrl,
        sampleUrl: coverUrl,
        originalUrl: coverUrl,
        pageUrls: coverUrl.isNotEmpty ? [coverUrl] : const [],
        tags: List.unmodifiable(tags),
        tagGroups: Map.unmodifiable(tagGroups),
        pageCount: chapters.isNotEmpty ? chapters.length : 1,
        bookmarkCount: detail.normalInfo.totalLikes,
        score: detail.normalInfo.totalViews,
        chapters: List.unmodifiable(chapters),
      );
    } on PluginUnauthorizedException catch (e) {
      throw BreezePluginAuthRequiredException(
        pluginId: pluginId,
        message: e.message.trim().isNotEmpty
            ? e.message.trim()
            : '该插件需要登录后访问，请在 Rossi 插件页完成登录',
      );
    }
  }

  @override
  Future<BreezeChapterPagesResult> fetchChapterPages({
    required String pluginId,
    required String comicId,
    required MediaChapterSummary chapter,
  }) async {
    await _prepareRuntime();
    final cacheKey = '$pluginId::$comicId';
    var detailSource = _detailSources[cacheKey];
    var refs = _chapterRefs[cacheKey];
    if (detailSource == null) {
      await fetchComicDetail(pluginId: pluginId, comicId: comicId);
      detailSource = _detailSources[cacheKey];
      refs = _chapterRefs[cacheKey];
    }

    UnifiedComicChapterRef? matchedRef;
    if (refs != null) {
      for (final ref in refs) {
        if (ref.requestId == chapter.chapterId ||
            ref.id == chapter.chapterId ||
            ref.logicalKey == chapter.chapterId) {
          matchedRef = ref;
          break;
        }
      }
      final parsedNum = int.tryParse(chapter.number.trim()) ?? 1;
      matchedRef ??= refs.where((r) => r.order == parsedNum).firstOrNull;
    }

    final order = matchedRef?.order ?? (int.tryParse(chapter.number.trim()) ?? 1);
    final requestId = matchedRef?.requestId.isNotEmpty == true
        ? matchedRef!.requestId
        : chapter.chapterId;
    final logicalKey = matchedRef?.logicalKey ?? '';
    final storageChapterId = matchedRef?.storageChapterId.isNotEmpty == true
        ? matchedRef!.storageChapterId
        : chapter.scanlationGroup;
    final chapterExtern = matchedRef?.extern ?? const <String, dynamic>{};

    try {
      final epInfo = await getPluginReadSnapshot(
        comicId,
        order,
        pluginId,
        detailSource,
        chapter.chapterId,
        requestId,
        logicalKey,
        storageChapterId,
        chapterExtern,
      );
      final resolvedChapterId = epInfo.epId.trim().isNotEmpty
          ? epInfo.epId.trim()
          : (requestId.isNotEmpty ? requestId : chapter.chapterId);
      final pages = <BreezeChapterPage>[];
      for (var i = 0; i < epInfo.docs.length; i++) {
        final doc = epInfo.docs[i];
        final effectiveStorageId = doc.storageChapterId.trim().isNotEmpty
            ? doc.storageChapterId.trim()
            : storageChapterId;
        final path = doc.path.trim().isNotEmpty
            ? doc.path.trim()
            : _deriveFallbackPath(
                url: doc.fileServer,
                prefix: 'p_${i + 1}',
              );
        final picUrl = VenireBreezePictureUrl.encode(
          BreezePictureRef(
            pluginId: pluginId,
            url: doc.fileServer.trim(),
            path: path,
            cartoonId: comicId,
            chapterId: resolvedChapterId,
            storageChapterId: effectiveStorageId,
            pictureType: 'comic',
            extern: doc.extern.map((k, v) => MapEntry(k, v)),
          ),
        );
        pages.add(
          BreezeChapterPage(
            pictureUrl: picUrl,
            name: doc.originalName,
            id: doc.id,
          ),
        );
      }
      return BreezeChapterPagesResult(
        chapterId: resolvedChapterId,
        title: epInfo.epName.trim().isNotEmpty
            ? epInfo.epName.trim()
            : chapter.title,
        pages: List.unmodifiable(pages),
      );
    } on PluginUnauthorizedException catch (e) {
      throw BreezePluginAuthRequiredException(
        pluginId: pluginId,
        message: e.message.trim().isNotEmpty
            ? e.message.trim()
            : '该插件需要登录后访问，请在 Rossi 插件页完成登录',
      );
    }
  }

  @override
  Future<String?> resolvePictureFile(BreezePictureRef ref) async {
    final pluginId = ref.pluginId.trim();
    if (pluginId.isEmpty) return null;
    await _prepareRuntime();
    final safePath = ref.path.trim().isNotEmpty
        ? ref.path.trim()
        : _deriveFallbackPath(
            url: ref.url,
            prefix: ref.pictureType == 'cover'
                ? 'cover_${ref.cartoonId.isNotEmpty ? ref.cartoonId : '0'}'
                : 'page_${ref.cartoonId.isNotEmpty ? ref.cartoonId : '0'}',
          );
    try {
      final result = await getCachePicture(
        from: pluginId,
        url: ref.url.trim(),
        path: safePath,
        cartoonId: ref.cartoonId.trim(),
        chapterId: ref.chapterId.trim(),
        storageChapterId: ref.storageChapterId.trim(),
        pictureType: ref.pictureType == 'cover'
            ? PictureType.cover
            : PictureType.page,
        extern: ref.extern.isEmpty ? null : Map<String, dynamic>.from(ref.extern),
      );
      final trimmed = result.trim();
      if (trimmed.isEmpty ||
          trimmed == '404' ||
          trimmed == 'nopic-Male.gif') {
        return null;
      }
      return trimmed;
    } catch (_) {
      return null;
    }
  }

  @override
  Future<bool> openPluginInRossi(String pluginId, {String? comicId}) async {
    final callback = onOpenPluginInRossi;
    if (callback == null) return false;
    return callback(pluginId, comicId: comicId);
  }

  BreezeComicListPage _parseComicListResponse({
    required String pluginId,
    required String displayName,
    required Map<String, dynamic> responseData,
    required int page,
  }) {
    final data = asJsonMap(responseData['data']);
    final paging = asJsonMap(data['paging']);
    final raw = asJsonMap(data['raw']);
    var rawItems = asJsonList(data['items']);
    if (rawItems.isEmpty) rawItems = asJsonList(data['list']);
    if (rawItems.isEmpty) rawItems = asJsonList(raw['content']);
    if (rawItems.isEmpty) rawItems = asJsonList(responseData['items']);

    final works = <MediaWork>[
      for (final rawItem in rawItems)
        if (asJsonMap(rawItem).isNotEmpty)
          _mapRawListItemToWork(
            pluginId: pluginId,
            displayName: displayName,
            rawMap: asJsonMap(rawItem),
          ),
    ];

    final hasReachedMax =
        paging['hasReachedMax'] == true ||
        data['hasReachedMax'] == true ||
        (paging['hasNext'] == false);
    final nextExtern = asJsonMap(responseData['extern']);
    return BreezeComicListPage(
      items: List.unmodifiable(works),
      page: page,
      hasNextPage: !hasReachedMax && works.isNotEmpty,
      nextExtern: Map<String, Object?>.unmodifiable(nextExtern),
    );
  }

  MediaWork _mapRawListItemToWork({
    required String pluginId,
    required String displayName,
    required Map<String, dynamic> rawMap,
  }) {
    final id = (rawMap['id'] ?? rawMap['comicId'] ?? '').toString().trim();
    final title = (rawMap['title'] ?? rawMap['name'] ?? '').toString().trim();
    final subtitle = (rawMap['subtitle'] ?? rawMap['description'] ?? '')
        .toString()
        .trim();
    final coverMap = asJsonMap(rawMap['cover']);
    final coverUrl = _encodeCoverRef(
      pluginId: pluginId,
      comicId: id,
      url: (coverMap['url'] ?? '').toString(),
      path: (coverMap['path'] ?? '').toString(),
      extern: asJsonMap(coverMap['extern']),
    );
    final tags = <String>[];
    String artistName = '';
    for (final rawMeta in asJsonList(rawMap['metadata'])) {
      final meta = asJsonMap(rawMeta);
      final type = (meta['type'] ?? '').toString().trim().toLowerCase();
      final rawValues = asJsonList(meta['value']);
      final values = <String>[];
      for (final rv in rawValues) {
        final text = rv is Map
            ? (rv['name'] ?? rv['title'] ?? '').toString().trim()
            : rv.toString().trim();
        if (text.isNotEmpty) values.add(text);
      }
      if ((type == 'author' || type == 'artist') && artistName.isEmpty) {
        artistName = values.join(', ');
      }
      for (final v in values) {
        if (!tags.contains(v)) tags.add(v);
      }
    }
    if (artistName.isEmpty && subtitle.isNotEmpty) {
      artistName = subtitle;
    }
    final likesCount = int.tryParse('${rawMap['likesCount'] ?? 0}') ?? 0;
    final viewsCount = int.tryParse('${rawMap['viewsCount'] ?? 0}') ?? 0;
    return MediaWork(
      id: id,
      sourceId: venireBreezeSourceId(pluginId),
      sourceDisplayName: displayName,
      category: ContentSourceCategory.manga,
      kind: MediaWorkKind.chapteredManga,
      title: title.isNotEmpty ? title : id,
      description: subtitle,
      artistId: artistName.isNotEmpty ? 'breeze:$pluginId:$artistName' : '',
      artistName: artistName,
      previewUrl: coverUrl,
      sampleUrl: coverUrl,
      originalUrl: coverUrl,
      pageUrls: coverUrl.isNotEmpty ? [coverUrl] : const [],
      tags: List.unmodifiable(tags),
      pageCount: 1,
      bookmarkCount: likesCount,
      score: viewsCount,
    );
  }

  String _encodeCoverRef({
    required String pluginId,
    required String comicId,
    required String url,
    required String path,
    Map<String, dynamic> extern = const {},
  }) {
    final trimmedUrl = url.trim();
    final trimmedPath = path.trim();
    if (trimmedUrl.isEmpty && trimmedPath.isEmpty) return '';
    return VenireBreezePictureUrl.encode(
      BreezePictureRef(
        pluginId: pluginId,
        url: trimmedUrl,
        path: trimmedPath.isNotEmpty
            ? trimmedPath
            : _deriveFallbackPath(
                url: trimmedUrl,
                prefix: 'cover_${comicId.isNotEmpty ? comicId : '0'}',
              ),
        cartoonId: comicId,
        pictureType: 'cover',
        extern: extern.map((k, v) => MapEntry(k, v)),
      ),
    );
  }

  static String _deriveFallbackPath({
    required String url,
    required String prefix,
  }) {
    final uri = Uri.tryParse(url.trim());
    final seg = uri != null && uri.pathSegments.isNotEmpty
        ? uri.pathSegments.last.trim()
        : '';
    if (seg.isNotEmpty && seg.contains('.')) {
      return seg.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_');
    }
    final hash = url.hashCode.toUnsigned(32).toRadixString(16);
    return '${prefix.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_')}_$hash.jpg';
  }
}
