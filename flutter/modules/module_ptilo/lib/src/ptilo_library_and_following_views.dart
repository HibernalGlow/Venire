import 'package:flutter/material.dart';

import 'ptilo_workspace_controller.dart';

/// 关注动态与本地关注镜像视图。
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
    final followedWorks = PtiloWorkspaceController.catalog
        .where((a) => controller.followedArtistIds.contains(a.artistId))
        .toList(growable: false);
    final followedArtists = <String, String>{};
    for (final art in followedWorks) {
      followedArtists[art.artistId] = art.artistName;
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '关注动态（本地镜像筛选）',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final entry in followedArtists.entries)
              ActionChip(
                avatar: const Icon(Icons.person_rounded, size: 16),
                label: Text(entry.value),
                onPressed: () => onOpenArtist(entry.key, entry.value),
              ),
          ],
        ),
        const SizedBox(height: 12),
        for (final art in followedWorks)
          Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              title: Text(
                art.displayTitle(
                  controller.translationStyle,
                  controller.translationEnabled,
                ),
              ),
              subtitle: Text('${art.artistName} · ${art.mediaType.label} · ${art.pageCount}P'),
              trailing: FilledButton.tonal(
                onPressed: () => onOpenDetail(art),
                child: const Text('查看'),
              ),
              onTap: () => onOpenDetail(art),
            ),
          ),
      ],
    );
  }
}

/// 个人资产中心：Pixiv 收藏 / 本地留存 Keep（完全独立）/ 稍后再看 / 收藏标签 / 屏蔽管理。
class PtiloLibraryView extends StatefulWidget {
  const PtiloLibraryView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;

  @override
  State<PtiloLibraryView> createState() => _PtiloLibraryViewState();
}

class _PtiloLibraryViewState extends State<PtiloLibraryView> {
  int _section = 0;
  final TextEditingController _muteTagController = TextEditingController();

  @override
  void dispose() {
    _muteTagController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final bookmarked = PtiloWorkspaceController.catalog
        .where((a) => c.bookmarkedIds.contains(a.id))
        .toList(growable: false);
    final kept = PtiloWorkspaceController.catalog
        .where((a) => c.keptIds.contains(a.numericId))
        .toList(growable: false);

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
      children: [
        Text(
          '收藏 · 本地留存 Keep · 稍后再看 · 屏蔽',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            ChoiceChip(
              label: Text('Pixiv 收藏 (${bookmarked.length})'),
              selected: _section == 0,
              onSelected: (_) => setState(() => _section = 0),
            ),
            ChoiceChip(
              key: const ValueKey('ptilo_library_keep_chip'),
              label: Text('本地留存 Keep (${kept.length})'),
              selected: _section == 1,
              onSelected: (_) => setState(() => _section = 1),
            ),
            ChoiceChip(
              label: Text('稍后再看 (${c.watchLaterItems.length})'),
              selected: _section == 2,
              onSelected: (_) => setState(() => _section = 2),
            ),
            ChoiceChip(
              label: Text('收藏标签 (${c.favoriteTags.length})'),
              selected: _section == 3,
              onSelected: (_) => setState(() => _section = 3),
            ),
            ChoiceChip(
              key: const ValueKey('ptilo_library_mute_chip'),
              label: Text('屏蔽管理 (${c.mutedTags.length})'),
              selected: _section == 4,
              onSelected: (_) => setState(() => _section = 4),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (_section == 0) ...[
          for (final art in bookmarked)
            Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(art.title),
                subtitle: Text('${art.artistName} · #${art.tags.join(' #')}'),
                trailing: IconButton(
                  icon: const Icon(Icons.favorite, color: Colors.redAccent),
                  onPressed: () => c.toggleBookmark(art),
                ),
                onTap: () => widget.onOpenDetail(art),
              ),
            ),
        ] else if (_section == 1) ...[
          const Padding(
            padding: EdgeInsets.only(bottom: 8),
            child: Text('本地留存（Keep）完全独立于 Pixiv 收藏与稍后再看，无数字评分，由纯血 Kotlin 后端持久化。'),
          ),
          for (final art in kept)
            Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: const Icon(Icons.bookmark_added_rounded),
                title: Text(art.title),
                subtitle: Text('${art.artistName} · ID ${art.id}'),
                trailing: TextButton(
                  onPressed: () => c.toggleKeep(art),
                  child: const Text('移出留存'),
                ),
                onTap: () => widget.onOpenDetail(art),
              ),
            ),
        ] else if (_section == 2) ...[
          for (final item in c.watchLaterItems)
            Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: const Icon(Icons.watch_later_outlined),
                title: Text(item.title),
                subtitle: Text('${item.authorName} · #${item.workId}'),
                trailing: IconButton(
                  icon: const Icon(Icons.close_rounded),
                  onPressed: () async {
                    await c.client.removeWatchLater(item.workId);
                    await c.hydrateFromBackend();
                  },
                ),
              ),
            ),
        ] else if (_section == 3) ...[
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final tag in c.favoriteTags)
                InputChip(
                  label: Text('#$tag'),
                  onDeleted: () => c.toggleFavoriteTag(tag),
                ),
            ],
          ),
        ] else ...[
          Row(
            children: [
              Expanded(
                child: TextField(
                  key: const ValueKey('ptilo_mute_tag_input'),
                  controller: _muteTagController,
                  decoration: const InputDecoration(
                    isDense: true,
                    hintText: '输入要屏蔽的标签（如 AI生成）',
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
