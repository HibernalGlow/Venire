import 'dart:math' as math;

/// 1:1 移植自 Ptilo `DetailPresentationStyle` / `DetailSidebarSide` / `PtiloDetailLayout`。
enum DetailPresentationStyle {
  sidePanel,
  floatingCenter,
  domeSheet,
}

enum DetailSidebarSide {
  left,
  right,
}

enum PtiloDetailLayout {
  dockedLeft,
  dockedRight,
  floatingLeft,
  floatingRight,
  center,
  dome;

  bool get isDocked => this == dockedLeft || this == dockedRight;
  bool get isFloatingSide => this == floatingLeft || this == floatingRight;
  bool get isSidebar => isDocked || isFloatingSide;
}

PtiloDetailLayout resolveDetailLayout({
  required DetailPresentationStyle style,
  required DetailSidebarSide sidebarSide,
  required bool sidebarPinned,
  required bool isPhone,
}) {
  if (isPhone) return PtiloDetailLayout.center;
  return switch (style) {
    DetailPresentationStyle.sidePanel => switch (sidebarSide) {
      DetailSidebarSide.left =>
        sidebarPinned
            ? PtiloDetailLayout.dockedLeft
            : PtiloDetailLayout.floatingLeft,
      DetailSidebarSide.right =>
        sidebarPinned
            ? PtiloDetailLayout.dockedRight
            : PtiloDetailLayout.floatingRight,
    },
    DetailPresentationStyle.floatingCenter => PtiloDetailLayout.center,
    DetailPresentationStyle.domeSheet => PtiloDetailLayout.dome,
  };
}

/// 1:1 移植自 Ptilo `SpatialAdaptiveEngine.kt`。
enum ImagePresentationStage {
  full,
  peek,
  dock,
  thumbnail,
}

enum ResidualRegion {
  imageCore,
  horizontalResidual,
  verticalResidual,
  intersection,
}

enum SpatialAxisLock {
  none,
  horizontalX,
  verticalY,
  flipFold,
  openViewer,
}

enum SpatialBentoTopology {
  stackedBottom,
  flankingThreeColumn,
  leftHeroDualBento,
  leftHeroSingleBento,
}

final class SpatialRect {
  const SpatialRect({
    required this.left,
    required this.top,
    required this.width,
    required this.height,
  });

  static const zero = SpatialRect(left: 0, top: 0, width: 0, height: 0);

  final double left;
  final double top;
  final double width;
  final double height;

  double get right => left + width;
  double get bottom => top + height;
  double get centerX => left + width * 0.5;
  double get centerY => top + height * 0.5;

  SpatialRect copyWith({
    double? left,
    double? top,
    double? width,
    double? height,
  }) {
    return SpatialRect(
      left: left ?? this.left,
      top: top ?? this.top,
      width: width ?? this.width,
      height: height ?? this.height,
    );
  }
}

final class SpatialCanvasGeometry {
  const SpatialCanvasGeometry({
    required this.canvasWidth,
    required this.canvasHeight,
    required this.baseImageRect,
    required this.mediaRect,
    required this.sidePanelRect,
    required this.bottomPanelRect,
    required this.thumbnailDockAlpha,
    required this.mediaContentAlpha,
    required this.flipTiltDegrees,
    required this.stage,
    required this.isDualAxisActive,
    required this.showUnifiedCollapsePill,
    required this.thumbnailMergedIntoSidePanel,
    this.isSideFirstLayout = false,
    this.leftWingPanelRect = SpatialRect.zero,
    this.bentoTopology = SpatialBentoTopology.stackedBottom,
  });

  final double canvasWidth;
  final double canvasHeight;
  final SpatialRect baseImageRect;
  final SpatialRect mediaRect;
  final SpatialRect sidePanelRect;
  final SpatialRect bottomPanelRect;
  final double thumbnailDockAlpha;
  final double mediaContentAlpha;
  final double flipTiltDegrees;
  final ImagePresentationStage stage;
  final bool isDualAxisActive;
  final bool showUnifiedCollapsePill;
  final bool thumbnailMergedIntoSidePanel;
  final bool isSideFirstLayout;
  final SpatialRect leftWingPanelRect;
  final SpatialBentoTopology bentoTopology;
}

abstract final class SpatialAdaptiveEngine {
  static const double snapFull = 0.0;
  static const double snapPeek = 0.34;
  static const double snapDock = 0.68;
  static const double snapThumbnail = 1.0;

  static ResidualRegion hitTestResidualRegion({
    required double x,
    required double y,
    required double canvasWidth,
    required double bottomPanelTop,
    double horizontalInset = 12,
    double edgeTolerance = 16,
  }) {
    if (y >= bottomPanelTop - 4) return ResidualRegion.verticalResidual;
    final imgLeft = horizontalInset;
    final imgRight = (canvasWidth - horizontalInset).clamp(imgLeft, canvasWidth);
    if (y < bottomPanelTop - 4 && x >= imgLeft && x <= imgRight) {
      return ResidualRegion.imageCore;
    }
    final inHorizontalBand =
        x < imgLeft + edgeTolerance || x > imgRight - edgeTolerance;
    if (inHorizontalBand) return ResidualRegion.horizontalResidual;
    return ResidualRegion.imageCore;
  }

  /// 方向锁定决策（底栏以上下拉→3D翻折，底栏左滑→进阅读器，底栏右滑→作者推荐侧栏，图片横滑→让位轮播）。
  static SpatialAxisLock resolveDirectionLock({
    required ResidualRegion startRegion,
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
    if (absX < slop && absY < slop) return SpatialAxisLock.none;

    final aboveBottom =
        startedAboveBottomPanel ??
        (startRegion != ResidualRegion.verticalResidual);
    final horizontalDominant = absX > absY * 1.15;
    final verticalDominant = absY > absX * 1.15;

    if (aboveBottom &&
        verticalDominant &&
        dy > 0 &&
        expandY < 0.15 &&
        flipProgress < 0.95) {
      return SpatialAxisLock.flipFold;
    }
    if (verticalDominant && flipProgress > 0.12 && dy > 0 && !aboveBottom) {
      return SpatialAxisLock.flipFold;
    }
    if (verticalDominant && flipProgress > 0.12 && dy < 0 && aboveBottom) {
      return SpatialAxisLock.flipFold;
    }

    switch (startRegion) {
      case ResidualRegion.verticalResidual:
      case ResidualRegion.intersection:
        if (horizontalDominant && dx < 0 && expandX < 0.04) {
          return SpatialAxisLock.openViewer;
        }
        if (horizontalDominant && (dx > 0 || expandX >= 0.04)) {
          return SpatialAxisLock.horizontalX;
        }
        if (verticalDominant) return SpatialAxisLock.verticalY;
        return SpatialAxisLock.none;
      case ResidualRegion.horizontalResidual:
        if (horizontalDominant && (dx > 0 || expandX > 0.04)) {
          return SpatialAxisLock.horizontalX;
        }
        if (verticalDominant) return SpatialAxisLock.verticalY;
        return SpatialAxisLock.none;
      case ResidualRegion.imageCore:
        if (verticalDominant) return SpatialAxisLock.verticalY;
        return SpatialAxisLock.none;
    }
  }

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

  static ImagePresentationStage stageFor({
    required double expandX,
    required double expandY,
    required double flipProgress,
    required bool isCompactScreen,
  }) {
    final dominant = isCompactScreen
        ? math.max(expandX, math.max(expandY, flipProgress))
        : math.max(expandY, flipProgress);
    final combined = math.max(expandY, math.max(flipProgress, expandX * 0.9));
    if (dominant >= 0.72) return ImagePresentationStage.thumbnail;
    if (combined >= 0.48) return ImagePresentationStage.dock;
    if (combined >= 0.14) return ImagePresentationStage.peek;
    return ImagePresentationStage.full;
  }

  static SpatialRect computeBaseImageRect({
    required double canvasWidth,
    required double canvasHeight,
    required double imageAspectRatio,
    double inset = 8.0,
  }) {
    final safeW = math.max(canvasWidth - inset * 2.0, 1.0);
    final safeH = math.max(canvasHeight - inset * 2.0, 1.0);
    final ratio = imageAspectRatio.clamp(0.32, 2.5).toDouble();
    final canvasRatio = safeW / safeH;
    final double fitW;
    final double fitH;
    if (ratio > canvasRatio) {
      fitW = safeW;
      fitH = math.min(safeW / ratio, safeH);
    } else {
      fitH = safeH;
      fitW = math.min(safeH * ratio, safeW);
    }
    return SpatialRect(
      left: (canvasWidth - fitW) * 0.5,
      top: (canvasHeight - fitH) * 0.5,
      width: fitW,
      height: fitH,
    );
  }

  static SpatialCanvasGeometry computeLayout({
    required double canvasWidth,
    required double canvasHeight,
    required double imageAspectRatio,
    double expandX = 0.0,
    double expandY = 0.0,
    double flipProgress = 0.0,
    bool? isCompactScreen,
    bool isMultiPage = false,
    double thumbnailBarHeight = 66.0,
    double relatedFocusBoost = 0.0,
  }) {
    final safeW = math.max(canvasWidth, 1.0);
    final safeH = math.max(canvasHeight, 1.0);
    final compact = isCompactScreen ?? (canvasWidth < 600.0);
    final clampedX = expandX.clamp(0.0, 1.0).toDouble();
    final clampedY = expandY.clamp(0.0, 1.0).toDouble();
    final clampedFlip = flipProgress.clamp(0.0, 1.0).toDouble();
    final clampedBoost = relatedFocusBoost.clamp(0.0, 1.0).toDouble();
    final ratioClamped = imageAspectRatio.clamp(0.32, 2.5).toDouble();

    final defaultSideW = (safeW * 0.34)
        .clamp(math.min(340.0, safeW * 0.44), 440.0)
        .toDouble();

    final bool isSideFirstLayout;
    if (!compact && safeW >= 720.0) {
      final sideAvailableW = math.max(160.0, safeW - defaultSideW);
      final sideFit = computeBaseImageRect(
        canvasWidth: sideAvailableW,
        canvasHeight: safeH,
        imageAspectRatio: ratioClamped,
        inset: isMultiPage ? 8.0 : 12.0,
      );
      final stackedReserveH = math.max(240.0, safeH * 0.70);
      final stackedFit = computeBaseImageRect(
        canvasWidth: safeW,
        canvasHeight: stackedReserveH,
        imageAspectRatio: ratioClamped,
        inset: isMultiPage ? 0.0 : 6.0,
      );
      final sideArea = sideFit.width * sideFit.height;
      final stackedArea = stackedFit.width * stackedFit.height;
      isSideFirstLayout = sideArea >= stackedArea * 0.88;
    } else {
      isSideFirstLayout = false;
    }

    if (isSideFirstLayout) {
      final naturalFitH = math.max(160.0, safeH - 24.0);
      final naturalFitW = math.min(safeW, naturalFitH * ratioClamped);
      final rawResidualW = math.max(0.0, safeW - naturalFitW - 16.0);
      final collapseFactor = 1.0 - clampedX;

      // 方案 A：左右翼三栏便当
      if (!isMultiPage && safeW >= 960.0 && rawResidualW >= 540.0) {
        final targetWingW = (rawResidualW * 0.5).clamp(270.0, 380.0).toDouble();
        final narrowedLeftW = math.max(216.0, targetWingW * 0.74);
        final borrowedFromLeft = math.max(0.0, targetWingW - narrowedLeftW);
        final boostedRightW = math.min(
          targetWingW + borrowedFromLeft + safeW * 0.05,
          safeW * 0.42,
        );
        final leftW =
            _lerp(targetWingW, narrowedLeftW, clampedBoost) * collapseFactor;
        final rightW =
            _lerp(targetWingW, boostedRightW, clampedBoost) * collapseFactor;
        final centerAvailW = math.max(160.0, safeW - leftW - rightW);
        final centerFit = computeBaseImageRect(
          canvasWidth: centerAvailW,
          canvasHeight: safeH,
          imageAspectRatio: ratioClamped,
          inset: 12.0,
        );
        final mediaRect = centerFit.copyWith(left: leftW + centerFit.left);
        return SpatialCanvasGeometry(
          canvasWidth: safeW,
          canvasHeight: safeH,
          baseImageRect: mediaRect,
          mediaRect: mediaRect,
          sidePanelRect: SpatialRect(
            left: safeW - rightW,
            top: 0,
            width: rightW,
            height: safeH,
          ),
          bottomPanelRect: SpatialRect(
            left: leftW,
            top: safeH,
            width: centerAvailW,
            height: 0,
          ),
          thumbnailDockAlpha: 0,
          mediaContentAlpha: 1,
          flipTiltDegrees: 0,
          stage: ImagePresentationStage.full,
          isDualAxisActive: false,
          showUnifiedCollapsePill: false,
          thumbnailMergedIntoSidePanel: false,
          isSideFirstLayout: true,
          leftWingPanelRect: SpatialRect(
            left: 0,
            top: 0,
            width: leftW,
            height: safeH,
          ),
          bentoTopology: SpatialBentoTopology.flankingThreeColumn,
        );
      }

      // 方案 B 双栏：画作贴左 + 右侧无外框双栏便当
      final canDualRightBento =
          (!isMultiPage && safeW >= 960.0 && rawResidualW >= 460.0) ||
          (isMultiPage && safeW >= 1080.0);
      if (canDualRightBento) {
        final targetSideW = isMultiPage
            ? (safeW * 0.48).clamp(520.0, 640.0).toDouble()
            : math
                  .max(rawResidualW, 520.0)
                  .clamp(520.0, math.min(680.0, safeW * 0.58))
                  .toDouble();
        final boostedSideW = math.min(
          targetSideW + safeW * 0.08,
          math.min(760.0, safeW * 0.64),
        );
        final sideW =
            _lerp(targetSideW, boostedSideW, clampedBoost) * collapseFactor;
        final availableW = math.max(160.0, safeW - sideW);
        final baseFit = computeBaseImageRect(
          canvasWidth: availableW,
          canvasHeight: safeH,
          imageAspectRatio: ratioClamped,
          inset: isMultiPage ? 8.0 : 12.0,
        );
        final mediaRect = isMultiPage
            ? SpatialRect(
                left: 0,
                top: 8,
                width: availableW,
                height: math.max(160.0, safeH - 16.0),
              )
            : baseFit.copyWith(left: _lerp(12.0, baseFit.left, clampedX));
        return SpatialCanvasGeometry(
          canvasWidth: safeW,
          canvasHeight: safeH,
          baseImageRect: mediaRect,
          mediaRect: mediaRect,
          sidePanelRect: SpatialRect(
            left: safeW - sideW,
            top: 0,
            width: sideW,
            height: safeH,
          ),
          bottomPanelRect: SpatialRect(
            left: 0,
            top: safeH,
            width: availableW,
            height: 0,
          ),
          thumbnailDockAlpha: 0,
          mediaContentAlpha: 1,
          flipTiltDegrees: 0,
          stage: ImagePresentationStage.full,
          isDualAxisActive: false,
          showUnifiedCollapsePill: false,
          thumbnailMergedIntoSidePanel: false,
          isSideFirstLayout: true,
          bentoTopology: SpatialBentoTopology.leftHeroDualBento,
        );
      }

      // 方案 B 单栏：常规横图或较窄桌面窗口
      final boostedSingleSideW = math.min(
        defaultSideW * 1.28,
        math.min(540.0, safeW * 0.48),
      );
      final sideW =
          _lerp(defaultSideW, boostedSingleSideW, clampedBoost) *
          collapseFactor;
      final availableW = math.max(160.0, safeW - sideW);
      final baseFit = computeBaseImageRect(
        canvasWidth: availableW,
        canvasHeight: safeH,
        imageAspectRatio: ratioClamped,
        inset: isMultiPage ? 8.0 : 12.0,
      );
      final mediaRect = isMultiPage
          ? SpatialRect(
              left: 0,
              top: 8,
              width: availableW,
              height: math.max(160.0, safeH - 16.0),
            )
          : baseFit;
      return SpatialCanvasGeometry(
        canvasWidth: safeW,
        canvasHeight: safeH,
        baseImageRect: mediaRect,
        mediaRect: mediaRect,
        sidePanelRect: SpatialRect(
          left: safeW - sideW,
          top: 0,
          width: sideW,
          height: safeH,
        ),
        bottomPanelRect: SpatialRect(
          left: 0,
          top: safeH,
          width: availableW,
          height: 0,
        ),
        thumbnailDockAlpha: 0,
        mediaContentAlpha: 1,
        flipTiltDegrees: 0,
        stage: ImagePresentationStage.full,
        isDualAxisActive: false,
        showUnifiedCollapsePill: false,
        thumbnailMergedIntoSidePanel: false,
        isSideFirstLayout: true,
        bentoTopology: SpatialBentoTopology.leftHeroSingleBento,
      );
    }

    // 堆叠底栏模式（超宽横图 / 侧栏 / 移动端）
    final effectiveX = clampedX;
    final effectiveY = math.max(clampedY, clampedFlip);
    final baseInset = isMultiPage ? 0.0 : 6.0;
    final naturalFullWidthH =
        (math.max(1.0, safeW - baseInset * 2.0) / ratioClamped) +
        baseInset * 2.0;
    final maxTopReserve = compact
        ? math.max(240.0, safeH - 132.0)
        : math.max(safeH * 0.56, safeH - 180.0);
    final minTopReserve = math.min(compact ? 220.0 : 240.0, maxTopReserve);
    final baseTopReserve =
        naturalFullWidthH.clamp(minTopReserve, maxTopReserve).toDouble();
    final baseFit = computeBaseImageRect(
      canvasWidth: safeW,
      canvasHeight: baseTopReserve,
      imageAspectRatio: ratioClamped,
      inset: baseInset,
    );
    final initialMediaH = isMultiPage
        ? math.min(
            baseTopReserve,
            (safeW * 0.80 / ratioClamped.clamp(0.45, 2.2))
                .clamp(math.min(220.0, baseTopReserve), baseTopReserve)
                .toDouble(),
          )
        : baseFit.height;
    final baseImageRect = isMultiPage
        ? SpatialRect(left: 0, top: 0, width: safeW, height: initialMediaH)
        : SpatialRect(
            left: baseFit.left,
            top: 4,
            width: baseFit.width,
            height: baseFit.height,
          );

    final minInitialBottomH = math.max(116.0, safeH - baseImageRect.bottom - 4.0);
    final maxSideW = compact
        ? safeW
        : (safeW * 0.42).clamp(math.min(300.0, safeW * 0.48), 440.0).toDouble();
    final sideW = maxSideW * effectiveX;

    final maxBottomH = math.max(safeH * 0.65, safeH - thumbnailBarHeight - 8.0);
    final bottomH = _lerp(minInitialBottomH, maxBottomH, effectiveY);

    final dominantCollapse = compact
        ? math.max(clampedX, math.max(clampedY, clampedFlip))
        : math.max(clampedY, clampedFlip);
    final thumbBlend =
        ((dominantCollapse - 0.56) / 0.32).clamp(0.0, 1.0).toDouble();
    final thumbnailMergedIntoSidePanel =
        compact && clampedX > math.max(clampedY, clampedFlip) && clampedX > 0.28;

    final availableW = math.max(72.0, safeW - sideW);
    final availableH = math.max(thumbnailBarHeight, safeH - bottomH);

    final dockedFit = isMultiPage
        ? SpatialRect(
            left: sideW,
            top: 4,
            width: availableW,
            height: math.max(120.0, availableH - 8.0),
          )
        : computeBaseImageRect(
            canvasWidth: availableW,
            canvasHeight: availableH,
            imageAspectRatio: imageAspectRatio,
            inset: _lerp(6.0, 4.0, math.max(effectiveX, effectiveY)),
          ).copyWith(
            left:
                sideW +
                computeBaseImageRect(
                  canvasWidth: availableW,
                  canvasHeight: availableH,
                  imageAspectRatio: imageAspectRatio,
                  inset: _lerp(6.0, 4.0, math.max(effectiveX, effectiveY)),
                ).left,
            top: 4,
          );

    final thumbRect = thumbnailMergedIntoSidePanel
        ? SpatialRect(
            left: 14,
            top: 48,
            width: math.max(64.0, sideW - 28.0),
            height: thumbnailBarHeight - 8.0,
          )
        : SpatialRect(
            left: compact ? 12.0 : sideW + 12.0,
            top: 6,
            width: math.max(64.0, (compact ? safeW : availableW) - 24.0),
            height: thumbnailBarHeight - 8.0,
          );

    final mediaRect = SpatialRect(
      left: _lerp(dockedFit.left, thumbRect.left, thumbBlend),
      top: _lerp(dockedFit.top, thumbRect.top, thumbBlend),
      width: _lerp(dockedFit.width, thumbRect.width, thumbBlend),
      height: _lerp(dockedFit.height, thumbRect.height, thumbBlend),
    );

    final bottomPanelW = (!compact && clampedX > 0.05)
        ? math.max(safeW - sideW, safeW * 0.48)
        : math.max(safeW - sideW, 0.0);

    final flipTilt = clampedFlip <= 0.001
        ? 0.0
        : clampedFlip < 0.55
        ? (clampedFlip / 0.55) * 26.0
        : ((1.0 - clampedFlip) / 0.45) * 26.0;

    final combinedDominant =
        math.max(clampedY, math.max(clampedFlip, clampedX * 0.9));
    final stage = dominantCollapse >= 0.72
        ? ImagePresentationStage.thumbnail
        : combinedDominant >= 0.48
        ? ImagePresentationStage.dock
        : combinedDominant >= 0.14
        ? ImagePresentationStage.peek
        : ImagePresentationStage.full;

    return SpatialCanvasGeometry(
      canvasWidth: safeW,
      canvasHeight: safeH,
      baseImageRect: baseImageRect,
      mediaRect: mediaRect,
      sidePanelRect: SpatialRect(left: 0, top: 0, width: sideW, height: safeH),
      bottomPanelRect: SpatialRect(
        left: sideW,
        top: safeH - bottomH,
        width: bottomPanelW,
        height: bottomH,
      ),
      thumbnailDockAlpha: thumbBlend,
      mediaContentAlpha: (1.0 - thumbBlend * 1.15).clamp(0.0, 1.0).toDouble(),
      flipTiltDegrees: flipTilt,
      stage: stage,
      isDualAxisActive:
          !compact && clampedX > 0.15 && (clampedY > 0.15 || clampedFlip > 0.15),
      showUnifiedCollapsePill:
          clampedX > 0.12 || clampedY > 0.12 || clampedFlip > 0.12,
      thumbnailMergedIntoSidePanel: thumbnailMergedIntoSidePanel,
      bentoTopology: SpatialBentoTopology.stackedBottom,
    );
  }

  /// 滚动意图弹性借空间滞回判定（1:1 移植自 CMP `SpatialAdaptiveEngine.resolveScrollBorrowTarget`）。
  static bool resolveScrollBorrowTarget({
    required double scrollPx,
    required bool currentlyBoosted,
    double enterThresholdPx = 48.0,
    double exitThresholdPx = 12.0,
  }) {
    if (!currentlyBoosted && scrollPx >= enterThresholdPx) return true;
    if (currentlyBoosted && scrollPx <= exitThresholdPx) return false;
    return currentlyBoosted;
  }

  static double _lerp(double a, double b, double t) => a + (b - a) * t;
}
