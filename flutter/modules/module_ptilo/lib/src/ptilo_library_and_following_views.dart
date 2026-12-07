import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_async_image.dart';
import 'ptilo_bookmark_mirror_panel.dart';
import 'ptilo_extra_pages_and_panes.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_me_dialogs.dart';
import 'ptilo_me_widgets.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_following_view.dart' show PtiloFollowingView;

/// 1:1 对齐原版 `PtiloLibraryPage.kt` & `PtiloBookmarkMirrorView.kt` & `PtiloKeepPage.kt` & `PtiloWatchLaterPage.kt`：
/// 个人收藏库：云端收藏/本地镜像 / 留存 Keep / 稍后再看 / 浏览历史 / 屏蔽 / 官方收藏 / 小说推荐 / 推荐历史 / R-18。
class PtiloLibraryView extends StatefulWidget {
  const PtiloLibraryView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onOpenArtist,
    this.settingsStore,
    this.initialSectionIndex = 0,
    this.initialMirrorOnly = false,
    this.hideSectionHeader = false,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName)? onOpenArtist;
  final PtiloSettingsStore? settingsStore;
  final int initialSectionIndex;
  final bool initialMirrorOnly;
  final bool hideSectionHeader;

  @override
  State<PtiloLibraryView> createState() => _PtiloLibraryViewState();
}

class _PtiloLibraryViewState extends State<PtiloLibraryView> {
  late int _sectionIndex;
  final TextEditingController _muteTagController = TextEditingController();
  final TextEditingController _searchController = TextEditingController();

  int _mirrorRestrict = 0;
  bool _novelMarkersOnly = false;
  String _searchQuery = '';
  String? _selectedTag;
  String _keepSort = 'recent';
  String _watchLaterSort = 'recent';
  String _mirrorSort = 'recent';
  List<String>? _rustMatchedIds;
  List<String> _rustTopTags = const [];
  int _lastFilterSig = -1;

  @override
  void initState() {
    super.initState();
    _sectionIndex = widget.initialMirrorOnly ? 9 : widget.initialSectionIndex;
  }

  @override
  void didUpdateWidget(covariant PtiloLibraryView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialSectionIndex != widget.initialSectionIndex ||
        oldWidget.initialMirrorOnly != widget.initialMirrorOnly) {
      _sectionIndex = widget.initialMirrorOnly ? 9 : widget.initialSectionIndex;
      _rustMatchedIds = null;
      _lastFilterSig = -1;
    }
  }

  @override
  void dispose() {
    _muteTagController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _syncRustLibraryFilter(
    List<PtiloArtworkItem> sourceItems,
    String section,
    String sort,
  ) async {
    final c = widget.controller;
    final sig = Object.hash(
      section,
      sort,
      _searchQuery,
      _selectedTag,
      sourceItems.length,
      c.mutedTags.length,
    );
    if (sig == _lastFilterSig) return;
    _lastFilterSig = sig;
    try {
      final res = await c.client.filterLibraryItemsRust(
        section: section,
        query: _searchQuery,
        tag: _selectedTag,
        sort: sort,
        mutedTags: c.mutedTags,
        keptIds: c.keptIds.toList(growable: false),
        items: [
          for (final a in sourceItems)
            {
              'id': a.id,
              'numericId': a.numericId,
              'title': a.title,
              'authorId': a.artistId,
              'authorName': a.artistName,
              'workType': a.mediaType.apiValue,
              'tags': a.tags,
              'bookmarks': a.bookmarkCount,
              'isR18': a.isR18,
              'isAi': a.isAi,
              'isBookmarked': c.bookmarkedIds.contains(a.id),
            },
        ],
      );
      final ids = (res['matchedIds'] as List<Object?>? ?? const [])
          .whereType<String>()
          .toList(growable: false);
      final tags = (res['topTags'] as List<Object?>? ?? const [])
          .whereType<Map<String, Object?>>()
          .map((e) => e['tag'])
          .whereType<String>()
          .toList(growable: false);
      if (!mounted) return;
      setState(() {
        _rustMatchedIds = ids;
        _rustTopTags = tags;
      });
    } catch (_) {
      // Loopback fallback handled synchronously in _applyFilterAndSort.
    }
  }

  List<PtiloArtworkItem> _applyFilterAndSort(
    List<PtiloArtworkItem> source,
    String sort,
  ) {
    final byId = {for (final a in source) a.id: a};
    if (_rustMatchedIds != null) {
      final out = <PtiloArtworkItem>[
        for (final id in _rustMatchedIds!)
          if (byId.containsKey(id)) byId[id]!,
      ];
      if (out.isNotEmpty || _searchQuery.isNotEmpty || _selectedTag != null) {
        return out;
      }
    }
    final q = _searchQuery.trim().toLowerCase();
    var list = source.where((a) {
      if (_selectedTag != null &&
          !a.tags.any((t) => t.toLowerCase() == _selectedTag!.toLowerCase())) {
        return false;
      }
      if (q.isEmpty) return true;
      return a.title.toLowerCase().contains(q) ||
          a.artistName.toLowerCase().contains(q) ||
          a.id.toLowerCase().contains(q) ||
          a.tags.any((t) => t.toLowerCase().contains(q));
    }).toList();
    if (sort == 'oldest') {
      list = list.reversed.toList();
    } else if (sort == 'bookmarks') {
      list.sort((a, b) => b.bookmarkCount.compareTo(a.bookmarkCount));
    } else if (sort == 'title') {
      list.sort((a, b) => a.title.compareTo(b.title));
    }
    return list;
  }

  List<PtiloArtworkItem> _watchLaterAsArtworks(PtiloWorkspaceController c) {
    return [
      for (final item in c.watchLaterItems)
        c.knownArtworksPool.firstWhere(
          (a) => a.numericId == item.workId,
          orElse: () => PtiloArtworkItem(
            id: item.workId.toString(),
            title: item.title,
            translatedTitle: item.title,
            artistId: 'artist:${item.authorName}',
            artistName: item.authorName,
            translatedArtistName: item.authorName,
            width: 900,
            height: 1200,
            pageCount: 1,
            bookmarkCount: 0,
            tags: const [],
            topColor: const Color(0xFFB4E3EA),
            bottomColor: const Color(0xFF6DA6B0),
            artistStatus: const ArtistStatusSnapshot(
              state: ArtistRelationshipState.neutral,
            ),
            previewUrl: item.coverUrl,
          ),
        ),
    ];
  }

  Widget _buildMasonrySliverSection(
    BuildContext context,
    List<PtiloArtworkItem> items,
    String prefix,
    String emptyTitle,
    String emptySubtitle, {
    void Function(PtiloArtworkItem art)? onRemoveBadgeTap,
    String? removeTooltip,
  }) {
    final c = widget.controller;
    if (items.isEmpty) {
      return SliverToBoxAdapter(
        child: PtiloExpressiveEmptyCard(
          title: emptyTitle,
          subtitle: emptySubtitle,
          actionLabel: _searchQuery.isNotEmpty || _selectedTag != null
              ? t.ptilo.reset
              : null,
          onAction: () {
            setState(() {
              _searchQuery = '';
              _searchController.clear();
              _selectedTag = null;
              _rustMatchedIds = null;
            });
          },
        ),
      );
    }
    return SliverLayoutBuilder(
      builder: (context, constraints) {
        final cols = computeAdaptiveColumnCount(
          viewportWidth: constraints.crossAxisExtent,
          layoutMode: c.layoutMode,
          densityOffset: c.densityOffset,
        );
        return PtiloSliverMasonryGrid<PtiloArtworkItem>(
          items: items,
          columnCount: cols,
          itemBuilder: (context, art, _) {
            final card = PtiloOverlayArtworkCard(
              artwork: art,
              client: c.client,
              sourcePrefix: prefix,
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
            );
            if (onRemoveBadgeTap == null) return card;
            return Stack(
              children: [
                card,
                Positioned(
                  top: 8,
                  right: 8,
                  child: Material(
                    color: Colors.black.withValues(alpha: 0.56),
                    shape: const CircleBorder(),
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: () => onRemoveBadgeTap(art),
                      child: Tooltip(
                        message: removeTooltip ?? t.ptilo.cancel,
                        child: const SizedBox(
                          width: 28,
                          height: 28,
                          child: Icon(
                            Icons.close_rounded,
                            size: 16,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final width = VenireViewportScope.widthOf(context);
    final isPhone = width < 600;
    final padH = isPhone ? 12.0 : 22.0;

    final bookmarked = c.activeBookmarkList;
    final keptWorks = c.knownArtworksPool
        .where((a) => c.keptIds.contains(a.numericId))
        .toList(growable: false);
    final watchLaterWorks = _watchLaterAsArtworks(c);

    final activeSource = switch (_sectionIndex) {
      0 || 9 => bookmarked,
      1 => keptWorks,
      2 => watchLaterWorks,
      _ => const <PtiloArtworkItem>[],
    };
    final activeSort = switch (_sectionIndex) {
      1 => _keepSort,
      2 => _watchLaterSort,
      _ => _mirrorSort,
    };
    if (_sectionIndex == 0 ||
        _sectionIndex == 1 ||
        _sectionIndex == 2 ||
        _sectionIndex == 9) {
      final secName = switch (_sectionIndex) {
        1 => 'keep',
        2 => 'watch_later',
        9 => 'mirror',
        _ => 'bookmarks',
      };
      _syncRustLibraryFilter(activeSource, secName, activeSort);
    }

    final filteredBookmarks = _applyFilterAndSort(bookmarked, _mirrorSort);
    final filteredKeep = _applyFilterAndSort(keptWorks, _keepSort);
    final filteredWatchLater = _applyFilterAndSort(
      watchLaterWorks,
      _watchLaterSort,
    );
    final topTags = _rustTopTags.isNotEmpty
        ? _rustTopTags
        : {for (final w in watchLaterWorks) ...w.tags}.take(10).toList();

    return CustomScrollView(
      key: const ValueKey('ptilo_library_page'),
      slivers: [
        if (!widget.hideSectionHeader)
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 16, padH, 10),
            sliver: SliverToBoxAdapter(
              child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    M3EShapeContainer(
                      kind: M3EShapeKind.clover4Leaf,
                      width: 28,
                      height: 28,
                      color: scheme.primaryContainer,
                      child: Icon(
                        Icons.collections_bookmark_rounded,
                        size: 16,
                        color: scheme.onPrimaryContainer,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        t.ptilo.bookmarks_local_keep_watch_later_muted,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: (isPhone
                                ? textTheme.titleMedium
                                : textTheme.titleLarge)
                            ?.copyWith(fontWeight: FontWeight.w700),
                      ),
                    ),
                    if (_sectionIndex == 0 || _sectionIndex == 9) ...[
                      if (!isPhone) ...[
                        FilterChip(
                          selected: _novelMarkersOnly,
                          onSelected: (v) =>
                              setState(() => _novelMarkersOnly = v),
                          label: const Text('云端书签'),
                          shape: const StadiumBorder(),
                        ),
                        const SizedBox(width: 6),
                      ],
                      IconButton.filledTonal(key: const ValueKey('ptilo_library_open_mirror_sheet_btn'), onPressed: () => showPtiloBookmarkMirrorSheet(context, controller: c, onOpenDetail: widget.onOpenDetail), icon: const Icon(Icons.bookmarks_outlined, size: 17), tooltip: '本地书签镜像 & 跨源书签'),
                      const SizedBox(width: 4),
                      IconButton.filledTonal(
                        onPressed: () =>
                            showPtiloFollowingUsersDialog(context, c),
                        icon: const Icon(Icons.favorite_rounded, size: 17),
                        tooltip: t.ptilo.followed_artists,
                      ),
                      const SizedBox(width: 4),
                      IconButton.filledTonal(
                        onPressed: () => showPtiloPersonalProfileDialog(
                          context,
                          c,
                          onOpenLibrary: () =>
                              setState(() => _sectionIndex = 0),
                          onOpenFollowing: () =>
                              showPtiloFollowingUsersDialog(context, c),
                        ),
                        icon: const Icon(Icons.person_outline_rounded, size: 17),
                        tooltip: t.ptilo.homepage,
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 10),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      PtiloLibTabPill(
                        label: t.ptilo.cloud_bookmarks_bookmarked_length(
                          ph1: bookmarked.length,
                        ),
                        icon: Icons.bookmark_rounded,
                        selected: _sectionIndex == 0,
                        onTap: () => setState(() {
                          _sectionIndex = 0;
                          _rustMatchedIds = null;
                        }),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey: const ValueKey('ptilo_library_mirror_chip'),
                        label: t.ptilo.image_host_mirror,
                        icon: Icons.cloud_done_rounded,
                        selected: _sectionIndex == 9,
                        onTap: () => setState(() {
                          _sectionIndex = 9;
                          _rustMatchedIds = null;
                        }),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey: const ValueKey('ptilo_library_keep_chip'),
                        label: t.ptilo.local_keep_c_keptids_length(
                          ph1: c.keptIds.length,
                        ),
                        icon: Icons.inventory_2_rounded,
                        selected: _sectionIndex == 1,
                        onTap: () => setState(() {
                          _sectionIndex = 1;
                          _rustMatchedIds = null;
                        }),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey:
                            const ValueKey('ptilo_library_watch_later_chip'),
                        label: t.ptilo.watch_later_c_watchlateritems_length(
                          ph1: c.watchLaterItems.length,
                        ),
                        icon: Icons.watch_later_rounded,
                        selected: _sectionIndex == 2,
                        onTap: () => setState(() {
                          _sectionIndex = 2;
                          _rustMatchedIds = null;
                        }),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        label: t.ptilo.browse_history_c_browsehistory_length(
                          ph1: c.browseHistory.length,
                        ),
                        icon: Icons.history_rounded,
                        selected: _sectionIndex == 3,
                        onTap: () => setState(() => _sectionIndex = 3),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey: const ValueKey('ptilo_library_mute_chip'),
                        label: t.ptilo.mute_management_c_mutedtags_length(
                          ph1: c.mutedTags.length,
                        ),
                        icon: Icons.block_rounded,
                        selected: _sectionIndex == 4,
                        onTap: () => setState(() => _sectionIndex = 4),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey:
                            const ValueKey('ptilo_library_official_fav_chip'),
                        label: t.ptilo.official_favorite_tags_followed_artists,
                        icon: Icons.star_rounded,
                        selected: _sectionIndex == 5,
                        onTap: () => setState(() => _sectionIndex = 5),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey:
                            const ValueKey('ptilo_library_novel_rec_chip'),
                        label: t.ptilo.novels,
                        icon: Icons.menu_book_rounded,
                        selected: _sectionIndex == 6,
                        onTap: () => setState(() => _sectionIndex = 6),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey:
                            const ValueKey('ptilo_library_rec_history_chip'),
                        label: t.ptilo.recommendation_pool,
                        icon: Icons.auto_awesome_rounded,
                        selected: _sectionIndex == 7,
                        onTap: () => setState(() => _sectionIndex = 7),
                      ),
                      const SizedBox(width: 6),
                      PtiloLibTabPill(
                        pillKey: const ValueKey('ptilo_library_r18_chip'),
                        label: 'R-18',
                        icon: Icons.local_fire_department_rounded,
                        selected: _sectionIndex == 8,
                        onTap: () => setState(() => _sectionIndex = 8),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        )
        else
          const SliverToBoxAdapter(child: SizedBox(height: 12)),
        if (_sectionIndex == 0 || _sectionIndex == 9) ...[
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 10),
            sliver: SliverToBoxAdapter(
              child: PtiloMirrorControlBar(
                restrictIndex: _mirrorRestrict,
                onRestrictChanged: (v) => setState(() => _mirrorRestrict = v),
                totalCount: bookmarked.length,
                matchedCount: filteredBookmarks.length,
                sortValue: _mirrorSort,
                onToggleSort: (next) => setState(() {
                  _mirrorSort = next;
                  _rustMatchedIds = null;
                }),
                searchController: _searchController,
                onSearchChanged: (v) => setState(() {
                  _searchQuery = v;
                  _rustMatchedIds = null;
                }),
                onRefresh: c.loadBookmarksAndHistory,
                onClearFilters: () => setState(() {
                  _selectedTag = null;
                  _searchQuery = '';
                  _searchController.clear();
                  _rustMatchedIds = null;
                }),
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 96),
            sliver: _buildMasonrySliverSection(
              context,
              filteredBookmarks,
              _sectionIndex == 9 ? 'mirror' : 'bookmark',
              t.ptilo.no_bookmarked_artworks_yet_cloud_bookmarks_sync_after_signing_in_to_pixiv,
              t.ptilo.refresh_mirror,
            ),
          ),
        ],
        if (_sectionIndex == 1) ...[
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 10),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      M3EShapeContainer(
                        kind: M3EShapeKind.sunny,
                        width: 14,
                        height: 14,
                        color: scheme.primary,
                        child: const SizedBox.shrink(),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        t.ptilo.local_keep,
                        style: textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: scheme.secondaryContainer,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          '${filteredKeep.length}',
                          style: textTheme.labelSmall?.copyWith(
                            color: scheme.onSecondaryContainer,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const Spacer(),
                      ptiloConnectedTabScope(
                        context,
                        child: M3EButtonGroup(
                          type: M3EButtonGroupType.connected,
                          size: ptiloConnectedTabSize,
                          style: M3EButtonStyle.tonal,
                          selectedIndex: _keepSort == 'recent' ? 0 : 1,
                          selectionRequired: true,
                          onSelectedIndexChanged: (idx) {
                            if (idx != null) {
                              setState(() {
                                _keepSort = idx == 0 ? 'recent' : 'oldest';
                                _rustMatchedIds = null;
                              });
                            }
                          },
                          actions: const [
                            M3EButtonGroupAction(label: Text('最新留存')),
                            M3EButtonGroupAction(label: Text('最早留存')),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Card(
                    color: scheme.secondaryContainer.withValues(alpha: 0.45),
                    child: ListTile(
                      dense: true,
                      leading: const Icon(Icons.inventory_2_rounded),
                      title: Text(
                        t.ptilo.local_keep_is_fully_independent_of_pixiv_bookmarks_and_watch_later_has_no_rating_field_and_is_persisted_by_pure_kotlin,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 96),
            sliver: _buildMasonrySliverSection(
              context,
              filteredKeep,
              'keep',
              t.ptilo.no_kept_artworks_yet_click_keep_on_any_artwork_detail,
              t.ptilo.local_keep_is_fully_independent_of_pixiv_bookmarks_and_watch_later_has_no_rating_field_and_is_persisted_by_pure_kotlin,
              onRemoveBadgeTap: (art) => c.toggleKeep(art),
              removeTooltip: t.ptilo.cancel_keep,
            ),
          ),
        ],
        if (_sectionIndex == 2) ...[
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 10),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      M3EShapeContainer(
                        kind: M3EShapeKind.clover4Leaf,
                        width: 14,
                        height: 14,
                        color: scheme.primary,
                        child: const SizedBox.shrink(),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        t.ptilo.watch_later,
                        style: textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: scheme.secondaryContainer,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          '${filteredWatchLater.length}/${watchLaterWorks.length}',
                          style: textTheme.labelSmall?.copyWith(
                            color: scheme.onSecondaryContainer,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const Spacer(),
                      if (watchLaterWorks.isNotEmpty)
                        FilledButton.tonalIcon(
                          onPressed: () {
                            for (final art in filteredWatchLater) {
                              c.enqueueDownload(art);
                            }
                          },
                          style: FilledButton.styleFrom(
                            visualDensity: VisualDensity.compact,
                            shape: const StadiumBorder(),
                          ),
                          icon: const Icon(Icons.folder_rounded, size: 15),
                          label: const Text('全部下载'),
                        ),
                      const SizedBox(width: 6),
                      IconButton.filledTonal(
                        onPressed: c.hydrateFromBackend,
                        icon: const Icon(Icons.refresh_rounded, size: 17),
                        tooltip: t.ptilo.refresh,
                      ),
                    ],
                  ),
                  if (watchLaterWorks.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _searchController,
                            onChanged: (v) => setState(() {
                              _searchQuery = v;
                              _rustMatchedIds = null;
                            }),
                            decoration: InputDecoration(
                              isDense: true,
                              hintText: '在稍后再看中搜索作品/作者/标签...',
                              prefixIcon: const Icon(
                                Icons.search_rounded,
                                size: 18,
                              ),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(999),
                              ),
                            ),
                          ),
                        ),
                        if (!isPhone) ...[
                          const SizedBox(width: 8),
                          ptiloConnectedTabScope(
                            context,
                            child: M3EButtonGroup(
                              type: M3EButtonGroupType.connected,
                              size: ptiloConnectedTabSize,
                              style: M3EButtonStyle.tonal,
                              selectedIndex: switch (_watchLaterSort) {
                                'bookmarks' => 1,
                                'title' => 2,
                                _ => 0,
                              },
                              selectionRequired: true,
                              onSelectedIndexChanged: (idx) {
                                if (idx != null) {
                                  setState(() {
                                    _watchLaterSort = switch (idx) {
                                      1 => 'bookmarks',
                                      2 => 'title',
                                      _ => 'recent',
                                    };
                                    _rustMatchedIds = null;
                                  });
                                }
                              },
                              actions: [
                                const M3EButtonGroupAction(label: Text('最新')),
                                M3EButtonGroupAction(
                                  label: Text(t.ptilo.bookmark),
                                ),
                                const M3EButtonGroupAction(label: Text('名称')),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                    if (topTags.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          FilterChip(
                            selected: _selectedTag == null,
                            onSelected: (_) => setState(() {
                              _selectedTag = null;
                              _rustMatchedIds = null;
                            }),
                            label: Text(
                              t.ptilo.all_allcount(ph1: watchLaterWorks.length),
                            ),
                            shape: const StadiumBorder(),
                          ),
                          for (final tag in topTags)
                            FilterChip(
                              selected: _selectedTag == tag,
                              onSelected: (_) => setState(() {
                                _selectedTag = _selectedTag == tag ? null : tag;
                                _rustMatchedIds = null;
                              }),
                              label: Text('#$tag'),
                              shape: const StadiumBorder(),
                            ),
                        ],
                      ),
                    ],
                  ],
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 96),
            sliver: _buildMasonrySliverSection(
              context,
              filteredWatchLater,
              'watch_later',
              t.ptilo.the_watch_later_list_is_empty,
              '在浏览插画时点击「稍后再看」即可保存至本地 SQLite，无需登录或公开收藏。',
              onRemoveBadgeTap: (art) async {
                await c.client.removeWatchLater(art.numericId);
                await c.hydrateFromBackend();
              },
              removeTooltip: t.ptilo.remove_from_watch_later,
            ),
          ),
        ],
        if (_sectionIndex == 3)
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 96),
            sliver: c.browseHistory.isEmpty
                ? SliverToBoxAdapter(
                    child: PtiloExpressiveEmptyCard(
                      title: t.ptilo.no_browse_history_yet,
                      subtitle: t.ptilo.record_browse_footprint_history,
                    ),
                  )
                : SliverList.builder(
                    itemCount: c.browseHistory.length,
                    itemBuilder: (context, index) {
                      final item = c.browseHistory[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          leading: ClipRRect(
                            borderRadius: BorderRadius.circular(10),
                            child: SizedBox(
                              width: 48,
                              height: 48,
                              child: PtiloAsyncImage(
                                url: item.coverUrl,
                                client: c.client,
                                fit: BoxFit.cover,
                                fallbackIcon: Icons.history_rounded,
                              ),
                            ),
                          ),
                          title: Text(item.title),
                          subtitle: Text(
                            '${item.authorName} · ${item.pageCount}P · ID ${item.workId}',
                          ),
                        ),
                      );
                    },
                  ),
          ),
        if (_sectionIndex == 4)
          SliverPadding(
            padding: EdgeInsets.fromLTRB(padH, 0, padH, 96),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          key: const ValueKey('ptilo_mute_tag_input'),
                          controller: _muteTagController,
                          decoration: InputDecoration(
                            isDense: true,
                            hintText: t
                                .ptilo
                                .enter_tags_to_mute_auto_synced_to_the_kotlin_backend,
                            border: const OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        key: const ValueKey('ptilo_mute_tag_add_btn'),
                        onPressed: () async {
                          await c.addMuteTag(_muteTagController.text);
                          _muteTagController.clear();
                        },
                        child: Text(t.ptilo.add_mute),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final tag in c.mutedTags)
                        InputChip(
                          label: Text(t.ptilo.muted_tag(ph1: tag)),
                          onDeleted: () => c.removeMuteTag(tag),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        if (_sectionIndex == 5)
          SliverFillRemaining(
            child: PtiloOfficialFavoritesPane(
              controller: c,
              onOpenArtist: (id, name) {
                if (widget.onOpenArtist != null) {
                  widget.onOpenArtist!(id, name);
                } else {
                  c.openArtistBubble(id, name);
                }
              },
            ),
          ),
        if (_sectionIndex == 6)
          SliverFillRemaining(
            child: PtiloNovelRecommendationView(
              controller: c,
              onOpenDetail: widget.onOpenDetail,
            ),
          ),
        if (_sectionIndex == 7)
          SliverFillRemaining(
            child: PtiloRecommendationHistoryView(
              settingsStore: widget.settingsStore,
              controller: c,
              onOpenDetail: widget.onOpenDetail,
            ),
          ),
        if (_sectionIndex == 8)
          SliverFillRemaining(
            child: PtiloR18View(
              controller: c,
              settingsStore:
                  widget.settingsStore ?? PtiloSettingsStore(client: c.client),
              onOpenDetail: widget.onOpenDetail,
              onOpenArtist: (id, name) {
                if (widget.onOpenArtist != null) {
                  widget.onOpenArtist!(id, name);
                } else {
                  c.openArtistBubble(id, name);
                }
              },
            ),
          ),
      ],
    );
  }
}
