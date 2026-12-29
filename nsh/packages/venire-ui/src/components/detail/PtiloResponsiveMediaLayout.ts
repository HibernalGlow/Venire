/**
 * Pure responsive layout engine for Ptilo detail media stage.
 *
 * Grounded in `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart`:
 * - `kPtiloDetailMinimumBackgroundWidth = 560.0`
 * - Docked sidebar width clamp `[280, 820]` (default `420`)
 * - Floating sidebar width clamp `[320, 480]`
 * - Floating center outer inset `14` on desktop/tablet (`0` on phone)
 *
 * Classifies media into `portrait` / `landscape` / `square` / `panorama` and
 * computes unobstructed stage bounds, sidebar avoidance offsets, recommended
 * fit scale, and effective safe margins for all four sidebar forms.
 */

export type PtiloMediaOrientation =
  | "portrait"
  | "landscape"
  | "square"
  | "panorama";

export type PtiloDetailSidebarForm =
  | "floatingCenter"
  | "fullFloating"
  | "dockedLeft"
  | "dockedRight";

export type PtiloMediaFitMode =
  | "contain-height"
  | "contain-width"
  | "fit-both"
  | "panorama-scroll-x";

export interface PtiloEdgeInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface PtiloRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PtiloResponsiveMediaLayoutInput {
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly mediaWidth: number;
  readonly mediaHeight: number;
  readonly sidebarForm: PtiloDetailSidebarForm;
  readonly sidebarWidth?: number;
  readonly floatingAnchor?: "left" | "right";
  readonly autoYieldByOrientation?: boolean;
  readonly safeInsets?: Partial<PtiloEdgeInsets>;
  readonly gap?: number;
  readonly chromeTopOffset?: number;
  readonly chromeBottomOffset?: number;
  readonly autoAdaptNarrowWidth?: boolean;
  readonly isPhone?: boolean;
  readonly minScale?: number;
  readonly maxScale?: number;
  readonly allowUpscale?: boolean;
}

export interface PtiloResponsiveMediaLayoutResult {
  readonly orientation: PtiloMediaOrientation;
  readonly aspectRatio: number;
  readonly sidebarForm: PtiloDetailSidebarForm;
  readonly effectiveSidebarForm: PtiloDetailSidebarForm;
  readonly narrowFallbackApplied: boolean;
  readonly recommendedSidebarWidth: number;
  readonly stageRect: PtiloRect;
  readonly sidebarRect: PtiloRect;
  readonly mediaRect: PtiloRect;
  readonly avoidanceOffset: { readonly x: number; readonly y: number };
  readonly safeMargins: PtiloEdgeInsets;
  readonly recommendedScale: number;
  readonly fitMode: PtiloMediaFitMode;
  readonly stageCoverage: number;
  readonly requiresHorizontalPan: boolean;
}

export const PTILO_DETAIL_MIN_BACKGROUND_WIDTH = 560;
export const PTILO_DETAIL_MIN_SIDEBAR_WIDTH = 280;
export const PTILO_DETAIL_MAX_SIDEBAR_WIDTH = 820;
export const PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH = 420;
export const PTILO_FLOATING_SIDEBAR_MIN_WIDTH = 320;
export const PTILO_FLOATING_SIDEBAR_MAX_WIDTH = 480;
export const PTILO_DETAIL_FLOATING_CENTER_INSET = 14;
export const PTILO_DETAIL_DEFAULT_GAP = 12;

export const PTILO_MEDIA_ORIENTATIONS: readonly PtiloMediaOrientation[] = [
  "portrait",
  "landscape",
  "square",
  "panorama",
] as const;

export const PTILO_DETAIL_SIDEBAR_FORMS: readonly PtiloDetailSidebarForm[] = [
  "floatingCenter",
  "fullFloating",
  "dockedLeft",
  "dockedRight",
] as const;

function sanitizePositive(value: number | undefined, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return value;
}

function sanitizeNonNegative(value: number | undefined, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return value;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Classifies an image by its natural width/height aspect ratio:
 * - `panorama`: ratio >= 2.2
 * - `landscape`: 1.15 < ratio < 2.2
 * - `portrait`: ratio < 0.85
 * - `square`: 0.85 <= ratio <= 1.15
 */
export function classifyMediaOrientation(
  mediaWidth: number,
  mediaHeight: number,
): { readonly orientation: PtiloMediaOrientation; readonly aspectRatio: number } {
  if (
    typeof mediaWidth !== "number" ||
    typeof mediaHeight !== "number" ||
    !Number.isFinite(mediaWidth) ||
    !Number.isFinite(mediaHeight) ||
    mediaWidth <= 0 ||
    mediaHeight <= 0
  ) {
    return { orientation: "square", aspectRatio: 1 };
  }
  const ratio = mediaWidth / mediaHeight;

  if (ratio >= 2.2) {
    return { orientation: "panorama", aspectRatio: round2(ratio) };
  }
  if (ratio > 1.15) {
    return { orientation: "landscape", aspectRatio: round2(ratio) };
  }
  if (ratio < 0.85) {
    return { orientation: "portrait", aspectRatio: round2(ratio) };
  }
  return { orientation: "square", aspectRatio: round2(ratio) };
}

/**
 * Mirrors `ptiloDetailNeedsNarrowWidthFallback` from Dart:
 * returns true when viewport cannot keep at least 560dp of background next to the sidebar.
 */
export function needsNarrowSidebarFallback(
  viewportWidth: number,
  sidebarWidth: number,
): boolean {
  const safeViewport = sanitizePositive(viewportWidth, 0);
  if (safeViewport <= 0) return false;
  const effectiveSidebar = clamp(
    sanitizePositive(sidebarWidth, PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH),
    PTILO_DETAIL_MIN_SIDEBAR_WIDTH,
    PTILO_DETAIL_MAX_SIDEBAR_WIDTH,
  );
  return safeViewport < effectiveSidebar + PTILO_DETAIL_MIN_BACKGROUND_WIDTH;
}

/**
 * Clamps sidebar width according to sidebar form and available viewport width.
 */
export function clampSidebarWidth(
  sidebarWidth: number | undefined,
  viewportWidth: number,
  sidebarForm: PtiloDetailSidebarForm,
): number {
  const requested = sanitizePositive(sidebarWidth, PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH);
  const safeViewport = sanitizePositive(viewportWidth, PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH);

  if (sidebarForm === "floatingCenter") {
    return round2(Math.max(0, safeViewport - PTILO_DETAIL_FLOATING_CENTER_INSET * 2));
  }

  if (sidebarForm === "fullFloating") {
    const maxFloating = Math.min(PTILO_FLOATING_SIDEBAR_MAX_WIDTH, safeViewport * 0.42);
    const minFloating = Math.min(PTILO_FLOATING_SIDEBAR_MIN_WIDTH, maxFloating);
    return round2(clamp(requested, minFloating, maxFloating));
  }

  // Docked left / right mirrors `PtiloDockedDetailRow._buildRow`
  const maxDocked = clamp(
    safeViewport - 160,
    PTILO_DETAIL_MIN_SIDEBAR_WIDTH,
    PTILO_DETAIL_MAX_SIDEBAR_WIDTH,
  );
  return round2(
    clamp(
      requested,
      Math.min(PTILO_DETAIL_MIN_SIDEBAR_WIDTH, safeViewport),
      Math.min(maxDocked, safeViewport),
    ),
  );
}

/**
 * Computes effective safe margins around the media stage tuned by orientation & sidebar form.
 */
export function computeResponsiveSafeMargins(
  input: PtiloResponsiveMediaLayoutInput,
  orientation: PtiloMediaOrientation,
  effectiveForm: PtiloDetailSidebarForm,
): PtiloEdgeInsets {
  const insetTop = sanitizeNonNegative(input.safeInsets?.top);
  const insetRight = sanitizeNonNegative(input.safeInsets?.right);
  const insetBottom = sanitizeNonNegative(input.safeInsets?.bottom);
  const insetLeft = sanitizeNonNegative(input.safeInsets?.left);
  const gap = sanitizeNonNegative(input.gap, PTILO_DETAIL_DEFAULT_GAP);
  const chromeTop = sanitizeNonNegative(input.chromeTopOffset);
  const chromeBottom = sanitizeNonNegative(input.chromeBottomOffset);

  const isPhone = Boolean(input.isPhone);
  const baseSide =
    effectiveForm === "floatingCenter"
      ? isPhone
        ? 0
        : PTILO_DETAIL_FLOATING_CENTER_INSET
      : gap;

  const orientationPadX =
    orientation === "panorama"
      ? 6
      : orientation === "portrait"
        ? 16
        : orientation === "square"
          ? 12
          : 10;

  const orientationPadY =
    orientation === "portrait"
      ? 10
      : orientation === "panorama"
        ? 18
        : 12;

  return {
    top: round2(insetTop + chromeTop + orientationPadY),
    right: round2(insetRight + baseSide + orientationPadX),
    bottom: round2(insetBottom + chromeBottom + orientationPadY),
    left: round2(insetLeft + baseSide + orientationPadX),
  };
}

/**
 * Computes orientation-aware optimal sidebar width so portrait artwork gives
 * the sidebar comfortable breathing room while landscape/panorama artwork
 * yields sidebar width to maximize horizontal unobstructed stage space.
 */
export function computeOrientationYieldSidebarWidth(
  orientation: PtiloMediaOrientation,
  viewportWidth: number,
  preferredWidth: number | undefined,
  sidebarForm: PtiloDetailSidebarForm,
): number {
  const base = clampSidebarWidth(preferredWidth, viewportWidth, sidebarForm);
  if (sidebarForm === "floatingCenter") {
    return base;
  }
  const safeViewport = sanitizePositive(viewportWidth, PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH);
  let target = base;
  if (orientation === "portrait") {
    const cap = Math.min(520, safeViewport * 0.36);
    target = clamp(base, Math.min(340, cap), Math.max(340, cap));
  } else if (orientation === "landscape") {
    const cap = Math.min(400, safeViewport * 0.30);
    target = clamp(Math.min(base, 380), Math.min(300, cap), Math.max(300, cap));
  } else if (orientation === "panorama") {
    const cap = Math.min(350, safeViewport * 0.26);
    target = clamp(Math.min(base, 340), Math.min(280, cap), Math.max(280, cap));
  } else {
    const cap = Math.min(460, safeViewport * 0.33);
    target = clamp(base, Math.min(320, cap), Math.max(320, cap));
  }
  return clampSidebarWidth(target, safeViewport, sidebarForm);
}

/**
 * Full responsive layout solver for the Ptilo detail media stage.
 */
export function computeResponsiveMediaLayout(
  input: PtiloResponsiveMediaLayoutInput,
): PtiloResponsiveMediaLayoutResult {
  const viewportWidth = sanitizePositive(input.viewportWidth, 1);
  const viewportHeight = sanitizePositive(input.viewportHeight, 1);
  const mediaWidth = sanitizePositive(input.mediaWidth, 1);
  const mediaHeight = sanitizePositive(input.mediaHeight, 1);
  const gap = sanitizeNonNegative(input.gap, PTILO_DETAIL_DEFAULT_GAP);
  const isPhone = Boolean(input.isPhone);
  const autoAdapt = input.autoAdaptNarrowWidth !== false;
  const requestedSidebarWidth = sanitizePositive(
    input.sidebarWidth,
    PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH,
  );

  const { orientation, aspectRatio } = classifyMediaOrientation(mediaWidth, mediaHeight);

  const isSideForm =
    input.sidebarForm === "dockedLeft" ||
    input.sidebarForm === "dockedRight" ||
    input.sidebarForm === "fullFloating";

  const narrowFallbackApplied =
    isSideForm &&
    (isPhone ||
      (autoAdapt && needsNarrowSidebarFallback(viewportWidth, requestedSidebarWidth)));

  const effectiveSidebarForm: PtiloDetailSidebarForm = narrowFallbackApplied
    ? "floatingCenter"
    : input.sidebarForm;

  const safeMargins = computeResponsiveSafeMargins(input, orientation, effectiveSidebarForm);
  const recommendedSidebarWidth = computeOrientationYieldSidebarWidth(
    orientation,
    viewportWidth,
    requestedSidebarWidth,
    effectiveSidebarForm,
  );
  const sidebarWidth =
    input.autoYieldByOrientation === true && effectiveSidebarForm !== "floatingCenter"
      ? recommendedSidebarWidth
      : clampSidebarWidth(
          requestedSidebarWidth,
          viewportWidth,
          effectiveSidebarForm,
        );

  const insetTop = sanitizeNonNegative(input.safeInsets?.top);
  const insetRight = sanitizeNonNegative(input.safeInsets?.right);
  const insetBottom = sanitizeNonNegative(input.safeInsets?.bottom);
  const insetLeft = sanitizeNonNegative(input.safeInsets?.left);
  const chromeTop = sanitizeNonNegative(input.chromeTopOffset);
  const chromeBottom = sanitizeNonNegative(input.chromeBottomOffset);

  const innerTop = Math.min(safeMargins.top, viewportHeight * 0.4);
  const innerBottom = Math.min(safeMargins.bottom, viewportHeight * 0.4);
  const availHeight = Math.max(1, viewportHeight - innerTop - innerBottom);

  let stageRect: PtiloRect;
  let sidebarRect: PtiloRect;

  if (effectiveSidebarForm === "dockedLeft") {
    const sideX = insetLeft;
    const sideW = Math.min(sidebarWidth, Math.max(0, viewportWidth - insetLeft - insetRight - gap - 1));
    sidebarRect = {
      x: round2(sideX),
      y: round2(insetTop + chromeTop),
      width: round2(sideW),
      height: round2(Math.max(1, viewportHeight - insetTop - insetBottom - chromeTop - chromeBottom)),
    };
    const stageX = sideX + sideW + gap;
    const stageW = Math.max(1, viewportWidth - stageX - insetRight - gap);
    stageRect = {
      x: round2(stageX),
      y: round2(innerTop),
      width: round2(stageW),
      height: round2(availHeight),
    };
  } else if (effectiveSidebarForm === "dockedRight") {
    const sideW = Math.min(sidebarWidth, Math.max(0, viewportWidth - insetLeft - insetRight - gap - 1));
    const sideX = viewportWidth - insetRight - sideW;
    sidebarRect = {
      x: round2(sideX),
      y: round2(insetTop + chromeTop),
      width: round2(sideW),
      height: round2(Math.max(1, viewportHeight - insetTop - insetBottom - chromeTop - chromeBottom)),
    };
    const stageX = insetLeft + gap;
    const stageW = Math.max(1, sideX - gap - stageX);
    stageRect = {
      x: round2(stageX),
      y: round2(innerTop),
      width: round2(stageW),
      height: round2(availHeight),
    };
  } else if (effectiveSidebarForm === "fullFloating") {
    const floatPad = gap;
    const sideW = Math.min(
      sidebarWidth,
      Math.max(0, viewportWidth - insetLeft - insetRight - floatPad * 2 - 1),
    );
    const anchorLeft = input.floatingAnchor === "left";
    const sideX = anchorLeft
      ? insetLeft + floatPad
      : viewportWidth - insetRight - floatPad - sideW;
    const sideY = insetTop + chromeTop + floatPad;
    const sideH = Math.max(
      1,
      viewportHeight - insetTop - insetBottom - chromeTop - chromeBottom - floatPad * 2,
    );
    sidebarRect = {
      x: round2(sideX),
      y: round2(sideY),
      width: round2(sideW),
      height: round2(sideH),
    };
    const stageX = anchorLeft ? sideX + sideW + floatPad : insetLeft + floatPad;
    const stageW = anchorLeft
      ? Math.max(1, viewportWidth - stageX - insetRight - floatPad)
      : Math.max(1, sideX - floatPad - stageX);
    stageRect = {
      x: round2(stageX),
      y: round2(innerTop),
      width: round2(stageW),
      height: round2(availHeight),
    };
  } else {
    // floatingCenter: full centered media stage inside balanced safe margins
    const stageX = Math.min(safeMargins.left, viewportWidth * 0.4);
    const stageRight = Math.min(safeMargins.right, viewportWidth * 0.4);
    const stageW = Math.max(1, viewportWidth - stageX - stageRight);
    stageRect = {
      x: round2(stageX),
      y: round2(innerTop),
      width: round2(stageW),
      height: round2(availHeight),
    };
    const cardInset = isPhone ? 0 : PTILO_DETAIL_FLOATING_CENTER_INSET;
    sidebarRect = {
      x: round2(insetLeft + cardInset),
      y: round2(insetTop + cardInset),
      width: round2(Math.max(1, viewportWidth - insetLeft - insetRight - cardInset * 2)),
      height: round2(Math.max(1, viewportHeight - insetTop - insetBottom - cardInset * 2)),
    };
  }

  // Fit media rectangle strictly inside stageRect without clipping
  const scaleX = stageRect.width / mediaWidth;
  const scaleY = stageRect.height / mediaHeight;
  const rawContainScale = Math.min(scaleX, scaleY);
  const minScale = sanitizePositive(input.minScale, 0.05);
  const maxScale = sanitizePositive(input.maxScale, 4);
  const allowUpscale = input.allowUpscale === true;

  const upperBound = allowUpscale ? maxScale : Math.min(1, maxScale);
  const recommendedScale = clamp(rawContainScale, minScale, Math.max(minScale, upperBound));

  // Rendered box never overflows stageRect even if minScale is higher than rawContainScale
  const fitScale = Math.min(recommendedScale, rawContainScale);
  const mediaW = Math.max(1, mediaWidth * fitScale);
  const mediaH = Math.max(1, mediaHeight * fitScale);
  const mediaX = stageRect.x + (stageRect.width - mediaW) / 2;
  const mediaY = stageRect.y + (stageRect.height - mediaH) / 2;

  const mediaRect: PtiloRect = {
    x: round2(mediaX),
    y: round2(mediaY),
    width: round2(mediaW),
    height: round2(mediaH),
  };

  const stageCenterX = stageRect.x + stageRect.width / 2;
  const stageCenterY = stageRect.y + stageRect.height / 2;
  const avoidanceOffset = {
    x: round2(stageCenterX - viewportWidth / 2),
    y: round2(stageCenterY - viewportHeight / 2),
  };

  const requiresHorizontalPan =
    orientation === "panorama" && mediaWidth / mediaHeight > (stageRect.width / stageRect.height) * 1.35;

  let fitMode: PtiloMediaFitMode = "fit-both";
  if (requiresHorizontalPan) {
    fitMode = "panorama-scroll-x";
  } else if (Math.abs(scaleY - scaleX) < 0.02) {
    fitMode = "fit-both";
  } else if (scaleY < scaleX) {
    fitMode = "contain-height";
  } else {
    fitMode = "contain-width";
  }

  const stageArea = Math.max(1, stageRect.width * stageRect.height);
  const stageCoverage = round2(clamp((mediaRect.width * mediaRect.height) / stageArea, 0, 1));

  return {
    orientation,
    aspectRatio,
    sidebarForm: input.sidebarForm,
    effectiveSidebarForm,
    narrowFallbackApplied,
    recommendedSidebarWidth,
    stageRect,
    sidebarRect,
    mediaRect,
    avoidanceOffset,
    safeMargins,
    recommendedScale: round2(recommendedScale),
    fitMode,
    stageCoverage,
    requiresHorizontalPan,
  };
}

/**
 * Checks whether two rectangles overlap strictly (touching edges do not count).
 */
export function rectsOverlap(a: PtiloRect, b: PtiloRect): boolean {
  const epsilon = 0.01;
  return (
    a.x < b.x + b.width - epsilon &&
    a.x + a.width > b.x + epsilon &&
    a.y < b.y + b.height - epsilon &&
    a.y + a.height > b.y + epsilon
  );
}

/**
 * Produces a concise human-readable label describing the computed responsive layout.
 */
export function describeResponsiveMediaLayout(
  result: PtiloResponsiveMediaLayoutResult,
): string {
  const orientationLabel: Record<PtiloMediaOrientation, string> = {
    portrait: "纵图",
    landscape: "横图",
    square: "方图",
    panorama: "全景",
  };
  const pct = Math.round(result.recommendedScale * 100);
  const fallbackNote = result.narrowFallbackApplied ? " · 窄屏回退居中" : "";
  return `${orientationLabel[result.orientation]} · ${result.effectiveSidebarForm} · ${pct}%${fallbackNote}`;
}
