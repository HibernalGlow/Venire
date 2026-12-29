import { expect, test } from "nsh/test";
import {
  buildVenireLayoutSpring,
  isCriticallyDamped,
} from "../expressive/expressive_motion";
import {
  DETAIL_CENTER_MAX_WIDTH,
  DETAIL_FLOATING_EDGE_MARGIN,
  DETAIL_FLOATING_MAX_WIDTH,
  DETAIL_FLOATING_MIN_WIDTH,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  DETAIL_SIDEBAR_MAX_WIDTH,
  DETAIL_SIDEBAR_MIN_WIDTH,
  PTILO_DETAIL_SIDEBAR_MODE_LIST,
  PtiloDetailSidebarModes,
  PtiloFloatingDragHeader,
  PtiloSidebarModeSwitcher,
  PtiloSidebarPlaceholder,
  PtiloSidebarResizeHandle,
  applySidebarResizeDelta,
  clampFloatingPosition,
  clampFloatingWidth,
  clampSidebarWidth,
  computeDetailSidebarPanelTransform,
  computeSidebarLayoutMetrics,
  computeSidebarResizeSignedDelta,
  createSidebarResizeDragController,
  getSidebarModeMeta,
  isDockedSidebarMode,
  isFloatingSidebarMode,
  needsNarrowWidthFallback,
  resolveDetailModeFromDart,
  resolveDetailSidebarMotionRole,
  resolveDetailSidebarMotionSpec,
  resolveEdgeDockSnap,
  resolveSidebarModePolicy,
  toDartPresentationTuple,
} from "./PtiloDetailSidebarModes";

test("mode list covers all 4 landscape sidebar modes with metadata", () => {
  expect(PTILO_DETAIL_SIDEBAR_MODE_LIST.map((m) => m.mode)).toEqual([
    "dockedLeft",
    "dockedRight",
    "floatingCenter",
    "fullFloating",
  ]);
  expect(isDockedSidebarMode("dockedLeft")).toBe(true);
  expect(isDockedSidebarMode("dockedRight")).toBe(true);
  expect(isDockedSidebarMode("floatingCenter")).toBe(false);
  expect(isDockedSidebarMode("fullFloating")).toBe(false);
  expect(isFloatingSidebarMode("floatingCenter")).toBe(true);
  expect(isFloatingSidebarMode("fullFloating")).toBe(true);
  expect(getSidebarModeMeta("floatingCenter").label).toBe("悬浮居中");
  expect(getSidebarModeMeta("fullFloating").label).toBe("全悬浮");
});

test("needsNarrowWidthFallback matches 420 + 560 = 980px threshold", () => {
  expect(needsNarrowWidthFallback(979, 420)).toBe(true);
  expect(needsNarrowWidthFallback(980, 420)).toBe(false);
  expect(needsNarrowWidthFallback(1280, 420)).toBe(false);
  // Clamps sidebar width to 280..820 before comparison
  expect(needsNarrowWidthFallback(839, 100)).toBe(true);
  expect(needsNarrowWidthFallback(840, 100)).toBe(false);
  expect(needsNarrowWidthFallback(0, 420)).toBe(false);
});

test("clampSidebarWidth and applySidebarResizeDelta enforce direction & bounds", () => {
  expect(clampSidebarWidth(100)).toBe(DETAIL_SIDEBAR_MIN_WIDTH);
  expect(clampSidebarWidth(1200)).toBe(DETAIL_SIDEBAR_MAX_WIDTH);
  expect(clampSidebarWidth(500, 600)).toBe(440); // reserves 160px for background

  // Dragging right edge handle right expands dockedLeft, shrinks dockedRight
  expect(applySidebarResizeDelta(420, 40, "dockedLeft", 1280)).toBe(460);
  expect(applySidebarResizeDelta(420, 40, "dockedRight", 1280)).toBe(380);
  expect(applySidebarResizeDelta(420, -1000, "dockedLeft", 1280)).toBe(DETAIL_SIDEBAR_MIN_WIDTH);
  expect(applySidebarResizeDelta(420, 1000, "dockedRight", 1280)).toBe(DETAIL_SIDEBAR_MIN_WIDTH);
});

test("clampFloatingWidth and clampFloatingPosition stay strictly inside viewport", () => {
  expect(clampFloatingWidth(200, 1280)).toBe(DETAIL_FLOATING_MIN_WIDTH);
  expect(clampFloatingWidth(700, 1280)).toBe(DETAIL_FLOATING_MAX_WIDTH);
  expect(clampFloatingWidth(420, 360)).toBe(336);

  const clampedLow = clampFloatingPosition({
    x: -120,
    y: -40,
    panelWidth: 400,
    panelHeight: 600,
    viewportWidth: 1280,
    viewportHeight: 800,
  });
  expect(clampedLow).toEqual({
    x: DETAIL_FLOATING_EDGE_MARGIN,
    y: DETAIL_FLOATING_EDGE_MARGIN,
  });

  const clampedHigh = clampFloatingPosition({
    x: 2000,
    y: 1200,
    panelWidth: 400,
    panelHeight: 600,
    viewportWidth: 1280,
    viewportHeight: 800,
  });
  expect(clampedHigh).toEqual({
    x: 1280 - 400 - DETAIL_FLOATING_EDGE_MARGIN,
    y: 800 - 600 - DETAIL_FLOATING_EDGE_MARGIN,
  });
});

test("resolveEdgeDockSnap detects left and right snap thresholds", () => {
  expect(
    resolveEdgeDockSnap({ x: 20, panelWidth: 400, viewportWidth: 1280 }),
  ).toBe("dockedLeft");
  expect(
    resolveEdgeDockSnap({ x: 840, panelWidth: 400, viewportWidth: 1280 }),
  ).toBe("dockedRight");
  expect(
    resolveEdgeDockSnap({ x: 400, panelWidth: 400, viewportWidth: 1280 }),
  ).toBe(null);
});

test("Dart presentation tuple round-trips cleanly", () => {
  expect(resolveDetailModeFromDart("sidePanel", "left", true)).toBe("dockedLeft");
  expect(resolveDetailModeFromDart("sidePanel", "right", true)).toBe("dockedRight");
  expect(resolveDetailModeFromDart("sidePanel", "right", false)).toBe("fullFloating");
  expect(resolveDetailModeFromDart("floatingCenter", "right", false)).toBe("floatingCenter");

  for (const mode of ["dockedLeft", "dockedRight", "fullFloating", "floatingCenter"] as const) {
    const t = toDartPresentationTuple(mode);
    expect(resolveDetailModeFromDart(t.presentationStyle, t.sidebarSide, t.sidebarPinned)).toBe(
      mode,
    );
  }
});

test("resolveSidebarModePolicy handles widescreen persistence, narrow fallback, and phone", () => {
  const wideDocked = resolveSidebarModePolicy({
    mode: "dockedRight",
    expanded: true,
    availableWidth: 1440,
    sidebarWidth: 420,
  });
  expect(wideDocked.effectiveMode).toBe("dockedRight");
  expect(wideDocked.isPersistent).toBe(true);
  expect(wideDocked.isFallbackActive).toBe(false);
  expect(wideDocked.backgroundWidth).toBe(1020);
  expect(wideDocked.shouldShowPlaceholder).toBe(false);

  const wideCollapsed = resolveSidebarModePolicy({
    mode: "dockedLeft",
    expanded: false,
    availableWidth: 1440,
    sidebarWidth: 420,
  });
  expect(wideCollapsed.isPersistent).toBe(true);
  expect(wideCollapsed.shouldShowPlaceholder).toBe(true);
  expect(wideCollapsed.backgroundWidth).toBe(1440);

  const narrowFallback = resolveSidebarModePolicy({
    mode: "dockedRight",
    expanded: true,
    availableWidth: 820,
    sidebarWidth: 420,
  });
  expect(narrowFallback.effectiveMode).toBe("floatingCenter");
  expect(narrowFallback.isFallbackActive).toBe(true);
  expect(narrowFallback.isPersistent).toBe(false);

  const phoneForced = resolveSidebarModePolicy({
    mode: "fullFloating",
    expanded: true,
    availableWidth: 390,
    isPhone: true,
  });
  expect(phoneForced.effectiveMode).toBe("floatingCenter");
  expect(phoneForced.isPersistent).toBe(false);
});

test("computeSidebarLayoutMetrics computes exact rects for all 4 modes", () => {
  const left = computeSidebarLayoutMetrics({
    mode: "dockedLeft",
    viewportWidth: 1280,
    viewportHeight: 800,
    sidebarWidth: DETAIL_SIDEBAR_DEFAULT_WIDTH,
  });
  expect(left.left).toBe(0);
  expect(left.width).toBe(420);
  expect(left.showResizeHandle).toBe(true);
  expect(left.scrimOpacity).toBe(0);

  const right = computeSidebarLayoutMetrics({
    mode: "dockedRight",
    viewportWidth: 1280,
    viewportHeight: 800,
    sidebarWidth: 420,
  });
  expect(right.left).toBe(860);
  expect(right.width).toBe(420);
  expect(right.showResizeHandle).toBe(true);

  const center = computeSidebarLayoutMetrics({
    mode: "floatingCenter",
    viewportWidth: 1440,
    viewportHeight: 900,
  });
  expect(center.width).toBe(DETAIL_CENTER_MAX_WIDTH);
  expect(center.left).toBe(200);
  expect(center.scrimOpacity).toBe(0.48);

  const floating = computeSidebarLayoutMetrics({
    mode: "fullFloating",
    viewportWidth: 1280,
    viewportHeight: 800,
    sidebarWidth: 400,
    floatingPosition: { x: 10, y: 20 },
  });
  expect(floating.showDragHeader).toBe(true);
  expect(floating.snapHint).toBe("dockedLeft");
  expect(floating.left).toBe(DETAIL_FLOATING_EDGE_MARGIN);
});

test("detail sidebar motion roles map to critically-damped unified tokens", () => {
  expect(resolveDetailSidebarMotionRole("dockedLeft")).toBe("navWorkspace");
  expect(resolveDetailSidebarMotionRole("dockedRight")).toBe("navWorkspace");
  expect(resolveDetailSidebarMotionRole("floatingCenter")).toBe("overlayDialog");
  expect(resolveDetailSidebarMotionRole("fullFloating")).toBe("overlaySheet");

  for (const mode of ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"] as const) {
    const rich = resolveDetailSidebarMotionSpec(mode, "rich", false);
    expect(rich.isInstant).toBe(false);
    expect(rich.durationMs).toBeGreaterThan(0);
    expect(rich.enableSpatialTransform).toBe(true);
    expect(isCriticallyDamped(rich.spring)).toBe(true);
  }

  const centerRich = resolveDetailSidebarMotionSpec("floatingCenter", "rich", false);
  expect(computeDetailSidebarPanelTransform("floatingCenter", centerRich)).toBe(
    `scale(${centerRich.enterScale})`,
  );
  const dockedRich = resolveDetailSidebarMotionSpec("dockedRight", "rich", false);
  expect(computeDetailSidebarPanelTransform("dockedRight", dockedRich)).toBe(undefined);
});

test("detail sidebar motion degrades cleanly under reduced tier and reducedMotion", () => {
  for (const mode of ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"] as const) {
    for (const spec of [
      resolveDetailSidebarMotionSpec(mode, "rich", true),
      resolveDetailSidebarMotionSpec(mode, "rich", false, true),
      resolveDetailSidebarMotionSpec(mode, "off", false),
    ]) {
      expect(spec.isInstant).toBe(true);
      expect(spec.durationMs).toBe(0);
      expect(spec.enableSpatialTransform).toBe(false);
      expect(spec.enterScale).toBe(1);
      expect(spec.exitScale).toBe(1);
      expect(spec.slideDistance).toBe(0);
      expect(computeDetailSidebarPanelTransform(mode, spec)).toBe(undefined);
      expect(buildVenireLayoutSpring(spec.role, spec.tier, true)).toBe(null);
    }

    const reduced = resolveDetailSidebarMotionSpec(mode, "reduced", false);
    expect(reduced.isInstant).toBe(false);
    expect(reduced.enableSpatialTransform).toBe(false);
    expect(reduced.durationMs).toBeLessThanOrEqual(150);
    expect(computeDetailSidebarPanelTransform(mode, reduced)).toBe(undefined);
    const cfg = buildVenireLayoutSpring(reduced.role, "reduced", false);
    expect(cfg).not.toBe(null);
    expect(cfg?.update?.type).toBe("easeOut");
    expect(cfg?.update?.property).toBe("opacity");
  }
});

test("component exports remain valid without numberOfLines or inline svg", () => {
  const fns = [
    PtiloDetailSidebarModes,
    PtiloSidebarModeSwitcher,
    PtiloSidebarResizeHandle,
    PtiloFloatingDragHeader,
    PtiloSidebarPlaceholder,
  ];
  for (const fn of fns) {
    expect(typeof fn).toBe("function");
    const src = fn.toString();
    expect(src).not.toContain("numberOfLines");
    expect(src).not.toContain("<svg");
  }
});

test("computeSidebarResizeSignedDelta flips sign for dockedRight vs dockedLeft", () => {
  expect(computeSidebarResizeSignedDelta("dockedLeft", 24)).toBe(24);
  expect(computeSidebarResizeSignedDelta("dockedLeft", -18)).toBe(-18);
  expect(computeSidebarResizeSignedDelta("dockedRight", 24)).toBe(-24);
  expect(computeSidebarResizeSignedDelta("dockedRight", -18)).toBe(18);
  // Composes cleanly with applySidebarResizeDelta
  expect(
    applySidebarResizeDelta(
      420,
      -computeSidebarResizeSignedDelta("dockedRight", -40),
      "dockedRight",
      1280,
    ),
  ).toBe(460);
});

test("createSidebarResizeDragController resizes past threshold without accidental collapse", () => {
  const deltas: number[] = [];
  const draggingStates: boolean[] = [];
  let resizeEnds = 0;
  const ctrl = createSidebarResizeDragController({
    getMode: () => "dockedRight",
    onResizeDelta: (d) => deltas.push(d),
    onResizeEnd: () => {
      resizeEnds += 1;
    },
    onDraggingChange: (v) => draggingStates.push(v),
  });

  // Sub-threshold movement does not start drag
  ctrl.begin(800);
  ctrl.move(797);
  expect(ctrl.isDragging()).toBe(false);
  expect(deltas).toEqual([]);

  // Crossing threshold (6px left on dockedRight -> +10px wider) starts drag
  ctrl.move(790);
  expect(ctrl.isDragging()).toBe(true);
  expect(deltas).toEqual([10]);

  // Incremental follow-up drag
  ctrl.move(760);
  expect(deltas).toEqual([10, 30]);

  ctrl.end();
  expect(ctrl.isDragging()).toBe(false);
  expect(ctrl.isTracking()).toBe(false);
  expect(resizeEnds).toBe(1);
  expect(draggingStates).toEqual([true, false]);

  // Trailing onPress after drag must NOT trigger collapse
  expect(ctrl.consumePressShouldCollapse()).toBe(false);
  // Next fresh light tap collapses normally
  expect(ctrl.consumePressShouldCollapse()).toBe(true);
});

test("createSidebarResizeDragController collapses on light tap and resets on cancel", () => {
  const deltas: number[] = [];
  let resizeEnds = 0;
  const ctrl = createSidebarResizeDragController({
    getMode: () => "dockedLeft",
    onResizeDelta: (d) => deltas.push(d),
    onResizeEnd: () => {
      resizeEnds += 1;
    },
  });

  // Light tap with minor 3px jitter
  ctrl.begin(420);
  ctrl.move(423);
  ctrl.end();
  expect(deltas).toEqual([]);
  expect(resizeEnds).toBe(0);
  expect(ctrl.consumePressShouldCollapse()).toBe(true);

  // Cancelled mid-drag resets cleanly without firing onResizeEnd
  ctrl.begin(420);
  ctrl.move(450);
  expect(deltas).toEqual([30]);
  ctrl.cancel();
  expect(ctrl.isTracking()).toBe(false);
  expect(ctrl.isDragging()).toBe(false);
  expect(resizeEnds).toBe(0);
});

test("PtiloSidebarResizeHandle wires touch and desktop pointer events with pagePosition.x", () => {
  const src = PtiloSidebarResizeHandle.toString();
  expect(src).toContain("onTouchStart");
  expect(src).toContain("onTouchMove");
  expect(src).toContain("onTouchEnd");
  expect(src).toContain("onTouchCancel");
  expect(src).toContain("onPressDown");
  expect(src).toContain("onMouseMove");
  expect(src).toContain("onMouseUp");
  expect(src).toContain("pagePosition.x");
});
