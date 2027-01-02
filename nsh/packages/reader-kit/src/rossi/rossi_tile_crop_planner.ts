/**
 * Pure, framework-agnostic 8K viewport partial-crop, coalesced detail
 * scheduling, GPU texture-atlas anti-bleed, and declarative layered `<Image>`
 * composition planner for the NSH Rossi Reader (`NSH-70` Track A / Wave 2 prep).
 *
 * Zero NSH / DOM / FRB imports so the exact same logic is unit-testable in
 * Bun/Node/NSH and maps 1:1 to `core/venire_reader_core` (`Gate::Turn::First`)
 * and `vendor/rossi/vendor/rosier` (`v0.23.0`).
 *
 * References (read-only):
 * - `nsh/migration/handoffs/20261229-r72_neon-nsh70a-rosier.md`
 * - `vendor/rossi/vendor/rosier/src/{pane.rs,ui.rs,ui_split.rs,resize.rs}`
 */

export type RossiPlatformTier = "desktop" | "mobile";
export type RossiTileFitMode = "contain" | "cover" | "stretch" | "actual";
export type RossiCropResizeAlg = "bilinear" | "nearest";
export type RossiCrispAlg = "artcnn_2x" | "lanczos3";

export const ROSSI_TILE_WHOLE_MAX_DESKTOP = 8192;
export const ROSSI_TILE_WHOLE_MAX_MOBILE = 4096;
export const ROSSI_TILE_EARLY_LONG_DESKTOP = 1920;
export const ROSSI_TILE_EARLY_LONG_MOBILE = 1440;
export const ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP = 250_000_000; // ~1 GiB @ BGRA
export const ROSSI_TILE_FULL_RES_MAX_PIXELS_MOBILE = 64_000_000; // ~256 MiB @ BGRA
export const ROSSI_TILE_GPU_BUDGET_BYTES_DESKTOP = 384 * 1024 * 1024; // 384 MiB (reader_tile_budget.rs)
export const ROSSI_TILE_GPU_BUDGET_BYTES_MOBILE = 96 * 1024 * 1024; // 96 MiB (reader_tile_budget.rs)
export const ROSSI_TILE_OUTER_DECODE_CONCURRENCY_CAP = 1; // R227/R244AK empirical AVIF cap
export const ROSSI_TILE_SHARPER_HYSTERESIS_DIVISOR = 4; // >25% threshold
export const ROSSI_TILE_DETAIL_TRIGGER_RATIO = 1.05;
export const ROSSI_TILE_NEAREST_FROM = 2.0;
export const ROSSI_TILE_ROOM_ENOUGH = 512;
export const ROSSI_TILE_THUMB_OVERSCAN_PX = 2; // 2 px per side -> +4 px total
export const ROSSI_TILE_CRISP_FROM = 1.05;
export const ROSSI_TILE_CRISP_MOST_DESKTOP = 64_000_000; // ~256 MB
export const ROSSI_TILE_CRISP_MOST_MOBILE = 16_000_000; // ~64 MB
export const ROSSI_TILE_CRISP_MOST_LINES_DESKTOP = 4_000_000;
export const ROSSI_TILE_CRISP_MOST_LINES_MOBILE = 2_000_000;
export const ROSSI_TILE_MIN_VIEW_LONG = 256;
export const ROSSI_TILE_ZOOM_MIN = 0.25;
export const ROSSI_TILE_ZOOM_MAX = 16.0;

/** Normalized crop bounds `[x0, y0, x1, y1]` in `[0, 1]`. */
export type RossiNormalizedRect = readonly [number, number, number, number];

export interface RossiRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RossiPlatformTierBudget {
  readonly tier: RossiPlatformTier;
  readonly earlyLong: number;
  readonly wholeMax: number;
  readonly fullResMaxPixels: number;
  readonly gpuBudgetBytes: number;
  readonly crispMaxGlobalPixels: number;
  readonly crispMaxLinePixels: number;
  readonly outerDecodeConcurrencyCap: number;
}

export interface RossiVisibleCropPlan {
  readonly normalized: RossiNormalizedRect;
  readonly cropWidthPx: number;
  readonly cropHeightPx: number;
  readonly sourceCropRect: RossiRect;
  readonly resizeAlg: RossiCropResizeAlg;
}

export interface RossiDetailEligibilityInput {
  readonly hasFrame: boolean;
  readonly frameTexelWidth: number;
  readonly frameTexelHeight: number;
  readonly fullWidth: number;
  readonly fullHeight: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly pxScale: number;
  readonly zoom: number;
  readonly fit?: RossiTileFitMode;
  readonly isVideo?: boolean;
  readonly isSphere?: boolean;
  readonly isShown?: boolean;
  readonly frameCount?: number;
}

export interface RossiDetailLayerSnapshot {
  readonly generation: number;
  readonly uri: string;
  readonly normalized: RossiNormalizedRect;
  readonly texelWidth: number;
  readonly texelHeight: number;
  readonly nearest: boolean;
}

export interface RossiViewportCropRequest {
  readonly generation: number;
  readonly wantsDetail: boolean;
  readonly enlarged: boolean;
  readonly crop: RossiVisibleCropPlan | null;
}

export interface RossiTileCropSchedulerState {
  readonly generation: number;
  readonly decodedLong: number;
  readonly fullResReady: boolean;
  readonly fullResLoading: boolean;
  readonly detailBusy: boolean;
  readonly detailAgain: boolean;
  readonly pendingCrop: RossiVisibleCropPlan | null;
  readonly activeDetail: RossiDetailLayerSnapshot | null;
}

export type RossiTileCropScheduleAction =
  | "clear"
  | "load_full_res"
  | "dispatch_crop"
  | "coalesce"
  | "noop";

export interface RossiTileCropScheduleResult {
  readonly state: RossiTileCropSchedulerState;
  readonly action: RossiTileCropScheduleAction;
  readonly dispatchCrop: RossiVisibleCropPlan | null;
}

export interface RossiAntiBleedFrameLayout {
  readonly outerRect: RossiRect;
  readonly innerRect: RossiRect;
  readonly padX: number;
  readonly padY: number;
  readonly overflowHidden: true;
}

export interface RossiLayerMediaSource {
  readonly uri: string;
  readonly texelWidth: number;
  readonly texelHeight: number;
}

export interface RossiFadeFromLayerInput {
  readonly media: RossiLayerMediaSource;
  /** Elapsed transition progress in `[0, 1)`. Values `>= 1` omit fade layer. */
  readonly progress: number;
}

export interface RossiClippingMaskInput {
  readonly uri: string;
  readonly opacity?: number;
}

export interface RossiTileCompositePlanInput {
  readonly generation: number;
  readonly fullWidth: number;
  readonly fullHeight: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly pxScale: number;
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly fit?: RossiTileFitMode;
  readonly baseMedia: RossiLayerMediaSource;
  readonly crispMedia?: RossiLayerMediaSource | null;
  readonly crispEnabled?: boolean;
  readonly detail?: RossiDetailLayerSnapshot | null;
  readonly fadeFrom?: RossiFadeFromLayerInput | null;
  readonly clippingMask?: RossiClippingMaskInput | null;
  readonly isVideo?: boolean;
  readonly isSphere?: boolean;
  readonly frameCount?: number;
  readonly snapToPhysicalPixels?: boolean;
}

export type RossiCompositeLayerKind = "fade_from" | "base" | "crisp" | "detail" | "clipping_mask";

export interface RossiCompositeLayerSpec {
  readonly kind: RossiCompositeLayerKind;
  readonly uri: string;
  readonly outerRect: RossiRect;
  readonly innerRect: RossiRect;
  readonly opacity: number;
  readonly overflowHidden: boolean;
  readonly antiBleedApplied: boolean;
  readonly padX: number;
  readonly padY: number;
  readonly nearest?: boolean;
}

export interface RossiTileCompositePlan {
  readonly generation: number;
  readonly placement: RossiRect;
  readonly drawnLongPx: number;
  readonly enlarged: boolean;
  readonly wantsDetail: boolean;
  readonly visibleCrop: RossiVisibleCropPlan | null;
  readonly crispActive: boolean;
  readonly usesCanvasForMainImage: false;
  readonly layers: readonly RossiCompositeLayerSpec[];
}

function safePositive(value: number, fallback: number = 0): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function clampUnit(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

function snapPx(value: number, dpr: number): number {
  return Number.isFinite(value) && Number.isFinite(dpr) && dpr > 0 ? Math.round(value * dpr) / dpr : value;
}

function snapRect(rect: RossiRect, dpr: number): RossiRect {
  return {
    x: snapPx(rect.x, dpr),
    y: snapPx(rect.y, dpr),
    width: Math.max(0, snapPx(rect.width, dpr)),
    height: Math.max(0, snapPx(rect.height, dpr)),
  };
}

// 1. Platform Budgets & Tiered Decode Limits

export function getPlatformTierBudget(
  tier: RossiPlatformTier = "desktop",
  gpuMaxTextureDim?: number,
): RossiPlatformTierBudget {
  const baseWholeMax = tier === "mobile" ? ROSSI_TILE_WHOLE_MAX_MOBILE : ROSSI_TILE_WHOLE_MAX_DESKTOP;
  const clampedWholeMax =
    gpuMaxTextureDim !== undefined && Number.isFinite(gpuMaxTextureDim) && gpuMaxTextureDim >= 256
      ? Math.min(baseWholeMax, Math.floor(gpuMaxTextureDim))
      : baseWholeMax;

  if (tier === "mobile") {
    return {
      tier: "mobile",
      earlyLong: ROSSI_TILE_EARLY_LONG_MOBILE,
      wholeMax: clampedWholeMax,
      fullResMaxPixels: ROSSI_TILE_FULL_RES_MAX_PIXELS_MOBILE,
      gpuBudgetBytes: ROSSI_TILE_GPU_BUDGET_BYTES_MOBILE,
      crispMaxGlobalPixels: ROSSI_TILE_CRISP_MOST_MOBILE,
      crispMaxLinePixels: ROSSI_TILE_CRISP_MOST_LINES_MOBILE,
      outerDecodeConcurrencyCap: ROSSI_TILE_OUTER_DECODE_CONCURRENCY_CAP,
    };
  }
  return {
    tier: "desktop",
    earlyLong: ROSSI_TILE_EARLY_LONG_DESKTOP,
    wholeMax: clampedWholeMax,
    fullResMaxPixels: ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP,
    gpuBudgetBytes: ROSSI_TILE_GPU_BUDGET_BYTES_DESKTOP,
    crispMaxGlobalPixels: ROSSI_TILE_CRISP_MOST_DESKTOP,
    crispMaxLinePixels: ROSSI_TILE_CRISP_MOST_LINES_DESKTOP,
    outerDecodeConcurrencyCap: ROSSI_TILE_OUTER_DECODE_CONCURRENCY_CAP,
  };
}

/** Exact port of Rosier `pane::full_res_long` (`src/pane.rs:1549-1557`). */
export function computeFullResLong(
  fullWidth: number,
  fullHeight: number,
  maxPixels: number = ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP,
): number {
  const w = Math.max(1, Math.floor(safePositive(fullWidth, 1)));
  const h = Math.max(1, Math.floor(safePositive(fullHeight, 1)));
  const cap = safePositive(maxPixels, ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP);
  const longSide = Math.max(w, h);
  const totalPixels = w * h;
  if (totalPixels <= cap) return longSide;
  return Math.max(1, Math.floor(longSide * Math.sqrt(cap / totalPixels)));
}

/** Exact port of Rosier `viewer::view_long` (`src/viewer.rs:50-53`). */
export function computeViewLong(viewportPxWidth: number, viewportPxHeight: number): number {
  return Math.max(Math.floor(safePositive(viewportPxWidth, 0)), Math.floor(safePositive(viewportPxHeight, 0)), ROSSI_TILE_MIN_VIEW_LONG);
}

/** Exact port of Rosier `viewer::page_long` (`src/viewer.rs:54-59`). */
export function computePageLong(viewportPxWidth: number, viewportPxHeight: number, spreadPages: number = 1): number {
  const w = Math.floor(safePositive(viewportPxWidth, 0));
  const h = Math.floor(safePositive(viewportPxHeight, 0));
  const pages = Math.max(1, Math.floor(safePositive(spreadPages, 1)));
  return Math.max(h, Math.floor(w / pages), ROSSI_TILE_MIN_VIEW_LONG);
}

export function computeSharperNeed(
  drawnLongPx: number,
  fullLong: number,
  wholeMax: number = ROSSI_TILE_WHOLE_MAX_DESKTOP,
): number {
  const safeDrawn = Math.floor(safePositive(drawnLongPx, 0));
  const safeWholeMax = Math.max(ROSSI_TILE_MIN_VIEW_LONG, Math.floor(safePositive(wholeMax, ROSSI_TILE_WHOLE_MAX_DESKTOP)));
  const safeFull = Math.floor(safePositive(fullLong, safeWholeMax));
  const upper = Math.max(1, Math.min(safeWholeMax, safeFull));
  const lower = Math.min(ROSSI_TILE_MIN_VIEW_LONG, upper);
  return Math.max(lower, Math.min(upper, safeDrawn));
}

/** Exact port of Rosier `Pane::request_sharper` (>25% hysteresis). */
export function shouldRequestSharper(decodedLong: number, need: number): boolean {
  const have = Math.max(0, Math.floor(Number.isFinite(decodedLong) ? decodedLong : 0));
  const target = Math.max(0, Math.floor(Number.isFinite(need) ? need : 0));
  return target > have + Math.floor(have / ROSSI_TILE_SHARPER_HYSTERESIS_DIVISOR);
}

/** Exact port of Rosier `Pane::sharper_arrived` with generation gating. */
export function shouldAcceptSharperArrival(
  currentDecodedLong: number,
  arrivedNeed: number,
  currentGeneration: number,
  arrivedGeneration: number,
): boolean {
  if (arrivedGeneration !== currentGeneration) return false;
  const have = Math.max(0, Math.floor(Number.isFinite(currentDecodedLong) ? currentDecodedLong : 0));
  const arrived = Math.max(0, Math.floor(Number.isFinite(arrivedNeed) ? arrivedNeed : 0));
  return arrived >= have;
}

// 2. Placement Geometry (Rosier `fit_rect`, `base_rect`, `zoomed`)

export function computeFitRect(imageWidth: number, imageHeight: number, viewportWidth: number, viewportHeight: number): RossiRect {
  const iw = Math.max(1, safePositive(imageWidth, 1));
  const ih = Math.max(1, safePositive(imageHeight, 1));
  const vw = safePositive(viewportWidth, 0);
  const vh = safePositive(viewportHeight, 0);
  const scale = Math.min(vw / iw, vh / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  return { x: (vw - dw) / 2, y: (vh - dh) / 2, width: dw, height: dh };
}

export function computeBaseRect(
  fit: RossiTileFitMode,
  imageWidth: number,
  imageHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  fullWidth: number,
  fullHeight: number,
  pxScale: number,
): RossiRect {
  const iw = Math.max(1, safePositive(imageWidth, 1));
  const ih = Math.max(1, safePositive(imageHeight, 1));
  const vw = safePositive(viewportWidth, 0);
  const vh = safePositive(viewportHeight, 0);
  if (fit === "contain") return computeFitRect(iw, ih, vw, vh);
  if (fit === "cover") {
    const s = Math.max(vw / iw, vh / ih);
    const dw = iw * s;
    const dh = ih * s;
    return { x: (vw - dw) / 2, y: (vh - dh) / 2, width: dw, height: dh };
  }
  if (fit === "stretch") return { x: 0, y: 0, width: vw, height: vh };
  if (fullWidth > 0 && fullHeight > 0 && pxScale > 0) {
    const dw = fullWidth / pxScale;
    const dh = fullHeight / pxScale;
    return { x: (vw - dw) / 2, y: (vh - dh) / 2, width: dw, height: dh };
  }
  return computeFitRect(iw, ih, vw, vh);
}

export function computeZoomedPlacement(
  baseRect: RossiRect,
  viewportWidth: number,
  viewportHeight: number,
  zoom: number,
  panX: number = 0,
  panY: number = 0,
): RossiRect {
  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  const zw = baseRect.width * safeZoom;
  const zh = baseRect.height * safeZoom;
  return {
    x: viewportWidth / 2 - zw / 2 + (Number.isFinite(panX) ? panX : 0),
    y: viewportHeight / 2 - zh / 2 + (Number.isFinite(panY) ? panY : 0),
    width: zw,
    height: zh,
  };
}

export function computeDrawnLongPx(baseRect: RossiRect, zoom: number, pxScale: number): number {
  return Math.max(baseRect.width, baseRect.height) * safePositive(zoom, 1) * safePositive(pxScale, 1);
}

// 3. Detail Eligibility, Enlarged Nearest Mode & Visible Viewport Crop

/** Exact port of Rosier `Pane::enlarged` (`src/pane.rs:1473-1482`). */
export function isEnlargedForNearest(input: RossiDetailEligibilityInput): boolean {
  if (!input.hasFrame || input.isVideo || input.isSphere || (input.frameCount ?? 1) > 1) return false;
  if (input.zoom <= 1.0 || input.viewportWidth <= 0 || input.viewportHeight <= 0 || input.fullWidth <= 0 || input.fullHeight <= 0) {
    return false;
  }
  const scale = safePositive(input.pxScale, 1);
  const base = computeBaseRect(input.fit ?? "contain", input.fullWidth, input.fullHeight, input.viewportWidth, input.viewportHeight, input.fullWidth, input.fullHeight, scale);
  return computeDrawnLongPx(base, input.zoom, scale) / Math.max(input.fullWidth, input.fullHeight) >= ROSSI_TILE_NEAREST_FROM;
}

/** Exact port of Rosier `Pane::wants_detail` (`src/pane.rs:1449-1467`). */
export function wantsDetailCrop(input: RossiDetailEligibilityInput): boolean {
  if (!input.hasFrame || input.isVideo || input.isSphere || input.isShown === false || (input.frameCount ?? 1) > 1) return false;
  if (input.viewportWidth <= 0 || input.viewportHeight <= 0 || input.fullWidth <= 0 || input.fullHeight <= 0) return false;
  const have = Math.max(1, Math.floor(input.frameTexelWidth), Math.floor(input.frameTexelHeight));
  const full = Math.max(input.fullWidth, input.fullHeight);
  const scale = safePositive(input.pxScale, 1);
  const base = computeBaseRect(input.fit ?? "contain", input.fullWidth, input.fullHeight, input.viewportWidth, input.viewportHeight, input.fullWidth, input.fullHeight, scale);
  const shown = computeDrawnLongPx(base, input.zoom, scale);
  return (full > have * ROSSI_TILE_DETAIL_TRIGGER_RATIO && shown > have * ROSSI_TILE_DETAIL_TRIGGER_RATIO) || isEnlargedForNearest(input);
}

/** Exact port of Rosier `pane::visible_part` (`src/pane.rs:1423-1444`). */
export function computeVisiblePart(
  fullWidth: number,
  fullHeight: number,
  placement: RossiRect,
  viewportWidth: number,
  viewportHeight: number,
  pxScale: number,
  upscale: boolean,
): RossiVisibleCropPlan | null {
  const fw = Math.floor(safePositive(fullWidth, 0));
  const fh = Math.floor(safePositive(fullHeight, 0));
  const dw = placement.width;
  const dh = placement.height;
  if (fw <= 0 || fh <= 0 || dw <= 0 || dh <= 0 || viewportWidth <= 0 || viewportHeight <= 0) return null;

  const n0 = clampUnit(-placement.x / dw);
  const n1 = clampUnit(-placement.y / dh);
  const n2 = clampUnit((viewportWidth - placement.x) / dw);
  const n3 = clampUnit((viewportHeight - placement.y) / dh);
  if (n2 <= n0 || n3 <= n1) return null;

  const safeScale = safePositive(pxScale, 1);
  const calcDim = (a: number, b: number, src: number, shown: number): number => {
    const source = (b - a) * src;
    const screen = (b - a) * shown * safeScale;
    return Math.max(1, Math.round(upscale ? screen : Math.min(source, screen)));
  };

  return {
    normalized: [n0, n1, n2, n3],
    cropWidthPx: calcDim(n0, n2, fw, dw),
    cropHeightPx: calcDim(n1, n3, fh, dh),
    sourceCropRect: { x: n0 * fw, y: n1 * fh, width: (n2 - n0) * fw, height: (n3 - n1) * fh },
    resizeAlg: upscale ? "nearest" : "bilinear",
  };
}

export function isCrispUpscaleEligible(drawnLongPx: number, fullLong: number, enlarged: boolean, crispEnabled: boolean): boolean {
  if (!crispEnabled || enlarged || fullLong <= 0 || drawnLongPx <= 0) return false;
  return drawnLongPx > fullLong * ROSSI_TILE_CRISP_FROM;
}

export function selectCrispAlgorithm(
  fullWidth: number,
  fullHeight: number,
  budget: RossiPlatformTierBudget = getPlatformTierBudget("desktop"),
): RossiCrispAlg {
  return safePositive(fullWidth, 0) * safePositive(fullHeight, 0) <= budget.crispMaxLinePixels ? "artcnn_2x" : "lanczos3";
}

// 4. Pure `detail_busy` / `detail_again` Coalescing & Generation State Machine

export function createTileCropSchedulerState(generation: number = 1): RossiTileCropSchedulerState {
  return {
    generation: Math.max(1, Math.floor(generation)),
    decodedLong: 0,
    fullResReady: false,
    fullResLoading: false,
    detailBusy: false,
    detailAgain: false,
    pendingCrop: null,
    activeDetail: null,
  };
}

export function beginPageGeneration(state: RossiTileCropSchedulerState, nextGeneration?: number): RossiTileCropSchedulerState {
  const gen =
    nextGeneration !== undefined && Number.isFinite(nextGeneration) && nextGeneration > state.generation
      ? Math.floor(nextGeneration)
      : state.generation + 1;
  return createTileCropSchedulerState(gen);
}

export function scheduleViewportCropUpdate(
  state: RossiTileCropSchedulerState,
  request: RossiViewportCropRequest,
): RossiTileCropScheduleResult {
  if (request.generation !== state.generation) return { state, action: "noop", dispatchCrop: null };

  if (!request.wantsDetail || request.crop === null) {
    const hadState = state.activeDetail !== null || state.detailAgain || state.pendingCrop !== null;
    return {
      state: { ...state, detailAgain: false, pendingCrop: null, activeDetail: null },
      action: hadState ? "clear" : "noop",
      dispatchCrop: null,
    };
  }

  if (!state.fullResReady) {
    if (!state.fullResLoading) {
      return { state: { ...state, fullResLoading: true, pendingCrop: request.crop }, action: "load_full_res", dispatchCrop: null };
    }
    return { state: { ...state, pendingCrop: request.crop }, action: "coalesce", dispatchCrop: null };
  }

  if (state.detailBusy) {
    return { state: { ...state, detailAgain: true, pendingCrop: request.crop }, action: "coalesce", dispatchCrop: null };
  }

  return {
    state: { ...state, detailBusy: true, detailAgain: false, pendingCrop: null },
    action: "dispatch_crop",
    dispatchCrop: request.crop,
  };
}

export function completeFullResLoad(
  state: RossiTileCropSchedulerState,
  arrivedGeneration: number,
): { readonly state: RossiTileCropSchedulerState; readonly accepted: boolean; readonly dispatchCrop: RossiVisibleCropPlan | null } {
  if (arrivedGeneration !== state.generation) return { state, accepted: false, dispatchCrop: null };
  if (state.pendingCrop !== null && !state.detailBusy) {
    const crop = state.pendingCrop;
    return {
      state: { ...state, fullResReady: true, fullResLoading: false, detailBusy: true, detailAgain: false, pendingCrop: null },
      accepted: true,
      dispatchCrop: crop,
    };
  }
  return { state: { ...state, fullResReady: true, fullResLoading: false }, accepted: true, dispatchCrop: null };
}

export function completeDetailCrop(
  state: RossiTileCropSchedulerState,
  result: RossiDetailLayerSnapshot,
): { readonly state: RossiTileCropSchedulerState; readonly accepted: boolean; readonly rerunCrop: RossiVisibleCropPlan | null } {
  if (result.generation !== state.generation) return { state, accepted: false, rerunCrop: null };
  if (state.detailAgain && state.pendingCrop !== null) {
    const nextCrop = state.pendingCrop;
    return {
      state: { ...state, activeDetail: result, detailBusy: true, detailAgain: false, pendingCrop: null },
      accepted: true,
      rerunCrop: nextCrop,
    };
  }
  return {
    state: { ...state, activeDetail: result, detailBusy: false, detailAgain: false, pendingCrop: null },
    accepted: true,
    rerunCrop: null,
  };
}

// 5. GPU Texture-Atlas Anti-Bleed Formulas (3 Defenses)

/** Defense 1 — Reader main image `pad` (`ui.rs:106-109`). */
export function computeAntiBleedPad(shownPx: number, texels: number): number {
  if (!Number.isFinite(shownPx) || shownPx <= 0) return 0;
  const n = Math.max(2, Math.floor(Number.isFinite(texels) ? texels : 2));
  return Math.max(1, Math.ceil(shownPx / (2.0 * (n - 1))));
}

export function computeAntiBleedFrameLayout(
  rect: RossiRect,
  texelWidth: number,
  texelHeight: number,
  snapDpr?: number,
): RossiAntiBleedFrameLayout {
  const outerRect = snapDpr && snapDpr > 0 ? snapRect(rect, snapDpr) : rect;
  const padX = computeAntiBleedPad(outerRect.width, texelWidth);
  const padY = computeAntiBleedPad(outerRect.height, texelHeight);
  return {
    outerRect,
    innerRect: { x: -padX, y: -padY, width: outerRect.width + 2 * padX, height: outerRect.height + 2 * padY },
    padX,
    padY,
    overflowHidden: true,
  };
}

/** Defense 2 — Browse thumbnail 2 px per-side overscan (`ui_browse.rs:1460-1490`). */
export function computeThumbnailOverscanScale(
  tileWidth: number,
  tileHeight: number,
  imageWidth: number,
  imageHeight: number,
  overscanPerSidePx: number = ROSSI_TILE_THUMB_OVERSCAN_PX,
): number {
  const iw = Math.max(1, safePositive(imageWidth, 1));
  const ih = Math.max(1, safePositive(imageHeight, 1));
  const pad = Math.max(0, Number.isFinite(overscanPerSidePx) ? overscanPerSidePx : ROSSI_TILE_THUMB_OVERSCAN_PX);
  return Math.max((safePositive(tileWidth, 0) + pad * 2) / iw, (safePositive(tileHeight, 0) + pad * 2) / ih);
}

/** Defense 3 — Small-image integer pre-upscale factor (`resize.rs:41-47`, `room`). */
export function computeRoomyScaleFactor(
  decodedWidth: number,
  decodedHeight: number,
  fullWidth: number,
  fullHeight: number,
  targetLong: number,
): number {
  const side = Math.max(1, Math.floor(safePositive(decodedWidth, 0)), Math.floor(safePositive(decodedHeight, 0)));
  const fullLong = Math.max(0, Math.floor(safePositive(fullWidth, 0)), Math.floor(safePositive(fullHeight, 0)));
  if (side >= ROSSI_TILE_ROOM_ENOUGH || side < fullLong) return 1;
  return Math.max(1, Math.ceil(Math.max(0, Math.floor(safePositive(targetLong, 0))) / (side * 2)));
}

// 6. Declarative Layered `<Image>` Composite Planner (`ui_split.rs::pane_layers`)

export function planRossiTileComposite(input: RossiTileCompositePlanInput): RossiTileCompositePlan {
  const fit = input.fit ?? "contain";
  const safeScale = safePositive(input.pxScale, 1);
  const safeZoom = Math.max(ROSSI_TILE_ZOOM_MIN, Math.min(ROSSI_TILE_ZOOM_MAX, safePositive(input.zoom, 1)));
  const snapDpr = input.snapToPhysicalPixels ? safeScale : undefined;

  const baseBox = computeBaseRect(
    fit,
    input.baseMedia.texelWidth > 0 ? input.baseMedia.texelWidth : input.fullWidth,
    input.baseMedia.texelHeight > 0 ? input.baseMedia.texelHeight : input.fullHeight,
    input.viewportWidth,
    input.viewportHeight,
    input.fullWidth,
    input.fullHeight,
    safeScale,
  );
  const placement = computeZoomedPlacement(baseBox, input.viewportWidth, input.viewportHeight, safeZoom, input.panX, input.panY);

  const eligibility: RossiDetailEligibilityInput = {
    hasFrame: input.baseMedia.uri.length > 0 && input.baseMedia.texelWidth > 0 && input.baseMedia.texelHeight > 0,
    frameTexelWidth: input.baseMedia.texelWidth,
    frameTexelHeight: input.baseMedia.texelHeight,
    fullWidth: input.fullWidth,
    fullHeight: input.fullHeight,
    viewportWidth: input.viewportWidth,
    viewportHeight: input.viewportHeight,
    pxScale: safeScale,
    zoom: safeZoom,
    fit,
    isVideo: input.isVideo,
    isSphere: input.isSphere,
    isShown: true,
    frameCount: input.frameCount ?? 1,
  };

  const fullBaseBox = computeBaseRect(fit, input.fullWidth, input.fullHeight, input.viewportWidth, input.viewportHeight, input.fullWidth, input.fullHeight, safeScale);
  const drawnLongPx = computeDrawnLongPx(fullBaseBox, safeZoom, safeScale);
  const enlarged = isEnlargedForNearest(eligibility);
  const wantsDetail = wantsDetailCrop(eligibility);
  const visibleCrop = wantsDetail
    ? computeVisiblePart(input.fullWidth, input.fullHeight, placement, input.viewportWidth, input.viewportHeight, safeScale, enlarged)
    : null;

  const crispActive =
    Boolean(input.crispMedia && input.crispMedia.uri.length > 0) &&
    isCrispUpscaleEligible(drawnLongPx, Math.max(input.fullWidth, input.fullHeight), enlarged, Boolean(input.crispEnabled));

  const layers: RossiCompositeLayerSpec[] = [];
  const hasFade =
    safeZoom <= 1.0 &&
    input.fadeFrom !== undefined &&
    input.fadeFrom !== null &&
    Number.isFinite(input.fadeFrom.progress) &&
    input.fadeFrom.progress >= 0 &&
    input.fadeFrom.progress < 1.0;

  const mainOpacity = hasFade
    ? input.fadeFrom!.progress * input.fadeFrom!.progress * (3.0 - 2.0 * input.fadeFrom!.progress)
    : 1.0;

  if (hasFade && input.fadeFrom) {
    const oldMedia = input.fadeFrom.media;
    const oldRect = computeBaseRect(fit, oldMedia.texelWidth, oldMedia.texelHeight, input.viewportWidth, input.viewportHeight, oldMedia.texelWidth, oldMedia.texelHeight, safeScale);
    const covered =
      placement.x <= oldRect.x + 1 &&
      placement.y <= oldRect.y + 1 &&
      placement.x + placement.width >= oldRect.x + oldRect.width - 1 &&
      placement.y + placement.height >= oldRect.y + oldRect.height - 1;
    const fadeFrame = computeAntiBleedFrameLayout(oldRect, oldMedia.texelWidth, oldMedia.texelHeight, snapDpr);
    layers.push({
      kind: "fade_from",
      uri: oldMedia.uri,
      outerRect: fadeFrame.outerRect,
      innerRect: fadeFrame.innerRect,
      opacity: covered ? 1.0 : 1.0 - mainOpacity,
      overflowHidden: true,
      antiBleedApplied: true,
      padX: fadeFrame.padX,
      padY: fadeFrame.padY,
    });
  }

  const activeMain = crispActive && input.crispMedia ? input.crispMedia : input.baseMedia;
  const mainFrame = computeAntiBleedFrameLayout(placement, activeMain.texelWidth, activeMain.texelHeight, snapDpr);
  layers.push({
    kind: crispActive ? "crisp" : "base",
    uri: activeMain.uri,
    outerRect: mainFrame.outerRect,
    innerRect: mainFrame.innerRect,
    opacity: mainOpacity,
    overflowHidden: true,
    antiBleedApplied: true,
    padX: mainFrame.padX,
    padY: mainFrame.padY,
  });

  if (wantsDetail && input.detail && input.detail.generation === input.generation) {
    const [n0, n1, n2, n3] = input.detail.normalized;
    const rawDetailRect: RossiRect = {
      x: placement.x + n0 * placement.width,
      y: placement.y + n1 * placement.height,
      width: (n2 - n0) * placement.width,
      height: (n3 - n1) * placement.height,
    };
    const detailRect = snapDpr ? snapRect(rawDetailRect, snapDpr) : rawDetailRect;
    layers.push({
      kind: "detail",
      uri: input.detail.uri,
      outerRect: detailRect,
      innerRect: { x: 0, y: 0, width: detailRect.width, height: detailRect.height },
      opacity: 1.0,
      overflowHidden: false,
      antiBleedApplied: false,
      padX: 0,
      padY: 0,
      nearest: input.detail.nearest,
    });
  }

  if (input.clippingMask && input.clippingMask.uri.length > 0) {
    const maskRect = snapDpr ? snapRect(placement, snapDpr) : placement;
    layers.push({
      kind: "clipping_mask",
      uri: input.clippingMask.uri,
      outerRect: maskRect,
      innerRect: { x: 0, y: 0, width: maskRect.width, height: maskRect.height },
      opacity: input.clippingMask.opacity ?? mainOpacity,
      overflowHidden: false,
      antiBleedApplied: false,
      padX: 0,
      padY: 0,
    });
  }

  return {
    generation: input.generation,
    placement,
    drawnLongPx,
    enlarged,
    wantsDetail,
    visibleCrop,
    crispActive,
    usesCanvasForMainImage: false,
    layers,
  };
}
