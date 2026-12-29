import { expect, test } from "nsh/test";
import {
  resolveChromeVisibilityForPosture,
  resolvePostureForWorkspaceChange,
  resolvePostureTransition,
} from "../packages/reader-kit/src/posture";
import {
  ROSSI_BOTTOM_BAR_EXPAND_START,
  ROSSI_BOTTOM_BAR_GROWTH_SLOPE,
  ROSSI_BOTTOM_BAR_MAX_WIDTH,
  ROSSI_BOTTOM_BAR_MIN_WIDTH,
  ROSSI_BOTTOM_BAR_OUTER_MARGIN,
  ROSSI_MOBILE_BREAKPOINT_WIDTH,
  ROSSI_PREFETCH_BACKWARD_WINDOW,
  ROSSI_PREFETCH_FORWARD_WINDOW,
  ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
  ROSSI_TOP_BAR_HORIZONTAL_MARGIN,
  ROSSI_ZOOM_DEFAULT,
  ROSSI_ZOOM_MAX,
  ROSSI_ZOOM_MIN,
  buildReaderDetailImagePayload,
  clampRossiPageIndex,
  clampRossiZoom,
  computePrefetchWindow,
  computeVirtualizedViewport,
  isStalePrefetchResult,
  normalizeRossiRotationDeg,
  resolveRossiBottomBarLayout,
  resolveRossiBottomBarMaxWidth,
  resolveRossiTopBarLayout,
  resolveVisibleSpreadIndices,
  selectNextPrefetchBatch,
  updateZoomPanIsolated,
  type RossiReaderIsolatedState,
  type RossiReaderPageMeta,
} from "../packages/reader-kit/src/rossi/rossi_reader_contract";

function makePages(count: number, override?: Partial<RossiReaderPageMeta>): RossiReaderPageMeta[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `page-${i + 1}`,
    index: i,
    fileName: `00${i + 1}.png`,
    width: 1200,
    height: 1800,
    ...override,
  }));
}

test("top bar layout breakpoints match Rossi reader_toolbar_rows_part.dart contract", () => {
  expect(ROSSI_TOP_BAR_HORIZONTAL_MARGIN).toBe(8);
  expect(ROSSI_MOBILE_BREAKPOINT_WIDTH).toBe(520);

  // Mobile (< 520px): always 2 rows, never spacious split or single row.
  const mobile = resolveRossiTopBarLayout(519, true);
  expect(mobile).toEqual({
    availableWidth: 519,
    paneWidth: 535,
    isMobile: true,
    usesSpaciousSplitRow: false,
    isSingleRow: false,
    rowCount: 2,
  });

  // At 520px (paneWidth 536): exits mobile, still below both split thresholds.
  expect(resolveRossiTopBarLayout(520, false)).toEqual({
    availableWidth: 520,
    paneWidth: 536,
    isMobile: false,
    usesSpaciousSplitRow: false,
    isSingleRow: false,
    rowCount: 2,
  });
  expect(resolveRossiTopBarLayout(520, true).usesSpaciousSplitRow).toBe(false);

  // Without external actions: split [880, 1320), single [1320, +inf).
  expect(resolveRossiTopBarLayout(863, false).paneWidth).toBe(879);
  expect(resolveRossiTopBarLayout(863, false).usesSpaciousSplitRow).toBe(false);
  expect(resolveRossiTopBarLayout(864, false).paneWidth).toBe(880);
  expect(resolveRossiTopBarLayout(864, false).usesSpaciousSplitRow).toBe(true);
  expect(resolveRossiTopBarLayout(1303, false).paneWidth).toBe(1319);
  expect(resolveRossiTopBarLayout(1303, false).isSingleRow).toBe(false);
  expect(resolveRossiTopBarLayout(1304, false).paneWidth).toBe(1320);
  expect(resolveRossiTopBarLayout(1304, false).isSingleRow).toBe(true);
  expect(resolveRossiTopBarLayout(1304, false).rowCount).toBe(1);

  // With external actions: split [600, 1560), single [1560, +inf).
  expect(resolveRossiTopBarLayout(583, true).paneWidth).toBe(599);
  expect(resolveRossiTopBarLayout(583, true).usesSpaciousSplitRow).toBe(false);
  expect(resolveRossiTopBarLayout(584, true).paneWidth).toBe(600);
  expect(resolveRossiTopBarLayout(584, true).usesSpaciousSplitRow).toBe(true);
  expect(resolveRossiTopBarLayout(1543, true).paneWidth).toBe(1559);
  expect(resolveRossiTopBarLayout(1543, true).isSingleRow).toBe(false);
  expect(resolveRossiTopBarLayout(1544, true).paneWidth).toBe(1560);
  expect(resolveRossiTopBarLayout(1544, true).isSingleRow).toBe(true);
  expect(resolveRossiTopBarLayout(1544, true).rowCount).toBe(1);

  // Invalid widths fall back to 1280px (paneWidth 1296).
  for (const invalid of [0, -100, Number.NaN, Number.POSITIVE_INFINITY]) {
    const spec = resolveRossiTopBarLayout(invalid, false);
    expect(spec.availableWidth).toBe(1280);
    expect(spec.paneWidth).toBe(1296);
    expect(spec.usesSpaciousSplitRow).toBe(true);
    expect(spec.rowCount).toBe(2);
  }
});

test("bottom bar width curve and compact overflow rules match Rossi bottom.dart", () => {
  expect(ROSSI_BOTTOM_BAR_EXPAND_START).toBe(600);
  expect(ROSSI_BOTTOM_BAR_MIN_WIDTH).toBe(580);
  expect(ROSSI_BOTTOM_BAR_MAX_WIDTH).toBe(880);
  expect(ROSSI_BOTTOM_BAR_GROWTH_SLOPE).toBe(0.45);
  expect(ROSSI_BOTTOM_BAR_OUTER_MARGIN).toBe(10);

  // Below 600px: full width minus 2 * 10px margin, clamped at 0.
  expect(resolveRossiBottomBarMaxWidth(15)).toBe(0);
  expect(resolveRossiBottomBarMaxWidth(390)).toBe(370);
  expect(resolveRossiBottomBarMaxWidth(599)).toBe(579);

  // At/above 600px: clamp(580 + (w - 600) * 0.45, 580, 880).
  expect(resolveRossiBottomBarMaxWidth(600)).toBe(580);
  expect(resolveRossiBottomBarMaxWidth(800)).toBe(670);
  expect(resolveRossiBottomBarMaxWidth(1000)).toBe(760);
  expect(resolveRossiBottomBarMaxWidth(1267)).toBe(880);
  expect(resolveRossiBottomBarMaxWidth(1920)).toBe(880);
  expect(resolveRossiBottomBarMaxWidth(Number.NaN)).toBe(880);

  // Sizing & overflow matrix.
  expect(resolveRossiBottomBarLayout(399, true)).toEqual({
    maxWidth: 379,
    buttonSize: 40,
    fusedStripHeight: 84,
    isCompact: true,
    moveSettingsToMoreMenu: true,
  });
  expect(resolveRossiBottomBarLayout(399, false)).toEqual({
    maxWidth: 379,
    buttonSize: 44,
    fusedStripHeight: 84,
    isCompact: true,
    moveSettingsToMoreMenu: false,
  });
  expect(resolveRossiBottomBarLayout(400, true)).toEqual({
    maxWidth: 380,
    buttonSize: 44,
    fusedStripHeight: 84,
    isCompact: true,
    moveSettingsToMoreMenu: true,
  });
  expect(resolveRossiBottomBarLayout(600, true)).toEqual({
    maxWidth: 580,
    buttonSize: 48,
    fusedStripHeight: 92,
    isCompact: false,
    moveSettingsToMoreMenu: false,
  });
});

test("four-posture chrome visibility and workspace transition rules", () => {
  expect(resolveChromeVisibilityForPosture("bar_only", true)).toEqual({
    topBar: false,
    bottomBar: true,
    compactBottomBar: false,
  });
  expect(resolveChromeVisibilityForPosture("bar_only", false)).toEqual({
    topBar: false,
    bottomBar: true,
    compactBottomBar: false,
  });
  expect(resolveChromeVisibilityForPosture("mini_dock", false)).toEqual({
    topBar: false,
    bottomBar: true,
    compactBottomBar: true,
  });
  expect(resolveChromeVisibilityForPosture("docked", true)).toEqual({
    topBar: true,
    bottomBar: true,
    compactBottomBar: false,
  });
  expect(resolveChromeVisibilityForPosture("docked", false)).toEqual({
    topBar: false,
    bottomBar: false,
    compactBottomBar: false,
  });
  expect(resolveChromeVisibilityForPosture("focus", true)).toEqual({
    topBar: true,
    bottomBar: true,
    compactBottomBar: false,
  });
  expect(resolveChromeVisibilityForPosture("focus", false)).toEqual({
    topBar: false,
    bottomBar: false,
    compactBottomBar: false,
  });

  expect(resolvePostureForWorkspaceChange("docked", true)).toBe("mini_dock");
  expect(resolvePostureForWorkspaceChange("docked", false)).toBe("docked");
  expect(resolvePostureForWorkspaceChange("focus", true)).toBe("focus");
  expect(resolvePostureForWorkspaceChange("bar_only", true)).toBe("bar_only");

  const yielded = resolvePostureTransition("docked", true);
  expect(yielded).toEqual({ posture: "mini_dock", previousPosture: "docked" });
  expect(resolvePostureTransition(yielded.posture, false, yielded.previousPosture)).toEqual({
    posture: "docked",
    previousPosture: null,
  });
  expect(resolvePostureTransition("mini_dock", false, null)).toEqual({
    posture: "mini_dock",
    previousPosture: null,
  });
});

test("clamp, rotation, and isolated zoom/pan state preserve chromeRevision", () => {
  expect(clampRossiPageIndex(3, 0)).toBe(0);
  expect(clampRossiPageIndex(-5, 10)).toBe(0);
  expect(clampRossiPageIndex(2.9, 10)).toBe(2);
  expect(clampRossiPageIndex(99, 10)).toBe(9);
  expect(clampRossiPageIndex(Number.NaN, 10)).toBe(0);

  expect(clampRossiZoom(0.1)).toBe(ROSSI_ZOOM_MIN);
  expect(clampRossiZoom(12)).toBe(ROSSI_ZOOM_MAX);
  expect(clampRossiZoom(Number.NaN)).toBe(ROSSI_ZOOM_DEFAULT);
  expect(clampRossiZoom(1.234)).toBe(1.23);
  expect(clampRossiZoom(1.236)).toBe(1.24);

  expect(normalizeRossiRotationDeg(0)).toBe(0);
  expect(normalizeRossiRotationDeg(90)).toBe(90);
  expect(normalizeRossiRotationDeg(-90)).toBe(270);
  expect(normalizeRossiRotationDeg(450)).toBe(90);
  expect(normalizeRossiRotationDeg(Number.NaN)).toBe(0);

  const initial: RossiReaderIsolatedState = {
    pageIndex: 4,
    totalPages: 20,
    epoch: 2,
    transform: { zoom: 1, panX: 0, panY: 0, rotationDeg: 0 },
    chromeRevision: 7,
    transformRevision: 10,
  };

  const zoomed = updateZoomPanIsolated(initial, {
    zoom: 99,
    panX: 48,
    panY: -24,
    rotationDeg: -90,
  });
  expect(zoomed.chromeRevision).toBe(7);
  expect(zoomed.transformRevision).toBe(11);
  expect(zoomed.transform).toEqual({
    zoom: ROSSI_ZOOM_MAX,
    panX: 48,
    panY: -24,
    rotationDeg: 270,
  });
  // Input object remains immutable.
  expect(initial.transformRevision).toBe(10);
  expect(initial.transform.zoom).toBe(1);

  // Non-finite pan deltas are ignored rather than corrupting transform state.
  const ignoredPan = updateZoomPanIsolated(zoomed, {
    panX: Number.NaN,
    panY: Number.POSITIVE_INFINITY,
  });
  expect(ignoredPan.transform.panX).toBe(48);
  expect(ignoredPan.transform.panY).toBe(-24);
  expect(ignoredPan.chromeRevision).toBe(7);
  expect(ignoredPan.transformRevision).toBe(12);
});

test("spread ordering and detail payload builder cover RTL and fallback metadata", () => {
  expect(resolveVisibleSpreadIndices(0, 0, true, false)).toEqual([]);
  expect(resolveVisibleSpreadIndices(0, 1, true, true)).toEqual([0]);
  expect(resolveVisibleSpreadIndices(3, 10, false, true)).toEqual([3]);
  expect(resolveVisibleSpreadIndices(3, 10, true, false)).toEqual([2, 3]);
  expect(resolveVisibleSpreadIndices(3, 10, true, true)).toEqual([3, 2]);
  // Odd final page renders alone without an out-of-bounds partner.
  expect(resolveVisibleSpreadIndices(4, 5, true, true)).toEqual([4]);

  const fallbackPayload = buildReaderDetailImagePayload(
    { id: "p-2", fileName: "002.webp", width: 800, height: 1200 },
    1,
    5,
    { zoom: 2.5, panX: 12, panY: Number.NaN, rotationDeg: 450 },
  );
  expect(fallbackPayload.title).toBe("002.webp");
  expect(fallbackPayload.viewport).toEqual({
    pageIndex: 1,
    totalPages: 5,
    zoom: 2.5,
    panX: 12,
    panY: 0,
    rotationDeg: 90,
  });

  const genericTitle = buildReaderDetailImagePayload({ id: "p-1" }, 0, 0);
  expect(genericTitle.title).toBe("第 1 页");
  expect(genericTitle.viewport.totalPages).toBe(1);
});

test("prefetch scheduler and vertical viewport virtualization invariants", () => {
  expect(ROSSI_PREFETCH_FORWARD_WINDOW).toBe(8);
  expect(ROSSI_PREFETCH_BACKWARD_WINDOW).toBe(4);
  expect(ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY).toBe(3);

  const tasks = computePrefetchWindow(5, 20, { epoch: 3, includeCurrent: true });
  expect(tasks[0]).toEqual({
    pageIndex: 5,
    direction: "current",
    distance: 0,
    priority: 0,
    epoch: 3,
  });
  // Interleaves forward (+d) and backward (-d) outward.
  expect(tasks.slice(1, 5).map((t) => t.pageIndex)).toEqual([6, 4, 7, 3]);
  expect(tasks.filter((t) => t.direction === "forward").length).toBe(8);
  expect(tasks.filter((t) => t.direction === "backward").length).toBe(4);

  const requested = new Set<string>(["3:5", "3:6"]);
  const batch = selectNextPrefetchBatch(tasks, requested);
  expect(batch.map((t) => t.pageIndex)).toEqual([4, 7, 3]);
  expect(selectNextPrefetchBatch(tasks, requested, 0)).toEqual([]);
  expect(isStalePrefetchResult(2, 3)).toBe(true);
  expect(isStalePrefetchResult(3, 3)).toBe(false);

  expect(computeVirtualizedViewport([], 0, 800)).toEqual({
    startIndex: 0,
    endIndex: -1,
    visibleIndices: [],
    totalHeight: 0,
    offsetTopPx: 0,
    offsetBottomPx: 0,
    heights: [],
  });

  const pages = makePages(10); // 1200x1800 -> aspect 1.5
  const slice = computeVirtualizedViewport(pages, 1200, 800, {
    viewportWidth: 600,
    pageGapPx: 10,
    overscanPx: 0,
  });
  expect(slice.heights[0]).toBe(900);
  expect(slice.totalHeight).toBe(10 * 900 + 9 * 10);
  expect(slice.visibleIndices.length).toBeGreaterThan(0);

  const visibleSpan =
    slice.visibleIndices.reduce((sum, idx) => sum + slice.heights[idx], 0) +
    Math.max(0, slice.visibleIndices.length - 1) * 10;
  expect(slice.offsetTopPx + visibleSpan + slice.offsetBottomPx).toBe(slice.totalHeight);
});
