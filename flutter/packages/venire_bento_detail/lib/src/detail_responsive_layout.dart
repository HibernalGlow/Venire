import 'dart:math' as math;

// 1:1 移植自 Ptilo `PtiloDetailResponsiveLayout.kt`（纯 Dart 数学，零 Flutter 依赖）。

enum DetailResponsiveMode {
  /// 左侧大画布 + 右侧紧凑元信息栏
  splitHorizontal,

  /// 上方全宽大画布 + 下方响应式元信息区
  stackedHero,
}

final class DetailResponsivePlan {
  const DetailResponsivePlan({
    required this.mode,
    required this.sideMetaWidthDp,
    required this.stackedMediaMaxHeightDp,
    required this.stackedTwoColumnMeta,
    required this.carouselHeightDp,
  });

  final DetailResponsiveMode mode;
  final double sideMetaWidthDp;
  final double stackedMediaMaxHeightDp;
  final bool stackedTwoColumnMeta;
  final double carouselHeightDp;
}

final class MainMediaSafeBounds {
  const MainMediaSafeBounds({
    required this.minHeightDp,
    required this.maxHeightDp,
    required this.minWidthRatio,
  });

  final double minHeightDp;
  final double maxHeightDp;
  final double minWidthRatio;
}

MainMediaSafeBounds computeMainMediaSafeBounds({
  required double availableWidthDp,
  required double availableHeightDp,
  required double imageAspectRatio,
}) {
  final safeW = math.max(240.0, availableWidthDp);
  final safeH = math.max(240.0, availableHeightDp);
  final ratio = imageAspectRatio.clamp(0.36, 2.5).toDouble();
  final naturalFullWidthHeight = safeW / ratio;
  final proportionalMinH = (safeH * 0.42).clamp(180.0, 340.0).toDouble();
  final minHeight = math.min(
    safeH * 0.65,
    math.min(proportionalMinH, math.max(160.0, naturalFullWidthHeight * 1.15)),
  );
  final maxHeight = math.max(minHeight, safeH * 0.72);
  final minWidthRatio = ratio >= 0.9 ? 0.56 : 0.48;
  return MainMediaSafeBounds(
    minHeightDp: minHeight,
    maxHeightDp: maxHeight,
    minWidthRatio: minWidthRatio,
  );
}

/// 侧栏详情页「B+C 融合模块化零滚动」拓扑类型。
enum SidebarTopology {
  lSplitTop,
  multiSpreadTop,
  fullTopStack,
  dualRail,
}

final class SidebarSolverResult {
  const SidebarSolverResult({
    required this.topology,
    required this.mediaSlotWidthDp,
    required this.mediaSlotHeightDp,
    required this.renderedImageWidthDp,
    required this.renderedImageHeightDp,
    required this.fillEfficiency,
    required this.areaNorm,
    required this.pagesVisible,
    required this.score,
  });

  final SidebarTopology topology;
  final double mediaSlotWidthDp;
  final double mediaSlotHeightDp;
  final double renderedImageWidthDp;
  final double renderedImageHeightDp;
  final double fillEfficiency;
  final double areaNorm;
  final int pagesVisible;
  final double score;
}

double fittedImageArea(double boxW, double boxH, double aspectRatio) {
  if (boxW <= 0 || boxH <= 0 || aspectRatio <= 0) return 0;
  final renderedW = math.min(boxW, boxH * aspectRatio);
  final renderedH = renderedW / aspectRatio;
  return renderedW * renderedH;
}

DetailResponsivePlan computeDetailResponsivePlan({
  required double availableWidthDp,
  required double availableHeightDp,
  required double imageAspectRatio,
  required bool isPhone,
  required bool isMultiPage,
}) {
  final safeW = math.max(240.0, availableWidthDp);
  final safeH = math.max(320.0, availableHeightDp);
  final ratio = imageAspectRatio.clamp(0.4, 2.4).toDouble();
  final safeBounds = computeMainMediaSafeBounds(
    availableWidthDp: safeW,
    availableHeightDp: safeH,
    imageAspectRatio: ratio,
  );

  final double sideMetaWidth;
  if (safeW >= 1100) {
    sideMetaWidth = (safeW * 0.27).clamp(320.0, 380.0).toDouble();
  } else if (safeW >= 820) {
    sideMetaWidth = (safeW * 0.31).clamp(300.0, 350.0).toDouble();
  } else {
    sideMetaWidth = (safeW * 0.36).clamp(270.0, 310.0).toDouble();
  }

  const splitGap = 12.0;
  final splitMediaW = math.max(0.0, safeW - sideMetaWidth - splitGap);
  final splitArea = fittedImageArea(splitMediaW, safeH, ratio);

  final double stackedMaxHeight;
  if (isPhone) {
    stackedMaxHeight = (safeH * 0.72)
        .clamp(math.max(280.0, safeBounds.minHeightDp), 620.0)
        .toDouble();
  } else if (safeW >= 680) {
    stackedMaxHeight = (safeH * 0.76)
        .clamp(math.max(340.0, safeBounds.minHeightDp), 760.0)
        .toDouble();
  } else {
    stackedMaxHeight = (safeH * 0.70)
        .clamp(math.max(280.0, safeBounds.minHeightDp), 600.0)
        .toDouble();
  }
  final stackedArea = fittedImageArea(safeW, stackedMaxHeight, ratio);

  final carouselHeight = isPhone
      ? (safeH * 0.56)
            .clamp(math.max(260.0, safeBounds.minHeightDp), 440.0)
            .toDouble()
      : (safeH * 0.64)
            .clamp(math.max(320.0, safeBounds.minHeightDp), 580.0)
            .toDouble();

  final canSplit = !isPhone && safeW >= 640;
  final chooseSplit =
      canSplit &&
      ((isMultiPage && safeW >= 780 && ratio <= 1.35) ||
          splitArea >= stackedArea * 0.90);

  return DetailResponsivePlan(
    mode: chooseSplit
        ? DetailResponsiveMode.splitHorizontal
        : DetailResponsiveMode.stackedHero,
    sideMetaWidthDp: sideMetaWidth,
    stackedMediaMaxHeightDp: stackedMaxHeight,
    stackedTwoColumnMeta: !isPhone && safeW >= 680,
    carouselHeightDp: carouselHeight,
  );
}

/// 侧栏详情页「无黑边最大面积约束求解器」（Constrained Guillotine Packing）。
SidebarSolverResult solveZeroScrollSidebarLayout({
  required double availableWidthDp,
  required double availableHeightDp,
  required double imageAspectRatio,
  required int pageCount,
  bool hasTags = true,
  bool hasRelated = true,
  double? userTopHeightRatio,
  bool preferMultiSpread = true,
}) {
  final innerW = math.max(300.0, availableWidthDp);
  final innerH = math.max(400.0, availableHeightDp);
  final r = imageAspectRatio.clamp(0.36, 2.5).toDouble();
  const gap = 8.0;
  final safeBounds = computeMainMediaSafeBounds(
    availableWidthDp: innerW,
    availableHeightDp: innerH,
    imageAspectRatio: r,
  );

  final tagsBudget = hasTags ? 56.0 : 0.0;
  final relatedBudget = hasRelated ? 88.0 : 0.0;
  const minCommentsBudget = 52.0;
  const dividerBudget = 14.0;
  final lowerMinBase =
      tagsBudget + relatedBudget + minCommentsBudget + dividerBudget + 18.0;
  const compactMetaBudget = 96.0;

  final candidates = <SidebarSolverResult>[];

  // 1. L_SPLIT_TOP
  {
    const minMetaW = 156.0;
    final maxMediaW = math.max(100.0, innerW - minMetaW - gap);
    final minMediaW = math.min(maxMediaW, math.max(124.0, innerW * 0.34));
    final maxTopH = math.min(
      safeBounds.maxHeightDp,
      math.max(safeBounds.minHeightDp, innerH - lowerMinBase),
    );
    final targetTopH = userTopHeightRatio != null
        ? (innerH * userTopHeightRatio)
              .clamp(safeBounds.minHeightDp * 0.85, maxTopH)
              .toDouble()
        : (innerH * 0.50).clamp(safeBounds.minHeightDp, maxTopH).toDouble();

    final idealW = targetTopH * r;
    final slotW = idealW.clamp(minMediaW, maxMediaW).toDouble();
    final slotH = math.max(
      math.min(targetTopH, safeBounds.minHeightDp * 0.85),
      math.min(targetTopH, slotW / r),
    );
    final dispW = math.min(slotW, slotH * r);
    final dispH = dispW / r;
    final fillEfficiency = ((dispW * dispH) / (slotW * slotH))
        .clamp(0.0, 1.0)
        .toDouble();
    final areaNorm = (dispW * dispH) / (innerW * innerH);
    final metaW = innerW - slotW - gap;
    final feasible = metaW >= minMetaW && r <= 1.25;
    final score = feasible
        ? areaNorm * 1.65 + fillEfficiency * 0.55 + (r < 0.90 ? 0.20 : 0.0)
        : -1.0;

    candidates.add(
      SidebarSolverResult(
        topology: SidebarTopology.lSplitTop,
        mediaSlotWidthDp: slotW,
        mediaSlotHeightDp: slotH,
        renderedImageWidthDp: dispW,
        renderedImageHeightDp: dispH,
        fillEfficiency: fillEfficiency,
        areaNorm: areaNorm,
        pagesVisible: 1,
        score: score,
      ),
    );
  }

  // 2. MULTI_SPREAD_TOP
  {
    final allowSpread = preferMultiSpread && pageCount >= 2 && r < 1.05;
    const spreadGap = 5.0;
    final effectiveR = 2.0 * r;
    final maxTopH = math.min(
      safeBounds.maxHeightDp,
      math.max(
        safeBounds.minHeightDp,
        innerH - lowerMinBase - compactMetaBudget,
      ),
    );
    final exactFullH = (innerW - spreadGap) / effectiveR;
    final minSpreadH = math.min(145.0, maxTopH);
    final slotH = userTopHeightRatio != null
        ? (innerH * userTopHeightRatio).clamp(minSpreadH, maxTopH).toDouble()
        : exactFullH.clamp(minSpreadH, maxTopH).toDouble();
    final slotW = innerW;
    final tileMaxW = (slotW - spreadGap) / 2.0;
    final dispTileW = math.min(tileMaxW, slotH * r);
    final dispTileH = dispTileW / r;
    final totalImgArea = 2.0 * dispTileW * dispTileH;
    final fillEfficiency = (totalImgArea / (slotW * slotH))
        .clamp(0.0, 1.0)
        .toDouble();
    final areaNorm = totalImgArea / (innerW * innerH);
    final feasible = allowSpread && slotH >= 145.0;
    final score = feasible
        ? areaNorm * 1.65 + fillEfficiency * 0.60 + 0.16
        : -1.0;

    candidates.add(
      SidebarSolverResult(
        topology: SidebarTopology.multiSpreadTop,
        mediaSlotWidthDp: slotW,
        mediaSlotHeightDp: slotH,
        renderedImageWidthDp: dispTileW * 2.0,
        renderedImageHeightDp: dispTileH,
        fillEfficiency: fillEfficiency,
        areaNorm: areaNorm,
        pagesVisible: 2,
        score: score,
      ),
    );
  }

  // 3. FULL_TOP_STACK
  {
    final maxTopH = math.min(
      safeBounds.maxHeightDp,
      math.max(
        safeBounds.minHeightDp,
        innerH - lowerMinBase - compactMetaBudget,
      ),
    );
    final exactH = innerW / r;
    final minTopH = math.min(
      safeBounds.minHeightDp,
      math.min(exactH, maxTopH),
    );
    final slotH = userTopHeightRatio != null
        ? (innerH * userTopHeightRatio).clamp(minTopH, maxTopH).toDouble()
        : exactH.clamp(minTopH, maxTopH).toDouble();
    final slotW = innerW;
    final dispW = math.min(slotW, slotH * r);
    final dispH = dispW / r;
    final fillEfficiency = ((dispW * dispH) / (slotW * slotH))
        .clamp(0.0, 1.0)
        .toDouble();
    final areaNorm = (dispW * dispH) / (innerW * innerH);
    final score =
        areaNorm * 1.65 + fillEfficiency * 0.55 + (r >= 1.15 ? 0.15 : 0.0);

    candidates.add(
      SidebarSolverResult(
        topology: SidebarTopology.fullTopStack,
        mediaSlotWidthDp: slotW,
        mediaSlotHeightDp: slotH,
        renderedImageWidthDp: dispW,
        renderedImageHeightDp: dispH,
        fillEfficiency: fillEfficiency,
        areaNorm: areaNorm,
        pagesVisible: 1,
        score: score,
      ),
    );
  }

  // 4. DUAL_RAIL
  {
    final feasible = innerW >= 500.0;
    const rightMinW = 216.0;
    final maxLeftW = math.max(200.0, innerW - rightMinW - gap);
    final availMediaH = math.max(
      safeBounds.minHeightDp,
      innerH - (hasRelated ? 96.0 : 0.0),
    );
    final idealLeftW = availMediaH * r;
    final minLeftW = math.min(maxLeftW, innerW * safeBounds.minWidthRatio);
    final leftW = idealLeftW.clamp(minLeftW, maxLeftW).toDouble();
    final slotH = math.min(availMediaH, leftW / r);
    final dispW = math.min(leftW, slotH * r);
    final dispH = dispW / r;
    final fillEfficiency = ((dispW * dispH) / (leftW * slotH))
        .clamp(0.0, 1.0)
        .toDouble();
    final areaNorm = (dispW * dispH) / (innerW * innerH);
    final score = feasible
        ? areaNorm * 1.65 + fillEfficiency * 0.55 + 0.08
        : -1.0;

    candidates.add(
      SidebarSolverResult(
        topology: SidebarTopology.dualRail,
        mediaSlotWidthDp: leftW,
        mediaSlotHeightDp: slotH,
        renderedImageWidthDp: dispW,
        renderedImageHeightDp: dispH,
        fillEfficiency: fillEfficiency,
        areaNorm: areaNorm,
        pagesVisible: 1,
        score: score,
      ),
    );
  }

  return candidates.reduce((a, b) => a.score >= b.score ? a : b);
}

/// 相关作品聚焦时的弹性借宽滞回判定（1:1 移植自 Ptilo `SpatialAdaptiveEngine.resolveScrollBorrowTarget` / `364b74f8c`）：
/// 借宽后右侧信息栏变宽、文本与卡片换行减少，会反过来缩短列表总高度并改变当前滚动偏移；
/// 若仅使用单一阈值，临界点会形成“借宽 -> 列表变短 -> 退出借宽 -> 列表变长”的高频闪烁循环，
/// 因此必须用独立的进入阈值 [enterThresholdPx] 与退出阈值 [exitThresholdPx] 形成滞回区间锁定状态。
bool resolveScrollBorrowTarget({
  required double scrollPx,
  required bool currentlyBoosted,
  required double enterThresholdPx,
  required double exitThresholdPx,
}) {
  if (!currentlyBoosted && scrollPx >= enterThresholdPx) return true;
  if (currentlyBoosted && scrollPx <= exitThresholdPx) return false;
  return currentlyBoosted;
}

