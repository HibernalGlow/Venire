import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_async_image.dart';
import 'ptilo_extra_pages_and_panes.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_following_view.dart' show PtiloFollowingView;

/// 个人收藏库：云端收藏（瀑布流）/ 本地留存 Keep（瀑布流）/ 稍后再看 / 浏览历史 / 屏蔽规则管理。
class PtiloLibraryView extends StatefulWidget {
  const PtiloLibraryView({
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
  State<PtiloLibraryView> createState() => _PtiloLibraryViewState();
}

class _PtiloLibraryViewState extends State<PtiloLibraryView> {
  int _sectionIndex = 0; // 0: 收藏, 1: Keep, 2: 稍后再看, 3: 历史, 4: 屏蔽
  final TextEditingController _muteTagController = TextEditingController();

  @override
  void dispose() {
    _muteTagController.dispose();
    super.dispose();
  }

  Widget _buildMasonrySliverSection(
    BuildContext context,
    List<PtiloArtworkItem> items,
    String prefix,
    String emptyHint,
  ) {
    final c = widget.controller;
    if (items.isEmpty) {
      return SliverToBoxAdapter(
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Center(child: Text(emptyHint)),
          ),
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
          itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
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
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final bookmarked = c.activeBookmarkList;
    final keptWorks = c.knownArtworksPool
        .where((a) => c.keptIds.contains(a.numericId))
        .toList(growable: false);

    return CustomScrollView(
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 14),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Icon(
                      Icons.collections_bookmark_rounded,
                      color: scheme.primary,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        t.ptilo.bookmarks_local_keep_watch_later_muted,
                        style: Theme.of(context).textTheme.headlineSmall
                            ?.copyWith(fontWeight: FontWeight.w700),
                      ),
                    ),
                    FilledButton.tonalIcon(
                      onPressed: c.loadBookmarksAndHistory,
                      icon: const Icon(Icons.sync_rounded, size: 16),
                      label: Text(t.ptilo.refresh_mirror),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    ChoiceChip(
                      label: Text(
                        t.ptilo.cloud_bookmarks_bookmarked_length(
                          ph1: bookmarked.length,
                        ),
                      ),
                      selected: _sectionIndex == 0,
                      onSelected: (_) => setState(() => _sectionIndex = 0),
                    ),
                    ChoiceChip(
                      key: const ValueKey('ptilo_library_keep_chip'),
                      label: Text(
                        t.ptilo.local_keep_c_keptids_length(
                          ph1: c.keptIds.length,
                        ),
                      ),
                      selected: _sectionIndex == 1,
                      onSelected: (_) => setState(() => _sectionIndex = 1),
                    ),
                    ChoiceChip(
                      label: Text(
                        t.ptilo.watch_later_c_watchlateritems_length(
                          ph1: c.watchLaterItems.length,
                        ),
                      ),
                      selected: _sectionIndex == 2,
                      onSelected: (_) => setState(() => _sectionIndex = 2),
                    ),
                    ChoiceChip(
                      label: Text(
                        t.ptilo.browse_history_c_browsehistory_length(
                          ph1: c.browseHistory.length,
                        ),
                      ),
                      selected: _sectionIndex == 3,
                      onSelected: (_) => setState(() => _sectionIndex = 3),
                    ),
                    ChoiceChip(
                      key: const ValueKey('ptilo_library_mute_chip'),
                      label: Text(
                        t.ptilo.mute_management_c_mutedtags_length(
                          ph1: c.mutedTags.length,
                        ),
                      ),
                      selected: _sectionIndex == 4,
                      onSelected: (_) => setState(() => _sectionIndex = 4),
                    ),
                    ChoiceChip(
                      key: const ValueKey('ptilo_library_official_fav_chip'),
                      label: const Text('官方收藏与画师'),
                      selected: _sectionIndex == 5,
                      onSelected: (_) => setState(() => _sectionIndex = 5),
                    ),
                    ChoiceChip(
                      key: const ValueKey('ptilo_library_novel_rec_chip'),
                      label: const Text('小说推荐'),
                      selected: _sectionIndex == 6,
                      onSelected: (_) => setState(() => _sectionIndex = 6),
                    ),
                    ChoiceChip(
                      key: const ValueKey('ptilo_library_rec_history_chip'),
                      label: const Text('推荐历史'),
                      selected: _sectionIndex == 7,
                      onSelected: (_) => setState(() => _sectionIndex = 7),
                    ),
                    ChoiceChip(
                      key: const ValueKey('ptilo_library_r18_chip'),
                      label: const Text('R-18 频道'),
                      selected: _sectionIndex == 8,
                      onSelected: (_) => setState(() => _sectionIndex = 8),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        if (_sectionIndex == 0)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 96),
            sliver: _buildMasonrySliverSection(
              context,
              bookmarked,
              'bookmark',
              t
                  .ptilo
                  .no_bookmarked_artworks_yet_cloud_bookmarks_sync_after_signing_in_to_pixiv,
            ),
          ),
        if (_sectionIndex == 1) ...[
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
            sliver: SliverToBoxAdapter(
              child: Card(
                color: scheme.secondaryContainer.withValues(alpha: 0.45),
                child: ListTile(
                  leading: const Icon(Icons.inventory_2_rounded),
                  title: Text(
                    t
                        .ptilo
                        .local_keep_is_fully_independent_of_pixiv_bookmarks_and_watch_later_has_no_rating_field_and_is_persisted_by_pure_kotlin,
                  ),
                ),
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 96),
            sliver: _buildMasonrySliverSection(
              context,
              keptWorks,
              'keep',
              t.ptilo.no_kept_artworks_yet_click_keep_on_any_artwork_detail,
            ),
          ),
        ],
        if (_sectionIndex == 2)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 96),
            sliver: c.watchLaterItems.isEmpty
                ? SliverToBoxAdapter(
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Center(
                          child: Text(t.ptilo.the_watch_later_list_is_empty),
                        ),
                      ),
                    ),
                  )
                : SliverList.builder(
                    itemCount: c.watchLaterItems.length,
                    itemBuilder: (context, index) {
                      final item = c.watchLaterItems[index];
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
                                fallbackIcon: Icons.watch_later_outlined,
                              ),
                            ),
                          ),
                          title: Text(item.title),
                          subtitle: Text(
                            '${item.authorName} · ID ${item.workId} · ${item.workType}',
                          ),
                          trailing: IconButton(
                            tooltip: t.ptilo.remove_from_watch_later,
                            icon: const Icon(Icons.delete_outline_rounded),
                            onPressed: () async {
                              await c.client.removeWatchLater(item.workId);
                              await c.hydrateFromBackend();
                            },
                          ),
                        ),
                      );
                    },
                  ),
          ),
        if (_sectionIndex == 3)
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 96),
            sliver: c.browseHistory.isEmpty
                ? SliverToBoxAdapter(
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Center(
                          child: Text(t.ptilo.no_browse_history_yet),
                        ),
                      ),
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
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 96),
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
