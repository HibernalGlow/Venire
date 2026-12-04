import 'package:flutter/material.dart';

import 'ptilo_async_image.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_workspace_controller.dart';

/// 关注动态视图（真实瀑布流作品卡片 + 媒体透镜 + 懒加载更多）。
class PtiloFollowingView extends StatelessWidget {
  const PtiloFollowingView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    required this.onOpenArtist,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName) onOpenArtist;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final items = controller.activeFollowingList.where((art) {
      if (controller.mediaLens != PtiloMediaLens.all &&
          art.mediaType != controller.mediaLens) {
        return false;
      }
      return true;
    }).toList(growable: false);

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            Icon(Icons.dynamic_feed_rounded, color: scheme.primary),
            const SizedBox(width: 8),
            Text(
              '关注动态（本地镜像筛选）',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const Spacer(),
            if (controller.loadingFollowing)
              const SizedBox(
                width: 18,
                height: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            const SizedBox(width: 8),
            FilledButton.tonalIcon(
              onPressed: () => controller.loadFollowingFeed(refresh: true),
              icon: const Icon(Icons.refresh_rounded, size: 16),
              label: const Text('刷新'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final lens in PtiloMediaLens.values)
              ChoiceChip(
                label: Text(lens.label),
                selected: controller.mediaLens == lens,
                onSelected: (_) => controller.setMediaLens(lens),
              ),
          ],
        ),
        const SizedBox(height: 14),
        if (items.isEmpty && !controller.loadingFollowing)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                children: [
                  Icon(
                    Icons.people_outline_rounded,
                    size: 36,
                    color: scheme.onSurfaceVariant,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    controller.authStatus?.authenticated == false
                        ? '请先在「我的」登录 Pixiv 账号以拉取关注画师最新动态'
                        : '当前筛选下暂无关注动态，可点击右上角刷新',
                    style: TextStyle(color: scheme.onSurfaceVariant),
                  ),
                ],
              ),
            ),
          )
        else
          LayoutBuilder(
            builder: (context, constraints) {
              final cols = computeAdaptiveColumnCount(
                viewportWidth: constraints.maxWidth,
                layoutMode: controller.layoutMode,
                densityOffset: controller.densityOffset,
              );
              return PtiloMasonryGrid<PtiloArtworkItem>(
                items: items,
                columnCount: cols,
                aspectRatioOf: (art) => computePtiloAspectRatio(
                  width: art.width,
                  height: art.height,
                  mode: controller.cardAspectMode,
                ),
                extraHeightWeight:
                    controller.cardInfoStyle == PtiloCardInfoStyle.below
                    ? 0.35
                    : 0.0,
                itemBuilder: (context, art, _) => PtiloOverlayArtworkCard(
                  artwork: art,
                  client: controller.client,
                  sourcePrefix: 'following',
                  bookmarkCue: controller.bookmarkCue,
                  bookmarked: controller.bookmarkedIds.contains(art.id),
                  isKept: controller.keptIds.contains(art.numericId),
                  infoStyle: controller.cardInfoStyle,
                  enableMultiCarousel: controller.masonryMultiImageCarousel,
                  aspectRatio: computePtiloAspectRatio(
                    width: art.width,
                    height: art.height,
                    mode: controller.cardAspectMode,
                  ),
                  favoriteTags: controller.favoriteTags,
                  blockedTags: controller.mutedTags.toSet(),
                  onOpenDetail: () => onOpenDetail(art),
                  onToggleBookmark: () => controller.toggleBookmark(art),
                  onOpenArtist: () => onOpenArtist(art.artistId, art.artistName),
                  onQuickDownload: () => controller.enqueueDownload(art),
                ),
              );
            },
          ),
        if (controller.followingNextCursor != null) ...[
          const SizedBox(height: 16),
          Center(
            child: FilledButton.tonal(
              onPressed: controller.loadingFollowing
                  ? null
                  : () => controller.loadFollowingFeed(refresh: false),
              child: const Text('加载更多关注作品'),
            ),
          ),
        ],
      ],
    );
  }
}

/// 个人收藏库：云端收藏（瀑布流）/ 本地留存 Keep（瀑布流）/ 稍后再看 / 浏览历史 / 屏蔽规则管理。
class PtiloLibraryView extends StatefulWidget {
  const PtiloLibraryView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onOpenArtist,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final void Function(String artistId, String artistName)? onOpenArtist;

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

  Widget _buildMasonrySection(
    BuildContext context,
    List<PtiloArtworkItem> items,
    String prefix,
    String emptyHint,
  ) {
    final c = widget.controller;
    if (items.isEmpty) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Center(child: Text(emptyHint)),
        ),
      );
    }
    return LayoutBuilder(
      builder: (context, constraints) {
        final cols = computeAdaptiveColumnCount(
          viewportWidth: constraints.maxWidth,
          layoutMode: c.layoutMode,
          densityOffset: c.densityOffset,
        );
        return PtiloMasonryGrid<PtiloArtworkItem>(
          items: items,
          columnCount: cols,
          aspectRatioOf: (art) => computePtiloAspectRatio(
            width: art.width,
            height: art.height,
            mode: c.cardAspectMode,
          ),
          extraHeightWeight:
              c.cardInfoStyle == PtiloCardInfoStyle.below ? 0.35 : 0.0,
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

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Row(
          children: [
            Icon(Icons.collections_bookmark_rounded, color: scheme.primary),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                '收藏 · 本地留存 Keep · 稍后再看 · 屏蔽',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            FilledButton.tonalIcon(
              onPressed: c.loadBookmarksAndHistory,
              icon: const Icon(Icons.sync_rounded, size: 16),
              label: const Text('刷新镜像'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            ChoiceChip(
              label: Text('云端收藏 (${bookmarked.length})'),
              selected: _sectionIndex == 0,
              onSelected: (_) => setState(() => _sectionIndex = 0),
            ),
            ChoiceChip(
              key: const ValueKey('ptilo_library_keep_chip'),
              label: Text('本地留存 Keep (${c.keptIds.length})'),
              selected: _sectionIndex == 1,
              onSelected: (_) => setState(() => _sectionIndex = 1),
            ),
            ChoiceChip(
              label: Text('稍后再看 (${c.watchLaterItems.length})'),
              selected: _sectionIndex == 2,
              onSelected: (_) => setState(() => _sectionIndex = 2),
            ),
            ChoiceChip(
              label: Text('浏览历史 (${c.browseHistory.length})'),
              selected: _sectionIndex == 3,
              onSelected: (_) => setState(() => _sectionIndex = 3),
            ),
            ChoiceChip(
              key: const ValueKey('ptilo_library_mute_chip'),
              label: Text('屏蔽管理 (${c.mutedTags.length})'),
              selected: _sectionIndex == 4,
              onSelected: (_) => setState(() => _sectionIndex = 4),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (_sectionIndex == 0)
          _buildMasonrySection(
            context,
            bookmarked,
            'bookmark',
            '暂无收藏作品（登录 Pixiv 账号后将同步云端收藏）',
          ),
        if (_sectionIndex == 1) ...[
          Card(
            color: scheme.secondaryContainer.withValues(alpha: 0.45),
            child: const ListTile(
              leading: Icon(Icons.inventory_2_rounded),
              title: Text('本地留存（Keep）完全独立于 Pixiv 收藏与稍后再看，无评分字段，由纯血 Kotlin 持久化'),
            ),
          ),
          const SizedBox(height: 10),
          _buildMasonrySection(
            context,
            keptWorks,
            'keep',
            '暂无已留存作品，可在任意作品详情中点击「留存 Keep」',
          ),
        ],
        if (_sectionIndex == 2) ...[
          if (c.watchLaterItems.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: Text('稍后再看列表为空')),
              ),
            ),
          for (final item in c.watchLaterItems)
            Card(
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
                  tooltip: '移出稍后再看',
                  icon: const Icon(Icons.delete_outline_rounded),
                  onPressed: () async {
                    await c.client.removeWatchLater(item.workId);
                    await c.hydrateFromBackend();
                  },
                ),
              ),
            ),
        ],
        if (_sectionIndex == 3) ...[
          if (c.browseHistory.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: Text('暂无浏览历史')),
              ),
            ),
          for (final item in c.browseHistory)
            Card(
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
            ),
        ],
        if (_sectionIndex == 4) ...[
          Row(
            children: [
              Expanded(
                child: TextField(
                  key: const ValueKey('ptilo_mute_tag_input'),
                  controller: _muteTagController,
                  decoration: const InputDecoration(
                    isDense: true,
                    hintText: '输入要屏蔽的标签（自动同步至 Kotlin 后端）',
                    border: OutlineInputBorder(),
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
                child: const Text('添加屏蔽'),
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
                  label: Text('已屏蔽 #$tag'),
                  onDeleted: () => c.removeMuteTag(tag),
                ),
            ],
          ),
        ],
      ],
    );
  }
}
