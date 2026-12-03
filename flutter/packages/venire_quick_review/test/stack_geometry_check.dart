// 1:1 校验 Ptilo StackReviewEngine 空间几何与阈值裁决。
// 运行：dart run test/stack_geometry_check.dart
//
// ignore_for_file: avoid_print
import 'package:test/test.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

int _passed = 0;

void check(String label, bool condition, [String? detail]) {
  if (!condition) {
    throw StateError('FAIL: $label${detail == null ? '' : ' — $detail'}');
  }
  _passed++;
}

void main() {
  test('StackReviewEngine 空间几何与阈值裁决', () {
    _passed = 0;
    _rubberBandDampsNegativeAndOvershoot();
    _settleTargetPreventsAccidentalExpandOnFastFling();
    _collapsedOffsetFollowsGeometricSeries();
    _allPhasesPreserveUnified24DpCorners();
    print('stack_geometry_check: $_passed checks passed');
  });
}

void _rubberBandDampsNegativeAndOvershoot() {
  final neg = StackGeometry.applyRubberBand(rawDragPx: -200, maxDragPx: 400);
  check('向上拉动受强阻尼限制在 14% 以内', neg < 0 && neg.abs() < 400 * 0.14, '$neg');

  final over = StackGeometry.applyRubberBand(rawDragPx: 800, maxDragPx: 400);
  check('超拖过 maxDragPx 受渐近阻尼', over > 400 && over < 400 * 1.28, '$over');
}

void _settleTargetPreventsAccidentalExpandOnFastFling() {
  final metrics = StackGeometry.computeMetrics(
    viewportHeightPx: 800,
    cardHeightPx: 500,
  );
  // 快速甩动但距离未达展开阈值 -> 只触发 switchNext，不误展开
  final fling = StackGeometry.resolveSettleTarget(
    distancePx: 30,
    velocityY: 1600,
    metrics: metrics,
    hasNext: true,
  );
  check('快速甩动仅切卡不误展开', fling == SettleTarget.switchNext, '$fling');

  // 距离超过 expandThresholdPx -> 触发 expandStack
  final expand = StackGeometry.resolveSettleTarget(
    distancePx: metrics.expandThresholdPx + 5,
    velocityY: 100,
    metrics: metrics,
    hasNext: true,
  );
  check('满足展开距离阈值触发 expandStack', expand == SettleTarget.expandStack, '$expand');

  // 无下一张卡时一律回弹
  final last = StackGeometry.resolveSettleTarget(
    distancePx: metrics.expandThresholdPx + 50,
    velocityY: 2000,
    metrics: metrics,
    hasNext: false,
  );
  check('无下一张卡强制回弹', last == SettleTarget.returnToCollapsed);
}

void _collapsedOffsetFollowsGeometricSeries() {
  final y1 = StackGeometry.collapsedOffsetY(relativeIndex: 1, peekPx: 20, decayRatio: 0.5);
  final y2 = StackGeometry.collapsedOffsetY(relativeIndex: 2, peekPx: 20, decayRatio: 0.5);
  check('y1 = 20, y2 = 30（几何级数递减露边）', (y1 - 20).abs() < 1e-6 && (y2 - 30).abs() < 1e-6, '$y1, $y2');
}

void _allPhasesPreserveUnified24DpCorners() {
  final metrics = StackGeometry.computeMetrics(viewportHeightPx: 800, cardHeightPx: 500);
  for (final phase in [ReviewPhase.collapsed, ReviewPhase.dragging, ReviewPhase.settlingSwitch, ReviewPhase.settlingExpand]) {
    final g0 = StackGeometry.computeCardGeometry(
      relativeIndex: 0,
      dragDistancePx: 120,
      progress: 0.4,
      metrics: metrics,
      phase: phase,
    );
    final g1 = StackGeometry.computeCardGeometry(
      relativeIndex: 1,
      dragDistancePx: 120,
      progress: 0.4,
      metrics: metrics,
      phase: phase,
    );
    check('$phase 全程保持统一 24dp 圆角', g0.cornerRadiusDp == 24.0 && g1.cornerRadiusDp == 24.0);
  }
}
