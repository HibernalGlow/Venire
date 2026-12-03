import 'dart:math' as math;

import 'strip_metrics.dart';

/// 条带滚动位置与最小水平移动聚焦计算（纯 Dart）。
class WorkspaceLaneFocusGeometry {
  final Map<String, double> start;
  final Map<String, double> width;
  final double contentWidth;

  const WorkspaceLaneFocusGeometry({
    required this.start,
    required this.width,
    required this.contentWidth,
  });

  factory WorkspaceLaneFocusGeometry.fromMetrics(
    WorkspaceStripMetrics metrics,
  ) {
    final starts = <String, double>{};
    final widths = <String, double>{};
    var cursor = 0.0;
    for (final slot in metrics.slots) {
      cursor += slot.width;
      final laneId = slot.laneId;
      if (laneId == null) continue;
      starts[laneId] = cursor - slot.width;
      widths[laneId] = slot.width;
    }
    return WorkspaceLaneFocusGeometry(
      start: starts,
      width: widths,
      contentWidth: metrics.contentWidth,
    );
  }

  bool containsLane(String laneId) => width.containsKey(laneId);

  double endOf(String laneId) => (start[laneId] ?? 0) + (width[laneId] ?? 0);

  double maxOffset(double viewportWidth) =>
      math.max(0, contentWidth - viewportWidth);

  double clampOffset(double offset, double viewportWidth) =>
      offset.clamp(0, maxOffset(viewportWidth)).toDouble();

  /// 激活 [laneId] 时条带应处的最小水平偏移。
  ///
  /// [anchorLaneId]（兼容别名 [readerLaneId]）指定需保留窄缝的主泳道（如阅读器或详情页）。
  double focusOffset({
    required String laneId,
    required double viewportWidth,
    required double currentOffset,
    String? anchorLaneId,
    String? readerLaneId,
    double readerPeekWidth = 0,
    bool keepReaderVisible = false,
  }) {
    if (viewportWidth <= 0) return 0;
    final laneWidth = width[laneId];
    if (laneWidth == null) return clampOffset(currentOffset, viewportWidth);

    final current = clampOffset(currentOffset, viewportWidth);
    final laneStart = start[laneId]!;
    final laneEnd = laneStart + laneWidth;
    final limit = maxOffset(viewportWidth);

    double target;
    if (laneWidth >= viewportWidth) {
      final alignStart = laneStart;
      final alignEnd = laneEnd - viewportWidth;
      target = (alignStart - current).abs() <= (alignEnd - current).abs()
          ? alignStart
          : alignEnd;
    } else if (current <= laneStart && laneEnd <= current + viewportWidth) {
      target = current;
    } else if (laneStart < current) {
      target = laneStart;
    } else {
      target = laneEnd - viewportWidth;
    }

    final primaryId = anchorLaneId ?? readerLaneId;
    if (keepReaderVisible &&
        primaryId != null &&
        primaryId != laneId &&
        containsLane(primaryId)) {
      final primaryWidth = width[primaryId]!;
      final peek = math.min(
        readerPeekWidth,
        math.min(primaryWidth, viewportWidth / 2),
      );
      final primaryStart = start[primaryId]!;
      final primaryEnd = primaryStart + primaryWidth;
      var candidate = target;
      if (primaryEnd <= laneStart) {
        candidate = math.min(target, primaryEnd - peek);
      } else if (primaryStart >= laneEnd) {
        candidate = math.max(target, primaryStart - (viewportWidth - peek));
      }
      if (laneWidth <= viewportWidth &&
          candidate <= laneStart &&
          laneEnd <= candidate + viewportWidth) {
        target = candidate;
      }
    }

    return target.clamp(0, limit).toDouble();
  }

  double revealOffset({required String laneId, required double viewportWidth}) {
    if (viewportWidth <= 0) return 0;
    final laneWidth = width[laneId];
    if (laneWidth == null) return 0;
    final laneStart = start[laneId]!;
    final laneEnd = laneStart + laneWidth;
    final target = laneWidth >= viewportWidth
        ? laneStart
        : laneEnd - viewportWidth;
    return clampOffset(target, viewportWidth);
  }
}
