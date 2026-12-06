import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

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
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_booru_site_editor_dialog'),
      title: Text(t.ptilo.edit_source_site_sitename(ph1: siteName)),
      content: SizedBox(
        width: 440,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: urlCtrl,
              decoration: InputDecoration(
                isDense: true,
                labelText: t.ptilo.site_base_url,
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: userCtrl,
              decoration: InputDecoration(
                isDense: true,
                labelText: t.ptilo.username_login,
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: apiKeyCtrl,
              obscureText: true,
              decoration: const InputDecoration(
                isDense: true,
                labelText: 'API Key / Cookie',
                border: OutlineInputBorder(),
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.cancel),
        ),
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
    builder: (context) => AlertDialog(
      key: const ValueKey('ptilo_booru_web_verify_dialog'),
      title: Text(t.ptilo.shield_passing_cookie_sync_sitename(ph1: siteName)),
      content: SizedBox(
        width: 440,
        child: TextField(
          controller: cookieCtrl,
          maxLines: 3,
          decoration: InputDecoration(
            hintText: t
                .ptilo
                .paste_the_cookie_after_passing_cloudflare_verification_in_the_browser,
            border: OutlineInputBorder(),
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(t.ptilo.cancel),
        ),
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
  );
}

/// 1:1 对齐 `PtiloSearchFilterSheet.kt` & `PtiloMirrorFilterSheet.kt`：Search V3 与本地镜像筛选抽屉。
Future<void> showPtiloSearchFilterSheet(
  BuildContext context,
  PtiloSettingsStore store, {
  VoidCallback? onApply,
}) {
  return showModalBottomSheet<void>(
    context: context,
    builder: (context) => SafeArea(
      child: Padding(
        key: const ValueKey('ptilo_search_filter_sheet'),
        padding: const EdgeInsets.all(20),
        child: ListenableBuilder(
          listenable: store,
          builder: (context, _) {
            final aiMode = store.stringValue('search.aiMode', 'ALL');
            final r18Mode = store.stringValue('search.r18Mode', 'ALL');
            final hideBookmarked = store.boolValue(
              'search.hideBookmarked',
              false,
            );
            return Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  t.ptilo.search_v3_local_mirror_advanced_filters,
                  style: Theme.of(context).textTheme.titleMedium
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 12),
                Text(t.ptilo.ai_artwork_filter),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final m in [
                      ('ALL', t.ptilo.all),
                      ('EXCLUDE_AI', t.ptilo.hide_ai),
                      ('ONLY_AI', t.ptilo.ai_only),
                    ])
                      ChoiceChip(
                        label: Text(m.$2),
                        selected: aiMode == m.$1,
                        onSelected: (_) =>
                            store.setValue('search.aiMode', m.$1),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(t.ptilo.rating_filter),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final r in [
                      ('ALL', t.ptilo.all),
                      ('SAFE', t.ptilo.all_ages_only),
                      ('R18', t.ptilo.r_18_only),
                    ])
                      ChoiceChip(
                        label: Text(r.$2),
                        selected: r18Mode == r.$1,
                        onSelected: (_) =>
                            store.setValue('search.r18Mode', r.$1),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                VenireSwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(t.ptilo.hide_bookmarked_artworks),
                  value: hideBookmarked,
                  onChanged: (v) => store.setValue('search.hideBookmarked', v),
                ),
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: FilledButton(
                    onPressed: () {
                      Navigator.of(context).pop();
                      onApply?.call();
                    },
                    child: Text(t.ptilo.apply_filters),
                  ),
                ),
              ],
            );
          },
        ),
      ),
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
    builder: (context) => SafeArea(
      child: Padding(
        key: const ValueKey('shared_local_collection_pool_sheet'),
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t.ptilo.on_demand_tag_pool_library_controller_localpools_length(
                ph1: controller.localPools.length,
              ),
              style: Theme.of(context).textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w800),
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
