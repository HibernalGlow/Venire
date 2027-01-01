// Hand-maintained pure TS contract for NSH-53 R47 detail sidebar modes.
// Reference (read-only): vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart

export type PtiloDetailSidebarMode =
  | "floatingCenter"
  | "fullFloating"
  | "dockedLeft"
  | "dockedRight";

export type PtiloDartPresentationStyle = "sidePanel" | "floatingCenter" | "domeSheet";
export type PtiloDartSidebarSide = "left" | "right";

export interface PtiloSidebarModeMeta {
  readonly mode: PtiloDetailSidebarMode;
  readonly label: string;
  readonly shortLabel: string;
  readonly subtitle: string;
  readonly glyph: string;
}

export const PTILO_DETAIL_SIDEBAR_MODE_LIST: readonly PtiloSidebarModeMeta[] = [
  {
    mode: "dockedLeft",
    label: "左侧停靠",
    shortLabel: "左停靠",
    subtitle: "在主内容左侧常驻并排展开",
    glyph: "◧",
  },
  {
    mode: "dockedRight",
    label: "右侧停靠",
    shortLabel: "右停靠",
    subtitle: "在主内容右侧常驻并排展开",
    glyph: "◨",
  },
  {
    mode: "floatingCenter",
    label: "悬浮居中",
    shortLabel: "居中",
    subtitle: "宽屏居中浮层展示，轻点遮罩可收起",
    glyph: "▣",
  },
  {
    mode: "fullFloating",
    label: "全悬浮",
    shortLabel: "悬浮",
    subtitle: "自由拖拽定位，贴近左右边缘可自动停靠",
    glyph: "⧉",
  },
] as const;

export const DETAIL_MINIMUM_BACKGROUND_WIDTH = 560;
export const DETAIL_SIDEBAR_MIN_WIDTH = 280;
export const DETAIL_SIDEBAR_MAX_WIDTH = 820;
export const DETAIL_SIDEBAR_DEFAULT_WIDTH = 420;
export const DETAIL_FLOATING_MIN_WIDTH = 320;
export const DETAIL_FLOATING_MAX_WIDTH = 480;
export const DETAIL_FLOATING_EDGE_MARGIN = 12;
export const DETAIL_FLOATING_SNAP_THRESHOLD = 48;
export const DETAIL_RESIZE_DRAG_THRESHOLD = 6;
export const DETAIL_MIN_BACKGROUND_RESERVE_ON_ROW = 160;
export const DETAIL_CENTER_MAX_WIDTH = 1040;
export const DETAIL_CENTER_HORIZONTAL_INSET = 14;
export const DETAIL_CENTER_VERTICAL_INSET = 14;
export const DETAIL_COLLAPSED_PILL_WIDTH = 36;

export interface FloatingPoint {
  readonly x: number;
  readonly y: number;
}

export interface SidebarPolicyInput {
  readonly mode: PtiloDetailSidebarMode;
  readonly expanded: boolean;
  readonly availableWidth: number;
  readonly sidebarWidth?: number;
  readonly isPhone?: boolean;
  /** An unpinned Flutter sidePanel shares the floating host with free windows. */
  readonly sideFloating?: boolean;
  readonly autoAdaptForNarrowWidth?: boolean;
  readonly narrowFallbackMode?: PtiloDetailSidebarMode;
}

export interface ResolvedSidebarPolicy {
  readonly requestedMode: PtiloDetailSidebarMode;
  readonly effectiveMode: PtiloDetailSidebarMode;
  readonly expanded: boolean;
  readonly isDocked: boolean;
  readonly isFloating: boolean;
  readonly isPersistent: boolean;
  readonly isFallbackActive: boolean;
  readonly effectiveWidth: number;
  readonly backgroundWidth: number;
  readonly shouldShowPlaceholder: boolean;
}

export interface SidebarLayoutMetrics {
  readonly mode: PtiloDetailSidebarMode;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly scrimOpacity: number;
  readonly showResizeHandle: boolean;
  readonly showDragHeader: boolean;
  readonly snapHint: "dockedLeft" | "dockedRight" | null;
}

export function getSidebarModeMeta(mode: PtiloDetailSidebarMode): PtiloSidebarModeMeta {
  return (
    PTILO_DETAIL_SIDEBAR_MODE_LIST.find((item) => item.mode === mode) ??
    PTILO_DETAIL_SIDEBAR_MODE_LIST[1]
  );
}

export function isDockedSidebarMode(mode: PtiloDetailSidebarMode): boolean {
  return mode === "dockedLeft" || mode === "dockedRight";
}

export function isFloatingSidebarMode(mode: PtiloDetailSidebarMode): boolean {
  return mode === "floatingCenter" || mode === "fullFloating";
}

/** 1:1 port of `ptiloDetailNeedsNarrowWidthFallback`. */
export function needsNarrowWidthFallback(
  availableWidth: number,
  sidebarWidth: number = DETAIL_SIDEBAR_DEFAULT_WIDTH,
): boolean {
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) return false;
  const effectiveSidebarWidth = Math.max(
    DETAIL_SIDEBAR_MIN_WIDTH,
    Math.min(DETAIL_SIDEBAR_MAX_WIDTH, sidebarWidth),
  );
  return availableWidth < effectiveSidebarWidth + DETAIL_MINIMUM_BACKGROUND_WIDTH;
}

/** Clamp docked sidebar width matching `PtiloDockedDetailRow._buildRow`. */
export function clampSidebarWidth(
  width: number,
  availableWidth?: number,
): number {
  const safeWidth = Number.isFinite(width) ? width : DETAIL_SIDEBAR_DEFAULT_WIDTH;
  if (availableWidth !== undefined && Number.isFinite(availableWidth) && availableWidth > 0) {
    const maxForRow = Math.max(
      DETAIL_SIDEBAR_MIN_WIDTH,
      Math.min(DETAIL_SIDEBAR_MAX_WIDTH, availableWidth - DETAIL_MIN_BACKGROUND_RESERVE_ON_ROW),
    );
    return Math.max(DETAIL_SIDEBAR_MIN_WIDTH, Math.min(maxForRow, safeWidth));
  }
  return Math.max(DETAIL_SIDEBAR_MIN_WIDTH, Math.min(DETAIL_SIDEBAR_MAX_WIDTH, safeWidth));
}

export function clampFloatingWidth(width: number, viewportWidth: number): number {
  const safe = Number.isFinite(width) ? width : DETAIL_SIDEBAR_DEFAULT_WIDTH;
  const maxByViewport = Math.max(
    DETAIL_FLOATING_MIN_WIDTH,
    viewportWidth - DETAIL_FLOATING_EDGE_MARGIN * 2,
  );
  const hardMax = Math.min(DETAIL_FLOATING_MAX_WIDTH, maxByViewport);
  return Math.max(DETAIL_FLOATING_MIN_WIDTH, Math.min(hardMax, safe));
}

/** Apply horizontal resize delta respecting docked side direction. */
export function applySidebarResizeDelta(
  currentWidth: number,
  deltaX: number,
  mode: PtiloDetailSidebarMode,
  availableWidth?: number,
): number {
  const signedDelta = mode === "dockedRight" ? -deltaX : deltaX;
  return clampSidebarWidth(currentWidth + signedDelta, availableWidth);
}

/** Clamp floating panel coordinates strictly inside the viewport with margin. */
export function clampFloatingPosition(params: {
  readonly x: number;
  readonly y: number;
  readonly panelWidth: number;
  readonly panelHeight: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly margin?: number;
}): FloatingPoint {
  const margin = Math.max(0, params.margin ?? DETAIL_FLOATING_EDGE_MARGIN);
  const maxX = Math.max(margin, params.viewportWidth - params.panelWidth - margin);
  const maxY = Math.max(margin, params.viewportHeight - params.panelHeight - margin);
  const safeX = Number.isFinite(params.x) ? params.x : margin;
  const safeY = Number.isFinite(params.y) ? params.y : margin;
  return {
    x: Math.round(Math.max(margin, Math.min(maxX, safeX))),
    y: Math.round(Math.max(margin, Math.min(maxY, safeY))),
  };
}

/** Determine whether a floating panel dragged near an edge should snap to dock. */
export function resolveEdgeDockSnap(params: {
  readonly x: number;
  readonly panelWidth: number;
  readonly viewportWidth: number;
  readonly snapThreshold?: number;
}): "dockedLeft" | "dockedRight" | null {
  const threshold = Math.max(0, params.snapThreshold ?? DETAIL_FLOATING_SNAP_THRESHOLD);
  if (params.x <= threshold) return "dockedLeft";
  const rightGap = params.viewportWidth - (params.x + params.panelWidth);
  if (rightGap <= threshold) return "dockedRight";
  return null;
}

/** Map Dart presentation enums to `PtiloDetailSidebarMode`. */
export function resolveDetailModeFromDart(
  presentationStyle: PtiloDartPresentationStyle,
  sidebarSide: PtiloDartSidebarSide,
  sidebarPinned: boolean,
): PtiloDetailSidebarMode {
  if (presentationStyle === "floatingCenter" || presentationStyle === "domeSheet") {
    return "floatingCenter";
  }
  if (!sidebarPinned) return "fullFloating";
  return sidebarSide === "left" ? "dockedLeft" : "dockedRight";
}

/** Map `PtiloDetailSidebarMode` back to Dart presentation tuple. */
export function toDartPresentationTuple(mode: PtiloDetailSidebarMode): {
  readonly presentationStyle: PtiloDartPresentationStyle;
  readonly sidebarSide: PtiloDartSidebarSide;
  readonly sidebarPinned: boolean;
} {
  switch (mode) {
    case "dockedLeft":
      return { presentationStyle: "sidePanel", sidebarSide: "left", sidebarPinned: true };
    case "dockedRight":
      return { presentationStyle: "sidePanel", sidebarSide: "right", sidebarPinned: true };
    case "fullFloating":
      return { presentationStyle: "sidePanel", sidebarSide: "right", sidebarPinned: false };
    case "floatingCenter":
      return { presentationStyle: "floatingCenter", sidebarSide: "right", sidebarPinned: false };
  }
}

/**
 * Resolve effective sidebar mode, widescreen persistence, and narrow-width fallback.
 * Mirrors `resolvePtiloDetailPlacement` + `resolvePtiloDetailPlaceholderPlacement`.
 */
export function resolveSidebarModePolicy(input: SidebarPolicyInput): ResolvedSidebarPolicy {
  const requestedWidth = clampSidebarWidth(
    input.sidebarWidth ?? DETAIL_SIDEBAR_DEFAULT_WIDTH,
    input.availableWidth,
  );
  const autoAdapt = input.autoAdaptForNarrowWidth ?? true;
  const fallbackMode: PtiloDetailSidebarMode = input.narrowFallbackMode ?? "floatingCenter";

  if (input.isPhone) {
    return {
      requestedMode: input.mode,
      effectiveMode: "floatingCenter",
      expanded: input.expanded,
      isDocked: false,
      isFloating: true,
      isPersistent: false,
      isFallbackActive: input.mode !== "floatingCenter",
      effectiveWidth: Math.max(0, input.availableWidth),
      backgroundWidth: Math.max(0, input.availableWidth),
      shouldShowPlaceholder: false,
    };
  }

  const wantsDocked = isDockedSidebarMode(input.mode);
  const needsFallback =
    (wantsDocked || (input.mode === "fullFloating" && input.sideFloating === true)) &&
    autoAdapt &&
    needsNarrowWidthFallback(input.availableWidth, requestedWidth);

  const effectiveMode: PtiloDetailSidebarMode = needsFallback ? fallbackMode : input.mode;
  const isDocked = isDockedSidebarMode(effectiveMode);
  const isFloating = !isDocked;
  const isPersistent = isDocked && !needsFallback;
  const effectiveWidth = isDocked
    ? clampSidebarWidth(requestedWidth, input.availableWidth)
    : effectiveMode === "fullFloating"
      ? clampFloatingWidth(requestedWidth, input.availableWidth)
      : Math.min(
          DETAIL_CENTER_MAX_WIDTH,
          Math.max(0, input.availableWidth - DETAIL_CENTER_HORIZONTAL_INSET * 2),
        );

  const backgroundWidth =
    isDocked && input.expanded
      ? Math.max(0, input.availableWidth - effectiveWidth)
      : Math.max(0, input.availableWidth);

  return {
    requestedMode: input.mode,
    effectiveMode,
    expanded: input.expanded,
    isDocked,
    isFloating,
    isPersistent,
    isFallbackActive: needsFallback,
    effectiveWidth,
    backgroundWidth,
    shouldShowPlaceholder: isPersistent && !input.expanded,
  };
}

/** Compute concrete screen rectangle for the active sidebar mode. */
export function computeSidebarLayoutMetrics(params: {
  readonly mode: PtiloDetailSidebarMode;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly sidebarWidth?: number;
  readonly floatingPosition?: FloatingPoint;
  readonly snapThreshold?: number;
}): SidebarLayoutMetrics {
  const vw = Math.max(0, params.viewportWidth);
  const vh = Math.max(0, params.viewportHeight);
  const rawW = params.sidebarWidth ?? DETAIL_SIDEBAR_DEFAULT_WIDTH;

  if (params.mode === "dockedLeft") {
    const width = clampSidebarWidth(rawW, vw);
    return {
      mode: "dockedLeft",
      left: 0,
      top: 0,
      width,
      height: vh,
      scrimOpacity: 0,
      showResizeHandle: true,
      showDragHeader: false,
      snapHint: null,
    };
  }

  if (params.mode === "dockedRight") {
    const width = clampSidebarWidth(rawW, vw);
    return {
      mode: "dockedRight",
      left: Math.max(0, vw - width),
      top: 0,
      width,
      height: vh,
      scrimOpacity: 0,
      showResizeHandle: true,
      showDragHeader: false,
      snapHint: null,
    };
  }

  if (params.mode === "floatingCenter") {
    const insetX = vw < 600 ? 0 : DETAIL_CENTER_HORIZONTAL_INSET;
    const insetY = vw < 600 ? 0 : DETAIL_CENTER_VERTICAL_INSET;
    const width = Math.min(DETAIL_CENTER_MAX_WIDTH, Math.max(0, vw - insetX * 2));
    const height = Math.max(0, vh - insetY * 2);
    return {
      mode: "floatingCenter",
      left: Math.round((vw - width) / 2),
      top: Math.round((vh - height) / 2),
      width,
      height,
      scrimOpacity: 0.48,
      showResizeHandle: false,
      showDragHeader: false,
      snapHint: null,
    };
  }

  // fullFloating
  const width = clampFloatingWidth(rawW, vw);
  const height = Math.max(240, vh - DETAIL_FLOATING_EDGE_MARGIN * 2);
  const initialPos = params.floatingPosition ?? {
    x: vw - width - DETAIL_FLOATING_EDGE_MARGIN,
    y: DETAIL_FLOATING_EDGE_MARGIN,
  };
  const clamped = clampFloatingPosition({
    x: initialPos.x,
    y: initialPos.y,
    panelWidth: width,
    panelHeight: height,
    viewportWidth: vw,
    viewportHeight: vh,
  });
  const snapHint = resolveEdgeDockSnap({
    x: clamped.x,
    panelWidth: width,
    viewportWidth: vw,
    snapThreshold: params.snapThreshold,
  });

  return {
    mode: "fullFloating",
    left: clamped.x,
    top: clamped.y,
    width,
    height,
    scrimOpacity: 0.18,
    showResizeHandle: false,
    showDragHeader: true,
    snapHint,
  };
}

