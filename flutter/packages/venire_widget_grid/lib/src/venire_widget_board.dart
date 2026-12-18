import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_undo/venire_undo.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

import 'card_layout_scope.dart';
import 'grid.dart';
import 'super_grid.dart';
import 'venire_widget_card_shell.dart';
import 'venire_widget_inspector.dart';
import 'venire_widget_stack.dart';
import 'workspace_card_metrics.dart';

typedef VenireAsyncSlotPacker = Future<WidgetPackResult?> Function(
  List<VenireWidgetPlacement> visiblePlacements,
  int columns,
);

/// Venire 全项目共用小组件编辑态控制条（Layer 3 检查器 / 前移 / 后移 / 跨度轮换）。
class VenireWidgetEditControls extends StatelessWidget {
  const VenireWidgetEditControls({
    super.key,
    required this.colSpan,
    required this.rowSpan,
    required this.onMoveUp,
    required this.onMoveDown,
    required this.onCycleSpan,
    this.onInspect,
    this.onRemove,
    this.removeButtonKey,
    this.moveUpTooltip = '前移',
    this.moveDownTooltip = '后移',
    this.inspectTooltip = '外观与样式',
    this.removeTooltip = '移除小组件',
    this.customHeightDp,
  });

  final int colSpan;
  final int rowSpan;
  final VoidCallback onMoveUp;
  final VoidCallback onMoveDown;
  final VoidCallback onCycleSpan;
  final VoidCallback? onInspect;
  final VoidCallback? onRemove;
  final Key? removeButtonKey;
  final String moveUpTooltip;
  final String moveDownTooltip;
  final String inspectTooltip;
  final String removeTooltip;
  final double? customHeightDp;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final sizeLabel = customHeightDp != null
        ? '$colSpan列·${customHeightDp!.round()}'
        : '$colSpan×$rowSpan';
    return Wrap(
      spacing: 2,
      runSpacing: 2,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (onInspect != null) ...[
          Tooltip(
            message: inspectTooltip,
            child: Material(
              color: scheme.primaryContainer,
              shape: const StadiumBorder(),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: onInspect,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      GlyphIcon(AppGlyphs.palette, size: 13, color: scheme.onPrimaryContainer),
                      const SizedBox(width: 3),
                      Flexible(
                        child: Text(
                          '外观',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: scheme.onPrimaryContainer,
                            fontWeight: FontWeight.w700,
                            fontSize: 11,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 2),
        ],
        IconButton(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          constraints: const BoxConstraints.tightFor(width: 24, height: 24),
          tooltip: moveUpTooltip,
          onPressed: onMoveUp,
          icon: const GlyphIcon(AppGlyphs.arrowUp, size: 14),
        ),
        IconButton(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          constraints: const BoxConstraints.tightFor(width: 24, height: 24),
          tooltip: moveDownTooltip,
          onPressed: onMoveDown,
          icon: const GlyphIcon(AppGlyphs.arrowDown, size: 14),
        ),
        ActionChip(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          label: Text(sizeLabel, style: const TextStyle(fontSize: 10)),
          onPressed: onCycleSpan,
        ),
        if (onRemove != null)
          IconButton(
            key: removeButtonKey,
            visualDensity: VisualDensity.compact,
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints.tightFor(width: 24, height: 24),
            tooltip: removeTooltip,
            onPressed: onRemove,
            icon: GlyphIcon(AppGlyphs.close, size: 14, color: scheme.error),
          ),
      ],
    );
  }
}

/// Venire 全项目共用小组件看板标题栏（主色指示条 + 标题 + 编辑/恢复默认按钮）。
class VenireWidgetBoardHeader extends StatelessWidget {
  const VenireWidgetBoardHeader({
    super.key,
    required this.title,
    required this.isEditing,
    required this.onToggleEditing,
    required this.onResetBoard,
    this.onShuffleShapes,
    this.shuffleShapesLabel = '随机换形',
    this.editLabel = '定制布局',
    this.doneLabel = '完成布局',
    this.resetLabel = '恢复默认',
    this.editButtonKey,
    this.resetButtonKey,
  });

  final String title;
  final bool isEditing;
  final VoidCallback onToggleEditing;
  final VoidCallback onResetBoard;
  final VoidCallback? onShuffleShapes;
  final String shuffleShapesLabel;
  final String editLabel;
  final String doneLabel;
  final String resetLabel;
  final Key? editButtonKey;
  final Key? resetButtonKey;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Container(
          width: 4,
          height: 16,
          decoration: BoxDecoration(
            color: scheme.primary,
            borderRadius: BorderRadius.circular(999),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.titleMedium
                ?.copyWith(fontWeight: FontWeight.w800),
          ),
        ),
        const SizedBox(width: 8),
        if (onShuffleShapes != null) ...[
          FilledButton.tonalIcon(
            onPressed: onShuffleShapes,
            style: FilledButton.styleFrom(
              backgroundColor: scheme.secondaryContainer.withValues(
                alpha: 0.72,
              ),
              foregroundColor: scheme.onSecondaryContainer,
              visualDensity: VisualDensity.compact,
              shape: const StadiumBorder(),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            ),
            icon: const GlyphIcon(AppGlyphs.shuffle, size: 15),
            label: Text(
              shuffleShapesLabel,
              style: Theme.of(context).textTheme.labelMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
          ),
          const SizedBox(width: 8),
        ],
        if (isEditing) ...[
          OutlinedButton(
            key: resetButtonKey,
            onPressed: onResetBoard,
            style: OutlinedButton.styleFrom(
              visualDensity: VisualDensity.compact,
              shape: const StadiumBorder(),
            ),
            child: Text(resetLabel),
          ),
          const SizedBox(width: 8),
        ],
        FilledButton.tonalIcon(
          key: editButtonKey,
          onPressed: onToggleEditing,
          style: FilledButton.styleFrom(
            backgroundColor: isEditing
                ? scheme.primaryContainer
                : scheme.surfaceContainerHigh,
            foregroundColor: isEditing
                ? scheme.onPrimaryContainer
                : scheme.onSurface,
            visualDensity: VisualDensity.compact,
            shape: const StadiumBorder(),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          ),
          icon: VenireAutoGlyphIcon.fromIconData(isEditing ? Icons.check_rounded : Icons.edit_rounded, size: 15),
          label: Text(
            isEditing ? doneLabel : editLabel,
            style: Theme.of(context).textTheme.labelMedium
                ?.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
      ],
    );
  }
}

/// 内部槽位模型：单个小组件或共享同一 `groupId` 的堆叠小组件组。
final class _BoardSlot {
  const _BoardSlot({required this.slotId, required this.members, this.groupId});

  final String slotId;
  final List<VenireWidgetPlacement> members;
  final String? groupId;

  VenireWidgetPlacement get leader => members.first;
  bool get isStacked => members.length > 1;
}

/// Venire 全项目共用小组件网格看板（以 Rossi `SuperGrid` + `WorkspaceCardMetrics` + `CardLayoutScope` 为底座）。
///
/// 支持：
/// - 按容器宽度自适应的响应式列数与行高（`adaptiveSizing`）；
/// - 自由宽高（右下角手柄拖拽自由高度 + Layer 3 检查器列/行/精确高度滑块）；
/// - 小组件堆叠（同 `groupId` 自动聚合为堆叠槽位，支持左右手势滑动与底部导航条切换）。
class VenireWidgetBoard extends StatefulWidget {
  const VenireWidgetBoard({
    super.key,
    this.gridKey,
    required this.slotKeyPrefix,
    required this.placements,
    required this.isEditing,
    required this.columns,
    required this.cellHeight,
    required this.spacing,
    required this.onUpdatePlacements,
    required this.onToggleEditing,
    required this.itemBuilder,
    this.asyncPacker,
    this.cycleSpans = defaultCycleSpans,
    this.maxHeightSpan = 6,
    this.adaptiveSizing = true,
    this.fitContentHeight,
    this.minCellHeight = 128.0,
    this.maxCellHeight = 224.0,
    this.hiddenCards = const <HiddenCardEntry>[],
    this.onRestoreCard,
    this.canRemoveCard,
    this.onRemoveCard,
    this.removeDeletesPlacement = false,
    this.moveUpTooltip = '前移',
    this.moveDownTooltip = '后移',
    this.titleResolver,
    this.shapeShuffleSeed = 0,
  });

  /// 为整块画板的小组件一键分配互不重复的全局随机 Expressive 形状（保留各自布局与外观模式）。
  static List<VenireWidgetPlacement> assignUniqueRandomShapes(
    List<VenireWidgetPlacement> placements, {
    required int seed,
  }) {
    final tokens = VenireExpressiveShapes.assignUniqueRandomTokens([
      for (final p in placements) p.id,
    ], shuffleSeed: seed);
    return [
      for (final p in placements)
        p.copyWith(
          shapeToken: tokens[p.id] ?? VenireExpressiveShapes.randomToken,
        ),
    ];
  }

  static const List<WidgetSpan> defaultCycleSpans = [
    WidgetSpan.compact1x1,
    WidgetSpan.wide2x1,
    WidgetSpan.medium2x2,
    WidgetSpan.full4x1,
    WidgetSpan.expanded4x2,
  ];

  final Key? gridKey;
  final String slotKeyPrefix;
  final List<VenireWidgetPlacement> placements;
  final bool isEditing;
  final int columns;
  final double cellHeight;
  final double spacing;
  final ValueChanged<List<VenireWidgetPlacement>> onUpdatePlacements;
  final VoidCallback onToggleEditing;
  final Widget Function(
    BuildContext context,
    VenireWidgetScope scope,
    Widget editControls,
  )
  itemBuilder;
  final VenireAsyncSlotPacker? asyncPacker;
  final List<WidgetSpan> cycleSpans;
  final int maxHeightSpan;
  final bool adaptiveSizing;
  /// Let the grid measure unstacked cards in view mode. Editing, stacks and
  /// explicit pixel heights still need a bounded viewport.
  final bool Function(VenireWidgetPlacement placement)? fitContentHeight;
  final double minCellHeight;
  final double maxCellHeight;
  final List<HiddenCardEntry> hiddenCards;
  final ValueChanged<String>? onRestoreCard;
  final bool Function(String id)? canRemoveCard;
  final ValueChanged<String>? onRemoveCard;
  final bool removeDeletesPlacement;
  final String moveUpTooltip;
  final String moveDownTooltip;
  final String Function(String id)? titleResolver;
  final int shapeShuffleSeed;

  @override
  State<VenireWidgetBoard> createState() => _VenireWidgetBoardState();
}

class _VenireWidgetBoardState extends State<VenireWidgetBoard> {
  static const double _stackNavReserveHeight = 36.0;

  late final _edits = VenireEditHistory<List<VenireWidgetPlacement>>((next) {
    _expectedLayout = next;
    widget.onUpdatePlacements(next);
  });
  List<VenireWidgetPlacement>? _expectedLayout;

  void _commitLayout(List<VenireWidgetPlacement> next) {
    if (listEquals(widget.placements, next)) return;
    if (!widget.isEditing) {
      widget.onUpdatePlacements(next);
      return;
    }
    _edits.apply(List.unmodifiable(widget.placements), List.unmodifiable(next));
  }

  @override
  void didUpdateWidget(VenireWidgetBoard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.isEditing ||
        oldWidget.slotKeyPrefix != widget.slotKeyPrefix ||
        !listEquals(_expectedLayout, widget.placements)) {
      _edits.clear();
      _expectedLayout = null;
    }
  }

  WidgetPackResult? _asyncPacked;
  int _lastPackKey = -1;

  List<_BoardSlot> _buildSlots(List<VenireWidgetPlacement> visible) {
    final groupBuckets = <String, List<VenireWidgetPlacement>>{};
    for (final p in visible) {
      final gid = p.groupId;
      if (gid != null && gid.isNotEmpty) {
        groupBuckets.putIfAbsent(gid, () => <VenireWidgetPlacement>[]).add(p);
      }
    }
    final consumedGroups = <String>{};
    final slots = <_BoardSlot>[];
    for (final p in visible) {
      final gid = p.groupId;
      if (gid != null && gid.isNotEmpty) {
        final members = groupBuckets[gid]!;
        if (members.length > 1) {
          if (consumedGroups.add(gid)) {
            slots.add(
              _BoardSlot(
                slotId: members.first.id,
                members: List<VenireWidgetPlacement>.unmodifiable(members),
                groupId: gid,
              ),
            );
          }
          continue;
        }
      }
      slots.add(_BoardSlot(slotId: p.id, members: [p]));
    }
    return slots;
  }

  Future<void> _syncAsyncPack(
    List<_BoardSlot> slots,
    int effectiveColumns,
  ) async {
    final packer = widget.asyncPacker;
    if (packer == null) return;
    final leaders = [for (final s in slots) s.leader];
    final key = Object.hash(
      effectiveColumns,
      Object.hashAll([
        for (final p in leaders)
          Object.hash(p.id, p.span.cols, p.span.rows, p.visible),
      ]),
    );
    if (key == _lastPackKey) return;
    _lastPackKey = key;
    try {
      final result = await packer(leaders, effectiveColumns);
      if (!mounted || result == null || result.rects.isEmpty) return;
      setState(() => _asyncPacked = result);
    } catch (_) {
      // Fall back to synchronous packWidgetSlots().
    }
  }

  void _cycleSpan(String id) {
    final spans = widget.cycleSpans;
    final next = widget.placements
        .map((p) {
          if (p.id != id) return p;
          final idx = spans.indexOf(p.span);
          final nextSpan = spans[(idx + 1) % spans.length];
          return p.copyWith(span: nextSpan, clearCustomHeight: true);
        })
        .toList(growable: false);
    _commitLayout(next);
  }

  void _updateSinglePlacement(VenireWidgetPlacement updated) {
    final gid = updated.groupId;
    final next = widget.placements
        .map((p) {
          if (p.id == updated.id) return updated;
          if (gid != null && gid.isNotEmpty && p.groupId == gid) {
            return p.copyWith(
              span: updated.span,
              customHeightDp: updated.customHeightDp,
              clearCustomHeight: updated.customHeightDp == null,
            );
          }
          return p;
        })
        .toList(growable: false);
    _commitLayout(next);
  }

  void _stackWidgets(String sourceId, String targetId) {
    if (sourceId == targetId) return;
    final target = widget.placements.where((p) => p.id == targetId).firstOrNull;
    if (target == null) return;
    final groupId = (target.groupId != null && target.groupId!.isNotEmpty)
        ? target.groupId!
        : 'stack_$targetId';
    final next = widget.placements
        .map((p) {
          if (p.id == targetId) {
            return p.copyWith(groupId: groupId);
          }
          if (p.id == sourceId) {
            return p.copyWith(
              groupId: groupId,
              span: target.span,
              customHeightDp: target.customHeightDp,
              clearCustomHeight: target.customHeightDp == null,
            );
          }
          return p;
        })
        .toList(growable: false);
    _commitLayout(_cleanupSingletonGroups(next));
  }

  void _unstackWidget(String id) {
    final next = widget.placements
        .map((p) => p.id == id ? p.copyWith(clearGroupId: true) : p)
        .toList(growable: false);
    _commitLayout(_cleanupSingletonGroups(next));
  }

  List<VenireWidgetPlacement> _cleanupSingletonGroups(
    List<VenireWidgetPlacement> list,
  ) {
    final counts = <String, int>{};
    for (final p in list) {
      final gid = p.groupId;
      if (gid != null && gid.isNotEmpty) {
        counts[gid] = (counts[gid] ?? 0) + 1;
      }
    }
    return [
      for (final p in list)
        if (p.groupId != null && (counts[p.groupId!] ?? 0) <= 1)
          p.copyWith(clearGroupId: true)
        else
          p,
    ];
  }

  bool _isDynamicWidgetId(String id) =>
      id.startsWith('setting:') ||
      id == 'settings:recent' ||
      id == 'settings:frequent';

  bool _canRemove(String id) => widget.canRemoveCard?.call(id) ?? true;

  void _removeWidget(String id) {
    if (!_canRemove(id)) return;
    if (widget.onRemoveCard != null) {
      widget.onRemoveCard!(id);
      return;
    }
    if (widget.removeDeletesPlacement || _isDynamicWidgetId(id)) {
      final next = widget.placements
          .where((p) => p.id != id)
          .toList(growable: false);
      _commitLayout(_cleanupSingletonGroups(next));
      return;
    }
    final next = widget.placements
        .map(
          (p) => p.id == id
              ? p.copyWith(visible: false, clearGroupId: true)
              : p,
        )
        .toList(growable: false);
    _commitLayout(_cleanupSingletonGroups(next));
  }

  void _restoreWidget(String id) {
    if (widget.onRestoreCard != null) {
      widget.onRestoreCard!(id);
      return;
    }
    final next = widget.placements
        .map((p) => p.id == id ? p.copyWith(visible: true) : p)
        .toList(growable: false);
    _commitLayout(next);
  }

  void _moveWidget(String id, int delta) {
    final list = List<VenireWidgetPlacement>.of(widget.placements);
    final idx = list.indexWhere((e) => e.id == id);
    if (idx == -1) return;
    final target = (idx + delta).clamp(0, list.length - 1);
    if (target == idx) return;
    final item = list.removeAt(idx);
    list.insert(target, item);
    _commitLayout(list);
  }

  void _reorderFromGrid(List<GridItem> reordered, List<_BoardSlot> slots) {
    final slotById = {for (final s in slots) s.slotId: s};
    final orderedIds = <String>[];
    for (final item in reordered) {
      if (item.key is ValueKey<String>) {
        final slotId = (item.key! as ValueKey<String>).value;
        final slot = slotById[slotId];
        if (slot != null) {
          for (final m in slot.members) {
            orderedIds.add(m.id);
          }
        } else {
          orderedIds.add(slotId);
        }
      }
    }
    final byId = {for (final p in widget.placements) p.id: p};
    final seen = orderedIds.toSet();
    final next = <VenireWidgetPlacement>[
      for (final id in orderedIds)
        if (byId.containsKey(id)) byId[id]!,
      for (final p in widget.placements)
        if (!seen.contains(p.id)) p,
    ];
    _commitLayout(next);
  }

  void _resizeFromGridFree(
    Key key,
    int widthSpan,
    int heightSpan,
    double heightDp,
    List<_BoardSlot> slots,
  ) {
    if (key is! ValueKey<String>) return;
    final slotId = key.value;
    final slot = slots.where((s) => s.slotId == slotId).firstOrNull;
    final memberIds = slot != null
        ? {for (final m in slot.members) m.id}
        : <String>{slotId};
    final nextSpan = WidgetSpan(
      cols: widthSpan.clamp(1, 4),
      rows: heightSpan.clamp(1, widget.maxHeightSpan),
    );
    final contentHeightDp =
        (slot != null && slot.isStacked
                ? heightDp - _stackNavReserveHeight
                : heightDp)
            .clamp(96.0, 720.0);
    final next = widget.placements
        .map(
          (p) => memberIds.contains(p.id)
              ? p.copyWith(span: nextSpan, customHeightDp: contentHeightDp)
              : p,
        )
        .toList(growable: false);
    _commitLayout(next);
  }

  void _resizeFromGrid(
    Key key,
    int widthSpan,
    int heightSpan,
    List<_BoardSlot> slots,
  ) {
    if (key is! ValueKey<String>) return;
    final slotId = key.value;
    final slot = slots.where((s) => s.slotId == slotId).firstOrNull;
    final memberIds = slot != null
        ? {for (final m in slot.members) m.id}
        : <String>{slotId};
    final nextSpan = WidgetSpan(
      cols: widthSpan.clamp(1, 4),
      rows: heightSpan.clamp(1, widget.maxHeightSpan),
    );
    final next = widget.placements
        .map(
          (p) => memberIds.contains(p.id)
              ? p.copyWith(span: nextSpan, clearCustomHeight: true)
              : p,
        )
        .toList(growable: false);
    _commitLayout(next);
  }

  GridItem _buildGridItem({
    required WidgetSlotRect rect,
    required _BoardSlot? slot,
    required ResponsiveWidgetBoardMetrics metrics,
    required List<VenireStackCandidate> stackCandidates,
  }) {
    final leader =
        slot?.leader ??
        VenireWidgetPlacement(
          id: rect.id,
          span: WidgetSpan(cols: rect.colSpan, rows: rect.rowSpan),
        );
    final isStacked = slot != null && slot.isStacked;
    final baseContentHeightDp =
        leader.customHeightDp ??
        (rect.rowSpan * metrics.cellHeight +
            (rect.rowSpan - 1) * metrics.spacing);
    final totalSlotHeightDp = isStacked
        ? baseContentHeightDp + _stackNavReserveHeight
        : baseContentHeightDp;
    final fractionalMainAxisCells =
        (totalSlotHeightDp + metrics.spacing) /
        (metrics.cellHeight + metrics.spacing);
    final slotWidthDp =
        rect.colSpan * metrics.cellWidth + (rect.colSpan - 1) * metrics.spacing;

    Widget buildMember(
      BuildContext context,
      VenireWidgetPlacement placement, {
      required int stackIndex,
      required int stackCount,
    }) {
      final span = WidgetSpan(cols: rect.colSpan, rows: rect.rowSpan);
      final scope = VenireWidgetScope(
        id: placement.id,
        effectiveSpan: span,
        declaredSpan: placement.span,
        widthDp: slotWidthDp,
        heightDp: baseContentHeightDp,
        isEditing: widget.isEditing,
        surfaceStyle: placement.surfaceStyle,
        chromeMode: placement.chromeMode,
        presentation: placement.presentation,
        shapeToken: placement.shapeToken,
        groupId: placement.groupId,
        customHeightDp: placement.customHeightDp,
        isStacked: stackCount > 1,
        stackIndex: stackIndex,
        stackCount: stackCount,
      );
      final removable = _canRemove(placement.id);
      final deletesOnRemove =
          widget.removeDeletesPlacement || _isDynamicWidgetId(placement.id);
      void openInspector() => showVenireWidgetInspector(
        context,
        title: widget.titleResolver?.call(placement.id) ?? placement.id,
        placement: placement,
        availableSpans: availableSpansForColumns(
          supportedSpans: widget.cycleSpans,
          columns: metrics.columns,
        ),
        maxColumns: metrics.columns,
        maxRows: widget.maxHeightSpan,
        currentResolvedHeightDp: baseContentHeightDp,
        stackCandidates: stackCandidates,
        onStackWith: (targetId) => _stackWidgets(placement.id, targetId),
        onUnstack: () => _unstackWidget(placement.id),
        onRemove: removable ? () => _removeWidget(placement.id) : null,
        removeLabel: deletesOnRemove ? '删除小组件' : '隐藏小组件',
        onChanged: _updateSinglePlacement,
      );
      final editControls = VenireWidgetEditControls(
        colSpan: rect.colSpan,
        rowSpan: rect.rowSpan,
        customHeightDp: placement.customHeightDp,
        moveUpTooltip: widget.moveUpTooltip,
        moveDownTooltip: widget.moveDownTooltip,
        removeTooltip: deletesOnRemove ? '删除小组件' : '隐藏小组件',
        removeButtonKey: ValueKey('widget_remove_${placement.id}'),
        onInspect: openInspector,
        onRemove: removable ? () => _removeWidget(placement.id) : null,
        onMoveUp: () => _moveWidget(placement.id, -1),
        onMoveDown: () => _moveWidget(placement.id, 1),
        onCycleSpan: () => _cycleSpan(placement.id),
      );
      return VenireWidgetShapeSeedScope(
        shuffleSeed: widget.shapeShuffleSeed,
        child: VenireWidgetInspectScope(
          onInspect: openInspector,
          child: widget.itemBuilder(context, scope, editControls),
        ),
      );
    }

    return GridItem(
      key: ValueKey<String>(rect.id),
      crossAxisCellCount: rect.colSpan.clamp(1, metrics.columns),
      mainAxisCellCount: !widget.isEditing &&
              !isStacked &&
              leader.customHeightDp == null &&
              (widget.fitContentHeight?.call(leader) ?? false)
          ? null
          : fractionalMainAxisCells,
      logicalWidthSpan: leader.span.cols.clamp(1, 4),
      child: KeyedSubtree(
        key: ValueKey('${widget.slotKeyPrefix}${rect.id}'),
        child: Builder(
          builder: (context) {
            if (!isStacked) {
              return buildMember(context, leader, stackIndex: 0, stackCount: 1);
            }
            return VenireWidgetStack(
              stackId: slot.groupId ?? slot.slotId,
              isEditing: widget.isEditing,
              expandContent: true,
              entries: [
                for (var i = 0; i < slot.members.length; i++)
                  VenireWidgetStackEntry(
                    id: slot.members[i].id,
                    title:
                        widget.titleResolver?.call(slot.members[i].id) ??
                        slot.members[i].id,
                    child: buildMember(
                      context,
                      slot.members[i],
                      stackIndex: i,
                      stackCount: slot.members.length,
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final visible = widget.placements
        .where((p) => p.visible)
        .toList(growable: false);
    final slots = _buildSlots(visible);
    final slotById = {for (final s in slots) s.slotId: s};
    final stackCandidates = <VenireStackCandidate>[
      for (final p in visible)
        (
          id: p.id,
          title: widget.titleResolver?.call(p.id) ?? p.id,
          groupId: p.groupId,
        ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final rawTotalW = constraints.maxWidth;
        final totalW = rawTotalW.isFinite && rawTotalW > 0 ? rawTotalW : 360.0;
        final metrics = widget.adaptiveSizing
            ? resolveResponsiveBoardMetrics(
                availableWidth: totalW,
                preferredColumns: widget.columns,
                baseCellHeight: widget.cellHeight,
                spacing: widget.spacing,
                minCellHeight: widget.minCellHeight,
                maxCellHeight: widget.maxCellHeight,
              )
            : ResponsiveWidgetBoardMetrics(
                columns: widget.columns,
                cellHeight: widget.cellHeight,
                spacing: widget.spacing,
                cellWidth:
                    ((totalW - widget.spacing * (widget.columns - 1)) /
                            widget.columns)
                        .clamp(112.0, 480.0),
              );

        _syncAsyncPack(slots, metrics.columns);
        final packed =
            (_asyncPacked != null &&
                _asyncPacked!.columns == metrics.columns &&
                _asyncPacked!.rects.length == slots.length &&
                _asyncPacked!.rects.every((r) => slotById.containsKey(r.id)))
            ? _asyncPacked!
            : packWidgetSlots(
                items: [
                  for (final s in slots) (id: s.slotId, span: s.leader.span),
                ],
                columns: metrics.columns,
                maxRows: widget.maxHeightSpan,
              );

        final effectiveHidden = widget.hiddenCards.isNotEmpty
            ? widget.hiddenCards
            : <HiddenCardEntry>[
                for (final p in widget.placements)
                  if (!p.visible)
                    (
                      id: p.id,
                      title: widget.titleResolver?.call(p.id) ?? p.id,
                      icon: AppGlyphs.dashboard,
                    ),
              ];
        final band = WorkspaceGridBand.of(totalW);
        final grid = WorkspaceCardMetrics(
          unitHeight: metrics.cellHeight,
          crossAxisCount: metrics.columns,
          band: band,
          child: SuperGrid(
            key: widget.gridKey,
            editing: widget.isEditing,
            crossAxisCount: metrics.columns,
            mainAxisSpacing: metrics.spacing,
            crossAxisSpacing: metrics.spacing,
            mainAxisExtent: metrics.cellHeight,
            maxHeightSpan: (_) => widget.maxHeightSpan,
            hiddenCards: effectiveHidden,
            onRestoreCard: _restoreWidget,
            canRemoveCard: (key) =>
                key is ValueKey<String> && _canRemove(key.value),
            onRemoveCard: (key) {
              if (key is ValueKey<String>) {
                _removeWidget(key.value);
              }
            },
            onChanged: (reordered) => _reorderFromGrid(reordered, slots),
            onResizeCard: (key, w, h) => _resizeFromGrid(key, w, h, slots),
            onResizeCardFree: (key, w, h, hDp) =>
                _resizeFromGridFree(key, w, h, hDp, slots),
            onToggleEditing: widget.onToggleEditing,
            children: [
              for (final rect in packed.rects)
                _buildGridItem(
                  rect: rect,
                  slot: slotById[rect.id],
                  metrics: metrics,
                  stackCandidates: stackCandidates,
                ),
            ],
          ),
        );
        // Keep SuperGrid in the same slot when the edit-only restore bar
        // appears or disappears. Live card state (and semantics) stays put.
        final scheme = Theme.of(context).colorScheme;
        return Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            widget.isEditing
                ? Align(
                    alignment: AlignmentDirectional.centerEnd,
                    child: IconButton.filledTonal(
                      key: const ValueKey('widget_board_undo'),
                      tooltip: venireUndoLabels(context).layout,
                      onPressed: _edits.canUndo ? _edits.undo : null,
                      icon: const GlyphIcon(AppGlyphs.undo),
                    ),
                  )
                : const SizedBox.shrink(),
            grid,
            if (widget.isEditing && effectiveHidden.isNotEmpty) ...[
              const SizedBox(height: 10),
              Container(
                key: const ValueKey('widget_board_hidden_restore_bar'),
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: scheme.outlineVariant.withValues(alpha: 0.4),
                  ),
                ),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      '已隐藏小组件（点击恢复）：',
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: scheme.onSurfaceVariant,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    for (final entry in effectiveHidden)
                      ActionChip(
                        key: ValueKey('widget_restore_${entry.id}'),
                        visualDensity: VisualDensity.compact,
                        avatar: const GlyphIcon(AppGlyphs.add, size: 14),
                        label: Text(entry.title),
                        onPressed: () => _restoreWidget(entry.id),
                      ),
                  ],
                ),
              ),
            ],
          ],
        );
      },
    );
  }
}
