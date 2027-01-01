/**
 * Framework-agnostic contract, layout breakpoint resolver, Roselle/Rossi
 * prefetch scheduler, virtualized viewport planner, and isolated zoom/pan
 * state helpers for the cross-platform NSH Rossi Reader.
 *
 * Zero NSH / DOM / FRB imports so the exact same logic is unit-testable in
 * Bun/Node/NSH and maps 1:1 to future Rust `rossi_reader_nshm` + Crux
 * `venire_state_core` (`Event -> Model -> Effect -> ViewModel`).
 *
 * References (read-only):
 * - `vendor/rossi/lib/page/comic_read/widgets/chrome/app_bar.dart`
 * - `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_toolbar_rows_part.dart`
 * - `vendor/rossi/lib/page/comic_read/widgets/chrome/bottom.dart`
 * - `vendor/rossi/lib/page/comic_read/widgets/chrome/bottom_controls_layout_part.dart`
 * - `vendor/rossi/rust/gpu_present/src/mac_presenter/prefetch.rs`
 * - `nsh/migration/handoffs/20261228-r51_nsh61-roselle-reader.md`
 */

export type RossiReaderLayoutMode = "paged" | "vertical";

export type RossiReaderPanelId =
  | "sort"
  | "zoom"
  | "rotate"
  | "layout"
  | "slideshow"
  | "magnifier"
  | "upscale"
  | "translate";

export type RossiReaderSortOrder = "name_asc" | "name_desc" | "natural";

export type RossiReaderFitMode = "contain" | "fit_width" | "fit_height" | "original";

export const ROSSI_PREFETCH_FORWARD_WINDOW = 8;
export const ROSSI_PREFETCH_BACKWARD_WINDOW = 4;
export const ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY = 3;

export const ROSSI_ZOOM_MIN = 0.5;
export const ROSSI_ZOOM_MAX = 8.0;
export const ROSSI_ZOOM_DEFAULT = 1.0;

export const ROSSI_TOP_BAR_HORIZONTAL_MARGIN = 8;
export const ROSSI_MOBILE_BREAKPOINT_WIDTH = 520;
export const ROSSI_BOTTOM_BAR_EXPAND_START = 600;
export const ROSSI_BOTTOM_BAR_MIN_WIDTH = 580;
export const ROSSI_BOTTOM_BAR_MAX_WIDTH = 880;
export const ROSSI_BOTTOM_BAR_GROWTH_SLOPE = 0.45;
export const ROSSI_BOTTOM_BAR_OUTER_MARGIN = 10;

export const ROSSI_DEFAULT_ESTIMATED_PAGE_HEIGHT = 720;
export const ROSSI_DEFAULT_PAGE_GAP = 8;

export interface RossiReaderPageMeta {
  readonly id: string;
  readonly index?: number;
  readonly title?: string;
  readonly src?: string;
  readonly fileName?: string;
  readonly width?: number;
  readonly height?: number;
  readonly fileSizeBytes?: number;
  readonly format?: string;
  readonly artistName?: string;
  readonly tags?: readonly string[];
  readonly sourceUrl?: string;
  readonly caption?: string;
  readonly thumbnailUrl?: string;
  readonly bookmarked?: boolean;
}

export interface RossiExternalActionItem {
  readonly id: string;
  readonly label: string;
  readonly tooltip?: string;
  readonly active?: boolean;
  readonly onPress?: () => void;
}

export interface RossiTopBarLayoutSpec {
  readonly availableWidth: number;
  readonly paneWidth: number;
  readonly isMobile: boolean;
  readonly usesSpaciousSplitRow: boolean;
  readonly isSingleRow: boolean;
  readonly rowCount: 1 | 2;
}

export interface RossiBottomBarLayoutSpec {
  readonly maxWidth: number;
  readonly buttonSize: 40 | 44 | 48;
  readonly fusedStripHeight: 84 | 92;
  readonly isCompact: boolean;
  readonly moveSettingsToMoreMenu: boolean;
}

export interface RossiPrefetchTask {
  readonly pageIndex: number;
  readonly direction: "current" | "forward" | "backward";
  readonly distance: number;
  readonly priority: number;
  readonly epoch: number;
}

export interface RossiPrefetchWindowOptions {
  readonly forwardWindow?: number;
  readonly backwardWindow?: number;
  readonly epoch?: number;
  readonly includeCurrent?: boolean;
}

export interface RossiVirtualizedViewportResult {
  readonly startIndex: number;
  readonly endIndex: number;
  readonly visibleIndices: readonly number[];
  readonly totalHeight: number;
  readonly offsetTopPx: number;
  readonly offsetBottomPx: number;
  readonly heights: readonly number[];
}

export interface RossiVirtualizedViewportOptions {
  readonly overscanPx?: number;
  readonly pageGapPx?: number;
  readonly estimatedPageHeight?: number;
  readonly viewportWidth?: number;
}

export interface RossiZoomPanTransform {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly rotationDeg: number;
}

export interface RossiViewportSnapshot {
  readonly pageIndex: number;
  readonly totalPages: number;
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly rotationDeg: number;
}

export interface RossiImageDetailPayload {
  readonly id: string;
  readonly pageIndex: number;
  readonly title?: string;
  readonly src?: string;
  readonly fileName?: string;
  readonly width?: number;
  readonly height?: number;
  readonly fileSizeBytes?: number;
  readonly format?: string;
  readonly artistName?: string;
  readonly tags?: readonly string[];
  readonly sourceUrl?: string;
  readonly bookmarked?: boolean;
  readonly viewport: RossiViewportSnapshot;
}

export interface RossiReaderIsolatedState {
  readonly pageIndex: number;
  readonly totalPages: number;
  readonly epoch: number;
  readonly transform: RossiZoomPanTransform;
  readonly chromeRevision: number;
  readonly transformRevision: number;
}

export function clampRossiPageIndex(index: number, totalPages: number): number {
  if (!Number.isFinite(totalPages) || totalPages <= 0) return 0;
  const maxIndex = Math.max(0, Math.floor(totalPages) - 1);
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(maxIndex, Math.floor(index)));
}

export function clampRossiZoom(
  zoom: number,
  min: number = ROSSI_ZOOM_MIN,
  max: number = ROSSI_ZOOM_MAX,
): number {
  if (!Number.isFinite(zoom)) return ROSSI_ZOOM_DEFAULT;
  return Math.max(min, Math.min(max, Math.round(zoom * 100) / 100));
}

export function normalizeRossiRotationDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const mod = Math.round(deg) % 360;
  const normalized = mod < 0 ? mod + 360 : mod;
  return normalized === 0 ? 0 : normalized;
}

/**
 * Exact top bar breakpoint mapping from Rossi `reader_toolbar_rows_part.dart`.
 */
export function resolveRossiTopBarLayout(
  availableWidth: number,
  hasExternalActions: boolean = false,
): RossiTopBarLayoutSpec {
  const safeWidth = Number.isFinite(availableWidth) && availableWidth > 0 ? availableWidth : 1280;
  const paneWidth = safeWidth + ROSSI_TOP_BAR_HORIZONTAL_MARGIN * 2;
  const isMobile = safeWidth < ROSSI_MOBILE_BREAKPOINT_WIDTH;
  const usesSpaciousSplitRow = isMobile
    ? false
    : hasExternalActions
      ? paneWidth >= 600 && paneWidth < 1560
      : paneWidth >= 880 && paneWidth < 1320;
  const isSingleRow = !isMobile && !usesSpaciousSplitRow && (hasExternalActions ? paneWidth >= 1560 : paneWidth >= 1320);

  return {
    availableWidth: safeWidth,
    paneWidth,
    isMobile,
    usesSpaciousSplitRow,
    isSingleRow,
    rowCount: isSingleRow ? 1 : 2,
  };
}

/**
 * Exact bottom bar max width mapping from Rossi `bottom.dart`:
 * `w < 600` -> full width minus `10dp` horizontal margins;
 * `w >= 600` -> `clamp(580 + (w - 600) * 0.45, 580, 880)`.
 */
export function resolveRossiBottomBarMaxWidth(viewportWidth: number): number {
  const safeWidth = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1280;
  if (safeWidth < ROSSI_BOTTOM_BAR_EXPAND_START) {
    return Math.max(0, safeWidth - ROSSI_BOTTOM_BAR_OUTER_MARGIN * 2);
  }
  const linear = ROSSI_BOTTOM_BAR_MIN_WIDTH + (safeWidth - ROSSI_BOTTOM_BAR_EXPAND_START) * ROSSI_BOTTOM_BAR_GROWTH_SLOPE;
  return Math.max(
    ROSSI_BOTTOM_BAR_MIN_WIDTH,
    Math.min(ROSSI_BOTTOM_BAR_MAX_WIDTH, Math.round(linear)),
  );
}

/**
 * Exact bottom bar sizing & overflow rule from Rossi `reader_bottom_toolbar.dart`
 * and `bottom_controls_layout_part.dart`.
 */
export function resolveRossiBottomBarLayout(
  viewportWidth: number,
  hasExternalActions: boolean = false,
): RossiBottomBarLayoutSpec {
  const safeWidth = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1280;
  const isCompact = safeWidth < ROSSI_BOTTOM_BAR_EXPAND_START;
  const isUltraNarrowExternal = safeWidth < 400 && hasExternalActions;
  const buttonSize: 40 | 44 | 48 = isUltraNarrowExternal ? 40 : isCompact ? 44 : 48;
  const fusedStripHeight: 84 | 92 = isCompact ? 84 : 92;

  return {
    maxWidth: resolveRossiBottomBarMaxWidth(safeWidth),
    buttonSize,
    fusedStripHeight,
    isCompact,
    moveSettingsToMoreMenu: isCompact && hasExternalActions,
  };
}

/**
 * Interleaved neighbor page prefetch schedule aligned with Roselle / Rossi
 * `PrefetchHub` (`FORWARD = 8`, `BACKWARD = 4`).
 * Foreground/current page receives priority 0; forward/backward interleave outward.
 */
export function computePrefetchWindow(
  currentIndex: number,
  totalPages: number,
  options: RossiPrefetchWindowOptions = {},
): readonly RossiPrefetchTask[] {
  if (!Number.isFinite(totalPages) || totalPages <= 0) return [];
  const total = Math.floor(totalPages);
  const current = clampRossiPageIndex(currentIndex, total);
  const forwardWindow = Math.max(0, Math.floor(options.forwardWindow ?? ROSSI_PREFETCH_FORWARD_WINDOW));
  const backwardWindow = Math.max(0, Math.floor(options.backwardWindow ?? ROSSI_PREFETCH_BACKWARD_WINDOW));
  const epoch = Math.floor(options.epoch ?? 0);

  const tasks: RossiPrefetchTask[] = [];
  if (options.includeCurrent) {
    tasks.push({ pageIndex: current, direction: "current", distance: 0, priority: 0, epoch });
  }

  let priority = tasks.length;
  const maxDistance = Math.max(forwardWindow, backwardWindow);
  for (let d = 1; d <= maxDistance; d++) {
    if (d <= forwardWindow) {
      const nextIdx = current + d;
      if (nextIdx < total) {
        tasks.push({ pageIndex: nextIdx, direction: "forward", distance: d, priority: priority++, epoch });
      }
    }
    if (d <= backwardWindow) {
      const prevIdx = current - d;
      if (prevIdx >= 0) {
        tasks.push({ pageIndex: prevIdx, direction: "backward", distance: d, priority: priority++, epoch });
      }
    }
  }
  return tasks;
}

/**
 * Limits concurrent online/external prefetch requests (`MAX_ONLINE_CONCURRENCY = 3`)
 * and deduplicates already-requested keys.
 */
export function selectNextPrefetchBatch(
  tasks: readonly RossiPrefetchTask[],
  requestedKeys: ReadonlySet<string>,
  maxConcurrency: number = ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
): readonly RossiPrefetchTask[] {
  const limit = Math.max(0, Math.floor(maxConcurrency));
  if (limit === 0 || tasks.length === 0) return [];

  const batch: RossiPrefetchTask[] = [];
  for (const task of tasks) {
    const key = `${task.epoch}:${task.pageIndex}`;
    if (requestedKeys.has(key)) continue;
    batch.push(task);
    if (batch.length >= limit) break;
  }
  return batch;
}

export function isStalePrefetchResult(resultEpoch: number, currentEpoch: number): boolean {
  return resultEpoch !== currentEpoch;
}

/**
 * Computes virtualized viewport slice for vertical/webtoon reading with
 * zero-jitter persisted aspect-ratio / estimated-height fallback.
 */
export function computeVirtualizedViewport(
  pages: readonly RossiReaderPageMeta[],
  scrollY: number,
  viewportHeight: number,
  options: RossiVirtualizedViewportOptions = {},
): RossiVirtualizedViewportResult {
  const count = pages.length;
  if (count === 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      visibleIndices: [],
      totalHeight: 0,
      offsetTopPx: 0,
      offsetBottomPx: 0,
      heights: [],
    };
  }

  const gap = Math.max(0, options.pageGapPx ?? ROSSI_DEFAULT_PAGE_GAP);
  const estimated = Math.max(40, options.estimatedPageHeight ?? ROSSI_DEFAULT_ESTIMATED_PAGE_HEIGHT);
  const safeViewportH = Math.max(1, Number.isFinite(viewportHeight) ? viewportHeight : 800);
  const overscan = Math.max(0, options.overscanPx ?? Math.round(safeViewportH * 0.75));
  const safeScrollY = Math.max(0, Number.isFinite(scrollY) ? scrollY : 0);
  const widthRef = options.viewportWidth && options.viewportWidth > 0 ? options.viewportWidth : undefined;

  const heights: number[] = new Array(count);
  const tops: number[] = new Array(count);
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const page = pages[i];
    let h = estimated;
    if (page.width && page.height && page.width > 0 && page.height > 0 && widthRef) {
      h = Math.max(120, Math.round((page.height / page.width) * widthRef));
    } else if (page.width === undefined && page.height && page.height > 0) {
      h = Math.max(120, Math.round(page.height));
    }
    tops[i] = cursor;
    heights[i] = h;
    cursor += h + (i < count - 1 ? gap : 0);
  }
  const totalHeight = cursor;

  const minVisibleY = Math.max(0, safeScrollY - overscan);
  const maxVisibleY = Math.min(totalHeight, safeScrollY + safeViewportH + overscan);

  let startIndex = count - 1;
  for (let i = 0; i < count; i++) {
    if (tops[i] + heights[i] >= minVisibleY) {
      startIndex = i;
      break;
    }
  }

  let endIndex = startIndex;
  for (let i = startIndex; i < count; i++) {
    endIndex = i;
    if (tops[i] > maxVisibleY) {
      break;
    }
  }

  const visibleIndices: number[] = [];
  for (let i = startIndex; i <= endIndex; i++) {
    visibleIndices.push(i);
  }

  const offsetTopPx = tops[startIndex] ?? 0;
  const lastBottom = (tops[endIndex] ?? 0) + (heights[endIndex] ?? 0);
  const offsetBottomPx = Math.max(0, totalHeight - lastBottom);

  return {
    startIndex,
    endIndex,
    visibleIndices,
    totalHeight,
    offsetTopPx,
    offsetBottomPx,
    heights,
  };
}

/**
 * Pure zoom/pan isolation updater: increments only `transformRevision` while
 * keeping `chromeRevision` unchanged so chrome bars never re-render during
 * zoom/pan gestures.
 */
export function updateZoomPanIsolated(
  state: RossiReaderIsolatedState,
  patch: Partial<RossiZoomPanTransform>,
): RossiReaderIsolatedState {
  const nextTransform: RossiZoomPanTransform = {
    zoom: patch.zoom !== undefined ? clampRossiZoom(patch.zoom) : state.transform.zoom,
    panX: patch.panX !== undefined && Number.isFinite(patch.panX) ? patch.panX : state.transform.panX,
    panY: patch.panY !== undefined && Number.isFinite(patch.panY) ? patch.panY : state.transform.panY,
    rotationDeg:
      patch.rotationDeg !== undefined
        ? normalizeRossiRotationDeg(patch.rotationDeg)
        : state.transform.rotationDeg,
  };
  return {
    ...state,
    transform: nextTransform,
    transformRevision: state.transformRevision + 1,
  };
}

/**
 * Computes spread page indices for single or double-page reading with RTL order.
 */
export function resolveVisibleSpreadIndices(
  currentIndex: number,
  totalPages: number,
  doublePage: boolean,
  rtl: boolean,
): readonly number[] {
  if (totalPages <= 0) return [];
  const current = clampRossiPageIndex(currentIndex, totalPages);
  if (!doublePage || totalPages === 1) return [current];
  const pairStart = current % 2 === 0 ? current : current - 1;
  const indices = pairStart + 1 < totalPages ? [pairStart, pairStart + 1] : [pairStart];
  return rtl ? [...indices].reverse() : indices;
}

/**
 * Builds the `onImageTapDetail` callback payload aligned with NSH-62
 * `PtiloReaderDetailAdapter` (`ReaderDetailImageItem` + `ReaderViewportSnapshot`).
 */
export function buildReaderDetailImagePayload(
  page: RossiReaderPageMeta,
  pageIndex: number,
  totalPages: number,
  transform: Partial<RossiZoomPanTransform> = {},
): RossiImageDetailPayload {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const clampedIdx = clampRossiPageIndex(pageIndex, safeTotal);
  return {
    id: page.id,
    pageIndex: clampedIdx,
    title: page.title ?? page.caption ?? page.fileName ?? `第 ${clampedIdx + 1} 页`,
    src: page.src,
    fileName: page.fileName,
    width: page.width,
    height: page.height,
    fileSizeBytes: page.fileSizeBytes,
    format: page.format,
    artistName: page.artistName,
    tags: page.tags,
    sourceUrl: page.sourceUrl,
    bookmarked: page.bookmarked,
    viewport: {
      pageIndex: clampedIdx,
      totalPages: safeTotal,
      zoom: clampRossiZoom(transform.zoom ?? ROSSI_ZOOM_DEFAULT),
      panX: Number.isFinite(transform.panX) ? transform.panX! : 0,
      panY: Number.isFinite(transform.panY) ? transform.panY! : 0,
      rotationDeg: normalizeRossiRotationDeg(transform.rotationDeg ?? 0),
    },
  };
}

// ---------------------------------------------------------------------------
// Original Rossi reader progress bar, RTL slider & jump-history contracts
// References:
// - `vendor/rossi/lib/page/comic_read/widgets/controls/slider.dart`
// - `vendor/rossi/lib/page/comic_read/widgets/overlay/reader_progress_bar.dart`
// - `vendor/rossi/lib/page/comic_read/widgets/overlay/page_count.dart`
// ---------------------------------------------------------------------------

export const ROSSI_SLIDER_DISCRETE_TICK_MAX = 36;
export const ROSSI_EDGE_PROGRESS_BAR_HEIGHT = 3;
export const ROSSI_EDGE_PROGRESS_BAR_DURATION_MS = 300;
export const ROSSI_JUMP_HISTORY_MAX_DEPTH = 20;

export interface RossiJumpHistoryState {
  readonly backStack: readonly number[];
  readonly forwardStack: readonly number[];
}

export interface RossiJumpHistoryMark {
  readonly pageIndex: number;
  readonly kind: "back" | "forward";
  readonly leftPercent: number;
}

/**
 * Maps reading direction (`rtl` = 左开) to NSH layout direction so the progress
 * slider, edge progress bar, and trailing controls mirror natively.
 */
export function resolveRossiProgressDirection(rtl: boolean): "rtl" | "ltr" {
  return rtl ? "rtl" : "ltr";
}

/**
 * Converts a 0-based page index into a 1-based slider value (`1..totalPages`)
 * so M3 Slider `valueIndicator` displays human-readable page numbers.
 */
export function pageIndexToSliderValue(pageIndex: number, totalPages: number): number {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return 1;
  return clampRossiPageIndex(pageIndex, totalPages) + 1;
}

/**
 * Converts a 1-based slider value back into a clamped 0-based page index.
 */
export function sliderValueToPageIndex(sliderValue: number, totalPages: number): number {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return 0;
  if (!Number.isFinite(sliderValue)) return 0;
  return clampRossiPageIndex(Math.round(sliderValue) - 1, totalPages);
}

/**
 * Normalized `[0, 1]` reading progress ratio used by the horizontal slider
 * track and floating drag preview (`0` at first page, `1` at last page).
 */
export function computeRossiProgressRatio(pageIndex: number, totalPages: number): number {
  if (!Number.isFinite(totalPages) || totalPages <= 0) return 0;
  const total = Math.floor(totalPages);
  if (total <= 1) return 1;
  const clamped = clampRossiPageIndex(pageIndex, total);
  return clamped / (total - 1);
}

/**
 * Exact 1-based reading progress ratio for the bottom edge progress bar,
 * matching original Rossi `overlay/reader_progress_bar.dart` (`displayPage / totalPages`).
 * First page starts at `1 / totalPages` (always visible), last page reaches `1`.
 */
export function computeRossiEdgeProgressRatio(pageIndex: number, totalPages: number): number {
  if (!Number.isFinite(totalPages) || totalPages <= 0) return 0;
  const total = Math.floor(totalPages);
  const displayPage = clampRossiPageIndex(pageIndex, total) + 1;
  return Math.max(0, Math.min(1, displayPage / total));
}

/**
 * Physical left-to-right percentage (`0..100`) for a page along the horizontal
 * progress track. In RTL (左开), page 1 sits at `100%` (right) and the final
 * page sits at `0%` (left).
 */
export function computeRossiTrackPositionPercent(
  pageIndex: number,
  totalPages: number,
  rtl: boolean,
): number {
  const ratio = computeRossiProgressRatio(pageIndex, totalPages);
  const raw = rtl ? (1 - ratio) * 100 : ratio * 100;
  return Math.max(0, Math.min(100, Math.round(raw * 100) / 100));
}

/**
 * Matches Rossi `slider.dart`: show discrete tick marks along the slider track
 * when there are multiple pages and count stays within the readable threshold.
 */
export function shouldShowRossiSliderTicks(totalPages: number): boolean {
  return Number.isFinite(totalPages) && totalPages > 1 && totalPages <= ROSSI_SLIDER_DISCRETE_TICK_MAX;
}

export function createRossiJumpHistory(): RossiJumpHistoryState {
  return { backStack: [], forwardStack: [] };
}

/**
 * Records a non-adjacent jump (`|toPage - fromPage| > 1`) into the back stack,
 * clearing forward history and capping stack depth to `ROSSI_JUMP_HISTORY_MAX_DEPTH`.
 */
export function recordRossiJump(
  history: RossiJumpHistoryState,
  fromPage: number,
  toPage: number,
  totalPages: number,
): RossiJumpHistoryState {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return history;
  const from = clampRossiPageIndex(fromPage, totalPages);
  const to = clampRossiPageIndex(toPage, totalPages);
  if (Math.abs(to - from) <= 1) return history;
  const last = history.backStack[history.backStack.length - 1];
  const nextBack =
    last === from
      ? history.backStack
      : [...history.backStack, from].slice(-ROSSI_JUMP_HISTORY_MAX_DEPTH);
  return { backStack: nextBack, forwardStack: [] };
}

export function stepRossiJumpBack(
  history: RossiJumpHistoryState,
  currentPage: number,
  totalPages: number,
): { readonly history: RossiJumpHistoryState; readonly targetPage: number | null } {
  if (history.backStack.length === 0 || !Number.isFinite(totalPages) || totalPages <= 1) {
    return { history, targetPage: null };
  }
  const target = clampRossiPageIndex(history.backStack[history.backStack.length - 1], totalPages);
  const current = clampRossiPageIndex(currentPage, totalPages);
  const nextBack = history.backStack.slice(0, -1);
  const lastForward = history.forwardStack[history.forwardStack.length - 1];
  const nextForward =
    lastForward === current
      ? history.forwardStack
      : [...history.forwardStack, current].slice(-ROSSI_JUMP_HISTORY_MAX_DEPTH);
  return {
    history: { backStack: nextBack, forwardStack: nextForward },
    targetPage: target,
  };
}

export function stepRossiJumpForward(
  history: RossiJumpHistoryState,
  currentPage: number,
  totalPages: number,
): { readonly history: RossiJumpHistoryState; readonly targetPage: number | null } {
  if (history.forwardStack.length === 0 || !Number.isFinite(totalPages) || totalPages <= 1) {
    return { history, targetPage: null };
  }
  const target = clampRossiPageIndex(history.forwardStack[history.forwardStack.length - 1], totalPages);
  const current = clampRossiPageIndex(currentPage, totalPages);
  const nextForward = history.forwardStack.slice(0, -1);
  const lastBack = history.backStack[history.backStack.length - 1];
  const nextBack =
    lastBack === current
      ? history.backStack
      : [...history.backStack, current].slice(-ROSSI_JUMP_HISTORY_MAX_DEPTH);
  return {
    history: { backStack: nextBack, forwardStack: nextForward },
    targetPage: target,
  };
}

/**
 * Projects unique jump-history positions onto the horizontal slider track,
 * mirroring coordinates automatically when `rtl` (左开) is enabled.
 */
export function collectRossiJumpHistoryMarks(
  history: RossiJumpHistoryState,
  currentPage: number,
  totalPages: number,
  rtl: boolean,
): readonly RossiJumpHistoryMark[] {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return [];
  const current = clampRossiPageIndex(currentPage, totalPages);
  const seen = new Set<number>([current]);
  const marks: RossiJumpHistoryMark[] = [];

  for (let i = history.backStack.length - 1; i >= 0; i--) {
    const idx = clampRossiPageIndex(history.backStack[i], totalPages);
    if (seen.has(idx)) continue;
    seen.add(idx);
    marks.push({
      pageIndex: idx,
      kind: "back",
      leftPercent: computeRossiTrackPositionPercent(idx, totalPages, rtl),
    });
  }
  for (let i = history.forwardStack.length - 1; i >= 0; i--) {
    const idx = clampRossiPageIndex(history.forwardStack[i], totalPages);
    if (seen.has(idx)) continue;
    seen.add(idx);
    marks.push({
      pageIndex: idx,
      kind: "forward",
      leftPercent: computeRossiTrackPositionPercent(idx, totalPages, rtl),
    });
  }
  return marks;
}

