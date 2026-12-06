import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:flutter/services.dart';

import 'ptilo_workspace_controller.dart';

/// 1:1 对齐原版 `PtiloSeriesDialog.kt`：系列目录与章节快速跳转。
Future<void> showPtiloSeriesDialog(
  BuildContext context, {
  required String seriesTitle,
  required String authorName,
  required List<({String id, String title, String summary})> chapters,
  required ValueChanged<String> onOpenChapter,
}) {
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_series_dialog'),
      title: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(seriesTitle),
          Text(
            t.ptilo.authorname_chapters_length_chapters(
              ph1: authorName,
              ph2: chapters.length,
            ),
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ),
      content: SizedBox(
        width: 460,
        height: 320,
        child: chapters.isEmpty
            ? Center(child: Text(t.ptilo.no_series_chapters_yet))
            : ListView.separated(
                itemCount: chapters.length,
                separatorBuilder: (_, _) => const SizedBox(height: 6),
                itemBuilder: (context, idx) {
                  final ch = chapters[idx];
                  return ListTile(
                    dense: true,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                    tileColor: Theme.of(context)
                        .colorScheme
                        .surfaceContainerLow,
                    leading: CircleAvatar(
                      radius: 13,
                      child: Text('${idx + 1}'),
                    ),
                    title: Text(ch.title),
                    subtitle: Text(
                      ch.summary,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    onTap: () {
                      Navigator.of(context).pop();
                      onOpenChapter(ch.id);
                    },
                  );
                },
              ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.close),
        ),
      ],
    ),
  );
}

/// 1:1 对齐原版 `PtiloReverseSearchDialog.kt`：以图搜图引擎跳转与链接复制。
Future<void> showPtiloReverseSearchDialog(
  BuildContext context, {
  required String artworkTitle,
  required String imageUrl,
}) {
  final engines = [
    ('SauceNAO', Uri.https('saucenao.com', '/search.php', {'url': imageUrl})),
    (
      'ASCII2D',
      Uri.https('ascii2d.net', '/search/url/${Uri.encodeComponent(imageUrl)}'),
    ),
    ('IQDB', Uri.https('iqdb.org', '/', {'url': imageUrl})),
    ('Trace.moe', Uri.https('trace.moe', '/', {'url': imageUrl})),
  ];
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_reverse_search_dialog'),
      title: Text(t.ptilo.search_by_image_artworktitle(ph1: artworkTitle)),
      content: SizedBox(
        width: 440,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final e in engines)
              ListTile(
                dense: true,
                leading: const Icon(Icons.image_search_rounded),
                title: Text(e.$1),
                subtitle: Text(
                  e.$2.toString(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                trailing: IconButton(
                  tooltip: t.ptilo.copy_search_link,
                  icon: const Icon(Icons.copy_rounded, size: 18),
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: e.$2.toString()));
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          t.ptilo.copied_e_1_search_link(ph1: e.$1),
                        ),
                      ),
                    );
                  },
                ),
              ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.close),
        ),
      ],
    ),
  );
}

/// 1:1 对齐原版 `PtiloTagWorkspaceDialog.kt`：收藏标签、黑名单与一键检索。
Future<void> showPtiloTagWorkspaceDialog(
  BuildContext context,
  PtiloWorkspaceController controller, {
  required ValueChanged<String> onSearchTag,
}) {
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_tag_workspace_dialog'),
      title: Text(t.ptilo.tag_workbench_favorite_tags_mute_rules),
      content: SizedBox(
        width: 480,
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                t.ptilo.favorite_tags_controller_favoritetags_length(
                  ph1: controller.favoriteTags.length,
                ),
                style: Theme.of(context).textTheme.labelLarge
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final tag in controller.favoriteTags)
                    ActionChip(
                      label: Text('#$tag'),
                      onPressed: () {
                        Navigator.of(context).pop();
                        onSearchTag(tag);
                      },
                    ),
                ],
              ),
              const Divider(height: 22),
              Text(
                t.ptilo.muted_tags_controller_mutedtags_length(
                  ph1: controller.mutedTags.length,
                ),
                style: Theme.of(context).textTheme.labelLarge
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              if (controller.mutedTags.isEmpty)
                Text(t.ptilo.no_muted_tags_yet)
              else
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final tag in controller.mutedTags)
                      InputChip(
                        label: Text('#$tag'),
                        onDeleted: () => controller.removeMuteTag(tag),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.close),
        ),
      ],
    ),
  );
}

/// 1:1 对齐原版 `PtiloSubscriptionCenterDialog.kt` & `PtiloFollowingExportSheet.kt`。
Future<void> showPtiloSubscriptionCenterDialog(
  BuildContext context,
  PtiloWorkspaceController controller,
) {
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_subscription_center_dialog'),
      title: Text(t.ptilo.subscription_center_followed_artist_export),
      content: SizedBox(
        width: 460,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t.ptilo
                  .on_demand_tag_pool_subscriptions_controller_localpools_length(
                    ph1: controller.localPools.length,
                  ),
            ),
            const SizedBox(height: 6),
            Text(
              t.ptilo
                  .following_feed_loaded_controller_activefollowinglist_length(
                    ph1: controller.activeFollowingList.length,
                  ),
            ),
            const SizedBox(height: 12),
            FilledButton.tonalIcon(
              key: const ValueKey('ptilo_following_export_btn'),
              onPressed: () {
                final ids = {
                  for (final a in controller.activeFollowingList)
                    '${a.artistId}\t${a.artistName}',
                }.join('\n');
                Clipboard.setData(ClipboardData(text: ids));
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(
                      t.ptilo.followed_artist_list_copied_to_clipboard,
                    ),
                  ),
                );
              },
              icon: const Icon(Icons.download_rounded, size: 16),
              label: Text(t.ptilo.export_followed_artist_list),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.close),
        ),
      ],
    ),
  );
}
