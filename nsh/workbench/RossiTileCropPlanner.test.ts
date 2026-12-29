import { expect, test } from "nsh/test";
import {
  ROSSI_TILE_EARLY_LONG_DESKTOP,
  ROSSI_TILE_EARLY_LONG_MOBILE,
  ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP,
  ROSSI_TILE_FULL_RES_MAX_PIXELS_MOBILE,
  ROSSI_TILE_MIN_VIEW_LONG,
  ROSSI_TILE_NEAREST_FROM,
  ROSSI_TILE_ROOM_ENOUGH,
  ROSSI_TILE_WHOLE_MAX_DESKTOP,
  ROSSI_TILE_WHOLE_MAX_MOBILE,
  ROSSI_TILE_ZOOM_MAX,
  ROSSI_TILE_ZOOM_MIN,
  beginPageGeneration,
  completeDetailCrop,
  completeFullResLoad,
  computeAntiBleedFrameLayout,
  computeAntiBleedPad,
  computeBaseRect,
  computeDrawnLongPx,
  computeFitRect,
  computeFullResLong,
  computePageLong,
  computeRoomyScaleFactor,
  computeSharperNeed,
  computeThumbnailOverscanScale,
  computeViewLong,
  computeVisiblePart,
  computeZoomedPlacement,
  createTileCropSchedulerState,
  getPlatformTierBudget,
  isCrispUpscaleEligible,
  isEnlargedForNearest,
  planRossiTileComposite,
  scheduleViewportCropUpdate,
  selectCrispAlgorithm,
  shouldAcceptSharperArrival,
  shouldRequestSharper,
  wantsDetailCrop,
  type RossiDetailLayerSnapshot,
  type RossiVisibleCropPlan,
} from "../packages/reader-kit/src/rossi/rossi_tile_crop_planner";

function makeCrop(x0: number, y0 = 0.25, width = 0.25, height = 0.5): RossiVisibleCropPlan {
  const x1 = Math.min(1, x0 + width);
  const y1 = Math.min(1, y0 + height);
  return {
    normalized: [x0, y0, x1, y1],
    cropWidthPx: 1200,
    cropHeightPx: 800,
    sourceCropRect: {
      x: x0 * 8000,
      y: y0 * 4000,
      width: (x1 - x0) * 8000,
      height: (y1 - y0) * 4000,
    },
    resizeAlg: "bilinear",
  };
}

test("viewport cropping: fit, base, zoomed placement and Retina visible_part math", () => {
  expect(computeFitRect(200, 100, 100, 100)).toEqual({ x: 0, y: 25, width: 100, height: 50 });
  expect(computeBaseRect("cover", 200, 100, 100, 100, 200, 100, 2)).toEqual({
    x: -50,
    y: 0,
    width: 200,
    height: 100,
  });
  expect(computeBaseRect("stretch", 200, 100, 100, 100, 200, 100, 2)).toEqual({
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  });
  // actual falls back to contain when fullWidth/fullHeight/pxScale is missing
  expect(computeBaseRect("actual", 200, 100, 100, 100, 0, 0, 2)).toEqual({
    x: 0,
    y: 25,
    width: 100,
    height: 50,
  });
  expect(computeBaseRect("actual", 400, 200, 100, 100, 400, 200, 4)).toEqual({
    x: 0,
    y: 25,
    width: 100,
    height: 50,
  });

  const fit = computeFitRect(12000, 8000, 1200, 800);
  const place4x = computeZoomedPlacement(fit, 1200, 800, 4, 0, 0);
  expect(computeDrawnLongPx(fit, 4, 2)).toBe(9600);

  const crop4x = computeVisiblePart(12000, 8000, place4x, 1200, 800, 2, false);
  expect(crop4x).not.toBeNull();
  expect(crop4x!.normalized).toEqual([0.375, 0.375, 0.625, 0.625]);
  expect(crop4x!.cropWidthPx).toBe(2400);
  expect(crop4x!.cropHeightPx).toBe(1600);
  expect(crop4x!.sourceCropRect).toEqual({ x: 4500, y: 3000, width: 3000, height: 2000 });
  expect(crop4x!.resizeAlg).toBe("bilinear");

  // 40x zoom with upscale=false caps crop at source pixels (300x200)
  const place40x = computeZoomedPlacement(fit, 1200, 800, 40, 0, 0);
  const crop40x = computeVisiblePart(12000, 8000, place40x, 1200, 800, 2, false);
  expect(crop40x!.cropWidthPx).toBe(300);
  expect(crop40x!.cropHeightPx).toBe(200);

  // upscale=true uses screen size and nearest algorithm
  const nearest = computeVisiblePart(120, 80, { x: 0, y: 0, width: 1200, height: 800 }, 1200, 800, 2, true);
  expect(nearest!.cropWidthPx).toBe(2400);
  expect(nearest!.cropHeightPx).toBe(1600);
  expect(nearest!.resizeAlg).toBe("nearest");
});

test("viewport cropping: wantsDetailCrop guards still images and 1.05x trigger ratio", () => {
  const base = {
    hasFrame: true,
    frameTexelWidth: 1000,
    frameTexelHeight: 500,
    fullWidth: 4000,
    fullHeight: 2000,
    viewportWidth: 1000,
    viewportHeight: 500,
    pxScale: 1,
    zoom: 1,
  };

  expect(wantsDetailCrop(base)).toBe(false);
  expect(wantsDetailCrop({ ...base, zoom: 1.05 })).toBe(false);
  expect(wantsDetailCrop({ ...base, zoom: 1.06 })).toBe(true);
  expect(wantsDetailCrop({ ...base, pxScale: 2 })).toBe(true);
  expect(wantsDetailCrop({ ...base, hasFrame: false, zoom: 3 })).toBe(false);
  expect(wantsDetailCrop({ ...base, isShown: false, zoom: 3 })).toBe(false);
  expect(wantsDetailCrop({ ...base, isVideo: true, zoom: 3 })).toBe(false);
  expect(wantsDetailCrop({ ...base, isSphere: true, zoom: 3 })).toBe(false);
  expect(wantsDetailCrop({ ...base, frameCount: 2, zoom: 3 })).toBe(false);
  expect(wantsDetailCrop({ ...base, fullWidth: 1000, fullHeight: 500, zoom: 1.5 })).toBe(false);
});

test("tier selection: desktop/mobile budgets, GPU cap, fullResLong and hysteresis", () => {
  const desktop = getPlatformTierBudget("desktop");
  expect(desktop.wholeMax).toBe(ROSSI_TILE_WHOLE_MAX_DESKTOP);
  expect(desktop.earlyLong).toBe(ROSSI_TILE_EARLY_LONG_DESKTOP);
  expect(desktop.fullResMaxPixels).toBe(ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP);

  const mobile = getPlatformTierBudget("mobile");
  expect(mobile.wholeMax).toBe(ROSSI_TILE_WHOLE_MAX_MOBILE);
  expect(mobile.earlyLong).toBe(ROSSI_TILE_EARLY_LONG_MOBILE);
  expect(mobile.fullResMaxPixels).toBe(ROSSI_TILE_FULL_RES_MAX_PIXELS_MOBILE);

  expect(getPlatformTierBudget("desktop", 4096).wholeMax).toBe(4096);
  expect(getPlatformTierBudget("mobile", 1024).wholeMax).toBe(1024);
  // Invalid GPU limits (< 256 or NaN) are ignored
  expect(getPlatformTierBudget("mobile", 128).wholeMax).toBe(4096);
  expect(getPlatformTierBudget("desktop", Number.NaN).wholeMax).toBe(8192);

  expect(computeFullResLong(8000, 6000)).toBe(8000);
  expect(computeFullResLong(40000, 20000, desktop.fullResMaxPixels)).toBe(22360);
  expect(computeFullResLong(20000, 20000, mobile.fullResMaxPixels)).toBe(8000);

  expect(computeViewLong(64, 32)).toBe(ROSSI_TILE_MIN_VIEW_LONG);
  expect(computePageLong(3000, 1200, 2)).toBe(1500);
  expect(computePageLong(3000, 1200, 0)).toBe(3000);

  // Sharper need stays within [min(256, upper), min(wholeMax, fullLong)]
  expect(computeSharperNeed(12000, 10000, 8192)).toBe(8192);
  expect(computeSharperNeed(6000, 4000, 8192)).toBe(4000);
  expect(computeSharperNeed(100, 4000, 8192)).toBe(256);
  expect(computeSharperNeed(50, 180, 8192)).toBe(180);

  // Strict >25% hysteresis and monotonic generation-gated arrival
  for (const have of [0, 100, 1920, 4096, 8192]) {
    const edge = have + Math.floor(have / 4);
    expect(shouldRequestSharper(have, edge)).toBe(false);
    expect(shouldRequestSharper(have, edge + 1)).toBe(true);
  }
  expect(shouldAcceptSharperArrival(2048, 2048, 4, 4)).toBe(true);
  expect(shouldAcceptSharperArrival(2048, 4096, 4, 4)).toBe(true);
  expect(shouldAcceptSharperArrival(2048, 1920, 4, 4)).toBe(false);
  expect(shouldAcceptSharperArrival(2048, 4096, 4, 3)).toBe(false);
});

test("tier selection: enlarged nearest mode and crisp upscaler are strictly orthogonal", () => {
  expect(ROSSI_TILE_NEAREST_FROM).toBe(2.0);
  const input = {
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
  expect(isEnlargedForNearest(input)).toBe(false);
  expect(isEnlargedForNearest({ ...input, zoom: 2.0 })).toBe(true);
  expect(isEnlargedForNearest({ ...input, zoom: 2.0, isVideo: true })).toBe(false);
  expect(isEnlargedForNearest({ ...input, zoom: 2.0, frameCount: 3 })).toBe(false);

  expect(isCrispUpscaleEligible(1200, 800, false, true)).toBe(true);
  expect(isCrispUpscaleEligible(1200, 800, true, true)).toBe(false);
  expect(isCrispUpscaleEligible(1200, 800, false, false)).toBe(false);

  expect(selectCrispAlgorithm(1600, 2000, getPlatformTierBudget("desktop"))).toBe("artcnn_2x");
  expect(selectCrispAlgorithm(2500, 2000, getPlatformTierBudget("desktop"))).toBe("lanczos3");
  expect(selectCrispAlgorithm(1600, 1200, getPlatformTierBudget("mobile"))).toBe("artcnn_2x");
  expect(selectCrispAlgorithm(2000, 1200, getPlatformTierBudget("mobile"))).toBe("lanczos3");
});

test("boundary clamping: extreme pan, off-screen rects, zoom bounds and non-finite inputs", () => {
  const fit = computeFitRect(8000, 4000, 800, 400);
  const panLeft = computeZoomedPlacement(fit, 800, 400, 4, 5000, 5000);
  const cropLeft = computeVisiblePart(8000, 4000, panLeft, 800, 400, 1, false);
  // Panned past top-left means image no longer intersects viewport -> null
  expect(cropLeft).toBeNull();

  // Partial overlap clamped strictly into [0, 1]
  const partial = computeVisiblePart(8000, 4000, { x: 400, y: 200, width: 800, height: 400 }, 800, 400, 1, false);
  expect(partial!.normalized).toEqual([0, 0, 0.5, 0.5]);

  const partialBottomRight = computeVisiblePart(
    8000,
    4000,
    { x: -400, y: -200, width: 800, height: 400 },
    800,
    400,
    1,
    false,
  );
  expect(partialBottomRight!.normalized).toEqual([0.5, 0.5, 1, 1]);

  // Invalid dimensions yield null without throwing
  expect(computeVisiblePart(0, 4000, fit, 800, 400, 1, false)).toBeNull();
  expect(computeVisiblePart(8000, 4000, { x: 0, y: 0, width: 0, height: 400 }, 800, 400, 1, false)).toBeNull();
  expect(computeVisiblePart(8000, 4000, fit, 0, 400, 1, false)).toBeNull();

  // Composite clamps zoom to [0.25, 16.0]
  const lowZoom = planRossiTileComposite({
    generation: 1,
    fullWidth: 4000,
    fullHeight: 2000,
    viewportWidth: 800,
    viewportHeight: 400,
    pxScale: 1,
    zoom: 0.01,
    panX: 0,
    panY: 0,
    baseMedia: { uri: "file:///tmp/low.png", texelWidth: 800, texelHeight: 400 },
  });
  expect(lowZoom.placement.width).toBeCloseTo(800 * ROSSI_TILE_ZOOM_MIN, 6);

  const highZoom = planRossiTileComposite({
    generation: 1,
    fullWidth: 4000,
    fullHeight: 2000,
    viewportWidth: 800,
    viewportHeight: 400,
    pxScale: 1,
    zoom: 99,
    panX: 0,
    panY: 0,
    baseMedia: { uri: "file:///tmp/high.png", texelWidth: 800, texelHeight: 400 },
  });
  expect(highZoom.placement.width).toBeCloseTo(800 * ROSSI_TILE_ZOOM_MAX, 6);

  // Invalid zoom falls back to 1.0
  const nanZoom = computeZoomedPlacement(fit, 800, 400, Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  expect(nanZoom).toEqual({ x: 0, y: 0, width: 800, height: 400 });

  // beginPageGeneration ignores non-increasing target and always bumps strictly
  const s1 = createTileCropSchedulerState(5);
  expect(beginPageGeneration(s1, 3).generation).toBe(6);
  expect(beginPageGeneration(s1, 5).generation).toBe(6);
  expect(beginPageGeneration(s1, 12).generation).toBe(12);
});

test("zero texture-bleed keys: 3 anti-bleed defenses and cross-generation isolation", () => {
  // Defense 1: reader main image pad with defensive clamping
  expect(computeAntiBleedPad(0, 1000)).toBe(0);
  expect(computeAntiBleedPad(Number.NaN, 1000)).toBe(0);
  expect(computeAntiBleedPad(1000, 1000)).toBe(1);
  expect(computeAntiBleedPad(800, 200)).toBe(3);
  expect(computeAntiBleedPad(100, 1)).toBe(50);

  const frame = computeAntiBleedFrameLayout({ x: 10.33, y: 20.66, width: 800.1, height: 600.2 }, 200, 200, 2.75);
  expect(frame.overflowHidden).toBe(true);
  expect(frame.innerRect).toEqual({
    x: -frame.padX,
    y: -frame.padY,
    width: frame.outerRect.width + 2 * frame.padX,
    height: frame.outerRect.height + 2 * frame.padY,
  });
  expect(Math.abs(frame.outerRect.x * 2.75 - Math.round(frame.outerRect.x * 2.75))).toBeLessThan(1e-6);

  // Defense 2: thumbnail 2px per-side overscan (negative overscan clamped to 0)
  expect(computeThumbnailOverscanScale(200, 200, 100, 100)).toBeCloseTo(2.04, 6);
  expect(computeThumbnailOverscanScale(200, 200, 100, 100, -5)).toBeCloseTo(2.0, 6);

  // Defense 3: small texture pre-upscale (< 512px)
  expect(ROSSI_TILE_ROOM_ENOUGH).toBe(512);
  expect(computeRoomyScaleFactor(2, 1, 2, 1, 100)).toBe(25);
  expect(computeRoomyScaleFactor(512, 512, 512, 512, 4096)).toBe(1);
  expect(computeRoomyScaleFactor(64, 64, 512, 512, 2048)).toBe(1);

  // Cross-page generation isolation: stale detail texture (older OR newer gen) never leaks
  for (const staleGen of [6, 8]) {
    const plan = planRossiTileComposite({
      generation: 7,
      fullWidth: 12000,
      fullHeight: 8000,
      viewportWidth: 1200,
      viewportHeight: 800,
      pxScale: 2,
      zoom: 4,
      panX: 0,
      panY: 0,
      baseMedia: { uri: "file:///tmp/page7_base.png", texelWidth: 2400, texelHeight: 1600 },
      detail: {
        generation: staleGen,
        uri: `file:///tmp/page${staleGen}_detail.png`,
        normalized: [0.375, 0.375, 0.625, 0.625],
        texelWidth: 2400,
        texelHeight: 1600,
        nearest: false,
      },
    });
    expect(plan.usesCanvasForMainImage).toBe(false);
    expect(plan.layers.some((l) => l.kind === "detail")).toBe(false);
  }

  // Matching generation attaches detail without double anti-bleed pad, preserving distinct layer URIs
  const matched = planRossiTileComposite({
    generation: 7,
    fullWidth: 12000,
    fullHeight: 8000,
    viewportWidth: 1200,
    viewportHeight: 800,
    pxScale: 2,
    zoom: 4,
    panX: 0,
    panY: 0,
    baseMedia: { uri: "file:///tmp/page7_base.png", texelWidth: 2400, texelHeight: 1600 },
    detail: {
      generation: 7,
      uri: "file:///tmp/page7_detail_g7.png",
      normalized: [0.375, 0.375, 0.625, 0.625],
      texelWidth: 2400,
      texelHeight: 1600,
      nearest: false,
    },
    clippingMask: { uri: "file:///tmp/page7_mask.png", opacity: 0.5 },
  });
  expect(matched.layers.map((l) => l.kind)).toEqual(["base", "detail", "clipping_mask"]);
  const uris = matched.layers.map((l) => l.uri);
  expect(new Set(uris).size).toBe(uris.length);
  expect(matched.layers[0].antiBleedApplied).toBe(true);
  expect(matched.layers[0].overflowHidden).toBe(true);
  expect(matched.layers[1].antiBleedApplied).toBe(false);
  expect(matched.layers[1].padX).toBe(0);
  expect(matched.layers[1].padY).toBe(0);
  expect(matched.layers[2].antiBleedApplied).toBe(false);
  expect(matched.layers[2].opacity).toBe(0.5);
});

test("scheduler coalescing: single in-flight crop, latest viewport rerun and clean clear", () => {
  let state = createTileCropSchedulerState(1);

  // First update kicks off full-res load; rapid updates while loading coalesce to latest crop
  const init = scheduleViewportCropUpdate(state, {
    generation: 1,
    wantsDetail: true,
    enlarged: false,
    crop: makeCrop(0.0),
  });
  expect(init.action).toBe("load_full_res");
  state = init.state;

  for (let i = 1; i <= 10; i++) {
    const u = scheduleViewportCropUpdate(state, {
      generation: 1,
      wantsDetail: true,
      enlarged: false,
      crop: makeCrop(i * 0.05),
    });
    expect(u.action).toBe("coalesce");
    state = u.state;
  }

  const ready = completeFullResLoad(state, 1);
  expect(ready.accepted).toBe(true);
  expect(ready.dispatchCrop!.normalized[0]).toBeCloseTo(0.5, 6);
  state = ready.state;

  // Rapid burst while detailBusy never dispatches >1 concurrent crop
  for (let i = 1; i <= 30; i++) {
    const step = scheduleViewportCropUpdate(state, {
      generation: 1,
      wantsDetail: true,
      enlarged: false,
      crop: makeCrop(i * 0.02),
    });
    expect(step.action).toBe("coalesce");
    expect(step.dispatchCrop).toBeNull();
    state = step.state;
  }

  // Wrong-generation update is ignored
  expect(
    scheduleViewportCropUpdate(state, {
      generation: 99,
      wantsDetail: false,
      enlarged: false,
      crop: null,
    }).action,
  ).toBe("noop");

  const snap1: RossiDetailLayerSnapshot = {
    generation: 1,
    uri: "file:///tmp/g1_c1.png",
    normalized: [0.5, 0.25, 0.75, 0.75],
    texelWidth: 1200,
    texelHeight: 800,
    nearest: false,
  };
  const done1 = completeDetailCrop(state, snap1);
  expect(done1.accepted).toBe(true);
  expect(done1.rerunCrop!.normalized[0]).toBeCloseTo(0.6, 6);
  state = done1.state;

  const done2 = completeDetailCrop(state, { ...snap1, uri: "file:///tmp/g1_c2.png", normalized: done1.rerunCrop!.normalized });
  expect(done2.accepted).toBe(true);
  expect(done2.rerunCrop).toBeNull();
  state = done2.state;
  expect(state.detailBusy).toBe(false);

  const cleared = scheduleViewportCropUpdate(state, {
    generation: 1,
    wantsDetail: false,
    enlarged: false,
    crop: null,
  });
  expect(cleared.action).toBe("clear");
  expect(
    scheduleViewportCropUpdate(cleared.state, {
      generation: 1,
      wantsDetail: false,
      enlarged: false,
      crop: null,
    }).action,
  ).toBe("noop");
});
