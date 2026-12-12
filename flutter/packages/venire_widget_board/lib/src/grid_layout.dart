import 'dart:math' as math;

import 'widget_contract.dart';

/// MD3 栅格断点分类（抽离自 Rossi `workspace_grid_layout.dart`）。
enum WorkspaceGridBand {
  compact(columns: 4),
  medium(columns: 8),
  expanded(columns: 12);

  final int columns;

  const WorkspaceGridBand({required this.columns});

  static WorkspaceGridBand of(double width) {
    if (width < 480) return WorkspaceGridBand.compact;
    if (width <= 840) return WorkspaceGridBand.medium;
    return WorkspaceGridBand.expanded;
  }
}

/// 解析卡片跨度列数，并在窄面板下按 `minimumWidth` 自动升列避免内容挤压。
int resolveCrossAxisCellCount({
  required int widthSpan,
  required WorkspaceGridBand band,
  double? availableWidth,
  double minimumWidth = 0,
  double spacing = 8,
}) {
  var span = widthSpan.clamp(1, 4);
  if (availableWidth != null && minimumWidth > 0) {
    while (span < 4) {
      final cells = resolveCrossAxisCellCount(widthSpan: span, band: band);
      final width = (availableWidth + spacing) * cells / band.columns - spacing;
      if (width >= minimumWidth) break;
      span++;
    }
  }
  switch (band) {
    case WorkspaceGridBand.compact:
      return span <= 2 ? 2 : 4;
    case WorkspaceGridBand.medium:
      return switch (span) {
        1 => 2,
        2 => 4,
        3 => 6,
        _ => 8,
      };
    case WorkspaceGridBand.expanded:
      return switch (span) {
        1 => 3,
        2 => 6,
        3 => 8,
        _ => 12,
      };
  }
}

const double workspaceDefaultUnitHeight = 96.0;
const double workspaceCollapsedHeight = 44.0;

double gridStride({
  required double crossAxisExtent,
  required int crossAxisCount,
  required double crossAxisSpacing,
}) => (crossAxisExtent + crossAxisSpacing) / crossAxisCount;

final class GridSlot {
  final int crossAxisIndex;
  final double mainAxisOffset;

  const GridSlot(this.crossAxisIndex, this.mainAxisOffset);
}

final class GridGeometry {
  final double stride;
  final List<GridSlot> slots;
  final double mainAxisExtent;

  const GridGeometry({
    required this.stride,
    required this.slots,
    required this.mainAxisExtent,
  });
}

/// 二维紧凑贪心网格打包（Rossi 泳道面板排版）。
GridGeometry packGridSlots({
  required List<int> crossAxisCellCounts,
  required List<double> mainAxisExtents,
  required int crossAxisCount,
  required double crossAxisExtent,
  required double crossAxisSpacing,
  required double mainAxisSpacing,
}) {
  assert(crossAxisCellCounts.length == mainAxisExtents.length);
  final stride = gridStride(
    crossAxisExtent: crossAxisExtent,
    crossAxisCount: crossAxisCount,
    crossAxisSpacing: crossAxisSpacing,
  );
  final frontiers = List<double>.filled(crossAxisCount, 0.0);
  final slots = <GridSlot>[];

  for (var i = 0; i < crossAxisCellCounts.length; i++) {
    final cellCount = crossAxisCellCounts[i].clamp(1, crossAxisCount);
    var bestCol = 0;
    var minOffset = double.infinity;
    for (var col = 0; col <= crossAxisCount - cellCount; col++) {
      var currentOffset = 0.0;
      for (var k = 0; k < cellCount; k++) {
        if (frontiers[col + k] > currentOffset) {
          currentOffset = frontiers[col + k];
        }
      }
      if (currentOffset < minOffset - 0.001) {
        minOffset = currentOffset;
        bestCol = col;
      }
    }
    final slot = GridSlot(bestCol, minOffset.isFinite ? minOffset : 0.0);
    slots.add(slot);
    final nextOffset =
        slot.mainAxisOffset + mainAxisExtents[i] + mainAxisSpacing;
    for (var j = 0; j < cellCount; j++) {
      frontiers[slot.crossAxisIndex + j] = nextOffset;
    }
  }

  final maxOffset = slots.isEmpty ? 0.0 : frontiers.reduce(math.max);
  final totalMainAxisExtent = slots.isEmpty
      ? 0.0
      : math.max(0.0, maxOffset - mainAxisSpacing);

  return GridGeometry(
    stride: stride,
    slots: slots,
    mainAxisExtent: totalMainAxisExtent,
  );
}

/// 单调阅读序派生排布（融合自 Ptilo `PtiloWidgetPacking.kt`），保证拖拽重排位置直觉不乱跳。
final class WidgetSlotRect {
  const WidgetSlotRect({
    required this.id,
    required this.index,
    required this.col,
    required this.row,
    required this.colSpan,
    required this.rowSpan,
  });

  final String id;
  final int index;
  final int col;
  final int row;
  final int colSpan;
  final int rowSpan;
}

final class WidgetPackResult {
  const WidgetPackResult({
    required this.rects,
    required this.totalRows,
    required this.columns,
  });

  final List<WidgetSlotRect> rects;
  final int totalRows;
  final int columns;
}

WidgetPackResult packWidgetSlots({
  required List<({String id, WidgetSpan span})> items,
  required int columns,
  int maxRows = 4,
}) {
  final safeCols = math.max(1, columns);
  final safeMaxRows = math.max(1, maxRows);
  if (items.isEmpty) {
    return WidgetPackResult(rects: const [], totalRows: 0, columns: safeCols);
  }

  final occupied = <List<bool>>[];
  void ensureRows(int needed) {
    while (occupied.length < needed) {
      occupied.add(List<bool>.filled(safeCols, false));
    }
  }

  bool canPlace(int row, int col, int colSpan, int rowSpan) {
    if (col + colSpan > safeCols) return false;
    ensureRows(row + rowSpan);
    for (var r = row; r < row + rowSpan; r++) {
      for (var c = col; c < col + colSpan; c++) {
        if (occupied[r][c]) return false;
      }
    }
    return true;
  }

  void markOccupied(int row, int col, int colSpan, int rowSpan) {
    ensureRows(row + rowSpan);
    for (var r = row; r < row + rowSpan; r++) {
      for (var c = col; c < col + colSpan; c++) {
        occupied[r][c] = true;
      }
    }
  }

  final rects = <WidgetSlotRect>[];
  var cursorRow = 0;
  var cursorCol = 0;
  var maxRowUsed = 0;

  for (var i = 0; i < items.length; i++) {
    final item = items[i];
    final colSpan = item.span.cols.clamp(1, safeCols);
    final rowSpan = item.span.rows.clamp(1, safeMaxRows);

    var r = cursorRow;
    var c = cursorCol;
    while (!canPlace(r, c, colSpan, rowSpan)) {
      c++;
      if (c + colSpan > safeCols) {
        r++;
        c = 0;
      }
    }

    markOccupied(r, c, colSpan, rowSpan);
    rects.add(
      WidgetSlotRect(
        id: item.id,
        index: i,
        col: c,
        row: r,
        colSpan: colSpan,
        rowSpan: rowSpan,
      ),
    );
    maxRowUsed = math.max(maxRowUsed, r + rowSpan);
    cursorRow = r;
    cursorCol = c + colSpan;
    if (cursorCol >= safeCols) {
      cursorRow++;
      cursorCol = 0;
    }
  }

  return WidgetPackResult(
    rects: rects,
    totalRows: maxRowUsed,
    columns: safeCols,
  );
}

int resolveWidgetDragTargetIndex({
  required double dragCenterX,
  required double dragCenterY,
  required List<WidgetSlotRect> rects,
  required double cellWidthPx,
  required double cellHeightPx,
  required double spacingPx,
  required int currentIndex,
}) {
  if (rects.isEmpty || cellWidthPx <= 0 || cellHeightPx <= 0) {
    return currentIndex;
  }

  var bestIndex = currentIndex;
  var bestDistance = double.infinity;

  for (final rect in rects) {
    final left = rect.col * (cellWidthPx + spacingPx);
    final top = rect.row * (cellHeightPx + spacingPx);
    final width = rect.colSpan * cellWidthPx + (rect.colSpan - 1) * spacingPx;
    final height = rect.rowSpan * cellHeightPx + (rect.rowSpan - 1) * spacingPx;
    final right = left + width;
    final bottom = top + height;

    if (dragCenterX >= left &&
        dragCenterX <= right &&
        dragCenterY >= top &&
        dragCenterY <= bottom) {
      return rect.index;
    }

    final dx = dragCenterX - (left + width * 0.5);
    final dy = dragCenterY - (top + height * 0.5);
    final dist = math.sqrt(dx * dx + dy * dy);
    if (dist < bestDistance) {
      bestDistance = dist;
      bestIndex = rect.index;
    }
  }

  return bestIndex;
}
