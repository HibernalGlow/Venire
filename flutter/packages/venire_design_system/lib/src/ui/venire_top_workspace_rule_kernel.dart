import 'package:flutter/foundation.dart';
import 'package:venire_design_system/icons.dart';

import 'venire_top_workspace.dart';

/// 顶部功能区按钮规则编辑器的 5 种交互视图（共用同一内核状态与规则变换）。
enum VenireActionRuleEditorMode {
  chips('标签池', '标签', AppGlyphs.apps, '三区胶囊拖拽，一屏纵览'),
  kanban('三列看板', '看板', AppGlyphs.columnsThree, '显示 / 更多 / 隐藏三列跨区拖拽'),
  stage('预览舞台', '舞台', AppGlyphs.layoutTabs, '所见即所得，顶栏与更多菜单直接排布'),
  divider('单轨闸门', '闸门', AppGlyphs.split, '单一优先级轨道 + 溢出分界线'),
  list('经典列表', '列表', AppGlyphs.layoutList, '逐行微调顺序与三段开关');

  const VenireActionRuleEditorMode(
    this.label,
    this.shortLabel,
    this.glyph,
    this.description,
  );

  final String label;
  final String shortLabel;
  final Glyph glyph;
  final String description;

  static VenireActionRuleEditorMode fromWire(
    Object? raw, {
    VenireActionRuleEditorMode fallback = VenireActionRuleEditorMode.chips,
  }) => switch (raw) {
    'chips' => chips,
    'kanban' => kanban,
    'stage' => stage,
    'divider' => divider,
    'list' => list,
    _ => fallback,
  };
}

/// 顶部功能区一键场景预设。
enum VenireActionRulePreset {
  minimal('极简', AppGlyphs.compress, '仅保留前 3 个核心按钮外露，其余收入更多'),
  balanced('均衡', AppGlyphs.sparkle, '保留常用按钮外露，辅助项收入更多'),
  full('全开', AppGlyphs.unfold, '全部功能外露显示，隐藏更多菜单');

  const VenireActionRulePreset(this.label, this.glyph, this.description);

  final String label;
  final Glyph glyph;
  final String description;
}

/// 顶部功能区按钮规则共享内核：所有编辑器视图共用同一套不可变规则计算逻辑。
abstract final class VenireTopWorkspaceRuleKernel {
  /// 会话级默认编辑器模式记忆（无持久化存储时也可记住上次选择的视图）。
  static final ValueNotifier<VenireActionRuleEditorMode> preferredMode =
      ValueNotifier<VenireActionRuleEditorMode>(
        VenireActionRuleEditorMode.chips,
      );

  /// 将规则与可用动作对齐。
  static List<VenireTopWorkspaceItemRule> normalize({
    required List<VenireTopWorkspaceItemRule> rules,
    required List<VenireTopWorkspaceActionSpec> specs,
  }) => normalizeVenireTopWorkspaceRules(
    configured: rules,
    available: [
      for (final s in specs) (id: s.id, defaultPlacement: s.defaultPlacement),
    ],
  );

  /// 查询指定区域内的有序规则列表。
  static List<VenireTopWorkspaceItemRule> itemsInZone(
    List<VenireTopWorkspaceItemRule> rules,
    VenireTopWorkspaceItemPlacement placement,
  ) => [
    for (final r in rules)
      if (r.placement == placement) r,
  ];

  /// 返回所有未隐藏项（按外露优先、其次更多的顺序排列），供单轨闸门视图使用。
  static List<VenireTopWorkspaceItemRule> activeTrackItems(
    List<VenireTopWorkspaceItemRule> rules,
  ) => [
    ...itemsInZone(rules, VenireTopWorkspaceItemPlacement.visible),
    ...itemsInZone(rules, VenireTopWorkspaceItemPlacement.overflow),
  ];

  /// 修改单个按钮的显示区域（动态虚位槽自动阻止进入「更多」）。
  static List<VenireTopWorkspaceItemRule> setPlacement({
    required List<VenireTopWorkspaceItemRule> rules,
    required List<VenireTopWorkspaceActionSpec> specs,
    required String id,
    required VenireTopWorkspaceItemPlacement placement,
  }) {
    final specById = {for (final s in specs) s.id: s};
    final spec = specById[id];
    final effectivePlacement =
        (spec != null &&
            spec.isSlotPlaceholder &&
            placement == VenireTopWorkspaceItemPlacement.overflow)
        ? VenireTopWorkspaceItemPlacement.visible
        : placement;
    return [
      for (final r in rules)
        if (r.id == id) r.copyWith(placement: effectivePlacement) else r,
    ];
  }

  /// 切换单个按钮是否启用 Material 3 Expressive 表达性形状外观。
  static List<VenireTopWorkspaceItemRule> toggleShaped({
    required List<VenireTopWorkspaceItemRule> rules,
    required String id,
  }) => [
    for (final r in rules)
      if (r.id == id) r.copyWith(shaped: !r.shaped) else r,
  ];

  /// 在完整规则列表中按步长上下微调位置（供经典列表模式使用）。
  static List<VenireTopWorkspaceItemRule> moveDelta({
    required List<VenireTopWorkspaceItemRule> rules,
    required int index,
    required int delta,
  }) {
    final target = index + delta;
    if (index < 0 || index >= rules.length) return rules;
    if (target < 0 || target >= rules.length) return rules;
    final list = List<VenireTopWorkspaceItemRule>.of(rules);
    final item = list.removeAt(index);
    list.insert(target, item);
    return list;
  }

  /// 将指定按钮拖放到目标区域（支持同区排序与跨区迁移）。
  ///
  /// 若指定 [anchorId]，则插入到锚点位置（同区向后拖放时插入至锚点之后，符合直觉）；
  /// 若 [anchorId] 为空，则追加到目标区域末尾。
  static List<VenireTopWorkspaceItemRule> moveToZone({
    required List<VenireTopWorkspaceItemRule> rules,
    required List<VenireTopWorkspaceActionSpec> specs,
    required String id,
    required VenireTopWorkspaceItemPlacement targetPlacement,
    String? anchorId,
  }) {
    if (anchorId == id) return rules;
    final specById = {for (final s in specs) s.id: s};
    final spec = specById[id];
    if (spec == null) return rules;
    if (spec.isSlotPlaceholder &&
        targetPlacement == VenireTopWorkspaceItemPlacement.overflow) {
      return rules;
    }

    final vis = itemsInZone(rules, VenireTopWorkspaceItemPlacement.visible);
    final ovf = itemsInZone(rules, VenireTopWorkspaceItemPlacement.overflow);
    final hid = itemsInZone(rules, VenireTopWorkspaceItemPlacement.hidden);

    List<VenireTopWorkspaceItemRule> bucketOf(
      VenireTopWorkspaceItemPlacement p,
    ) => switch (p) {
      VenireTopWorkspaceItemPlacement.visible => vis,
      VenireTopWorkspaceItemPlacement.overflow => ovf,
      VenireTopWorkspaceItemPlacement.hidden => hid,
    };

    VenireTopWorkspaceItemPlacement? sourcePlacement;
    int oldIndex = -1;
    for (final p in VenireTopWorkspaceItemPlacement.values) {
      final idx = bucketOf(p).indexWhere((r) => r.id == id);
      if (idx != -1) {
        sourcePlacement = p;
        oldIndex = idx;
        break;
      }
    }
    if (sourcePlacement == null) return rules;

    final targetBucket = bucketOf(targetPlacement);
    final anchorIndexBefore = anchorId == null
        ? -1
        : targetBucket.indexWhere((r) => r.id == anchorId);

    final existing = bucketOf(sourcePlacement).removeAt(oldIndex);

    final moved = existing.copyWith(placement: targetPlacement);

    if (anchorId != null && anchorIndexBefore != -1) {
      final anchorIndexAfter = targetBucket.indexWhere((r) => r.id == anchorId);
      if (anchorIndexAfter != -1) {
        final insertIndex =
            (sourcePlacement == targetPlacement && oldIndex < anchorIndexBefore)
            ? anchorIndexAfter + 1
            : anchorIndexAfter;
        targetBucket.insert(insertIndex, moved);
      } else {
        targetBucket.add(moved);
      }
    } else {
      targetBucket.add(moved);
    }

    return [...vis, ...ovf, ...hid];
  }

  /// 单轨闸门模式：调整外露数量阈值 [visibleCount]，前 N 个未隐藏项外露，其余收入更多。
  static List<VenireTopWorkspaceItemRule> applyThreshold({
    required List<VenireTopWorkspaceItemRule> rules,
    required List<VenireTopWorkspaceActionSpec> specs,
    required int visibleCount,
  }) {
    final specById = {for (final s in specs) s.id: s};
    final active = activeTrackItems(rules);
    final hidden = itemsInZone(rules, VenireTopWorkspaceItemPlacement.hidden);
    final clamped = visibleCount.clamp(0, active.length);

    final nextVis = <VenireTopWorkspaceItemRule>[];
    final nextOvf = <VenireTopWorkspaceItemRule>[];

    for (var i = 0; i < active.length; i++) {
      final r = active[i];
      final spec = specById[r.id];
      final isPlaceholder = spec?.isSlotPlaceholder ?? false;
      if (i < clamped || isPlaceholder) {
        nextVis.add(
          r.copyWith(placement: VenireTopWorkspaceItemPlacement.visible),
        );
      } else {
        nextOvf.add(
          r.copyWith(placement: VenireTopWorkspaceItemPlacement.overflow),
        );
      }
    }
    return [...nextVis, ...nextOvf, ...hidden];
  }

  /// 单轨闸门模式：在统一优先级轨道内拖拽重排，并保持当前外露闸门数量不变。
  static List<VenireTopWorkspaceItemRule> reorderActiveTrack({
    required List<VenireTopWorkspaceItemRule> rules,
    required List<VenireTopWorkspaceActionSpec> specs,
    required String draggedId,
    required String targetId,
  }) {
    if (draggedId == targetId) return rules;
    final currentVisibleCount = itemsInZone(
      rules,
      VenireTopWorkspaceItemPlacement.visible,
    ).length;
    final active = activeTrackItems(rules);
    final hidden = itemsInZone(rules, VenireTopWorkspaceItemPlacement.hidden);

    final oldIndex = active.indexWhere((r) => r.id == draggedId);
    final targetIndex = active.indexWhere((r) => r.id == targetId);
    if (oldIndex == -1 || targetIndex == -1) return rules;

    final moved = active.removeAt(oldIndex);
    final insertIdx = active.indexWhere((r) => r.id == targetId);
    if (insertIdx == -1) {
      active.add(moved);
    } else {
      active.insert(oldIndex < targetIndex ? insertIdx + 1 : insertIdx, moved);
    }

    return applyThreshold(
      rules: [...active, ...hidden],
      specs: specs,
      visibleCount: currentVisibleCount,
    );
  }

  /// 一键套用场景预设（极简 / 均衡 / 全开）。
  static List<VenireTopWorkspaceItemRule> applyPreset({
    required List<VenireTopWorkspaceItemRule> rules,
    required List<VenireTopWorkspaceActionSpec> specs,
    required VenireActionRulePreset preset,
    String customizeActionId = kVenireTopWorkspaceCustomizeActionId,
  }) {
    final specById = {for (final s in specs) s.id: s};
    final normalized = normalize(rules: rules, specs: specs);
    final vis = <VenireTopWorkspaceItemRule>[];
    final ovf = <VenireTopWorkspaceItemRule>[];
    final hid = <VenireTopWorkspaceItemRule>[];

    switch (preset) {
      case VenireActionRulePreset.minimal:
        var keptVisible = 0;
        for (final r in normalized) {
          final spec = specById[r.id];
          if (spec == null) continue;
          final isCustomize = r.id == customizeActionId || r.id == 'customize';
          if (isCustomize) {
            ovf.add(
              r.copyWith(placement: VenireTopWorkspaceItemPlacement.overflow),
            );
          } else if (spec.isSlotPlaceholder) {
            vis.add(
              r.copyWith(placement: VenireTopWorkspaceItemPlacement.visible),
            );
          } else if (keptVisible < 3) {
            keptVisible++;
            vis.add(
              r.copyWith(placement: VenireTopWorkspaceItemPlacement.visible),
            );
          } else {
            ovf.add(
              r.copyWith(placement: VenireTopWorkspaceItemPlacement.overflow),
            );
          }
        }
      case VenireActionRulePreset.balanced:
        for (final r in normalized) {
          final spec = specById[r.id];
          if (spec == null) continue;
          final p = spec.defaultPlacement;
          final next = r.copyWith(placement: p);
          switch (p) {
            case VenireTopWorkspaceItemPlacement.visible:
              vis.add(next);
            case VenireTopWorkspaceItemPlacement.overflow:
              ovf.add(next);
            case VenireTopWorkspaceItemPlacement.hidden:
              hid.add(next);
          }
        }
      case VenireActionRulePreset.full:
        for (final r in normalized) {
          final spec = specById[r.id];
          if (spec == null) continue;
          vis.add(
            r.copyWith(placement: VenireTopWorkspaceItemPlacement.visible),
          );
        }
    }
    return [...vis, ...ovf, ...hid];
  }
}
