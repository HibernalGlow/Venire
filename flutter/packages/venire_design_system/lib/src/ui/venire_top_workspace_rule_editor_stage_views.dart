import 'package:flutter/material.dart';
import 'package:venire_design_system/icons.dart';

import 'venire_top_workspace.dart';
import 'venire_top_workspace_rule_editor_views.dart';
import 'venire_top_workspace_rule_kernel.dart';

// =============================================================================
// 3. 预览舞台模式（顶部横槽 + 锚定更多气泡 + 隐藏托盘）
// =============================================================================

class VenireRuleEditorStageView extends StatelessWidget {
  const VenireRuleEditorStageView({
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

    final visibleItems = VenireTopWorkspaceRuleKernel.itemsInZone(
      rules,
      VenireTopWorkspaceItemPlacement.visible,
    );
    final overflowItems = VenireTopWorkspaceRuleKernel.itemsInZone(
      rules,
      VenireTopWorkspaceItemPlacement.overflow,
    );
    final hiddenItems = VenireTopWorkspaceRuleKernel.itemsInZone(
      rules,
      VenireTopWorkspaceItemPlacement.hidden,
    );

    void move(
      String id,
      VenireTopWorkspaceItemPlacement target, [
      String? anchorId,
    ]) {
      onRulesChanged(
        VenireTopWorkspaceRuleKernel.moveToZone(
          rules: rules,
          specs: specs,
          id: id,
          targetPlacement: target,
          anchorId: anchorId,
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        // 顶栏横向槽位舞台
        DragTarget<VenireDraggedRulePayload>(
          onWillAcceptWithDetails: (d) => venireCanDropToZone(
            d.data,
            VenireTopWorkspaceItemPlacement.visible,
            specById,
          ),
          onAcceptWithDetails: (d) =>
              move(d.data.id, VenireTopWorkspaceItemPlacement.visible),
          builder: (context, candidateData, _) {
            final hovered = candidateData.isNotEmpty;
            return AnimatedContainer(
              duration: const Duration(milliseconds: 140),
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
              decoration: BoxDecoration(
                color: hovered
                    ? scheme.primaryContainer.withValues(alpha: 0.25)
                    : scheme.surfaceContainer,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: hovered
                      ? scheme.primary
                      : scheme.outlineVariant.withValues(alpha: 0.45),
                  width: hovered ? 1.5 : 1,
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 8,
                children: [
                  Row(
                    children: [
                      GlyphIcon(
                        AppGlyphs.layoutTabs,
                        size: 14,
                        color: scheme.primary,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        '顶部功能栏（直接左右拖拽排序）',
                        style: theme.textTheme.labelMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const Spacer(),
                      VenireRuleCountPill(count: visibleItems.length, muted: false),
                    ],
                  ),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      spacing: 4,
                      children: [
                        if (visibleItems.isEmpty)
                          Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 10,
                            ),
                            child: Text(
                              '拖入此处外露到顶栏',
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                        for (final rule in visibleItems)
                          if (specById[rule.id] != null)
                            _StageSlotButton(
                              rule: rule,
                              spec: specById[rule.id]!,
                              specById: specById,
                              onDropBefore: (draggedId) => move(
                                draggedId,
                                VenireTopWorkspaceItemPlacement.visible,
                                rule.id,
                              ),
                              onDemote: () => move(
                                rule.id,
                                specById[rule.id]!.isSlotPlaceholder
                                    ? VenireTopWorkspaceItemPlacement.hidden
                                    : VenireTopWorkspaceItemPlacement.overflow,
                              ),
                            ),
                        // 锚定尾部「···」更多按钮标识
                        Container(
                          height: 44,
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          decoration: BoxDecoration(
                            color: overflowItems.isEmpty
                                ? scheme.surfaceContainerHigh.withValues(
                                    alpha: 0.4,
                                  )
                                : scheme.secondaryContainer,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: overflowItems.isEmpty
                                  ? scheme.outlineVariant.withValues(alpha: 0.3)
                                  : scheme.primary.withValues(alpha: 0.4),
                            ),
                          ),
                          alignment: Alignment.center,
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            spacing: 4,
                            children: [
                              GlyphIcon(
                                AppGlyphs.more,
                                size: 17,
                                color: overflowItems.isEmpty
                                    ? scheme.onSurfaceVariant.withValues(
                                        alpha: 0.45,
                                      )
                                    : scheme.onSecondaryContainer,
                              ),
                              if (overflowItems.isNotEmpty)
                                Text(
                                  '${overflowItems.length}',
                                  style: theme.textTheme.labelSmall?.copyWith(
                                    fontWeight: FontWeight.w800,
                                    color: scheme.onSecondaryContainer,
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
        ),
        // 锚定在右侧的「更多菜单」预览气泡卡片
        Align(
          alignment: AlignmentDirectional.centerEnd,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 320),
            child: DragTarget<VenireDraggedRulePayload>(
              onWillAcceptWithDetails: (d) => venireCanDropToZone(
                d.data,
                VenireTopWorkspaceItemPlacement.overflow,
                specById,
              ),
              onAcceptWithDetails: (d) =>
                  move(d.data.id, VenireTopWorkspaceItemPlacement.overflow),
              builder: (context, candidateData, _) {
                final hovered = candidateData.isNotEmpty;
                return AnimatedContainer(
                  duration: const Duration(milliseconds: 140),
                  width: double.infinity,
                  padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                  decoration: BoxDecoration(
                    color: hovered
                        ? scheme.primaryContainer.withValues(alpha: 0.25)
                        : scheme.surfaceContainerHigh,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: hovered
                          ? scheme.primary
                          : scheme.outlineVariant.withValues(alpha: 0.4),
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
                            AppGlyphs.more,
                            size: 14,
                            color: scheme.primary,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            '··· 更多菜单预览',
                            style: theme.textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const Spacer(),
                          VenireRuleCountPill(count: overflowItems.length, muted: false),
                        ],
                      ),
                      if (overflowItems.isEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Text(
                            '为空时顶栏自动隐藏 ··· 按钮',
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        )
                      else
                        for (final rule in overflowItems)
                          if (specById[rule.id] != null)
                            _StageOverflowRow(
                              rule: rule,
                              spec: specById[rule.id]!,
                              specById: specById,
                              onDropBefore: (draggedId) => move(
                                draggedId,
                                VenireTopWorkspaceItemPlacement.overflow,
                                rule.id,
                              ),
                              onPromote: () => move(
                                rule.id,
                                VenireTopWorkspaceItemPlacement.visible,
                              ),
                              onHide: () => move(
                                rule.id,
                                VenireTopWorkspaceItemPlacement.hidden,
                              ),
                            ),
                    ],
                  ),
                );
              },
            ),
          ),
        ),
        // 底部已隐藏托盘
        VenireRuleChipsZoneContainer(
          placement: VenireTopWorkspaceItemPlacement.hidden,
          items: hiddenItems,
          specById: specById,
          onDropToZone: (draggedId, anchorId) => move(
            draggedId,
            VenireTopWorkspaceItemPlacement.hidden,
            anchorId,
          ),
          onQuickPromote: (id) =>
              move(id, VenireTopWorkspaceItemPlacement.visible),
        ),
      ],
    );
  }
}

class _StageSlotButton extends StatelessWidget {
  const _StageSlotButton({
    required this.rule,
    required this.spec,
    required this.specById,
    required this.onDropBefore,
    required this.onDemote,
  });

  final VenireTopWorkspaceItemRule rule;
  final VenireTopWorkspaceActionSpec spec;
  final Map<String, VenireTopWorkspaceActionSpec> specById;
  final ValueChanged<String> onDropBefore;
  final VoidCallback onDemote;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    Widget buildSlot({bool highlight = false, bool ghost = false}) {
      return Opacity(
        opacity: ghost ? 0.35 : 1,
        child: Tooltip(
          message: '${spec.label}（拖拽排序）',
          child: Container(
            height: 44,
            padding: const EdgeInsets.fromLTRB(10, 6, 6, 6),
            decoration: BoxDecoration(
              color: highlight
                  ? scheme.primaryContainer.withValues(alpha: 0.7)
                  : scheme.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: highlight
                    ? scheme.primary
                    : scheme.outlineVariant.withValues(alpha: 0.35),
                width: highlight ? 1.5 : 1,
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                IconTheme.merge(
                  data: IconThemeData(size: 16, color: scheme.onSurface),
                  child: spec.icon,
                ),
                const SizedBox(width: 5),
                Text(
                  spec.label,
                  style: theme.textTheme.labelSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(width: 2),
                InkWell(
                  borderRadius: BorderRadius.circular(999),
                  onTap: onDemote,
                  child: Padding(
                    padding: const EdgeInsets.all(3),
                    child: GlyphIcon(
                      AppGlyphs.close,
                      size: 12,
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return DragTarget<VenireDraggedRulePayload>(
      onWillAcceptWithDetails: (d) =>
          d.data.id != rule.id &&
          venireCanDropToZone(
            d.data,
            VenireTopWorkspaceItemPlacement.visible,
            specById,
          ),
      onAcceptWithDetails: (d) => onDropBefore(d.data.id),
      builder: (context, candidateData, _) {
        return Draggable<VenireDraggedRulePayload>(
          data: VenireDraggedRulePayload(id: rule.id, from: rule.placement),
          feedback: buildVenireRuleDragFeedback(context, spec),
          childWhenDragging: buildSlot(ghost: true),
          child: MouseRegion(
            cursor: SystemMouseCursors.grab,
            child: buildSlot(highlight: candidateData.isNotEmpty),
          ),
        );
      },
    );
  }
}

class _StageOverflowRow extends StatelessWidget {
  const _StageOverflowRow({
    required this.rule,
    required this.spec,
    required this.specById,
    required this.onDropBefore,
    required this.onPromote,
    required this.onHide,
  });

  final VenireTopWorkspaceItemRule rule;
  final VenireTopWorkspaceActionSpec spec;
  final Map<String, VenireTopWorkspaceActionSpec> specById;
  final ValueChanged<String> onDropBefore;
  final VoidCallback onPromote;
  final VoidCallback onHide;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    Widget buildRow({bool highlight = false, bool ghost = false}) {
      return Opacity(
        opacity: ghost ? 0.35 : 1,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          decoration: BoxDecoration(
            color: highlight
                ? scheme.primaryContainer.withValues(alpha: 0.6)
                : scheme.surfaceContainer,
            borderRadius: BorderRadius.circular(11),
            border: Border.all(
              color: highlight
                  ? scheme.primary
                  : scheme.outlineVariant.withValues(alpha: 0.25),
            ),
          ),
          child: Row(
            children: [
              GlyphIcon(
                AppGlyphs.dragHandle,
                size: 13,
                color: scheme.onSurfaceVariant.withValues(alpha: 0.55),
              ),
              const SizedBox(width: 6),
              IconTheme.merge(
                data: IconThemeData(size: 16, color: scheme.onSurfaceVariant),
                child: spec.icon,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  spec.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              Tooltip(
                message: '提升到顶栏外露',
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: onPromote,
                  child: Padding(
                    padding: const EdgeInsets.all(4),
                    child: GlyphIcon(
                      AppGlyphs.arrowUp,
                      size: 14,
                      color: scheme.primary,
                    ),
                  ),
                ),
              ),
              Tooltip(
                message: '隐藏',
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: onHide,
                  child: Padding(
                    padding: const EdgeInsets.all(4),
                    child: GlyphIcon(
                      AppGlyphs.eyeOff,
                      size: 14,
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    return DragTarget<VenireDraggedRulePayload>(
      onWillAcceptWithDetails: (d) =>
          d.data.id != rule.id &&
          venireCanDropToZone(
            d.data,
            VenireTopWorkspaceItemPlacement.overflow,
            specById,
          ),
      onAcceptWithDetails: (d) => onDropBefore(d.data.id),
      builder: (context, candidateData, _) {
        return Draggable<VenireDraggedRulePayload>(
          data: VenireDraggedRulePayload(id: rule.id, from: rule.placement),
          feedback: buildVenireRuleDragFeedback(context, spec),
          childWhenDragging: buildRow(ghost: true),
          child: MouseRegion(
            cursor: SystemMouseCursors.grab,
            child: buildRow(highlight: candidateData.isNotEmpty),
          ),
        );
      },
    );
  }
}

// =============================================================================
// 4. 单轨闸门模式（单一优先级轨道 + 可调溢出分界线）
// =============================================================================

class VenireRuleEditorDividerView extends StatelessWidget {
  const VenireRuleEditorDividerView({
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

    final visibleItems = VenireTopWorkspaceRuleKernel.itemsInZone(
      rules,
      VenireTopWorkspaceItemPlacement.visible,
    );
    final overflowItems = VenireTopWorkspaceRuleKernel.itemsInZone(
      rules,
      VenireTopWorkspaceItemPlacement.overflow,
    );
    final hiddenItems = VenireTopWorkspaceRuleKernel.itemsInZone(
      rules,
      VenireTopWorkspaceItemPlacement.hidden,
    );
    final activeCount = visibleItems.length + overflowItems.length;
    final threshold = visibleItems.length;

    void setThreshold(int next) {
      onRulesChanged(
        VenireTopWorkspaceRuleKernel.applyThreshold(
          rules: rules,
          specs: specs,
          visibleCount: next,
        ),
      );
    }

    void reorderTrack(String draggedId, String targetId) {
      final isFromHidden = hiddenItems.any((r) => r.id == draggedId);
      if (isFromHidden) {
        final targetIsOverflow = overflowItems.any((r) => r.id == targetId);
        onRulesChanged(
          VenireTopWorkspaceRuleKernel.moveToZone(
            rules: rules,
            specs: specs,
            id: draggedId,
            targetPlacement: targetIsOverflow
                ? VenireTopWorkspaceItemPlacement.overflow
                : VenireTopWorkspaceItemPlacement.visible,
            anchorId: targetId,
          ),
        );
      } else {
        onRulesChanged(
          VenireTopWorkspaceRuleKernel.reorderActiveTrack(
            rules: rules,
            specs: specs,
            draggedId: draggedId,
            targetId: targetId,
          ),
        );
      }
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        Container(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
          decoration: BoxDecoration(
            color: scheme.surfaceContainer,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: scheme.outlineVariant.withValues(alpha: 0.35),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 6,
            children: [
              Row(
                children: [
                  GlyphIcon(AppGlyphs.split, size: 14, color: scheme.primary),
                  const SizedBox(width: 6),
                  Text(
                    '优先级轨道（拖拽重排，用闸门切分外露数量）',
                    style: theme.textTheme.labelMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
              // 外露区（闸门之上）
              for (var i = 0; i < visibleItems.length; i++)
                if (specById[visibleItems[i].id] != null)
                  _DividerTrackRow(
                    index: i + 1,
                    rule: visibleItems[i],
                    spec: specById[visibleItems[i].id]!,
                    isOverflow: false,
                    onDropBefore: (draggedId) =>
                        reorderTrack(draggedId, visibleItems[i].id),
                    onHide: () => onRulesChanged(
                      VenireTopWorkspaceRuleKernel.moveToZone(
                        rules: rules,
                        specs: specs,
                        id: visibleItems[i].id,
                        targetPlacement: VenireTopWorkspaceItemPlacement.hidden,
                      ),
                    ),
                  ),
              // 可调溢出闸门分割线
              _OverflowGateBar(
                visibleCount: threshold,
                activeCount: activeCount,
                onDecrease: threshold > 0
                    ? () => setThreshold(threshold - 1)
                    : null,
                onIncrease: threshold < activeCount
                    ? () => setThreshold(threshold + 1)
                    : null,
              ),
              // 更多区（闸门之下）
              if (overflowItems.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  child: Text(
                    '当前所有启用项均已外露（自动隐藏 ··· 按钮）',
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                )
              else
                for (var i = 0; i < overflowItems.length; i++)
                  if (specById[overflowItems[i].id] != null)
                    _DividerTrackRow(
                      index: visibleItems.length + i + 1,
                      rule: overflowItems[i],
                      spec: specById[overflowItems[i].id]!,
                      isOverflow: true,
                      onDropBefore: (draggedId) =>
                          reorderTrack(draggedId, overflowItems[i].id),
                      onHide: () => onRulesChanged(
                        VenireTopWorkspaceRuleKernel.moveToZone(
                          rules: rules,
                          specs: specs,
                          id: overflowItems[i].id,
                          targetPlacement:
                              VenireTopWorkspaceItemPlacement.hidden,
                        ),
                      ),
                    ),
            ],
          ),
        ),
        VenireRuleChipsZoneContainer(
          placement: VenireTopWorkspaceItemPlacement.hidden,
          items: hiddenItems,
          specById: specById,
          onDropToZone: (draggedId, anchorId) => onRulesChanged(
            VenireTopWorkspaceRuleKernel.moveToZone(
              rules: rules,
              specs: specs,
              id: draggedId,
              targetPlacement: VenireTopWorkspaceItemPlacement.hidden,
              anchorId: anchorId,
            ),
          ),
          onQuickPromote: (id) => onRulesChanged(
            VenireTopWorkspaceRuleKernel.moveToZone(
              rules: rules,
              specs: specs,
              id: id,
              targetPlacement: VenireTopWorkspaceItemPlacement.visible,
            ),
          ),
        ),
      ],
    );
  }
}

class _OverflowGateBar extends StatelessWidget {
  const _OverflowGateBar({
    required this.visibleCount,
    required this.activeCount,
    required this.onDecrease,
    required this.onIncrease,
  });

  final int visibleCount;
  final int activeCount;
  final VoidCallback? onDecrease;
  final VoidCallback? onIncrease;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(
            child: Divider(
              height: 1,
              color: scheme.primary.withValues(alpha: 0.45),
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: scheme.primaryContainer.withValues(alpha: 0.55),
              borderRadius: BorderRadius.circular(999),
              border: Border.all(
                color: scheme.primary.withValues(alpha: 0.4),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 4,
              children: [
                Tooltip(
                  message: '减少外露数量（上移闸门）',
                  child: InkWell(
                    borderRadius: BorderRadius.circular(999),
                    onTap: onDecrease,
                    child: Padding(
                      padding: const EdgeInsets.all(2),
                      child: GlyphIcon(
                        AppGlyphs.remove,
                        size: 13,
                        color: onDecrease != null
                            ? scheme.onPrimaryContainer
                            : scheme.onPrimaryContainer.withValues(alpha: 0.3),
                      ),
                    ),
                  ),
                ),
                Text(
                  '外露前 $visibleCount / $activeCount 项 · 以下收入更多',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: scheme.onPrimaryContainer,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Tooltip(
                  message: '增加外露数量（下移闸门）',
                  child: InkWell(
                    borderRadius: BorderRadius.circular(999),
                    onTap: onIncrease,
                    child: Padding(
                      padding: const EdgeInsets.all(2),
                      child: GlyphIcon(
                        AppGlyphs.add,
                        size: 13,
                        color: onIncrease != null
                            ? scheme.onPrimaryContainer
                            : scheme.onPrimaryContainer.withValues(alpha: 0.3),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Divider(
              height: 1,
              color: scheme.primary.withValues(alpha: 0.45),
            ),
          ),
        ],
      ),
    );
  }
}

class _DividerTrackRow extends StatelessWidget {
  const _DividerTrackRow({
    required this.index,
    required this.rule,
    required this.spec,
    required this.isOverflow,
    required this.onDropBefore,
    required this.onHide,
  });

  final int index;
  final VenireTopWorkspaceItemRule rule;
  final VenireTopWorkspaceActionSpec spec;
  final bool isOverflow;
  final ValueChanged<String> onDropBefore;
  final VoidCallback onHide;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    Widget buildRow({bool highlight = false, bool ghost = false}) {
      return Opacity(
        opacity: ghost ? 0.35 : 1,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
          decoration: BoxDecoration(
            color: highlight
                ? scheme.primaryContainer.withValues(alpha: 0.6)
                : (isOverflow
                      ? scheme.surfaceContainerLow
                      : scheme.surfaceContainerHigh),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: highlight
                  ? scheme.primary
                  : scheme.outlineVariant.withValues(alpha: 0.25),
            ),
          ),
          child: Row(
            children: [
              GlyphIcon(
                AppGlyphs.dragHandle,
                size: 14,
                color: scheme.onSurfaceVariant.withValues(alpha: 0.5),
              ),
              const SizedBox(width: 6),
              SizedBox(
                width: 18,
                child: Text(
                  '$index',
                  textAlign: TextAlign.center,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: isOverflow
                        ? scheme.onSurfaceVariant.withValues(alpha: 0.65)
                        : scheme.primary,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              IconTheme.merge(
                data: IconThemeData(
                  size: 16,
                  color: isOverflow
                      ? scheme.onSurfaceVariant
                      : scheme.onSurface,
                ),
                child: spec.icon,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  spec.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall?.copyWith(
                    fontWeight: FontWeight.w600,
                    color: isOverflow
                        ? scheme.onSurfaceVariant
                        : scheme.onSurface,
                  ),
                ),
              ),
              Tooltip(
                message: '隐藏',
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: onHide,
                  child: Padding(
                    padding: const EdgeInsets.all(4),
                    child: GlyphIcon(
                      AppGlyphs.eyeOff,
                      size: 14,
                      color: scheme.onSurfaceVariant.withValues(alpha: 0.7),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    return DragTarget<VenireDraggedRulePayload>(
      onWillAcceptWithDetails: (d) => d.data.id != rule.id,
      onAcceptWithDetails: (d) => onDropBefore(d.data.id),
      builder: (context, candidateData, _) {
        return Draggable<VenireDraggedRulePayload>(
          data: VenireDraggedRulePayload(id: rule.id, from: rule.placement),
          feedback: buildVenireRuleDragFeedback(context, spec),
          childWhenDragging: buildRow(ghost: true),
          child: MouseRegion(
            cursor: SystemMouseCursors.grab,
            child: buildRow(highlight: candidateData.isNotEmpty),
          ),
        );
      },
    );
  }
}
