import { expect, test } from "nsh/test";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  buildVenireLayoutSpring,
  dampingRatioOf,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
} from "../expressive/expressive_motion";
import {
  PTILO_CARD_NSH_SPRINGS,
  PTILO_CARD_SPRINGS,
  PTILO_FEED_CARDS_MOTION_INVENTORY,
  evalBookmarkHeartScale,
  evalCardPressProgress,
  evalHoverLiftProgress,
  evalVenireSpring,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionRole,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardProgress,
  resolvePtiloCardTransform,
} from "./PtiloCardMotion";
import { PtiloBookmarkHeartButton } from "./PtiloBookmarkHeartButton";
import { PtiloTrendingTagCard } from "./PtiloTrendingTagCard";
import { PtiloOverlayArtworkCard } from "./PtiloOverlayArtworkCard";

test("PtiloCardMotion: aligns to nsh-m3 0.3.3 MotionTokens and critically-damped springs", () => {
  expect(resolvePtiloCardMotionRole("enter")).toBe("surfaceCard");
  expect(resolvePtiloCardMotionRole("bookmarkPulse")).toBe("surfaceCard");
  expect(resolvePtiloCardMotionRole("hover")).toBe("overlayPopover");
  expect(resolvePtiloCardMotionRole("press")).toBe("microEffect");

  const expectedTokens = {
    enter: "defaultSpatial",
    bookmarkPulse: "defaultSpatial",
    hover: "fastSpatial",
    press: "fastEffects",
  } as const;

  for (const target of ["enter", "press", "hover", "bookmarkPulse"] as const) {
    const spec = resolvePtiloCardMotionSpec(target, "rich", false, false);
    expect(spec.target).toBe(target);
    expect(spec.m3Token).toBe(expectedTokens[target]);
    expect(NSH_M3_MOTION_TOKENS).toContain(spec.m3Token);
    expect(spec.isInstant).toBe(false);
    expect(spec.durationMs).toBeGreaterThan(0);
  }

  // Spring constants derive directly from VENIRE_CRITICAL_SPRINGS with zero overshoot.
  expect(PTILO_CARD_SPRINGS.defaultSpatial.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness);
  expect(PTILO_CARD_SPRINGS.fastSpatial.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.fastSpatial.stiffness);
  expect(PTILO_CARD_SPRINGS.snappyPress.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.snappyPress.stiffness);

  for (const spring of Object.values(PTILO_CARD_SPRINGS)) {
    expect(isCriticallyDamped(spring)).toBe(true);
    expect(dampingRatioOf(spring)).toBeGreaterThanOrEqual(0.999);
    expect(evalVenireSpring(0, spring)).toBe(0);
    expect(evalVenireSpring(1, spring)).toBe(1);
    const mid = evalVenireSpring(0.5, spring);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThanOrEqual(1);
  }

  expect(PTILO_CARD_NSH_SPRINGS.defaultSpatial).toBe("spring(380, 39, 1)");
  expect(PTILO_CARD_NSH_SPRINGS.fastSpatial).toBe("spring(620, 49.85, 1)");
  expect(PTILO_CARD_NSH_SPRINGS.snappyPress).toBe("spring(780, 55.9, 1)");
  expect(PTILO_FEED_CARDS_MOTION_INVENTORY.length).toBeGreaterThanOrEqual(5);
});

test("PtiloCardMotion: reducedMotion, systemReducedMotion, and off tier degrade instantaneously", () => {
  for (const target of ["enter", "press", "hover", "bookmarkPulse"] as const) {
    const viaExplicit = resolvePtiloCardMotionSpec(target, "rich", false, true);
    const viaSystem = resolvePtiloCardMotionSpec(target, "standard", true, false);
    const viaOff = resolvePtiloCardMotionSpec(target, "off", false, false);

    for (const spec of [viaExplicit, viaSystem, viaOff]) {
      expect(spec.isInstant).toBe(true);
      expect(spec.durationMs).toBe(0);
      expect(spec.enableSpatialTransform).toBe(false);
      expect(spec.slideDistance).toBe(0);
      expect(spec.enterScale).toBe(1);
      expect(spec.exitScale).toBe(1);
      expect(spec.staggerStepMs).toBe(0);
      expect(resolvePtiloCardProgress(0.42, 1, spec)).toBe(1);
      expect(resolvePtiloCardProgress(0.42, 0, spec)).toBe(0);
      expect(resolvePtiloCardEnterStyle(0.3, 4, spec)).toEqual({
        opacity: 1,
        translateY: 0,
        scale: 1,
        delayMs: 0,
      });
      expect(resolvePtiloCardTransform(0.7, true, spec)).toBeUndefined();
      expect(evalBookmarkHeartScale(80, spec)).toBe(1.0);
      expect(evalHoverLiftProgress(60, 180, spec)).toBe(1);
      expect(evalCardPressProgress(true, 40, 140, spec)).toBe(1);
      expect(evalCardPressProgress(false, 40, 140, spec)).toBe(0);
      expect(buildVenireLayoutSpring(spec.role, spec.tier, true)).toBeNull();
      expect(resolveBridgedM3LayoutSpring(spec.role, spec.tier, true)).toBeNull();
    }
  }
});

test("PtiloCardMotion: reduced tier uses fade-only enter without spatial transforms or stagger", () => {
  const enterReduced = resolvePtiloCardMotionSpec("enter", "reduced", false, false);
  expect(enterReduced.isInstant).toBe(false);
  expect(enterReduced.enableSpatialTransform).toBe(false);
  expect(enterReduced.staggerStepMs).toBe(0);
  expect(enterReduced.durationMs).toBeLessThanOrEqual(150);

  expect(resolvePtiloCardEnterStyle(0.45, 5, enterReduced)).toEqual({
    opacity: 0.45,
    translateY: 0,
    scale: 1,
    delayMs: 0,
  });
  expect(resolvePtiloCardTransform(0.8, true, enterReduced)).toBeUndefined();
  expect(evalBookmarkHeartScale(120, enterReduced)).toBe(1.0);
});

test("PtiloCardMotion: rich tier computes waterfall stagger, press, hover, and heart pulse", () => {
  const enterRich = resolvePtiloCardMotionSpec("enter", "rich", false, false);
  const s0 = resolvePtiloCardEnterStyle(0.5, 0, enterRich);
  const s3 = resolvePtiloCardEnterStyle(0.5, 3, enterRich);
  const sCap = resolvePtiloCardEnterStyle(0.5, 20, enterRich);
  expect(s0.opacity).toBeCloseTo(0.5, 5);
  expect(s0.translateY).toBeCloseTo(6, 5);
  expect(s0.scale).toBeCloseTo(0.99, 5);
  expect(s0.delayMs).toBe(0);
  expect(s3.delayMs).toBe(84);
  expect(sCap.delayMs).toBe(8 * 28);

  const hoverRich = resolvePtiloCardMotionSpec("hover", "rich", false, false);
  const transformRest = resolvePtiloCardTransform(0, false, hoverRich);
  const transformPressed = resolvePtiloCardTransform(0, true, hoverRich);
  const transformHover = resolvePtiloCardTransform(1, false, hoverRich, { liftPx: 3, hoverScaleDelta: 0.012 });
  expect(transformRest).toEqual([{ translateY: -0 }, { scale: 1 }]);
  expect(transformPressed).toEqual([{ translateY: -0 }, { scale: 0.985 }]);
  expect(transformHover).toEqual([{ translateY: -3 }, { scale: 1.012 }]);

  expect(evalBookmarkHeartScale(0, hoverRich)).toBe(1.0);
  expect(evalBookmarkHeartScale(240, hoverRich)).toBe(1.0);
  expect(evalHoverLiftProgress(0, 180, hoverRich)).toBe(0);
  expect(evalHoverLiftProgress(180, 180, hoverRich)).toBe(1);
  expect(evalCardPressProgress(true, 140, 140, hoverRich)).toBe(1);
  expect(evalCardPressProgress(false, 140, 140, hoverRich)).toBe(0);

  // Confirm card components export cleanly.
  expect(typeof PtiloBookmarkHeartButton).toBe("function");
  expect(typeof PtiloTrendingTagCard).toBe("function");
  expect(typeof PtiloOverlayArtworkCard).toBe("function");
});
