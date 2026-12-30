// 1:1 移植自 Flutter 真源：
// - flutter/packages/venire_bento_detail/lib/src/detail_responsive_layout.dart
// - flutter/packages/venire_bento_detail/lib/src/spatial_adaptive_engine.dart
// 纯 TypeScript 数学求解器，零平台/UI 依赖。

function clamp(v: number, min: number, max: number): number { return v < min ? min : v > max ? max : v; }
function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }

export enum DetailResponsiveMode { splitHorizontal = 'splitHorizontal', stackedHero = 'stackedHero' }

export class DetailResponsivePlan {
  readonly mode: DetailResponsiveMode;
  readonly sideMetaWidthDp: number;
  readonly stackedMediaMaxHeightDp: number;
  readonly stackedTwoColumnMeta: boolean;
  readonly carouselHeightDp: number;
  constructor(p: {
    mode: DetailResponsiveMode; sideMetaWidthDp: number; stackedMediaMaxHeightDp: number;
    stackedTwoColumnMeta: boolean; carouselHeightDp: number;
  }) {
    this.mode = p.mode; this.sideMetaWidthDp = p.sideMetaWidthDp;
    this.stackedMediaMaxHeightDp = p.stackedMediaMaxHeightDp;
    this.stackedTwoColumnMeta = p.stackedTwoColumnMeta; this.carouselHeightDp = p.carouselHeightDp;
  }
}

export class MainMediaSafeBounds {
  readonly minHeightDp: number;
  readonly maxHeightDp: number;
  readonly minWidthRatio: number;
  constructor(p: { minHeightDp: number; maxHeightDp: number; minWidthRatio: number }) {
    this.minHeightDp = p.minHeightDp; this.maxHeightDp = p.maxHeightDp; this.minWidthRatio = p.minWidthRatio;
  }
}

export function computeMainMediaSafeBounds(p: {
  availableWidthDp: number; availableHeightDp: number; imageAspectRatio: number;
}): MainMediaSafeBounds {
  const safeW = Math.max(240.0, p.availableWidthDp);
  const safeH = Math.max(240.0, p.availableHeightDp);
  const ratio = clamp(p.imageAspectRatio, 0.36, 2.5);
  const naturalFullWidthHeight = safeW / ratio;
  const proportionalMinH = clamp(safeH * 0.42, 180.0, 340.0);
  const minHeight = Math.min(safeH * 0.65, Math.min(proportionalMinH, Math.max(160.0, naturalFullWidthHeight * 1.15)));
  const maxHeight = Math.max(minHeight, safeH * 0.72);
  return new MainMediaSafeBounds({ minHeightDp: minHeight, maxHeightDp: maxHeight, minWidthRatio: ratio >= 0.9 ? 0.56 : 0.48 });
}

/** 侧栏详情页「B+C 融合模块化零滚动」拓扑类型。 */
export enum SidebarTopology {
  lSplitTop = 'lSplitTop', multiSpreadTop = 'multiSpreadTop', fullTopStack = 'fullTopStack', dualRail = 'dualRail',
}

export class SidebarSolverResult {
  readonly topology: SidebarTopology;
  readonly mediaSlotWidthDp: number;
  readonly mediaSlotHeightDp: number;
  readonly renderedImageWidthDp: number;
  readonly renderedImageHeightDp: number;
  readonly fillEfficiency: number;
  readonly areaNorm: number;
  readonly pagesVisible: number;
  readonly score: number;
  constructor(p: {
    topology: SidebarTopology; mediaSlotWidthDp: number; mediaSlotHeightDp: number;
    renderedImageWidthDp: number; renderedImageHeightDp: number; fillEfficiency: number;
    areaNorm: number; pagesVisible: number; score: number;
  }) {
    this.topology = p.topology; this.mediaSlotWidthDp = p.mediaSlotWidthDp; this.mediaSlotHeightDp = p.mediaSlotHeightDp;
    this.renderedImageWidthDp = p.renderedImageWidthDp; this.renderedImageHeightDp = p.renderedImageHeightDp;
    this.fillEfficiency = p.fillEfficiency; this.areaNorm = p.areaNorm; this.pagesVisible = p.pagesVisible; this.score = p.score;
  }
}

export function fittedImageArea(boxW: number, boxH: number, aspectRatio: number): number {
  if (boxW <= 0 || boxH <= 0 || aspectRatio <= 0) return 0;
  const renderedW = Math.min(boxW, boxH * aspectRatio);
  return renderedW * (renderedW / aspectRatio);
}

export function computeDetailResponsivePlan(p: {
  availableWidthDp: number; availableHeightDp: number; imageAspectRatio: number; isPhone: boolean; isMultiPage: boolean;
}): DetailResponsivePlan {
  const safeW = Math.max(240.0, p.availableWidthDp);
  const safeH = Math.max(320.0, p.availableHeightDp);
  const ratio = clamp(p.imageAspectRatio, 0.4, 2.4);
  const safeBounds = computeMainMediaSafeBounds({ availableWidthDp: safeW, availableHeightDp: safeH, imageAspectRatio: ratio });

  const sideMetaWidth = safeW >= 1100
    ? clamp(safeW * 0.27, 320.0, 380.0)
    : safeW >= 820 ? clamp(safeW * 0.31, 300.0, 350.0) : clamp(safeW * 0.36, 270.0, 310.0);
  const splitArea = fittedImageArea(Math.max(0.0, safeW - sideMetaWidth - 12.0), safeH, ratio);
  const stackedMaxHeight = p.isPhone
    ? clamp(safeH * 0.72, Math.max(280.0, safeBounds.minHeightDp), 620.0)
    : safeW >= 680
      ? clamp(safeH * 0.76, Math.max(340.0, safeBounds.minHeightDp), 760.0)
      : clamp(safeH * 0.70, Math.max(280.0, safeBounds.minHeightDp), 600.0);
  const stackedArea = fittedImageArea(safeW, stackedMaxHeight, ratio);
  const carouselHeight = p.isPhone
    ? clamp(safeH * 0.56, Math.max(260.0, safeBounds.minHeightDp), 440.0)
    : clamp(safeH * 0.64, Math.max(320.0, safeBounds.minHeightDp), 580.0);
  const chooseSplit = !p.isPhone && safeW >= 640
    && ((p.isMultiPage && safeW >= 780 && ratio <= 1.35) || splitArea >= stackedArea * 0.90);

  return new DetailResponsivePlan({
    mode: chooseSplit ? DetailResponsiveMode.splitHorizontal : DetailResponsiveMode.stackedHero,
    sideMetaWidthDp: sideMetaWidth, stackedMediaMaxHeightDp: stackedMaxHeight,
    stackedTwoColumnMeta: !p.isPhone && safeW >= 680, carouselHeightDp: carouselHeight,
  });
}

/** 侧栏详情页「无黑边最大面积约束求解器」（Constrained Guillotine Packing）。 */
export function solveZeroScrollSidebarLayout(p: {
  availableWidthDp: number; availableHeightDp: number; imageAspectRatio: number; pageCount: number;
  hasTags?: boolean; hasRelated?: boolean; userTopHeightRatio?: number | null; preferMultiSpread?: boolean;
}): SidebarSolverResult {
  const hasTags = p.hasTags ?? true;
  const hasRelated = p.hasRelated ?? true;
  const userTopHeightRatio = p.userTopHeightRatio ?? null;
  const preferMultiSpread = p.preferMultiSpread ?? true;
  const innerW = Math.max(300.0, p.availableWidthDp);
  const innerH = Math.max(400.0, p.availableHeightDp);
  const r = clamp(p.imageAspectRatio, 0.36, 2.5);
  const gap = 8.0;
  const safeBounds = computeMainMediaSafeBounds({ availableWidthDp: innerW, availableHeightDp: innerH, imageAspectRatio: r });
  const lowerMinBase = (hasTags ? 56.0 : 0.0) + (hasRelated ? 88.0 : 0.0) + 52.0 + 14.0 + 18.0;
  const compactMetaBudget = 96.0;
  const candidates: SidebarSolverResult[] = [];

  // 1. L_SPLIT_TOP
  {
    const minMetaW = 156.0;
    const maxMediaW = Math.max(100.0, innerW - minMetaW - gap);
    const minMediaW = Math.min(maxMediaW, Math.max(124.0, innerW * 0.34));
    const maxTopH = Math.min(safeBounds.maxHeightDp, Math.max(safeBounds.minHeightDp, innerH - lowerMinBase));
    const targetTopH = userTopHeightRatio !== null
      ? clamp(innerH * userTopHeightRatio, safeBounds.minHeightDp * 0.85, maxTopH)
      : clamp(innerH * 0.50, safeBounds.minHeightDp, maxTopH);
    const slotW = clamp(targetTopH * r, minMediaW, maxMediaW);
    const slotH = Math.max(Math.min(targetTopH, safeBounds.minHeightDp * 0.85), Math.min(targetTopH, slotW / r));
    const dispW = Math.min(slotW, slotH * r);
    const dispH = dispW / r;
    const fillEfficiency = clamp((dispW * dispH) / (slotW * slotH), 0.0, 1.0);
    const areaNorm = (dispW * dispH) / (innerW * innerH);
    const score = (innerW - slotW - gap >= minMetaW && r <= 1.25)
      ? areaNorm * 1.65 + fillEfficiency * 0.55 + (r < 0.90 ? 0.20 : 0.0) : -1.0;
    candidates.push(new SidebarSolverResult({
      topology: SidebarTopology.lSplitTop, mediaSlotWidthDp: slotW, mediaSlotHeightDp: slotH,
      renderedImageWidthDp: dispW, renderedImageHeightDp: dispH, fillEfficiency, areaNorm, pagesVisible: 1, score,
    }));
  }
  // 2. MULTI_SPREAD_TOP
  {
    const allowSpread = preferMultiSpread && p.pageCount >= 2 && r < 1.05;
    const spreadGap = 5.0;
    const maxTopH = Math.min(safeBounds.maxHeightDp, Math.max(safeBounds.minHeightDp, innerH - lowerMinBase - compactMetaBudget));
    const minSpreadH = Math.min(145.0, maxTopH);
    const slotH = userTopHeightRatio !== null
      ? clamp(innerH * userTopHeightRatio, minSpreadH, maxTopH)
      : clamp((innerW - spreadGap) / (2.0 * r), minSpreadH, maxTopH);
    const dispTileW = Math.min((innerW - spreadGap) / 2.0, slotH * r);
    const dispTileH = dispTileW / r;
    const totalImgArea = 2.0 * dispTileW * dispTileH;
    const fillEfficiency = clamp(totalImgArea / (innerW * slotH), 0.0, 1.0);
    const areaNorm = totalImgArea / (innerW * innerH);
    const score = allowSpread && slotH >= 145.0 ? areaNorm * 1.65 + fillEfficiency * 0.60 + 0.16 : -1.0;
    candidates.push(new SidebarSolverResult({
      topology: SidebarTopology.multiSpreadTop, mediaSlotWidthDp: innerW, mediaSlotHeightDp: slotH,
      renderedImageWidthDp: dispTileW * 2.0, renderedImageHeightDp: dispTileH, fillEfficiency, areaNorm, pagesVisible: 2, score,
    }));
  }
  // 3. FULL_TOP_STACK
  {
    const maxTopH = Math.min(safeBounds.maxHeightDp, Math.max(safeBounds.minHeightDp, innerH - lowerMinBase - compactMetaBudget));
    const exactH = innerW / r;
    const minTopH = Math.min(safeBounds.minHeightDp, Math.min(exactH, maxTopH));
    const slotH = userTopHeightRatio !== null
      ? clamp(innerH * userTopHeightRatio, minTopH, maxTopH)
      : clamp(exactH, minTopH, maxTopH);
    const dispW = Math.min(innerW, slotH * r);
    const dispH = dispW / r;
    const fillEfficiency = clamp((dispW * dispH) / (innerW * slotH), 0.0, 1.0);
    const areaNorm = (dispW * dispH) / (innerW * innerH);
    candidates.push(new SidebarSolverResult({
      topology: SidebarTopology.fullTopStack, mediaSlotWidthDp: innerW, mediaSlotHeightDp: slotH,
      renderedImageWidthDp: dispW, renderedImageHeightDp: dispH, fillEfficiency, areaNorm, pagesVisible: 1,
      score: areaNorm * 1.65 + fillEfficiency * 0.55 + (r >= 1.15 ? 0.15 : 0.0),
    }));
  }
  // 4. DUAL_RAIL
  {
    const feasible = innerW >= 500.0;
    const maxLeftW = Math.max(200.0, innerW - 216.0 - gap);
    const availMediaH = Math.max(safeBounds.minHeightDp, innerH - (hasRelated ? 96.0 : 0.0));
    const leftW = clamp(availMediaH * r, Math.min(maxLeftW, innerW * safeBounds.minWidthRatio), maxLeftW);
    const slotH = Math.min(availMediaH, leftW / r);
    const dispW = Math.min(leftW, slotH * r);
    const dispH = dispW / r;
    const fillEfficiency = clamp((dispW * dispH) / (leftW * slotH), 0.0, 1.0);
    const areaNorm = (dispW * dispH) / (innerW * innerH);
    candidates.push(new SidebarSolverResult({
      topology: SidebarTopology.dualRail, mediaSlotWidthDp: leftW, mediaSlotHeightDp: slotH,
      renderedImageWidthDp: dispW, renderedImageHeightDp: dispH, fillEfficiency, areaNorm, pagesVisible: 1,
      score: feasible ? areaNorm * 1.65 + fillEfficiency * 0.55 + 0.08 : -1.0,
    }));
  }

  return candidates.reduce((a, b) => (a.score >= b.score ? a : b));
}

/** 相关作品聚焦时的弹性借宽滞回判定。 */
export function resolveScrollBorrowTarget(p: {
  scrollPx: number; currentlyBoosted: boolean; enterThresholdPx: number; exitThresholdPx: number;
}): boolean {
  if (!p.currentlyBoosted && p.scrollPx >= p.enterThresholdPx) return true;
  if (p.currentlyBoosted && p.scrollPx <= p.exitThresholdPx) return false;
  return p.currentlyBoosted;
}

export enum DetailPresentationStyle { sidePanel = 'sidePanel', floatingCenter = 'floatingCenter', domeSheet = 'domeSheet' }
export enum DetailSidebarSide { left = 'left', right = 'right' }
export enum PtiloDetailLayout {
  dockedLeft = 'dockedLeft', dockedRight = 'dockedRight', floatingLeft = 'floatingLeft',
  floatingRight = 'floatingRight', center = 'center', dome = 'dome',
}
export function ptiloDetailLayoutIsDocked(l: PtiloDetailLayout): boolean {
  return l === PtiloDetailLayout.dockedLeft || l === PtiloDetailLayout.dockedRight;
}
export function ptiloDetailLayoutIsFloatingSide(l: PtiloDetailLayout): boolean {
  return l === PtiloDetailLayout.floatingLeft || l === PtiloDetailLayout.floatingRight;
}
export function ptiloDetailLayoutIsSidebar(l: PtiloDetailLayout): boolean {
  return ptiloDetailLayoutIsDocked(l) || ptiloDetailLayoutIsFloatingSide(l);
}
export function resolveDetailLayout(p: {
  style: DetailPresentationStyle; sidebarSide: DetailSidebarSide; sidebarPinned: boolean; isPhone: boolean;
}): PtiloDetailLayout {
  if (p.isPhone) return PtiloDetailLayout.center;
  switch (p.style) {
    case DetailPresentationStyle.sidePanel:
      return p.sidebarSide === DetailSidebarSide.left
        ? (p.sidebarPinned ? PtiloDetailLayout.dockedLeft : PtiloDetailLayout.floatingLeft)
        : (p.sidebarPinned ? PtiloDetailLayout.dockedRight : PtiloDetailLayout.floatingRight);
    case DetailPresentationStyle.floatingCenter: return PtiloDetailLayout.center;
    case DetailPresentationStyle.domeSheet: return PtiloDetailLayout.dome;
  }
}

export enum ImagePresentationStage { full = 'full', peek = 'peek', dock = 'dock', thumbnail = 'thumbnail' }
export enum ResidualRegion {
  imageCore = 'imageCore', horizontalResidual = 'horizontalResidual',
  verticalResidual = 'verticalResidual', intersection = 'intersection',
}
export enum SpatialAxisLock {
  none = 'none', horizontalX = 'horizontalX', verticalY = 'verticalY', flipFold = 'flipFold', openViewer = 'openViewer',
}
export enum SpatialBentoTopology {
  stackedBottom = 'stackedBottom', flankingThreeColumn = 'flankingThreeColumn',
  leftHeroDualBento = 'leftHeroDualBento', leftHeroSingleBento = 'leftHeroSingleBento',
}

export class SpatialRect {
  static readonly zero = new SpatialRect({ left: 0, top: 0, width: 0, height: 0 });
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  constructor(p: { left: number; top: number; width: number; height: number }) {
    this.left = p.left; this.top = p.top; this.width = p.width; this.height = p.height;
  }
  get right(): number { return this.left + this.width; }
  get bottom(): number { return this.top + this.height; }
  get centerX(): number { return this.left + this.width * 0.5; }
  get centerY(): number { return this.top + this.height * 0.5; }
  copyWith(p: { left?: number; top?: number; width?: number; height?: number }): SpatialRect {
    return new SpatialRect({
      left: p.left ?? this.left, top: p.top ?? this.top, width: p.width ?? this.width, height: p.height ?? this.height,
    });
  }
}

export class SpatialCanvasGeometry {
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  readonly baseImageRect: SpatialRect;
  readonly mediaRect: SpatialRect;
  readonly sidePanelRect: SpatialRect;
  readonly bottomPanelRect: SpatialRect;
  readonly thumbnailDockAlpha: number;
  readonly mediaContentAlpha: number;
  readonly flipTiltDegrees: number;
  readonly stage: ImagePresentationStage;
  readonly isDualAxisActive: boolean;
  readonly showUnifiedCollapsePill: boolean;
  readonly thumbnailMergedIntoSidePanel: boolean;
  readonly isSideFirstLayout: boolean;
  readonly leftWingPanelRect: SpatialRect;
  readonly bentoTopology: SpatialBentoTopology;
  constructor(p: {
    canvasWidth: number; canvasHeight: number; baseImageRect: SpatialRect; mediaRect: SpatialRect;
    sidePanelRect: SpatialRect; bottomPanelRect: SpatialRect; thumbnailDockAlpha: number; mediaContentAlpha: number;
    flipTiltDegrees: number; stage: ImagePresentationStage; isDualAxisActive: boolean; showUnifiedCollapsePill: boolean;
    thumbnailMergedIntoSidePanel: boolean; isSideFirstLayout?: boolean; leftWingPanelRect?: SpatialRect;
    bentoTopology?: SpatialBentoTopology;
  }) {
    this.canvasWidth = p.canvasWidth; this.canvasHeight = p.canvasHeight; this.baseImageRect = p.baseImageRect;
    this.mediaRect = p.mediaRect; this.sidePanelRect = p.sidePanelRect; this.bottomPanelRect = p.bottomPanelRect;
    this.thumbnailDockAlpha = p.thumbnailDockAlpha; this.mediaContentAlpha = p.mediaContentAlpha;
    this.flipTiltDegrees = p.flipTiltDegrees; this.stage = p.stage; this.isDualAxisActive = p.isDualAxisActive;
    this.showUnifiedCollapsePill = p.showUnifiedCollapsePill; this.thumbnailMergedIntoSidePanel = p.thumbnailMergedIntoSidePanel;
    this.isSideFirstLayout = p.isSideFirstLayout ?? false; this.leftWingPanelRect = p.leftWingPanelRect ?? SpatialRect.zero;
    this.bentoTopology = p.bentoTopology ?? SpatialBentoTopology.stackedBottom;
  }
}

export abstract class SpatialAdaptiveEngine {
  static readonly snapFull = 0.0;
  static readonly snapPeek = 0.34;
  static readonly snapDock = 0.68;
  static readonly snapThumbnail = 1.0;

  static hitTestResidualRegion(p: {
    x: number; y: number; canvasWidth: number; bottomPanelTop: number; horizontalInset?: number; edgeTolerance?: number;
  }): ResidualRegion {
    const horizontalInset = p.horizontalInset ?? 12;
    const edgeTolerance = p.edgeTolerance ?? 16;
    if (p.y >= p.bottomPanelTop - 4) return ResidualRegion.verticalResidual;
    const imgRight = clamp(p.canvasWidth - horizontalInset, horizontalInset, p.canvasWidth);
    if (p.y < p.bottomPanelTop - 4 && p.x >= horizontalInset && p.x <= imgRight) return ResidualRegion.imageCore;
    if (p.x < horizontalInset + edgeTolerance || p.x > imgRight - edgeTolerance) return ResidualRegion.horizontalResidual;
    return ResidualRegion.imageCore;
  }

  static resolveDirectionLock(p: {
    startRegion: ResidualRegion; dx: number; dy: number; expandX: number; expandY: number;
    flipProgress: number; startedAboveBottomPanel?: boolean; slop?: number;
  }): SpatialAxisLock {
    const slop = p.slop ?? 9.0;
    const absX = Math.abs(p.dx);
    const absY = Math.abs(p.dy);
    if (absX < slop && absY < slop) return SpatialAxisLock.none;
    const aboveBottom = p.startedAboveBottomPanel ?? p.startRegion !== ResidualRegion.verticalResidual;
    const hDom = absX > absY * 1.15;
    const vDom = absY > absX * 1.15;
    if (aboveBottom && vDom && p.dy > 0 && p.expandY < 0.15 && p.flipProgress < 0.95) return SpatialAxisLock.flipFold;
    if (vDom && p.flipProgress > 0.12 && p.dy > 0 && !aboveBottom) return SpatialAxisLock.flipFold;
    if (vDom && p.flipProgress > 0.12 && p.dy < 0 && aboveBottom) return SpatialAxisLock.flipFold;
    switch (p.startRegion) {
      case ResidualRegion.verticalResidual:
      case ResidualRegion.intersection:
        if (hDom && p.dx < 0 && p.expandX < 0.04) return SpatialAxisLock.openViewer;
        if (hDom && (p.dx > 0 || p.expandX >= 0.04)) return SpatialAxisLock.horizontalX;
        return vDom ? SpatialAxisLock.verticalY : SpatialAxisLock.none;
      case ResidualRegion.horizontalResidual:
        if (hDom && (p.dx > 0 || p.expandX > 0.04)) return SpatialAxisLock.horizontalX;
        return vDom ? SpatialAxisLock.verticalY : SpatialAxisLock.none;
      case ResidualRegion.imageCore:
        return vDom ? SpatialAxisLock.verticalY : SpatialAxisLock.none;
    }
  }

  static snapAxisProgress(p: {
    progress: number; velocityRatio?: number; isCompactScreen?: boolean; wasExpanded?: boolean;
  }): number {
    const vr = p.velocityRatio ?? 0.0;
    if (p.isCompactScreen ?? false) {
      const proj = clamp(p.progress + vr * 0.24, 0.0, 1.0);
      return (p.wasExpanded ?? false) ? (proj <= 0.86 ? 0.0 : 1.0) : (proj >= 0.14 ? 1.0 : 0.0);
    }
    const proj = clamp(p.progress + vr * 0.16, 0.0, 1.0);
    const stops = [this.snapFull, this.snapPeek, this.snapDock, this.snapThumbnail];
    let best = this.snapFull; let bestDist = Infinity;
    for (const s of stops) { const d = Math.abs(proj - s); if (d < bestDist) { bestDist = d; best = s; } }
    return best;
  }

  static snapFlipProgress(p: { progress: number; velocityRatio?: number; wasFlipped?: boolean }): number {
    const proj = clamp(p.progress + (p.velocityRatio ?? 0.0) * 0.24, 0.0, 1.0);
    return (p.wasFlipped ?? false) ? (proj <= 0.82 ? 0.0 : 1.0) : (proj >= 0.18 ? 1.0 : 0.0);
  }

  static shouldTriggerOpenViewer(progress: number, velocityRatio = 0.0): boolean {
    return progress + velocityRatio * 0.25 >= 0.42;
  }

  static flipTiltDegrees(flipProgress: number): number {
    const f = clamp(flipProgress, 0.0, 1.0);
    if (f <= 0.001) return 0.0;
    return f < 0.55 ? (f / 0.55) * 26.0 : ((1.0 - f) / 0.45) * 26.0;
  }

  static stageFor(p: {
    expandX: number; expandY: number; flipProgress: number; isCompactScreen: boolean;
  }): ImagePresentationStage {
    const dominant = p.isCompactScreen
      ? Math.max(p.expandX, Math.max(p.expandY, p.flipProgress)) : Math.max(p.expandY, p.flipProgress);
    const combined = Math.max(p.expandY, Math.max(p.flipProgress, p.expandX * 0.9));
    if (dominant >= 0.72) return ImagePresentationStage.thumbnail;
    if (combined >= 0.48) return ImagePresentationStage.dock;
    if (combined >= 0.14) return ImagePresentationStage.peek;
    return ImagePresentationStage.full;
  }

  static computeBaseImageRect(p: {
    canvasWidth: number; canvasHeight: number; imageAspectRatio: number; inset?: number;
  }): SpatialRect {
    const inset = p.inset ?? 8.0;
    const safeW = Math.max(p.canvasWidth - inset * 2.0, 1.0);
    const safeH = Math.max(p.canvasHeight - inset * 2.0, 1.0);
    const ratio = clamp(p.imageAspectRatio, 0.32, 2.5);
    const fitW = ratio > safeW / safeH ? safeW : Math.min(safeH * ratio, safeW);
    const fitH = ratio > safeW / safeH ? Math.min(safeW / ratio, safeH) : safeH;
    return new SpatialRect({ left: (p.canvasWidth - fitW) * 0.5, top: (p.canvasHeight - fitH) * 0.5, width: fitW, height: fitH });
  }

  static computeLayout(p: {
    canvasWidth: number; canvasHeight: number; imageAspectRatio: number; expandX?: number; expandY?: number;
    flipProgress?: number; isCompactScreen?: boolean; isMultiPage?: boolean; thumbnailBarHeight?: number; relatedFocusBoost?: number;
  }): SpatialCanvasGeometry {
    const safeW = Math.max(p.canvasWidth, 1.0);
    const safeH = Math.max(p.canvasHeight, 1.0);
    const compact = p.isCompactScreen ?? p.canvasWidth < 600.0;
    const clampedX = clamp(p.expandX ?? 0.0, 0.0, 1.0);
    const clampedY = clamp(p.expandY ?? 0.0, 0.0, 1.0);
    const clampedFlip = clamp(p.flipProgress ?? 0.0, 0.0, 1.0);
    const clampedBoost = clamp(p.relatedFocusBoost ?? 0.0, 0.0, 1.0);
    const isMultiPage = p.isMultiPage ?? false;
    const thumbnailBarHeight = p.thumbnailBarHeight ?? 66.0;
    const ratioClamped = clamp(p.imageAspectRatio, 0.32, 2.5);
    const defaultSideW = clamp(safeW * 0.34, Math.min(340.0, safeW * 0.44), 440.0);

    let isSideFirstLayout = false;
    if (!compact && safeW >= 720.0) {
      const sideFit = this.computeBaseImageRect({
        canvasWidth: Math.max(160.0, safeW - defaultSideW), canvasHeight: safeH, imageAspectRatio: ratioClamped, inset: isMultiPage ? 8.0 : 12.0,
      });
      const stackedFit = this.computeBaseImageRect({
        canvasWidth: safeW, canvasHeight: Math.max(240.0, safeH * 0.70), imageAspectRatio: ratioClamped, inset: isMultiPage ? 0.0 : 6.0,
      });
      isSideFirstLayout = sideFit.width * sideFit.height >= stackedFit.width * stackedFit.height * 0.88;
    }

    if (isSideFirstLayout) {
      const naturalFitW = Math.min(safeW, Math.max(160.0, safeH - 24.0) * ratioClamped);
      const rawResidualW = Math.max(0.0, safeW - naturalFitW - 16.0);
      const collapseFactor = 1.0 - clampedX;
      if (!isMultiPage && safeW >= 960.0 && rawResidualW >= 540.0) {
        const targetWingW = clamp(rawResidualW * 0.5, 270.0, 380.0);
        const narrowedLeftW = Math.max(216.0, targetWingW * 0.74);
        const boostedRightW = Math.min(targetWingW + Math.max(0.0, targetWingW - narrowedLeftW) + safeW * 0.05, safeW * 0.42);
        const leftW = lerp(targetWingW, narrowedLeftW, clampedBoost) * collapseFactor;
        const rightW = lerp(targetWingW, boostedRightW, clampedBoost) * collapseFactor;
        const centerAvailW = Math.max(160.0, safeW - leftW - rightW);
        const centerFit = this.computeBaseImageRect({ canvasWidth: centerAvailW, canvasHeight: safeH, imageAspectRatio: ratioClamped, inset: 12.0 });
        const mediaRect = centerFit.copyWith({ left: leftW + centerFit.left });
        return new SpatialCanvasGeometry({
          canvasWidth: safeW, canvasHeight: safeH, baseImageRect: mediaRect, mediaRect,
          sidePanelRect: new SpatialRect({ left: safeW - rightW, top: 0, width: rightW, height: safeH }),
          bottomPanelRect: new SpatialRect({ left: leftW, top: safeH, width: centerAvailW, height: 0 }),
          thumbnailDockAlpha: 0, mediaContentAlpha: 1, flipTiltDegrees: 0, stage: ImagePresentationStage.full,
          isDualAxisActive: false, showUnifiedCollapsePill: false, thumbnailMergedIntoSidePanel: false, isSideFirstLayout: true,
          leftWingPanelRect: new SpatialRect({ left: 0, top: 0, width: leftW, height: safeH }), bentoTopology: SpatialBentoTopology.flankingThreeColumn,
        });
      }
      const canDualRightBento = (!isMultiPage && safeW >= 960.0 && rawResidualW >= 460.0) || (isMultiPage && safeW >= 1080.0);
      if (canDualRightBento) {
        const targetSideW = isMultiPage
          ? clamp(safeW * 0.48, 520.0, 640.0) : clamp(Math.max(rawResidualW, 520.0), 520.0, Math.min(680.0, safeW * 0.58));
        const sideW = lerp(targetSideW, Math.min(targetSideW + safeW * 0.08, Math.min(760.0, safeW * 0.64)), clampedBoost) * collapseFactor;
        const availableW = Math.max(160.0, safeW - sideW);
        const baseFit = this.computeBaseImageRect({ canvasWidth: availableW, canvasHeight: safeH, imageAspectRatio: ratioClamped, inset: isMultiPage ? 8.0 : 12.0 });
        const mediaRect = isMultiPage
          ? new SpatialRect({ left: 0, top: 8, width: availableW, height: Math.max(160.0, safeH - 16.0) })
          : baseFit.copyWith({ left: lerp(12.0, baseFit.left, clampedX) });
        return new SpatialCanvasGeometry({
          canvasWidth: safeW, canvasHeight: safeH, baseImageRect: mediaRect, mediaRect,
          sidePanelRect: new SpatialRect({ left: safeW - sideW, top: 0, width: sideW, height: safeH }),
          bottomPanelRect: new SpatialRect({ left: 0, top: safeH, width: availableW, height: 0 }),
          thumbnailDockAlpha: 0, mediaContentAlpha: 1, flipTiltDegrees: 0, stage: ImagePresentationStage.full,
          isDualAxisActive: false, showUnifiedCollapsePill: false, thumbnailMergedIntoSidePanel: false,
          isSideFirstLayout: true, bentoTopology: SpatialBentoTopology.leftHeroDualBento,
        });
      }
      const sideW = lerp(defaultSideW, Math.min(defaultSideW * 1.28, Math.min(540.0, safeW * 0.48)), clampedBoost) * collapseFactor;
      const availableW = Math.max(160.0, safeW - sideW);
      const baseFit = this.computeBaseImageRect({ canvasWidth: availableW, canvasHeight: safeH, imageAspectRatio: ratioClamped, inset: isMultiPage ? 8.0 : 12.0 });
      const mediaRect = isMultiPage
        ? new SpatialRect({ left: 0, top: 8, width: availableW, height: Math.max(160.0, safeH - 16.0) }) : baseFit;
      return new SpatialCanvasGeometry({
        canvasWidth: safeW, canvasHeight: safeH, baseImageRect: mediaRect, mediaRect,
        sidePanelRect: new SpatialRect({ left: safeW - sideW, top: 0, width: sideW, height: safeH }),
        bottomPanelRect: new SpatialRect({ left: 0, top: safeH, width: availableW, height: 0 }),
        thumbnailDockAlpha: 0, mediaContentAlpha: 1, flipTiltDegrees: 0, stage: ImagePresentationStage.full,
        isDualAxisActive: false, showUnifiedCollapsePill: false, thumbnailMergedIntoSidePanel: false,
        isSideFirstLayout: true, bentoTopology: SpatialBentoTopology.leftHeroSingleBento,
      });
    }

    const effectiveY = Math.max(clampedY, clampedFlip);
    const baseInset = isMultiPage ? 0.0 : 6.0;
    const maxTopReserve = compact ? Math.max(240.0, safeH - 132.0) : Math.max(safeH * 0.56, safeH - 180.0);
    const baseTopReserve = clamp(Math.max(1.0, safeW - baseInset * 2.0) / ratioClamped + baseInset * 2.0, Math.min(compact ? 220.0 : 240.0, maxTopReserve), maxTopReserve);
    const baseFit = this.computeBaseImageRect({ canvasWidth: safeW, canvasHeight: baseTopReserve, imageAspectRatio: ratioClamped, inset: baseInset });
    const initialMediaH = isMultiPage
      ? Math.min(baseTopReserve, clamp((safeW * 0.80) / clamp(ratioClamped, 0.45, 2.2), Math.min(220.0, baseTopReserve), baseTopReserve)) : baseFit.height;
    const baseImageRect = isMultiPage
      ? new SpatialRect({ left: 0, top: 0, width: safeW, height: initialMediaH })
      : new SpatialRect({ left: baseFit.left, top: 4, width: baseFit.width, height: baseFit.height });
    const sideW = (compact ? safeW : clamp(safeW * 0.42, Math.min(300.0, safeW * 0.48), 440.0)) * clampedX;
    const bottomH = lerp(Math.max(116.0, safeH - baseImageRect.bottom - 4.0), Math.max(safeH * 0.65, safeH - thumbnailBarHeight - 8.0), effectiveY);
    const dominantCollapse = compact ? Math.max(clampedX, Math.max(clampedY, clampedFlip)) : Math.max(clampedY, clampedFlip);
    const thumbBlend = clamp((dominantCollapse - 0.56) / 0.32, 0.0, 1.0);
    const thumbnailMergedIntoSidePanel = compact && clampedX > Math.max(clampedY, clampedFlip) && clampedX > 0.28;
    const availableW = Math.max(72.0, safeW - sideW);
    const availableH = Math.max(thumbnailBarHeight, safeH - bottomH);
    const dockedBase = this.computeBaseImageRect({
      canvasWidth: availableW, canvasHeight: availableH, imageAspectRatio: p.imageAspectRatio, inset: lerp(6.0, 4.0, Math.max(clampedX, effectiveY)),
    });
    const dockedFit = isMultiPage
      ? new SpatialRect({ left: sideW, top: 4, width: availableW, height: Math.max(120.0, availableH - 8.0) })
      : dockedBase.copyWith({ left: sideW + dockedBase.left, top: 4 });
    const thumbRect = thumbnailMergedIntoSidePanel
      ? new SpatialRect({ left: 14, top: 48, width: Math.max(64.0, sideW - 28.0), height: thumbnailBarHeight - 8.0 })
      : new SpatialRect({ left: compact ? 12.0 : sideW + 12.0, top: 6, width: Math.max(64.0, (compact ? safeW : availableW) - 24.0), height: thumbnailBarHeight - 8.0 });
    const mediaRect = new SpatialRect({
      left: lerp(dockedFit.left, thumbRect.left, thumbBlend), top: lerp(dockedFit.top, thumbRect.top, thumbBlend),
      width: lerp(dockedFit.width, thumbRect.width, thumbBlend), height: lerp(dockedFit.height, thumbRect.height, thumbBlend),
    });
    const bottomPanelW = !compact && clampedX > 0.05 ? Math.max(safeW - sideW, safeW * 0.48) : Math.max(safeW - sideW, 0.0);
    const combinedDominant = Math.max(clampedY, Math.max(clampedFlip, clampedX * 0.9));
    const stage = dominantCollapse >= 0.72 ? ImagePresentationStage.thumbnail
      : combinedDominant >= 0.48 ? ImagePresentationStage.dock
        : combinedDominant >= 0.14 ? ImagePresentationStage.peek : ImagePresentationStage.full;
    return new SpatialCanvasGeometry({
      canvasWidth: safeW, canvasHeight: safeH, baseImageRect, mediaRect,
      sidePanelRect: new SpatialRect({ left: 0, top: 0, width: sideW, height: safeH }),
      bottomPanelRect: new SpatialRect({ left: sideW, top: safeH - bottomH, width: bottomPanelW, height: bottomH }),
      thumbnailDockAlpha: thumbBlend, mediaContentAlpha: clamp(1.0 - thumbBlend * 1.15, 0.0, 1.0),
      flipTiltDegrees: this.flipTiltDegrees(clampedFlip), stage,
      isDualAxisActive: !compact && clampedX > 0.15 && (clampedY > 0.15 || clampedFlip > 0.15),
      showUnifiedCollapsePill: clampedX > 0.12 || clampedY > 0.12 || clampedFlip > 0.12,
      thumbnailMergedIntoSidePanel, bentoTopology: SpatialBentoTopology.stackedBottom,
    });
  }

  static resolveScrollBorrowTarget(p: {
    scrollPx: number; currentlyBoosted: boolean; enterThresholdPx?: number; exitThresholdPx?: number;
  }): boolean {
    const enterThresholdPx = p.enterThresholdPx ?? 48.0;
    const exitThresholdPx = p.exitThresholdPx ?? 12.0;
    if (!p.currentlyBoosted && p.scrollPx >= enterThresholdPx) return true;
    if (p.currentlyBoosted && p.scrollPx <= exitThresholdPx) return false;
    return p.currentlyBoosted;
  }
}
