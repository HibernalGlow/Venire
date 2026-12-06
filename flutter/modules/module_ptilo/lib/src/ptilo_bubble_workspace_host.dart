part of 'ptilo_detail_and_workspace_views.dart';

/// 1:1 复刻原版 `PtiloArtistWorkspaceHost` 与 `PtiloNovelReader` 气泡工作区。
class PtiloBubbleWorkspaceHost extends StatefulWidget {
  const PtiloBubbleWorkspaceHost({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onHandoffNovelToFushi,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final PtiloNovelHandoffCallback? onHandoffNovelToFushi;

  @override
  State<PtiloBubbleWorkspaceHost> createState() =>
      _PtiloBubbleWorkspaceHostState();
}

class _PtiloBubbleWorkspaceHostState extends State<PtiloBubbleWorkspaceHost> {
  int _artistTab = 0; // 0: 插画, 1: 漫画, 2: 收藏

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final activeId = c.bubbles.selectedWorkspaceId;
    final current = c.bubbles.workspaces.firstWhere(
      (w) => w.workspaceId == activeId,
      orElse: () => c.bubbles.workspaces.first,
    );

    final localDetailId = current.activeLocalDetailId;
    if (localDetailId != null) {
      final detailArt = c.knownArtworksPool.firstWhere(
        (a) => a.id == localDetailId,
        orElse: () => PtiloWorkspaceController.catalog.first,
      );
      return PtiloBentoDetailView(
        artwork: detailArt,
        controller: c,
        initialPage: 0,
        onClose: c.bubbles.popOneLevel,
        onOpenArtwork: (nextArt, {int page = 0}) =>
            c.bubbles.openLocalDetail(current.workspaceId, nextArt.id),
        onOpenTagSearch: (_) => c.bubbles.unfocusToMain(),
        onHandoffToRossi: (art, {int page = 0}) => widget.onOpenDetail(art),
      );
    }

    if (current.kind == WorkspaceBubbleKind.novel) {
      return PtiloNovelWorkspaceView(
        controller: c,
        workspace: current,
        onHandoffNovelToFushi: widget.onHandoffNovelToFushi,
      );
    }
    if (current.kind == WorkspaceBubbleKind.specialPanel &&
        current.specialPanelKind == SpecialPanelKind.quickReview) {
      final reviewPool = c.knownArtworksPool.isNotEmpty
          ? c.knownArtworksPool
          : PtiloWorkspaceController.catalog;
      return PtiloQuickReviewPage(
        artworks: reviewPool,
        controller: c.quickReview,
        currentIndex: 0,
        onAdvanceIndex: (_) {},
        client: c.client,
        bookmarkedIds: c.bookmarkedIds,
        keptIds: c.keptIds,
        hasAccount: c.authStatus?.authenticated ?? true,
        isBubble: true,
        onOpenDetail: (art) =>
            c.bubbles.openLocalDetail(current.workspaceId, art.id),
        onToggleBookmark: c.toggleBookmark,
        onToggleKeep: c.toggleKeep,
        onOpenArtist: c.openArtistBubble,
        onMinimize: c.bubbles.collapseToFeed,
        onClose: () => c.bubbles.dismissWorkspace(current.workspaceId),
        onTogglePresentation: c.bubbles.toggleFloatingMode,
      );
    }

    final profile = c.artistProfileCache[current.workspaceId];
    final isFollowed = c.followedArtistIds.contains(current.workspaceId);
    final List<PtiloArtworkItem> works = switch (_artistTab) {
      0 =>
        c.artistIllustsCache[current.workspaceId] ??
            c.knownArtworksPool
                .where((a) => a.artistId == current.workspaceId)
                .toList(growable: false),
      1 => c.artistMangaCache[current.workspaceId] ?? const [],
      _ => c.artistBookmarksCache[current.workspaceId] ?? const [],
    };

    return Stack(
      children: [
        CustomScrollView(
          slivers: [
            // 画师顶栏（仅头像、昵称、简介/统计与关注按钮，操作下沉至底部悬浮胶囊）
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
              sliver: SliverToBoxAdapter(
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            PtiloAvatarImage(
                              url: profile?.avatarUrl ?? '',
                              name: profile?.name ?? current.displayTitle,
                              client: c.client,
                              size: 46,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    profile?.name ?? current.displayTitle,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleLarge
                                        ?.copyWith(fontWeight: FontWeight.w800),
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
                                        : t.ptilo
                                              .bubble_workspace_current_displaytitle_keep_alive_running_back_stack_depth_c_bubbles_focusstack_length(
                                                ph1: current.displayTitle,
                                                ph2:
                                                    c.bubbles.focusStack.length,
                                              ),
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
                            FilledButton.tonal(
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
                          const SizedBox(height: 10),
                          Text(
                            profile.comment.trim(),
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          children: [
                            ChoiceChip(
                              label: Text(t.ptilo.illustrations),
                              selected: _artistTab == 0,
                              onSelected: (_) => setState(() => _artistTab = 0),
                            ),
                            ChoiceChip(
                              label: Text(t.ptilo.manga),
                              selected: _artistTab == 1,
                              onSelected: (_) => setState(() => _artistTab = 1),
                            ),
                            ChoiceChip(
                              label: Text(t.ptilo.public_bookmark),
                              selected: _artistTab == 2,
                              onSelected: (_) => setState(() => _artistTab = 2),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 96),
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
                                onOpenDetail: () => c.bubbles.openLocalDetail(
                                  current.workspaceId,
                                  art.id,
                                ),
                                onToggleBookmark: () => c.toggleBookmark(art),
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
                      onPressed: () =>
                          c.loadArtistWorkspace(current.workspaceId),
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
  }
}
