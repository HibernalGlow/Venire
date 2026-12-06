import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_booru_and_filter_dialogs.dart';
import 'ptilo_extra_dialogs.dart';
import 'ptilo_feature_dialogs.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_search_bar_and_controls.dart';
import 'ptilo_search_board_widgets.dart';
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
    if (c.searchSort != 'date_desc') count++;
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
      if (widget.controller.isLiveBackend) {
        final rustRoute = await widget.controller.client.parseSmartSearchRoute(
          q,
        );
        if (rustRoute != null && rustRoute.id.isNotEmpty) {
          final kind = switch (rustRoute.kind) {
            'artist' => PtiloSearchSmartRouteKind.artist,
            'novel' => PtiloSearchSmartRouteKind.novel,
            _ => PtiloSearchSmartRouteKind.artwork,
          };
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
    widget.controller.autocompleteSuggestions = [];
    widget.controller.setSearchQuery(q);
    widget.controller.executeRemoteSearch(refresh: true);
    setState(() {
      _isLocalTab = false;
      _showSearchResults = true;
    });
  }

  void _searchWithTerm(String term) {
    _queryController.text = term;
    _submitSearch(term);
  }

  void _openFilterSheet(BuildContext context, PtiloWorkspaceController c) {
    showPtiloSearchFilterSheet(
      context,
      widget.settingsStore ?? PtiloSettingsStore(client: c.client),
      onApply: () => _submitSearch(_queryController.text),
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
        c.setSearchQuery(val);
        c.fetchAutocomplete(val);
        setState(() {});
      },
      onClear: () {
        _queryController.clear();
        c.autocompleteSuggestions = [];
        c.setSearchQuery('');
        setState(() {});
      },
      onSubmit: () => _submitSearch(_queryController.text),
      onRemoveChip: (chip) {
        final next = chips.where((e) => e != chip).join(' ');
        _queryController.text = next;
        c.setSearchQuery(next);
        setState(() {});
      },
      onSelectAutocomplete: _searchWithTerm,
      onAppendAutocomplete: (tag) {
        final next = commitDraftIntoChips(chips, tag).join(' ');
        _queryController.text = next;
        c.autocompleteSuggestions = [];
        c.setSearchQuery(next);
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
                Row(
                  children: [
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 320),
                      child: M3EButtonGroup(
                        key: const ValueKey('ptilo_search_top_tabs'),
                        type: M3EButtonGroupType.connected,
                        size: M3EButtonSize.xs,
                        style: M3EButtonStyle.tonal,
                        selectedIndex: _isLocalTab ? 1 : 0,
                        selectionRequired: true,
                        onSelectedIndexChanged: (idx) {
                          if (idx == null) return;
                          setState(() {
                            _isLocalTab = idx == 1;
                            _isEditingBoard = false;
                          });
                        },
                        actions: const [
                          M3EButtonGroupAction(
                            icon: Icon(Icons.search_rounded, size: 16),
                            label: Text('搜索'),
                          ),
                          M3EButtonGroupAction(
                            icon: Icon(Icons.view_day_rounded, size: 16),
                            label: Text('本地'),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    if (c.loadingSearch)
                      const SizedBox(
                        width: 18,
                        height: 18,
                        child: FittedBox(
                          child: M3EProgressIndicator.circular(),
                        ),
                      ),
                    if (showResultsMode && !isExternalSource) ...[
                      const SizedBox(width: 8),
                      ActionChip(
                        key: const ValueKey('ptilo_search_back_to_board_btn'),
                        avatar: const Icon(
                          Icons.dashboard_outlined,
                          size: 15,
                        ),
                        label: const Text('小组件看板'),
                        shape: const StadiumBorder(),
                        onPressed: () =>
                            setState(() => _showSearchResults = false),
                      ),
                    ],
                  ],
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
                      Text(
                        '搜索小组件看板',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.w700),
                      ),
                      const Spacer(),
                      TextButton.icon(
                        key: const ValueKey('ptilo_search_board_edit_btn'),
                        onPressed: () =>
                            setState(() => _isEditingBoard = !_isEditingBoard),
                        icon: Icon(
                          _isEditingBoard
                              ? Icons.check_rounded
                              : Icons.dashboard_customize_outlined,
                          size: 16,
                        ),
                        label: Text(_isEditingBoard ? '完成编辑' : '自定义看板'),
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
                      c.setSearchQuery(val);
                      c.fetchAutocomplete(val);
                      setState(() {});
                    },
                    onClear: () {
                      _queryController.clear();
                      c.autocompleteSuggestions = [];
                      c.setSearchQuery('');
                      setState(() {});
                    },
                    onSubmit: () => _submitSearch(_queryController.text),
                    onRemoveChip: (chip) {
                      final next = chips.where((e) => e != chip).join(' ');
                      _queryController.text = next;
                      c.setSearchQuery(next);
                      setState(() {});
                    },
                    onSelectAutocomplete: _searchWithTerm,
                    onAppendAutocomplete: (tag) {
                      final next = commitDraftIntoChips(chips, tag).join(' ');
                      _queryController.text = next;
                      c.autocompleteSuggestions = [];
                      c.setSearchQuery(next);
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
              child: Text(
                t.ptilo.search_results_results_length(ph1: results.length),
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              horizontalPad,
              0,
              horizontalPad,
              c.searchNextCursor != null ? 0 : 96,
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
        ] else ...[
          SliverPadding(
            padding: EdgeInsets.fromLTRB(horizontalPad, 0, horizontalPad, 10),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (c.activeSearchSourceId != 'all_prisma')
                    Builder(
                      builder: (context) {
                        final activeSrc = c.sourceRegistry.byId(
                          c.activeSearchSourceId,
                        );
                        final services =
                            activeSrc?.descriptor.supportedServices ?? const [];
                        if (services.isEmpty) return const SizedBox.shrink();
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              for (final svc in services)
                                FilterChip(
                                  label: Text(svc.label),
                                  selected: c.activeCreatorService == svc,
                                  shape: const StadiumBorder(),
                                  onSelected: (_) =>
                                      c.selectCreatorService(svc),
                                ),
                            ],
                          ),
                        );
                      },
                    ),
                  if (c.activeTranslatedQuery != null) ...[
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainerHigh,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            t.ptilo
                                .dialect_translation_c_activetranslatedquery_requestpreview(
                                  ph1: c.activeTranslatedQuery!.requestPreview,
                                ),
                            style: Theme.of(context).textTheme.bodySmall
                                ?.copyWith(
                                  fontFamily: 'monospace',
                                  color: scheme.primary,
                                ),
                          ),
                          for (final note in c.activeTranslatedQuery!.notes)
                            Text(
                              '• $note',
                              style: Theme.of(context).textTheme.bodySmall
                                  ?.copyWith(color: scheme.onSurfaceVariant),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    Align(
                      alignment: Alignment.centerRight,
                      child: FilledButton.tonalIcon(
                        key: const ValueKey('ptilo_prisma_to_pool_btn'),
                        onPressed: c.createLocalPoolFromActiveSource,
                        icon: const Icon(Icons.storage_rounded, size: 16),
                        label: Text(
                          t.ptilo.one_click_save_as_a_pure_kotlin_local_tag_pool,
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                  ],
                  if (c.activeExternalError != null) ...[
                    Card(
                      color: scheme.errorContainer,
                      child: ListTile(
                        leading: Icon(
                          Icons.error_outline_rounded,
                          color: scheme.error,
                        ),
                        title: Text(c.activeExternalError!),
                        trailing: FilledButton.tonal(
                          key: const ValueKey('ptilo_external_retry_btn'),
                          onPressed: c.loadingSearch
                              ? null
                              : () => c.executeRemoteSearch(refresh: true),
                          child: Text(t.ptilo.retry),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                  ],
                  Text(
                    t.ptilo
                        .prisma_inherited_site_results_c_activeexternalworks_length(
                          ph1: c.activeExternalWorks.length,
                        ),
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(
              horizontalPad,
              0,
              horizontalPad,
              (c.activeExternalHasNextPage || c.searchNextCursor != null)
                  ? 0
                  : 96,
            ),
            sliver: SliverList.builder(
              itemCount: c.activeExternalWorks.length,
              itemBuilder: (context, index) {
                final work = c.activeExternalWorks[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: Color(work.accentTopHex),
                      child: Text(
                        work.sourceDisplayName.substring(0, 1),
                        style: const TextStyle(color: Colors.white),
                      ),
                    ),
                    title: Text(
                      c.translationEnabled && work.translatedTitle != null
                          ? work.translatedTitle!
                          : work.title,
                    ),
                    subtitle: Text(
                      '${work.sourceDisplayName} · ${work.artistName} · ${work.kind.label}'
                      '${work.attachments.isNotEmpty ? ' · ${work.attachments.length} 附件' : ''}'
                      '${work.chapters.isNotEmpty ? t.ptilo.work_chapters_length_chapters(ph1: work.chapters.length) : ''}',
                    ),
                    trailing: Text('${work.score} ★'),
                    onTap: () =>
                        widget.onOpenDetail(c.externalWorkToArtworkItem(work)),
                  ),
                );
              },
            ),
          ),
          if (c.activeExternalHasNextPage)
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                horizontalPad,
                12,
                horizontalPad,
                c.searchNextCursor != null ? 0 : 96,
              ),
              sliver: SliverToBoxAdapter(
                child: Center(
                  child: FilledButton.tonal(
                    key: const ValueKey('ptilo_external_load_more_btn'),
                    onPressed: c.loadingSearch
                        ? null
                        : () => c.executeRemoteSearch(refresh: false),
                    child: Text(t.ptilo.load_more_illustrations),
                  ),
                ),
              ),
            ),
        ],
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
