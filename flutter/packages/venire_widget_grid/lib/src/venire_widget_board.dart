import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

import 'card_layout_scope.dart';
import 'grid.dart';
import 'super_grid.dart';
import 'venire_widget_card_shell.dart';
import 'venire_widget_inspector.dart';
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
    this.moveUpTooltip = '前移',
    this.moveDownTooltip = '后移',
    this.inspectTooltip = '外观与样式',
  });

  final int colSpan;
  final int rowSpan;
  final VoidCallback onMoveUp;
  final VoidCallback onMoveDown;
  final VoidCallback onCycleSpan;
  final VoidCallback? onInspect;
  final String moveUpTooltip;
  final String moveDownTooltip;
  final String inspectTooltip;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    // Wrap 而非 Row：窄卡片（~120dp）放不下「外观 + 前/后移 + 跨度」时换行，避免 RenderFlex 溢出。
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
                      Icon(
                        Icons.palette_outlined,
                        size: 13,
                        color: scheme.onPrimaryContainer,
                      ),
                      const SizedBox(width: 3),
                      Text(
                        '外观',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.onPrimaryContainer,
                          fontWeight: FontWeight.w700,
                          fontSize: 11,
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
          icon: const Icon(Icons.arrow_upward_rounded, size: 14),
        ),
        IconButton(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          constraints: const BoxConstraints.tightFor(width: 24, height: 24),
          tooltip: moveDownTooltip,
          onPressed: onMoveDown,
          icon: const Icon(Icons.arrow_downward_rounded, size: 14),
        ),
        ActionChip(
          visualDensity: VisualDensity.compact,
          padding: EdgeInsets.zero,
          label: Text('$colSpan×$rowSpan', style: const TextStyle(fontSize: 10)),
          onPressed: onCycleSpan,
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
        Text(
          title,
          style: Theme.of(
            context,
          ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
        ),
        const Spacer(),
        if (onShuffleShapes != null) ...[
          FilledButton.tonalIcon(
            onPressed: onShuffleShapes,
            style: FilledButton.styleFrom(
              backgroundColor: scheme.secondaryContainer.withValues(alpha: 0.72),
              foregroundColor: scheme.onSecondaryContainer,
              visualDensity: VisualDensity.compact,
              shape: const StadiumBorder(),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            ),
            icon: const Icon(Icons.shuffle_rounded, size: 15),
            label: Text(
              shuffleShapesLabel,
              style: Theme.of(
                context,
              ).textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w700),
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
          icon: Icon(
            isEditing ? Icons.check_rounded : Icons.edit_rounded,
            size: 15,
          ),
          label: Text(
            isEditing ? doneLabel : editLabel,
            style: Theme.of(
              context,
            ).textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
      ],
    );
  }
}

/// Venire 全项目共用小组件网格看板（以 Rossi `SuperGrid` + `WorkspaceCardMetrics` + `CardLayoutScope` 为底座）。
///
/// 供 Rossi、Ptilo、Prisma 等所有模块共享同一套排布、拖拽排序、右下角缩放、Layer 3 检查器与跨度轮换引擎。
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
    this.maxHeightSpan = 3,
    this.hiddenCards = const <HiddenCardEntry>[],
    this.onRestoreCard,
    this.canRemoveCard,
    this.onRemoveCard,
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
    final tokens = VenireExpressiveShapes.assignUniqueRandomTokens(
      [for (final p in placements) p.id],
      shuffleSeed: seed,
    );
    return [
      for (final p in placements)
        p.copyWith(shapeToken: tokens[p.id] ?? VenireExpressiveShapes.randomToken),
    ];
  }

  static const List<WidgetSpan> defaultCycleSpans = [
    WidgetSpan.compact1x1,
    WidgetSpan.wide2x1,
    WidgetSpan.medium2x2,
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
  final List<HiddenCardEntry> hiddenCards;
  final ValueChanged<String>? onRestoreCard;
  final bool Function(String id)? canRemoveCard;
  final ValueChanged<String>? onRemoveCard;
  final String moveUpTooltip;
  final String moveDownTooltip;
  final String Function(String id)? titleResolver;
  final int shapeShuffleSeed;

  @override
  State<VenireWidgetBoard> createState() => _VenireWidgetBoardState();
}

class _VenireWidgetBoardState extends State<VenireWidgetBoard> {
  WidgetPackResult? _asyncPacked;
  int _lastPackKey = -1;

  Future<void> _syncAsyncPack(
    List<VenireWidgetPlacement> visiblePlacements,
  ) async {
    final packer = widget.asyncPacker;
    if (packer == null) return;
    final key = Object.hash(
      widget.columns,
      Object.hashAll([
        for (final p in visiblePlacements)
          Object.hash(p.id, p.span.cols, p.span.rows, p.visible),
      ]),
    );
    if (key == _lastPackKey) return;
    _lastPackKey = key;
    try {
      final result = await packer(visiblePlacements, widget.columns);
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
          return p.copyWith(span: nextSpan);
        })
        .toList(growable: false);
    widget.onUpdatePlacements(next);
  }

  void _updateSinglePlacement(VenireWidgetPlacement updated) {
    final next = widget.placements
        .map((p) => p.id == updated.id ? updated : p)
        .toList(growable: false);
    widget.onUpdatePlacements(next);
  }

  void _moveWidget(String id, int delta) {
    final list = List<VenireWidgetPlacement>.of(widget.placements);
    final idx = list.indexWhere((e) => e.id == id);
    if (idx == -1) return;
    final target = (idx + delta).clamp(0, list.length - 1);
    if (target == idx) return;
    final item = list.removeAt(idx);
    list.insert(target, item);
    widget.onUpdatePlacements(list);
  }

  void _reorderFromGrid(List<GridItem> reordered) {
    final byId = {for (final p in widget.placements) p.id: p};
    final orderedIds = <String>[
      for (final item in reordered)
        if (item.key is ValueKey<String>)
          (item.key! as ValueKey<String>).value,
    ];
    final next = <VenireWidgetPlacement>[
      for (final id in orderedIds)
        if (byId.containsKey(id)) byId[id]!,
      for (final p in widget.placements)
        if (!orderedIds.contains(p.id)) p,
    ];
    widget.onUpdatePlacements(next);
  }

  void _resizeFromGrid(Key key, int widthSpan, int heightSpan) {
    if (key is! ValueKey<String>) return;
    final id = key.value;
    final nextSpan = WidgetSpan(
      cols: widthSpan.clamp(1, 4),
      rows: heightSpan.clamp(1, widget.maxHeightSpan),
    );
    final next = widget.placements
        .map((p) => p.id == id ? p.copyWith(span: nextSpan) : p)
        .toList(growable: false);
    widget.onUpdatePlacements(next);
  }

  @override
  Widget build(BuildContext context) {
    final visible = widget.placements
        .where((p) => p.visible)
        .toList(growable: false);
    final placementById = {for (final p in visible) p.id: p};
    _syncAsyncPack(visible);
    final packed =
        (_asyncPacked != null &&
            _asyncPacked!.columns == widget.columns &&
            _asyncPacked!.rects.length == visible.length)
        ? _asyncPacked!
        : packWidgetSlots(
            items: [for (final p in visible) (id: p.id, span: p.span)],
            columns: widget.columns,
          );

    return LayoutBuilder(
      builder: (context, constraints) {
        final totalW = constraints.maxWidth;
        final cellW =
            (totalW - widget.spacing * (widget.columns - 1)) / widget.columns;
        final band = WorkspaceGridBand.of(totalW);
        return WorkspaceCardMetrics(
          unitHeight: widget.cellHeight,
          crossAxisCount: widget.columns,
          band: band,
          child: SuperGrid(
            key: widget.gridKey,
            editing: widget.isEditing,
            crossAxisCount: widget.columns,
            mainAxisSpacing: widget.spacing,
            crossAxisSpacing: widget.spacing,
            mainAxisExtent: widget.cellHeight,
            maxHeightSpan: (_) => widget.maxHeightSpan,
            hiddenCards: widget.hiddenCards,
            onRestoreCard: widget.onRestoreCard,
            canRemoveCard: widget.canRemoveCard == null
                ? null
                : (key) =>
                      key is ValueKey<String> &&
                      widget.canRemoveCard!(key.value),
            onRemoveCard: widget.onRemoveCard == null
                ? null
                : (key) {
                    if (key is ValueKey<String>) {
                      widget.onRemoveCard!(key.value);
                    }
                  },
            onChanged: _reorderFromGrid,
            onResizeCard: _resizeFromGrid,
            onToggleEditing: widget.onToggleEditing,
            children: [
              for (final rect in packed.rects)
                GridItem(
                  key: ValueKey<String>(rect.id),
                  crossAxisCellCount: rect.colSpan.clamp(1, widget.columns),
                  mainAxisCellCount: rect.rowSpan.toDouble(),
                  logicalWidthSpan: rect.colSpan.clamp(1, 4),
                  child: KeyedSubtree(
                    key: ValueKey('${widget.slotKeyPrefix}${rect.id}'),
                    child: Builder(
                      builder: (context) {
                        final span = WidgetSpan(
                          cols: rect.colSpan,
                          rows: rect.rowSpan,
                        );
                        final placement =
                            placementById[rect.id] ??
                            VenireWidgetPlacement(id: rect.id, span: span);
                        final scope = VenireWidgetScope(
                          id: rect.id,
                          effectiveSpan: span,
                          declaredSpan: placement.span,
                          widthDp:
                              rect.colSpan * cellW +
                              (rect.colSpan - 1) * widget.spacing,
                          heightDp:
                              rect.rowSpan * widget.cellHeight +
                              (rect.rowSpan - 1) * widget.spacing,
                          isEditing: widget.isEditing,
                          surfaceStyle: placement.surfaceStyle,
                          chromeMode: placement.chromeMode,
                          shapeToken: placement.shapeToken,
                          groupId: placement.groupId,
                        );
                        void openInspector() => showVenireWidgetInspector(
                          context,
                          title: widget.titleResolver?.call(rect.id) ?? rect.id,
                          placement: placement,
                          availableSpans: availableSpansForColumns(
                            supportedSpans: widget.cycleSpans,
                            columns: widget.columns,
                          ),
                          onChanged: _updateSinglePlacement,
                        );
                        final editControls = VenireWidgetEditControls(
                          colSpan: rect.colSpan,
                          rowSpan: rect.rowSpan,
                          moveUpTooltip: widget.moveUpTooltip,
                          moveDownTooltip: widget.moveDownTooltip,
                          onInspect: openInspector,
                          onMoveUp: () => _moveWidget(rect.id, -1),
                          onMoveDown: () => _moveWidget(rect.id, 1),
                          onCycleSpan: () => _cycleSpan(rect.id),
                        );
                        return VenireWidgetShapeSeedScope(
                          shuffleSeed: widget.shapeShuffleSeed,
                          child: VenireWidgetInspectScope(
                            onInspect: openInspector,
                            child: widget.itemBuilder(context, scope, editControls),
                          ),
                        );
                      },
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
