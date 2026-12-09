import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

/// 创作者列表页（目录 / 收藏），首屏参照 Ptilo「推荐画师」。
///
/// 只依赖 [CreatorCatalogCapability] 与 venire_design_system 组件，
/// 不依赖 Prisma 原生 UI、Riverpod 或 GoRouter。
class CreatorListPage extends StatefulWidget {
  const CreatorListPage({
    super.key,
    required this.catalog,
    required this.onOpenCreator,
    this.title = '画师',
    this.onOpenAccounts,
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
  final String title;
  final VoidCallback? onOpenAccounts;
  final List<CreatorArchiveService> services;

  @override
  State<CreatorListPage> createState() => _CreatorListPageState();
}

enum _ListTab { catalog, favorites }

class _CreatorListPageState extends State<CreatorListPage> {
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();

  _ListTab _tab = _ListTab.catalog;
  CreatorQuery _query = const CreatorQuery();

  final List<CreatorSummary> _items = [];
  final Map<CreatorRef, CreatorSummary> _known = {};
  bool _loading = false;
  bool _hasMore = true;
  Object? _error;

  List<CreatorSummary> _recommended = const [];
  bool _recommendedLoading = false;

  Set<CreatorRef> _favorites = const {};
  StreamSubscription<Set<CreatorRef>>? _favSub;
  int _generation = 0;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    _favSub = widget.catalog.watchFavorites().listen((next) {
      if (mounted) setState(() => _favorites = next);
    });
    _loadRecommended();
    _reload();
  }

  @override
  void dispose() {
    _favSub?.cancel();
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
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
    if (pos.pixels >= pos.maxScrollExtent - 600) _loadMore();
  }

  void _submitSearch() {
    _query = _query.copyWith(query: _searchController.text.trim());
    _reload();
  }

  void _setService(CreatorArchiveService s) {
    if (_query.service == s) return;
    _query = _query.copyWith(service: s);
    _reload();
  }

  void _setSort(CreatorCatalogSort s) {
    if (_query.sort == s) return;
    _query = _query.copyWith(sort: s);
    _reload();
  }

  CreatorSummary _summaryFor(CreatorRef ref) =>
      _known[ref] ?? CreatorSummary(ref: ref, name: ref.creatorId);

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
        actions: [
          if (widget.onOpenAccounts != null)
            IconButton(
              key: const ValueKey('creator_list_accounts_btn'),
              tooltip: '账号与同步',
              onPressed: widget.onOpenAccounts,
              icon: const Icon(Icons.manage_accounts_outlined),
            ),
          IconButton(
            tooltip: '刷新',
            onPressed: () {
              _loadRecommended();
              _reload();
            },
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          unawaited(_loadRecommended());
          await _reload();
        },
        child: CustomScrollView(
          controller: _scrollController,
          slivers: [
            SliverToBoxAdapter(child: _buildToolbar(context)),
            if (_tab == _ListTab.catalog) ..._buildCatalogSlivers(context)
            else ..._buildFavoriteSlivers(context),
            SliverPadding(
              padding: EdgeInsets.only(bottom: bottomInset + 104),
            ),
          ],
        ),
      ),
      backgroundColor: scheme.surface,
    );
  }

  Widget _buildToolbar(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              VenireSelectablePill(
                key: const ValueKey('creator_list_tab_catalog'),
                selected: _tab == _ListTab.catalog,
                label: '目录',
                icon: Icons.explore_outlined,
                onTap: () => setState(() => _tab = _ListTab.catalog),
              ),
              VenireSelectablePill(
                key: const ValueKey('creator_list_tab_favorites'),
                selected: _tab == _ListTab.favorites,
                label: _favorites.isEmpty ? '收藏' : '收藏 ${_favorites.length}',
                icon: Icons.star_outline_rounded,
                onTap: () => setState(() => _tab = _ListTab.favorites),
              ),
            ],
          ),
          if (_tab == _ListTab.catalog) ...[
            SearchBar(
              controller: _searchController,
              hintText: '搜索画师…',
              leading: const Icon(Icons.search_rounded),
              onSubmitted: (_) => _submitSearch(),
              trailing: [
                IconButton(
                  tooltip: '搜索',
                  onPressed: _submitSearch,
                  icon: const Icon(Icons.arrow_forward_rounded),
                ),
              ],
            ),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                spacing: 6,
                children: [
                  for (final s in CreatorCatalogSort.values)
                    VenireSelectablePill(
                      selected: _query.sort == s,
                      label: s.label,
                      onTap: () => _setSort(s),
                    ),
                ],
              ),
            ),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                spacing: 6,
                children: [
                  for (final s in widget.services)
                    VenireSelectablePill(
                      selected: _query.service == s,
                      label: s.label,
                      onTap: () => _setService(s),
                    ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  List<Widget> _buildCatalogSlivers(BuildContext context) {
    final theme = Theme.of(context);
    final showRecommended =
        _query.query.isEmpty && _query.service == CreatorArchiveService.all;
    return [
      if (showRecommended && (_recommendedLoading || _recommended.isNotEmpty))
        SliverToBoxAdapter(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
                child: Text(
                  '推荐画师',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              SizedBox(
                height: 176,
                child: _recommended.isEmpty
                    ? const Center(child: LinearProgressIndicator())
                    : ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        scrollDirection: Axis.horizontal,
                        itemCount: _recommended.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 10),
                        itemBuilder: (context, i) =>
                            _buildRecommendedCard(context, _recommended[i]),
                      ),
              ),
              const SizedBox(height: 12),
            ],
          ),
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
        const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(12),
            child: VenireStatusBanner(
              title: '没有找到画师',
              subtitle: '换个关键词或平台试试',
              icon: Icons.person_search_outlined,
              tone: VenireTone.neutral,
            ),
          ),
        ),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        sliver: SliverList.separated(
          itemCount: _items.length,
          separatorBuilder: (_, _) => const SizedBox(height: 8),
          itemBuilder: (context, i) => _buildCreatorTile(context, _items[i]),
        ),
      ),
      if (_loading)
        const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Center(child: CircularProgressIndicator()),
          ),
        ),
    ];
  }

  List<Widget> _buildFavoriteSlivers(BuildContext context) {
    if (_favorites.isEmpty) {
      return const [
        SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(12),
            child: VenireStatusBanner(
              title: '还没有收藏的画师',
              subtitle: '在画师卡片或画师页点星标即可收藏',
              icon: Icons.star_outline_rounded,
              tone: VenireTone.neutral,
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
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        sliver: SliverList.separated(
          itemCount: favs.length,
          separatorBuilder: (_, _) => const SizedBox(height: 8),
          itemBuilder: (context, i) => _buildCreatorTile(context, favs[i]),
        ),
      ),
    ];
  }

  Widget _avatar(CreatorSummary c, double size) => VenireCreatorAvatar(
    name: c.effectiveName,
    imageUrl: c.avatarUrl,
    size: size,
  );

  String _serviceLabel(String service) {
    for (final s in CreatorArchiveService.values) {
      if (s.name.toLowerCase() == service.toLowerCase()) return s.label;
    }
    return service;
  }

  Widget _buildRecommendedCard(BuildContext context, CreatorSummary c) {
    final scheme = Theme.of(context).colorScheme;
    return VenireRecommendedCreatorCard(
      name: c.effectiveName,
      serviceLabel: _serviceLabel(c.ref.service),
      avatar: _avatar(c, 28),
      onTapArtist: () => widget.onOpenCreator(context, c),
      onTapPreview: (_) => widget.onOpenCreator(context, c),
      previewChildren: [
        for (final w in c.previewWorks)
          Image.network(
            w.previewUrl,
            fit: BoxFit.cover,
            errorBuilder: (_, _, _) =>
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
      _serviceLabel(c.ref.service),
      if (c.postCount != null) '${c.postCount} 帖',
      if (c.updatedAt != null) '更新 ${_formatDate(c.updatedAt!)}',
    ].join(' · ');
    return Material(
      color: scheme.surfaceContainerHigh,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(VenireShapes.large),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => widget.onOpenCreator(context, c),
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Row(
            spacing: 12,
            children: [
              _avatar(c, 48),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 2,
                  children: [
                    Text(
                      c.effectiveName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      meta,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: isFav ? '取消收藏' : '收藏',
                onPressed: () => widget.catalog.toggleFavorite(c.ref),
                icon: Icon(
                  isFav ? Icons.star_rounded : Icons.star_outline_rounded,
                  color: isFav ? scheme.primary : null,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static String _formatDate(DateTime d) {
    final diff = DateTime.now().difference(d);
    if (diff.inHours < 1) return '刚刚';
    if (diff.inHours < 24) return '${diff.inHours} 小时前';
    if (diff.inDays < 7) return '${diff.inDays} 天前';
    String two(int v) => v.toString().padLeft(2, '0');
    return '${d.year}-${two(d.month)}-${two(d.day)}';
  }
}
