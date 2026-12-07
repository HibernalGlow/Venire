import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:flutter/services.dart';
import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_settings_l10n.dart';
import 'ptilo_settings_sections.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_settings_feature_dialog_parts.dart'
    show
        showPtiloArtistDialog,
        showPtiloPrimeTagsDialog,
        showPtiloRankingDatePickerDialog,
        showPtiloRecommendedArtistsDialog;

/// 1:1 对齐 `60_dialog_series` (`PtiloSeriesDialog.kt`)：系列目录与章节快速跳转 / 空态占位。
Future<void> showPtiloSeriesDialog(
  BuildContext context, {
  required String seriesTitle,
  required String authorName,
  required List<({String id, String title, String summary})> chapters,
  required ValueChanged<String> onOpenChapter,
  String seriesId = '900',
}) {
  return showVenireOverlay<void>(
    context: context,
    builder: (context) {
      final scheme = Theme.of(context).colorScheme;
      final tt = Theme.of(context).textTheme;
      return PtiloExpressiveDialogShell(
        key: const ValueKey('ptilo_series_dialog'),
        title: seriesTitle,
        subtitle:
            '${ptiloSettingTranslations(context).ptilo.series} #$seriesId · ${t.ptilo.authorname_chapters_length_chapters(ph1: authorName, ph2: chapters.length)}',
        maxWidth: 560,
        child: chapters.isEmpty
            ? Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 48),
                alignment: Alignment.center,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: scheme.tertiaryContainer,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.refresh_rounded,
                        color: scheme.onTertiaryContainer,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      ptiloL10n(
                        context,
                        '该系列暂无公开作品',
                        'No public works in this series',
                      ),
                      style: tt.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      ptiloL10n(
                        context,
                        '请稍后重试或切换账号查看。',
                        'Please retry later or switch account.',
                      ),
                      style: tt.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (var idx = 0; idx < chapters.length; idx++)
                    PtiloSegmentedTile(
                      index: idx,
                      count: chapters.length,
                      onTap: () {
                        Navigator.of(context).pop();
                        onOpenChapter(chapters[idx].id);
                      },
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 13,
                            backgroundColor: scheme.primaryContainer,
                            child: Text(
                              '${idx + 1}',
                              style: tt.labelSmall?.copyWith(
                                color: scheme.onPrimaryContainer,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  chapters[idx].title,
                                  style: tt.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                Text(
                                  chapters[idx].summary,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: tt.bodySmall?.copyWith(
                                    color: scheme.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
      );
    },
  );
}

/// 1:1 对齐 `66_dialog_mute` (`PtiloMuteDialog.kt`)：快捷屏蔽规则弹窗。
Future<void> showPtiloMuteDialog(
  BuildContext context,
  PtiloWorkspaceController controller, {
  required PtiloArtworkItem artwork,
}) {
  final customTagCtrl = TextEditingController();

  return showVenireOverlay<void>(
    context: context,
    builder: (ctx) => ListenableBuilder(
      listenable: controller,
      builder: (ctx, _) {
        final scheme = Theme.of(ctx).colorScheme;
        final tt = Theme.of(ctx).textTheme;
        final artistUid = artwork.numericArtistId;
        final workId = artwork.numericId;
        final artistMuted =
            artistUid > 0 && controller.mutedUserIds.contains(artistUid);
        final workMuted =
            workId > 0 && controller.mutedWorkIds.contains(workId);
        return PtiloExpressiveDialogShell(
          key: const ValueKey('ptilo_mute_dialog'),
          title: ptiloL10n(ctx, '快捷屏蔽规则', 'Quick Mute Rules'),
          maxWidth: 460,
          footer: SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: Text(t.ptilo.done),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 作品迷你摘要卡
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: ptiloSettingsCardBackground(scheme),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(10),
                        gradient: LinearGradient(
                          colors: [artwork.topColor, artwork.bottomColor],
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            artwork.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: tt.titleSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            '${ptiloL10n(ctx, '作者', 'Artist')}: ${artwork.artistName} (UID: ${artwork.artistId})',
                            style: tt.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const Divider(height: 22),
              Text(
                ptiloL10n(ctx, '画师屏蔽', 'Mute Artist'),
                style: tt.labelLarge?.copyWith(
                  color: scheme.primary,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          artwork.artistName,
                          style: tt.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          'UID: ${artwork.artistId}',
                          style: tt.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton(
                    key: const ValueKey('ptilo_mute_artist_btn'),
                    onPressed: artistUid <= 0
                        ? null
                        : () => artistMuted
                              ? controller.unmuteUser(artistUid)
                              : controller.muteUser(
                                  artistUid,
                                  userName: artwork.artistName,
                                ),
                    style: artistMuted
                        ? FilledButton.styleFrom(
                            backgroundColor: scheme.errorContainer,
                            foregroundColor: scheme.onErrorContainer,
                          )
                        : null,
                    child: Text(
                      artistMuted
                          ? ptiloL10n(ctx, '已屏蔽', 'Muted')
                          : ptiloL10n(ctx, '屏蔽此画师', 'Mute Artist'),
                    ),
                  ),
                ],
              ),
              const Divider(height: 22),
              Text(
                ptiloL10n(ctx, '单品屏蔽', 'Mute Artwork'),
                style: tt.labelLarge?.copyWith(
                  color: scheme.primary,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          artwork.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: tt.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          'Work ID: ${artwork.id}',
                          style: tt.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton(
                    key: const ValueKey('ptilo_mute_work_btn'),
                    onPressed: workId <= 0
                        ? null
                        : () => workMuted
                              ? controller.unmuteWork(
                                  workId,
                                  workType: artwork.mediaType.apiValue,
                                )
                              : controller.muteWork(
                                  workId,
                                  workType: artwork.mediaType.apiValue,
                                  title: artwork.title,
                                ),
                    style: workMuted
                        ? FilledButton.styleFrom(
                            backgroundColor: scheme.errorContainer,
                            foregroundColor: scheme.onErrorContainer,
                          )
                        : null,
                    child: Text(
                      workMuted
                          ? ptiloL10n(ctx, '已屏蔽', 'Muted')
                          : ptiloL10n(ctx, '屏蔽此作品', 'Mute Work'),
                    ),
                  ),
                ],
              ),
              const Divider(height: 22),
              Text(
                ptiloL10n(
                  ctx,
                  '标签屏蔽 (点击加入/移出黑名单)',
                  'Tag Mute (Tap to toggle)',
                ),
                style: tt.labelLarge?.copyWith(
                  color: scheme.primary,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final tag in artwork.tags)
                    FilterChip(
                      label: Text('#$tag'),
                      selected: controller.mutedTags.any(
                        (m) => m.trim().toLowerCase() ==
                            tag.trim().toLowerCase(),
                      ),
                      onSelected: (sel) {
                        if (sel) {
                          controller.addMuteTag(tag);
                        } else {
                          controller.removeMuteTag(tag);
                        }
                      },
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: customTagCtrl,
                      decoration: InputDecoration(
                        isDense: true,
                        hintText: ptiloL10n(
                          ctx,
                          '输入自定义标签...',
                          'Custom tag...',
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton.tonal(
                    onPressed: () async {
                      final tag = customTagCtrl.text.trim();
                      if (tag.isEmpty) return;
                      await controller.addMuteTag(tag);
                      customTagCtrl.clear();
                    },
                    child: Text(t.ptilo.add),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    ),
  );
}

/// 1:1 对齐 `67_dialog_reverse_search` (`PtiloReverseSearchDialog.kt`)：
/// 6 大反向识图引擎（SauceNAO / Ascii2D / IQDB / TinEye / Google Lens / Yandex Visual）+ 一键全搜。
Future<void> showPtiloReverseSearchDialog(
  BuildContext context, {
  required String artworkTitle,
  required String imageUrl,
  String authorName = '街子まき',
  String dimensions = '1000x1480',
}) {
  final encoded = Uri.encodeComponent(imageUrl);
  final engines = [
    (
      name: 'SauceNAO',
      badge: '二次元首选',
      desc: '二次元插画与 Pixiv/Danbooru 综合高精度索引',
      url: 'https://saucenao.com/search.php?db=999&url=$encoded',
    ),
    (
      name: 'Ascii2D (二次元画像)',
      badge: '推特/P站',
      desc: '专攻 Pixiv 与 Twitter(X) 的色调/特征回溯比对',
      url: 'https://ascii2d.net/search/url/$encoded',
    ),
    (
      name: 'IQDB',
      badge: 'Booru图库',
      desc: 'Danbooru / Konachan / yande.re 动漫图库多合一比对',
      url: 'https://iqdb.org/?url=$encoded',
    ),
    (
      name: 'TinEye',
      badge: '指纹比对',
      desc: '全球精准图像指纹比对原图与改图出处',
      url: 'https://tineye.com/search?url=$encoded',
    ),
    (
      name: 'Google 智慧镜头 (Lens)',
      badge: '全网检索',
      desc: '谷歌多模态视觉识别与全网源网页追溯',
      url: 'https://lens.google.com/uploadbyurl?url=$encoded',
    ),
    (
      name: 'Yandex Visual',
      badge: '视觉比对',
      desc: 'Yandex 高灵敏度相似图像与插画比对',
      url: 'https://yandex.com/images/search?rpt=imageview&url=$encoded',
    ),
  ];

  return showVenireOverlay<void>(
    context: context,
    builder: (ctx) {
      final scheme = Theme.of(ctx).colorScheme;
      final tt = Theme.of(ctx).textTheme;
      return PtiloExpressiveDialogShell(
        key: const ValueKey('ptilo_reverse_search_dialog'),
        title: ptiloL10n(ctx, '以图搜图 (Reverse Search)', 'Reverse Image Search'),
        subtitle: ptiloL10n(
          ctx,
          '跨 6 大主流引擎一键反向溯源',
          'Reverse search across 6 major engines',
        ),
        maxWidth: 540,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: ptiloSettingsCardBackground(scheme),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: scheme.primaryContainer,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(
                      Icons.image_search_rounded,
                      color: scheme.onPrimaryContainer,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          artworkTitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: tt.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          '${ptiloL10n(ctx, '作者', 'Artist')}: $authorName · $dimensions',
                          style: tt.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            SizedBox(
              width: double.infinity,
              child: FilledButton.tonalIcon(
                onPressed: () {
                  Clipboard.setData(
                    ClipboardData(text: engines.map((e) => e.url).join('\n')),
                  );
                  ScaffoldMessenger.of(ctx).showSnackBar(
                    SnackBar(
                      content: Text(
                        ptiloL10n(
                          ctx,
                          '已复制全网 6 大引擎检索链接',
                          'Copied all 6 reverse search URLs',
                        ),
                      ),
                    ),
                  );
                },
                icon: const Icon(Icons.open_in_new_rounded, size: 16),
                label: Text(
                  ptiloL10n(
                    ctx,
                    '一键全搜（打开全部 6 大引擎）',
                    'Search All 6 Engines',
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              ptiloL10n(ctx, '独立引擎检索', 'Individual Engines'),
              style: tt.labelLarge?.copyWith(
                color: scheme.primary,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            for (var i = 0; i < engines.length; i++)
              PtiloSegmentedTile(
                index: i,
                count: engines.length,
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Wrap(
                            spacing: 6,
                            crossAxisAlignment: WrapCrossAlignment.center,
                            children: [
                              Text(
                                engines[i].name,
                                style: tt.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 7,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: scheme.tertiaryContainer,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  engines[i].badge,
                                  style: tt.labelSmall?.copyWith(
                                    fontSize: 10,
                                    color: scheme.onTertiaryContainer,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            engines[i].desc,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: tt.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    OutlinedButton(
                      onPressed: () {
                        Clipboard.setData(ClipboardData(text: engines[i].url));
                        ScaffoldMessenger.of(ctx).showSnackBar(
                          SnackBar(
                            content: Text(
                              t.ptilo.copied_e_1_search_link(
                                ph1: engines[i].name,
                              ),
                            ),
                          ),
                        );
                      },
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 34),
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                      ),
                      child: Text(ptiloSettingTranslations(ctx).ptilo.copy),
                    ),
                    const SizedBox(width: 6),
                    FilledButton(
                      onPressed: () {
                        Clipboard.setData(ClipboardData(text: engines[i].url));
                      },
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(0, 34),
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                      ),
                      child: Text(ptiloL10n(ctx, '搜图', 'Search')),
                    ),
                  ],
                ),
              ),
          ],
        ),
      );
    },
  );
}

/// 1:1 对齐原版 `PtiloTagWorkspaceDialog.kt`：收藏标签、黑名单与一键检索。
Future<void> showPtiloTagWorkspaceDialog(
  BuildContext context,
  PtiloWorkspaceController controller, {
  required ValueChanged<String> onSearchTag,
}) {
  return showVenireOverlay<void>(
    context: context,
    builder: (context) => PtiloExpressiveDialogShell(
      key: const ValueKey('ptilo_tag_workspace_dialog'),
      title: t.ptilo.tag_workbench_favorite_tags_mute_rules,
      maxWidth: 480,
      footer: Align(
        alignment: Alignment.centerRight,
        child: FilledButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.close),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            t.ptilo.favorite_tags_controller_favoritetags_length(
              ph1: controller.favoriteTags.length,
            ),
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
              fontWeight: FontWeight.w700,
            ),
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
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
              fontWeight: FontWeight.w700,
            ),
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
  );
}

/// 1:1 对齐原版 `PtiloSubscriptionCenterDialog.kt` & `PtiloFollowingExportSheet.kt`。
Future<void> showPtiloSubscriptionCenterDialog(
  BuildContext context,
  PtiloWorkspaceController controller,
) {
  return showVenireOverlay<void>(
    context: context,
    builder: (context) => PtiloExpressiveDialogShell(
      key: const ValueKey('ptilo_subscription_center_dialog'),
      title: t.ptilo.subscription_center_followed_artist_export,
      maxWidth: 460,
      footer: Align(
        alignment: Alignment.centerRight,
        child: FilledButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.close),
        ),
      ),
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
  );
}
