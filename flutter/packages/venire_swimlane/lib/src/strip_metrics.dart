import 'dart:math' as math;

import 'layout_config.dart';

/// 泳道条带里的一个槽位：要么是一条泳道，要么是两条泳道之间的分隔手柄。
class WorkspaceStripSlot {
  final String? laneId;
  final double width;
  final bool collapsed;
  final String? beforeLaneId;
  final String? afterLaneId;

  const WorkspaceStripSlot.lane(String id, this.width, {this.collapsed = false})
    : laneId = id,
      beforeLaneId = null,
      afterLaneId = null;

  const WorkspaceStripSlot.resizer(
    this.width, {
    required String before,
    String? after,
  }) : laneId = null,
       collapsed = false,
       beforeLaneId = before,
       afterLaneId = after;

  bool get isResizer => laneId == null;
  bool get isEdgeResizer => isResizer && afterLaneId == null;

  @override
  String toString() => isResizer
      ? (afterLaneId != null
            ? 'resizer(${width}px, $beforeLaneId→$afterLaneId)'
            : 'resizer(${width}px, $beforeLaneId→edge)')
      : '$laneId(${width}px${collapsed ? ', collapsed' : ''})';
}

/// 水平泳道条带的宽度分配结果（纯计算，不依赖 Flutter）。
class WorkspaceStripMetrics {
  final List<WorkspaceStripSlot> slots;
  final double contentWidth;
  final bool needsScroll;

  static const double defaultPadding = 8.0;
  static const double defaultResizerWidth = 10.0;
  static const double fitTolerance = 0.5;
  static const double maxLaneViewportFactor = 0.85;

  const WorkspaceStripMetrics({
    required this.slots,
    required this.contentWidth,
    required this.needsScroll,
  });

  static double _fitToViewport(LaneConfig lane, double viewportWidth) {
    final resolved = lane.resolveWidth(viewportWidth);
    if (viewportWidth <= 0) return resolved;
    final cap = viewportWidth * maxLaneViewportFactor;
    final floor = lane.minWidth < cap ? lane.minWidth : cap;
    return resolved.clamp(floor, cap).toDouble();
  }

  /// 按泳道性质分配宽度。
  ///
  /// [elasticLaneId] 指定吸收富余宽度与亚像素差值的弹性主泳道；若省略则读取
  /// `layout.elasticLaneId`（默认 `LaneId.reader`）。
  factory WorkspaceStripMetrics.resolve({
    required WorkspaceLayoutConfig layout,
    required double viewportWidth,
    required double availableWidth,
    required double resizerWidth,
    String? elasticLaneId,
    String? soloLaneId,
    String? activeLaneId,
    bool showLaneNavigatorInSolo = false,
  }) {
    final effectiveElasticId = elasticLaneId ?? layout.elasticLaneId;

    final widths = <String, double>{};
    final collapsed = <String, bool>{};
    final solo = soloLaneId;
    final railsArmed =
        solo != null &&
        showLaneNavigatorInSolo &&
        layout.lanes[solo]?.collapsed != true;

    for (final laneId in layout.laneOrder) {
      final lane = layout.lanes[laneId];
      if (lane == null) continue;
      final isSolo = laneId == solo;
      final isRail = railsArmed && laneId != activeLaneId && laneId != solo;
      final isCollapsed = lane.collapsed || isRail;
      widths[laneId] = isCollapsed
          ? WorkspaceLayoutConfig.collapsedLaneWidth
          : isSolo
          ? availableWidth
          : _fitToViewport(lane, viewportWidth);
      collapsed[laneId] = isCollapsed;
    }

    if (railsArmed) {
      final soloWidth = widths[solo];
      if (soloWidth != null) {
        var railTotal = 0.0;
        for (final entry in widths.entries) {
          if (entry.key == solo) continue;
          if (collapsed[entry.key] != true) continue;
          railTotal += entry.value;
        }
        widths[solo] = math.max(
          WorkspaceLayoutConfig.collapsedLaneWidth,
          soloWidth - railTotal,
        );
      }
    }

    var resizerCount = 0;
    String? previousLane;
    for (final laneId in layout.laneOrder) {
      if (!widths.containsKey(laneId)) continue;
      final isCollapsed = collapsed[laneId]!;
      if (previousLane != null &&
          !isCollapsed &&
          collapsed[previousLane] == false) {
        resizerCount++;
      }
      previousLane = laneId;
    }
    final hasTrailingEdgeResizer =
        previousLane != null &&
        collapsed[previousLane] == false &&
        previousLane != solo;
    if (hasTrailingEdgeResizer) {
      resizerCount++;
    }

    var contentWidth = resizerWidth * resizerCount;
    for (final width in widths.values) {
      contentWidth += width;
    }

    final spare = availableWidth - contentWidth;
    final elasticWidth = effectiveElasticId == null
        ? null
        : widths[effectiveElasticId];
    final elasticActive =
        effectiveElasticId != null &&
        (elasticWidth ?? 0) > 0 &&
        collapsed[effectiveElasticId] == false;
    if (elasticActive && spare >= -fitTolerance && elasticWidth! + spare > 0) {
      widths[effectiveElasticId] = elasticWidth + spare;
      contentWidth = availableWidth;
    }

    final needsScroll = contentWidth > availableWidth;

    final slots = <WorkspaceStripSlot>[];
    String? previous;
    for (final laneId in layout.laneOrder) {
      final width = widths[laneId];
      if (width == null) continue;
      final isCollapsed = collapsed[laneId]!;
      if (previous != null && !isCollapsed && collapsed[previous] == false) {
        slots.add(
          WorkspaceStripSlot.resizer(
            resizerWidth,
            before: previous,
            after: laneId,
          ),
        );
      }
      slots.add(WorkspaceStripSlot.lane(laneId, width, collapsed: isCollapsed));
      previous = laneId;
    }
    if (previous != null && collapsed[previous] == false && previous != solo) {
      slots.add(WorkspaceStripSlot.resizer(resizerWidth, before: previous));
    }

    return WorkspaceStripMetrics(
      slots: slots,
      contentWidth: contentWidth,
      needsScroll: needsScroll,
    );
  }
}
