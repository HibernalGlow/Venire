import { expect, test } from "nsh/test";
import {
  DETAIL_CENTER_HORIZONTAL_INSET,
  DETAIL_CENTER_MAX_WIDTH,
  DETAIL_FLOATING_EDGE_MARGIN,
  DETAIL_FLOATING_MAX_WIDTH,
  DETAIL_FLOATING_MIN_WIDTH,
  DETAIL_FLOATING_SNAP_THRESHOLD,
  DETAIL_MINIMUM_BACKGROUND_WIDTH,
  DETAIL_MIN_BACKGROUND_RESERVE_ON_ROW,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  DETAIL_SIDEBAR_MAX_WIDTH,
  DETAIL_SIDEBAR_MIN_WIDTH,
  PTILO_DETAIL_SIDEBAR_MODE_LIST,
  applySidebarResizeDelta,
  clampFloatingPosition,
  clampFloatingWidth,
  clampSidebarWidth,
  computeSidebarLayoutMetrics,
  getSidebarModeMeta,
  isDockedSidebarMode,
  isFloatingSidebarMode,
  needsNarrowWidthFallback,
  resolveDetailModeFromDart,
  resolveEdgeDockSnap,
  resolveSidebarModePolicy,
  toDartPresentationTuple,
  type PtiloDetailSidebarMode,
} from "../packages/venire-ui/src/components/detail/detail_sidebar_modes_contract";
import {
  PTILO_DETAIL_FLOATING_CENTER_INSET,
  PTILO_DETAIL_MIN_BACKGROUND_WIDTH,
  classifyMediaOrientation,
  clampSidebarWidth as clampResponsiveSidebarWidth,
  computeOrientationYieldSidebarWidth,
  computeResponsiveMediaLayout,
  computeResponsiveSafeMargins,
  describeResponsiveMediaLayout,
  needsNarrowSidebarFallback,
  rectsOverlap,
} from "../packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout";
import {
  clampCarouselIndex,
  getPreloadNeighborIndices,
  resolveCarouselDotTransitionStyle,
  resolveCarouselIndicatorText,
  resolveCarouselKeyAction,
  resolveCarouselProgress,
  resolveCarouselSlideStyle,
  resolveCarouselTransitionSpec,
  stepCarouselIndex,
} from "../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";

// ---------------------------------------------------------------------------
// 1. Detail sidebar mode contract
// ---------------------------------------------------------------------------

test("detail sidebar mode metadata partitions docked vs floating modes cleanly", () => {
  const modes = PTILO_DETAIL_SIDEBAR_MODE_LIST.map((item) => item.mode);
  expect(modes).toEqual(["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"]);
  expect(new Set(modes).size).toBe(4);

  for (const mode of modes) {
    const meta = getSidebarModeMeta(mode);
    expect(meta.mode).toBe(mode);
    expect(meta.label.trim().length).toBeGreaterThan(0);
    expect(meta.shortLabel.trim().length).toBeGreaterThan(0);
    expect(isDockedSidebarMode(mode)).toBe(!isFloatingSidebarMode(mode));
  }

  expect(isDockedSidebarMode("dockedLeft")).toBe(true);
  expect(isDockedSidebarMode("dockedRight")).toBe(true);
  expect(isFloatingSidebarMode("floatingCenter")).toBe(true);
  expect(isFloatingSidebarMode("fullFloating")).toBe(true);
});

test("narrow-width fallback threshold matches across sidebar contract and responsive layout", () => {
  expect(DETAIL_MINIMUM_BACKGROUND_WIDTH).toBe(PTILO_DETAIL_MIN_BACKGROUND_WIDTH);
  expect(DETAIL_FLOATING_CENTER_INSET_SAFE()).toBe(PTILO_DETAIL_FLOATING_CENTER_INSET);

  const cases: ReadonlyArray<readonly [number, number]> = [
    [0, 420],
    [-100, 420],
    [Number.NaN, 420],
    [979, 420],
    [980, 420],
    [839, 100], // clamped sidebar 280 + 560 = 840
    [840, 100],
    [1379, 1200], // clamped sidebar 820 + 560 = 1380
    [1380, 1200],
  ];

  for (const [viewportWidth, sidebarWidth] of cases) {
    expect(needsNarrowWidthFallback(viewportWidth, sidebarWidth)).toBe(
      needsNarrowSidebarFallback(viewportWidth, sidebarWidth),
    );
  }

  expect(needsNarrowWidthFallback(979, 420)).toBe(true);
  expect(needsNarrowWidthFallback(980, 420)).toBe(false);
  expect(needsNarrowWidthFallback(0, 420)).toBe(false);
  expect(needsNarrowWidthFallback(839, 100)).toBe(true);
  expect(needsNarrowWidthFallback(840, 100)).toBe(false);
});

function DETAIL_FLOATING_CENTER_INSET_SAFE(): number {
  return DETAIL_CENTER_HORIZONTAL_INSET;
}

test("sidebar width clamp and resize delta respect bounds and side direction", () => {
  expect(clampSidebarWidth(100)).toBe(DETAIL_SIDEBAR_MIN_WIDTH);
  expect(clampSidebarWidth(1200)).toBe(DETAIL_SIDEBAR_MAX_WIDTH);
  expect(clampSidebarWidth(Number.NaN)).toBe(DETAIL_SIDEBAR_DEFAULT_WIDTH);

  // With availableWidth = 600, maxForRow = 600 - 160 = 440
  expect(clampSidebarWidth(700, 600)).toBe(600 - DETAIL_MIN_BACKGROUND_RESERVE_ON_ROW);
  // With very narrow availableWidth = 300, min width still wins
  expect(clampSidebarWidth(500, 300)).toBe(DETAIL_SIDEBAR_MIN_WIDTH);

  // Resize delta is signed oppositely for dockedLeft vs dockedRight
  expect(applySidebarResizeDelta(400, 50, "dockedLeft", 1280)).toBe(450);
  expect(applySidebarResizeDelta(400, 50, "dockedRight", 1280)).toBe(350);
  expect(applySidebarResizeDelta(400, -500, "dockedLeft", 1280)).toBe(DETAIL_SIDEBAR_MIN_WIDTH);
  expect(applySidebarResizeDelta(400, -1000, "dockedRight", 1280)).toBe(DETAIL_SIDEBAR_MAX_WIDTH);

  // Floating width clamp difference contract:
  // contract module uses viewport - 2*margin, responsive module caps at viewport * 0.42
  expect(clampFloatingWidth(200, 1280)).toBe(DETAIL_FLOATING_MIN_WIDTH);
  expect(clampFloatingWidth(900, 1280)).toBe(DETAIL_FLOATING_MAX_WIDTH);
  expect(clampResponsiveSidebarWidth(480, 900, "fullFloating")).toBe(378);
  expect(clampFloatingWidth(480, 900)).toBe(DETAIL_FLOATING_MAX_WIDTH);
});

test("floating position clamping and edge dock snap honor thresholds", () => {
  const clamped = clampFloatingPosition({
    x: -50,
    y: 9999,
    panelWidth: 400,
    panelHeight: 600,
    viewportWidth: 1200,
    viewportHeight: 800,
  });
  expect(clamped).toEqual({
    x: DETAIL_FLOATING_EDGE_MARGIN,
    y: 800 - 600 - DETAIL_FLOATING_EDGE_MARGIN,
  });

  const nonFinite = clampFloatingPosition({
    x: Number.NaN,
    y: Number.POSITIVE_INFINITY,
    panelWidth: 400,
    panelHeight: 600,
    viewportWidth: 1200,
    viewportHeight: 800,
  });
  expect(nonFinite).toEqual({
    x: DETAIL_FLOATING_EDGE_MARGIN,
    y: DETAIL_FLOATING_EDGE_MARGIN,
  });

  expect(
    resolveEdgeDockSnap({
      x: DETAIL_FLOATING_SNAP_THRESHOLD,
      panelWidth: 400,
      viewportWidth: 1200,
    }),
  ).toBe("dockedLeft");
  expect(
    resolveEdgeDockSnap({
      x: 1200 - 400 - DETAIL_FLOATING_SNAP_THRESHOLD,
      panelWidth: 400,
      viewportWidth: 1200,
    }),
  ).toBe("dockedRight");
  expect(
    resolveEdgeDockSnap({
      x: 400,
      panelWidth: 400,
      viewportWidth: 1200,
    }),
  ).toBeNull();
});

test("Dart presentation tuple roundtrips all four sidebar modes", () => {
  const modes: readonly PtiloDetailSidebarMode[] = [
    "dockedLeft",
    "dockedRight",
    "floatingCenter",
    "fullFloating",
  ];
  for (const mode of modes) {
    const tuple = toDartPresentationTuple(mode);
    expect(
      resolveDetailModeFromDart(
        tuple.presentationStyle,
        tuple.sidebarSide,
        tuple.sidebarPinned,
      ),
    ).toBe(mode);
  }
  expect(resolveDetailModeFromDart("domeSheet", "left", true)).toBe("floatingCenter");
});

test("sidebar mode policy and layout metrics handle phone, wide desktop, and narrow fallback", () => {
  const phone = resolveSidebarModePolicy({
    mode: "dockedRight",
    expanded: true,
    availableWidth: 390,
    isPhone: true,
  });
  expect(phone.effectiveMode).toBe("floatingCenter");
  expect(phone.isFallbackActive).toBe(true);
  expect(phone.isPersistent).toBe(false);
  expect(phone.shouldShowPlaceholder).toBe(false);

  const wideCollapsed = resolveSidebarModePolicy({
    mode: "dockedLeft",
    expanded: false,
    availableWidth: 1440,
    sidebarWidth: 420,
  });
  expect(wideCollapsed.effectiveMode).toBe("dockedLeft");
  expect(wideCollapsed.isPersistent).toBe(true);
  expect(wideCollapsed.isFallbackActive).toBe(false);
  expect(wideCollapsed.shouldShowPlaceholder).toBe(true);
  expect(wideCollapsed.backgroundWidth).toBe(1440);

  const narrowFallback = resolveSidebarModePolicy({
    mode: "dockedRight",
    expanded: true,
    availableWidth: 900,
    sidebarWidth: 420,
  });
  expect(narrowFallback.effectiveMode).toBe("floatingCenter");
  expect(narrowFallback.isFallbackActive).toBe(true);
  expect(narrowFallback.isPersistent).toBe(false);

  const disabledAdapt = resolveSidebarModePolicy({
    mode: "dockedRight",
    expanded: true,
    availableWidth: 900,
    sidebarWidth: 420,
    autoAdaptForNarrowWidth: false,
  });
  expect(disabledAdapt.effectiveMode).toBe("dockedRight");
  expect(disabledAdapt.isFallbackActive).toBe(false);

  const centerDesktop = computeSidebarLayoutMetrics({
    mode: "floatingCenter",
    viewportWidth: 1600,
    viewportHeight: 900,
  });
  expect(centerDesktop.width).toBe(DETAIL_CENTER_MAX_WIDTH);
  expect(centerDesktop.showDragHeader).toBe(false);
  expect(centerDesktop.showResizeHandle).toBe(false);

  const centerPhone = computeSidebarLayoutMetrics({
    mode: "floatingCenter",
    viewportWidth: 390,
    viewportHeight: 844,
  });
  expect(centerPhone.left).toBe(0);
  expect(centerPhone.top).toBe(0);
  expect(centerPhone.width).toBe(390);
  expect(centerPhone.height).toBe(844);

  const floatingSnap = computeSidebarLayoutMetrics({
    mode: "fullFloating",
    viewportWidth: 1280,
    viewportHeight: 800,
    sidebarWidth: 400,
    floatingPosition: { x: 16, y: 20 },
  });
  expect(floatingSnap.showDragHeader).toBe(true);
  expect(floatingSnap.snapHint).toBe("dockedLeft");
});

// ---------------------------------------------------------------------------
// 2. Responsive media orientation breakpoints & non-overlapping solver
// ---------------------------------------------------------------------------

test("classifyMediaOrientation matches exact aspect-ratio breakpoints", () => {
  expect(classifyMediaOrientation(0, 100)).toEqual({ orientation: "square", aspectRatio: 1 });
  expect(classifyMediaOrientation(Number.NaN, 100)).toEqual({ orientation: "square", aspectRatio: 1 });

  expect(classifyMediaOrientation(84, 100).orientation).toBe("portrait");
  expect(classifyMediaOrientation(85, 100).orientation).toBe("square");
  expect(classifyMediaOrientation(115, 100).orientation).toBe("square");
  expect(classifyMediaOrientation(116, 100).orientation).toBe("landscape");
  expect(classifyMediaOrientation(219, 100).orientation).toBe("landscape");
  expect(classifyMediaOrientation(220, 100).orientation).toBe("panorama");
});

test("orientation-yield sidebar width reduces width monotonically from portrait to panorama", () => {
  const portraitW = computeOrientationYieldSidebarWidth("portrait", 1440, 420, "dockedRight");
  const squareW = computeOrientationYieldSidebarWidth("square", 1440, 420, "dockedRight");
  const landscapeW = computeOrientationYieldSidebarWidth("landscape", 1440, 420, "dockedRight");
  const panoramaW = computeOrientationYieldSidebarWidth("panorama", 1440, 420, "dockedRight");

  expect(portraitW).toBeGreaterThanOrEqual(squareW);
  expect(squareW).toBeGreaterThanOrEqual(landscapeW);
  expect(landscapeW).toBeGreaterThanOrEqual(panoramaW);

  expect(computeOrientationYieldSidebarWidth("landscape", 1440, 420, "floatingCenter")).toBe(
    1440 - PTILO_DETAIL_FLOATING_CENTER_INSET * 2,
  );
});

test("responsive media layout keeps media inside stage and avoids sidebar overlap across forms", () => {
  const safeMarginsPhone = computeResponsiveSafeMargins(
    {
      viewportWidth: 390,
      viewportHeight: 844,
      mediaWidth: 1000,
      mediaHeight: 1500,
      sidebarForm: "floatingCenter",
      isPhone: true,
      safeInsets: { top: 44, bottom: 34 },
    },
    "portrait",
    "floatingCenter",
  );
  expect(safeMarginsPhone.left).toBe(16);
  expect(safeMarginsPhone.top).toBe(54);
  expect(safeMarginsPhone.bottom).toBe(44);

  const forms = ["dockedLeft", "dockedRight", "fullFloating"] as const;
  for (const sidebarForm of forms) {
    const res = computeResponsiveMediaLayout({
      viewportWidth: 1440,
      viewportHeight: 900,
      mediaWidth: 3200,
      mediaHeight: 1000,
      sidebarForm,
      autoYieldByOrientation: true,
    });
    expect(res.orientation).toBe("panorama");
    expect(res.effectiveSidebarForm).toBe(sidebarForm);
    expect(res.narrowFallbackApplied).toBe(false);
    expect(res.fitMode).toBe("panorama-scroll-x");
    expect(res.requiresHorizontalPan).toBe(true);
    expect(rectsOverlap(res.stageRect, res.sidebarRect)).toBe(false);
    expect(res.mediaRect.x).toBeGreaterThanOrEqual(res.stageRect.x - 0.02);
    expect(res.mediaRect.y).toBeGreaterThanOrEqual(res.stageRect.y - 0.02);
    expect(res.mediaRect.x + res.mediaRect.width).toBeLessThanOrEqual(
      res.stageRect.x + res.stageRect.width + 0.02,
    );
    expect(res.mediaRect.y + res.mediaRect.height).toBeLessThanOrEqual(
      res.stageRect.y + res.stageRect.height + 0.02,
    );
  }

  const narrow = computeResponsiveMediaLayout({
    viewportWidth: 800,
    viewportHeight: 600,
    mediaWidth: 900,
    mediaHeight: 1200,
    sidebarForm: "dockedRight",
    sidebarWidth: 420,
  });
  expect(narrow.narrowFallbackApplied).toBe(true);
  expect(narrow.effectiveSidebarForm).toBe("floatingCenter");
  expect(describeResponsiveMediaLayout(narrow)).toContain("窄屏回退居中");

  expect(
    rectsOverlap({ x: 0, y: 0, width: 100, height: 100 }, { x: 100, y: 0, width: 100, height: 100 }),
  ).toBe(false);
  expect(
    rectsOverlap({ x: 0, y: 0, width: 100, height: 100 }, { x: 99, y: 0, width: 100, height: 100 }),
  ).toBe(true);
});

// ---------------------------------------------------------------------------
// 3. Global carousel pure state & motion contract
// ---------------------------------------------------------------------------

test("carousel index clamping, stepping, and indicator formatting handle edge cases", () => {
  expect(clampCarouselIndex(5, 0)).toBe(0);
  expect(clampCarouselIndex(Number.NaN, 4)).toBe(0);
  expect(clampCarouselIndex(-2, 4)).toBe(0);
  expect(clampCarouselIndex(9, 4)).toBe(3);
  expect(clampCarouselIndex(2.9, 4)).toBe(2);

  expect(stepCarouselIndex(0, -1, 4, false)).toBe(0);
  expect(stepCarouselIndex(3, 1, 4, false)).toBe(3);
  expect(stepCarouselIndex(0, -1, 4, true)).toBe(3);
  expect(stepCarouselIndex(3, 1, 4, true)).toBe(0);
  expect(stepCarouselIndex(1, 5, 4, true)).toBe(2);
  expect(stepCarouselIndex(0, 1, 0, true)).toBe(0);

  expect(resolveCarouselIndicatorText(0, 0)).toBe("0 / 0");
  expect(resolveCarouselIndicatorText(1, 5)).toBe("2 / 5");
  expect(resolveCarouselIndicatorText(99, 5)).toBe("5 / 5");
});

test("carousel preload neighbor indices stay unique and never include current index", () => {
  expect(getPreloadNeighborIndices(0, 0, 1, false)).toEqual([]);
  expect(getPreloadNeighborIndices(1, 5, 0, false)).toEqual([]);
  expect(getPreloadNeighborIndices(0, 5, 1, false)).toEqual([1]);
  expect(getPreloadNeighborIndices(0, 5, 1, true)).toEqual([1, 4]);
  expect(getPreloadNeighborIndices(2, 3, 2, true).sort((a, b) => a - b)).toEqual([0, 1]);
  expect(getPreloadNeighborIndices(2, 3, 2, true).includes(2)).toBe(false);
});

test("carousel keyboard action mapping covers arrows, Home/End, and activation keys", () => {
  expect(resolveCarouselKeyAction("ArrowLeft")).toBe("prev");
  expect(resolveCarouselKeyAction("Left")).toBe("prev");
  expect(resolveCarouselKeyAction("ArrowRight")).toBe("next");
  expect(resolveCarouselKeyAction("Right")).toBe("next");
  expect(resolveCarouselKeyAction("Home")).toBe("first");
  expect(resolveCarouselKeyAction("End")).toBe("last");
  expect(resolveCarouselKeyAction("Enter")).toBe("activate");
  expect(resolveCarouselKeyAction(" ")).toBe("activate");
  expect(resolveCarouselKeyAction("Spacebar")).toBe("activate");
  expect(resolveCarouselKeyAction("Escape")).toBeNull();
});

test("carousel motion transition spec degrades cleanly under reduced motion", () => {
  const rich = resolveCarouselTransitionSpec("rich", false, false);
  const reduced = resolveCarouselTransitionSpec("rich", true, false);
  const explicitReduced = resolveCarouselTransitionSpec("rich", false, true);

  expect(rich.role).toBe("mediaStage");
  expect(rich.isInstant).toBe(false);
  expect(rich.enableSpatialTransform).toBe(true);

  expect(reduced.isInstant).toBe(true);
  expect(explicitReduced.isInstant).toBe(true);

  expect(resolveCarouselProgress(0, reduced)).toBe(0);
  expect(resolveCarouselProgress(0.25, reduced)).toBe(1);
  expect(resolveCarouselProgress(1, rich)).toBe(1);

  const instantSlide = resolveCarouselSlideStyle(1, 0.4, reduced);
  expect(instantSlide).toEqual({ opacity: 1 });
  expect(resolveCarouselDotTransitionStyle(reduced)).toEqual({});

  const movingSlide = resolveCarouselSlideStyle(1, 0.5, rich);
  expect(typeof movingSlide.transform).toBe("string");
  expect(movingSlide.transform).toContain("translateX(");
  expect(movingSlide.transform).toContain("scale(");
});
