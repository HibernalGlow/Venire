import { expect, test } from "nsh/test";
import {
  resolveChromeVisibilityForPosture,
  resolvePostureForWorkspaceChange,
  resolvePostureTransition,
  type ReaderPosture,
} from "../packages/reader-kit/src/posture";
import {
  ROSSI_BOTTOM_BAR_EXPAND_START,
  ROSSI_BOTTOM_BAR_GROWTH_SLOPE,
  ROSSI_BOTTOM_BAR_MAX_WIDTH,
  ROSSI_BOTTOM_BAR_MIN_WIDTH,
  ROSSI_BOTTOM_BAR_OUTER_MARGIN,
  ROSSI_MOBILE_BREAKPOINT_WIDTH,
  ROSSI_TOP_BAR_HORIZONTAL_MARGIN,
  ROSSI_ZOOM_DEFAULT,
  ROSSI_ZOOM_MAX,
  ROSSI_ZOOM_MIN,
  buildReaderDetailImagePayload,
  clampRossiZoom,
  normalizeRossiRotationDeg,
  resolveRossiBottomBarLayout,
  resolveRossiBottomBarMaxWidth,
  resolveRossiTopBarLayout,
  updateZoomPanIsolated,
  type RossiReaderFitMode,
  type RossiReaderIsolatedState,
} from "../packages/reader-kit/src/rossi/rossi_reader_contract";
import {
  applyReaderScale,
  type RossiReaderFacade,
} from "../packages/reader-kit/src/rossi/rossi_native_session";
import { originalPoints } from "../packages/reader-kit/src/rossi/rossi_pixel_layout";
import {
  ROSSI_TILE_ZOOM_MAX,
  ROSSI_TILE_ZOOM_MIN,
  computeBaseRect,
  computeDrawnLongPx,
  computeFitRect,
  computeZoomedPlacement,
  planRossiTileComposite,
  type RossiTileFitMode,
} from "../packages/reader-kit/src/rossi/rossi_tile_crop_planner";

function createScaleSpy() {
  const calls: string[] = [];
  const facade: RossiReaderFacade = {
    open: () => 1,
    close: () => {},
    next: () => {},
    prev: () => {},
    goTo: () => {},
    setMode: () => {},
    setDirection: () => {},
    setFit: (fit) => {
      calls.push(`fit:${fit}`);
    },
    rotate: () => {},
    zoomTo: (zoom) => {
      calls.push(`zoom:${zoom}`);
    },
  };
  return { facade, calls };
}

test("tile fit modes compute exact centered placement for contain, cover, stretch, and actual", () => {
  // Portrait image (1000x2000) in landscape viewport (1200x800).
  const contain = computeBaseRect("contain", 1000, 2000, 1200, 800, 1000, 2000, 2);
  expect(contain).toEqual({ x: 400, y: 0, width: 400, height: 800 });
  expect(contain).toEqual(computeFitRect(1000, 2000, 1200, 800));

  // Landscape image (2000x1000) in portrait viewport (600x800).
  const containWide = computeBaseRect("contain", 2000, 1000, 600, 800, 2000, 1000, 1);
  expect(containWide).toEqual({ x: 0, y: 250, width: 600, height: 300 });

  // Cover scales by max(vw/iw, vh/ih) and centers crop overflow evenly.
  const cover = computeBaseRect("cover", 1000, 2000, 1200, 800, 1000, 2000, 2);
  expect(cover).toEqual({ x: 0, y: -800, width: 1200, height: 2400 });

  // Stretch ignores aspect ratio and fills the viewport origin-to-origin.
  const stretch = computeBaseRect("stretch", 1000, 2000, 1200, 800, 1000, 2000, 2);
  expect(stretch).toEqual({ x: 0, y: 0, width: 1200, height: 800 });

  // Actual (1:1 physical pixels) divides full dimensions by pxScale and centers.
  const actual = computeBaseRect("actual", 500, 1000, 1200, 800, 1000, 1200, 2);
  expect(actual).toEqual({ x: 350, y: 100, width: 500, height: 600 });

  // Actual falls back to contain fit when full dimensions or pxScale are invalid.
  expect(computeBaseRect("actual", 1000, 2000, 1200, 800, 0, 2000, 2)).toEqual(contain);
  expect(computeBaseRect("actual", 1000, 2000, 1200, 800, 1000, 2000, 0)).toEqual(contain);
});

test("zoomed placement, drawn long edge, and physical-to-point conversion stay exact", () => {
  const base = computeBaseRect("contain", 1000, 2000, 1200, 800, 1000, 2000, 2);

  // Zoom 2x expands around viewport center and applies pan offsets directly.
  expect(computeZoomedPlacement(base, 1200, 800, 2, 40, -60)).toEqual({
    x: 240,
    y: -460,
    width: 800,
    height: 1600,
  });

  // Invalid zoom falls back to 1; non-finite pan deltas fall back to 0.
  expect(computeZoomedPlacement(base, 1200, 800, 0, Number.NaN, Number.POSITIVE_INFINITY)).toEqual({
    x: 400,
    y: 0,
    width: 400,
    height: 800,
  });
  expect(computeZoomedPlacement(base, 1200, 800, -3, 10, -10)).toEqual({
    x: 410,
    y: -10,
    width: 400,
    height: 800,
  });

  expect(computeDrawnLongPx(base, 2, 2)).toBe(3200);

  // originalPoints converts decoded pixel dimensions into NSH logical points.
  expect(originalPoints(2400, 2)).toBe(1200);
  expect(originalPoints(1500, 1.5)).toBe(1000);
  expect(originalPoints(undefined, 2)).toBeUndefined();
  expect(originalPoints(0, 2)).toBeUndefined();
  expect(originalPoints(-100, 2)).toBeUndefined();
  expect(originalPoints(1200, 0)).toBeUndefined();
  expect(originalPoints(1200, -2)).toBeUndefined();
});

test("applyReaderScale forwards Rossi fit modes and relative zoom in order", () => {
  const defaultSpy = createScaleSpy();
  applyReaderScale(defaultSpy.facade);
  expect(defaultSpy.calls).toEqual(["fit:original", "zoom:1"]);

  const fitModes: readonly RossiReaderFitMode[] = [
    "contain",
    "fit_width",
    "fit_height",
    "original",
  ];
  for (const mode of fitModes) {
    const spy = createScaleSpy();
    applyReaderScale(spy.facade, mode, 1.5);
    expect(spy.calls).toEqual([`fit:${mode}`, "zoom:1.5"]);
  }
});

test("zoom clamping enforces Rossi min/max bounds, rounding, and custom limits", () => {
  expect(ROSSI_ZOOM_MIN).toBe(0.5);
  expect(ROSSI_ZOOM_MAX).toBe(8.0);
  expect(ROSSI_ZOOM_DEFAULT).toBe(1.0);

  // Out-of-range and non-finite inputs.
  expect(clampRossiZoom(0.49)).toBe(ROSSI_ZOOM_MIN);
  expect(clampRossiZoom(0.5)).toBe(0.5);
  expect(clampRossiZoom(8.0)).toBe(8.0);
  expect(clampRossiZoom(8.01)).toBe(ROSSI_ZOOM_MAX);
  expect(clampRossiZoom(-2)).toBe(ROSSI_ZOOM_MIN);
  expect(clampRossiZoom(Number.NaN)).toBe(ROSSI_ZOOM_DEFAULT);
  expect(clampRossiZoom(Number.POSITIVE_INFINITY)).toBe(ROSSI_ZOOM_DEFAULT);
  expect(clampRossiZoom(Number.NEGATIVE_INFINITY)).toBe(ROSSI_ZOOM_DEFAULT);

  // Hundredth rounding.
  expect(clampRossiZoom(1.234)).toBe(1.23);
  expect(clampRossiZoom(1.235)).toBe(1.24);
  expect(clampRossiZoom(2.999)).toBe(3);

  // Custom range override.
  expect(clampRossiZoom(0.5, 1.0, 4.0)).toBe(1.0);
  expect(clampRossiZoom(6.0, 1.0, 4.0)).toBe(4.0);
  expect(clampRossiZoom(2.345, 1.0, 4.0)).toBe(2.35);
});

test("tile composite planner clamps zoom to [0.25, 16.0] across fit modes", () => {
  expect(ROSSI_TILE_ZOOM_MIN).toBe(0.25);
  expect(ROSSI_TILE_ZOOM_MAX).toBe(16.0);

  const modes: readonly RossiTileFitMode[] = ["contain", "cover", "stretch", "actual"];
  for (const fit of modes) {
    const plan = planRossiTileComposite({
      generation: 1,
      fullWidth: 1000,
      fullHeight: 2000,
      viewportWidth: 1200,
      viewportHeight: 800,
      pxScale: 2,
      zoom: 1,
      panX: 0,
      panY: 0,
      fit,
      baseMedia: { uri: "file://page.png", texelWidth: 1000, texelHeight: 2000 },
    });
    expect(plan.usesCanvasForMainImage).toBe(false);
    expect(plan.layers.length).toBeGreaterThanOrEqual(1);
    expect(plan.layers[0].antiBleedApplied).toBe(true);
    expect(plan.layers[0].overflowHidden).toBe(true);
  }

  const lowZoom = planRossiTileComposite({
    generation: 2,
    fullWidth: 1000,
    fullHeight: 1000,
    viewportWidth: 1000,
    viewportHeight: 1000,
    pxScale: 1,
    zoom: 0.01,
    panX: 0,
    panY: 0,
    fit: "contain",
    baseMedia: { uri: "file://page.png", texelWidth: 1000, texelHeight: 1000 },
  });
  expect(lowZoom.placement.width).toBe(1000 * ROSSI_TILE_ZOOM_MIN);
  expect(lowZoom.placement.height).toBe(1000 * ROSSI_TILE_ZOOM_MIN);

  const highZoom = planRossiTileComposite({
    generation: 3,
    fullWidth: 1000,
    fullHeight: 1000,
    viewportWidth: 1000,
    viewportHeight: 1000,
    pxScale: 1,
    zoom: 99,
    panX: 0,
    panY: 0,
    fit: "contain",
    baseMedia: { uri: "file://page.png", texelWidth: 1000, texelHeight: 1000 },
  });
  expect(highZoom.placement.width).toBe(1000 * ROSSI_TILE_ZOOM_MAX);
  expect(highZoom.placement.height).toBe(1000 * ROSSI_TILE_ZOOM_MAX);
});

test("isolated zoom/pan updates and detail snapshot clamp transform without chrome churn", () => {
  const initial: RossiReaderIsolatedState = {
    pageIndex: 2,
    totalPages: 12,
    epoch: 1,
    transform: { zoom: 1, panX: 0, panY: 0, rotationDeg: 0 },
    chromeRevision: 4,
    transformRevision: 0,
  };

  const clampedHigh = updateZoomPanIsolated(initial, {
    zoom: 42,
    panX: 30,
    panY: -15,
    rotationDeg: -90,
  });
  expect(clampedHigh.chromeRevision).toBe(4);
  expect(clampedHigh.transformRevision).toBe(1);
  expect(clampedHigh.transform).toEqual({
    zoom: ROSSI_ZOOM_MAX,
    panX: 30,
    panY: -15,
    rotationDeg: 270,
  });
  expect(initial.transformRevision).toBe(0);

  const clampedLow = updateZoomPanIsolated(clampedHigh, {
    zoom: 0.1,
    panX: Number.NaN,
    panY: Number.NEGATIVE_INFINITY,
    rotationDeg: 450,
  });
  expect(clampedLow.chromeRevision).toBe(4);
  expect(clampedLow.transformRevision).toBe(2);
  expect(clampedLow.transform).toEqual({
    zoom: ROSSI_ZOOM_MIN,
    panX: 30,
    panY: -15,
    rotationDeg: 90,
  });
  expect(normalizeRossiRotationDeg(720)).toBe(0);

  const detail = buildReaderDetailImagePayload(
    { id: "p-5", fileName: "005.png" },
    99,
    5,
    { zoom: 99, panX: Number.NaN, panY: 12, rotationDeg: -180 },
  );
  expect(detail.viewport).toEqual({
    pageIndex: 4,
    totalPages: 5,
    zoom: ROSSI_ZOOM_MAX,
    panX: 0,
    panY: 12,
    rotationDeg: 180,
  });
});

test("toolbar visibility obeys four-posture matrix and workspace transition memory", () => {
  const matrix: readonly {
    posture: ReaderPosture;
    chromeVisible: boolean;
    expected: { topBar: boolean; bottomBar: boolean; compactBottomBar: boolean };
  }[] = [
    { posture: "docked", chromeVisible: true, expected: { topBar: true, bottomBar: true, compactBottomBar: false } },
    { posture: "docked", chromeVisible: false, expected: { topBar: false, bottomBar: false, compactBottomBar: false } },
    { posture: "focus", chromeVisible: true, expected: { topBar: true, bottomBar: true, compactBottomBar: false } },
    { posture: "focus", chromeVisible: false, expected: { topBar: false, bottomBar: false, compactBottomBar: false } },
    { posture: "mini_dock", chromeVisible: true, expected: { topBar: false, bottomBar: true, compactBottomBar: true } },
    { posture: "mini_dock", chromeVisible: false, expected: { topBar: false, bottomBar: true, compactBottomBar: true } },
    { posture: "bar_only", chromeVisible: true, expected: { topBar: false, bottomBar: true, compactBottomBar: false } },
    { posture: "bar_only", chromeVisible: false, expected: { topBar: false, bottomBar: true, compactBottomBar: false } },
  ];

  for (const row of matrix) {
    expect(resolveChromeVisibilityForPosture(row.posture, row.chromeVisible)).toEqual(row.expected);
  }

  expect(resolvePostureForWorkspaceChange("docked", true)).toBe("mini_dock");
  expect(resolvePostureForWorkspaceChange("focus", true)).toBe("focus");
  expect(resolvePostureForWorkspaceChange("bar_only", true)).toBe("bar_only");
  expect(resolvePostureForWorkspaceChange("mini_dock", false)).toBe("mini_dock");

  const yielded = resolvePostureTransition("docked", true);
  expect(yielded).toEqual({ posture: "mini_dock", previousPosture: "docked" });
  expect(resolvePostureTransition(yielded.posture, true, yielded.previousPosture)).toEqual({
    posture: "mini_dock",
    previousPosture: "docked",
  });
  expect(resolvePostureTransition(yielded.posture, false, yielded.previousPosture)).toEqual({
    posture: "docked",
    previousPosture: null,
  });
  expect(resolvePostureTransition("mini_dock", false, null)).toEqual({
    posture: "mini_dock",
    previousPosture: null,
  });
});

test("top and bottom toolbar responsive layout contracts lock breakpoints and overflow", () => {
  expect(ROSSI_TOP_BAR_HORIZONTAL_MARGIN).toBe(8);
  expect(ROSSI_MOBILE_BREAKPOINT_WIDTH).toBe(520);
  expect(ROSSI_BOTTOM_BAR_EXPAND_START).toBe(600);
  expect(ROSSI_BOTTOM_BAR_MIN_WIDTH).toBe(580);
  expect(ROSSI_BOTTOM_BAR_MAX_WIDTH).toBe(880);
  expect(ROSSI_BOTTOM_BAR_GROWTH_SLOPE).toBe(0.45);
  expect(ROSSI_BOTTOM_BAR_OUTER_MARGIN).toBe(10);

  // Top bar breakpoints.
  expect(resolveRossiTopBarLayout(519, true)).toEqual({
    availableWidth: 519,
    paneWidth: 535,
    isMobile: true,
    usesSpaciousSplitRow: false,
    isSingleRow: false,
    rowCount: 2,
  });
  expect(resolveRossiTopBarLayout(864, false).usesSpaciousSplitRow).toBe(true);
  expect(resolveRossiTopBarLayout(1304, false).rowCount).toBe(1);
  expect(resolveRossiTopBarLayout(584, true).usesSpaciousSplitRow).toBe(true);
  expect(resolveRossiTopBarLayout(1544, true).rowCount).toBe(1);

  // Bottom bar width growth and compact overflow menu rules.
  expect(resolveRossiBottomBarMaxWidth(390)).toBe(370);
  expect(resolveRossiBottomBarMaxWidth(600)).toBe(580);
  expect(resolveRossiBottomBarMaxWidth(1000)).toBe(760);
  expect(resolveRossiBottomBarMaxWidth(1600)).toBe(880);

  expect(resolveRossiBottomBarLayout(380, true)).toEqual({
    maxWidth: 360,
    buttonSize: 40,
    fusedStripHeight: 84,
    isCompact: true,
    moveSettingsToMoreMenu: true,
  });
  expect(resolveRossiBottomBarLayout(420, true)).toEqual({
    maxWidth: 400,
    buttonSize: 44,
    fusedStripHeight: 84,
    isCompact: true,
    moveSettingsToMoreMenu: true,
  });
  expect(resolveRossiBottomBarLayout(640, false)).toEqual({
    maxWidth: 598,
    buttonSize: 48,
    fusedStripHeight: 92,
    isCompact: false,
    moveSettingsToMoreMenu: false,
  });
});
