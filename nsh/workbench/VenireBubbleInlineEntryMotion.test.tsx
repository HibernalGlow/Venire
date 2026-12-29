import { expect, test } from "nsh/test";
import {
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_DURATIONS,
  isCriticallyDamped,
  type VenireMotionSpec,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  VenireBubbleInlineEntry,
  resolveInlineBubbleM3Token,
  resolveInlineBubbleMotionSpec,
  resolveInlineBubbleProgress,
  resolveInlineBubbleTransitionStyle,
} from "../packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry";

test("resolveInlineBubbleMotionSpec maps to microEffect / fastEffects and handles reducedMotion", () => {
  expect(resolveInlineBubbleM3Token()).toBe("fastEffects");

  const rich = resolveInlineBubbleMotionSpec("rich", false, false);
  expect(rich.role).toBe("microEffect");
  expect(rich.tier).toBe("rich");
  expect(rich.durationMs).toBe(VENIRE_MOTION_DURATIONS.fastEffects);
  expect(rich.spring).toEqual(VENIRE_CRITICAL_SPRINGS.snappyPress);
  expect(isCriticallyDamped(rich.spring)).toBe(true);
  expect(rich.enableSpatialTransform).toBe(false);
  expect(rich.isInstant).toBe(false);

  const standard = resolveInlineBubbleMotionSpec("standard", false, false);
  expect(standard.role).toBe("microEffect");
  expect(standard.tier).toBe("standard");
  expect(standard.durationMs).toBe(VENIRE_MOTION_DURATIONS.fastEffects);
  expect(standard.enableSpatialTransform).toBe(false);
  expect(standard.isInstant).toBe(false);

  const reduced = resolveInlineBubbleMotionSpec("reduced", false, false);
  expect(reduced.role).toBe("microEffect");
  expect(reduced.tier).toBe("reduced");
  expect(reduced.durationMs).toBe(80);
  expect(reduced.durationMs).toBeLessThanOrEqual(150);
  expect(reduced.enableSpatialTransform).toBe(false);
  expect(reduced.isInstant).toBe(false);

  // tier="off", systemReducedMotion=true, or explicitReducedMotion=true all snap instantly
  const instantCases = [
    resolveInlineBubbleMotionSpec("off", false, false),
    resolveInlineBubbleMotionSpec("rich", true, false),
    resolveInlineBubbleMotionSpec("rich", false, true),
    resolveInlineBubbleMotionSpec("standard", true, true),
    resolveInlineBubbleMotionSpec("reduced", false, true),
  ];
  for (const spec of instantCases) {
    expect(spec.tier).toBe("off");
    expect(spec.durationMs).toBe(0);
    expect(spec.enableSpatialTransform).toBe(false);
    expect(spec.isInstant).toBe(true);
  }
});

test("resolveInlineBubbleProgress clamps in animated mode and snaps when reducedMotion=true", () => {
  const rich = resolveInlineBubbleMotionSpec("rich", false, false);
  expect(resolveInlineBubbleProgress(0.42, true, rich)).toBeCloseTo(0.42, 6);
  expect(resolveInlineBubbleProgress(0.42, false, rich)).toBeCloseTo(0.42, 6);
  expect(resolveInlineBubbleProgress(-0.35, true, rich)).toBe(0);
  expect(resolveInlineBubbleProgress(1.45, false, rich)).toBe(1);
  expect(resolveInlineBubbleProgress(0, false, rich)).toBe(0);
  expect(resolveInlineBubbleProgress(1, true, rich)).toBe(1);

  const reducedTier = resolveInlineBubbleMotionSpec("reduced", false, false);
  expect(resolveInlineBubbleProgress(0.6, true, reducedTier)).toBeCloseTo(0.6, 6);

  // reducedMotion=true (system or explicit) and tier="off" must snap directly to 1 or 0
  for (const instant of [
    resolveInlineBubbleMotionSpec("rich", true, false),
    resolveInlineBubbleMotionSpec("rich", false, true),
    resolveInlineBubbleMotionSpec("off", false, false),
  ]) {
    expect(resolveInlineBubbleProgress(0.25, true, instant)).toBe(1);
    expect(resolveInlineBubbleProgress(0.75, false, instant)).toBe(0);
    expect(resolveInlineBubbleProgress(0, true, instant)).toBe(1);
    expect(resolveInlineBubbleProgress(1, false, instant)).toBe(0);
  }
});

test("resolveInlineBubbleTransitionStyle matches microEffect gating and instant fallback", () => {
  // microEffect sets enableSpatialTransform=false, so buildVenireTransitionStyle picks reducedProperty ("opacity")
  const rich = resolveInlineBubbleMotionSpec("rich", false, false);
  expect(resolveInlineBubbleTransitionStyle(rich)).toEqual({
    transitionProperty: "opacity",
    transitionDuration: "160ms",
    transitionTimingFunction: "cubic-bezier(0.2, 0, 0, 1)",
  });

  const reduced = resolveInlineBubbleMotionSpec("reduced", false, false);
  expect(resolveInlineBubbleTransitionStyle(reduced)).toEqual({
    transitionProperty: "opacity",
    transitionDuration: "80ms",
    transitionTimingFunction: "cubic-bezier(0.2, 0, 0, 1)",
  });

  // Instant specs emit empty transition object (zero transition)
  expect(resolveInlineBubbleTransitionStyle(resolveInlineBubbleMotionSpec("off"))).toEqual({});
  expect(
    resolveInlineBubbleTransitionStyle(resolveInlineBubbleMotionSpec("rich", true, false)),
  ).toEqual({});
  expect(
    resolveInlineBubbleTransitionStyle(resolveInlineBubbleMotionSpec("rich", false, true)),
  ).toEqual({});

  // When spatial transforms are enabled on a spec, all three bubble properties are returned
  const spatialSpec: VenireMotionSpec = {
    ...rich,
    enableSpatialTransform: true,
  };
  expect(resolveInlineBubbleTransitionStyle(spatialSpec)).toEqual({
    transitionProperty: "background-color, border-radius, opacity",
    transitionDuration: "160ms",
    transitionTimingFunction: "cubic-bezier(0.2, 0, 0, 1)",
  });
});

test("VenireBubbleInlineEntry onPress and onKeyDown trigger contract audit (read-only)", () => {
  expect(typeof VenireBubbleInlineEntry).toBe("function");
  const src = VenireBubbleInlineEntry.toString();

  // Both expanded and collapsed rows expose onPress & onKeyDown guarded by surfaceState().interactive.
  // NSH compiles JSX event props to `prop(node, "onPress", ...)` / `prop(node, "onKeyDown", ...)`,
  // so match compiled `prop(..., "on*")` calls alongside raw `on*:` / `on*=` forms.
  const onPressMatches =
    src.match(/prop\([^,]+,\s*"onPress"\s*,|onPress\s*[:=]/g) ?? [];
  const onKeyDownMatches =
    src.match(/prop\([^,]+,\s*"onKeyDown"\s*,|onKeyDown\s*[:=]/g) ?? [];
  expect(onPressMatches.length).toBeGreaterThanOrEqual(2);
  expect(onKeyDownMatches.length).toBeGreaterThanOrEqual(2);
  expect(src).toContain("surfaceState().interactive");
  expect(src).toContain("triggerSelect");
  expect(src).toContain("triggerDismiss");

  // Keyboard navigation handles Enter/Space selection and arrow-key navigation
  expect(src).toContain("Enter");
  expect(src).toContain("ArrowUp");
  expect(src).toContain("ArrowDown");
  expect(src).toContain("ArrowLeft");
  expect(src).toContain("ArrowRight");

  // Track R75 §2 P2 known divergence:
  // onPress routes through triggerSelect() (which calls configureVenireLayoutSpring),
  // whereas onKeyDown Enter/Space currently invokes onSelect(item.workspaceId) directly.
  // Keep read-only here (do not mutate VenireBubbleInlineEntry.tsx in this task).
  const keyDownEnterCallsTriggerSelect =
    /e\.key\s*===\s*"Enter"\s*\|\|\s*e\.key\s*===\s*"\s*"\)\s*\{\s*triggerSelect\(\)/.test(src);
  expect(keyDownEnterCallsTriggerSelect).toBe(false);
});
