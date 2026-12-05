import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'ptilo_settings_sections.dart';

/// 同步设置页分区标题。
class PtiloSyncSectionHeading extends StatelessWidget {
  const PtiloSyncSectionHeading({
    super.key,
    required this.icon,
    required this.title,
  });

  final IconData icon;
  final String title;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.only(left: 4, bottom: 8),
      child: Row(
        children: [
          Icon(icon, size: 18, color: scheme.primary),
          const SizedBox(width: 8),
          Text(
            title,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
              color: scheme.primary,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}

/// 1/4 导出分区（ZIP 打包导出 + 单独导出小组件布局）。
class PtiloSyncExportSection extends StatelessWidget {
  const PtiloSyncExportSection({
    super.key,
    required this.sectionKey,
    required this.busy,
    required this.includeDownloads,
    required this.includeAccount,
    required this.includeWidgets,
    required this.onIncludeDownloadsChanged,
    required this.onIncludeAccountChanged,
    required this.onIncludeWidgetsChanged,
    required this.onExportZip,
    required this.onExportWidgetBoards,
  });

  final GlobalKey sectionKey;
  final bool busy;
  final bool includeDownloads;
  final bool includeAccount;
  final bool includeWidgets;
  final ValueChanged<bool> onIncludeDownloadsChanged;
  final ValueChanged<bool> onIncludeAccountChanged;
  final ValueChanged<bool> onIncludeWidgetsChanged;
  final VoidCallback onExportZip;
  final VoidCallback onExportWidgetBoards;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PtiloSyncSectionHeading(
          key: sectionKey,
          icon: Icons.backup_rounded,
          title: '导出',
        ),
        PtiloSegmentedTile(
          index: 0,
          count: 5,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: SwitchListTile(
            contentPadding: EdgeInsets.zero,
            secondary: const Icon(Icons.folder_rounded),
            title: const Text('包含下载的作品文件'),
            subtitle: const Text('导出时一并打包已下载的插画与漫画文件'),
            value: includeDownloads,
            onChanged: onIncludeDownloadsChanged,
          ),
        ),
        PtiloSegmentedTile(
          index: 1,
          count: 5,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: SwitchListTile(
            contentPadding: EdgeInsets.zero,
            secondary: const Icon(Icons.account_circle_rounded),
            title: const Text('包含当前 Pixiv 账号'),
            subtitle: const Text('将当前账号 Token 写入备份，换设备导入后可免登录恢复'),
            value: includeAccount,
            onChanged: onIncludeAccountChanged,
          ),
        ),
        PtiloSegmentedTile(
          index: 2,
          count: 5,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: SwitchListTile(
            contentPadding: EdgeInsets.zero,
            secondary: const Icon(Icons.grid_view_rounded),
            title: const Text('包含小组件布局'),
            subtitle: const Text('同步与导出时包含「我的 / 发现 / 数据中心 / 推荐画师」小组件排布'),
            value: includeWidgets,
            onChanged: onIncludeWidgetsChanged,
          ),
        ),
        PtiloSegmentedTile(
          index: 3,
          count: 5,
          onTap: busy ? null : onExportZip,
          child: Row(
            children: [
              const Icon(Icons.archive_rounded),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '导出数据（ZIP）',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    Text(
                      '将设置、小组件布局、预设、历史与数据打包为 zip',
                      style: TextStyle(fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: scheme.onSurfaceVariant),
            ],
          ),
        ),
        PtiloSegmentedTile(
          index: 4,
          count: 5,
          onTap: busy ? null : onExportWidgetBoards,
          child: Row(
            children: [
              const Icon(Icons.dashboard_customize_rounded),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '单独导出小组件布局',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    Text(
                      '仅导出我的 / 发现 / 数据中心 / 推荐画师的排布配置（JSON）',
                      style: TextStyle(fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: scheme.onSurfaceVariant),
            ],
          ),
        ),
      ],
    );
  }
}

/// 2/4 导入分区（ZIP 恢复 + 本地 JSON 文件导入 + 单独恢复小组件布局）。
class PtiloSyncImportSection extends StatelessWidget {
  const PtiloSyncImportSection({
    super.key,
    required this.sectionKey,
    required this.busy,
    required this.onImportZip,
    required this.onImportJsonFile,
    required this.onImportWidgetBoards,
  });

  final GlobalKey sectionKey;
  final bool busy;
  final VoidCallback onImportZip;
  final VoidCallback onImportJsonFile;
  final VoidCallback onImportWidgetBoards;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PtiloSyncSectionHeading(
          key: sectionKey,
          icon: Icons.restore_rounded,
          title: '导入',
        ),
        PtiloSegmentedTile(
          index: 0,
          count: 3,
          onTap: busy ? null : onImportZip,
          child: Row(
            key: const ValueKey('ptilo_sync_import_zip_tile'),
            children: [
              const Icon(Icons.unarchive_rounded),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '导入数据（ZIP）',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    Text(
                      '从原版 Ptilo 或 Venire 导出的 zip 备份文件恢复全部设置与数据',
                      style: TextStyle(fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: scheme.onSurfaceVariant),
            ],
          ),
        ),
        PtiloSegmentedTile(
          index: 1,
          count: 3,
          onTap: busy ? null : onImportJsonFile,
          child: Row(
            key: const ValueKey('ptilo_sync_import_json_file_tile'),
            children: [
              const Icon(Icons.file_open_rounded),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '从本地 JSON 文件导入',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    Text(
                      '直接读取本地 Ptilo / Shaft 设置 JSON 文件并写入 Kotlin 后端',
                      style: TextStyle(fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: scheme.onSurfaceVariant),
            ],
          ),
        ),
        PtiloSegmentedTile(
          index: 2,
          count: 3,
          onTap: busy ? null : onImportWidgetBoards,
          child: Row(
            key: const ValueKey('ptilo_sync_import_widget_tile'),
            children: [
              const Icon(Icons.grid_view_rounded),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '单独恢复小组件布局',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    Text(
                      '从独立小组件 JSON 或完整 Ptilo 设置 JSON 中提取并恢复排布',
                      style: TextStyle(fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: scheme.onSurfaceVariant),
            ],
          ),
        ),
      ],
    );
  }
}

/// 4/4 JSON 剪贴板互导分区（兼容 Ptilo / Shaft JSON）。
class PtiloSyncJsonSection extends StatelessWidget {
  const PtiloSyncJsonSection({
    super.key,
    required this.sectionKey,
    required this.busy,
    required this.controller,
    required this.onChanged,
    required this.onImportJson,
    required this.onExportJson,
    required this.onCopied,
    required this.onImportWidgetsOnly,
  });

  final GlobalKey sectionKey;
  final bool busy;
  final TextEditingController controller;
  final ValueChanged<String> onChanged;
  final VoidCallback onImportJson;
  final VoidCallback onExportJson;
  final VoidCallback onCopied;
  final VoidCallback onImportWidgetsOnly;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PtiloSyncSectionHeading(
          key: sectionKey,
          icon: Icons.data_object_rounded,
          title: 'JSON 剪贴板互导（兼容 Ptilo / Shaft）',
        ),
        PtiloSegmentedTile(
          index: 0,
          count: 1,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '支持与原版 Ptilo `ptilo_settings_v2` 及 Shaft JSON 完整双向互导。',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('ptilo_settings_json_input'),
                controller: controller,
                maxLines: 5,
                onChanged: onChanged,
                style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                decoration: const InputDecoration(
                  labelText: 'Ptilo / Shaft Settings JSON',
                  hintText: '点击「导出 JSON」查看，或粘贴配置 JSON 后点击「导入恢复」',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton(
                    key: const ValueKey('ptilo_settings_import_json_btn'),
                    onPressed: busy || controller.text.trim().isEmpty
                        ? null
                        : onImportJson,
                    child: const Text('导入恢复'),
                  ),
                  FilledButton.tonalIcon(
                    key: const ValueKey('ptilo_settings_paste_json_btn'),
                    onPressed: busy
                        ? null
                        : () async {
                            final data = await Clipboard.getData(
                              Clipboard.kTextPlain,
                            );
                            final text = data?.text?.trim() ?? '';
                            if (text.isEmpty) return;
                            controller.text = text;
                            onChanged(text);
                          },
                    icon: const Icon(Icons.content_paste_rounded, size: 16),
                    label: const Text('从剪贴板粘贴'),
                  ),
                  FilledButton.tonalIcon(
                    key: const ValueKey('ptilo_settings_export_json_btn'),
                    onPressed: busy ? null : onExportJson,
                    icon: const Icon(Icons.upload_file_rounded, size: 16),
                    label: const Text('导出 JSON'),
                  ),
                  OutlinedButton.icon(
                    onPressed: controller.text.isEmpty
                        ? null
                        : () {
                            Clipboard.setData(
                              ClipboardData(text: controller.text),
                            );
                            onCopied();
                          },
                    icon: const Icon(Icons.copy_rounded, size: 16),
                    label: const Text('复制'),
                  ),
                  OutlinedButton(
                    key: const ValueKey('ptilo_settings_import_widgets_only_btn'),
                    onPressed: busy || controller.text.trim().isEmpty
                        ? null
                        : onImportWidgetsOnly,
                    child: const Text('仅恢复小组件'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
