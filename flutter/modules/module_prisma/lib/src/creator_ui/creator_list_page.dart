import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'creator_catalog_refreshable.dart';
import 'creator_list_work_search.dart';

/// Favorite creators supplied by an embedding workspace.
abstract interface class CreatorListFavorites implements Listenable {
  List<CreatorSummary> get creators;
  Future<void> toggle(CreatorSummary creator);
}

/// Optional works section supplied by the host that owns the bookmark store.
final class CreatorListWorkFavorites {
  const CreatorListWorkFavorites({
    required this.creatorsLabel,
    required this.worksLabel,
    required this.buildWorksSliver,
  });

  final String creatorsLabel;
  final String worksLabel;
  final WidgetBuilder buildWorksSliver;
}

/// 创作者列表页（目录 / 收藏），对齐 Venire 顶部可自定义工作区与 M3E / EnergyUI 设计语言。
///
/// 只依赖 [CreatorCatalogCapability]（以及可选的 [CreatorWorkSearchCapability]）
/// 与 `venire_design_system` 公共组件，不依赖 Prisma 原生 UI、Riverpod 或 GoRouter。
class CreatorListPage extends StatefulWidget {
  /// 相对时间（"N 天前"）使用的时钟；测试中固定以保证 golden 稳定。
  @visibleForTesting
  static DateTime Function() clock = DateTime.now;

  const CreatorListPage({
    super.key,
    required this.catalog,
    required this.onOpenCreator,
    this.onOpenWork,
    this.title = '创作者',
    this.onOpenAccounts,
    this.onBack,
    this.backTooltip,
    this.hostFavorites,
    this.hostWorkFavorites,
    this.initialWorkspaceConfig,
    this.persistWorkspaceConfig = true,
    this.services = const [
      CreatorArchiveService.all,
      CreatorArchiveService.patreon,
      CreatorArchiveService.fanbox,
      CreatorArchiveService.fantia,
      CreatorArchiveService.gumroad,
      CreatorArchiveService.subscribestar,
      CreatorArchiveService.discord,
    ],
  });

  final CreatorCatalogCapability catalog;
  final void Function(BuildContext context, CreatorSummary creator)
  onOpenCreator;

  /// 打开搜索到的作品；为空时不展示「相关作品」区块。
  final void Function(BuildContext context, MediaWork work, List<MediaWork> all)?
  onOpenWork;
  final String title;
  final VoidCallback? onOpenAccounts;
  final VoidCallback? onBack;
  final String? backTooltip;
  final CreatorListFavorites? hostFavorites;
  final CreatorListWorkFavorites? hostWorkFavorites;
  final VenireTopWorkspaceConfig? initialWorkspaceConfig;
  final bool persistWorkspaceConfig;
  final List<CreatorArchiveService> services;

  @override
  State<CreatorListPage> createState() => _CreatorListPageState();
}

enum _ListTab { catalog, favorites }

enum _FavoriteKind { creators, works }

class _CreatorListPageState extends State<CreatorListPage> {
  _FavoriteKind _favoriteKind = _FavoriteKind.creators;
  static const String _workspacePrefsKey = 'prisma.creator_list.top_workspace_v1';

  final _searchController = TextEditingController();
  final _scrollController = ScrollController();

  _ListTab _tab = _ListTab.catalog;
  CreatorQuery _query = const CreatorQuery();
  late VenireTopWorkspaceConfig _workspaceConfig;
  bool _showFilters = true;
  bool _showRecommendedSection = true;

  final List<CreatorSummary> _items = [];
  final Map<CreatorRef, CreatorSummary> _known = {};
  bool _loading = false;
  bool _hasMore = true;
  Object? _error;

  static const int _worksPageSize = 24;
  final List<MediaWork> _works = [];
  bool _worksLoading = false;
  bool _worksHasMore = false;
  Object? _worksError;
  int _worksPage = 1;
  int _worksGeneration = 0;

  /// 目录实现了作品搜索且宿主能打开作品时，搜索才同时覆盖作品。
  bool get _worksSearchEnabled =>
      widget.onOpenWork != null &&
      widget.catalog is CreatorWorkSearchCapability;

  List<CreatorSummary> _recommended = const [];
  bool _recommendedLoading = false;

  Set<CreatorRef> _favorites = const {};
  StreamSubscription<Set<CreatorRef>>? _favSub;
  int _generation = 0;
  Timer? _searchDebounce;
  StreamSubscription<void>? _refreshSub;

  /// 后台刷新完成：不清空列表、不显示 loading，直接替换首页数据。
  /// 用户已翻到第二页之后则不动列表，避免滚动位置跳变。
  Future<void> _silentRefresh() async {
    unawaited(_loadRecommended());
    if (_tab != _ListTab.catalog || _loading) return;
    if (_query.page > 2) return;
    final gen = ++_generation;
    try {
      final page = await widget.catalog.listCreators(
        query: _query.copyWith(page: 1),
      );
      if (!mounted || gen != _generation) return;
      _remember(page.items);
      setState(() {
        _items
          ..clear()
          ..addAll(page.items);
        _hasMore = page.hasMore;
        _error = null;
        _query = _query.copyWith(page: 2);
      });
    } catch (_) {
      // 静默刷新失败时保留旧数据。
    }
  }

  /// 输入防抖：停止输入 300ms 后自动搜索；文本与当前查询一致时不重复请求。
  void _onSearchTextChanged() {
    final text = _searchController.text.trim();
    if (text == _query.query) {
      _searchDebounce?.cancel();
      return;
    }
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 300), () {
      if (mounted) _submitSearch();
    });
  }

  @override
  void initState() {
    super.initState();
    _workspaceConfig =
        widget.initialWorkspaceConfig ?? VenireTopWorkspaceConfig.defaults;
    if (widget.persistWorkspaceConfig &&
        widget.initialWorkspaceConfig == null) {
      unawaited(_loadWorkspaceConfig());
    }
    _scrollController.addListener(_onScroll);
    _searchController.addListener(_onSearchTextChanged);
    final catalog = widget.catalog;
    if (catalog is CreatorCatalogRefreshable) {
      _refreshSub = (catalog as CreatorCatalogRefreshable).catalogRefreshed
          .listen((_) {
            if (mounted) unawaited(_silentRefresh());
          });
    }
    final hostFavorites = widget.hostFavorites;
    if (hostFavorites != null) {
      _readHostFavorites();
      hostFavorites.addListener(_onHostFavoritesChanged);
    } else {
      _favSub = widget.catalog.watchFavorites().listen((next) {
        if (mounted) setState(() => _favorites = next);
      });
    }
    _loadRecommended();
    _reload();
  }

  @override
  void dispose() {
    widget.hostFavorites?.removeListener(_onHostFavoritesChanged);
    _favSub?.cancel();
    _searchDebounce?.cancel();
    _refreshSub?.cancel();
    _searchController.removeListener(_onSearchTextChanged);
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  final Map<CreatorRef, CreatorSummary> _hostSummaries = {};

  void _readHostFavorites() {
    _hostSummaries
      ..clear()
      ..addEntries(
        widget.hostFavorites!.creators.map((c) => MapEntry(c.ref, c)),
      );
    _favorites = _hostSummaries.keys.toSet();
  }

  void _onHostFavoritesChanged() => setState(_readHostFavorites);

  Future<void> _loadWorkspaceConfig() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_workspacePrefsKey);
      if (raw == null || !mounted) return;
      setState(() {
        _workspaceConfig = VenireTopWorkspaceConfig.tryParseJsonString(raw);
      });
    } catch (_) {}
  }

  Future<void> _saveWorkspaceConfig(VenireTopWorkspaceConfig next) async {
    setState(() => _workspaceConfig = next);
    if (!widget.persistWorkspaceConfig) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_workspacePrefsKey, next.toJsonString());
    } catch (_) {}
  }

  void _remember(Iterable<CreatorSummary> list) {
    for (final c in list) {
      _known[c.ref] = c;
    }
  }

  Future<void> _loadRecommended() async {
    setState(() => _recommendedLoading = true);
    try {
      final list = await widget.catalog.recommendedCreators();
      if (!mounted) return;
      _remember(list);
      setState(() => _recommended = list);
    } catch (_) {
      // 推荐失败不阻塞目录。
    } finally {
      if (mounted) setState(() => _recommendedLoading = false);
    }
  }

  Future<void> _reload() async {
    _generation++;
    if (_query.query.trim().isEmpty) {
      // 清空搜索词时同时收起作品结果，避免残留上一次查询。
      _worksGeneration++;
      _works.clear();
      _worksHasMore = false;
      _worksError = null;
    }
    setState(() {
      _items.clear();
      _hasMore = true;
      _error = null;
      _query = _query.copyWith(page: 1);
    });
    await _loadMore();
  }

  Future<void> _loadMore() async {
    if (_loading || !_hasMore) return;
    final gen = _generation;
    setState(() => _loading = true);
    try {
      final page = await widget.catalog.listCreators(query: _query);
      if (!mounted || gen != _generation) return;
      _remember(page.items);
      setState(() {
        _items.addAll(page.items);
        _hasMore = page.hasMore;
        _query = _query.copyWith(page: _query.page + 1);
      });
    } catch (e) {
      if (mounted && gen == _generation) setState(() => _error = e);
    } finally {
      if (mounted && gen == _generation) setState(() => _loading = false);
    }
  }

  void _onScroll() {
    if (_tab != _ListTab.catalog) return;
    final pos = _scrollController.position;
    // 提前约 1.5 屏预取下一页，滚到底前数据已就绪。
    final threshold = pos.viewportDimension * 1.5;
    if (pos.pixels >= pos.maxScrollExtent - threshold) _loadMore();
  }

  void _submitSearch() {
    _searchDebounce?.cancel();
    final text = _searchController.text.trim();
    if (text == _query.query && _items.isNotEmpty) {
      // 画师已加载但仍需补齐作品（例如目录刚支持作品搜索）。
      if (_worksSearchEnabled && _works.isEmpty && !_worksLoading) {
        unawaited(_reloadWorks());
      }
      return;
    }
    _query = _query.copyWith(query: text);
    _reload();
    if (_worksSearchEnabled) unawaited(_reloadWorks());
  }

  Future<void> _reloadWorks() {
    _worksGeneration++;
    _worksPage = 1;
    _worksHasMore = true;
    _works.clear();
    _worksError = null;
    if (!_worksSearchEnabled || _query.query.trim().isEmpty) {
      setState(() {});
      return Future<void>.value();
    }
    return _fetchWorks();
  }

  Future<void> _loadMoreWorks() => _fetchWorks();

  Future<void> _fetchWorks() async {
    if (!_worksSearchEnabled || _worksLoading || !_worksHasMore) return;
    final text = _query.query.trim();
    if (text.isEmpty) return;
    final gen = _worksGeneration;
    setState(() => _worksLoading = true);
    try {
      final page = await (widget.catalog as CreatorWorkSearchCapability)
          .searchWorks(
            query: text,
            service: _query.service,
            page: _worksPage,
            limit: _worksPageSize,
          );
      if (!mounted || gen != _worksGeneration) return;
      final known = {for (final w in _works) w.id};
      final fresh = page.items.where((w) => known.add(w.id)).toList();
      setState(() {
        _works.addAll(fresh);
        _worksHasMore = page.hasMore;
        _worksPage++;
      });
    } catch (e) {
      if (mounted && gen == _worksGeneration) setState(() => _worksError = e);
    } finally {
      if (mounted && gen == _worksGeneration) setState(() => _worksLoading = false);
    }
  }

  void _setService(CreatorArchiveService s) {
    if (_query.service == s) return;
    _query = _query.copyWith(service: s);
    _reload();
    if (_worksSearchEnabled) unawaited(_reloadWorks());
  }

  void _setSort(CreatorCatalogSort s) {
    if (_query.sort == s) return;
    _query = _query.copyWith(sort: s);
    _reload();
  }

  CreatorSummary _summaryFor(CreatorRef ref) =>
      _known[ref] ??
      _hostSummaries[ref] ??
      CreatorSummary(ref: ref, name: ref.creatorId);

  String get _searchHint =>
      _worksSearchEnabled ? '搜索画师 / 作品…' : '搜索画师…';

  List<VenireTopWorkspaceTabOption<_ListTab>> _buildTabOptions() => [
    VenireTopWorkspaceTabOption<_ListTab>(
      key: const ValueKey('creator_list_tab_catalog'),
      value: _ListTab.catalog,
      label: '目录',
      iconBuilder: (selected) => VenireAutoGlyphIcon.fromIconData(selected ? Icons.explore_rounded : Icons.explore_outlined, size: 16),
    ),
    VenireTopWorkspaceTabOption<_ListTab>(
      key: const ValueKey('creator_list_tab_favorites'),
      value: _ListTab.favorites,
      label: '收藏',
      badgeText: widget.hostWorkFavorites == null && _favorites.isNotEmpty
          ? '${_favorites.length}'
          : null,
      iconBuilder: (selected) => VenireAutoGlyphIcon.fromIconData(selected ? Icons.star_rounded : Icons.star_outline_rounded, size: 16),
    ),
  ];

  List<VenireTopWorkspaceActionSpec> _buildActionSpecs() => [
    VenireTopWorkspaceActionSpec(
      id: 'filters',
      key: const ValueKey('creator_list_toggle_filters_btn'),
      label: _showFilters ? '收起筛选栏' : '展开筛选栏',
      tooltip: _showFilters ? '收起筛选栏' : '展开筛选栏',
      icon: const GlyphIcon(AppGlyphs.sliders, size: 18),
      selected: _showFilters && _tab == _ListTab.catalog,
      onPressed: () => setState(() => _showFilters = !_showFilters),
    ),
    if (widget.onOpenAccounts != null)
      VenireTopWorkspaceActionSpec(
        id: 'accounts',
        key: const ValueKey('creator_list_accounts_btn'),
        label: '账号与同步',
        tooltip: '账号与同步',
        icon: const GlyphIcon(AppGlyphs.account, size: 18),
        onPressed: widget.onOpenAccounts,
      ),
    VenireTopWorkspaceActionSpec(
      id: 'refresh',
      key: const ValueKey('creator_list_refresh_btn'),
      label: '刷新',
      tooltip: '刷新',
      icon: const GlyphIcon(AppGlyphs.refresh, size: 18),
      onPressed: () {
        _loadRecommended();
        _reload();
      },
    ),
    VenireTopWorkspaceActionSpec(
      id: 'recommended',
      key: const ValueKey('creator_list_toggle_recommended_btn'),
      label: _showRecommendedSection ? '隐藏推荐画师' : '显示推荐画师',
      tooltip: _showRecommendedSection ? '隐藏推荐画师' : '显示推荐画师',
      icon: const GlyphIcon(AppGlyphs.sparkle, size: 18),
      selected: _showRecommendedSection,
      defaultPlacement: VenireTopWorkspaceItemPlacement.overflow,
      onPressed: () =>
          setState(() => _showRecommendedSection = !_showRecommendedSection),
    ),
  ];

  Future<void> _openTopWorkspaceCustomizer() async {
    final updated = await showVenireTopWorkspaceCustomizer<_ListTab>(
      context,
      title: widget.title,
      initialConfig: _workspaceConfig,
      actionSpecs: _buildActionSpecs(),
      tabs: _buildTabOptions(),
      initialSelectedTab: _tab,
      searchHint: _searchHint,
      supportsInlineSearch: true,
    );
    if (updated != null && mounted) {
      await _saveWorkspaceConfig(updated);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bottomInset = MediaQuery.viewPaddingOf(context).bottom;
    final tabs = _buildTabOptions();
    final actions = _buildActionSpecs();

    return Scaffold(
      resizeToAvoidBottomInset: false,
      backgroundColor: scheme.surface,
      body: VenireTopEdgeRefresh(
        onRefresh: () async {
          unawaited(_loadRecommended());
          await _reload();
        },
        child: CustomScrollView(
          controller: _scrollController,
          slivers: [
            SliverToBoxAdapter(
              child: VenireTopWorkspaceBar<_ListTab>(
                key: const ValueKey('creator_list_top_workspace'),
                title: widget.title,
                showBack: widget.onBack == null ? null : true,
                onBack: widget.onBack,
                backTooltip:
                    widget.backTooltip ??
                    MaterialLocalizations.of(context).backButtonTooltip,
                config: _workspaceConfig,
                actionSpecs: actions,
                tabs: tabs,
                selectedTab: _tab,
                onTabChanged: (next) => setState(() => _tab = next),
                onOpenCustomize: _openTopWorkspaceCustomizer,
                inlineSearchBuilder: _tab == _ListTab.catalog
                    ? (_) => VenireSearchField(
                        key: const ValueKey('creator_list_inline_search'),
                        controller: _searchController,
                        hintText: _searchHint,
                        compact: true,
                        onSubmit: _submitSearch,
                      )
                    : null,
              ),
            ),
            if (_tab == _ListTab.catalog &&
                (!_workspaceConfig.showInlineSearch || _showFilters))
              SliverToBoxAdapter(child: _buildFilterBar(context)),
            if (_tab == _ListTab.catalog)
              ..._buildCatalogSlivers(context)
            else
              ..._buildFavoritesTab(context),
            SliverPadding(padding: EdgeInsets.only(bottom: bottomInset + 88)),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterBar(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    Glyph sortGlyph(CreatorCatalogSort s) => switch (s) {
      CreatorCatalogSort.popularityDesc => AppGlyphs.fire,
      CreatorCatalogSort.updatedDesc => AppGlyphs.clock,
      CreatorCatalogSort.nameAsc => AppGlyphs.sortAlpha,
    };

    final sortGroup = ConnectedButtonGroup.singleSelect<CreatorCatalogSort>(
      size: ConnectedButtonSize.xs,
      height: 32,
      spacing: 2,
      selected: _query.sort,
      options: [
        for (final s in CreatorCatalogSort.values)
          ConnectedButtonOption<CreatorCatalogSort>(
            value: s,
            icon: GlyphIcon(sortGlyph(s), size: 14),
            label: Text(s.label, maxLines: 1),
          ),
      ],
      onChanged: _setSort,
    );

    final serviceStrip = SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        spacing: 6,
        children: [
          for (final s in widget.services)
            VenireAnimatedPill(
              selected: _query.service == s,
              label: s.label,
              minHeight: 32,
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 4),
              onTap: () => _setService(s),
            ),
        ],
      ),
    );

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isWide = constraints.maxWidth >= 860;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              if (!_workspaceConfig.showInlineSearch)
                VenireSearchField(
                  key: const ValueKey('creator_list_standalone_search'),
                  controller: _searchController,
                  hintText: _searchHint,
                  onSubmit: _submitSearch,
                ),
              if (_showFilters)
                if (isWide)
                  Row(
                    spacing: 10,
                    children: [
                      sortGroup,
                      Container(
                        width: 1,
                        height: 20,
                        color: scheme.outlineVariant.withValues(alpha: 0.45),
                      ),
                      Expanded(child: serviceStrip),
                    ],
                  )
                else ...[
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: sortGroup,
                  ),
                  serviceStrip,
                ],
            ],
          );
        },
      ),
    );
  }

  List<Widget> _buildCatalogSlivers(BuildContext context) {
    final showRecommended =
        _showRecommendedSection &&
        _query.query.isEmpty &&
        _query.service == CreatorArchiveService.all;
    return [
      if (showRecommended && (_recommendedLoading || _recommended.isNotEmpty))
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: VenireSectionHeader(
                    title: '推荐画师',
                    icon: Icons.auto_awesome_rounded,
                    trailing: _recommended.isNotEmpty
                        ? VenireBadge(
                            label: '${_recommended.length}',
                            compact: true,
                            tone: VenireTone.neutral,
                          )
                        : null,
                  ),
                ),
                SizedBox(
                  height: 164,
                  child: _recommended.isEmpty
                      ? ListView.separated(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          scrollDirection: Axis.horizontal,
                          itemCount: 4,
                          separatorBuilder: (_, _) => const SizedBox(width: 10),
                          itemBuilder: (_, _) => const VenireSkeletonBox(
                            width: 236,
                            height: 164,
                            borderRadius: BorderRadius.all(Radius.circular(18)),
                          ),
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          scrollDirection: Axis.horizontal,
                          itemCount: _recommended.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 10),
                          itemBuilder: (context, i) =>
                              _buildRecommendedCard(context, _recommended[i]),
                        ),
                ),
              ],
            ),
          ),
        ),
      if (_worksSearchEnabled && _query.query.trim().isNotEmpty)
        ...buildCreatorWorkSearchSlivers(
          context,
          works: _works,
          loading: _worksLoading,
          hasMore: _worksHasMore,
          error: _worksError,
          onRetry: _reloadWorks,
          onLoadMore: _loadMoreWorks,
          onOpen: (work) => widget.onOpenWork!(
            context,
            work,
            List<MediaWork>.unmodifiable(_works),
          ),
          serviceLabel: _serviceLabel,
        ),
      if (_error != null && _items.isEmpty)
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: VenireStatusBanner(
              title: '画师目录加载失败',
              subtitle: '$_error',
              icon: Icons.error_outline_rounded,
              tone: VenireTone.error,
              action: TextButton(onPressed: _reload, child: const Text('重试')),
            ),
          ),
        )
      else if (!_loading && _items.isEmpty)
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: VenireEmptyState(
              compact: true,
              icon: Icons.person_search_outlined,
              title: _works.isNotEmpty ? '没有匹配的画师' : '没有找到画师',
              subtitle: '换个关键词或平台试试',
            ),
          ),
        )
      else if (_items.isNotEmpty) ...[
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
            child: VenireSectionHeader(
              title: _query.query.trim().isEmpty ? '全部画师' : '相关画师',
              icon: Icons.people_alt_outlined,
              trailing: VenireBadge(
                label: '${_items.length}${_hasMore ? '+' : ''}',
                compact: true,
                tone: VenireTone.neutral,
              ),
            ),
          ),
        ),
        _buildResponsiveCreatorSliver(context, _items),
      ],
      if (_loading)
        const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Center(child: M3ELoadingIndicator()),
          ),
        ),
    ];
  }

  List<Widget> _buildFavoritesTab(BuildContext context) {
    final works = widget.hostWorkFavorites;
    if (works == null) return _buildFavoriteSlivers(context);
    return [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
        sliver: SliverToBoxAdapter(
          child: ConnectedButtonGroup.singleSelect<_FavoriteKind>(
            equalWidth: true,
            size: ConnectedButtonSize.s,
            selected: _favoriteKind,
            options: [
              ConnectedButtonOption<_FavoriteKind>(
                value: _FavoriteKind.creators,
                label: Text(works.creatorsLabel),
              ),
              ConnectedButtonOption<_FavoriteKind>(
                value: _FavoriteKind.works,
                label: Text(works.worksLabel),
              ),
            ],
            onChanged: (kind) => setState(() => _favoriteKind = kind),
          ),
        ),
      ),
      if (_favoriteKind == _FavoriteKind.works)
        Builder(builder: works.buildWorksSliver)
      else
        ..._buildFavoriteSlivers(context),
    ];
  }

  List<Widget> _buildFavoriteSlivers(BuildContext context) {
    if (_favorites.isEmpty) {
      return const [
        SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(12),
            child: VenireEmptyState(
              compact: true,
              icon: Icons.star_outline_rounded,
              title: '还没有收藏的画师',
              subtitle: '在画师卡片或画师页点星标即可收藏',
            ),
          ),
        ),
      ];
    }
    final favs = _favorites.map(_summaryFor).toList(growable: false)
      ..sort(
        (a, b) => a.effectiveName.toLowerCase().compareTo(
          b.effectiveName.toLowerCase(),
        ),
      );
    return [
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
          child: VenireSectionHeader(
            title: '已收藏画师',
            icon: Icons.star_rounded,
            trailing: VenireBadge(
              label: '${favs.length}',
              compact: true,
              tone: VenireTone.primary,
            ),
          ),
        ),
      ),
      _buildResponsiveCreatorSliver(context, favs),
    ];
  }

  Widget _buildResponsiveCreatorSliver(
    BuildContext context,
    List<CreatorSummary> list,
  ) {
    final width = MediaQuery.sizeOf(context).width;
    if (width >= 680) {
      return SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        sliver: SliverGrid(
          delegate: SliverChildBuilderDelegate(
            (context, i) => _buildCreatorTile(context, list[i]),
            childCount: list.length,
          ),
          gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
            maxCrossAxisExtent: 420,
            mainAxisExtent: 74,
            crossAxisSpacing: 10,
            mainAxisSpacing: 10,
          ),
        ),
      );
    }
    return SliverPadding(
      padding: const EdgeInsets.symmetric(horizontal: 12),
      sliver: SliverList.separated(
        itemCount: list.length,
        separatorBuilder: (_, _) => const SizedBox(height: 8),
        itemBuilder: (context, i) => _buildCreatorTile(context, list[i]),
      ),
    );
  }

  Widget _avatar(CreatorSummary c, double size) => VenireCreatorAvatar(
    name: c.effectiveName,
    imageUrl: c.avatarUrl,
    size: size,
    imageBuilder: (context, url, s) {
      final px = (s * MediaQuery.devicePixelRatioOf(context)).round();
      return CachedNetworkImage(
        imageUrl: url,
        width: s,
        height: s,
        fit: BoxFit.cover,
        memCacheWidth: px,
        memCacheHeight: px,
        fadeInDuration: context.venireMotionRole(VenireMotionRole.microEffect).duration,
        placeholder: (_, _) => const SizedBox.shrink(),
        errorWidget: (_, _, _) =>
            VenireCreatorAvatar(name: c.effectiveName, size: s),
      );
    },
  );

  String _serviceLabel(String service) {
    for (final s in CreatorArchiveService.values) {
      if (s.name.toLowerCase() == service.toLowerCase()) return s.label;
    }
    return service;
  }

  Widget _buildRecommendedCard(BuildContext context, CreatorSummary c) {
    final scheme = Theme.of(context).colorScheme;
    // 预览格约 160 逻辑像素宽，按 DPR 限制解码尺寸。
    final decodeWidth = (160 * MediaQuery.devicePixelRatioOf(context)).round();
    return VenireRecommendedCreatorCard(
      name: c.effectiveName,
      serviceLabel: _serviceLabel(c.ref.service),
      avatar: _avatar(c, 28),
      onTapArtist: () => widget.onOpenCreator(context, c),
      onTapPreview: (_) => widget.onOpenCreator(context, c),
      previewChildren: [
        for (final w in c.previewWorks)
          CachedNetworkImage(
            imageUrl: w.previewUrl,
            httpHeaders: w.mediaHeaders,
            fit: BoxFit.cover,
            memCacheWidth: decodeWidth,
            fadeInDuration: context.venireMotionRole(VenireMotionRole.microEffect).duration,
            placeholder: (_, _) =>
                ColoredBox(color: scheme.surfaceContainerHighest),
            errorWidget: (_, _, _) =>
                ColoredBox(color: scheme.surfaceContainerHighest),
          ),
      ],
    );
  }

  Widget _buildCreatorTile(BuildContext context, CreatorSummary c) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final isFav = _favorites.contains(c.ref);
    final meta = [
      if (c.postCount != null) '${c.postCount} 帖',
      if (c.updatedAt != null) '更新 ${_formatDate(c.updatedAt!)}',
    ].join(' · ');

    return VenireListTileSurface(
      onTap: () => widget.onOpenCreator(context, c),
      child: Row(
        spacing: 12,
        children: [
          _avatar(c, 46),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              spacing: 4,
              children: [
                Text(
                  c.effectiveName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Row(
                  spacing: 6,
                  children: [
                    VenireBadge(
                      label: _serviceLabel(c.ref.service),
                      compact: true,
                      tone: VenireTone.secondary,
                    ),
                    if (meta.isNotEmpty)
                      Expanded(
                        child: Text(
                          meta,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          IconButton(
            tooltip: isFav ? '取消收藏' : '收藏',
            visualDensity: VisualDensity.compact,
            style: isFav
                ? IconButton.styleFrom(
                    backgroundColor: scheme.primaryContainer,
                    foregroundColor: scheme.onPrimaryContainer,
                  )
                : IconButton.styleFrom(
                    foregroundColor: scheme.onSurfaceVariant,
                  ),
            onPressed: () =>
                widget.hostFavorites?.toggle(c) ??
                widget.catalog.toggleFavorite(c.ref),
            icon: VenireAutoGlyphIcon.fromIconData(
              isFav ? Icons.star_rounded : Icons.star_outline_rounded,
              size: 20,
            ),
          ),
        ],
      ),
    );
  }

  static String _formatDate(DateTime d) {
    final diff = CreatorListPage.clock().difference(d);
    if (!diff.isNegative && diff.inHours < 1) return '刚刚';
    if (!diff.isNegative && diff.inHours < 24) return '${diff.inHours} 小时前';
    if (!diff.isNegative && diff.inDays < 7) return '${diff.inDays} 天前';
    String two(int v) => v.toString().padLeft(2, '0');
    return '${d.year}-${two(d.month)}-${two(d.day)}';
  }
}
