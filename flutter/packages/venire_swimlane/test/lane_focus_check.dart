// 泳道「激活 / 揭示」选址纯 Dart 判据。
// 运行：dart run test/lane_focus_check.dart
//
// ignore_for_file: avoid_print
import 'package:venire_swimlane/venire_swimlane.dart';

int _passed = 0;

void check(String label, bool condition, [String? detail]) {
  if (!condition) {
    throw StateError('FAIL: $label${detail == null ? '' : ' — $detail'}');
  }
  _passed++;
}

void main() {
  _laneAlreadyVisibleDoesNotMove();
  _cutLaneMovesJustEnough();
  _offsetsStayInRange();
  _noScrollRoomMeansZero();
  _soloReaderFillsViewportAndAlignsItself();
  _revealBringsAdjacentLaneIntoView();
  _unknownLaneLeavesOffsetAlone();
  print('lane_focus_check: $_passed checks passed');
}

void _laneAlreadyVisibleDoesNotMove() {
  final g = _geometry(viewportWidth: 1000, availableWidth: 1000);
  check('有滚动余地', g.maxOffset(1000) > 0);
  for (final lane in [LaneId.left, LaneId.reader]) {
    check('已完整可见的 $lane 不动条带', g.focusOffset(laneId: lane, viewportWidth: 1000, currentOffset: 0) == 0.0);
  }
}

void _cutLaneMovesJustEnough() {
  final g = _geometry(viewportWidth: 1000, availableWidth: 1000);
  final offset = g.focusOffset(laneId: LaneId.right, viewportWidth: 1000, currentOffset: 0);
  check('把右泳道推到刚好完整可见', offset == 260.0, '$offset');
  final back = g.focusOffset(laneId: LaneId.left, viewportWidth: 1000, currentOffset: 260);
  check('往右推回刚好够左泳道完整可见', back == 0.0, '$back');
}

void _offsetsStayInRange() {
  final g = _geometry(viewportWidth: 1000, availableWidth: 1000);
  final limit = g.maxOffset(1000);
  for (final lane in [LaneId.left, LaneId.reader, LaneId.right]) {
    for (final current in [-500.0, 0.0, 130.0, 9999.0]) {
      final offset = g.focusOffset(laneId: lane, viewportWidth: 1000, currentOffset: current);
      check('offset 落在合法区间', offset >= 0 && offset <= limit);
    }
  }
}

void _noScrollRoomMeansZero() {
  final g = _geometry(viewportWidth: 4000, availableWidth: 4000);
  check('装得下时上限是 0', g.maxOffset(4000) == 0.0);
  check('reveal 也是 0', g.revealOffset(laneId: LaneId.right, viewportWidth: 4000) == 0.0);
}

void _soloReaderFillsViewportAndAlignsItself() {
  final g = _geometry(viewportWidth: 600, availableWidth: 600, soloLaneId: LaneId.reader);
  check('solo 下 Reader 宽度 = 可用宽', g.width[LaneId.reader] == 600.0);
  final offset = g.focusOffset(laneId: LaneId.reader, viewportWidth: 600, currentOffset: 0);
  check('Reader 左边缘对齐视口左边缘', offset == g.start[LaneId.reader]!);
}

void _revealBringsAdjacentLaneIntoView() {
  final g = _geometry(viewportWidth: 600, availableWidth: 600, soloLaneId: LaneId.reader);
  final revealRight = g.revealOffset(laneId: LaneId.right, viewportWidth: 600);
  check('揭示右泳道 → 滚到 760', revealRight == 760.0, '$revealRight');
  check('揭示左泳道 → 滚回 0', g.revealOffset(laneId: LaneId.left, viewportWidth: 600) == 0.0);
}

void _unknownLaneLeavesOffsetAlone() {
  final g = _geometry(viewportWidth: 1000, availableWidth: 1000);
  check('未知泳道保持原偏移', g.focusOffset(laneId: 'nope', viewportWidth: 1000, currentOffset: 120) == 120.0);
  check('未知泳道 reveal 是 0', g.revealOffset(laneId: 'nope', viewportWidth: 1000) == 0.0);
}

WorkspaceLaneFocusGeometry _geometry({
  required double viewportWidth,
  required double availableWidth,
  WorkspaceLayoutConfig? layout,
  String? soloLaneId,
}) {
  final metrics = WorkspaceStripMetrics.resolve(
    layout: layout ?? WorkspaceLayoutConfig.defaults(),
    viewportWidth: viewportWidth,
    availableWidth: availableWidth,
    resizerWidth: WorkspaceStripMetrics.defaultResizerWidth,
    soloLaneId: soloLaneId,
  );
  return WorkspaceLaneFocusGeometry.fromMetrics(metrics);
}
