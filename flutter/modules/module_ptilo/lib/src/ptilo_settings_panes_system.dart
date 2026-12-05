import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_network_settings_pane.dart';
import 'ptilo_settings_schema_catalog.dart';
import 'ptilo_settings_schema_model.dart';
import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_sync_settings_pane.dart';
import 'ptilo_workspace_controller.dart';

/// 网络、图源、手势、AI、屏蔽、同步备份、下载与关于 8 个系统级设置详情面板
/// （全部直连 Kotlin Bridge `system.diagnostics` / `gesture.recognize` / `mute.*` / `settings.export/import`）。
class PtiloSystemSettingsDetailPane extends StatefulWidget {
  const PtiloSystemSettingsDetailPane({
    super.key,
    required this.section,
    required this.controller,
    required this.settingsStore,
    this.onBack,
    this.onSelectSection,
  });

  final PtiloSettingSection section;
  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final VoidCallback? onBack;
  final ValueChanged<PtiloSettingSection>? onSelectSection;

  @override
  State<PtiloSystemSettingsDetailPane> createState() =>
      _PtiloSystemSettingsDetailPaneState();
}

class _PtiloSystemSettingsDetailPaneState
    extends State<PtiloSystemSettingsDetailPane> {
  final TextEditingController _muteTagCtrl = TextEditingController();
  final TextEditingController _templateCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _templateCtrl.text = widget.controller.downloadPathTemplate;
  }

  @override
  void dispose() {
    _muteTagCtrl.dispose();
    _templateCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.section == PtiloSettingSection.network) {
      return PtiloNetworkSettingsPane(
        controller: widget.controller,
        settingsStore: widget.settingsStore,
        onBack: widget.onBack,
        onOpenBooruSources: widget.onSelectSection == null
            ? null
            : () => widget.onSelectSection!(PtiloSettingSection.booruSources),
      );
    }
    if (widget.section == PtiloSettingSection.backup) {
      return PtiloSyncSettingsPane(
        controller: widget.controller,
        settingsStore: widget.settingsStore,
        onBack: widget.onBack,
      );
    }
    final children = switch (widget.section) {
      PtiloSettingSection.booruSources => _buildBooruPane(context),
      PtiloSettingSection.gestureCommands => _buildGesturePane(context),
      PtiloSettingSection.aiTranslate => _buildAiTranslatePane(context),
      PtiloSettingSection.mute => _buildMutePane(context),
      PtiloSettingSection.download => _buildDownloadPane(context),
      PtiloSettingSection.about => _buildAboutPane(context),
      _ => const <Widget>[],
    };

    return ListView(
      key: ValueKey('settings_pane_${widget.section.name}'),
      padding: const EdgeInsets.fromLTRB(22, 20, 22, 110),
      children: [
        PtiloSettingsPaneHeader(
          section: widget.section,
          onBack: widget.onBack,
        ),
        for (final w in children) ...[w, const SizedBox(height: 14)],
        PtiloSchemaSettingsSection(
          title: '${widget.section.title}完整高级字段',
          fields: ptiloSettingFieldsForSection(widget.section.name),
          settingsStore: widget.settingsStore,
        ),
      ],
    );
  }

  List<Widget> _buildBooruPane(BuildContext context) {
    final sources = widget.controller.inheritedExternalSources;
    return [
      PtiloSettingsGroupCard(
        title: 'Prisma 扩展站点与多图源适配（已继承 ${sources.length} 站）',
        subtitle: '通过 venire_source_contracts 零耦合继承，所有请求统一走免代理直连通道',
        child: sources.isEmpty
            ? const Text('当前未装配外部扩展图源，可通过 Venire Unified 启动加载全部 Prisma 13 站。')
            : Column(
                children: [
                  for (final src in sources)
                    SwitchListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      value: widget.controller.sourceRegistry
                          .credentialsFor(src.descriptor.id)
                          .enabled,
                      onChanged: (v) =>
                          widget.controller.toggleExternalSiteEnabled(
                            src.descriptor.id,
                            v,
                          ),
                      title: Text(
                        '${src.descriptor.displayName}（${src.descriptor.category.label}）',
                      ),
                      subtitle: Text(
                        src.descriptor.description,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                ],
              ),
      ),
    ];
  }

  List<Widget> _buildGesturePane(BuildContext context) {
    final rec = widget.controller.lastGestureResult;
    final enabled = widget.settingsStore.boolValue('gesture.enabled', true);
    return [
      PtiloSettingsGroupCard(
        title: '单笔手势命令（纯血 Kotlin `:gesture-engine:core`）',
        subtitle: '桌面端右键拖动触发，短按透传右键菜单；移动端单指/双指可配',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('启用全局单笔手势命令'),
              value: enabled,
              onChanged: (v) =>
                  widget.settingsStore.setValue('gesture.enabled', v),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final entry in widget.controller.gestureBindings.entries)
                  Chip(label: Text('${entry.key} → ${entry.value}')),
              ],
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 12,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                FilledButton.tonal(
                  key: const ValueKey('ptilo_gesture_test_btn'),
                  onPressed: widget.controller.testSampleCircleGesture,
                  child: const Text('测试 ○ 手势识别'),
                ),
                if (rec != null)
                  Text(
                    rec.matched
                        ? '识别命中：${rec.symbol} (${rec.displayName}) · 置信度 ${(rec.score * 100).toStringAsFixed(0)}%'
                        : '未命中：${rec.rejectionReason}',
                  ),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildAiTranslatePane(BuildContext context) {
    final excludeAi = widget.settingsStore.boolValue(
      'aiTranslate.hideAiWorks',
      false,
    );
    return [
      PtiloSettingsGroupCard(
        title: '端侧翻译与双语对照样式',
        subtitle: '针对作品标题、画师名、标签与评论，支持直接替换或双语对照',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('启用端侧轻量翻译'),
              value: widget.controller.translationEnabled,
              onChanged: (v) {
                widget.controller.toggleTranslationEnabled(v);
                widget.settingsStore.setValue('aiTranslate.enabled', v);
              },
            ),
            Wrap(
              spacing: 8,
              children: [
                for (final style in PtiloTranslationDisplayStyle.values)
                  ChoiceChip(
                    label: Text(style.label),
                    selected: widget.controller.translationStyle == style,
                    onSelected: (_) {
                      widget.controller.setTranslationStyle(style);
                      widget.settingsStore.setValue(
                        'aiTranslate.displayStyle',
                        style.name,
                      );
                    },
                  ),
              ],
            ),
            const Divider(height: 22),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('列表就地过滤 AI 生成作品'),
              value: excludeAi,
              onChanged: (v) =>
                  widget.settingsStore.setValue('aiTranslate.hideAiWorks', v),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildMutePane(BuildContext context) {
    return [
      PtiloSettingsGroupCard(
        title: '标签屏蔽规则（直连 Kotlin `mute.tag.add / remove`）',
        subtitle: '添加或删除屏蔽标签将实时同步至 Kotlin 后端与所有信息流',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: TextField(
                    key: const ValueKey('ptilo_settings_mute_input'),
                    controller: _muteTagCtrl,
                    decoration: const InputDecoration(
                      isDense: true,
                      hintText: '输入要屏蔽的标签名',
                      border: OutlineInputBorder(),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () async {
                    final tag = _muteTagCtrl.text.trim();
                    if (tag.isEmpty) return;
                    await widget.controller.addMuteTag(tag);
                    _muteTagCtrl.clear();
                  },
                  child: const Text('添加'),
                ),
              ],
            ),
            const SizedBox(height: 10),
            if (widget.controller.mutedTags.isEmpty)
              const Text('当前暂无已屏蔽标签')
            else
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final tag in widget.controller.mutedTags)
                    InputChip(
                      label: Text('#$tag'),
                      onDeleted: () => widget.controller.removeMuteTag(tag),
                    ),
                ],
              ),
          ],
        ),
      ),
    ];
  }


  List<Widget> _buildDownloadPane(BuildContext context) {
    final store = widget.settingsStore;
    final concurrent = store.intValue('download.concurrent', 3);
    final r18Split = store.boolValue('download.r18DivideSave', false);
    final aiSplit = store.boolValue('download.aiDivideSave', false);
    final ugoiraFmt = store.stringValue('download.ugoiraSaveFormat', 'GIF');

    return [
      PtiloSettingsGroupCard(
        title: 'DownloadPathPlanner 命名模板与可逆迁移',
        subtitle: '自定义路径模板，支持一键回滚至上一模板',
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _templateCtrl,
                decoration: const InputDecoration(
                  isDense: true,
                  border: OutlineInputBorder(),
                ),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton.tonal(
              onPressed: () {
                widget.controller.updateDownloadPathTemplate(_templateCtrl.text);
                store.setValue('download.pathTemplate', _templateCtrl.text);
              },
              child: const Text('应用'),
            ),
            if (widget.controller.previousPathTemplate != null) ...[
              const SizedBox(width: 6),
              OutlinedButton(
                onPressed: () {
                  widget.controller.rollbackDownloadPathTemplate();
                  _templateCtrl.text = widget.controller.downloadPathTemplate;
                },
                child: const Text('回滚'),
              ),
            ],
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: '并发线程、动图格式与分类分流',
        subtitle: '同步写入 Kotlin `download.concurrent` 与分类规则',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Text('最大并发下载数'),
                Expanded(
                  child: Slider(
                    value: concurrent.toDouble().clamp(1, 8),
                    min: 1,
                    max: 8,
                    divisions: 7,
                    label: '$concurrent 线程',
                    onChanged: (v) =>
                        store.setValue('download.concurrent', v.round()),
                  ),
                ),
                Text('$concurrent'),
              ],
            ),
            Wrap(
              spacing: 8,
              children: [
                for (final fmt in const ['GIF', 'WebP', 'ZIP'])
                  ChoiceChip(
                    label: Text(fmt),
                    selected: ugoiraFmt == fmt,
                    onSelected: (_) =>
                        store.setValue('download.ugoiraSaveFormat', fmt),
                  ),
              ],
            ),
            const SizedBox(height: 6),
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  title: 'R-18 作品单独分目录保存',
                  value: r18Split,
                  onChanged: (v) =>
                      store.setValue('download.r18DivideSave', v),
                ),
                VenireSettingToggle(
                  title: 'AI 作品单独分目录保存',
                  value: aiSplit,
                  onChanged: (v) => store.setValue('download.aiDivideSave', v),
                ),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildAboutPane(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final scheme = Theme.of(context).colorScheme;
    return [
      if (shell != null)
        PtiloSettingsGroupCard(
          title: 'Venire 工作区切换',
          subtitle: '在聚合壳内切换 Rossi / Ptilo（macOS 也支持 ⌘1 / ⌘2）',
          child: Column(
            children: [
              for (final module in shell.modules)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    key: ValueKey('ptilo_settings_switch_${module.descriptor.id}'),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                    tileColor: module.descriptor.id == shell.activeModuleId
                        ? scheme.primaryContainer
                        : scheme.surfaceContainerHigh,
                    leading: Icon(module.icon),
                    title: Text(module.descriptor.displayName),
                    subtitle: Text(
                      module.descriptor.summary,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    trailing: module.descriptor.id == shell.activeModuleId
                        ? const Chip(label: Text('当前'))
                        : FilledButton.tonal(
                            onPressed: () =>
                                shell.switchToModule(module.descriptor.id),
                            child: const Text('切换'),
                          ),
                  ),
                ),
            ],
          ),
        ),
      PtiloSettingsGroupCard(
        title: 'Ptilo on Venire · GPL-3.0',
        subtitle: '纯血 Kotlin/CMP 核心引擎 + Flutter MD3E 跨平台前端',
        child: Text(
          '运行内核：${widget.controller.capabilities?.backendEngine ?? 'ptilo-pure-kotlin-cmp'}\n'
          '传输通道：${widget.controller.client.transport.transportName}\n'
          '致谢：Tomato · Pixiv-Shaft · PiPixiv · Rossi · Prisma',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ),
    ];
  }
}
