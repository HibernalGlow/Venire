import 'package:flutter/material.dart';
import 'package:venire_design_system/icons.dart';

import 'venire_connected_button_group.dart';
import 'venire_top_workspace.dart';
import 'venire_top_workspace_rule_kernel.dart';

/// 拖拽载荷：携带按钮 ID 与当前所属区域。
@immutable
class VenireDraggedRulePayload {
  const VenireDraggedRulePayload({required this.id, required this.from});
  final String id;
  final VenireTopWorkspaceItemPlacement from;
}

/// 区域元信息（标题、提示文案、色调）。
({String title, String emptyHint, Glyph glyph}) venireRuleZoneMeta(
  VenireTopWorkspaceItemPlacement placement,
) => switch (placement) {
  VenireTopWorkspaceItemPlacement.visible => (
    title: '主栏显示',
    emptyHint: '拖入此处直接外露在顶部栏',
    glyph: AppGlyphs.eye,
  ),
  VenireTopWorkspaceItemPlacement.overflow => (
    title: '收入「更多」',
    emptyHint: '拖入此处收进尾部 ··· 菜单（为空时自动隐藏 ···）',
    glyph: AppGlyphs.more,
  ),
  VenireTopWorkspaceItemPlacement.hidden => (
    title: '已隐藏',
    emptyHint: '拖入此处暂时隐藏该按钮',
    glyph: AppGlyphs.eyeOff,
  ),
};

bool venireCanDropToZone(
  VenireDraggedRulePayload? payload,
  VenireTopWorkspaceItemPlacement target,
  Map<String, VenireTopWorkspaceActionSpec> specById,
) {
  if (payload == null) return false;
  final spec = specById[payload.id];
  if (spec == null) return false;
  if (spec.isSlotPlaceholder &&
      target == VenireTopWorkspaceItemPlacement.overflow) {
    return false;
  }
  return true;
}

/// 统一的拖拽浮标外观（无缩放弹跳，高可读性胶囊）。
Widget buildVenireRuleDragFeedback(
  BuildContext context,
  VenireTopWorkspaceActionSpec spec,
) {
  final theme = Theme.of(context);
  final scheme = theme.colorScheme;
  return Material(
    color: scheme.primaryContainer,
    elevation: 6,
    shadowColor: scheme.shadow.withValues(alpha: 0.35),
    borderRadius: BorderRadius.circular(14),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          IconTheme.merge(
            data: IconThemeData(size: 16, color: scheme.onPrimaryContainer),
            child: spec.icon,
          ),
          const SizedBox(width: 6),
          Text(
            spec.label,
            style: theme.textTheme.labelLarge?.copyWith(
              color: scheme.onPrimaryContainer,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    ),
  );
}

// =============================================================================
// 1. 标签池模式（三区胶囊拖拽，一屏纵览）
// =============================================================================

class VenireRuleEditorChipsView extends StatelessWidget {
  const VenireRuleEditorChipsView({
    super.key,
    required this.specs,
    required this.rules,
    required this.onRulesChanged,
  });

  final List<VenireTopWorkspaceActionSpec> specs;
  final List<VenireTopWorkspaceItemRule> rules;
  final ValueChanged<List<VenireTopWorkspaceItemRule>> onRulesChanged;

  @override
  Widget build(BuildContext context) {
    final specById = {for (final s in specs) s.id: s};

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        for (final placement in VenireTopWorkspaceItemPlacement.values)
          VenireRuleChipsZoneContainer(
            placement: placement,
            items: VenireTopWorkspaceRuleKernel.itemsInZone(rules, placement),
            specById: specById,
            onDropToZone: (draggedId, anchorId) {
              onRulesChanged(
                VenireTopWorkspaceRuleKernel.moveToZone(
                  rules: rules,
                  specs: specs,
                  id: draggedId,
                  targetPlacement: placement,
                  anchorId: anchorId,
                ),
              );
            },
            onToggleShaped: (id) => onRulesChanged(
              VenireTopWorkspaceRuleKernel.toggleShaped(rules: rules, id: id),
            ),
            onQuickPromote: placement == VenireTopWorkspaceItemPlacement.hidden
                ? (id) => onRulesChanged(
                    VenireTopWorkspaceRuleKernel.moveToZone(
                      rules: rules,
                      specs: specs,
                      id: id,
                      targetPlacement: VenireTopWorkspaceItemPlacement.visible,
                    ),
                  )
                : null,
          ),
      ],
    );
  }
}

class VenireRuleChipsZoneContainer extends StatelessWidget {
  const VenireRuleChipsZoneContainer({
    required this.placement,
    required this.items,
    required this.specById,
    required this.onDropToZone,
    this.onToggleShaped,
    this.onQuickPromote,
  });

  final VenireTopWorkspaceItemPlacement placement;
  final List<VenireTopWorkspaceItemRule> items;
  final Map<String, VenireTopWorkspaceActionSpec> specById;
  final void Function(String draggedId, String? anchorId) onDropToZone;
  final ValueChanged<String>? onToggleShaped;
  final ValueChanged<String>? onQuickPromote;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final meta = venireRuleZoneMeta(placement);
    final isMuted = placement == VenireTopWorkspaceItemPlacement.hidden;

    return DragTarget<VenireDraggedRulePayload>(
      onWillAcceptWithDetails: (details) =>
          venireCanDropToZone(details.data, placement, specById),
      onAcceptWithDetails: (details) => onDropToZone(details.data.id, null),
      builder: (context, candidateData, rejectedData) {
        final isHovered = candidateData.isNotEmpty;
        return AnimatedContainer(
          duration: const Duration(milliseconds: 140),
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
          decoration: BoxDecoration(
            color: isHovered
                ? scheme.primaryContainer.withValues(alpha: 0.28)
                : (isMuted
                      ? scheme.surfaceContainerLow
                      : scheme.surfaceContainer),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: isHovered
                  ? scheme.primary
                  : scheme.outlineVariant.withValues(alpha: 0.35),
              width: isHovered ? 1.5 : 1,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              Row(
                children: [
                  GlyphIcon(
                    meta.glyph,
                    size: 14,
                    color: isMuted ? scheme.onSurfaceVariant : scheme.primary,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    meta.title,
                    style: theme.textTheme.labelMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: isMuted
                          ? scheme.onSurfaceVariant
                          : scheme.onSurface,
                    ),
                  ),
                  const SizedBox(width: 6),
                  VenireRuleCountPill(count: items.length, muted: isMuted),
                ],
              ),
              if (items.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Text(
                    meta.emptyHint,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant.withValues(alpha: 0.75),
                    ),
                  ),
                )
              else
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final rule in items)
                      if (specById[rule.id] != null)
                        _DraggableRuleChip(
                          rule: rule,
                          spec: specById[rule.id]!,
                          specById: specById,
                          muted: isMuted,
                          onDropBefore: (draggedId) =>
                              onDropToZone(draggedId, rule.id),
                          onToggleShaped:
                              !isMuted &&
                                  onToggleShaped != null &&
                                  !specById[rule.id]!.isSlotPlaceholder &&
                                  specById[rule.id]!.contentBuilder == null
                              ? () => onToggleShaped!(rule.id)
                              : null,
                          onQuickPromote: onQuickPromote == null
                              ? null
                              : () => onQuickPromote!(rule.id),
                        ),
                  ],
                ),
            ],
          ),
        );
      },
    );
  }
}

class _DraggableRuleChip extends StatelessWidget {
  const _DraggableRuleChip({
    required this.rule,
    required this.spec,
    required this.specById,
    required this.muted,
    required this.onDropBefore,
    this.onToggleShaped,
    this.onQuickPromote,
  });

  final VenireTopWorkspaceItemRule rule;
  final VenireTopWorkspaceActionSpec spec;
  final Map<String, VenireTopWorkspaceActionSpec> specById;
  final bool muted;
  final ValueChanged<String> onDropBefore;
  final VoidCallback? onToggleShaped;
  final VoidCallback? onQuickPromote;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    Widget buildBody({bool dropHighlight = false, bool ghost = false}) {
      return Opacity(
        opacity: ghost ? 0.35 : 1.0,
        child: Container(
          padding: const EdgeInsets.fromLTRB(9, 7, 10, 7),
          decoration: BoxDecoration(
            color: dropHighlight
                ? scheme.primaryContainer.withValues(alpha: 0.65)
                : (muted
                      ? scheme.surfaceContainerHigh.withValues(alpha: 0.65)
                      : scheme.surfaceContainerHighest),
            borderRadius: BorderRadius.circular(13),
            border: Border.all(
              color: dropHighlight
                  ? scheme.primary
                  : scheme.outlineVariant.withValues(alpha: 0.3),
              width: dropHighlight ? 1.5 : 1,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              GlyphIcon(
                AppGlyphs.dragHandle,
                size: 13,
                color: scheme.onSurfaceVariant.withValues(alpha: 0.5),
              ),
              const SizedBox(width: 4),
              IconTheme.merge(
                data: IconThemeData(
                  size: 16,
                  color: muted
                      ? scheme.onSurfaceVariant.withValues(alpha: 0.6)
                      : scheme.onSurface,
                ),
                child: spec.icon,
              ),
              const SizedBox(width: 6),
              Text(
                spec.label,
                style: theme.textTheme.labelMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                  color: muted
                      ? scheme.onSurface.withValues(alpha: 0.6)
                      : scheme.onSurface,
                ),
              ),
              if (onToggleShaped != null) ...[
                const SizedBox(width: 6),
                _RuleShapeToggleButton(
                  shaped: rule.shaped,
                  onTap: onToggleShaped!,
                ),
              ],
              if (onQuickPromote != null) ...[
                const SizedBox(width: 4),
                InkWell(
                  borderRadius: BorderRadius.circular(999),
                  onTap: onQuickPromote,
                  child: Padding(
                    padding: const EdgeInsets.all(2),
                    child: GlyphIcon(
                      AppGlyphs.add,
                      size: 13,
                      color: scheme.primary,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      );
    }

    return DragTarget<VenireDraggedRulePayload>(
      onWillAcceptWithDetails: (details) =>
          details.data.id != rule.id &&
          venireCanDropToZone(details.data, rule.placement, specById),
      onAcceptWithDetails: (details) => onDropBefore(details.data.id),
      builder: (context, candidateData, _) {
        final highlight = candidateData.isNotEmpty;
        return Draggable<VenireDraggedRulePayload>(
          data: VenireDraggedRulePayload(id: rule.id, from: rule.placement),
          feedback: buildVenireRuleDragFeedback(context, spec),
          childWhenDragging: buildBody(ghost: true),
          child: MouseRegion(
            cursor: SystemMouseCursors.grab,
            child: buildBody(dropHighlight: highlight),
          ),
        );
      },
    );
  }
}

// =============================================================================
// 2. 三列看板模式（显示 / 更多 / 隐藏 三列跨区拖拽）
// =============================================================================

class VenireRuleEditorKanbanView extends StatelessWidget {
  const VenireRuleEditorKanbanView({
    super.key,
    required this.specs,
    required this.rules,
    required this.onRulesChanged,
  });

  final List<VenireTopWorkspaceActionSpec> specs;
  final List<VenireTopWorkspaceItemRule> rules;
  final ValueChanged<List<VenireTopWorkspaceItemRule>> onRulesChanged;

  @override
  Widget build(BuildContext context) {
    final specById = {for (final s in specs) s.id: s};

    return LayoutBuilder(
      builder: (context, constraints) {
        final compact = constraints.maxWidth < 460;
        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: compact ? 6 : 8,
            children: [
              for (final placement in VenireTopWorkspaceItemPlacement.values)
                Expanded(
                  child: _KanbanColumn(
                    placement: placement,
                    items: VenireTopWorkspaceRuleKernel.itemsInZone(
                      rules,
                      placement,
                    ),
                    specById: specById,
                    compact: compact,
                    onDrop: (draggedId, anchorId) {
                      onRulesChanged(
                        VenireTopWorkspaceRuleKernel.moveToZone(
                          rules: rules,
                          specs: specs,
                          id: draggedId,
                          targetPlacement: placement,
                          anchorId: anchorId,
                        ),
                      );
                    },
                    onToggleShaped: (id) => onRulesChanged(
                      VenireTopWorkspaceRuleKernel.toggleShaped(
                        rules: rules,
                        id: id,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _KanbanColumn extends StatelessWidget {
  const _KanbanColumn({
    required this.placement,
    required this.items,
    required this.specById,
    required this.compact,
    required this.onDrop,
    this.onToggleShaped,
  });

  final VenireTopWorkspaceItemPlacement placement;
  final List<VenireTopWorkspaceItemRule> items;
  final Map<String, VenireTopWorkspaceActionSpec> specById;
  final bool compact;
  final void Function(String draggedId, String? anchorId) onDrop;
  final ValueChanged<String>? onToggleShaped;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final meta = venireRuleZoneMeta(placement);
    final isMuted = placement == VenireTopWorkspaceItemPlacement.hidden;

    return DragTarget<VenireDraggedRulePayload>(
      onWillAcceptWithDetails: (details) =>
          venireCanDropToZone(details.data, placement, specById),
      onAcceptWithDetails: (details) => onDrop(details.data.id, null),
      builder: (context, candidateData, _) {
        final hovered = candidateData.isNotEmpty;
        return AnimatedContainer(
          duration: const Duration(milliseconds: 140),
          constraints: const BoxConstraints(minHeight: 168),
          padding: EdgeInsets.all(compact ? 7 : 10),
          decoration: BoxDecoration(
            color: hovered
                ? scheme.primaryContainer.withValues(alpha: 0.25)
                : (isMuted
                      ? scheme.surfaceContainerLow
                      : scheme.surfaceContainer),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: hovered
                  ? scheme.primary
                  : scheme.outlineVariant.withValues(alpha: 0.35),
              width: hovered ? 1.5 : 1,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 6,
            children: [
              Row(
                children: [
                  GlyphIcon(
                    meta.glyph,
                    size: 13,
                    color: isMuted ? scheme.onSurfaceVariant : scheme.primary,
                  ),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Text(
                      placement.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: isMuted
                            ? scheme.onSurfaceVariant
                            : scheme.onSurface,
                      ),
                    ),
                  ),
                  VenireRuleCountPill(count: items.length, muted: isMuted),
                ],
              ),
              if (items.isEmpty)
                Expanded(
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      child: Text(
                        '拖入',
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant.withValues(alpha: 0.5),
                        ),
                      ),
                    ),
                  ),
                )
              else
                for (final rule in items)
                  if (specById[rule.id] != null)
                    _KanbanCard(
                      rule: rule,
                      spec: specById[rule.id]!,
                      specById: specById,
                      compact: compact,
                      muted: isMuted,
                      onDropBefore: (draggedId) => onDrop(draggedId, rule.id),
                      onToggleShaped:
                          !isMuted &&
                              onToggleShaped != null &&
                              !specById[rule.id]!.isSlotPlaceholder &&
                              specById[rule.id]!.contentBuilder == null
                          ? () => onToggleShaped!(rule.id)
                          : null,
                    ),
            ],
          ),
        );
      },
    );
  }
}

class _KanbanCard extends StatelessWidget {
  const _KanbanCard({
    required this.rule,
    required this.spec,
    required this.specById,
    required this.compact,
    required this.muted,
    required this.onDropBefore,
    this.onToggleShaped,
  });

  final VenireTopWorkspaceItemRule rule;
  final VenireTopWorkspaceActionSpec spec;
  final Map<String, VenireTopWorkspaceActionSpec> specById;
  final bool compact;
  final bool muted;
  final ValueChanged<String> onDropBefore;
  final VoidCallback? onToggleShaped;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    Widget buildCard({bool highlight = false, bool ghost = false}) {
      return Opacity(
        opacity: ghost ? 0.35 : 1,
        child: Tooltip(
          message: spec.label,
          child: Container(
            padding: EdgeInsets.symmetric(
              horizontal: compact ? 6 : 8,
              vertical: compact ? 7 : 8,
            ),
            decoration: BoxDecoration(
              color: highlight
                  ? scheme.primaryContainer.withValues(alpha: 0.65)
                  : (muted
                        ? scheme.surfaceContainerHigh.withValues(alpha: 0.65)
                        : scheme.surfaceContainerHighest),
              borderRadius: BorderRadius.circular(11),
              border: Border.all(
                color: highlight
                    ? scheme.primary
                    : scheme.outlineVariant.withValues(alpha: 0.25),
              ),
            ),
            child: Row(
              children: [
                IconTheme.merge(
                  data: IconThemeData(
                    size: 15,
                    color: muted
                        ? scheme.onSurfaceVariant.withValues(alpha: 0.6)
                        : scheme.onSurface,
                  ),
                  child: spec.icon,
                ),
                const SizedBox(width: 5),
                Expanded(
                  child: Text(
                    spec.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.labelSmall?.copyWith(
                      fontWeight: FontWeight.w600,
                      color: muted
                          ? scheme.onSurface.withValues(alpha: 0.6)
                          : scheme.onSurface,
                    ),
                  ),
                ),
                if (onToggleShaped != null) ...[
                  const SizedBox(width: 4),
                  _RuleShapeToggleButton(
                    shaped: rule.shaped,
                    onTap: onToggleShaped!,
                  ),
                ],
              ],
            ),
          ),
        ),
      );
    }

    return DragTarget<VenireDraggedRulePayload>(
      onWillAcceptWithDetails: (details) =>
          details.data.id != rule.id &&
          venireCanDropToZone(details.data, rule.placement, specById),
      onAcceptWithDetails: (details) => onDropBefore(details.data.id),
      builder: (context, candidateData, _) {
        return Draggable<VenireDraggedRulePayload>(
          data: VenireDraggedRulePayload(id: rule.id, from: rule.placement),
          feedback: buildVenireRuleDragFeedback(context, spec),
          childWhenDragging: buildCard(ghost: true),
          child: MouseRegion(
            cursor: SystemMouseCursors.grab,
            child: buildCard(highlight: candidateData.isNotEmpty),
          ),
        );
      },
    );
  }
}

// =============================================================================
// 5. 经典列表模式（保留 ↑↓ 微调 + 三段开关）
// =============================================================================

class VenireRuleEditorListView extends StatelessWidget {
  const VenireRuleEditorListView({
    super.key,
    required this.specs,
    required this.rules,
    required this.onRulesChanged,
  });

  final List<VenireTopWorkspaceActionSpec> specs;
  final List<VenireTopWorkspaceItemRule> rules;
  final ValueChanged<List<VenireTopWorkspaceItemRule>> onRulesChanged;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final specById = {for (final s in specs) s.id: s};

    return Material(
      color: scheme.surfaceContainer,
      borderRadius: BorderRadius.circular(18),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          for (var i = 0; i < rules.length; i++)
            () {
              final rule = rules[i];
              final spec = specById[rule.id];
              if (spec == null) return const SizedBox.shrink();
              final isHidden =
                  rule.placement == VenireTopWorkspaceItemPlacement.hidden;
              return Column(
                children: [
                  if (i > 0)
                    Divider(
                      height: 1,
                      indent: 16,
                      endIndent: 16,
                      color: scheme.outlineVariant.withValues(alpha: 0.25),
                    ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
                    child: Row(
                      children: [
                        SizedBox(
                          width: 28,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              InkWell(
                                borderRadius: BorderRadius.circular(6),
                                onTap: i > 0
                                    ? () => onRulesChanged(
                                        VenireTopWorkspaceRuleKernel.moveDelta(
                                          rules: rules,
                                          index: i,
                                          delta: -1,
                                        ),
                                      )
                                    : null,
                                child: GlyphIcon(
                                  AppGlyphs.chevronUp,
                                  size: 16,
                                  color: i > 0
                                      ? scheme.onSurfaceVariant
                                      : scheme.onSurface.withValues(alpha: 0.2),
                                ),
                              ),
                              InkWell(
                                borderRadius: BorderRadius.circular(6),
                                onTap: i < rules.length - 1
                                    ? () => onRulesChanged(
                                        VenireTopWorkspaceRuleKernel.moveDelta(
                                          rules: rules,
                                          index: i,
                                          delta: 1,
                                        ),
                                      )
                                    : null,
                                child: GlyphIcon(
                                  AppGlyphs.chevronDown,
                                  size: 16,
                                  color: i < rules.length - 1
                                      ? scheme.onSurfaceVariant
                                      : scheme.onSurface.withValues(alpha: 0.2),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 6),
                        IconTheme.merge(
                          data: IconThemeData(
                            size: 18,
                            color: isHidden
                                ? scheme.onSurface.withValues(alpha: 0.35)
                                : scheme.onSurfaceVariant,
                          ),
                          child: spec.icon,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            spec.label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.bodyMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                              color: isHidden
                                  ? scheme.onSurface.withValues(alpha: 0.45)
                                  : null,
                            ),
                          ),
                        ),
                        if (!spec.isSlotPlaceholder &&
                            spec.contentBuilder == null) ...[
                          const SizedBox(width: 6),
                          _RuleShapeToggleButton(
                            shaped: rule.shaped,
                            onTap: () => onRulesChanged(
                              VenireTopWorkspaceRuleKernel.toggleShaped(
                                rules: rules,
                                id: rule.id,
                              ),
                            ),
                          ),
                        ],
                        const SizedBox(width: 8),
                        ConnectedButtonGroup.singleSelect<
                          VenireTopWorkspaceItemPlacement
                        >(
                          key: spec.key,
                          size: ConnectedButtonSize.xs,
                          height: 30,
                          selected:
                              spec.isSlotPlaceholder &&
                                  rule.placement ==
                                      VenireTopWorkspaceItemPlacement.overflow
                              ? VenireTopWorkspaceItemPlacement.visible
                              : rule.placement,
                          options: [
                            for (final p
                                in (spec.isSlotPlaceholder
                                    ? const [
                                        VenireTopWorkspaceItemPlacement.visible,
                                        VenireTopWorkspaceItemPlacement.hidden,
                                      ]
                                    : VenireTopWorkspaceItemPlacement.values))
                              ConnectedButtonOption(
                                value: p,
                                label: Text(p.label),
                              ),
                          ],
                          onChanged: (next) => onRulesChanged(
                            VenireTopWorkspaceRuleKernel.setPlacement(
                              rules: rules,
                              specs: specs,
                              id: rule.id,
                              placement: next,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              );
            }(),
        ],
      ),
    );
  }
}

class _RuleShapeToggleButton extends StatelessWidget {
  const _RuleShapeToggleButton({required this.shaped, required this.onTap});

  final bool shaped;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Tooltip(
      message: shaped ? '带形状按钮：已开启（点击关闭）' : '带形状按钮：已关闭（点击开启）',
      child: Material(
        color: shaped
            ? scheme.primaryContainer
            : scheme.surfaceContainerHighest.withValues(alpha: 0.55),
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(4),
            child: GlyphIcon(
              AppGlyphs.sparkle,
              size: 13,
              color: shaped
                  ? scheme.onPrimaryContainer
                  : scheme.onSurfaceVariant.withValues(alpha: 0.72),
            ),
          ),
        ),
      ),
    );
  }
}

class VenireRuleCountPill extends StatelessWidget {
  const VenireRuleCountPill({required this.count, required this.muted});
  final int count;
  final bool muted;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
      decoration: BoxDecoration(
        color: muted
            ? scheme.surfaceContainerHighest.withValues(alpha: 0.6)
            : scheme.primaryContainer.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        '$count',
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          fontSize: 10,
          fontWeight: FontWeight.w800,
          color: muted ? scheme.onSurfaceVariant : scheme.onPrimaryContainer,
        ),
      ),
    );
  }
}
