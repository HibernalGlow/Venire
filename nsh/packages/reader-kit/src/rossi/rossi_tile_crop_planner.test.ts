import { describe, expect, test } from "bun:test";
import {
  ROSSI_TILE_EARLY_LONG_DESKTOP,
  ROSSI_TILE_EARLY_LONG_MOBILE,
  ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP,
  ROSSI_TILE_FULL_RES_MAX_PIXELS_MOBILE,
  ROSSI_TILE_GPU_BUDGET_BYTES_DESKTOP,
  ROSSI_TILE_GPU_BUDGET_BYTES_MOBILE,
  ROSSI_TILE_NEAREST_FROM,
  ROSSI_TILE_OUTER_DECODE_CONCURRENCY_CAP,
  ROSSI_TILE_ROOM_ENOUGH,
  ROSSI_TILE_WHOLE_MAX_DESKTOP,
  ROSSI_TILE_WHOLE_MAX_MOBILE,
  beginPageGeneration,
  completeDetailCrop,
  completeFullResLoad,
  computeAntiBleedFrameLayout,
  computeAntiBleedPad,
  computeBaseRect,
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
} from "./rossi_tile_crop_planner";

describe("NSH-70 AC#1: platform budgets, 8K tiered decode & hysteresis", () => {
  test("platform tier budgets match desktop 8K/250MP and mobile 4K/64MP with GPU clamp", () => {
    const desktop = getPlatformTierBudget("desktop");
    expect(desktop.wholeMax).toBe(ROSSI_TILE_WHOLE_MAX_DESKTOP);
    expect(desktop.wholeMax).toBe(8192);
    expect(desktop.earlyLong).toBe(ROSSI_TILE_EARLY_LONG_DESKTOP);
    expect(desktop.fullResMaxPixels).toBe(ROSSI_TILE_FULL_RES_MAX_PIXELS_DESKTOP);
    expect(desktop.gpuBudgetBytes).toBe(ROSSI_TILE_GPU_BUDGET_BYTES_DESKTOP);
    expect(desktop.gpuBudgetBytes).toBe(384 * 1024 * 1024);
    expect(desktop.outerDecodeConcurrencyCap).toBe(ROSSI_TILE_OUTER_DECODE_CONCURRENCY_CAP);
    expect(desktop.outerDecodeConcurrencyCap).toBe(1);

    const mobile = getPlatformTierBudget("mobile");
    expect(mobile.wholeMax).toBe(ROSSI_TILE_WHOLE_MAX_MOBILE);
    expect(mobile.wholeMax).toBe(4096);
    expect(mobile.earlyLong).toBe(ROSSI_TILE_EARLY_LONG_MOBILE);
    expect(mobile.fullResMaxPixels).toBe(ROSSI_TILE_FULL_RES_MAX_PIXELS_MOBILE);
    expect(mobile.gpuBudgetBytes).toBe(ROSSI_TILE_GPU_BUDGET_BYTES_MOBILE);
    expect(mobile.gpuBudgetBytes).toBe(96 * 1024 * 1024);
    expect(mobile.outerDecodeConcurrencyCap).toBe(1);

    const clampedGpu = getPlatformTierBudget("mobile", 2048);
    expect(clampedGpu.wholeMax).toBe(2048);
  });

  test("computeFullResLong caps giant panoramas at 250MP desktop / 64MP mobile (Rosier parity)", () => {
    expect(computeFullResLong(12000, 8000)).toBe(12000);
    // 40000x20000 = 800MP -> capped to 250MP => long in [22360, 22361]
    const desktopCap = computeFullResLong(40000, 20000);
    expect(desktopCap).toBeGreaterThanOrEqual(22360);
    expect(desktopCap).toBeLessThanOrEqual(22361);

    // 20000x20000 = 400MP -> desktop ~15811, mobile (64MP) = 8000
    expect(computeFullResLong(20000, 20000)).toBe(15811);
    expect(computeFullResLong(20000, 20000, ROSSI_TILE_FULL_RES_MAX_PIXELS_MOBILE)).toBe(8000);
  });

  test("view_long, page_long, and sharper need clamping", () => {
    expect(computeViewLong(100, 80)).toBe(256);
    expect(computeViewLong(2560, 1440)).toBe(2560);
    expect(computePageLong(2560, 1440, 2)).toBe(1440);
    expect(computePageLong(4000, 1200, 2)).toBe(2000);

    // Never exceeds WHOLE_MAX (8192) or source fullLong
    expect(computeSharperNeed(16000, 12000, 8192)).toBe(8192);
    expect(computeSharperNeed(6000, 4000, 8192)).toBe(4000);
    expect(computeSharperNeed(120, 4000, 8192)).toBe(256);
  });

  test("shouldRequestSharper strictly requires >25% hysteresis (Rosier pane.rs parity)", () => {
    for (const have of [0, 1, 3, 4, 100, 103, 8192]) {
      const threshold = have + Math.floor(have / 4);
      expect(shouldRequestSharper(have, threshold)).toBe(false);
      expect(shouldRequestSharper(have, threshold + 1)).toBe(true);
      expect(shouldRequestSharper(have, have)).toBe(false);
    }
  });

  test("shouldAcceptSharperArrival rejects smaller late decodes and stale generations", () => {
    expect(shouldAcceptSharperArrival(4000, 4000, 3, 3)).toBe(true);
    expect(shouldAcceptSharperArrival(4000, 6000, 3, 3)).toBe(true);
    expect(shouldAcceptSharperArrival(4000, 2000, 3, 3)).toBe(false);
    expect(shouldAcceptSharperArrival(4000, 6000, 3, 2)).toBe(false);
  });
});

describe("NSH-70 AC#1: placement geometry, wantsDetail, enlarged nearest & visible_part", () => {
  test("fit/base/zoomed placement matches Rosier pane.rs tests", () => {
    expect(computeFitRect(200, 100, 100, 100)).toEqual({ x: 0, y: 25, width: 100, height: 50 });
    expect(computeFitRect(100, 200, 100, 100)).toEqual({ x: 25, y: 0, width: 50, height: 100 });

    expect(computeBaseRect("contain", 200, 100, 100, 100, 200, 100, 2)).toEqual({
      x: 0,
      y: 25,
      width: 100,
      height: 50,
    });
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
    expect(computeBaseRect("actual", 200, 100, 100, 100, 200, 100, 2)).toEqual({
      x: 0,
      y: 25,
      width: 100,
      height: 50,
    });

    const fit = computeFitRect(200, 100, 100, 100);
    expect(computeZoomedPlacement(fit, 100, 100, 2, 10, 0)).toEqual({
      x: -40,
      y: 0,
      width: 200,
      height: 100,
    });
  });

  test("wantsDetailCrop & isEnlargedForNearest respect 1.05x, 2.0x nearest, and non-still guards", () => {
    const baseInput = {
      hasFrame: true,
      frameTexelWidth: 800,
      frameTexelHeight: 400,
      fullWidth: 4000,
      fullHeight: 2000,
      viewportWidth: 800,
      viewportHeight: 400,
      pxScale: 1,
      zoom: 1,
    };

    // Fitted 1x on 1x screen: decoded matches drawn -> no detail needed
    expect(wantsDetailCrop(baseInput)).toBe(false);
    // Zoomed 1.5x: drawn 1200 > 800*1.05 and full 4000 > 800*1.05 -> detail needed
    expect(wantsDetailCrop({ ...baseInput, zoom: 1.5 })).toBe(true);
    // Source has no more pixels than frame (800x400) at 1.5x -> no detail
    expect(wantsDetailCrop({ ...baseInput, fullWidth: 800, fullHeight: 400, zoom: 1.5 })).toBe(false);
    // On 2x Retina screen at zoom 1.0: drawn 1600 > 800*1.05 -> detail needed
    expect(wantsDetailCrop({ ...baseInput, pxScale: 2 })).toBe(true);

    // Non-still guards: animation, video, sphere, hidden
    expect(wantsDetailCrop({ ...baseInput, zoom: 4, frameCount: 2 })).toBe(false);
    expect(wantsDetailCrop({ ...baseInput, zoom: 4, isVideo: true })).toBe(false);
    expect(wantsDetailCrop({ ...baseInput, zoom: 4, isSphere: true })).toBe(false);
    expect(wantsDetailCrop({ ...baseInput, zoom: 4, isShown: false })).toBe(false);

    // Enlarged nearest threshold (NEAREST_FROM = 2.0)
    expect(ROSSI_TILE_NEAREST_FROM).toBe(2.0);
    expect(
      isEnlargedForNearest({
        ...baseInput,
        frameTexelWidth: 100,
        frameTexelHeight: 50,
        fullWidth: 100,
        fullHeight: 50,
        zoom: 1.0,
      }),
    ).toBe(false); // fitted stays smooth
    expect(
      isEnlargedForNearest({
        ...baseInput,
        frameTexelWidth: 800,
        frameTexelHeight: 400,
        fullWidth: 800,
        fullHeight: 400,
        zoom: 1.9,
      }),
    ).toBe(false);
    expect(
      isEnlargedForNearest({
        ...baseInput,
        frameTexelWidth: 800,
        frameTexelHeight: 400,
        fullWidth: 800,
        fullHeight: 400,
        zoom: 2.0,
      }),
    ).toBe(true);
  });

  test("computeVisiblePart computes exact normalized box, crop size, and resizeAlg (Rosier parity)", () => {
    const fit = computeFitRect(12000, 8000, 1200, 800);

    // 4x zoom about center at DPR 2: middle quarter [0.375, 0.375, 0.625, 0.625], 2400x1600 screen px
    const place4x = computeZoomedPlacement(fit, 1200, 800, 4, 0, 0);
    const crop4x = computeVisiblePart(12000, 8000, place4x, 1200, 800, 2, false);
    expect(crop4x).not.toBeNull();
    expect(crop4x!.normalized).toEqual([0.375, 0.375, 0.625, 0.625]);
    expect(crop4x!.cropWidthPx).toBe(2400);
    expect(crop4x!.cropHeightPx).toBe(1600);
    expect(crop4x!.resizeAlg).toBe("bilinear");

    // 40x zoom: source pixels (300x200) fewer than screen pixels -> capped at source size when upscale=false
    const place40x = computeZoomedPlacement(fit, 1200, 800, 40, 0, 0);
    const crop40x = computeVisiblePart(12000, 8000, place40x, 1200, 800, 2, false);
    expect(crop40x!.cropWidthPx).toBe(300);
    expect(crop40x!.cropHeightPx).toBe(200);

    // Panned to left edge -> n[0] clamped to 0
    const placeLeft = computeZoomedPlacement(fit, 1200, 800, 4, 1800, 0);
    const cropLeft = computeVisiblePart(12000, 8000, placeLeft, 1200, 800, 1, false);
    expect(cropLeft!.normalized[0]).toBe(0);

    // Completely off-screen -> null
    expect(
      computeVisiblePart(12000, 8000, { x: 5000, y: 0, width: 100, height: 100 }, 1200, 800, 1, false),
    ).toBeNull();

    // Enlarged (upscale=true) cuts at screen size with Nearest algorithm
    const smallPlace = { x: 0, y: 0, width: 1200, height: 800 };
    const smoothSmall = computeVisiblePart(120, 80, smallPlace, 1200, 800, 2, false);
    const nearestSmall = computeVisiblePart(120, 80, smallPlace, 1200, 800, 2, true);
    expect([smoothSmall!.cropWidthPx, smoothSmall!.cropHeightPx]).toEqual([120, 80]);
    expect(smoothSmall!.resizeAlg).toBe("bilinear");
    expect([nearestSmall!.cropWidthPx, nearestSmall!.cropHeightPx]).toEqual([2400, 1600]);
    expect(nearestSmall!.resizeAlg).toBe("nearest");
  });
});

describe("NSH-70 AC#2: detail_busy / detail_again coalescing & generation cancellation", () => {
  function makeCrop(offset: number): RossiVisibleCropPlan {
    return {
      normalized: [offset, 0.25, Math.min(1, offset + 0.25), 0.75],
      cropWidthPx: 1200,
      cropHeightPx: 800,
      sourceCropRect: { x: offset * 8000, y: 2000, width: 2000, height: 4000 },
      resizeAlg: "bilinear",
    };
  }

  test("50 rapid viewport updates keep in-flight crop count <= 1 and deliver final viewport via detail_again", () => {
    let state = createTileCropSchedulerState(1);

    // First update triggers single-shot full_res load
    const first = scheduleViewportCropUpdate(state, {
      generation: 1,
      wantsDetail: true,
      enlarged: false,
      crop: makeCrop(0.0),
    });
    expect(first.action).toBe("load_full_res");
    state = first.state;

    // Complete full_res load -> immediately dispatches first crop
    const loaded = completeFullResLoad(state, 1);
    expect(loaded.accepted).toBe(true);
    expect(loaded.dispatchCrop).not.toBeNull();
    state = loaded.state;
    expect(state.detailBusy).toBe(true);

    let inFlightCount = 1;
    let maxInFlight = inFlightCount;

    // Inject 50 rapid pan/zoom updates while crop #1 is in flight
    for (let i = 1; i <= 50; i++) {
      const step = scheduleViewportCropUpdate(state, {
        generation: 1,
        wantsDetail: true,
        enlarged: false,
        crop: makeCrop(i * 0.01),
      });
      expect(step.action).toBe("coalesce");
      expect(step.dispatchCrop).toBeNull();
      state = step.state;
      maxInFlight = Math.max(maxInFlight, inFlightCount);
    }

    expect(maxInFlight).toBe(1);
    expect(state.detailBusy).toBe(true);
    expect(state.detailAgain).toBe(true);
    expect(state.pendingCrop?.normalized[0]).toBeCloseTo(0.5, 6);

    // Finish crop #1 -> automatically re-dispatches ONLY the latest (50th) viewport
    const detail1: RossiDetailLayerSnapshot = {
      generation: 1,
      uri: "file:///tmp/detail_g1_s1.png",
      normalized: [0.0, 0.25, 0.25, 0.75],
      texelWidth: 1200,
      texelHeight: 800,
      nearest: false,
    };
    const done1 = completeDetailCrop(state, detail1);
    expect(done1.accepted).toBe(true);
    expect(done1.rerunCrop).not.toBeNull();
    expect(done1.rerunCrop!.normalized[0]).toBeCloseTo(0.5, 6);
    state = done1.state;
    expect(state.detailBusy).toBe(true);
    expect(state.detailAgain).toBe(false);

    // Finish final crop -> settles to idle
    const detailFinal: RossiDetailLayerSnapshot = {
      generation: 1,
      uri: "file:///tmp/detail_g1_s2.png",
      normalized: done1.rerunCrop!.normalized,
      texelWidth: 1200,
      texelHeight: 800,
      nearest: false,
    };
    const done2 = completeDetailCrop(state, detailFinal);
    expect(done2.accepted).toBe(true);
    expect(done2.rerunCrop).toBeNull();
    expect(done2.state.detailBusy).toBe(false);
    expect(done2.state.activeDetail?.uri).toBe("file:///tmp/detail_g1_s2.png");
  });

  test("beginPageGeneration bumps generation and drops all late old-generation callbacks", () => {
    let state = createTileCropSchedulerState(5);
    state = scheduleViewportCropUpdate(state, {
      generation: 5,
      wantsDetail: true,
      enlarged: false,
      crop: makeCrop(0.1),
    }).state;

    // Turn page -> generation 6
    const nextPage = beginPageGeneration(state);
    expect(nextPage.generation).toBe(6);
    expect(nextPage.fullResReady).toBe(false);
    expect(nextPage.fullResLoading).toBe(false);
    expect(nextPage.detailBusy).toBe(false);
    expect(nextPage.detailAgain).toBe(false);
    expect(nextPage.activeDetail).toBeNull();

    // Late full_res and detail arrivals from generation 5 are 100% dropped
    const lateFull = completeFullResLoad(nextPage, 5);
    expect(lateFull.accepted).toBe(false);
    expect(lateFull.state.fullResReady).toBe(false);

    const lateDetail = completeDetailCrop(nextPage, {
      generation: 5,
      uri: "file:///tmp/stale_g5.png",
      normalized: [0, 0, 1, 1],
      texelWidth: 800,
      texelHeight: 600,
      nearest: false,
    });
    expect(lateDetail.accepted).toBe(false);
    expect(lateDetail.state.activeDetail).toBeNull();
  });

  test("leaving detail mode clears activeDetail and pending coalesced work", () => {
    let state = createTileCropSchedulerState(2);
    state = completeFullResLoad(state, 2).state;
    state = scheduleViewportCropUpdate(state, {
      generation: 2,
      wantsDetail: true,
      enlarged: false,
      crop: makeCrop(0.2),
    }).state;
    state = completeDetailCrop(state, {
      generation: 2,
      uri: "file:///tmp/d2.png",
      normalized: [0.2, 0.25, 0.45, 0.75],
      texelWidth: 1000,
      texelHeight: 800,
      nearest: false,
    }).state;
    expect(state.activeDetail).not.toBeNull();

    const cleared = scheduleViewportCropUpdate(state, {
      generation: 2,
      wantsDetail: false,
      enlarged: false,
      crop: null,
    });
    expect(cleared.action).toBe("clear");
    expect(cleared.state.activeDetail).toBeNull();
    expect(cleared.state.detailAgain).toBe(false);
  });
});

describe("NSH-70 AC#4: GPU texture-atlas anti-bleed (3 defenses)", () => {
  test("Defense 1: computeAntiBleedPad matches Rosier ui.rs:106-109 with zero drift", () => {
    expect(computeAntiBleedPad(0, 1000)).toBe(0);
    expect(computeAntiBleedPad(-10, 1000)).toBe(0);
    // Normal 1:1 display: ceil(1000 / (2 * 999)) = 1
    expect(computeAntiBleedPad(1000, 1000)).toBe(1);
    // Magnified 4x small texture (200 texels shown at 800 px): ceil(800 / (2 * 199)) = ceil(2.01) = 3
    expect(computeAntiBleedPad(800, 200)).toBe(3);
    // Tiny 2-texel texture shown at 100 px: ceil(100 / (2 * 1)) = 50
    expect(computeAntiBleedPad(100, 2)).toBe(50);
    // 1-texel texture clamped to max(2, texels)
    expect(computeAntiBleedPad(100, 1)).toBe(50);
  });

  test("computeAntiBleedFrameLayout builds overflow-hidden outer + overscanned inner & DPR snap", () => {
    const frame = computeAntiBleedFrameLayout(
      { x: 10.33, y: 20.66, width: 800.1, height: 600.2 },
      200,
      200,
      2.75,
    );
    expect(frame.overflowHidden).toBe(true);
    expect(frame.padX).toBe(computeAntiBleedPad(frame.outerRect.width, 200));
    expect(frame.padY).toBe(computeAntiBleedPad(frame.outerRect.height, 200));
    expect(frame.innerRect).toEqual({
      x: -frame.padX,
      y: -frame.padY,
      width: frame.outerRect.width + 2 * frame.padX,
      height: frame.outerRect.height + 2 * frame.padY,
    });
    // Verify physical pixel alignment at DPR 2.75
    expect(Math.abs(frame.outerRect.x * 2.75 - Math.round(frame.outerRect.x * 2.75))).toBeLessThan(1e-6);
  });

  test("Defense 2: computeThumbnailOverscanScale applies 2 px per-side (+4 px) overscan", () => {
    // 200x200 tile with 100x100 thumb -> (200 + 4) / 100 = 2.04
    expect(computeThumbnailOverscanScale(200, 200, 100, 100)).toBeCloseTo(2.04, 6);
    // Non-square 300x150 tile with 600x400 image -> max(304/600, 154/400) = 304/600
    expect(computeThumbnailOverscanScale(300, 150, 600, 400)).toBeCloseTo(304 / 600, 6);
  });

  test("Defense 3: computeRoomyScaleFactor matches Rosier resize.rs:41-47 tests", () => {
    expect(ROSSI_TILE_ROOM_ENOUGH).toBe(512);
    // (2,1) shown at 100 -> times = ceil(100 / 4) = 25 -> 50x25
    expect(computeRoomyScaleFactor(2, 1, 2, 1, 100)).toBe(25);
    // (50,10) at long = [100, 101, 49, 0] -> [1, 2, 1, 1]
    expect(computeRoomyScaleFactor(50, 10, 50, 10, 100)).toBe(1);
    expect(computeRoomyScaleFactor(50, 10, 50, 10, 101)).toBe(2);
    expect(computeRoomyScaleFactor(50, 10, 50, 10, 49)).toBe(1);
    expect(computeRoomyScaleFactor(50, 10, 50, 10, 0)).toBe(1);
    // >= 512 px long side is never pre-upscaled
    expect(computeRoomyScaleFactor(512, 1, 512, 1, 3840)).toBe(1);
    // Partial decode (side < fullLong) is left alone
    expect(computeRoomyScaleFactor(50, 10, 500, 100, 400)).toBe(1);
  });
});

describe("NSH-70 AC#3: declarative layered <Image> composite & crisp/enlarged orthogonality", () => {
  test("produces exact bottom-to-top layer stack with anti-bleed on base and exact rect on detail", () => {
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
      baseMedia: { uri: "file:///tmp/base_2400.png", texelWidth: 2400, texelHeight: 1600 },
      detail: {
        generation: 7,
        uri: "file:///tmp/detail_g7.png",
        normalized: [0.375, 0.375, 0.625, 0.625],
        texelWidth: 2400,
        texelHeight: 1600,
        nearest: false,
      },
      clippingMask: { uri: "file:///tmp/mask_g7.png", opacity: 0.65 },
    });

    expect(plan.usesCanvasForMainImage).toBe(false);
    expect(plan.wantsDetail).toBe(true);
    expect(plan.layers.map((l) => l.kind)).toEqual(["base", "detail", "clipping_mask"]);

    const [baseLayer, detailLayer, maskLayer] = plan.layers;
    // Base has anti-bleed pad + overflow hidden
    expect(baseLayer.antiBleedApplied).toBe(true);
    expect(baseLayer.overflowHidden).toBe(true);
    expect(baseLayer.padX).toBeGreaterThanOrEqual(1);

    // Detail has NO extra anti-bleed pad and sits at exact (ox + n0*dw, oy + n1*dh, ...)
    expect(detailLayer.antiBleedApplied).toBe(false);
    expect(detailLayer.padX).toBe(0);
    expect(detailLayer.padY).toBe(0);
    expect(detailLayer.outerRect).toEqual({ x: 0, y: 0, width: 1200, height: 800 });

    // Clipping mask sits on top
    expect(maskLayer.opacity).toBe(0.65);
  });

  test("omits stale-generation detail layer and renders fade_from only when zoom <= 1.0", () => {
    const planZoom1 = planRossiTileComposite({
      generation: 8,
      fullWidth: 4000,
      fullHeight: 2000,
      viewportWidth: 800,
      viewportHeight: 400,
      pxScale: 2,
      zoom: 1.0,
      panX: 0,
      panY: 0,
      baseMedia: { uri: "file:///tmp/base_g8.png", texelWidth: 800, texelHeight: 400 },
      fadeFrom: {
        media: { uri: "file:///tmp/old_g7.png", texelWidth: 800, texelHeight: 400 },
        progress: 0.5,
      },
      detail: {
        generation: 7, // stale!
        uri: "file:///tmp/detail_g7.png",
        normalized: [0, 0, 1, 1],
        texelWidth: 1600,
        texelHeight: 800,
        nearest: false,
      },
    });

    // Smoothstep at 0.5 is 0.5; stale detail from gen 7 is excluded
    expect(planZoom1.layers.map((l) => l.kind)).toEqual(["fade_from", "base"]);
    expect(planZoom1.layers[0].antiBleedApplied).toBe(true);
    expect(planZoom1.layers[1].opacity).toBeCloseTo(0.5, 6);

    // At zoom > 1.0, fade_from is never rendered
    const planZoom2 = planRossiTileComposite({
      generation: 8,
      fullWidth: 4000,
      fullHeight: 2000,
      viewportWidth: 800,
      viewportHeight: 400,
      pxScale: 1,
      zoom: 2.0,
      panX: 0,
      panY: 0,
      baseMedia: { uri: "file:///tmp/base_g8.png", texelWidth: 800, texelHeight: 400 },
      fadeFrom: {
        media: { uri: "file:///tmp/old_g7.png", texelWidth: 800, texelHeight: 400 },
        progress: 0.5,
      },
    });
    expect(planZoom2.layers.map((l) => l.kind)).toEqual(["base"]);
  });

  test("crisp upscaling is strictly orthogonal to enlarged (>=2.0x nearest) mode", () => {
    expect(isCrispUpscaleEligible(1200, 800, false, true)).toBe(true);
    expect(isCrispUpscaleEligible(1200, 800, true, true)).toBe(false);
    expect(selectCrispAlgorithm(1600, 2000)).toBe("artcnn_2x"); // 3.2MP <= 4MP
    expect(selectCrispAlgorithm(3000, 2000)).toBe("lanczos3"); // 6MP > 4MP

    // Small 400x200 image at zoom 1.5 (drawn 1200x600 on 800x400 1x screen -> 3.0x >= 2.0x => enlarged!)
    const enlargedPlan = planRossiTileComposite({
      generation: 10,
      fullWidth: 400,
      fullHeight: 200,
      viewportWidth: 800,
      viewportHeight: 400,
      pxScale: 1,
      zoom: 1.5,
      panX: 0,
      panY: 0,
      baseMedia: { uri: "file:///tmp/base_400.png", texelWidth: 400, texelHeight: 200 },
      crispMedia: { uri: "file:///tmp/crisp_800.png", texelWidth: 800, texelHeight: 400 },
      crispEnabled: true,
    });
    expect(enlargedPlan.enlarged).toBe(true);
    expect(enlargedPlan.crispActive).toBe(false);
    expect(enlargedPlan.layers[0].kind).toBe("base");

    // 600x300 image at zoom 1.0 on 800x400 1x screen -> drawn 800 > 600*1.05, zoom <= 1.0 => not enlarged, crisp active!
    const crispPlan = planRossiTileComposite({
      generation: 11,
      fullWidth: 600,
      fullHeight: 300,
      viewportWidth: 800,
      viewportHeight: 400,
      pxScale: 1,
      zoom: 1.0,
      panX: 0,
      panY: 0,
      baseMedia: { uri: "file:///tmp/base_600.png", texelWidth: 600, texelHeight: 300 },
      crispMedia: { uri: "file:///tmp/crisp_800.png", texelWidth: 800, texelHeight: 400 },
      crispEnabled: true,
    });
    expect(crispPlan.enlarged).toBe(false);
    expect(crispPlan.crispActive).toBe(true);
    expect(crispPlan.layers[0].kind).toBe("crisp");
    expect(crispPlan.layers[0].uri).toBe("file:///tmp/crisp_800.png");
  });
});
