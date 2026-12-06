import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_settings_l10n.dart';
import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 对齐 `PtiloBooruSiteEditorDialog.kt`：Booru 站点名称、Base URL、账号与 API Key 编辑器。
Future<void> showPtiloBooruSiteEditorDialog(
  BuildContext context, {
  required String siteId,
  required String siteName,
  required PtiloSettingsStore store,
}) {
  final urlCtrl = TextEditingController(
    text: store.stringValue('booru.site.$siteId.baseUrl', ''),
  );
  final userCtrl = TextEditingController(
    text: store.stringValue('booru.site.$siteId.username', ''),
  );
  final apiKeyCtrl = TextEditingController(
    text: store.stringValue('booru.site.$siteId.apiKey', ''),
  );

  return showDialog<void>(
    context: context,
    builder: (context) => PtiloExpressiveDialogShell(
      key: const ValueKey('ptilo_booru_site_editor_dialog'),
      title: t.ptilo.edit_source_site_sitename(ph1: siteName),
      maxWidth: 460,
      footer: Row(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: Text(t.ptilo.cancel),
          ),
          const SizedBox(width: 8),
          FilledButton(
            onPressed: () async {
              await store.setValue(
                'booru.site.$siteId.baseUrl',
                urlCtrl.text.trim(),
              );
              await store.setValue(
                'booru.site.$siteId.username',
                userCtrl.text.trim(),
              );
              await store.setValue(
                'booru.site.$siteId.apiKey',
                apiKeyCtrl.text.trim(),
              );
              if (context.mounted) Navigator.of(context).pop();
            },
            child: Text(t.ptilo.save_to_the_kotlin_backend),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: urlCtrl,
            decoration: InputDecoration(
              isDense: true,
              labelText: t.ptilo.site_base_url,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: userCtrl,
            decoration: InputDecoration(
              isDense: true,
              labelText: t.ptilo.username_login,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: apiKeyCtrl,
            obscureText: true,
            decoration: InputDecoration(
              isDense: true,
              labelText: 'API Key / Cookie',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

/// 1:1 对齐 `PtiloBooruWebVerifyDialog.kt`：Cloudflare / 盾验证 Cookie 导入弹窗。
Future<void> showPtiloBooruWebVerifyDialog(
  BuildContext context, {
  required String siteId,
  required String siteName,
  required PtiloSettingsStore store,
}) {
  final cookieCtrl = TextEditingController(
    text: store.stringValue('booru.site.$siteId.cookie', ''),
  );
  return showDialog<void>(
    context: context,
    builder: (context) => PtiloExpressiveDialogShell(
      key: const ValueKey('ptilo_booru_web_verify_dialog'),
      title: t.ptilo.shield_passing_cookie_sync_sitename(ph1: siteName),
      maxWidth: 460,
      footer: Row(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: Text(t.ptilo.cancel),
          ),
          const SizedBox(width: 8),
          FilledButton(
            onPressed: () async {
              await store.setValue(
                'booru.site.$siteId.cookie',
                cookieCtrl.text.trim(),
              );
              if (context.mounted) Navigator.of(context).pop();
            },
            child: Text(t.ptilo.save_cookie),
          ),
        ],
      ),
      child: TextField(
        controller: cookieCtrl,
        maxLines: 4,
        decoration: InputDecoration(
          hintText: t
              .ptilo
              .paste_the_cookie_after_passing_cloudflare_verification_in_the_browser,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
    ),
  );
}

/// 1:1 对齐 `54_dialog_search_filter` (`PtiloSearchFilterSheet.kt`)：
/// - 桌面端采用双栏 28dp Expressive Dialog（排序/热度/收藏/投稿时间 | 画幅/类型/分级AI/净化开关）；
/// - 移动端采用底部抽屉 + 2 段式切换（`热度与时间` | `画质与净化`）。
Future<void> showPtiloSearchFilterSheet(
  BuildContext context,
  PtiloSettingsStore store, {
  String query = 'オリジナル',
  VoidCallback? onApply,
}) {
  final width = MediaQuery.sizeOf(context).width;
  if (width >= 640) {
    return showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        key: const ValueKey('ptilo_search_filter_sheet'),
        backgroundColor: Theme.of(ctx).colorScheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
        insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 740, maxHeight: 680),
          child: _SearchFilterContent(
            store: store,
            query: query,
            isDesktopTwoCol: true,
            onApply: onApply,
          ),
        ),
      ),
    );
  }
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (ctx) => SafeArea(
      child: ConstrainedBox(
        key: const ValueKey('ptilo_search_filter_sheet'),
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(ctx).height * 0.78,
        ),
        child: _SearchFilterContent(
          store: store,
          query: query,
          isDesktopTwoCol: false,
          onApply: onApply,
        ),
      ),
    ),
  );
}

class _SearchFilterContent extends StatefulWidget {
  const _SearchFilterContent({
    required this.store,
    required this.query,
    required this.isDesktopTwoCol,
    this.onApply,
  });

  final PtiloSettingsStore store;
  final String query;
  final bool isDesktopTwoCol;
  final VoidCallback? onApply;

  @override
  State<_SearchFilterContent> createState() => _SearchFilterContentState();
}

class _SearchFilterContentState extends State<_SearchFilterContent> {
  int _mobileTab = 0;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return VenireExpressiveThemeBridge(
      child: ListenableBuilder(
        listenable: widget.store,
        builder: (context, _) {
          final store = widget.store;
          final sort = store.stringValue('search.sort', 'popular_desc');
          final usersThreshold = store.stringValue(
            'search.usersThreshold',
            'none',
          );
          final minBookmarks = store.stringValue(
            'search.minBookmarks',
            'none',
          );
          final timeRange = store.stringValue('search.timeRange', 'all');
          final ratio = store.stringValue('search.aspect', 'all');
          final resolution = store.stringValue('search.resolution', 'all');
          final workType = store.stringValue('search.workType', 'illust_ugoira');
          final aiMode = store.stringValue('search.aiMode', 'ALL');
          final r18Mode = store.stringValue('search.r18Mode', 'ALL');
          final hideBookmarked = store.boolValue(
            'search.hideBookmarked',
            false,
          );
          final applyMutes = store.boolValue('search.applyMutes', true);

          final activeCount = [
            sort != 'popular_desc',
            usersThreshold != 'none',
            minBookmarks != 'none',
            timeRange != 'all',
            ratio != 'all',
            resolution != 'all',
            aiMode != 'ALL',
            r18Mode != 'ALL',
            hideBookmarked,
          ].where((v) => v).length;

          Widget chipGroup(
            String title,
            String? badge,
            List<(String, String)> items,
            String current,
            String key,
          ) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          title,
                          style: tt.labelLarge?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      if (badge != null)
                        Text(
                          badge,
                          style: tt.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final it in items)
                        ChoiceChip(
                          label: Text(it.$2),
                          selected: current == it.$1,
                          onSelected: (_) => store.setValue(key, it.$1),
                        ),
                    ],
                  ),
                ],
              ),
            );
          }

          final leftCol = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              chipGroup(
                ptiloL10n(context, '排序方式', 'Sort By'),
                null,
                [
                  ('popular_desc', ptiloL10n(context, '热度高', 'Popular')),
                  ('date_desc', ptiloL10n(context, '最新', 'Newest')),
                  ('date_asc', ptiloL10n(context, '最早', 'Oldest')),
                  ('popular_male', ptiloL10n(context, '男性向', 'Male Pop')),
                  ('popular_female', ptiloL10n(context, '女性向', 'Female Pop')),
                  ('preview', ptiloL10n(context, '预览', 'Preview')),
                ],
                sort,
                'search.sort',
              ),
              chipGroup(
                ptiloL10n(context, 'users入り 热度门槛', 'users入り Threshold'),
                ptiloL10n(context, '非会员可用', 'Free Users OK'),
                [
                  ('none', ptiloL10n(context, '不限', 'Any')),
                  ('1000', '1k'),
                  ('5000', '5k'),
                  ('10000', '10k'),
                  ('50000', '50k'),
                  ('100000', '100k'),
                ],
                usersThreshold,
                'search.usersThreshold',
              ),
              chipGroup(
                ptiloL10n(context, '官方收藏区间', 'Bookmark Tier'),
                null,
                [
                  ('1000', '1000+'),
                  ('500', '500~'),
                  ('300', '300~'),
                  ('100', '100~'),
                  ('50', '50~'),
                  ('custom', ptiloL10n(context, '自定义', 'Custom')),
                ],
                minBookmarks,
                'search.minBookmarks',
              ),
              chipGroup(
                ptiloL10n(context, '投稿时间', 'Post Time'),
                null,
                [
                  ('24h', '24h'),
                  ('7d', ptiloL10n(context, '1周', '1W')),
                  ('1m', ptiloL10n(context, '1月', '1M')),
                  ('6m', ptiloL10n(context, '半年', '6M')),
                  ('1y', ptiloL10n(context, '1年', '1Y')),
                  ('custom', ptiloL10n(context, '指定', 'Range')),
                ],
                timeRange,
                'search.timeRange',
              ),
            ],
          );

          final rightCol = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              chipGroup(
                ptiloL10n(context, '画幅与清晰度', 'Ratio & Resolution'),
                null,
                [
                  ('landscape', ptiloL10n(context, '横图', 'Wide')),
                  ('portrait', ptiloL10n(context, '竖图', 'Tall')),
                  ('square', ptiloL10n(context, '方图', 'Square')),
                ],
                ratio,
                'search.aspect',
              ),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final r in const [
                    ('gt3000', '> 3000px'),
                    ('1k_3k', '1k~3k'),
                    ('le999', '≤ 999px'),
                  ])
                    ChoiceChip(
                      label: Text(r.$2),
                      selected: resolution == r.$1,
                      onSelected: (_) =>
                          store.setValue('search.resolution', r.$1),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              chipGroup(
                ptiloL10n(context, '作品类型', 'Artwork Type'),
                null,
                [
                  ('illust_ugoira', ptiloL10n(context, '插画+动图', 'Illust+Gif')),
                  ('illust', ptiloL10n(context, '仅插画', 'Illust')),
                  ('ugoira', ptiloL10n(context, '仅动图', 'Ugoira')),
                  ('manga', ptiloL10n(context, '仅漫画', 'Manga')),
                ],
                workType,
                'search.workType',
              ),
              chipGroup(
                ptiloL10n(context, '内容分级与 AI', 'Rating & AI'),
                null,
                [
                  ('EXCLUDE_AI', t.ptilo.hide_ai),
                  ('ONLY_AI', t.ptilo.ai_only),
                ],
                aiMode,
                'search.aiMode',
              ),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final r in [
                    ('SAFE', t.ptilo.all_ages_only),
                    ('R18', t.ptilo.r_18_only),
                  ])
                    ChoiceChip(
                      label: Text(r.$2),
                      selected: r18Mode == r.$1,
                      onSelected: (_) => store.setValue('search.r18Mode', r.$1),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              PtiloSegmentedSwitchTile(
                index: 0,
                count: 2,
                title: t.ptilo.hide_bookmarked_artworks,
                subtitle: ptiloL10n(
                  context,
                  '隐藏已加入收藏夹的画作',
                  'Hide works already in bookmarks',
                ),
                value: hideBookmarked,
                onChanged: (v) => store.setValue('search.hideBookmarked', v),
              ),
              PtiloSegmentedSwitchTile(
                index: 1,
                count: 2,
                title: ptiloL10n(
                  context,
                  '屏蔽列表过滤作品',
                  'Filter by Mute Rules',
                ),
                subtitle: ptiloL10n(
                  context,
                  '依据黑名单屏蔽不感兴趣的作品',
                  'Exclude works matching mute rules',
                ),
                value: applyMutes,
                onChanged: (v) => store.setValue('search.applyMutes', v),
              ),
            ],
          );

          final querySuffix = usersThreshold == 'none'
              ? ''
              : ' ${usersThreshold}users入り';

          return Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Wrap(
                        spacing: 8,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Text(
                            ptiloL10n(context, '搜索筛选', 'Search Filters'),
                            style: tt.titleLarge?.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 9,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: activeCount > 0
                                  ? scheme.primaryContainer
                                  : scheme.surfaceContainerHigh,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              activeCount > 0
                                  ? t.ptilo.activefiltercount_filters_on(
                                      ph1: activeCount,
                                    )
                                  : ptiloL10n(context, '未启用筛选', 'No Filters'),
                              style: tt.labelSmall?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (widget.isDesktopTwoCol)
                      IconButton.filledTonal(
                        onPressed: () => Navigator.of(context).pop(),
                        icon: const Icon(Icons.close_rounded, size: 18),
                      ),
                  ],
                ),
                if (!widget.isDesktopTwoCol) ...[
                  const SizedBox(height: 10),
                  PtiloConnectedPillGroup<int>(
                    keyPrefix: 'sf_mobile_tab',
                    selectedValue: _mobileTab,
                    onSelected: (v) => setState(() => _mobileTab = v),
                    options: [
                      (
                        value: 0,
                        label: ptiloL10n(context, '热度与时间', 'Popularity & Time'),
                        icon: null,
                      ),
                      (
                        value: 1,
                        label: ptiloL10n(context, '画质与净化', 'Quality & Filter'),
                        icon: null,
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 12),
                Flexible(
                  child: SingleChildScrollView(
                    child: widget.isDesktopTwoCol
                        ? Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(child: leftCol),
                              const SizedBox(width: 18),
                              Expanded(child: rightCol),
                            ],
                          )
                        : (_mobileTab == 0 ? leftCol : rightCol),
                  ),
                ),
                const SizedBox(height: 10),
                const Divider(height: 1),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        '${ptiloL10n(context, '最终检索词', 'Final Query')}：${widget.query}$querySuffix',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: tt.labelMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: () => Navigator.of(context).pop(),
                      child: Text(t.ptilo.close),
                    ),
                    const SizedBox(width: 8),
                    FilledButton(
                      onPressed: () {
                        Navigator.of(context).pop();
                        widget.onApply?.call();
                      },
                      child: Text(
                        ptiloL10n(context, '应用并搜索', 'Apply & Search'),
                      ),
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
}

/// 1:1 对齐 `55_dialog_mirror_filter` (`PtiloMirrorFilterSheet.kt`)：
/// 纯本地 SQLite 多维筛选与排序面板（排序方式 + 正反序 + 作品类型 + 画幅页数 + 分级 AI 状态 + 最低收藏热度 + 命中条数按钮）。
Future<void> showPtiloMirrorFilterSheet(
  BuildContext context,
  PtiloSettingsStore store, {
  int matchedCount = 42,
  VoidCallback? onApply,
}) {
  return showDialog<void>(
    context: context,
    builder: (ctx) => ListenableBuilder(
      listenable: store,
      builder: (ctx, _) {
        final tt = Theme.of(ctx).textTheme;
        final sortKey = store.stringValue('mirrorFilter.sort', 'bookmarked');
        final sortDesc = store.boolValue('mirrorFilter.sortDesc', true);
        final workType = store.stringValue('mirrorFilter.workType', 'illust');
        final aspect = store.stringValue('mirrorFilter.aspect', 'all');
        final rating = store.stringValue('mirrorFilter.rating', 'all');
        final minBookmarks = store.stringValue(
          'mirrorFilter.minBookmarks',
          'none',
        );

        Widget chips(
          String title,
          List<(String, String)> items,
          String current,
          String key,
        ) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final it in items)
                      ChoiceChip(
                        label: Text(it.$2),
                        selected: current == it.$1,
                        onSelected: (_) => store.setValue(key, it.$1),
                      ),
                  ],
                ),
              ],
            ),
          );
        }

        return PtiloExpressiveDialogShell(
          key: const ValueKey('ptilo_mirror_filter_sheet'),
          title: ptiloL10n(context, '筛选与排序', 'Filter & Sort'),
          subtitle: ptiloL10n(
            context,
            '纯本地 SQLite 实时计算，不消耗 Pixiv 请求配额',
            'Instant local SQLite evaluation · zero Pixiv API quota used',
          ),
          maxWidth: 660,
          footer: Row(
            children: [
              TextButton(
                onPressed: () {
                  store.setValue('mirrorFilter.sort', 'bookmarked');
                  store.setValue('mirrorFilter.sortDesc', true);
                  store.setValue('mirrorFilter.workType', 'illust');
                  store.setValue('mirrorFilter.aspect', 'all');
                  store.setValue('mirrorFilter.rating', 'all');
                  store.setValue('mirrorFilter.minBookmarks', 'none');
                },
                child: Text(t.ptilo.reset),
              ),
              const Spacer(),
              FilledButton(
                onPressed: () {
                  Navigator.of(ctx).pop();
                  onApply?.call();
                },
                child: Text(
                  ptiloL10n(context, '查看 $matchedCount 件', 'View $matchedCount'),
                ),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              chips(
                ptiloL10n(context, '排序方式', 'Sort By'),
                [
                  ('bookmarked', ptiloL10n(context, '收藏顺序', 'Bookmark Order')),
                  ('published', ptiloL10n(context, '发布时间', 'Published')),
                  ('popular', ptiloL10n(context, '人气', 'Popularity')),
                  ('views', ptiloL10n(context, '浏览量', 'Views')),
                  ('pages', ptiloL10n(context, '页数', 'Pages')),
                  ('aspect', ptiloL10n(context, '宽高比', 'Aspect')),
                  ('title', ptiloL10n(context, '标题', 'Title')),
                  ('random', ptiloL10n(context, '随机', 'Random')),
                ],
                sortKey,
                'mirrorFilter.sort',
              ),
              PtiloConnectedPillGroup<bool>(
                keyPrefix: 'mf_sort_dir',
                selectedValue: sortDesc,
                onSelected: (v) => store.setValue('mirrorFilter.sortDesc', v),
                options: [
                  (
                    value: true,
                    label: ptiloL10n(context, '从新到旧', 'Newest First'),
                    icon: null,
                  ),
                  (
                    value: false,
                    label: ptiloL10n(context, '从旧到新', 'Oldest First'),
                    icon: null,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              chips(
                ptiloL10n(context, '作品类型', 'Work Type'),
                [
                  ('illust', ptiloL10n(context, '插画', 'Illust')),
                  ('manga', ptiloSettingTranslations(context).ptilo.manga),
                  ('ugoira', ptiloL10n(context, '动图', 'Ugoira')),
                ],
                workType,
                'mirrorFilter.workType',
              ),
              chips(
                ptiloL10n(context, '画幅与页数', 'Aspect & Pages'),
                [
                  ('landscape', ptiloL10n(context, '横图', 'Wide')),
                  ('portrait', ptiloL10n(context, '竖图', 'Tall')),
                  ('square', ptiloL10n(context, '方图', 'Square')),
                  ('single', ptiloL10n(context, '单页', 'Single')),
                  ('multi', ptiloL10n(context, '多页', 'Multi')),
                ],
                aspect,
                'mirrorFilter.aspect',
              ),
              chips(
                ptiloL10n(context, '分级、AI 与状态', 'Rating, AI & Validity'),
                [
                  ('safe', t.ptilo.all_ages_only),
                  ('r18', 'R-18'),
                  ('r18g', 'R-18G'),
                  ('no_ai', t.ptilo.hide_ai),
                  ('only_ai', t.ptilo.ai_only),
                  ('valid', ptiloL10n(context, '仅有效', 'Valid')),
                  ('invalid', ptiloL10n(context, '仅失效', 'Invalid')),
                  ('series', ptiloL10n(context, '仅系列作品', 'Series Only')),
                ],
                rating,
                'mirrorFilter.rating',
              ),
              chips(
                ptiloL10n(context, '最低收藏热度', 'Min Bookmarks'),
                [
                  ('none', ptiloL10n(context, '不限', 'Any')),
                  ('100', '100+'),
                  ('500', '500+'),
                  ('1000', '1千+'),
                  ('5000', '5千+'),
                  ('10000', '1万+'),
                ],
                minBookmarks,
                'mirrorFilter.minBookmarks',
              ),
            ],
          ),
        );
      },
    ),
  );
}

/// 1:1 对齐 `SharedLocalCollectionPoolSheet.kt` & `PresetRankingSettingsDialog.kt`。
Future<void> showSharedLocalCollectionPoolSheet(
  BuildContext context,
  PtiloWorkspaceController controller,
) {
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    builder: (context) => VenireExpressiveThemeBridge(
      child: SafeArea(
        child: Padding(
          key: const ValueKey('shared_local_collection_pool_sheet'),
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                t.ptilo.on_demand_tag_pool_library_controller_localpools_length(
                  ph1: controller.localPools.length,
                ),
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 8),
              if (controller.localPools.isEmpty)
                Text(
                  t
                      .ptilo
                      .no_local_tag_pools_yet_enter_a_seed_tag_on_the_search_page_to_create_one,
                )
              else
                for (final pool in controller.localPools.take(8))
                  ListTile(
                    dense: true,
                    leading: const Icon(Icons.storage_rounded),
                    title: Text(pool.name),
                    subtitle: Text('${pool.sourceId} · ${pool.seedQuery}'),
                  ),
            ],
          ),
        ),
      ),
    ),
  );
}

/// 1:1 对齐 `BindingRecordWidgets.kt`：操作绑定与单笔手势按键录制卡片。
class PtiloBindingRecordWidget extends StatefulWidget {
  const PtiloBindingRecordWidget({
    super.key,
    required this.actionLabel,
    required this.currentBinding,
    required this.onSaveBinding,
  });

  final String actionLabel;
  final String currentBinding;
  final ValueChanged<String> onSaveBinding;

  @override
  State<PtiloBindingRecordWidget> createState() =>
      _PtiloBindingRecordWidgetState();
}

class _PtiloBindingRecordWidgetState extends State<PtiloBindingRecordWidget> {
  bool _recording = false;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      key: ValueKey('binding_record_${widget.actionLabel}'),
      dense: true,
      title: Text(widget.actionLabel),
      subtitle: Text(
        _recording
            ? t.ptilo.draw_a_trajectory_or_press_a_shortcut_key
            : t.ptilo.current_widget_currentbinding(ph1: widget.currentBinding),
      ),
      trailing: FilledButton.tonal(
        onPressed: () {
          setState(() => _recording = !_recording);
          if (!_recording) {
            widget.onSaveBinding(widget.currentBinding);
          }
        },
        child: Text(_recording ? t.ptilo.finish_recording : t.ptilo.re_record),
      ),
    );
  }
}
