import { expect, test } from "nsh/test";
import {
  VENIRE_MOTION_DURATIONS,
  buildVenireLayoutSpring,
  dampingRatioOf,
  isCriticallyDamped,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  VenireNonModalSideDrawer,
  computeSideDrawerGeometry,
  computeVenireSideDrawerWidth,
  resolveSideDrawerMotionSpec,
} from "../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer";
import {
  VenireWorkspaceSwitcherPopover,
  resolveWorkspaceSwitcherMotionSpec,
  resolveWorkspaceSwitcherPopoverClasses,
  resolveWorkspaceSwitcherProgress,
  resolveWorkspaceSwitcherTransform,
} from "../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover";

test("NSH-68 R61: VenireNonModalSideDrawer motion spec maps to overlaySheet / defaultSpatial", () => {
  const rich = resolveSideDrawerMotionSpec("rich", false, false);
  expect(rich.role).toBe("overlaySheet");
  expect(rich.m3Token).toBe("defaultSpatial");
  expect(rich.durationMs).toBe(VENIRE_MOTION_DURATIONS.sidebarTransition);
  expect(rich.slideDistance).toBe(32);
  expect(rich.enableSpatialTransform).toBe(true);
  expect(rich.isInstant).toBe(false);
  expect(isCriticallyDamped(rich.spring)).toBe(true);
  expect(dampingRatioOf(rich.spring)).toBeGreaterThanOrEqual(0.999);
  expect(rich.layoutSpring).not.toBeNull();

  const reducedTier = resolveSideDrawerMotionSpec("reduced", false, false);
  expect(reducedTier.isInstant).toBe(false);
  expect(reducedTier.enableSpatialTransform).toBe(false);
  expect(reducedTier.durationMs).toBeLessThanOrEqual(150);
  const reducedUpdate = reducedTier.layoutSpring?.update;
  expect(reducedUpdate?.type).toBe("easeOut");
  expect(reducedUpdate && "property" in reducedUpdate ? reducedUpdate.property : undefined).toBe("opacity");

  for (const offSpec of [
    resolveSideDrawerMotionSpec("off", false, false),
    resolveSideDrawerMotionSpec("rich", true, false),
    resolveSideDrawerMotionSpec("rich", false, true),
    resolveSideDrawerMotionSpec("standard", true, true),
  ]) {
    expect(offSpec.isInstant).toBe(true);
    expect(offSpec.durationMs).toBe(0);
    expect(offSpec.enableSpatialTransform).toBe(false);
    expect(offSpec.slideDistance).toBe(0);
    expect(offSpec.layoutSpring).toBeNull();
    expect(buildVenireLayoutSpring("overlaySheet", "rich", true)).toBeNull();
  }
});

test("NSH-68 R61: computeSideDrawerGeometry enforces landscapeSplit vs desktopInspector & reducedMotion snap", () => {
  const widthInspector = computeVenireSideDrawerWidth("desktopInspector", undefined, 1280);
  expect(widthInspector).toBe(340);
  const widthSplit = computeVenireSideDrawerWidth("landscapeSplit", undefined, 1280);
  expect(widthSplit).toBe(320);

  const rich = resolveSideDrawerMotionSpec("rich", false, false);
  const midSplit = computeSideDrawerGeometry({
    open: true,
    variant: "landscapeSplit",
    effectiveWidth: widthSplit,
    drawerPadding: 12,
    contentGap: 12,
    rawProgress: 0.5,
    motion: rich,
  });
  expect(midSplit.isVisible).toBe(true);
  expect(midSplit.progress).toBeGreaterThan(0);
  expect(midSplit.progress).toBeLessThanOrEqual(1);
  expect(midSplit.contentScale).toBeLessThan(1);
  expect(midSplit.slideOffset).toBeGreaterThanOrEqual(0);

  const openInspector = computeSideDrawerGeometry({
    open: true,
    variant: "desktopInspector",
    effectiveWidth: widthInspector,
    drawerPadding: 12,
    contentGap: 12,
    rawProgress: 1,
    motion: rich,
  });
  expect(openInspector.contentScale).toBe(1.0);
  expect(openInspector.slideOffset).toBeCloseTo(0, 5);
  expect(openInspector.yieldRight).toBeCloseTo(widthInspector + 24, 5);

  // Explicit reducedMotion snaps immediately with zero slide/scale
  const instant = resolveSideDrawerMotionSpec("rich", false, true);
  const snappedOpen = computeSideDrawerGeometry({
    open: true,
    variant: "landscapeSplit",
    effectiveWidth: widthSplit,
    drawerPadding: 12,
    contentGap: 12,
    rawProgress: 0.35,
    motion: instant,
  });
  expect(snappedOpen.progress).toBe(1);
  expect(snappedOpen.isVisible).toBe(true);
  expect(snappedOpen.contentScale).toBe(1.0);
  expect(snappedOpen.slideOffset).toBe(0);
  expect(snappedOpen.opacity).toBe(1);

  const snappedClosed = computeSideDrawerGeometry({
    open: false,
    variant: "landscapeSplit",
    effectiveWidth: widthSplit,
    drawerPadding: 12,
    contentGap: 12,
    rawProgress: 0.65,
    motion: instant,
  });
  expect(snappedClosed.progress).toBe(0);
  expect(snappedClosed.isVisible).toBe(false);
  expect(snappedClosed.yieldRight).toBe(0);
  expect(snappedClosed.opacity).toBe(0);
});

test("NSH-68 R61: VenireWorkspaceSwitcherPopover maps to overlayPopover / fastSpatial & degrades cleanly", () => {
  const rich = resolveWorkspaceSwitcherMotionSpec("rich", false, false);
  expect(rich.role).toBe("overlayPopover");
  expect(rich.m3Token).toBe("fastSpatial");
  expect(rich.durationMs).toBe(VENIRE_MOTION_DURATIONS.fastEffects);
  expect(rich.enterScale).toBe(0.96);
  expect(rich.enableSpatialTransform).toBe(true);
  expect(rich.isInstant).toBe(false);
  expect(isCriticallyDamped(rich.spring)).toBe(true);
  expect(dampingRatioOf(rich.spring)).toBeGreaterThanOrEqual(0.999);
  expect(rich.layoutSpring).not.toBeNull();

  const richClasses = resolveWorkspaceSwitcherPopoverClasses(rich);
  expect(richClasses.popupClass).toBe("transition-all duration-150");
  expect(richClasses.popupClass).not.toContain("duration-[");
  expect(richClasses.popupStartingClass).toBe("opacity-0 scale-95");
  expect(richClasses.popupClass).not.toContain("duration-300");

  // Reduced tier: opacity-only fade with neutral scale & static duration class
  const reducedTier = resolveWorkspaceSwitcherMotionSpec("reduced", false, false);
  expect(reducedTier.isInstant).toBe(false);
  expect(reducedTier.enableSpatialTransform).toBe(false);
  expect(reducedTier.durationMs).toBeLessThanOrEqual(150);
  const reducedClasses = resolveWorkspaceSwitcherPopoverClasses(reducedTier);
  expect(reducedClasses.popupClass).toBe("transition-opacity duration-75");
  expect(reducedClasses.popupClass).not.toContain("duration-[");
  expect(reducedClasses.popupStartingClass).toBe("opacity-0");
  const reducedTransform = resolveWorkspaceSwitcherTransform(0.5, 336, 286, reducedTier);
  expect(reducedTransform.scale).toBe(1);
  expect(reducedTransform.dx).toBe(0);
  expect(reducedTransform.dy).toBe(0);
  expect(reducedTransform.opacity).toBeCloseTo(0.5, 5);

  // Instant / reducedMotion: zero classes, zero duration, snap progress
  for (const offSpec of [
    resolveWorkspaceSwitcherMotionSpec("off", false, false),
    resolveWorkspaceSwitcherMotionSpec("rich", true, false),
    resolveWorkspaceSwitcherMotionSpec("rich", false, true),
  ]) {
    expect(offSpec.isInstant).toBe(true);
    expect(offSpec.durationMs).toBe(0);
    expect(offSpec.layoutSpring).toBeNull();
    const offClasses = resolveWorkspaceSwitcherPopoverClasses(offSpec);
    expect(offClasses.popupClass).toBe("");
    expect(offClasses.popupStartingClass).toBe("");
    expect(offClasses.popupEndingClass).toBe("");
    expect(resolveWorkspaceSwitcherProgress(0.42, true, offSpec)).toBe(1);
    expect(resolveWorkspaceSwitcherProgress(0.42, false, offSpec)).toBe(0);
  }

  // Normal progress curve strictly bounded in [0, 1]
  expect(resolveWorkspaceSwitcherProgress(0, true, rich)).toBe(0);
  expect(resolveWorkspaceSwitcherProgress(1, true, rich)).toBe(1);
  const pMid = resolveWorkspaceSwitcherProgress(0.5, true, rich);
  expect(pMid).toBeGreaterThan(0);
  expect(pMid).toBeLessThanOrEqual(1);

  const midTransform = resolveWorkspaceSwitcherTransform(pMid, 336, 286, rich);
  expect(midTransform.scale).toBeGreaterThanOrEqual(0.96);
  expect(midTransform.scale).toBeLessThanOrEqual(1);
  expect(midTransform.dx).toBeLessThanOrEqual(0);
  expect(midTransform.dy).toBeLessThanOrEqual(0);
});

test("NSH-68 R61: Drawer & Popover exports avoid inline svg or numberOfLines", () => {
  expect(typeof VenireNonModalSideDrawer).toBe("function");
  expect(typeof VenireWorkspaceSwitcherPopover).toBe("function");
  for (const fn of [VenireNonModalSideDrawer, VenireWorkspaceSwitcherPopover]) {
    const src = fn.toString();
    expect(src).not.toContain("numberOfLines");
    expect(src).not.toContain("<svg");
  }
});
