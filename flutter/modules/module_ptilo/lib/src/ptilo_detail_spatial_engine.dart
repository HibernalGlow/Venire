import 'dart:math' as math;

/// 1:1 复刻 Ptilo CMP `SpatialAdaptiveEngine.kt` 的核心状态与手势方向锁定引擎。
enum PtiloImagePresentationStage { full, peek, dock, thumbnail }

enum PtiloResidualRegion {
  imageCore,
  horizontalResidual,
  verticalResidual,
  intersection,
}

enum PtiloSpatialAxisLock {
  none,
  horizontalX,
  verticalY,
  flipFold,
  openViewer,
}

class PtiloSpatialAdaptiveEngine {
  const PtiloSpatialAdaptiveEngine._();

  static const double snapFull = 0.0;
  static const double snapPeek = 0.34;
  static const double snapDock = 0.68;
  static const double snapThumbnail = 1.0;

  static PtiloResidualRegion hitTestResidualRegion({
    required double x,
    required double y,
    required double canvasWidth,
    required double bottomPanelTop,
    double horizontalInset = 12,
    double edgeTolerance = 16,
  }) {
    if (y >= bottomPanelTop - 4) return PtiloResidualRegion.verticalResidual;
    final imgLeft = horizontalInset;
    final imgRight = (canvasWidth - horizontalInset).clamp(imgLeft, canvasWidth);
    if (y < bottomPanelTop - 4 && x >= imgLeft && x <= imgRight) {
      return PtiloResidualRegion.imageCore;
    }
    final inHorizontalBand =
        x < imgLeft + edgeTolerance || x > imgRight - edgeTolerance;
    if (inHorizontalBand) return PtiloResidualRegion.horizontalResidual;
    return PtiloResidualRegion.imageCore;
  }

  /// 1:1 对齐 `SpatialAdaptiveEngine.resolveDirectionLock`：
  /// - 底栏以上（图片区）下拉（`dy > 0` 且底栏未展开）→ `flipFold`（3D 下拉翻折）；
  /// - 翻折展开态反向推回 → `flipFold` 解开；
  /// - 底栏区左滑且侧栏未展开（`dx < 0 && expandX < 0.04`）→ `openViewer`（直进阅读器）；
  /// - 底栏区右滑（`dx > 0`）或侧栏已展开时左滑 → `horizontalX`（作者·推荐侧栏）；
  /// - 纵向主导滑动 → `verticalY`（上滑展开详情 / 下滑收起）；
  /// - 图片区横滑 → 永远返回 `none`，100% 让位给多图轮播 `PageView`。
  static PtiloSpatialAxisLock resolveDirectionLock({
    required PtiloResidualRegion startRegion,
    required double dx,
    required double dy,
    required double expandX,
    required double expandY,
    required double flipProgress,
    bool? startedAboveBottomPanel,
    double slop = 9.0,
  }) {
    final absX = dx.abs();
    final absY = dy.abs();
    if (absX < slop && absY < slop) return PtiloSpatialAxisLock.none;

    final aboveBottom =
        startedAboveBottomPanel ??
        (startRegion != PtiloResidualRegion.verticalResidual);
    final horizontalDominant = absX > absY * 1.15;
    final verticalDominant = absY > absX * 1.15;

    // 1. 位于底栏以上区域从上往下拉：优先触发 3D 下拉翻折
    if (aboveBottom &&
        verticalDominant &&
        dy > 0 &&
        expandY < 0.15 &&
        flipProgress < 0.95) {
      return PtiloSpatialAxisLock.flipFold;
    }
    // 2. 处于翻折展开态时反向推回解开翻折
    if (verticalDominant && flipProgress > 0.12 && dy > 0 && !aboveBottom) {
      return PtiloSpatialAxisLock.flipFold;
    }
    if (verticalDominant && flipProgress > 0.12 && dy < 0 && aboveBottom) {
      return PtiloSpatialAxisLock.flipFold;
    }

    switch (startRegion) {
      case PtiloResidualRegion.verticalResidual:
      case PtiloResidualRegion.intersection:
        if (horizontalDominant && dx < 0 && expandX < 0.04) {
          return PtiloSpatialAxisLock.openViewer;
        }
        if (horizontalDominant && (dx > 0 || expandX >= 0.04)) {
          return PtiloSpatialAxisLock.horizontalX;
        }
        if (verticalDominant) return PtiloSpatialAxisLock.verticalY;
        return PtiloSpatialAxisLock.none;
      case PtiloResidualRegion.horizontalResidual:
        if (horizontalDominant && (dx > 0 || expandX > 0.04)) {
          return PtiloSpatialAxisLock.horizontalX;
        }
        if (verticalDominant) return PtiloSpatialAxisLock.verticalY;
        return PtiloSpatialAxisLock.none;
      case PtiloResidualRegion.imageCore:
        if (verticalDominant) return PtiloSpatialAxisLock.verticalY;
        return PtiloSpatialAxisLock.none;
    }
  }

  /// 1:1 对齐 `SpatialAdaptiveEngine.snapAxisProgress`（紧凑屏对称 14% 一步到位，桌面四档停靠）。
  static double snapAxisProgress({
    required double progress,
    double velocityRatio = 0.0,
    bool isCompactScreen = false,
    bool wasExpanded = false,
  }) {
    if (isCompactScreen) {
      final projected = (progress + velocityRatio * 0.24).clamp(0.0, 1.0);
      return wasExpanded
          ? (projected <= 0.86 ? 0.0 : 1.0)
          : (projected >= 0.14 ? 1.0 : 0.0);
    }
    final projected = (progress + velocityRatio * 0.16).clamp(0.0, 1.0);
    const stops = [snapFull, snapPeek, snapDock, snapThumbnail];
    var best = snapFull;
    var bestDist = double.infinity;
    for (final stop in stops) {
      final d = (projected - stop).abs();
      if (d < bestDist) {
        bestDist = d;
        best = stop;
      }
    }
    return best;
  }

  static double snapFlipProgress({
    required double progress,
    double velocityRatio = 0.0,
    bool wasFlipped = false,
  }) {
    final projected = (progress + velocityRatio * 0.24).clamp(0.0, 1.0);
    return wasFlipped
        ? (projected <= 0.82 ? 0.0 : 1.0)
        : (projected >= 0.18 ? 1.0 : 0.0);
  }

  static bool shouldTriggerOpenViewer(
    double progress, {
    double velocityRatio = 0.0,
  }) => (progress + velocityRatio * 0.25) >= 0.42;

  static double flipTiltDegrees(double flipProgress) {
    final f = flipProgress.clamp(0.0, 1.0);
    if (f <= 0.001) return 0.0;
    if (f < 0.55) return (f / 0.55) * 26.0;
    return ((1.0 - f) / 0.45) * 26.0;
  }

  static PtiloImagePresentationStage stageFor({
    required double expandX,
    required double expandY,
    required double flipProgress,
    required bool isCompactScreen,
  }) {
    final dominant = isCompactScreen
        ? math.max(expandX, math.max(expandY, flipProgress))
        : math.max(expandY, flipProgress);
    final combined = math.max(expandY, math.max(flipProgress, expandX * 0.9));
    if (dominant >= 0.72) return PtiloImagePresentationStage.thumbnail;
    if (combined >= 0.48) return PtiloImagePresentationStage.dock;
    if (combined >= 0.14) return PtiloImagePresentationStage.peek;
    return PtiloImagePresentationStage.full;
  }
}
