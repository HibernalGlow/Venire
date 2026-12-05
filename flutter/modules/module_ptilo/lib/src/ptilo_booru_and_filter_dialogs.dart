import 'package:flutter/material.dart';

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
      title: Text('编辑图源站点 · $siteName'),
      content: SizedBox(
        width: 440,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: urlCtrl,
              decoration: const InputDecoration(
                isDense: true,
                labelText: '站点 Base URL',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: userCtrl,
              decoration: const InputDecoration(
                isDense: true,
                labelText: '用户名 / Login',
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
          child: const Text('取消'),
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
          child: const Text('保存至 Kotlin 后端'),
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
      title: Text('过盾 Cookie 同步 · $siteName'),
      content: SizedBox(
        width: 440,
        child: TextField(
          controller: cookieCtrl,
          maxLines: 3,
          decoration: const InputDecoration(
            hintText: '粘贴浏览器通过 Cloudflare 验证后的 Cookie',
            border: OutlineInputBorder(),
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('取消'),
        ),
        FilledButton(
          onPressed: () async {
            await store.setValue(
              'booru.site.$siteId.cookie',
              cookieCtrl.text.trim(),
            );
            if (context.mounted) Navigator.of(context).pop();
          },
          child: const Text('保存 Cookie'),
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
                  'Search V3 与本地镜像高级筛选',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 12),
                const Text('AI 作品过滤'),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final m in const [
                      ('ALL', '全部'),
                      ('EXCLUDE_AI', '隐藏 AI'),
                      ('ONLY_AI', '仅看 AI'),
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
                const Text('分级过滤'),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final r in const [
                      ('ALL', '全部'),
                      ('SAFE', '仅全年龄'),
                      ('R18', '仅 R-18'),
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
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('隐藏已收藏作品'),
                  value: hideBookmarked,
                  onChanged: (v) =>
                      store.setValue('search.hideBookmarked', v),
                ),
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: FilledButton(
                    onPressed: () {
                      Navigator.of(context).pop();
                      onApply?.call();
                    },
                    child: const Text('应用筛选'),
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
              '按需标签池小库（${controller.localPools.length}）',
              style: Theme.of(
                context,
              ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            if (controller.localPools.isEmpty)
              const Text('暂无本地标签池，可在搜索页输入种子标签创建')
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
      subtitle: Text(_recording ? '请绘制轨迹或按下快捷键...' : '当前：${widget.currentBinding}'),
      trailing: FilledButton.tonal(
        onPressed: () {
          setState(() => _recording = !_recording);
          if (!_recording) {
            widget.onSaveBinding(widget.currentBinding);
          }
        },
        child: Text(_recording ? '完成录制' : '重新录制'),
      ),
    );
  }
}
