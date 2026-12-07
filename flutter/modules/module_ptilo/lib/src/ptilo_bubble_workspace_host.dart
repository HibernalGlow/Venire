part of 'ptilo_detail_and_workspace_views.dart';

/// 1:1 复刻原版 `PtiloArtistWorkspaceHost` 与 `PtiloNovelReader` 气泡工作区。
class PtiloBubbleWorkspaceHost extends StatefulWidget {
  const PtiloBubbleWorkspaceHost({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.settingsStore,
    this.onHandoffNovelToFushi,
    this.onSelectMainTab,
    this.sidebarExpanded = true,
    this.onToggleSidebarExpanded,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final PtiloSettingsStore? settingsStore;
  final PtiloNovelHandoffCallback? onHandoffNovelToFushi;
  final ValueChanged<PtiloTab>? onSelectMainTab;
  final bool sidebarExpanded;
  final VoidCallback? onToggleSidebarExpanded;

  @override
  State<PtiloBubbleWorkspaceHost> createState() =>
      _PtiloBubbleWorkspaceHostState();
}

class _PtiloBubbleWorkspaceHostState extends State<PtiloBubbleWorkspaceHost> {
  int _artistTab = 0; // 0: 全部/插画, 1: 漫画, 2: 收藏
  bool _selectionMode = false;
  final Set<String> _selectedWorkIds = {};

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final current = c.bubbles.activeWorkspace;
    if (current == null) return const SizedBox.shrink();

    if (current.kind == WorkspaceBubbleKind.novel) {
      return PtiloNovelWorkspaceView(
        controller: c,
        workspace: current,
        onHandoffNovelToFushi: widget.onHandoffNovelToFushi,
      );
    }
    final isFloatingWindow =
        c.bubbles.windowMode == WorkspaceWindowMode.floating;
    if (current.kind == WorkspaceBubbleKind.specialPanel &&
        current.specialPanelKind == SpecialPanelKind.quickReview) {
      final live = c.client.isLiveKotlinDaemon;
      final reviewPool = live
          ? c.quickReviewWorks
          : (c.knownArtworksPool.isNotEmpty
                ? c.knownArtworksPool
                : PtiloWorkspaceController.catalog);
      final body = PtiloQuickReviewPage(
        artworks: reviewPool,
        onStartBatch: live
            ? ({bool refresh = false}) =>
                  c.startQuickReviewFromRust(refresh: refresh)
            : null,
        onAdvanceBatch: live ? c.advanceQuickReviewFromRust : null,
        controller: c.quickReview,
        currentIndex: 0,
        onAdvanceIndex: (_) {},
        client: c.client,
        bookmarkedIds: c.bookmarkedIds,
        keptIds: c.keptIds,
        hasAccount: c.authStatus?.authenticated ?? true,
        isBubble: true,
        onOpenDetail: (art) => c.openBubbleDetail(current.workspaceId, art),
        onToggleBookmark: c.toggleBookmark,
        onToggleKeep: c.toggleKeep,
        onOpenArtist: c.openArtistBubble,
        onMinimize: c.bubbles.collapseToFeed,
        onClose: () => c.bubbles.dismissWorkspace(current.workspaceId),
        onTogglePresentation: () {
          c.bubbles.dismissWorkspace(current.workspaceId);
          c.bubbles.unfocusToMain();
          widget.onSelectMainTab?.call(PtiloTab.quickReview);
        },
      );
      return _withLocalDetail(context, current, body, reviewPool);
    }
    if (current.kind == WorkspaceBubbleKind.specialPanel &&
        (current.specialPanelKind == SpecialPanelKind.search ||
            current.specialPanelKind == SpecialPanelKind.localRanking)) {
      final body = PtiloSearchView(
        controller: c,
        settingsStore: widget.settingsStore,
        initialLocalTab:
            current.specialPanelKind == SpecialPanelKind.localRanking,
        onOpenDetail: (art, {int page = 0}) =>
            c.openBubbleDetail(current.workspaceId, art, page: page),
        onOpenArtist: c.openArtistBubble,
        onMinimizeBubble: c.bubbles.collapseToFeed,
        onCloseBubble: () => c.bubbles.dismissWorkspace(current.workspaceId),
        onToggleFloating: c.bubbles.toggleFloatingMode,
        isFloatingWindow: isFloatingWindow,
      );
      return _withLocalDetail(context, current, body, c.knownArtworksPool);
    }
    if (current.kind == WorkspaceBubbleKind.specialPanel &&
        current.specialPanelKind == SpecialPanelKind.settings) {
      return PtiloSettingsView(
        controller: c,
        settingsStore: widget.settingsStore,
        sidebarExpanded: widget.sidebarExpanded,
        onToggleSidebarExpanded: widget.onToggleSidebarExpanded ?? () {},
        onMinimizeBubble: c.bubbles.collapseToFeed,
        onCloseBubble: () => c.bubbles.dismissWorkspace(current.workspaceId),
        onToggleFloating: c.bubbles.toggleFloatingMode,
        isFloatingWindow: isFloatingWindow,
      );
    }
    if (current.kind == WorkspaceBubbleKind.specialPanel &&
        current.specialPanelKind == SpecialPanelKind.recommendedArtists) {
      final body = PtiloArtistRecommendationsPanel(
        controller: c,
        onOpenDetail: (art) => c.openBubbleDetail(current.workspaceId, art),
        onOpenArtist: c.openArtistBubble,
        onMinimizeBubble: c.bubbles.collapseToFeed,
        onCloseBubble: () => c.bubbles.dismissWorkspace(current.workspaceId),
        onToggleFloating: c.bubbles.toggleFloatingMode,
        isFloatingWindow: isFloatingWindow,
      );
      return _withLocalDetail(context, current, body, c.knownArtworksPool);
    }

    final profile = c.artistProfileCache[current.workspaceId];
    final isFollowed = c.followedArtistIds.contains(current.workspaceId);
    final allArtistWorks =
        c.artistIllustsCache[current.workspaceId] ??
        c.knownArtworksPool
            .where((a) => a.artistId == current.workspaceId)
            .toList(growable: false);
    final mangaWorks = c.artistMangaCache[current.workspaceId] ?? const [];
    final bookmarkWorks =
        c.artistBookmarksCache[current.workspaceId] ?? const [];
    final List<PtiloArtworkItem> rawTabWorks = switch (_artistTab) {
      0 => allArtistWorks,
      1 => mangaWorks,
      _ => bookmarkWorks,
    };
    final artistTagFacets = c.artistTagFacetsFor(
      current.workspaceId,
      rawTabWorks,
    );
    final activeArtistTag = c.artistActiveTagFilter[current.workspaceId];
    final List<PtiloArtworkItem> works = c.filterArtistWorksLocally(
      current.workspaceId,
      rawTabWorks,
    );

    final isBooruArtist =
        current.workspaceId.startsWith('booru:') ||
        allArtistWorks.any((w) => w.sourceId != 'pixiv');
    final sourceBadge = isBooruArtist
        ? (allArtistWorks
                  .where((w) => w.sourceId != 'pixiv')
                  .map((w) => w.sourceId)
                  .firstOrNull ??
              'booru')
        : null;

    final artistFeedBody = Stack(
      children: [
        CustomScrollView(
          slivers: [
            // 画师顶栏（1:1 对齐 CMP 49_workspace_artist / 75_booru_artist_workspace 无边框胶囊栏）
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
              sliver: SliverToBoxAdapter(
                child: Material(
                  color: scheme.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(22),
                  clipBehavior: Clip.antiAlias,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            PtiloAvatarImage(
                              url: profile?.avatarUrl ?? '',
                              name: profile?.name ?? current.displayTitle,
                              client: c.client,
                              size: 36,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Flexible(
                                        child: Text(
                                          profile?.name ?? current.displayTitle,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: Theme.of(context)
                                              .textTheme
                                              .titleMedium
                                              ?.copyWith(
                                                fontWeight: FontWeight.w800,
                                              ),
                                        ),
                                      ),
                                      if (sourceBadge != null) ...[
                                        const SizedBox(width: 6),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 8,
                                            vertical: 2,
                                          ),
                                          decoration: BoxDecoration(
                                            color: scheme.tertiaryContainer,
                                            borderRadius: BorderRadius.circular(
                                              999,
                                            ),
                                          ),
                                          child: Text(
                                            sourceBadge.toUpperCase(),
                                            style: Theme.of(context)
                                                .textTheme
                                                .labelSmall
                                                ?.copyWith(
                                                  color: scheme
                                                      .onTertiaryContainer,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                  Text(
                                    profile != null
                                        ? t.ptilo
                                              .illustrations_profile_totalillusts_manga_profile_totalmanga_novels_profile_totalnovels_follows_profile_totalfollowusers(
                                                ph1: profile.totalIllusts,
                                                ph2: profile.totalManga,
                                                ph3: profile.totalNovels,
                                                ph4: profile.totalFollowUsers,
                                              )
                                        : '${t.ptilo.illustrations} ${allArtistWorks.length} · ${t.ptilo.manga} ${mangaWorks.length}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: Theme.of(context)
                                        .textTheme
                                        .labelSmall
                                        ?.copyWith(
                                          color: scheme.onSurfaceVariant,
                                        ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 8),
                            FilledButton.tonal(
                              style: FilledButton.styleFrom(
                                shape: const StadiumBorder(),
                                visualDensity: VisualDensity.compact,
                              ),
                              onPressed: () =>
                                  c.toggleFollowArtist(current.workspaceId),
                              child: Text(
                                isFollowed
                                    ? t.ptilo.following
                                    : t.ptilo.followed_artists,
                              ),
                            ),
                          ],
                        ),
                        if (profile != null &&
                            profile.comment.trim().isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Text(
                            profile.comment.trim(),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                        const SizedBox(height: 10),
                        SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(
                            children: [
                              for (final tab in [
                                (
                                  idx: 0,
                                  label:
                                      '${t.ptilo.illustrations} ${profile?.totalIllusts ?? allArtistWorks.length}',
                                ),
                                (
                                  idx: 1,
                                  label:
                                      '${t.ptilo.manga} ${profile?.totalManga ?? mangaWorks.length}',
                                ),
                                (
                                  idx: 2,
                                  label:
                                      '${t.ptilo.public_bookmark} ${bookmarkWorks.length}',
                                ),
                              ]) ...[
                                if (tab.idx > 0) const SizedBox(width: 6),
                                Material(
                                  color: _artistTab == tab.idx
                                      ? scheme.primaryContainer
                                      : scheme.surfaceContainerHigh,
                                  shape: const StadiumBorder(),
                                  clipBehavior: Clip.antiAlias,
                                  child: InkWell(
                                    onTap: () {
                                      setState(() => _artistTab = tab.idx);
                                      if (tab.idx > 0) {
                                        c.loadArtistTab(
                                          current.workspaceId,
                                          tab.idx,
                                        );
                                      }
                                    },
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 6,
                                      ),
                                      child: Text(
                                        tab.label,
                                        style: Theme.of(context)
                                            .textTheme
                                            .labelMedium
                                            ?.copyWith(
                                              color: _artistTab == tab.idx
                                                  ? scheme.onPrimaryContainer
                                                  : scheme.onSurfaceVariant,
                                              fontWeight: _artistTab == tab.idx
                                                  ? FontWeight.w700
                                                  : FontWeight.w500,
                                            ),
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                              if (!isBooruArtist) ...[
                                const SizedBox(width: 6),
                                ActionChip(
                                  key: const ValueKey(
                                    'ptilo_artist_related_btn',
                                  ),
                                  avatar: const Icon(
                                    Icons.people_outline_rounded,
                                    size: 16,
                                  ),
                                  label: Text(t.ptilo.artist_related_title),
                                  shape: const StadiumBorder(),
                                  visualDensity: VisualDensity.compact,
                                  onPressed: () => showPtiloRelatedArtistsSheet(
                                    context,
                                    controller: c,
                                    artistId: current.workspaceId,
                                    artistName:
                                        profile?.name ?? current.displayTitle,
                                  ),
                                ),
                              ],
                              const SizedBox(width: 6),
                              FilterChip(
                                key: const ValueKey('ptilo_artist_select_mode_btn'),
                                avatar: Icon(
                                  _selectionMode
                                      ? Icons.checklist_rounded
                                      : Icons.select_all_rounded,
                                  size: 16,
                                ),
                                label: Text(_selectionMode ? '多选中' : '批量多选'),
                                selected: _selectionMode,
                                shape: const StadiumBorder(),
                                visualDensity: VisualDensity.compact,
                                onSelected: (next) => setState(() {
                                  _selectionMode = next;
                                  if (!next) _selectedWorkIds.clear();
                                }),
                              ),
                            ],
                          ),
                        ),
                        if (_selectionMode) ...[
                          const SizedBox(height: 8),
                          PtiloArtistSelectionBar(
                            selectedCount: _selectedWorkIds.length,
                            totalCount: works.length,
                            onSelectAll: () => setState(() {
                              if (_selectedWorkIds.length >= works.length) {
                                _selectedWorkIds.clear();
                              } else {
                                _selectedWorkIds
                                  ..clear()
                                  ..addAll(works.map((w) => w.id));
                              }
                            }),
                            onBatchBookmark: () async {
                              for (final w in works.where(
                                (w) => _selectedWorkIds.contains(w.id),
                              )) {
                                if (!c.bookmarkedIds.contains(w.id)) {
                                  await c.toggleBookmark(w);
                                }
                              }
                            },
                            onBatchKeep: () async {
                              for (final w in works.where(
                                (w) => _selectedWorkIds.contains(w.id),
                              )) {
                                if (!c.keptIds.contains(w.numericId)) {
                                  await c.toggleKeep(w);
                                }
                              }
                            },
                            onBatchDownload: () async {
                              for (final w in works.where(
                                (w) => _selectedWorkIds.contains(w.id),
                              )) {
                                await c.enqueueDownload(w);
                              }
                            },
                            onExitSelection: () => setState(() {
                              _selectionMode = false;
                              _selectedWorkIds.clear();
                            }),
                          ),
                        ],
                        if (artistTagFacets.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          PtiloArtistTagFilterBar(
                            facets: artistTagFacets,
                            activeTag: activeArtistTag,
                            onSelectTag: (tag) => c.setArtistTagFilter(
                              current.workspaceId,
                              tag,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 96),
              sliver: works.isEmpty
                  ? SliverToBoxAdapter(
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.all(32),
                          child: Text(
                            t
                                .ptilo
                                .no_artworks_in_this_category_yet_bubble_workspace_keep_alive_running,
                            style: TextStyle(color: scheme.onSurfaceVariant),
                          ),
                        ),
                      ),
                    )
                  : SliverLayoutBuilder(
                      builder: (context, constraints) {
                        final cols = computeAdaptiveColumnCount(
                          viewportWidth: constraints.crossAxisExtent,
                          layoutMode: PtiloFeedLayoutMode.masonry,
                          densityOffset: c.densityOffset,
                        );
                        return PtiloSliverMasonryGrid<PtiloArtworkItem>(
                          items: works,
                          columnCount: cols,
                          itemBuilder: (context, art, _) =>
                              PtiloOverlayArtworkCard(
                                artwork: art,
                                client: c.client,
                                sourcePrefix: 'artist_ws',
                                bookmarkCue: c.bookmarkCue,
                                bookmarked: c.bookmarkedIds.contains(art.id),
                                isKept: c.keptIds.contains(art.numericId),
                                infoStyle: c.cardInfoStyle,
                                enableMultiCarousel:
                                    c.masonryMultiImageCarousel,
                                aspectRatio: computePtiloAspectRatio(
                                  width: art.width,
                                  height: art.height,
                                  mode: c.cardAspectMode,
                                ),
                                favoriteTags: c.favoriteTags,
                                blockedTags: c.mutedTags.toSet(),
                                onOpenDetail: () {
                                  if (_selectionMode) {
                                    setState(() {
                                      if (!_selectedWorkIds.add(art.id)) {
                                        _selectedWorkIds.remove(art.id);
                                      }
                                    });
                                    return;
                                  }
                                  c.openBubbleDetail(current.workspaceId, art);
                                },
                                onToggleBookmark: () => c.toggleBookmark(art),
                                onToggleKeep: () => c.toggleKeep(art),
                                onQuickDownload: () => c.enqueueDownload(art),
                                onToggleFavoriteTag: c.toggleFavoriteTag,
                                onToggleMuteTag: (tag) =>
                                    c.mutedTags.contains(tag)
                                    ? c.removeMuteTag(tag)
                                    : c.addMuteTag(tag),
                                onSearchTagFromMenu: (tag) {
                                  c.setSearchQuery(tag);
                                  c.executeRemoteSearch(refresh: true);
                                  c.bubbles.openSpecialPanel(
                                    SpecialPanelKind.search,
                                    initialWindowMode:
                                        WorkspaceWindowMode.floating,
                                  );
                                },
                                onOpenArtist: () => c.openArtistBubble(
                                  art.artistId,
                                  art.artistName,
                                ),
                              ),
                        );
                      },
                    ),
            ),
          ],
        ),
        // 底部悬浮 MD3E 操作胶囊栏（直接复用 m3e_collection ToolbarM3E）
        Positioned(
          left: 0,
          right: 0,
          bottom: 18,
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 188),
              child: Material(
                elevation: 0,
                shadowColor: Colors.transparent,
                borderRadius: BorderRadius.circular(999),
                clipBehavior: Clip.antiAlias,
                child: ToolbarM3E(
                  variant: ToolbarM3EVariant.surface,
                  size: ToolbarM3ESize.medium,
                  density: ToolbarM3EDensity.compact,
                  shapeFamily: ToolbarM3EShapeFamily.round,
                  maxInlineActions: 2,
                  leading: IconButton(
                    tooltip: t.ptilo.back_one_level,
                    icon: const Icon(Icons.arrow_back_rounded),
                    onPressed: c.bubbles.popOneLevel,
                  ),
                  actions: [
                    ToolbarActionM3E(
                      icon: Icons.refresh_rounded,
                      tooltip: t.ptilo.refresh_artist_artworks,
                      onPressed: () {
                        c.loadArtistWorkspace(
                          current.workspaceId,
                          forceRefresh: true,
                        );
                        if (_artistTab > 0) {
                          c.loadArtistTab(
                            current.workspaceId,
                            _artistTab,
                            forceRefresh: true,
                          );
                        }
                      },
                    ),
                    ToolbarActionM3E(
                      icon: Icons.close_rounded,
                      tooltip: t.ptilo.close_this_bubble,
                      onPressed: () =>
                          c.bubbles.dismissWorkspace(current.workspaceId),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );

    return _withLocalDetail(context, current, artistFeedBody, [
      ...allArtistWorks,
      ...mangaWorks,
      ...bookmarkWorks,
      ...c.knownArtworksPool,
    ]);
  }

  Widget _withLocalDetail(
    BuildContext context,
    WorkspaceBubbleItem current,
    Widget background,
    Iterable<PtiloArtworkItem> knownWorks,
  ) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final localDetailId = current.activeLocalDetailId;
    if (localDetailId != null) {
      final worksById = {
        for (final art in knownWorks) art.id: art,
        for (final id in current.localDetailStack)
          if (c.bubbleDetail(current.workspaceId, id) case final entry?)
            id: entry.artwork,
      };
      final detailArt = worksById[localDetailId];
      if (detailArt == null) return background;
      final isPhone = VenireViewportScope.widthOf(context) < 600;
      final detail = PtiloLiveDetailHost(
        artwork: detailArt,
        controller: c,
        isPhone: isPhone,
        initialPage:
            c.bubbleDetail(current.workspaceId, localDetailId)?.page ?? 0,
        background: background,
        onClose: c.bubbles.popOneLevel,
        onPinToBubble: c.bubbles.collapseToFeed,
        onOpenArtwork: (nextArt, {int page = 0}) =>
            c.openBubbleDetail(current.workspaceId, nextArt, page: page),
        onOpenTagSearch: (tag) {
          c.setSearchQuery(tag);
          c.executeRemoteSearch(refresh: true);
          c.bubbles.openSpecialPanel(
            SpecialPanelKind.search,
            initialWindowMode: WorkspaceWindowMode.floating,
          );
        },
        onSearchTagFromMenu: (tag) {
          c.setSearchQuery(tag);
          c.executeRemoteSearch(refresh: true);
          c.bubbles.openSpecialPanel(
            SpecialPanelKind.search,
            initialWindowMode: WorkspaceWindowMode.floating,
          );
        },
        onHandoffToRossi: (art, {int page = 0}) => widget.onOpenDetail(art),
        onHandoffNovel:
            ({
              required String novelId,
              required String title,
              required String contentText,
              String? authorName,
              String? seriesId,
              String? seriesTitle,
            }) async {
              if (widget.onHandoffNovelToFushi != null) {
                await widget.onHandoffNovelToFushi!(
                  novelId: novelId,
                  title: title,
                  contentText: contentText,
                  authorName: authorName,
                  seriesId: seriesId,
                  seriesTitle: seriesTitle,
                );
              }
            },
      );
      final localWorks = [
        for (final id in current.localDetailStack)
          if (worksById[id] case final art?) art,
      ];
      if (!isPhone) {
        if (localWorks.length <= 1) return detail;
        return Column(
          children: [
            PtiloArtistArtworkTabStrip(
              openArtworks: localWorks,
              activeArtworkId: localDetailId,
              onSelectArtwork: (id) {
                if (id != localDetailId) {
                  c.bubbles.openLocalDetail(current.workspaceId, id);
                }
              },
              onBackToGrid: () {
                while (current.activeLocalDetailId != null) {
                  c.bubbles.popOneLevel();
                }
              },
            ),
            Expanded(child: detail),
          ],
        );
      }

      // On phones the detail covers the feed, so keep the workspace's local
      // work selection and back action visible above the inspector.
      return Column(
        children: [
          Material(
            key: const ValueKey('ptilo_artist_workspace_local_details'),
            color: scheme.surfaceContainerLow,
            child: Row(
              children: [
                IconButton(
                  tooltip: t.ptilo.back_one_level,
                  icon: const Icon(Icons.arrow_back_rounded),
                  onPressed: c.bubbles.popOneLevel,
                ),
                Expanded(
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsetsDirectional.only(end: 12),
                    child: Row(
                      spacing: 8,
                      children: [
                        for (final art in localWorks)
                          ChoiceChip(
                            key: ValueKey(
                              'ptilo_artist_workspace_work_${art.id}',
                            ),
                            label: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 220),
                              child: Text(
                                art.title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            selected: art.id == localDetailId,
                            onSelected: (selected) {
                              if (selected && art.id != localDetailId) {
                                c.bubbles.openLocalDetail(
                                  current.workspaceId,
                                  art.id,
                                );
                              }
                            },
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          Expanded(child: detail),
        ],
      );
    }

    return background;
  }
}
