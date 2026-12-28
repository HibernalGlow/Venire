import { expect, test } from "nsh/test";
import {
  VENIRE_MOTION_DURATIONS,
  buildVenireLayoutSpring,
  isCriticallyDamped,
} from "../expressive/expressive_motion";
import {
  VenireSidebarWorkspaceBubbles,
  resolveSidebarBubbleMotionSpec,
  resolveSidebarBubbleProgress,
} from "./VenireSidebarWorkspaceBubbles";

test("sidebar bubble motion specs map to unified critically-damped tokens", () => {
  const barRich = resolveSidebarBubbleMotionSpec("bar", "rich", false);
  expect(barRich.role).toBe("navWorkspace");
  expect(barRich.durationMs).toBe(VENIRE_MOTION_DURATIONS.sidebarTransition);
  expect(barRich.enableSpatialTransform).toBe(true);
  expect(barRich.isInstant).toBe(false);
  expect(isCriticallyDamped(barRich.spring)).toBe(true);

  const itemRich = resolveSidebarBubbleMotionSpec("item", "rich", false);
  expect(itemRich.role).toBe("microEffect");
  expect(itemRich.durationMs).toBe(VENIRE_MOTION_DURATIONS.fastEffects);
  expect(itemRich.enableSpatialTransform).toBe(false);
  expect(itemRich.isInstant).toBe(false);
  expect(isCriticallyDamped(itemRich.spring)).toBe(true);
});

test("sidebar bubble motion degrades cleanly under reduced tier and reducedMotion", () => {
  // Explicit reducedMotion or systemReducedMotion or tier='off' snaps instantly (0ms)
  for (const spec of [
    resolveSidebarBubbleMotionSpec("bar", "rich", true),
    resolveSidebarBubbleMotionSpec("bar", "rich", false, true),
    resolveSidebarBubbleMotionSpec("bar", "off", false),
    resolveSidebarBubbleMotionSpec("item", "standard", true),
    resolveSidebarBubbleMotionSpec("item", "rich", false, true),
    resolveSidebarBubbleMotionSpec("item", "off", false),
  ]) {
    expect(spec.isInstant).toBe(true);
    expect(spec.durationMs).toBe(0);
    expect(spec.enableSpatialTransform).toBe(false);
    expect(spec.staggerStepMs).toBe(0);
    expect(spec.slideDistance).toBe(0);
    expect(buildVenireLayoutSpring(spec.role, spec.tier, true)).toBe(null);
  }

  // Tier 'reduced' uses short opacity fade with zero spatial transform
  const barReduced = resolveSidebarBubbleMotionSpec("bar", "reduced", false);
  expect(barReduced.isInstant).toBe(false);
  expect(barReduced.enableSpatialTransform).toBe(false);
  expect(barReduced.durationMs).toBeLessThanOrEqual(150);
  const reducedConfig = buildVenireLayoutSpring("navWorkspace", "reduced", false);
  expect(reducedConfig).not.toBe(null);
  expect(reducedConfig?.update?.type).toBe("easeOut");
  expect(reducedConfig?.update?.property).toBe("opacity");
});

test("resolveSidebarBubbleProgress clamps in normal mode and snaps under reducedMotion", () => {
  const richBar = resolveSidebarBubbleMotionSpec("bar", "rich", false);
  expect(resolveSidebarBubbleProgress(0.42, 1, richBar)).toBe(0.42);
  expect(resolveSidebarBubbleProgress(-0.5, 0, richBar)).toBe(0);
  expect(resolveSidebarBubbleProgress(1.8, 1, richBar)).toBe(1);
  expect(resolveSidebarBubbleProgress(undefined, 1, richBar)).toBe(1);

  const reducedBar = resolveSidebarBubbleMotionSpec("bar", "rich", true);
  expect(resolveSidebarBubbleProgress(0.42, 1, reducedBar)).toBe(1);
  expect(resolveSidebarBubbleProgress(0.65, 0, reducedBar)).toBe(0);
});

test("VenireSidebarWorkspaceBubbles export avoids hardcoded svg or numberOfLines", () => {
  expect(typeof VenireSidebarWorkspaceBubbles).toBe("function");
  const src = VenireSidebarWorkspaceBubbles.toString();
  expect(src).not.toContain("numberOfLines");
  expect(src).not.toContain("<svg");
});
