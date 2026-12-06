import 'dart:convert';

import 'package:flutter/material.dart';

import 'ptilo_navigation_shell.dart';
import 'ptilo_settings_store.dart';

/// 1:1 对齐原版 `PtiloSidebarCommon.kt` 长按/右键主导航栏触发的 Dock 定制面板：
/// 读取并回写 `navigation.dockTabOrder` 与 `navigation.dockHiddenTabs` 至后端设置，
/// 不修改当前侧栏形态（`PtiloSidebarStyle`）。
Future<void> showPtiloDockCustomizationDialog(
  BuildContext context, {
  required PtiloSettingsStore settingsStore,
}) {
  return showDialog<void>(
    context: context,
    builder: (dialogContext) =>
        _PtiloDockCustomizationDialog(settingsStore: settingsStore),
  );
}

class _PtiloDockCustomizationDialog extends StatefulWidget {
  const _PtiloDockCustomizationDialog({required this.settingsStore});

  final PtiloSettingsStore settingsStore;

  @override
  State<_PtiloDockCustomizationDialog> createState() =>
      _PtiloDockCustomizationDialogState();
}

/// 解析 `navigation.dockTabOrder`（去重、补齐缺项、失败回退 `PtiloTab.values`）。
List<PtiloTab> resolvePtiloDockTabOrder(PtiloSettingsStore? settingsStore) {
  final raw = settingsStore?.stringValue('navigation.dockTabOrder', '') ?? '';
  if (raw.trim().isNotEmpty) {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is List) {
        final byName = {for (final t in PtiloTab.values) t.name: t};
        final parsed = <PtiloTab>[];
        for (final entry in decoded.whereType<String>()) {
          final tab = byName[entry];
          if (tab != null && !parsed.contains(tab)) parsed.add(tab);
        }
        for (final tab in PtiloTab.values) {
          if (!parsed.contains(tab)) parsed.add(tab);
        }
        if (parsed.isNotEmpty) return parsed;
      }
    } catch (_) {}
  }
  return List<PtiloTab>.of(PtiloTab.values);
}

/// 解析 `navigation.dockHiddenTabs`（空值或解析失败均视为空集合）。
Set<PtiloTab> resolvePtiloDockHiddenTabs(PtiloSettingsStore? settingsStore) {
  final raw = settingsStore?.stringValue('navigation.dockHiddenTabs', '') ?? '';
  if (raw.trim().isEmpty) return <PtiloTab>{};
  try {
    final decoded = jsonDecode(raw);
    if (decoded is List) {
      final byName = {for (final t in PtiloTab.values) t.name: t};
      return {
        for (final entry in decoded.whereType<String>())
          if (byName[entry] != null) byName[entry]!,
      };
    }
  } catch (_) {}
  return <PtiloTab>{};
}

/// 返回最终应在 Dock/侧栏中显示的有序标签列表（保证至少保留 1 项）。
List<PtiloTab> resolvePtiloDockVisibleTabs(PtiloSettingsStore? settingsStore) {
  final order = resolvePtiloDockTabOrder(settingsStore);
  final hidden = resolvePtiloDockHiddenTabs(settingsStore);
  final visible = [
    for (final tab in order)
      if (!hidden.contains(tab)) tab,
  ];
  return visible.isNotEmpty ? visible : order;
}

/// 导航栏与 Dock 的统一只读配置快照（从 `PtiloSettingsStore` 单源解析，供 `PtiloNavigationShell` 渲染）。
@immutable
final class PtiloDockConfig {
  const PtiloDockConfig({
    required this.visibleTabs,
    required this.hasCustomOrder,
    required this.sidebarStyle,
    required this.sidebarExpanded,
    required this.labelDisplayMode,
  });

  factory PtiloDockConfig.fromSettings(
    PtiloSettingsStore settingsStore, {
    required PtiloSidebarStyle fallbackStyle,
    required bool fallbackExpanded,
  }) {
    final visibleTabs = resolvePtiloDockVisibleTabs(settingsStore);
    final rawOrder = settingsStore
        .stringValue('navigation.dockTabOrder', '')
        .trim();
    final hasCustomOrder = rawOrder.isNotEmpty;
    final styleRaw = settingsStore
        .stringValue('navigation.sidebarStyle', '')
        .trim();
    final sidebarStyle = PtiloSidebarStyle.values.firstWhere(
      (s) => s.name == styleRaw,
      orElse: () => fallbackStyle,
    );
    final sidebarExpanded = settingsStore.boolValue(
      'navigation.sidebarExpanded',
      fallbackExpanded,
    );
    final labelDisplayMode = settingsStore.stringValue(
      'navigation.dockLabelDisplayMode',
      'auto',
    );
    return PtiloDockConfig(
      visibleTabs: visibleTabs,
      hasCustomOrder: hasCustomOrder,
      sidebarStyle: sidebarStyle,
      sidebarExpanded: sidebarExpanded,
      labelDisplayMode: labelDisplayMode,
    );
  }

  final List<PtiloTab> visibleTabs;
  final bool hasCustomOrder;
  final PtiloSidebarStyle sidebarStyle;
  final bool sidebarExpanded;
  final String labelDisplayMode;
}

class _PtiloDockCustomizationDialogState
    extends State<_PtiloDockCustomizationDialog> {
  late List<PtiloTab> _order;
  late Set<PtiloTab> _hidden;

  @override
  void initState() {
    super.initState();
    _order = resolvePtiloDockTabOrder(widget.settingsStore);
    _hidden = resolvePtiloDockHiddenTabs(widget.settingsStore);
  }

  Future<void> _save() async {
    await widget.settingsStore.setValue(
      'navigation.dockTabOrder',
      jsonEncode([for (final t in _order) t.name]),
    );
    await widget.settingsStore.setValue(
      'navigation.dockHiddenTabs',
      jsonEncode([for (final t in _hidden) t.name]),
    );
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return AlertDialog(
      key: const ValueKey('ptilo_dock_customization_dialog'),
      title: const Text('Dock 与导航定制'),
      content: SizedBox(
        width: 380,
        height: 360,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '拖动调整导航项顺序，或切换开关控制是否在导航栏显示。',
              style: Theme.of(
                context,
              ).textTheme.bodySmall?.copyWith(color: scheme.onSurfaceVariant),
            ),
            const SizedBox(height: 10),
            Expanded(
              child: ReorderableListView.builder(
                itemCount: _order.length,
                onReorder: (oldIndex, newIndex) {
                  setState(() {
                    if (newIndex > oldIndex) newIndex -= 1;
                    final moved = _order.removeAt(oldIndex);
                    _order.insert(newIndex, moved);
                  });
                },
                itemBuilder: (context, index) {
                  final tab = _order[index];
                  final visible = !_hidden.contains(tab);
                  return ListTile(
                    key: ValueKey('dock_tab_${tab.name}'),
                    dense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                    title: Text(tab.labelT),
                    trailing: Switch(
                      value: visible,
                      onChanged: (next) {
                        if (!next && _order.length - _hidden.length <= 1) {
                          return;
                        }
                        setState(() {
                          if (next) {
                            _hidden.remove(tab);
                          } else {
                            _hidden.add(tab);
                          }
                        });
                      },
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
          onPressed: () {
            setState(() {
              _order = List<PtiloTab>.of(PtiloTab.values);
              _hidden.clear();
            });
          },
          child: const Text('重置默认'),
        ),
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('取消'),
        ),
        FilledButton(onPressed: _save, child: const Text('保存')),
      ],
    );
  }
}
