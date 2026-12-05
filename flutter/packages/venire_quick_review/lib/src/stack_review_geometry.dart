import 'dart:math' as math;

// 1:1 移植自 Ptilo `StackReviewModels.kt` + `StackGeometry.kt`（纯 Dart 数学，零 Flutter 依赖）。

enum ReviewPhase {
  collapsed,
  dragging,
  settlingReturn,
  settlingSwitch,
  settlingExpand,
  expanded,
  settlingCollapse,
}

enum SettleTarget {
  returnToCollapsed,
  switchNext,
  expandStack,
}

final class StackReviewConfig {
  const StackReviewConfig({
    this.switchThresholdFraction = 0.18,
    this.expandThresholdFraction = 0.68,
    this.switchVelocityPxPerSec = 1300.0,
    this.peekDistanceDp = 12.0,
    this.peekDecayRatio = 0.48,
    this.visibleBackgroundCards = 3,
    this.expandedCardHeightFraction = 0.44,
    this.expandedCardSpacingDp = 12.0,
    this.expandSmoothstepStart = 0.30,
    this.springDampingRatio = 0.88,
    this.springStiffness = 380.0,
    this.enableRotation = true,
    this.enableRubberBand = true,
  });

  final double switchThresholdFraction;
  final double expandThresholdFraction;
  final double switchVelocityPxPerSec;
  final double peekDistanceDp;
  final double peekDecayRatio;
  final int visibleBackgroundCards;
  final double expandedCardHeightFraction;
  final double expandedCardSpacingDp;
  final double expandSmoothstepStart;
  final double springDampingRatio;
  final double springStiffness;
  final bool enableRotation;
  final bool enableRubberBand;
}

final class StackMetrics {
  const StackMetrics({
    required this.viewportHeightPx,
    required this.cardHeightPx,
    required this.maxDragPx,
    required this.switchThresholdPx,
    required this.expandThresholdPx,
  });

  final double viewportHeightPx;
  final double cardHeightPx;
  final double maxDragPx;
  final double switchThresholdPx;
  final double expandThresholdPx;
}

final class CardGeometry {
  const CardGeometry({
    required this.offsetY,
    required this.scale,
    required this.alpha,
    required this.rotationZ,
    required this.elevationDp,
    required this.cornerRadiusDp,
  });

  final double offsetY;
  final double scale;
  final double alpha;
  final double rotationZ;
  final double elevationDp;
  final double cornerRadiusDp;
}

abstract final class StackGeometry {
  static StackMetrics computeMetrics({
    required double viewportHeightPx,
    required double cardHeightPx,
    StackReviewConfig config = const StackReviewConfig(),
  }) {
    final safeViewport = math.max(1.0, viewportHeightPx);
    final safeCard = math.max(1.0, cardHeightPx);
    final maxDrag = math.max(
      1.0,
      math.min(0.95 * safeCard, 0.68 * safeViewport),
    );
    return StackMetrics(
      viewportHeightPx: safeViewport,
      cardHeightPx: safeCard,
      maxDragPx: maxDrag,
      switchThresholdPx: maxDrag * config.switchThresholdFraction,
      expandThresholdPx: maxDrag * config.expandThresholdFraction,
    );
  }

  static double computeDragProgress(double dragDistancePx, double maxDragPx) {
    if (maxDragPx <= 0) return 0;
    return (dragDistancePx / maxDragPx).clamp(0.0, 1.0).toDouble();
  }

  /// 橡皮筋阻尼（与 Ptilo `StackGeometry.applyRubberBand` 逐字一致）。
  static double applyRubberBand({
    required double rawDragPx,
    required double maxDragPx,
    bool enabled = true,
  }) {
    if (maxDragPx <= 0) return 0;
    if (!enabled) return rawDragPx.clamp(0.0, maxDragPx * 1.15).toDouble();
    if (rawDragPx < 0) {
      final limit = maxDragPx * 0.14;
      final d = rawDragPx.abs();
      return -((d * limit) / (d + limit * 2.2));
    }
    if (rawDragPx <= maxDragPx) return rawDragPx;
    final extra = rawDragPx - maxDragPx;
    final limit = maxDragPx * 0.28;
    return maxDragPx + (extra * limit) / (extra + limit);
  }

  static double smoothstep(double edge0, double edge1, double x) {
    if (edge1 <= edge0) return x >= edge1 ? 1.0 : 0.0;
    final t = ((x - edge0) / (edge1 - edge0)).clamp(0.0, 1.0).toDouble();
    return t * t * (3.0 - 2.0 * t);
  }

  static double lerp(double start, double stop, double fraction) =>
      start + (stop - start) * fraction;

  /// 快速甩动仅触发短切换（switchNext），展开（expandStack）必须满足距离阈值。
  static SettleTarget resolveSettleTarget({
    required double distancePx,
    required double velocityY,
    required StackMetrics metrics,
    StackReviewConfig config = const StackReviewConfig(),
    required bool hasNext,
  }) {
    if (!hasNext) return SettleTarget.returnToCollapsed;
    if (distancePx >= metrics.expandThresholdPx) {
      return SettleTarget.expandStack;
    }
    if (distancePx >= metrics.switchThresholdPx ||
        (distancePx > 12.0 && velocityY >= config.switchVelocityPxPerSec)) {
      return SettleTarget.switchNext;
    }
    return SettleTarget.returnToCollapsed;
  }

  /// 堆叠态几何级数露边偏移：y_i = P * (1 - r^i) / (1 - r)。
  static double collapsedOffsetY({
    required int relativeIndex,
    required double peekPx,
    required double decayRatio,
  }) {
    if (relativeIndex <= 0) return 0;
    final r = decayRatio.clamp(0.05, 0.95).toDouble();
    return peekPx * (1.0 - math.pow(r, relativeIndex)) / (1.0 - r);
  }

  static double expandedOffsetY({
    required int relativeIndex,
    required double expandedCardHeightPx,
    required double spacingPx,
  }) {
    if (relativeIndex <= 1) return 0;
    return (relativeIndex - 1) * (expandedCardHeightPx + spacingPx);
  }

  static double _collapsedAlpha(int relativeIndex) => switch (relativeIndex) {
    0 => 1.0,
    1 => 0.92,
    2 => 0.72,
    3 => 0.48,
    _ => 0.25,
  };

  static double _collapsedScale(int relativeIndex) =>
      math.max(0.84, 1.0 - relativeIndex * 0.045);

  static double _collapsedRotation(int relativeIndex, bool enableRotation) {
    if (!enableRotation || relativeIndex <= 0) return 0;
    return relativeIndex.isOdd ? -1.2 : 1.0;
  }

  static double _collapsedElevation(int relativeIndex) =>
      relativeIndex <= 0 ? 8.0 : math.max(1.5, 7.0 - relativeIndex * 1.8);

  /// 所有状态保持统一 24dp 圆角，杜绝切卡/展开过程中矩形与圆角突兀跳变。
  static CardGeometry computeCardGeometry({
    required int relativeIndex,
    required double dragDistancePx,
    required double progress,
    required StackMetrics metrics,
    StackReviewConfig config = const StackReviewConfig(),
    double density = 1.0,
    ReviewPhase phase = ReviewPhase.collapsed,
  }) {
    final p = progress.clamp(0.0, 1.0).toDouble();
    final peekPx = config.peekDistanceDp * density;
    final spacingPx = config.expandedCardSpacingDp * density;
    final expandedCardH =
        metrics.viewportHeightPx * config.expandedCardHeightFraction;
    const unifiedCornerDp = 24.0;

    if (phase == ReviewPhase.settlingSwitch) {
      final exitDistance = math.max(
        metrics.maxDragPx * 1.15,
        metrics.cardHeightPx + 64.0 * density,
      );
      final switchT = (dragDistancePx / exitDistance).clamp(0.0, 1.0).toDouble();
      final eased = smoothstep(0, 1, switchT);
      if (relativeIndex == 0) {
        return CardGeometry(
          offsetY: dragDistancePx,
          scale: lerp(1.0, 0.92, eased),
          alpha: lerp(1.0, 0.0, smoothstep(0.22, 0.96, switchT)),
          rotationZ: config.enableRotation ? lerp(0.0, 3.6, eased) : 0.0,
          elevationDp: lerp(8.0, 12.0, eased),
          cornerRadiusDp: unifiedCornerDp,
        );
      }
      final nextIdx = math.max(0, relativeIndex - 1);
      return CardGeometry(
        offsetY: lerp(
          collapsedOffsetY(
            relativeIndex: relativeIndex,
            peekPx: peekPx,
            decayRatio: config.peekDecayRatio,
          ),
          collapsedOffsetY(
            relativeIndex: nextIdx,
            peekPx: peekPx,
            decayRatio: config.peekDecayRatio,
          ),
          eased,
        ),
        scale: lerp(_collapsedScale(relativeIndex), _collapsedScale(nextIdx), eased),
        alpha: lerp(_collapsedAlpha(relativeIndex), _collapsedAlpha(nextIdx), eased),
        rotationZ: lerp(
          _collapsedRotation(relativeIndex, config.enableRotation),
          _collapsedRotation(nextIdx, config.enableRotation),
          eased,
        ),
        elevationDp: lerp(
          _collapsedElevation(relativeIndex),
          _collapsedElevation(nextIdx),
          eased,
        ),
        cornerRadiusDp: unifiedCornerDp,
      );
    }

    final q = smoothstep(config.expandSmoothstepStart, 1.0, p);
    if (relativeIndex == 0) {
      final fadeAlpha = phase == ReviewPhase.settlingExpand
          ? lerp(
              1.0,
              0.0,
              smoothstep(
                0.20,
                0.92,
                (dragDistancePx /
                        math.max(
                          metrics.maxDragPx * 1.15,
                          metrics.cardHeightPx + 64.0 * density,
                        ))
                    .clamp(0.0, 1.0)
                    .toDouble(),
              ),
            )
          : lerp(1.0, 0.68, smoothstep(0.58, 1.0, p));
      return CardGeometry(
        offsetY: dragDistancePx,
        scale: lerp(1.0, 0.94, p),
        alpha: fadeAlpha,
        rotationZ: config.enableRotation ? lerp(0.0, 3.0, p) : 0.0,
        elevationDp: lerp(8.0, 13.0, p),
        cornerRadiusDp: unifiedCornerDp,
      );
    }

    final nextIdx = math.max(0, relativeIndex - 1);
    final switchPreviewT = smoothstep(
      0,
      math.max(0.12, config.switchThresholdFraction),
      p,
    );
    final yCollapsed = collapsedOffsetY(
      relativeIndex: relativeIndex,
      peekPx: peekPx,
      decayRatio: config.peekDecayRatio,
    );
    final yPromoted = collapsedOffsetY(
      relativeIndex: nextIdx,
      peekPx: peekPx,
      decayRatio: config.peekDecayRatio,
    );
    final yStepped = lerp(yCollapsed, yPromoted, switchPreviewT * 0.85);
    final yExpanded = expandedOffsetY(
      relativeIndex: relativeIndex,
      expandedCardHeightPx: expandedCardH,
      spacingPx: spacingPx,
    );

    return CardGeometry(
      offsetY: lerp(yStepped, yExpanded, q),
      scale: lerp(
        lerp(_collapsedScale(relativeIndex), _collapsedScale(nextIdx), switchPreviewT * 0.85),
        1.0,
        q,
      ),
      alpha: lerp(
        lerp(_collapsedAlpha(relativeIndex), _collapsedAlpha(nextIdx), switchPreviewT * 0.85),
        1.0,
        q,
      ),
      rotationZ: lerp(
        lerp(
          _collapsedRotation(relativeIndex, config.enableRotation),
          _collapsedRotation(nextIdx, config.enableRotation),
          switchPreviewT * 0.85,
        ),
        0.0,
        q,
      ),
      elevationDp: lerp(
        lerp(_collapsedElevation(relativeIndex), _collapsedElevation(nextIdx), switchPreviewT * 0.85),
        4.0,
        q,
      ),
      cornerRadiusDp: unifiedCornerDp,
    );
  }
}
