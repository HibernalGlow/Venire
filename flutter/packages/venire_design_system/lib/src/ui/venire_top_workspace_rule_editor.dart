import 'package:flutter/material.dart';
import 'package:venire_design_system/icons.dart';

import 'venire_connected_button_group.dart';
import 'venire_top_workspace.dart';
import 'venire_top_workspace_rule_editor_stage_views.dart';
import 'venire_top_workspace_rule_editor_views.dart';
import 'venire_top_workspace_rule_kernel.dart';

export 'venire_top_workspace_rule_editor_stage_views.dart'
    show VenireRuleEditorStageView, VenireRuleEditorDividerView;
export 'venire_top_workspace_rule_editor_views.dart'
    show
        VenireRuleEditorChipsView,
        VenireRuleEditorKanbanView,
        VenireRuleEditorListView;

/// 多视图统一的顶部功能区按钮规则编辑器：
/// - 共用 [VenireTopWorkspaceRuleKernel] 同一套不可变规则内核；
/// - 随时切换 5 种交互形态：标签池 / 三列看板 / 预览舞台 / 单轨闸门 / 经典列表；
/// - 内置一键场景预设（极简 / 均衡 / 全开），任意模式修改立即同步至同一份规则列表。
class VenireTopWorkspaceActionRuleEditor extends StatefulWidget {
  const VenireTopWorkspaceActionRuleEditor({
    super.key,
    required this.specs,
    required this.rules,
    required this.onRulesChanged,
    this.mode,
    this.onModeChanged,
    this.showPresets = true,
    this.customizeActionId = kVenireTopWorkspaceCustomizeActionId,
  });

  final List<VenireTopWorkspaceActionSpec> specs;
  final List<VenireTopWorkspaceItemRule> rules;
  final ValueChanged<List<VenireTopWorkspaceItemRule>> onRulesChanged;

  /// 受控模式；若为 null 则自动跟随 [VenireTopWorkspaceRuleKernel.preferredMode]。
  final VenireActionRuleEditorMode? mode;
  final ValueChanged<VenireActionRuleEditorMode>? onModeChanged;

  /// 是否在编辑器顶部展示「极简 / 均衡 / 全开」一键预设条。
  final bool showPresets;

  /// 自定义动作 ID（用于在「极简」预设中优先收入「更多」）。
  final String customizeActionId;

  @override
  State<VenireTopWorkspaceActionRuleEditor> createState() =>
      _VenireTopWorkspaceActionRuleEditorState();
}

class _VenireTopWorkspaceActionRuleEditorState
    extends State<VenireTopWorkspaceActionRuleEditor> {
  void _selectMode(VenireActionRuleEditorMode next) {
    VenireTopWorkspaceRuleKernel.preferredMode.value = next;
    widget.onModeChanged?.call(next);
  }

  @override
  Widget build(BuildContext context) {
    final controlled = widget.mode;
    if (controlled != null) {
      return _buildBody(context, controlled);
    }
    return ValueListenableBuilder<VenireActionRuleEditorMode>(
      valueListenable: VenireTopWorkspaceRuleKernel.preferredMode,
      builder: (context, activeMode, _) => _buildBody(context, activeMode),
    );
  }

  Widget _buildBody(
    BuildContext context,
    VenireActionRuleEditorMode activeMode,
  ) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final normalized = VenireTopWorkspaceRuleKernel.normalize(
      rules: widget.rules,
      specs: widget.specs,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        // 顶部控制条：5 种编辑视图切换 + 一键场景预设
        Row(
          children: [
            Expanded(
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child:
                    ConnectedButtonGroup.singleSelect<
                      VenireActionRuleEditorMode
                    >(
                      size: ConnectedButtonSize.xs,
                      height: 32,
                      displayMode: ConnectedButtonDisplayMode.selectedLabel,
                      selected: activeMode,
                      options: [
                        for (final m in VenireActionRuleEditorMode.values)
                          ConnectedButtonOption(
                            key: ValueKey('venire_rule_editor_mode_${m.name}'),
                            value: m,
                            icon: GlyphIcon(m.glyph, size: 14),
                            label: Text(m.shortLabel),
                            tooltip: '${m.label}：${m.description}',
                          ),
                      ],
                      onChanged: _selectMode,
                    ),
              ),
            ),
            if (widget.showPresets) ...[
              const SizedBox(width: 8),
              PopupMenuButton<VenireActionRulePreset>(
                tooltip: '一键场景预设',
                onSelected: (preset) => widget.onRulesChanged(
                  VenireTopWorkspaceRuleKernel.applyPreset(
                    rules: normalized,
                    specs: widget.specs,
                    preset: preset,
                    customizeActionId: widget.customizeActionId,
                  ),
                ),
                itemBuilder: (context) => [
                  for (final preset in VenireActionRulePreset.values)
                    PopupMenuItem<VenireActionRulePreset>(
                      value: preset,
                      child: Row(
                        children: [
                          GlyphIcon(
                            preset.glyph,
                            size: 16,
                            color: scheme.primary,
                          ),
                          const SizedBox(width: 8),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                preset.label,
                                style: theme.textTheme.bodyMedium?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                preset.description,
                                style: theme.textTheme.labelSmall?.copyWith(
                                  color: scheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                ],
                child: Container(
                  height: 32,
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerHigh,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: scheme.outlineVariant.withValues(alpha: 0.35),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 4,
                    children: [
                      GlyphIcon(
                        AppGlyphs.sparkle,
                        size: 14,
                        color: scheme.primary,
                      ),
                      Text(
                        '预设',
                        style: theme.textTheme.labelSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
        // 当前选中视图（共用同一份 specs + normalized rules）
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 160),
          switchInCurve: Curves.easeOutCubic,
          switchOutCurve: Curves.easeInCubic,
          child: KeyedSubtree(
            key: ValueKey(activeMode),
            child: switch (activeMode) {
              VenireActionRuleEditorMode.chips => VenireRuleEditorChipsView(
                specs: widget.specs,
                rules: normalized,
                onRulesChanged: widget.onRulesChanged,
              ),
              VenireActionRuleEditorMode.kanban => VenireRuleEditorKanbanView(
                specs: widget.specs,
                rules: normalized,
                onRulesChanged: widget.onRulesChanged,
              ),
              VenireActionRuleEditorMode.stage => VenireRuleEditorStageView(
                specs: widget.specs,
                rules: normalized,
                onRulesChanged: widget.onRulesChanged,
              ),
              VenireActionRuleEditorMode.divider => VenireRuleEditorDividerView(
                specs: widget.specs,
                rules: normalized,
                onRulesChanged: widget.onRulesChanged,
              ),
              VenireActionRuleEditorMode.list => VenireRuleEditorListView(
                specs: widget.specs,
                rules: normalized,
                onRulesChanged: widget.onRulesChanged,
              ),
            },
          ),
        ),
      ],
    );
  }
}
