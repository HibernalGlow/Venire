import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_booru_and_filter_dialogs.dart';
import 'ptilo_extra_dialogs.dart';
import 'ptilo_extra_pages_and_panes.dart';
import 'ptilo_feature_dialogs.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_search_bar_and_controls.dart';
import 'ptilo_search_board_widgets.dart';
import 'ptilo_search_external_slivers.dart';
import 'ptilo_search_local_and_trending_widgets.dart';
import 'ptilo_search_smart_router.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版 `PtiloSearchPage.kt`（顶部「搜索 / 本地」连接式胶囊 Tab + 图源作用域条 +
/// 5 枚小组件看板 + 6 模式单行 Pill 搜索条 + 结果瀑布流 / Prisma 多源继承 + 本地标签池）。
class PtiloSearchView extends StatefulWidget {
  const PtiloSearchView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onOpenArtist,
    this.settingsStore,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName)? onOpenArtist;
  final PtiloSettingsStore? settingsStore;

  @override
  State<PtiloSearchView> createState() => _PtiloSearchViewState();
}

class _PtiloSearchViewState extends State<PtiloSearchView> {
  late final TextEditingController _queryController;
  final TextEditingController _poolSeedController = TextEditingController();

  bool _isLocalTab = false;
  bool _showSearchResults = false;
  bool _isEditingBoard = false;
  int _searchMode = 0; // 0: 插画, 1: 画师, 2: 小说
  int _booruFeedMode = 0; // 0: 最新, 1: 今日热门, 2: 本周热门, 3: 本月热门
  PtiloSearchType _searchType = PtiloSearchType.smart;

  @override
  void initState() {
    super.initState();
    _queryController = TextEditingController(
      text: widget.controller.searchQuery,
    );
    _showSearchResults = widget.controller.searchQuery.trim().isNotEmpty;
  }

  @override
  void didUpdateWidget(covariant PtiloSearchView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.controller.searchQuery != _queryController.text &&
        widget.controller.searchQuery.isNotEmpty) {
      _queryController.text = widget.controller.searchQuery;
      _showSearchResults = true;
    }
  }

  @override
  void dispose() {
    _queryController.dispose();
    _poolSeedController.dispose();
    super.dispose();
  }

  int _activeFilterCount(PtiloWorkspaceController c) {
    var count = 0;
    if (c.searchHideAi) count++;
    if (c.searchHideR18) count++;
    if (c.searchSort != 'popular_desc') count++;
    return count;
  }

  void _openSmartTarget(PtiloSearchSmartRouteKind kind, String id) {
    final c = widget.controller;
    switch (kind) {
      case PtiloSearchSmartRouteKind.artist:
        if (widget.onOpenArtist != null) {
          widget.onOpenArtist!('artist:$id', 'UID $id');
        } else {
          c.openArtistBubble('artist:$id', 'UID $id');
        }
      case PtiloSearchSmartRouteKind.artwork:
        final existing = c.knownArtworksPool
            .cast<PtiloArtworkItem?>()
            .firstWhere((a) => a?.id == id, orElse: () => null);
        widget.onOpenDetail(
          existing ??
              PtiloArtworkItem(
                id: id,
                title: 'Pixiv #$id',
                translatedTitle: 'Pixiv #$id',
                artistId: '0',
                artistName: 'Pixiv',
                translatedArtistName: 'Pixiv',
                artistStatus: const ArtistStatusSnapshot(
                  state: ArtistRelationshipState.neutral,
                ),
                width: 900,
                height: 1200,
                pageCount: 1,
                bookmarkCount: 0,
                tags: const [],
                topColor: const Color(0xFF3A4A3A),
                bottomColor: const Color(0xFF1F2B20),
              ),
        );
      case PtiloSearchSmartRouteKind.novel:
        c.loadNovelContent('novel:$id');
      case PtiloSearchSmartRouteKind.novelSeries:
        _searchWithTerm('series:$id');
      case PtiloSearchSmartRouteKind.pixivision:
        _searchWithTerm('pixivision:$id');
      case PtiloSearchSmartRouteKind.tag:
        _searchWithTerm(id);
      case PtiloSearchSmartRouteKind.externalUrl:
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('外部链接：$id')),
        );
    }
  }

  Future<void> _submitSearch(String raw) async {
    final q = raw.trim();
    if (_searchType == PtiloSearchType.illustId) {
      final digits = RegExp(r'(\d+)').firstMatch(q)?.group(1);
      if (digits != null) {
        _openSmartTarget(PtiloSearchSmartRouteKind.artwork, digits);
        return;
      }
    } else if (_searchType == PtiloSearchType.artistId) {
      final digits = RegExp(r'(\d+)').firstMatch(q)?.group(1);
      if (digits != null) {
        _openSmartTarget(PtiloSearchSmartRouteKind.artist, digits);
        return;
      }
    } else if (_searchType == PtiloSearchType.novelId) {
      final digits = RegExp(r'(\d+)').firstMatch(q)?.group(1);
      if (digits != null) {
        _openSmartTarget(PtiloSearchSmartRouteKind.novel, digits);
        return;
      }
    } else if (_searchType == PtiloSearchType.smart ||
        _searchType == PtiloSearchType.urlJump) {
      PtiloSearchSmartRoute? route;
      final rustRoute = await widget.controller.client.parseSmartSearchRoute(q);
      if (rustRoute != null && rustRoute.id.isNotEmpty) {
        final kind = switch (rustRoute.kind) {
          'artwork' => PtiloSearchSmartRouteKind.artwork,
          'artist' => PtiloSearchSmartRouteKind.artist,
          'novel' => PtiloSearchSmartRouteKind.novel,
          'novel_series' => PtiloSearchSmartRouteKind.novelSeries,
          'pixivision' => PtiloSearchSmartRouteKind.pixivision,
          'tag' => PtiloSearchSmartRouteKind.tag,
          'external_url' => PtiloSearchSmartRouteKind.externalUrl,
          _ => null,
        };
        if (kind != null) {
          route = PtiloSearchSmartRoute(kind: kind, id: rustRoute.id);
        }
      }
      route ??= PtiloSearchSmartRoute.parse(q);
      if (route != null) {
        if (!mounted) return;
        _openSmartTarget(route.kind, route.id);
        return;
      }
    }

    if (!mounted) return;
    final normalizedQuery = q.replaceFirst(RegExp(r'^#+'), '').trim();
    final effectiveQuery = normalizedQuery.isEmpty ? q : normalizedQuery;
    widget.controller.autocompleteSuggestions = [];
    widget.controller.setSearchQuery(
      effectiveQuery,
      triggerExternal: false,
    );
    widget.controller.executeRemoteSearch(refresh: true);
    setState(() {
      _isLocalTab = false;
      _showSearchResults = true;
    });
  }

  void _searchWithTerm(String term) {
    final clean = term.trim().replaceFirst(RegExp(r'^#+'), '').trim();
    final effective = clean.isEmpty ? term.trim() : clean;
    _queryController.text = effective;
    _submitSearch(effective);
  }

  void _openFilterSheet(BuildContext context, PtiloWorkspaceController c) {
    final store = widget.settingsStore ?? PtiloSettingsStore(client: c.client);
    showPtiloSearchFilterSheet(
      context,
      store,
      query: _queryController.text.trim().isNotEmpty
          ? _queryController.text.trim()
          : c.searchQuery,
      onApply: () {
        final rawSort = store.stringValue('search.sort', c.searchSort);
        final mappedSort = switch (rawSort) {
          'popular_male' => 'popular_male_desc',
          'popular_female' => 'popular_female_desc',
          'preview' => 'popular_preview',
          _ => rawSort,
        };
        final aiMode = store.stringValue('search.aiMode', 'ALL');
        final r18Mode = store.stringValue('search.r18Mode', 'ALL');
        final workType = store.stringValue('search.workType', 'illust_ugoira');
        final mediaLens = switch (workType) {
          'illust' => PtiloMediaLens.illust,
          'ugoira' => PtiloMediaLens.ugoira,
          'manga' => PtiloMediaLens.manga,
          _ => PtiloMediaLens.all,
        };
        c.searchSort = mappedSort;
        c.searchHideAi = aiMode == 'EXCLUDE_AI';
        c.searchHideR18 = r18Mode == 'SAFE';
        c.searchMediaType = mediaLens;
        _submitSearch(_queryController.text);
      },
    );
  }

  void _openVisibilityDialog(BuildContext context, PtiloWorkspaceController c) {
    final store = widget.settingsStore ?? PtiloSettingsStore(client: c.client);
    showSearchProviderVisibilityDialog(context, store, [
      'pixiv',
      'all_prisma',
      for (final s in c.inheritedExternalSources) s.descriptor.id,
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final width = MediaQuery.sizeOf(context).width;
    final isCompact = width < 600;
    final horizontalPad = isCompact ? 12.0 : (width < 1000 ? 18.0 : 24.0);
    final isExternalSource = c.activeSearchSourceId != 'pixiv';
    final showResultsMode =
        !_isLocalTab && (_showSearchResults || isExternalSource);
    final activeFilters = _activeFilterCount(c);
    final chips = chipsFromSearchQuery(_queryController.text);
    final smartSuggestions = resolvePtiloSmartSuggestions(
      _queryController.text,
    );
    final canSavePreset =
        _searchMode == 0 &&
        _searchType.supportsTagChips &&
        (_queryController.text.trim().isNotEmpty ||
            c.searchQuery.trim().isNotEmpty);
    final results = c.searchResultArtworks;

    Widget buildSearchBarWidget({Widget? trailingAccessory}) => PtiloSearchBar(
      controller: c,
      queryTextController: _queryController,
      searchType: _searchType,
      searchMode: _searchMode,
      isCompact: isCompact,
      isLoading: c.loadingSearch,
      chips: chips,
      smartSuggestions: smartSuggestions,
      onSearchTypeChange: (next) => setState(() => _searchType = next),
      onDraftChanged: (val) {
        c.setSearchDraft(val);
        c.fetchAutocomplete(val);
        setState(() {});
      },
      onClear: () {
        _queryController.clear();
        c.autocompleteSuggestions = [];
        c.setSearchDraft('');
        setState(() {});
      },
      onSubmit: () => _submitSearch(_queryController.text),
      onRemoveChip: (chip) {
        final next = chips.where((e) => e != chip).join(' ');
        _queryController.text = next;
        c.setSearchDraft(next);
        setState(() {});
      },
      onSelectAutocomplete: _searchWithTerm,
      onAppendAutocomplete: (tag) {
        final next = commitDraftIntoChips(chips, tag).join(' ');
        _queryController.text = next;
        c.autocompleteSuggestions = [];
        c.setSearchDraft(next);
        setState(() {});
      },
      onSelectSmartSuggestion: (suggestion) {
        switch (suggestion.kind) {
          case PtiloSmartSuggestionKind.artwork:
            _openSmartTarget(
              PtiloSearchSmartRouteKind.artwork,
              suggestion.value,
            );
          case PtiloSmartSuggestionKind.artist:
            _openSmartTarget(
              PtiloSearchSmartRouteKind.artist,
              suggestion.value,
            );
          case PtiloSmartSuggestionKind.novel:
            _openSmartTarget(PtiloSearchSmartRouteKind.novel, suggestion.value);
          case PtiloSmartSuggestionKind.keyword:
            _searchWithTerm(suggestion.value);
        }
      },
      onSavePreset: canSavePreset
          ? () => showSaveOrUpdatePresetDialog(
              context,
              controller: c,
              currentQuery: _queryController.text.trim().isNotEmpty
                  ? _queryController.text.trim()
                  : c.searchQuery,
            )
          : null,
      trailingAccessory: trailingAccessory,
    );

    return CustomScrollView(
      key: const ValueKey('ptilo_search_page'),
      slivers: [
        SliverPadding(
          padding: EdgeInsets.fromLTRB(
            horizontalPad,
            isCompact ? 10 : 16,
            horizontalPad,
            10,
          ),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Builder(
                  builder: (context) {
                    final topTabs = ptiloConnectedTabScope(
                      context,
                      child: M3EButtonGroup(
                        key: const ValueKey('ptilo_search_top_tabs'),
                        type: M3EButtonGroupType.connected,
                        size: ptiloConnectedTabSize,
                        style: M3EButtonStyle.tonal,
                        selectedIndex: _isLocalTab ? 1 : 0,
                        selectionRequired: true,
                        onSelectedIndexChanged: (idx) {
                          if (idx == null) return;
                          final toLocal = idx == 1;
                          setState(() {
                            _isLocalTab = toLocal;
                            _isEditingBoard = false;
                          });
                          if (toLocal && c.searchPresets.isNotEmpty) {
                            final targetId =
                                c.activeSearchPresetId ??
                                c.searchPresets.first.id;
                            c.loadLocalRankingForPreset(targetId);
                          }
                        },
                        actions: const [
                          M3EButtonGroupAction(
                            icon: Icon(Icons.search_rounded, size: 18),
                            label: Text('搜索'),
                          ),
                          M3EButtonGroupAction(
                            icon: Icon(Icons.view_day_rounded, size: 18),
                            label: Text('本地'),
                          ),
                        ],
                      ),
                    );
                    return Row(
                      children: [
                        if (isCompact && !showResultsMode)
                          Expanded(child: topTabs)
                        else ...[
                          Flexible(
                            child: ConstrainedBox(
                              constraints: BoxConstraints(
                                maxWidth:
                                    isCompact &&
                                        showResultsMode &&
                                        !isExternalSource
                                    ? 226
                                    : 320,
                              ),
                              child: topTabs,
                            ),
                          ),
                          const Spacer(),
                        ],
                        if (c.loadingSearch) ...[
                          if (isCompact && !showResultsMode)
                            const SizedBox(width: 8),
                          const SizedBox(
                            width: 18,
                            height: 18,
                            child: FittedBox(
                              child: M3EProgressIndicator.circular(),
                            ),
                          ),
                        ],
                        if (showResultsMode && !isExternalSource) ...[
                          const SizedBox(width: 8),
                          ActionChip(
                            key: const ValueKey(
                              'ptilo_search_back_to_board_btn',
                            ),
                            avatar: const Icon(
                              Icons.dashboard_outlined,
                              size: 15,
                            ),
                            label: const Text('小组件看板'),
                            visualDensity: isCompact
                                ? VisualDensity.compact
                                : VisualDensity.standard,
                            shape: const StadiumBorder(),
                            onPressed: () =>
                                setState(() => _showSearchResults = false),
                          ),
                        ],
                      ],
                    );
                  },
                ),
                if (!_isLocalTab) ...[
                  const SizedBox(height: 10),
                  PtiloSearchSourceScopeStrip(
                    controller: c,
                    onOpenLocalPools: () =>
                        showSharedLocalCollectionPoolSheet(context, c),
                    onOpenVisibilitySettings: () =>
                        _openVisibilityDialog(context, c),
                    onOpenTagWorkspace: () => showPtiloTagWorkspaceDialog(
                      context,
                      c,
                      onSearchTag: _searchWithTerm,
                    ),
                    onOpenSubscriptions: () =>
                        showPtiloSubscriptionCenterDialog(context, c),
                  ),
                ],
                if (showResultsMode) ...[
                  const SizedBox(height: 10),
                  if (isCompact) ...[
                    buildSearchBarWidget(),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: PtiloSearchModeTabs(
                            selectedMode: _searchMode,
                            onSelectMode: (m) =>
                                setState(() => _searchMode = m),
                          ),
                        ),
                        if (_searchMode == 0) ...[
                          const SizedBox(width: 8),
                          FilledButton.tonalIcon(
                            key: const ValueKey(
                              'ptilo_search_filter_sheet_btn',
                            ),
                            onPressed: () => _openFilterSheet(context, c),
                            icon: const Icon(Icons.tune_rounded, size: 15),
                            label: Text(
                              activeFilters > 0
                                  ? '筛选 ($activeFilters)'
                                  : '筛选',
                            ),
                          ),
                        ],
                      ],
                    ),
                  ] else ...[
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        PtiloSearchModeTabs(
                          selectedMode: _searchMode,
                          onSelectMode: (m) => setState(() => _searchMode = m),
                        ),
                        const SizedBox(width: 10),
                        Expanded(child: buildSearchBarWidget()),
                        if (_searchMode == 0 && !isExternalSource) ...[
                          const SizedBox(width: 10),
                          SizedBox(
                            height: 44,
                            child: FilledButton.tonalIcon(
                              key: const ValueKey(
                                'ptilo_search_filter_sheet_btn',
                              ),
                              onPressed: () => _openFilterSheet(context, c),
                              style: FilledButton.styleFrom(
                                shape: const StadiumBorder(),
                                backgroundColor: activeFilters > 0
                                    ? scheme.primaryContainer
                                    : null,
                                foregroundColor: activeFilters > 0
                                    ? scheme.onPrimaryContainer
                                    : null,
                              ),
                              icon: const Icon(Icons.tune_rounded, size: 16),
                              label: Text(
                                activeFilters > 0
                                    ? '全部筛选 ($activeFilters)'
                                    : '全部筛选',
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                  if (!isExternalSource &&
                      _searchMode == 0 &&
                      activeFilters > 0) ...[
                    const SizedBox(height: 8),
                    PtiloActiveFilterChipsBar(
                      controller: c,
                      onOpenFilter: () => _openFilterSheet(context, c),
                    ),
                  ],
                ],
              ],
            ),
          ),
        ),
        if (_isLocalTab)
          SliverPadding(
            padding: EdgeInsets.fromLTRB(horizontalPad, 0, horizontalPad, 96),
            sliver: SliverToBoxAdapter(
              child: PtiloSearchLocalTabContent(
                controller: c,
                poolSeedController: _poolSeedController,
                onGoToSearch: () => setState(() => _isLocalTab = false),
                onOpenDetail: widget.onOpenDetail,
                onOpenArtist: widget.onOpenArtist,
                onApplyPreset: (preset) {
                  c.applySearchPreset(preset);
                  _queryController.text = preset.query;
                  setState(() {
                    _isLocalTab = false;
                    _showSearchResults = true;
                  });
                },
              ),
            ),
          )
        else if (!showResultsMode)
          SliverPadding(
            padding: EdgeInsets.fromLTRB(horizontalPad, 0, horizontalPad, 96),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 4,
                        height: 16,
                        decoration: BoxDecoration(
                          color: scheme.primary,
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '搜索小组件看板',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      const Spacer(),
                      M3EButton.tonal(
                        key: const ValueKey('ptilo_search_board_edit_btn'),
                        size: ptiloConnectedTabSize,
                        decoration: ptiloConnectedTabDecoration(context),
                        onPressed: () =>
                            setState(() => _isEditingBoard = !_isEditingBoard),
                        icon: Icon(
                          _isEditingBoard
                              ? Icons.check_rounded
                              : Icons.dashboard_customize_outlined,
                          size: 18,
                        ),
                        label: Text(_isEditingBoard ? '完成编辑' : '定制布局'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  PtiloSearchBarWidgetCard(
                    controller: c,
                    queryTextController: _queryController,
                    searchType: _searchType,
                    searchMode: _searchMode,
                    isCompact: isCompact,
                    chips: chips,
                    smartSuggestions: smartSuggestions,
                    activeFilterCount: activeFilters,
                    onSearchTypeChange: (next) =>
                        setState(() => _searchType = next),
                    onSearchModeChange: (m) => setState(() => _searchMode = m),
                    onDraftChanged: (val) {
                      c.setSearchDraft(val);
                      c.fetchAutocomplete(val);
                      setState(() {});
                    },
                    onClear: () {
                      _queryController.clear();
                      c.autocompleteSuggestions = [];
                      c.setSearchDraft('');
                      setState(() {});
                    },
                    onSubmit: () => _submitSearch(_queryController.text),
                    onRemoveChip: (chip) {
                      final next = chips.where((e) => e != chip).join(' ');
                      _queryController.text = next;
                      c.setSearchDraft(next);
                      setState(() {});
                    },
                    onSelectAutocomplete: _searchWithTerm,
                    onAppendAutocomplete: (tag) {
                      final next = commitDraftIntoChips(chips, tag).join(' ');
                      _queryController.text = next;
                      c.autocompleteSuggestions = [];
                      c.setSearchDraft(next);
                      setState(() {});
                    },
                    onSelectSmartSuggestion: (suggestion) {
                      switch (suggestion.kind) {
                        case PtiloSmartSuggestionKind.artwork:
                          _openSmartTarget(
                            PtiloSearchSmartRouteKind.artwork,
                            suggestion.value,
                          );
                        case PtiloSmartSuggestionKind.artist:
                          _openSmartTarget(
                            PtiloSearchSmartRouteKind.artist,
                            suggestion.value,
                          );
                        case PtiloSmartSuggestionKind.novel:
                          _openSmartTarget(
                            PtiloSearchSmartRouteKind.novel,
                            suggestion.value,
                          );
                        case PtiloSmartSuggestionKind.keyword:
                          _searchWithTerm(suggestion.value);
                      }
                    },
                    onOpenFilter: () => _openFilterSheet(context, c),
                    onSavePreset: canSavePreset
                        ? () => showSaveOrUpdatePresetDialog(
                            context,
                            controller: c,
                            currentQuery:
                                _queryController.text.trim().isNotEmpty
                                ? _queryController.text.trim()
                                : c.searchQuery,
                          )
                        : null,
                    isEditing: _isEditingBoard,
                  ),
                  const SizedBox(height: 12),
                  if (isCompact) ...[
                    PtiloSearchPresetWidgetCard(
                      controller: c,
                      isCompact: true,
                      canOverwrite: canSavePreset,
                      onApplyPreset: (preset) {
                        c.applySearchPreset(preset);
                        _queryController.text = preset.query;
                        setState(() => _showSearchResults = true);
                      },
                      isEditing: _isEditingBoard,
                    ),
                    const SizedBox(height: 12),
                    PtiloSearchHistoryWidgetCard(
                      controller: c,
                      isCompact: true,
                      onSearchTerm: _searchWithTerm,
                      onOpenVisibilitySettings: () =>
                          _openVisibilityDialog(context, c),
                      isEditing: _isEditingBoard,
                    ),
                  ] else
                    IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Expanded(
                            child: PtiloSearchPresetWidgetCard(
                              controller: c,
                              isCompact: false,
                              canOverwrite: canSavePreset,
                              onApplyPreset: (preset) {
                                c.applySearchPreset(preset);
                                _queryController.text = preset.query;
                                setState(() => _showSearchResults = true);
                              },
                              isEditing: _isEditingBoard,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: PtiloSearchHistoryWidgetCard(
                              controller: c,
                              isCompact: false,
                              onSearchTerm: _searchWithTerm,
                              onOpenVisibilitySettings: () =>
                                  _openVisibilityDialog(context, c),
                              isEditing: _isEditingBoard,
                            ),
                          ),
                        ],
                      ),
                    ),
                  const SizedBox(height: 10),
                  PtiloSearchFavoriteTagsWidgetCard(
                    tags: c.favoriteTags.toList(growable: false),
                    onSearchTag: _searchWithTerm,
                    isEditing: _isEditingBoard,
                  ),
                  const SizedBox(height: 10),
                  PtiloSearchTrendingTagsWidgetCard(
                    controller: c,
                    isCompact: isCompact,
                    onSearchTag: _searchWithTerm,
                    isEditing: _isEditingBoard,
                  ),
                ],
              ),
            ),
          )
        else if (!isExternalSource) ...[
          SliverPadding(
            padding: EdgeInsets.fromLTRB(horizontalPad, 0, horizontalPad, 10),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (c.lastSearchError != null) ...[
                    Card(
                      key: const ValueKey('ptilo_pixiv_search_error_card'),
                      color: scheme.errorContainer,
                      child: ListTile(
                        leading: Icon(
                          Icons.error_outline_rounded,
                          color: scheme.error,
                        ),
                        title: Text(
                          c.lastSearchError!,
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                        ),
                        trailing: FilledButton.tonal(
                          key: const ValueKey('ptilo_pixiv_search_retry_btn'),
                          onPressed: c.loadingSearch
                              ? null
                              : () => c.executeRemoteSearch(refresh: true),
                          child: Text(t.ptilo.retry),
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                  ],
                  Text(
                    t.ptilo.search_results_results_length(ph1: results.length),
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (_searchMode == 1)
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                horizontalPad,
                0,
                horizontalPad,
                96,
              ),
              sliver: PtiloSearchArtistResultsSliver(
                artworks: results,
                client: c.client,
                onOpenArtist: (id, name) {
                  if (widget.onOpenArtist != null) {
                    widget.onOpenArtist!(id, name);
                  } else {
                    c.openArtistBubble(id, name);
                  }
                },
              ),
            )
          else if (_searchMode == 2)
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                horizontalPad,
                0,
                horizontalPad,
                96,
              ),
              sliver: SliverToBoxAdapter(
                child: PtiloNovelRecommendationCardStream(
                  controller: c,
                  onOpenDetail: widget.onOpenDetail,
                  onOpenTagSearch: _searchWithTerm,
                ),
              ),
            )
          else ...[
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                horizontalPad,
                0,
                horizontalPad,
                results.isEmpty && c.searchNextCursor == null ? 96 : 12,
              ),
              sliver: SliverLayoutBuilder(
                builder: (context, constraints) {
                  final cols = computeAdaptiveColumnCount(
                    viewportWidth: constraints.crossAxisExtent,
                    layoutMode: c.layoutMode,
                    densityOffset: c.densityOffset,
                  );
                  return PtiloSliverMasonryGrid<PtiloArtworkItem>(
                    items: results,
                    columnCount: cols,
                    itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
                      artwork: art,
                      client: c.client,
                      sourcePrefix: 'search',
                      bookmarkCue: c.bookmarkCue,
                      bookmarked: c.bookmarkedIds.contains(art.id),
                      isKept: c.keptIds.contains(art.numericId),
                      infoStyle: c.cardInfoStyle,
                      enableMultiCarousel: c.masonryMultiImageCarousel,
                      aspectRatio: computePtiloAspectRatio(
                        width: art.width,
                        height: art.height,
                        mode: c.cardAspectMode,
                      ),
                      favoriteTags: c.favoriteTags,
                      blockedTags: c.mutedTags.toSet(),
                      onOpenDetail: () => widget.onOpenDetail(art),
                      onToggleBookmark: () => c.toggleBookmark(art),
                      onOpenArtist: () {
                        if (widget.onOpenArtist != null) {
                          widget.onOpenArtist!(art.artistId, art.artistName);
                        } else {
                          c.openArtistBubble(art.artistId, art.artistName);
                        }
                      },
                      onQuickDownload: () => c.enqueueDownload(art),
                    ),
                  );
                },
              ),
            ),
            if (results.isNotEmpty)
              SliverPadding(
                padding: EdgeInsets.fromLTRB(
                  horizontalPad,
                  4,
                  horizontalPad,
                  c.searchNextCursor != null ? 10 : 96,
                ),
                sliver: SliverToBoxAdapter(
                  child: PtiloSearchMatchedArtistsStrip(
                    artworks: results,
                    onOpenArtist: (id, name) {
                      if (widget.onOpenArtist != null) {
                        widget.onOpenArtist!(id, name);
                      } else {
                        c.openArtistBubble(id, name);
                      }
                    },
                  ),
                ),
              ),
          ],
        ] else
          ...buildPtiloSearchExternalSlivers(
            context: context,
            controller: c,
            horizontalPad: horizontalPad,
            booruFeedMode: _booruFeedMode,
            onSelectBooruFeedMode: (m) {
              setState(() => _booruFeedMode = m);
              c.executeRemoteSearch(refresh: true);
            },
            onOpenDetail: widget.onOpenDetail,
            onOpenArtist: widget.onOpenArtist,
          ),
        if (showResultsMode && !isExternalSource && c.searchNextCursor != null)
          SliverPadding(
            padding: EdgeInsets.fromLTRB(horizontalPad, 16, horizontalPad, 96),
            sliver: SliverToBoxAdapter(
              child: Center(
                child: FilledButton.tonal(
                  onPressed: c.loadingSearch
                      ? null
                      : () => c.executeRemoteSearch(refresh: false),
                  child: const Text('加载更多搜索结果'),
                ),
              ),
            ),
          ),
      ],
    );
  }
}
