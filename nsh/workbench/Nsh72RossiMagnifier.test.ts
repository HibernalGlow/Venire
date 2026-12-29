/**
 * NSH-72 / R88 pure contract & coordinate boundary tests for Rossi magnifier,
 * viewport UV cropping, native reader session ownership, and existing NSH
 * radial dial angle/slot helpers.
 *
 * Strictly uses `nsh/test` (`test`, `expect`) with zero `node:*` imports.
 */
import { expect, test } from "nsh/test";
import {
  ROSSI_ZOOM_DEFAULT,
  ROSSI_ZOOM_MAX,
  ROSSI_ZOOM_MIN,
  buildReaderDetailImagePayload,
  clampRossiPageIndex,
  clampRossiZoom,
  normalizeRossiRotationDeg,
  resolveVisibleSpreadIndices,
  updateZoomPanIsolated,
  type RossiReaderIsolatedState,
  type RossiReaderPanelId,
} from "../packages/reader-kit/src/rossi/rossi_reader_contract";
import {
  ROSSI_TILE_NEAREST_FROM,
  ROSSI_TILE_ZOOM_MAX,
  ROSSI_TILE_ZOOM_MIN,
  computeAntiBleedFrameLayout,
  computeAntiBleedPad,
  computeFitRect,
  computeVisiblePart,
  computeZoomedPlacement,
  isEnlargedForNearest,
  planRossiTileComposite,
  wantsDetailCrop,
} from "../packages/reader-kit/src/rossi/rossi_tile_crop_planner";
import {
  openReaderSession,
  type RossiReaderFacade,
  type RossiSourceDescriptor,
} from "../packages/reader-kit/src/rossi/rossi_native_session";
import {
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  QUICK_REVIEW_MAX_RADIAL_SLOTS,
  QUICK_REVIEW_MIN_RADIAL_SLOTS,
  addDialRadialSlot,
  computeQuickReviewDialInwardAngles,
  moveDialRadialSlot,
  parseQuickReviewControlConfig,
  removeDialRadialSlot,
  resolveQuickReviewDialLayout,
  resolveQuickReviewKeyboardAction,
  updateDialTuning,
} from "../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";

function createMockFacade(ids: number[]) {
  const calls: string[] = [];
  let cursor = 0;
  const facade: RossiReaderFacade = {
    open(source: RossiSourceDescriptor) {
      calls.push(`open:${source.kind}`);
      return ids[cursor++] ?? 0;
    },
    close() {
      calls.push("close");
    },
    next() {
      calls.push("next");
    },
    prev() {
      calls.push("prev");
    },
    goTo(page: number) {
      calls.push(`goTo:${page}`);
    },
    setMode(mode) {
      calls.push(`mode:${mode}`);
    },
    setDirection(direction) {
      calls.push(`dir:${direction}`);
    },
    setFit(fit) {
      calls.push(`fit:${fit}`);
    },
    rotate(degrees: number) {
      calls.push(`rotate:${degrees}`);
    },
    zoomTo(zoom: number) {
      calls.push(`zoom:${zoom}`);
    },
  };
  return { facade, calls };
}

test("rossi magnifier panel contract, zoom/page clamps, and rotation normalization", () => {
  const panels: readonly RossiReaderPanelId[] = [
    "sort",
    "zoom",
    "rotate",
    "layout",
    "slideshow",
    "magnifier",
  ];
  expect(panels.includes("magnifier")).toBe(true);

  expect(clampRossiZoom(0.05)).toBe(ROSSI_ZOOM_MIN);
  expect(clampRossiZoom(20)).toBe(ROSSI_ZOOM_MAX);
  expect(clampRossiZoom(Number.NaN)).toBe(ROSSI_ZOOM_DEFAULT);
  expect(clampRossiZoom(Number.POSITIVE_INFINITY)).toBe(ROSSI_ZOOM_DEFAULT);
  expect(clampRossiZoom(2.345)).toBe(2.35);

  expect(clampRossiPageIndex(0, 0)).toBe(0);
  expect(clampRossiPageIndex(-3, 5)).toBe(0);
  expect(clampRossiPageIndex(2.8, 5)).toBe(2);
  expect(clampRossiPageIndex(10, 5)).toBe(4);
  expect(clampRossiPageIndex(Number.NaN, 5)).toBe(0);

  // Full turns normalize to 0 (eligible for unrotated magnifier); quarter turns stay non-zero.
  expect(normalizeRossiRotationDeg(0)).toBe(0);
  expect(normalizeRossiRotationDeg(360)).toBe(0);
  expect(normalizeRossiRotationDeg(-360)).toBe(0);
  expect(normalizeRossiRotationDeg(90)).toBe(90);
  expect(normalizeRossiRotationDeg(-90)).toBe(270);
  expect(normalizeRossiRotationDeg(450)).toBe(90);
  expect(normalizeRossiRotationDeg(Number.NaN)).toBe(0);
});

test("isolated zoom/pan transform preserves chromeRevision and guards non-finite deltas", () => {
  const base: RossiReaderIsolatedState = {
    pageIndex: 2,
    totalPages: 12,
    epoch: 5,
    transform: { zoom: 1, panX: 0, panY: 0, rotationDeg: 0 },
    chromeRevision: 11,
    transformRevision: 3,
  };

  const updated = updateZoomPanIsolated(base, {
    zoom: 99,
    panX: 120,
    panY: -64,
    rotationDeg: -90,
  });
  expect(updated.chromeRevision).toBe(11);
  expect(updated.transformRevision).toBe(4);
  expect(updated.transform).toEqual({
    zoom: ROSSI_ZOOM_MAX,
    panX: 120,
    panY: -64,
    rotationDeg: 270,
  });
  expect(base.transform.zoom).toBe(1);
  expect(base.transformRevision).toBe(3);

  const sanitized = updateZoomPanIsolated(updated, {
    panX: Number.NaN,
    panY: Number.POSITIVE_INFINITY,
  });
  expect(sanitized.transform.panX).toBe(120);
  expect(sanitized.transform.panY).toBe(-64);
  expect(sanitized.transformRevision).toBe(5);
  expect(sanitized.chromeRevision).toBe(11);

  expect(resolveVisibleSpreadIndices(3, 8, true, true)).toEqual([3, 2]);
  const detail = buildReaderDetailImagePayload({ id: "p-4" }, 9, 5, {
    zoom: 2.5,
    panX: Number.NaN,
    panY: -10,
    rotationDeg: 450,
  });
  expect(detail.viewport).toEqual({
    pageIndex: 4,
    totalPages: 5,
    zoom: 2.5,
    panX: 0,
    panY: -10,
    rotationDeg: 90,
  });
});

test("magnifier UV crop clamping stays within [0,1] and enforces nearest sampling when enlarged", () => {
  const fit = computeFitRect(8000, 4000, 800, 400);

  // Out-of-viewport placement yields null instead of stretched/negative UV bounds.
  const offscreen = computeZoomedPlacement(fit, 800, 400, 4, 4000, -4000);
  expect(computeVisiblePart(8000, 4000, offscreen, 800, 400, 2, true)).toBeNull();
  expect(computeVisiblePart(0, 4000, fit, 800, 400, 2, true)).toBeNull();
  expect(computeVisiblePart(8000, 4000, fit, 0, 400, 2, true)).toBeNull();

  // Top-left and bottom-right edge overlaps clamp strictly to [0, 1].
  const topLeft = computeVisiblePart(
    8000,
    4000,
    { x: 400, y: 200, width: 800, height: 400 },
    800,
    400,
    1,
    false,
  );
  expect(topLeft).not.toBeNull();
  expect(topLeft!.normalized).toEqual([0, 0, 0.5, 0.5]);
  expect(topLeft!.resizeAlg).toBe("bilinear");

  const bottomRight = computeVisiblePart(
    8000,
    4000,
    { x: -400, y: -200, width: 800, height: 400 },
    800,
    400,
    1,
    false,
  );
  expect(bottomRight).not.toBeNull();
  expect(bottomRight!.normalized).toEqual([0.5, 0.5, 1, 1]);

  // Enlarged pixel-loupe mode switches to nearest-neighbor and scales to Retina screen pixels.
  const loupeNearest = computeVisiblePart(
    200,
    100,
    { x: 0, y: 0, width: 800, height: 400 },
    800,
    400,
    2,
    true,
  );
  expect(loupeNearest).not.toBeNull();
  expect(loupeNearest!.normalized).toEqual([0, 0, 1, 1]);
  expect(loupeNearest!.cropWidthPx).toBe(1600);
  expect(loupeNearest!.cropHeightPx).toBe(800);
  expect(loupeNearest!.resizeAlg).toBe("nearest");

  // Nearest-neighbor threshold at 2.0x and media guards.
  expect(ROSSI_TILE_NEAREST_FROM).toBe(2.0);
  const eligibility = {
    hasFrame: true,
    frameTexelWidth: 800,
    frameTexelHeight: 400,
    fullWidth: 800,
    fullHeight: 400,
    viewportWidth: 800,
    viewportHeight: 400,
    pxScale: 1,
    zoom: 1.99,
  };
  expect(isEnlargedForNearest(eligibility)).toBe(false);
  expect(isEnlargedForNearest({ ...eligibility, zoom: 2.0 })).toBe(true);
  expect(isEnlargedForNearest({ ...eligibility, zoom: 2.5, isVideo: true })).toBe(false);
  expect(isEnlargedForNearest({ ...eligibility, zoom: 2.5, isSphere: true })).toBe(false);
  expect(isEnlargedForNearest({ ...eligibility, zoom: 2.5, frameCount: 2 })).toBe(false);
  expect(wantsDetailCrop({ ...eligibility, zoom: 2.0 })).toBe(true);
});

test("anti-bleed frame padding, zoom clamps, and cross-generation detail isolation", () => {
  expect(computeAntiBleedPad(0, 1000)).toBe(0);
  expect(computeAntiBleedPad(Number.NaN, 1000)).toBe(0);
  expect(computeAntiBleedPad(1000, 1000)).toBe(1);
  expect(computeAntiBleedPad(800, 200)).toBe(3);

  const frame = computeAntiBleedFrameLayout({ x: 10.2, y: 20.8, width: 400, height: 300 }, 200, 150, 2);
  expect(frame.overflowHidden).toBe(true);
  expect(frame.innerRect).toEqual({
    x: -frame.padX,
    y: -frame.padY,
    width: frame.outerRect.width + frame.padX * 2,
    height: frame.outerRect.height + frame.padY * 2,
  });

  const minZoom = planRossiTileComposite({
    generation: 3,
    fullWidth: 4000,
    fullHeight: 2000,
    viewportWidth: 800,
    viewportHeight: 400,
    pxScale: 1,
    zoom: 0.01,
    panX: 0,
    panY: 0,
    baseMedia: { uri: "file:///tmp/b.png", texelWidth: 800, texelHeight: 400 },
  });
  expect(minZoom.placement.width).toBeCloseTo(800 * ROSSI_TILE_ZOOM_MIN, 6);
  expect(minZoom.usesCanvasForMainImage).toBe(false);

  const maxZoom = planRossiTileComposite({
    generation: 3,
    fullWidth: 4000,
    fullHeight: 2000,
    viewportWidth: 800,
    viewportHeight: 400,
    pxScale: 2,
    zoom: 64,
    panX: 0,
    panY: 0,
    baseMedia: { uri: "file:///tmp/b.png", texelWidth: 800, texelHeight: 400 },
    detail: {
      generation: 2,
      uri: "file:///tmp/stale_detail.png",
      normalized: [0.25, 0.25, 0.75, 0.75],
      texelWidth: 800,
      texelHeight: 400,
      nearest: true,
    },
  });
  expect(maxZoom.placement.width).toBeCloseTo(800 * ROSSI_TILE_ZOOM_MAX, 6);
  expect(maxZoom.layers.some((layer) => layer.kind === "detail")).toBe(false);
});

test("openReaderSession isolates singleton ownership and prevents stale dispose races", () => {
  const source: RossiSourceDescriptor = { kind: "local", path: "/tmp/sample.cbz" };

  for (const invalidId of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    const { facade, calls } = createMockFacade([invalidId]);
    expect(openReaderSession(facade, source)).toBeNull();
    expect(calls).toEqual(["open:local"]);
  }

  const { facade, calls } = createMockFacade([1, 2]);
  const s1 = openReaderSession(facade, source)!;
  expect(s1.owns(1)).toBe(true);
  expect(s1.owns(2)).toBe(false);

  const s2 = openReaderSession(facade, source)!;
  expect(s1.owns(1)).toBe(false);
  expect(s2.owns(2)).toBe(true);

  // Outgoing route cleanup must never close or drive the replacement session.
  s1.run((r) => r.next());
  s1.dispose();
  expect(calls).toEqual([
    "open:local",
    "fit:original",
    "zoom:1",
    "open:local",
    "fit:original",
    "zoom:1",
  ]);

  s2.run((r) => r.goTo(3));
  s2.dispose();
  s2.dispose();
  expect(calls).toEqual([
    "open:local",
    "fit:original",
    "zoom:1",
    "open:local",
    "fit:original",
    "zoom:1",
    "goTo:3",
    "close",
  ]);
});

test("existing NSH radial dial angle, tuning clamps, slot bounds, and keyboard resolution", () => {
  // Note: ptilo_quick_review_models.ts is Ptilo's single-ring dial, distinct from
  // Rossi's planned Rust multi-ring `wulfperl::operation_binding::radial`.
  expect(computeQuickReviewDialInwardAngles(0)).toEqual([]);
  expect(computeQuickReviewDialInwardAngles(-2)).toEqual([]);
  expect(computeQuickReviewDialInwardAngles(1)).toEqual([45]);
  expect(computeQuickReviewDialInwardAngles(2)).toEqual([15, 75]);
  expect(computeQuickReviewDialInwardAngles(3)).toEqual([0, 45, 90]);
  expect(computeQuickReviewDialInwardAngles(4)).toEqual([0, 45, 90, 115]);

  const eightAngles = computeQuickReviewDialInwardAngles(8);
  expect(eightAngles.length).toBe(8);
  expect(eightAngles[0]).toBeCloseTo(-10, 6);
  expect(eightAngles[7]).toBeCloseTo(120, 6);
  for (let i = 1; i < eightAngles.length; i++) {
    expect(eightAngles[i]).toBeGreaterThan(eightAngles[i - 1]);
  }

  // Tuning parameter boundary clamps.
  const tunedLow = updateDialTuning(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, {
    radius: 10,
    buttonSize: 20,
    longPressDelayMs: 1,
  });
  expect(tunedLow.radius).toBe(72);
  expect(tunedLow.buttonSize).toBe(42);
  expect(tunedLow.longPressDelayMs).toBe(60);

  const tunedHigh = updateDialTuning(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, {
    radius: 500,
    buttonSize: 120,
    longPressDelayMs: 999,
  });
  expect(tunedHigh.radius).toBe(128);
  expect(tunedHigh.buttonSize).toBe(64);
  expect(tunedHigh.longPressDelayMs).toBe(400);

  // Dynamic 1..8 slot bounds and out-of-range move safety.
  let cfg = parseQuickReviewControlConfig({
    placement: "dial_bottom_right",
    tap: "complete_batch",
    radialActions: ["next_batch"],
  });
  expect(removeDialRadialSlot(cfg, 0).radialActions.length).toBe(QUICK_REVIEW_MIN_RADIAL_SLOTS);
  while (cfg.radialActions.length < QUICK_REVIEW_MAX_RADIAL_SLOTS) {
    cfg = addDialRadialSlot(cfg);
  }
  expect(cfg.radialActions.length).toBe(QUICK_REVIEW_MAX_RADIAL_SLOTS);
  expect(addDialRadialSlot(cfg).radialActions.length).toBe(QUICK_REVIEW_MAX_RADIAL_SLOTS);
  expect(moveDialRadialSlot(cfg, 0, -1).radialActions).toEqual(cfg.radialActions);
  expect(moveDialRadialSlot(cfg, 7, 1).radialActions).toEqual(cfg.radialActions);

  // Right-anchored reversal keeps center tap at originalIndex -1.
  const layout = resolveQuickReviewDialLayout(
    parseQuickReviewControlConfig({
      placement: "dial_bottom_right",
      tap: "complete_batch",
      radialActions: ["next_batch", "none", "open_bubbles"],
    }),
    true,
  );
  expect(layout.slots[0]).toEqual({ slot: "tap", action: "complete_batch", originalIndex: -1 });
  expect(layout.visibleRadial.map((s) => s.action)).toEqual(["open_bubbles", "next_batch"]);
  expect(layout.visibleRadial.map((s) => s.originalIndex)).toEqual([2, 0]);

  // Keyboard resolution ignores unbound or "none" actions.
  const bound = parseQuickReviewControlConfig({
    tap: "complete_batch",
    radialActions: ["next_batch", "none", "open_bubbles"],
  });
  expect(resolveQuickReviewKeyboardAction("Enter", bound)).toBe("complete_batch");
  expect(resolveQuickReviewKeyboardAction("B", bound)).toBe("open_bubbles");
  expect(resolveQuickReviewKeyboardAction("ArrowLeft", bound)).toBeNull();
  expect(resolveQuickReviewKeyboardAction("e", bound)).toBeNull();
});
