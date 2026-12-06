import 'package:test/test.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

/// GAP-REV-009: Formal `_test.dart` coverage for `StackGeometry` (`computeMetrics`,
/// rubber-band damping, settle targets, geometric series, 24dp corners) +
/// `StackReviewState` transitions + mobile stack top-bar scroll collapse helper.
double resolveStackTopBarCollapseFactor({
  required double scrollOffsetPx,
  required double collapseDistancePx,
}) {
  if (collapseDistancePx <= 0) return 0.0;
  return (scrollOffsetPx / collapseDistancePx).clamp(0.0, 1.0);
}

void main() {
  group('GAP-REV-009 StackGeometry & StackReviewState', () {
    test('computeMetrics & rubber-band damping stay within bounds', () {
      final metrics = StackGeometry.computeMetrics(
        viewportHeightPx: 800,
        cardHeightPx: 500,
      );
      expect(metrics.expandThresholdPx, greaterThan(0));

      final neg = StackGeometry.applyRubberBand(
        rawDragPx: -200,
        maxDragPx: 400,
      );
      expect(neg, lessThan(0));
      expect(neg.abs(), lessThan(400 * 0.14));

      final over = StackGeometry.applyRubberBand(
        rawDragPx: 800,
        maxDragPx: 400,
      );
      expect(over, greaterThan(400));
      expect(over, lessThan(400 * 1.28));
    });

    test('resolveSettleTarget prevents accidental expand on fast fling', () {
      final metrics = StackGeometry.computeMetrics(
        viewportHeightPx: 800,
        cardHeightPx: 500,
      );
      expect(
        StackGeometry.resolveSettleTarget(
          distancePx: 30,
          velocityY: 1600,
          metrics: metrics,
          hasNext: true,
        ),
        SettleTarget.switchNext,
      );
      expect(
        StackGeometry.resolveSettleTarget(
          distancePx: metrics.expandThresholdPx + 5,
          velocityY: 100,
          metrics: metrics,
          hasNext: true,
        ),
        SettleTarget.expandStack,
      );
      expect(
        StackGeometry.resolveSettleTarget(
          distancePx: metrics.expandThresholdPx + 50,
          velocityY: 2000,
          metrics: metrics,
          hasNext: false,
        ),
        SettleTarget.returnToCollapsed,
      );
    });

    test('collapsedOffsetY follows geometric series & 24dp corners hold', () {
      final y1 = StackGeometry.collapsedOffsetY(
        relativeIndex: 1,
        peekPx: 20,
        decayRatio: 0.5,
      );
      final y2 = StackGeometry.collapsedOffsetY(
        relativeIndex: 2,
        peekPx: 20,
        decayRatio: 0.5,
      );
      expect(y1, closeTo(20, 1e-6));
      expect(y2, closeTo(30, 1e-6));

      final metrics = StackGeometry.computeMetrics(
        viewportHeightPx: 800,
        cardHeightPx: 500,
      );
      for (final phase in [
        ReviewPhase.collapsed,
        ReviewPhase.dragging,
        ReviewPhase.settlingSwitch,
        ReviewPhase.settlingExpand,
      ]) {
        final g0 = StackGeometry.computeCardGeometry(
          relativeIndex: 0,
          dragDistancePx: 120,
          progress: 0.4,
          metrics: metrics,
          phase: phase,
        );
        expect(g0.cornerRadiusDp, 24.0);
      }
    });

    test('mobile stack top-bar collapses smoothly with scroll offset', () {
      expect(
        resolveStackTopBarCollapseFactor(
          scrollOffsetPx: 0,
          collapseDistancePx: 56,
        ),
        0.0,
      );
      expect(
        resolveStackTopBarCollapseFactor(
          scrollOffsetPx: 28,
          collapseDistancePx: 56,
        ),
        closeTo(0.5, 1e-6),
      );
      expect(
        resolveStackTopBarCollapseFactor(
          scrollOffsetPx: 120,
          collapseDistancePx: 56,
        ),
        1.0,
      );
    });
  });
}
