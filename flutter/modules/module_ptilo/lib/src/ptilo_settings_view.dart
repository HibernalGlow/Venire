import 'package:flutter/material.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_network_direct/venire_network_direct.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_navigation_shell.dart';
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';

/// Ptilo 模块内建设置与 Venire 工作区切换视图（复用 `VenireShellScope` + `venire_network_direct`）：
/// - 在 Venire 聚合壳内展示全局「工作区切换（Rossi ↔ Ptilo）」、明暗模式与 6 套色板预设；
/// - 收纳 Ptilo 自身的 3 种导航形态、免代理直连多通道、端侧翻译、弹幕过滤与纯血 Kotlin 手势测试区。
class PtiloSettingsView extends StatelessWidget {
  const PtiloSettingsView({
    super.key,
    required this.controller,
    required this.sidebarStyle,
    required this.sidebarExpanded,
    required this.onSelectSidebarStyle,
    required this.onToggleSidebarExpanded,
    this.showBackButton = false,
    this.onBack,
  });

  final PtiloWorkspaceController controller;
  final PtiloSidebarStyle sidebarStyle;
  final bool sidebarExpanded;
  final ValueChanged<PtiloSidebarStyle> onSelectSidebarStyle;
  final VoidCallback onToggleSidebarExpanded;
  final bool showBackButton;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final shell = VenireShellScope.maybeOf(context);
    final rec = controller.lastGestureResult;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 120),
      children: [
        Row(
          children: [
            if (showBackButton && onBack != null) ...[
              IconButton(
                key: const ValueKey('ptilo_settings_back'),
                onPressed: onBack,
                icon: const Icon(Icons.arrow_back_rounded),
                tooltip: '返回',
              ),
              const SizedBox(width: 4),
            ],
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: scheme.primaryContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              alignment: Alignment.center,
              child: PtiloVectorIcon(
                PtiloVectorIconData.settings,
                size: 20,
                color: scheme.onPrimaryContainer,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '设置中心（ADR-0009 / 0010 / 0011）',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    '工作区切换、MD3E 外观主题、免代理直连与纯血 Kotlin 手势引擎',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 18),
        if (shell != null) ...[
          _SettingsSectionCard(
            title: 'Venire 工作区切换',
            subtitle: '在当前子模块直接切换入口（macOS 顶部菜单「工作区」也可 ⌘1 / ⌘2 切换）',
            child: Column(
              children: [
                for (final module in shell.modules)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: _ModuleSwitchTile(
                      module: module,
                      selected: module.descriptor.id == shell.activeModuleId,
                      canOpenSeparateWindow: false,
                      canPinShortcut: false,
                      onTap: () => shell.switchToModule(module.descriptor.id),
                      onOpenWindow: () {},
                      onPinShortcut: () {},
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          _SettingsSectionCard(
            title: 'Venire 主题与色板',
            subtitle: '全局 MD3E 色阶与明暗模式（实时同步全外壳）',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SwitchListTile(
                  key: const ValueKey('ptilo_settings_dark_mode'),
                  contentPadding: EdgeInsets.zero,
                  value: shell.isDarkMode,
                  onChanged: (_) => shell.toggleThemeMode(),
                  title: const Text('深色模式'),
                  subtitle: Text(shell.isDarkMode ? '当前：深色' : '当前：浅色'),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final preset in VenirePalettePreset.values)
                      ChoiceChip(
                        key: ValueKey('ptilo_settings_preset_${preset.name}'),
                        label: Text(preset.label),
                        selected: preset == shell.preset,
                        onSelected: (_) => shell.setPreset(preset),
                      ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
        ],
        _SettingsSectionCard(
          title: 'Ptilo 导航布局',
          subtitle: '桌面/平板三形态侧栏与展开状态',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final style in PtiloSidebarStyle.values)
                    ChoiceChip(
                      label: Text(style.label),
                      selected: style == sidebarStyle,
                      onSelected: (_) => onSelectSidebarStyle(style),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                value: sidebarExpanded,
                onChanged: (_) => onToggleSidebarExpanded(),
                title: const Text('展开桌面侧栏标签'),
                subtitle: Text(sidebarExpanded ? '显示分组标签与文字标题' : '紧凑图标模式'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        _SettingsSectionCard(
          title: '免代理直连多通道（venire_network_direct）',
          subtitle: '默认 Rust rhttp DoH/ECH/SNI-Bypass，可选回退原版 Ptilo JVM',
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final mode in DirectTransportMode.values)
                ChoiceChip(
                  label: Text(mode.label),
                  selected: controller.directNetworkConfig.mode == mode,
                  onSelected: (_) => controller.setDirectNetworkConfig(
                    DirectTransportConfig(
                      mode: mode,
                      dohPreset: controller.directNetworkConfig.dohPreset,
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        _SettingsSectionCard(
          title: '端侧翻译与弹幕过滤',
          subtitle: '支持直接替换/双语对照与 Shaft 垃圾评论过滤',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('端侧轻量翻译（标题/画师名/标签/评论）'),
                value: controller.translationEnabled,
                onChanged: controller.toggleTranslationEnabled,
              ),
              Wrap(
                spacing: 8,
                children: [
                  for (final style in PtiloTranslationDisplayStyle.values)
                    ChoiceChip(
                      label: Text(style.label),
                      selected: controller.translationStyle == style,
                      onSelected: (_) => controller.setTranslationStyle(style),
                    ),
                ],
              ),
              const Divider(),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('弹幕 Shaft 垃圾评论与非文字评论过滤'),
                value: controller.danmakuSpamFilterEnabled,
                onChanged: controller.toggleDanmakuSpamFilter,
              ),
              Wrap(
                spacing: 6,
                children: [
                  for (final src in DanmakuSource.values)
                    FilterChip(
                      label: Text(src.label),
                      selected: controller.danmakuSources.contains(src),
                      onSelected: (v) => controller.toggleDanmakuSource(src, v),
                    ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        _SettingsSectionCard(
          title: '单笔手势命令（纯血 Kotlin :gesture-engine:core）',
          subtitle: '右键拖动触发单笔手势，短按透传右键菜单',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final entry in controller.gestureBindings.entries)
                    Chip(label: Text('${entry.key} → ${entry.value}')),
                ],
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 12,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  FilledButton.tonal(
                    key: const ValueKey('ptilo_gesture_test_btn'),
                    onPressed: controller.testSampleCircleGesture,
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
        if (controller.inheritedExternalSources.isNotEmpty) ...[
          const SizedBox(height: 14),
          _SettingsSectionCard(
            title:
                'Prisma 扩展站点适配（已继承 ${controller.inheritedExternalSources.length} 站）',
            subtitle: '通过 venire_source_contracts 零耦合继承，所有请求统一走免代理直连通道',
            child: Column(
              children: [
                for (final src in controller.inheritedExternalSources)
                  SwitchListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    value: controller.sourceRegistry
                        .credentialsFor(src.descriptor.id)
                        .enabled,
                    onChanged: (v) => controller.toggleExternalSiteEnabled(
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
        ],
      ],
    );
  }
}

class _SettingsSectionCard extends StatelessWidget {
  const _SettingsSectionCard({
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerLow,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: BorderSide(
          color: scheme.outlineVariant.withValues(alpha: 0.35),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              subtitle,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 12),
            child,
          ],
        ),
      ),
    );
  }
}

class _ModuleSwitchTile extends StatelessWidget {
  const _ModuleSwitchTile({
    required this.module,
    required this.selected,
    required this.canOpenSeparateWindow,
    required this.canPinShortcut,
    required this.onTap,
    required this.onOpenWindow,
    required this.onPinShortcut,
  });

  final VenireUiModule module;
  final bool selected;
  final bool canOpenSeparateWindow;
  final bool canPinShortcut;
  final VoidCallback onTap;
  final VoidCallback onOpenWindow;
  final VoidCallback onPinShortcut;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return InkWell(
      key: ValueKey('ptilo_settings_switch_${module.descriptor.id}'),
      borderRadius: BorderRadius.circular(16),
      onTap: selected ? null : onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: selected
              ? scheme.primaryContainer
              : scheme.surfaceContainerHigh,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Row(
          children: [
            Icon(
              module.icon,
              size: 20,
              color: selected ? scheme.onPrimaryContainer : scheme.primary,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    module.descriptor.displayName,
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: selected
                          ? scheme.onPrimaryContainer
                          : scheme.onSurface,
                    ),
                  ),
                  Text(
                    module.descriptor.summary,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: selected
                          ? scheme.onPrimaryContainer.withValues(alpha: 0.82)
                          : scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            if (canPinShortcut)
              IconButton(
                key: ValueKey('ptilo_pin_shortcut_${module.descriptor.id}'),
                tooltip: '添加 ${module.descriptor.displayName} 独立桌面快捷方式',
                onPressed: onPinShortcut,
                icon: const Icon(Icons.add_to_home_screen_rounded, size: 18),
              ),
            if (canOpenSeparateWindow && !selected)
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: OutlinedButton(
                  key: ValueKey('ptilo_open_window_${module.descriptor.id}'),
                  onPressed: onOpenWindow,
                  child: const Text('独立窗口'),
                ),
              ),
            selected
                ? Text(
                    '当前',
                    style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: scheme.onPrimaryContainer,
                      fontWeight: FontWeight.w700,
                    ),
                  )
                : FilledButton.tonal(
                    onPressed: onTap,
                    child: const Text('切换'),
                  ),
          ],
        ),
      ),
    );
  }
}
