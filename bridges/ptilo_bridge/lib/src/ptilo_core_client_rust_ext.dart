import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';

/// Thin framework-agnostic RPC extension methods on [PtiloCoreClient] backed
/// directly by the Single-Rust engine (`core/ptilo_vendor_pixiv`).
extension PtiloCoreClientRustExtensions on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeDataMap(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    if (!resp.ok) {
      throw PtiloBridgeError(
        code: resp.error?.code ?? 'RUST_RPC_ERROR',
        message: resp.error?.message ?? 'Rust RPC failed: $method',
      );
    }
    final result = resp.result;
    if (result is Map<String, Object?>) {
      final data = result['data'];
      if (data is Map<String, Object?>) return data;
      return result;
    }
    return const {};
  }

  // ── Reader Wheel Inertia State Machine (4bc8da324) ──

  Future<Map<String, Object?>> stepReaderWheelInertia({
    required double delta,
    int? nowMs,
    Map<String, Object?>? state,
    Map<String, Object?>? config,
  }) => _invokeDataMap('reader.wheel.step', {
    'delta': delta,
    if (nowMs != null) 'nowMs': nowMs,
    if (state != null) 'state': state,
    if (config != null) 'config': config,
  });

  // ── Browsing-Context Mute Filter (fa5096a28) ──

  Future<Map<String, Object?>> getBrowsingMuteSettings() =>
      _invokeDataMap('mute.context.get');

  Future<Map<String, Object?>> setBrowsingMuteSettings({
    bool? enabled,
    String? context,
    bool? contextEnabled,
    Map<String, bool>? contexts,
  }) => _invokeDataMap('mute.context.set', {
    if (enabled != null) 'enabled': enabled,
    if (context != null) 'context': context,
    if (contextEnabled != null) 'contextEnabled': contextEnabled,
    if (contexts != null) 'contexts': contexts,
  });

  Future<Map<String, Object?>> filterWorksByMuteContext({
    required String context,
    required List<Map<String, Object?>> items,
  }) =>
      _invokeDataMap('mute.filter_works', {'context': context, 'items': items});

  // ── Cross-Series Novel Smart Sort & Export (7ff4aa32f + c9a57783c) ──

  Future<Map<String, Object?>> sortNovelsForMerge({
    required List<Map<String, Object?>> items,
    String sortMode = 'smart_auto',
    List<String> customOrderIds = const [],
  }) => _invokeDataMap('novel.merge.sort', {
    'items': items,
    'sortMode': sortMode,
    if (customOrderIds.isNotEmpty) 'customOrderIds': customOrderIds,
  });

  Future<List<Map<String, Object?>>> loadNovelSeriesForDownload(
    int seriesId,
  ) async {
    final result = await _invokeDataMap('novel.series', {'seriesId': seriesId});
    final items = (result['items'] as List<Object?>)
        .cast<Map<String, Object?>>();
    return [
      for (final item in items)
        {
          ...item,
          'id': '${item['id']}',
          'seriesTitle': item['seriesTitle'] ?? result['seriesTitle'],
        },
    ];
  }

  Future<Map<String, Object?>> downloadNovels({
    required List<Map<String, Object?>> items,
    required bool merge,
    required String format,
    String? bookTitle,
  }) => _invokeDataMap('download.novels', {
    'items': items,
    'mode': merge ? 'merge' : 'individual',
    'format': format,
    if (bookTitle != null) 'bookTitle': bookTitle,
  });

  // ── Per-Source Search History & Provider Visibility (d8bc2dcf5) ──

  Future<Map<String, Object?>> getProviderSearchHistory({
    String providerId = 'pixiv',
  }) => _invokeDataMap('search.history.list', {'providerId': providerId});

  Future<Map<String, Object?>> recordProviderSearchHistory({
    required String term,
    String providerId = 'pixiv',
    int maxPerProvider = 20,
  }) => _invokeDataMap('search.history.record', {
    'providerId': providerId,
    'term': term,
    'maxPerProvider': maxPerProvider,
  });

  Future<Map<String, Object?>> removeProviderSearchHistory({
    required String term,
    String providerId = 'pixiv',
  }) => _invokeDataMap('search.history.remove', {
    'providerId': providerId,
    'term': term,
  });

  Future<Map<String, Object?>> clearProviderSearchHistory({
    String? providerId,
  }) => _invokeDataMap('search.history.clear', {
    if (providerId != null) 'providerId': providerId,
  });

  Future<Map<String, Object?>> toggleProviderPinnedSearch({
    required String term,
    String providerId = 'pixiv',
    int maxPerProvider = 16,
  }) => _invokeDataMap('search.history.pin_toggle', {
    'providerId': providerId,
    'term': term,
    'maxPerProvider': maxPerProvider,
  });

  Future<Map<String, Object?>> getSearchProviderVisibility() =>
      _invokeDataMap('search.visibility.get');

  Future<Map<String, Object?>> setSearchProviderVisibility({
    required String providerId,
    String? entryMode,
    String? historyMode,
  }) => _invokeDataMap('search.visibility.set', {
    'providerId': providerId,
    if (entryMode != null) 'entryMode': entryMode,
    if (historyMode != null) 'historyMode': historyMode,
  });

  Future<Map<String, Object?>> resolveSearchProviderVisibility({
    required String providerId,
    required bool inWorkspace,
  }) => _invokeDataMap('search.visibility.resolve', {
    'providerId': providerId,
    'inWorkspace': inWorkspace,
  });

  // ── Search Presets, Favorite Tags & Local Popularity Ranking ──

  Future<Map<String, Object?>> listSearchPresetsRust() =>
      _invokeDataMap('search.presets.list');

  Future<Map<String, Object?>> saveSearchPresetRust(
    Map<String, Object?> preset,
  ) => _invokeDataMap('search.presets.save', {'preset': preset});

  Future<Map<String, Object?>> deleteSearchPresetRust(String id) =>
      _invokeDataMap('search.presets.delete', {'id': id});

  Future<Map<String, Object?>> reorderSearchPresetsRust(List<String> ids) =>
      _invokeDataMap('search.presets.reorder', {'ids': ids});

  Future<Map<String, Object?>> markSearchPresetReadRust(String id) =>
      _invokeDataMap('search.presets.mark_read', {'id': id});

  Future<Map<String, Object?>> listFavoriteTagsRust() =>
      _invokeDataMap('tags.favorites.list');

  Future<Map<String, Object?>> toggleFavoriteTagRust(String tag) =>
      _invokeDataMap('tags.favorites.toggle', {'tag': tag});

  Future<Map<String, Object?>> listLocalRankingWorksRust({
    required String presetId,
    String sort = 'bookmarks',
    String keyword = '',
    bool hideAi = false,
    bool hideR18 = false,
    int minBookmarks = 0,
    String mediaType = 'all',
    int limit = 60,
    int offset = 0,
    String timeRange = 'all',
    String? startDate,
    String? endDate,
    List<Map<String, Object?>> sortRules = const [],
  }) => _invokeDataMap('local_ranking.list', {
    'presetId': presetId,
    'sort': sort,
    if (keyword.isNotEmpty) 'keyword': keyword,
    'hideAi': hideAi,
    'hideR18': hideR18,
    if (minBookmarks > 0) 'minBookmarks': minBookmarks,
    'mediaType': mediaType,
    'limit': limit,
    'offset': offset,
    if (timeRange != 'all' && timeRange.isNotEmpty) 'timeRange': timeRange,
    if (startDate != null && startDate.isNotEmpty) 'startDate': startDate,
    if (endDate != null && endDate.isNotEmpty) 'endDate': endDate,
    if (sortRules.isNotEmpty) 'sortRules': sortRules,
  });

  Future<Map<String, Object?>> collectLocalRankingPresetRust({
    required String presetId,
    String? query,

    /// 单次运行页预算；为 null 时由 Rust 读取预设 `collectionConfig.maxPages`（默认 40，钳制 1–200）。
    int? maxPages,
    String mode = 'INCREMENTAL',
    String? fromDate,
    String? toDate,
    bool unrestricted = false,
    bool resume = true,
  }) => _invokeDataMap('local_ranking.collect', {
    'presetId': presetId,
    if (query != null && query.isNotEmpty) 'query': query,
    if (maxPages != null) 'maxPages': maxPages,
    'mode': mode,
    if (fromDate != null) 'fromDate': fromDate,
    if (toDate != null) 'toDate': toDate,
    'unrestricted': unrestricted,
    'resume': resume,
  });

  /// 最近一次采集任务（状态、页数、断点、日期窗口）。
  Future<Map<String, Object?>> localRankingRunStatusRust(String presetId) =>
      _invokeDataMap('local_ranking.run.status', {'presetId': presetId});

  /// action: `pause` / `resume` / `cancel`。
  Future<Map<String, Object?>> controlLocalRankingRunRust(
    String presetId,
    String action,
  ) => _invokeDataMap('local_ranking.run.control', {
    'presetId': presetId,
    'action': action,
  });

  /// 采集历史版本（筛选条件变化时旧版本归档）。
  Future<Map<String, Object?>> listLocalRankingRevisionsRust(String presetId) =>
      _invokeDataMap('local_ranking.revisions.list', {'presetId': presetId});

  /// 预设采集配置（Rust 合并默认值；未保存时返回原版 `PresetCollectionConfig` 默认）。
  Future<Map<String, Object?>> localRankingConfigRust(String presetId) =>
      _invokeDataMap('local_ranking.config.get', {'presetId': presetId});

  /// 只合并 patch 中的已知字段，并由 Rust 做范围钳制。
  Future<Map<String, Object?>> saveLocalRankingConfigRust(
    String presetId,
    Map<String, Object?> patch,
  ) => _invokeDataMap('local_ranking.config.set', {
    'presetId': presetId,
    'config': patch,
  });

  Future<Map<String, Object?>> clearLocalRankingPresetRust(String presetId) =>
      _invokeDataMap('local_ranking.clear', {'presetId': presetId});

  // ── Cross-Source Media Filter & Translation (4d3f3d1fa) ──

  Future<Map<String, Object?>> classifySourceMedia(
    Map<String, Object?> artwork,
  ) => _invokeDataMap('source.media.classify', {'artwork': artwork});

  Future<Map<String, Object?>> filterSourceMedia({
    required String filter,
    required List<Map<String, Object?>> items,
  }) =>
      _invokeDataMap('source.media.filter', {'filter': filter, 'items': items});

  Future<Map<String, Object?>> translateSourceMediaQuery({
    String? engine,
    String siteDisplayName = 'Source',
    required String filter,
  }) => _invokeDataMap('source.media.translate_query', {
    if (engine != null) 'engine': engine,
    'siteDisplayName': siteDisplayName,
    'filter': filter,
  });

  // ── Cross-Source Local Site Bookmarks (d2910f781) ──

  Future<Map<String, Object?>> listLocalSourceBookmarks({
    String? sourceId,
    String? query,
    String? mediaType,
    String? rating,
  }) => _invokeDataMap('source_bookmark.list', {
    if (sourceId != null) 'sourceId': sourceId,
    if (query != null) 'query': query,
    if (mediaType != null) 'mediaType': mediaType,
    if (rating != null) 'rating': rating,
  });

  Future<Map<String, Object?>> toggleLocalSourceBookmark(
    Map<String, Object?> bookmark,
  ) => _invokeDataMap('source_bookmark.toggle', bookmark);

  Future<Map<String, Object?>> addLocalSourceBookmark(
    Map<String, Object?> bookmark,
  ) => _invokeDataMap('source_bookmark.add', bookmark);

  Future<Map<String, Object?>> removeLocalSourceBookmark({
    String? canonicalKey,
    String? sourceId,
    String? nativeId,
  }) => _invokeDataMap('source_bookmark.remove', {
    if (canonicalKey != null) 'canonicalKey': canonicalKey,
    if (sourceId != null) 'sourceId': sourceId,
    if (nativeId != null) 'nativeId': nativeId,
  });

  Future<Map<String, Object?>> exportLocalSourceBookmarks() =>
      _invokeDataMap('source_bookmark.export');

  Future<Map<String, Object?>> importLocalSourceBookmarks(String json) =>
      _invokeDataMap('source_bookmark.import', {'json': json});

  // ── Local Bookmark Mirror Bookshelf (2e39a27de) ──

  Future<Map<String, Object?>> upsertBookmarkMirrorBatch({
    required String shelfKey,
    required List<Map<String, Object?>> items,
  }) => _invokeDataMap('mirror.upsert_batch', {
    'shelfKey': shelfKey,
    'items': items,
  });

  Future<Map<String, Object?>> queryBookmarkMirror({
    required Map<String, Object?> filter,
    int limit = 60,
    int offset = 0,
  }) => _invokeDataMap('mirror.query', {
    'filter': filter,
    'limit': limit,
    'offset': offset,
  });

  Future<Map<String, Object?>> getBookmarkMirrorFacets({
    required Map<String, Object?> filter,
    int limit = 30,
  }) => _invokeDataMap('mirror.facets', {'filter': filter, 'limit': limit});

  Future<Map<String, Object?>> getBookmarkMirrorState({
    String shelfKey = 'illust_public',
  }) => _invokeDataMap('mirror.state', {'shelfKey': shelfKey});

  // ── BooruFlow 8 Presets, Query Planner & Workspaces (6605ab5cb + 5104007a9 + 23412a3f5) ──

  Future<Map<String, Object?>> getBooruPresets() =>
      _invokeDataMap('booru.presets');

  Future<Map<String, Object?>> planQueryExecution({
    required String query,
    Map<String, Object?>? capabilities,
  }) => _invokeDataMap('query.plan', {
    'query': query,
    if (capabilities != null) 'capabilities': capabilities,
  });

  Future<Map<String, Object?>> filterWorksByQueryExpression({
    Map<String, Object?>? expression,
    String? query,
    required List<Map<String, Object?>> items,
  }) => _invokeDataMap('query.filter_local', {
    if (expression != null) 'expression': expression,
    if (query != null) 'query': query,
    'items': items,
  });

  Future<Map<String, Object?>> listWorkspaces() =>
      _invokeDataMap('workspace.list');

  Future<Map<String, Object?>> getActiveWorkspace() =>
      _invokeDataMap('workspace.active');

  Future<Map<String, Object?>> switchWorkspace(String workspaceId) =>
      _invokeDataMap('workspace.switch', {'workspaceId': workspaceId});

  Future<Map<String, Object?>> upsertWorkspace(
    Map<String, Object?> workspace,
  ) => _invokeDataMap('workspace.upsert', {'workspace': workspace});

  Future<Map<String, Object?>> deleteWorkspace(String workspaceId) =>
      _invokeDataMap('workspace.delete', {'workspaceId': workspaceId});

  Future<Map<String, Object?>> moveWorkspace({
    required int fromIndex,
    required int toIndex,
  }) => _invokeDataMap('workspace.move', {
    'fromIndex': fromIndex,
    'toIndex': toIndex,
  });

  Future<Map<String, Object?>> toggleWorkspacePin(String workspaceId) =>
      _invokeDataMap('workspace.toggle_pin', {'workspaceId': workspaceId});

  Future<Map<String, Object?>> removeWorkspaceInstance(String instanceId) =>
      _invokeDataMap('workspace.remove_instance', {'instanceId': instanceId});

  Future<Map<String, Object?>> resetWorkspacePresets() =>
      _invokeDataMap('workspace.reset_presets');

  Future<Map<String, Object?>> getWorkspaceSession(String workspaceId) =>
      _invokeDataMap('workspace.session.get', {'workspaceId': workspaceId});

  Future<Map<String, Object?>> saveWorkspaceSession({
    required String workspaceId,
    required Map<String, Object?> snapshot,
  }) => _invokeDataMap('workspace.session.save', {
    'workspaceId': workspaceId,
    'snapshot': snapshot,
  });

  Future<Map<String, Object?>> reduceWorkspaceBack(
    Map<String, Object?> navState,
  ) => _invokeDataMap('workspace.nav.back', {'state': navState});

  // ── Local Discovery Ranker, Tag Workspace & Subscriptions (6d4f67d09) ──

  Future<Map<String, Object?>> recordDiscoveryFeedback({
    required String action,
    required Map<String, Object?> artwork,
  }) => _invokeDataMap('discovery.feedback', {
    'action': action,
    'artwork': artwork,
  });

  Future<Map<String, Object?>> rankDiscoveryForYou({
    required List<Map<String, Object?>> candidates,
    List<String> favoriteTags = const [],
    double diversityPenalty = 2.5,
  }) => _invokeDataMap('discovery.rank', {
    'candidates': candidates,
    if (favoriteTags.isNotEmpty) 'favoriteTags': favoriteTags,
    'diversityPenalty': diversityPenalty,
  });

  Future<Map<String, Object?>> mapCrossSourceTagQuery({
    required String query,
    required String sourceId,
    String? engineType,
  }) => _invokeDataMap('tags.map_query', {
    'query': query,
    'sourceId': sourceId,
    if (engineType != null) 'engineType': engineType,
  });

  Future<Map<String, Object?>> analyzeTagHints({
    required String query,
    List<String> knownTags = const [],
  }) => _invokeDataMap('tags.analyze_hints', {
    'query': query,
    if (knownTags.isNotEmpty) 'knownTags': knownTags,
  });

  Future<Map<String, Object?>> computeTagCooccurrence({
    required String anchorTag,
    required List<Map<String, Object?>> artworks,
    int limit = 20,
  }) => _invokeDataMap('tags.cooccurrence', {
    'anchorTag': anchorTag,
    'artworks': artworks,
    'limit': limit,
  });

  Future<Map<String, Object?>> listSubscriptions() =>
      _invokeDataMap('subscription.list');

  Future<Map<String, Object?>> upsertSubscription(
    Map<String, Object?> subscription,
  ) => _invokeDataMap('subscription.upsert', subscription);

  Future<Map<String, Object?>> recordSubscriptionCheck({
    required String id,
    required int newCount,
    bool failed = false,
  }) => _invokeDataMap('subscription.record_check', {
    'id': id,
    'newCount': newCount,
    'failed': failed,
  });

  // ── Booru Download Queue Persistence, Range Resume & Diagnostics (51d5aa4a1) ──

  Future<Map<String, Object?>> listBooruDownloads({
    String? state,
    String? sourceId,
  }) => _invokeDataMap('booru_download.list', {
    if (state != null) 'state': state,
    if (sourceId != null) 'sourceId': sourceId,
  });

  Future<Map<String, Object?>> enqueueBooruDownload(
    Map<String, Object?> task,
  ) => _invokeDataMap('booru_download.enqueue', task);

  Future<Map<String, Object?>> pauseBooruDownload(String canonicalKey) =>
      _invokeDataMap('booru_download.pause', {'canonicalKey': canonicalKey});

  Future<Map<String, Object?>> resumeBooruDownload(String canonicalKey) =>
      _invokeDataMap('booru_download.resume', {'canonicalKey': canonicalKey});

  Future<Map<String, Object?>> cancelBooruDownload(String canonicalKey) =>
      _invokeDataMap('booru_download.cancel', {'canonicalKey': canonicalKey});

  Future<Map<String, Object?>> diagnoseBooruSite(
    Map<String, Object?> siteConfig,
  ) => _invokeDataMap('booru.diagnose_site', siteConfig);

  Future<Map<String, Object?>> verifyBooruAccount(
    Map<String, Object?> siteConfig,
  ) => _invokeDataMap('booru.verify_account', siteConfig);

  // ── Me WidgetBoard, Downloads, Library & Statistics Core Sinking ──

  Future<Map<String, Object?>> packWidgetSlotsRust({
    required List<Map<String, Object?>> items,
    int columns = 4,
  }) => _invokeDataMap('workspace.pack_widget_slots', {
    'items': items,
    'columns': columns,
  });

  Future<Map<String, Object?>> resolveWidgetBoardRust({
    required List<Map<String, Object?>> saved,
    required List<Map<String, Object?>> defaults,
  }) => _invokeDataMap('workspace.resolve_widget_board', {
    'saved': saved,
    'defaults': defaults,
  });

  Future<Map<String, Object?>> summarizeDownloadQueueRust({
    required List<Map<String, Object?>> tasks,
    String stateFilter = 'all',
    String typeFilter = 'all',
    String query = '',
  }) => _invokeDataMap('download.summarize_queue', {
    'tasks': tasks,
    'stateFilter': stateFilter,
    'typeFilter': typeFilter,
    'query': query,
  });

  Future<Map<String, Object?>> filterLibraryItemsRust({
    required List<Map<String, Object?>> items,
    String section = 'all',
    String query = '',
    String? tag,
    String mediaType = 'all',
    String r18Mode = 'all',
    String sort = 'recent',
    List<String> mutedTags = const [],
    List<int> keptIds = const [],
    List<String> bookmarkedIds = const [],
  }) => _invokeDataMap('mirror.filter_library', {
    'items': items,
    'section': section,
    'query': query,
    if (tag != null && tag.isNotEmpty) 'tag': tag,
    'mediaType': mediaType,
    'r18Mode': r18Mode,
    'sort': sort,
    if (mutedTags.isNotEmpty) 'mutedTags': mutedTags,
    if (keptIds.isNotEmpty) 'keptIds': keptIds,
    if (bookmarkedIds.isNotEmpty) 'bookmarkedIds': bookmarkedIds,
  });

  Future<Map<String, Object?>> computeStatsOverviewRust({
    String range = '30d',
    List<Map<String, Object?>> historyItems = const [],
    List<Map<String, Object?>> bookmarks = const [],
    List<Map<String, Object?>> downloads = const [],
    int keptCount = 0,
    int watchLaterCount = 0,
    int followingArtistCount = 0,
    List<Map<String, Object?>> knownPool = const [],
  }) => _invokeDataMap('history.compute_stats', {
    'range': range,
    if (historyItems.isNotEmpty) 'historyItems': historyItems,
    'bookmarks': bookmarks,
    'downloads': downloads,
    'keptCount': keptCount,
    'watchLaterCount': watchLaterCount,
    'followingArtistCount': followingArtistCount,
    'knownPool': knownPool,
  });

  Future<Map<String, Object?>> planTagBatchActionsRust({
    required List<String> selectedTags,
    List<String> favoriteTags = const [],
    List<String> mutedTags = const [],
  }) => _invokeDataMap('tags.plan_batch_actions', {
    'selectedTags': selectedTags,
    'favoriteTags': favoriteTags,
    'mutedTags': mutedTags,
  });

  // ── Network Diagnostics & Proxy Validation (GAP-NET-005 / GAP-NET-006) ──

  Future<Map<String, Object?>> diagnoseNetworkRust({
    String? proxyUrl,
    List<String> hosts = const [],
    bool? bypassProxy,
    bool? skipImage,
    String? dohEndpoint,
    String? imageHostMode,
    String? imageHostUrl,
    String? imageHostDisplayName,
    String? bindInterface,
  }) => _invokeDataMap('network.diagnose', {
    if (proxyUrl != null && proxyUrl.trim().isNotEmpty)
      'proxyUrl': proxyUrl.trim(),
    if (hosts.isNotEmpty) 'hosts': hosts,
    if (bypassProxy != null) 'bypassProxy': bypassProxy,
    if (skipImage != null) 'skipImage': skipImage,
    if (dohEndpoint != null && dohEndpoint.trim().isNotEmpty)
      'dohEndpoint': dohEndpoint.trim(),
    if (imageHostMode != null && imageHostMode.trim().isNotEmpty)
      'imageHostMode': imageHostMode.trim(),
    if (imageHostUrl != null && imageHostUrl.trim().isNotEmpty)
      'imageHostUrl': imageHostUrl.trim(),
    if (imageHostDisplayName != null && imageHostDisplayName.trim().isNotEmpty)
      'imageHostDisplayName': imageHostDisplayName.trim(),
    if (bindInterface != null && bindInterface.trim().isNotEmpty)
      'bindInterface': bindInterface.trim(),
  });

  Future<Map<String, Object?>> validateProxyRust(String proxyUrl) =>
      _invokeDataMap('network.validate_proxy', {
        'url': proxyUrl,
        'proxyUrl': proxyUrl,
      });

  // ── Ranking 19-Dimension Catalog (GAP-SRCH-005) ──

  Future<Map<String, Object?>> getRankingDimensionsRust({
    String category = 'all',
    bool includeR18 = true,
  }) => _invokeDataMap('ranking.dimensions', {
    'category': category,
    'includeR18': includeR18,
  });

  // ── QuickReview Persistence, Account Isolation & Scoped Reset (GAP-REV-001/002/003) ──

  // ── Quick Review 状态机与取数（Rust 单一真源）──
  Future<Map<String, Object?>> quickReviewPageStateRust({int accountId = 0}) =>
      _invokeDataMap('quick_review.page_state', {'accountId': accountId});

  Future<Map<String, Object?>> quickReviewStartRust({
    int accountId = 0,
    bool refresh = false,
  }) => _invokeDataMap('quick_review.start', {
    'accountId': accountId,
    'refresh': refresh,
  });

  Future<Map<String, Object?>> quickReviewAdvanceRust({int accountId = 0}) =>
      _invokeDataMap('quick_review.advance', {'accountId': accountId});

  Future<Map<String, Object?>> quickReviewStartBatchRust({
    int accountId = 0,
    required List<String> candidates,
  }) => _invokeDataMap('quick_review.start_batch', {
    'accountId': accountId,
    'candidates': candidates,
  });

  Future<Map<String, Object?>> quickReviewPreviousBatchRust({
    int accountId = 0,
  }) => _invokeDataMap('quick_review.previous_batch', {'accountId': accountId});

  Future<Map<String, Object?>> quickReviewNextSavedBatchRust({
    int accountId = 0,
  }) =>
      _invokeDataMap('quick_review.next_saved_batch', {'accountId': accountId});

  Future<Map<String, Object?>> quickReviewEndBatchRust({int accountId = 0}) =>
      _invokeDataMap('quick_review.end_batch', {'accountId': accountId});

  Future<Map<String, Object?>> quickReviewMarkRust({
    int accountId = 0,
    required String workId,
    required String status,
  }) => _invokeDataMap('quick_review.mark', {
    'accountId': accountId,
    'workId': workId,
    'status': status,
  });

  Future<Map<String, Object?>> quickReviewMarkBatchReadRust({
    int accountId = 0,
  }) =>
      _invokeDataMap('quick_review.mark_batch_read', {'accountId': accountId});

  Future<Map<String, Object?>> quickReviewUndoRust({int accountId = 0}) =>
      _invokeDataMap('quick_review.undo', {'accountId': accountId});

  Future<Map<String, Object?>> quickReviewSaveViewportRust({
    int accountId = 0,
    required String batchId,
    int? currentIndex,
    int? scrollIndex,
    int? scrollOffset,
  }) => _invokeDataMap('quick_review.save_viewport', {
    'accountId': accountId,
    'batchId': batchId,
    if (currentIndex != null) 'currentIndex': currentIndex,
    if (scrollIndex != null) 'scrollIndex': scrollIndex,
    if (scrollOffset != null) 'scrollOffset': scrollOffset,
  });

  Future<Map<String, Object?>> quickReviewSavePreferencesRust({
    int accountId = 0,
    required Map<String, Object?> preferences,
  }) => _invokeDataMap('quick_review.save_preferences', {
    'accountId': accountId,
    'preferences': preferences,
  });

  Future<Map<String, Object?>> quickReviewMarkSeenRust({
    int accountId = 0,
    required String workId,
    required int pageIndex,
    required int pageCount,
    String sourceId = 'pixiv',
    String workType = 'illust',
  }) => _invokeDataMap('quick_review.mark_seen', {
    'accountId': accountId,
    'workId': workId,
    'pageIndex': pageIndex,
    'pageCount': pageCount,
    'sourceId': sourceId,
    'workType': workType,
  });

  // ── 工作区气泡持久化（ADR-0002 workspace_bubbles_state）──
  Future<Map<String, Object?>> loadBubblesStateRust({int accountId = 0}) =>
      _invokeDataMap('bubbles.load', {'accountId': accountId});

  Future<Map<String, Object?>> saveBubblesStateRust({
    int accountId = 0,
    required Map<String, Object?> state,
  }) =>
      _invokeDataMap('bubbles.save', {'accountId': accountId, 'state': state});

  Future<Map<String, Object?>> clearBubblesStateRust({int accountId = 0}) =>
      _invokeDataMap('bubbles.clear', {'accountId': accountId});

  Future<Map<String, Object?>> loadQuickReviewStateRust({int accountId = 0}) =>
      _invokeDataMap('quick_review.load', {'accountId': accountId});

  Future<Map<String, Object?>> saveQuickReviewStateRust({
    required int accountId,
    required Map<String, Object?> state,
  }) => _invokeDataMap('quick_review.save', {
    'accountId': accountId,
    'state': state,
  });

  Future<Map<String, Object?>> resetQuickReviewRust({
    required int accountId,
    String scope = 'currentBatch',
    List<String> targetWorkIds = const [],
  }) => _invokeDataMap('quick_review.reset', {
    'accountId': accountId,
    'scope': scope,
    if (targetWorkIds.isNotEmpty) 'targetWorkIds': targetWorkIds,
  });

  // ── Danmaku Spam & Empty Filter (GAP-DET-013) ──

  Future<Map<String, Object?>> filterDanmakuRust({
    required List<Map<String, Object?>> items,
    bool filterSpam = true,
    bool filterEmpty = true,
  }) => _invokeDataMap('danmaku.filter', {
    'items': items,
    'filterSpam': filterSpam,
    'filterEmpty': filterEmpty,
  });

  // ── Per-Destination Feed Layout Mode (GAP-DISC-003) ──

  Future<Map<String, Object?>> getFeedLayoutModeRust(String destination) =>
      _invokeDataMap('feed.layout.get', {'destination': destination});

  Future<Map<String, Object?>> setFeedLayoutModeRust(
    String destination,
    String layoutMode,
  ) => _invokeDataMap('feed.layout.set', {
    'destination': destination,
    'layoutMode': layoutMode,
  });

  // ── Framework-Agnostic Rust Timeline Engine (`core/venire_timeline_core`) ──

  Future<Map<String, Object?>> getTimelineCapabilitiesRust(
    String destination,
  ) => _invokeDataMap('timeline.capabilities', {'destination': destination});

  Future<Map<String, Object?>> getTimelineConfigRust({String? destination}) =>
      _invokeDataMap('timeline.get_config', {
        if (destination != null && destination.trim().isNotEmpty)
          'destination': destination.trim(),
      });

  Future<Map<String, Object?>> setTimelineConfigRust({
    required String destination,
    required Map<String, Object?> config,
  }) => _invokeDataMap('timeline.set_config', {
    'destination': destination,
    'config': config,
  });

  Future<Map<String, Object?>> buildTimelineRust({
    required List<Map<String, Object?>> items,
    String? destination,
    Map<String, Object?>? config,
    int? nowMs,
    int? tzOffsetSeconds,
  }) => _invokeDataMap('timeline.build', {
    'items': items,
    if (destination != null && destination.trim().isNotEmpty)
      'destination': destination.trim(),
    if (config != null) 'config': config,
    if (nowMs != null) 'nowMs': nowMs,
    if (tzOffsetSeconds != null) 'tzOffsetSeconds': tzOffsetSeconds,
  });

  Future<Map<String, Object?>> appendTimelinePageRust({
    required List<Map<String, Object?>> existingSections,
    required List<Map<String, Object?>> existingItems,
    required List<Map<String, Object?>> newItems,
    String? destination,
    Map<String, Object?>? config,
    int? nowMs,
    int? tzOffsetSeconds,
  }) => _invokeDataMap('timeline.append_page', {
    'existingSections': existingSections,
    'existingItems': existingItems,
    'newItems': newItems,
    if (destination != null && destination.trim().isNotEmpty)
      'destination': destination.trim(),
    if (config != null) 'config': config,
    if (nowMs != null) 'nowMs': nowMs,
    if (tzOffsetSeconds != null) 'tzOffsetSeconds': tzOffsetSeconds,
  });

  // ── Parfait / Pansy / PixEz Rust Acceleration & Absorbed Capabilities ──

  /// Single-roundtrip concurrent artist profile + illusts loader with TTL/singleflight
  /// cache and automatic Rust background thumbnail/avatar prefetch.
  Future<Map<String, Object?>> getUserWorkspaceBundleRust(
    int userId, {
    bool forceRefresh = false,
  }) => _invokeDataMap('user.workspace_bundle', {
    'userId': userId,
    if (forceRefresh) 'forceRefresh': true,
  });

  /// 统一集合内筛选（Rust `collection.filter`），与搜索筛选共享全部能力。
  Future<Map<String, Object?>> filterCollection({
    required String scope,
    required List<Map<String, Object?>> items,
    Map<String, bool>? features,
    String? tag,
    String? keyword,
    String? query,
    String? usersThreshold,
    int minBookmarks = 0,
    int? maxBookmarks,
    String? timeRange,
    String? startDate,
    String? endDate,
    String? ratioPattern,
    String? resolutionBucket,
    String? r18Mode,
    String? aiMode,
    bool aiTagAssist = true,
    String? mediaType,
    bool hideBookmarked = false,
    bool applyMutes = false,
    List<String> mutedTags = const [],
    List<int> mutedUserIds = const [],
    List<int> mutedWorkIds = const [],
    String? sort,
    List<Map<String, Object?>> sortRules = const [],
    Map<String, double>? formulaWeights,
  }) => _invokeDataMap('collection.filter', {
    'scope': scope,
    'items': items,
    if (features != null) 'features': features,
    if (tag != null && tag.isNotEmpty) 'tag': tag,
    if (keyword != null && keyword.isNotEmpty) 'keyword': keyword,
    if (query != null && query.isNotEmpty) 'query': query,
    if (usersThreshold != null &&
        usersThreshold.isNotEmpty &&
        usersThreshold != 'none')
      'usersThreshold': usersThreshold,
    if (minBookmarks > 0) 'minBookmarks': minBookmarks,
    if (maxBookmarks != null && maxBookmarks > 0) 'maxBookmarks': maxBookmarks,
    if (timeRange != null && timeRange.isNotEmpty && timeRange != 'all')
      'timeRange': timeRange,
    if (startDate != null && startDate.isNotEmpty) 'startDate': startDate,
    if (endDate != null && endDate.isNotEmpty) 'endDate': endDate,
    if (ratioPattern != null &&
        ratioPattern.isNotEmpty &&
        ratioPattern != 'all')
      'ratioPattern': ratioPattern,
    if (resolutionBucket != null &&
        resolutionBucket.isNotEmpty &&
        resolutionBucket != 'all')
      'resolutionBucket': resolutionBucket,
    if (r18Mode != null && r18Mode.isNotEmpty && r18Mode != 'all')
      'r18Mode': r18Mode,
    if (aiMode != null && aiMode.isNotEmpty && aiMode != 'all')
      'aiMode': aiMode,
    if (!aiTagAssist) 'aiTagAssist': false,
    if (mediaType != null && mediaType.isNotEmpty && mediaType != 'all')
      'mediaType': mediaType,
    if (hideBookmarked) 'hideBookmarked': true,
    if (applyMutes) 'applyMutes': true,
    if (applyMutes && mutedTags.isNotEmpty) 'mutedTags': mutedTags,
    if (applyMutes && mutedUserIds.isNotEmpty) 'mutedUserIds': mutedUserIds,
    if (applyMutes && mutedWorkIds.isNotEmpty) 'mutedWorkIds': mutedWorkIds,
    if (sort != null && sort.isNotEmpty && sort != 'default') 'sort': sort,
    if (sortRules.isNotEmpty) 'sortRules': sortRules,
    if (formulaWeights != null) 'formulaWeights': formulaWeights,
  });

  Future<Map<String, Object?>> filterArtistWorksRust({
    required List<Map<String, Object?>> items,
    String? tag,
    String? keyword,
    int minBookmarks = 0,
    String r18Mode = 'all',
    String aiMode = 'all',
  }) => _invokeDataMap('user.filter_works', {
    'items': items,
    if (tag != null && tag.isNotEmpty) 'tag': tag,
    if (keyword != null && keyword.isNotEmpty) 'keyword': keyword,
    if (minBookmarks > 0) 'minBookmarks': minBookmarks,
    'r18Mode': r18Mode,
    'aiMode': aiMode,
  });

  Future<Map<String, Object?>> getUserRelatedRust(
    int userId, {
    int offset = 0,
    bool forceRefresh = false,
  }) => _invokeDataMap('user.related', {
    'userId': userId,
    if (offset > 0) 'offset': offset,
    if (forceRefresh) 'forceRefresh': true,
  });

  Future<Map<String, Object?>> getUserFollowingRust(
    int userId, {
    String restrict = 'public',
    int offset = 0,
    bool forceRefresh = false,
  }) => _invokeDataMap('user.following', {
    'userId': userId,
    'restrict': restrict,
    if (offset > 0) 'offset': offset,
    if (forceRefresh) 'forceRefresh': true,
  });

  Future<Map<String, Object?>> prefetchImagesRust(
    List<String> urls, {
    String? cacheDir,
    int maxCount = 12,
  }) => _invokeDataMap('media.prefetch_images', {
    'urls': urls,
    if (cacheDir != null && cacheDir.isNotEmpty) 'cacheDir': cacheDir,
    'maxCount': maxCount,
  });

  Future<Map<String, Object?>> getImageCacheStatsRust({String? cacheDir}) =>
      _invokeDataMap('media.cache_stats', {
        if (cacheDir != null && cacheDir.isNotEmpty) 'cacheDir': cacheDir,
      });

  Future<Map<String, Object?>> clearImageCacheRust({String? cacheDir}) =>
      _invokeDataMap('media.cache_clear', {
        if (cacheDir != null && cacheDir.isNotEmpty) 'cacheDir': cacheDir,
      });

  Future<Map<String, Object?>> pruneImageCacheRust({
    int maxBytes = 512 * 1024 * 1024,
    String? cacheDir,
  }) => _invokeDataMap('media.cache_prune', {
    'maxBytes': maxBytes,
    if (cacheDir != null && cacheDir.isNotEmpty) 'cacheDir': cacheDir,
  });

  Future<Map<String, Object?>> raceImageHostsRust({String? sampleUrl}) =>
      _invokeDataMap('network.race_image_hosts', {
        if (sampleUrl != null && sampleUrl.isNotEmpty) 'sampleUrl': sampleUrl,
      });

  Future<Map<String, Object?>> getImageHostStatsRust() =>
      _invokeDataMap('network.image_host_stats');

  Future<Map<String, Object?>> runLayeredConnectivityProbeRust({
    bool includeImageRace = false,
    bool? bypassProxy,
  }) => _invokeDataMap('network.layered_probe', {
    'includeImageRace': includeImageRace,
    if (bypassProxy != null) 'bypassProxy': bypassProxy,
  });

  /// 通知 Rust 引擎系统网络已切换（Wi-Fi ↔ 蜂窝 / VPN 开关），
  /// 清空 DoH/ECH 缓存、AutoTuner 退避冷却与旧连接池。
  Future<Map<String, Object?>> notifyNetworkChangeRust() =>
      _invokeDataMap('network.on_network_change');

  /// 触发 Rust 后端自适应直连调优（并发探测各目标可用档位并更新 AutoTuner 缓存）。
  Future<Map<String, Object?>> autoTuneDirectRust({
    bool includeImageProbe = true,
    bool? bypassProxy,
  }) => _invokeDataMap('network.auto_tune', {
    'includeImageProbe': includeImageProbe,
    if (bypassProxy != null) 'bypassProxy': bypassProxy,
  });

  /// 查询 Rust AutoTuner 当前各目标最优档位、RTT 与 OriginBook 统计。
  Future<Map<String, Object?>> getTunerStatsRust() =>
      _invokeDataMap('network.tuner_stats');

  Future<Map<String, Object?>> getResponseCacheStatsRust() =>
      _invokeDataMap('cache.stats');

  Future<Map<String, Object?>> clearResponseCacheRust() =>
      _invokeDataMap('cache.clear');

  Future<Map<String, Object?>> enqueueOfflineActionRust({
    required String method,
    Map<String, Object?> params = const {},
  }) => _invokeDataMap('offline_queue.enqueue', {
    'method': method,
    'params': params,
  });

  Future<Map<String, Object?>> listOfflineActionsRust() =>
      _invokeDataMap('offline_queue.list');

  Future<Map<String, Object?>> flushOfflineActionsRust() =>
      _invokeDataMap('offline_queue.flush');

  Future<Map<String, Object?>> exportNovelTxtRust({
    required String destPath,
    required String text,
    String title = 'Novel',
    String authorName = '',
    int novelId = 0,
    List<String> tags = const [],
  }) => _invokeDataMap('novel.export_txt', {
    'destPath': destPath,
    'text': text,
    'title': title,
    'authorName': authorName,
    'novelId': novelId,
    if (tags.isNotEmpty) 'tags': tags,
  });

  Future<Map<String, Object?>> importNovelTxtRust(String sourcePath) =>
      _invokeDataMap('novel.import_txt', {'sourcePath': sourcePath});
}
