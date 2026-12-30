/**
 * V29-R219B-HEL-NSH68-MOTION-AUDIT — nsh-m3 0.3.3 Expressive Motion Contract Test.
 *
 * Strictly uses `nsh/test` (`describe`, `expect`, `test`) with zero `node:*` imports.
 * Read-only against product source files and shared hotspots.
 *
 * Covers contract gaps not yet consolidated in existing NSH-68 tests:
 * 1. `nsh-m3@0.3.3` `MotionToken` & 12-role bridge exhaustive contract
 * 2. `VenireMotionTheme` (motion_parity.tsx) 4-tier timing, curve, lerp, and copyWith
 * 3. `VenireSharedAxisPageTransitionsBuilder` & `evaluateSharedAxisTransition` (navigation_transitions_parity.tsx)
 * 4. `PredictiveBackRouteGestureStateMachine` idempotent pairing invariants
 * 5. `VenirePredictiveBackPageTransitionsBuilder` durations & `VenireActionGlowSignal` pulse gating
 * 6. Downstream token alignment (`PtiloCardMotion`, `PtiloLocalRankingMotion`, `PtiloTagArticleMotion`)
 */

import { describe, expect, test } from "nsh/test";
import { M3 } from "nsh-m3";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_DURATIONS,
  VENIRE_ROLE_TO_M3_MOTION_TOKEN,
  buildVenireLayoutSpring,
  buildVenireTransitionStyle,
  dampingRatioOf,
  evaluateVenireSpringCurve,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  type VenireMotionRole as ExpressiveMotionRole,
  type VenireMotionTier,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  VenireActionGlowMetrics,
  VenireMotionRegistry,
  VenireMotionRole,
  VenireMotionTheme,
  VenirePlaySettle,
  VenireTransportTap,
  resolveVenireTransportPulse,
} from "../packages/venire-ui/src/components/expressive/motion_parity";
import {
  PredictiveBackRouteGestureStateMachine,
  VenirePredictiveBackPageTransitionsBuilder,
  VenireSharedAxisPageTransitionsBuilder,
  evaluateSharedAxisTransition,
  type PageRouteHandle,
} from "../packages/venire-ui/src/components/chrome/navigation_transitions_parity";
import {
  PTILO_CARD_NSH_SPRINGS,
  PTILO_CARD_SPRINGS,
  PTILO_FEED_CARDS_MOTION_INVENTORY,
  resolvePtiloCardMotionSpec,
} from "../packages/venire-ui/src/components/cards/PtiloCardMotion";
import {
  PTILO_LOCAL_RANKING_MOTION,
  resolveLocalRankingMotionSpec,
} from "../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion";
import {
  PTILO_TAG_ARTICLE_MOTION,
  resolveArticleHoverLiftMotionSpec,
} from "../packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion";

const ALL_ROLES: readonly ExpressiveMotionRole[] = [
  "surfaceBento",
  "surfaceCard",
  "navTab",
  "navWorkspace",
  "overlaySheet",
  "overlayDialog",
  "overlayPopover",
  "contentState",
  "listItem",
  "mediaStage",
  "mediaChrome",
  "microEffect",
];

describe("NSH-68 MotionContract · nsh-m3 0.3.3 API & bridge", () => {
  test("locks 6 canonical nsh-m3 MotionTokens and 12-role exhaustive mapping", () => {
    expect(NSH_M3_MOTION_TOKENS).toEqual([
      "fastSpatial",
      "defaultSpatial",
      "slowSpatial",
      "fastEffects",
      "defaultEffects",
      "slowEffects",
    ]);

    expect(Object.keys(VenireMotionRole)).toEqual([...ALL_ROLES]);
    expect(Object.keys(VENIRE_ROLE_TO_M3_MOTION_TOKEN)).toEqual([...ALL_ROLES]);

    for (const role of ALL_ROLES) {
      const token = resolveM3MotionToken(role);
      expect(NSH_M3_MOTION_TOKENS).toContain(token);
      expect(VENIRE_ROLE_TO_M3_MOTION_TOKEN[role]).toBe(token);
    }

    // Native M3.layoutSpring may throw in headless unit tests; bridge must always degrade safely.
    for (const role of ["microEffect", "contentState"] as const) {
      const bridged = resolveBridgedM3LayoutSpring(role, "rich", false);
      expect(bridged).not.toBeNull();
      expect(bridged?.duration).toBeGreaterThan(0);

      let nativeDuration: number | null = null;
      try {
        nativeDuration = M3.layoutSpring(resolveM3MotionToken(role)).duration;
      } catch {
        nativeDuration = null;
      }
      if (nativeDuration !== null) {
        expect(bridged?.duration).toBe(nativeDuration);
      }
    }
  });

  test("preserves critical damping & monotonic zero-overshoot across all Venire springs", () => {
    for (const [name, spring] of Object.entries(VENIRE_CRITICAL_SPRINGS)) {
      expect(name.length).toBeGreaterThan(0);
      expect(isCriticallyDamped(spring)).toBe(true);
      expect(dampingRatioOf(spring)).toBeGreaterThanOrEqual(0.999);
      expect(evaluateVenireSpringCurve(spring, 0)).toBe(0);
      expect(evaluateVenireSpringCurve(spring, 1)).toBe(1);
      expect(evaluateVenireSpringCurve(spring, 0.5)).toBeGreaterThan(0);
      expect(evaluateVenireSpringCurve(spring, 0.5)).toBeLessThanOrEqual(1);
    }

    expect(VenireMotionRegistry.mediaStageSpring).toEqual(VENIRE_CRITICAL_SPRINGS.mediaStage);
    expect(VenireMotionRegistry.autoLayoutSpring).toEqual(VENIRE_CRITICAL_SPRINGS.autoLayout);
    expect(VenireMotionRegistry.sharedFlightSpring).toEqual(VENIRE_CRITICAL_SPRINGS.sharedFlight);
  });
});

describe("NSH-68 MotionContract · VenireMotionTheme parity", () => {
  test("enforces 4-tier effective durations, curves, copyWith, and lerp", () => {
    const rich = VenireMotionTheme.of("rich");
    expect(rich.spatialDurationMs).toBe(280);
    expect(rich.effectsDurationMs).toBe(180);
    expect(rich.pressScale).toBe(0.96);
    expect(rich.resolvedSpatialCurve).toBe("cubic-bezier(0.2, 0, 0, 1)");
    expect(rich.effectsCurve).toBe("ease-out");
    expect(rich.enableSpatial).toBe(true);
    expect(rich.enableElasticPress).toBe(true);
    expect(rich.effectiveSpatial()).toBe(280);
    expect(rich.effectiveEffects()).toBe(180);
    expect(rich.effectiveSpatialCurve()).toBe("cubic-bezier(0.2, 0, 0, 1)");

    const standard = VenireMotionTheme.of("standard");
    expect(standard.enableSpatial).toBe(true);
    expect(standard.enableElasticPress).toBe(false);
    expect(standard.effectiveSpatial()).toBe(280);

    const reduced = VenireMotionTheme.of("reduced");
    expect(reduced.enableSpatial).toBe(false);
    expect(reduced.enableElasticPress).toBe(false);
    expect(reduced.effectiveSpatial()).toBe(180);
    expect(reduced.effectiveEffects()).toBe(90);
    expect(reduced.effectiveSpatialCurve()).toBe("ease-out");

    const off = VenireMotionTheme.of("off");
    expect(off.effectiveSpatial()).toBe(0);
    expect(off.effectiveEffects()).toBe(0);

    const sysDisabled = VenireMotionTheme.of("rich", true);
    expect(sysDisabled.tier).toBe("off");
    expect(sysDisabled.effectiveSpatial(true)).toBe(0);
    expect(sysDisabled.effectiveEffects(true)).toBe(0);
    expect(rich.effectiveSpatial(true)).toBe(0);
    expect(rich.effectiveEffects(true)).toBe(0);

    const patched = rich.copyWith({ spatialDurationMs: 320, spatialCurve: "cubic-bezier(0.3, 0, 0, 1)" });
    expect(patched.spatialDurationMs).toBe(320);
    expect(patched.resolvedSpatialCurve).toBe("cubic-bezier(0.3, 0, 0, 1)");
    expect(rich.lerp(off, 0.49).tier).toBe("rich");
    expect(rich.lerp(off, 0.5).tier).toBe("off");
    expect(rich.lerp(null, 0.9).tier).toBe("rich");
  });
});

describe("NSH-68 MotionContract · Navigation transitions & predictive back", () => {
  test("VenireSharedAxisPageTransitionsBuilder & PredictiveBack use canonical durations", () => {
    const shared = new VenireSharedAxisPageTransitionsBuilder();
    expect(shared.transitionDuration).toBe(VENIRE_MOTION_DURATIONS.sidebarTransition);
    expect(shared.reverseTransitionDuration).toBe(VENIRE_MOTION_DURATIONS.defaultEffects);

    const predictive = new VenirePredictiveBackPageTransitionsBuilder();
    expect(predictive.transitionDuration).toBe(VENIRE_MOTION_DURATIONS.sidebarTransition);
    expect(predictive.reverseTransitionDuration).toBe(VENIRE_MOTION_DURATIONS.defaultEffects);

    const offFrame = evaluateSharedAxisTransition(
      { value: 0.4, status: "forward" },
      { value: 0.2, status: "forward" },
      { motionTier: "off", viewportWidth: 400 },
    );
    expect(offFrame).toEqual({
      translateX: 0,
      scale: 1,
      opacity: 1,
      secondaryTranslateX: 0,
      secondaryScale: 1,
    });

    const sysDisabledFrame = evaluateSharedAxisTransition(
      { value: 0.4, status: "forward" },
      { value: 0.2, status: "forward" },
      { motionTier: "rich", disableAnimations: true, viewportWidth: 400 },
    );
    expect(sysDisabledFrame).toEqual(offFrame);

    const startFrame = evaluateSharedAxisTransition(
      { value: 0, status: "forward" },
      { value: 0, status: "forward" },
      { motionTier: "rich", viewportWidth: 400 },
    );
    expect(startFrame.translateX).toBeCloseTo(64, 4);
    expect(startFrame.scale).toBeCloseTo(0.965, 4);
    expect(startFrame.opacity).toBe(0);

    const endFrame = evaluateSharedAxisTransition(
      { value: 1, status: "forward" },
      { value: 1, status: "forward" },
      { motionTier: "rich", viewportWidth: 400 },
    );
    expect(endFrame.translateX).toBeCloseTo(0, 4);
    expect(endFrame.scale).toBeCloseTo(1, 4);
    expect(endFrame.opacity).toBe(1);
    expect(endFrame.secondaryTranslateX).toBeCloseTo(-24, 4);
    expect(endFrame.secondaryScale).toBeCloseTo(0.965, 4);
  });

  test("PredictiveBackRouteGestureStateMachine prevents double-start & double-cancel", () => {
    let starts = 0;
    let updates = 0;
    let commits = 0;
    let cancels = 0;
    const route: PageRouteHandle = {
      isCurrent: true,
      popGestureEnabled: true,
      handleStartBackGesture: () => { starts += 1; },
      handleUpdateBackGestureProgress: () => { updates += 1; },
      handleCommitBackGesture: () => { commits += 1; },
      handleCancelBackGesture: () => { cancels += 1; },
    };

    const machine = new PredictiveBackRouteGestureStateMachine(() => route);

    // Button events must be rejected.
    expect(
      machine.handleStartBackGesture({ progress: 0.2, swipeEdge: "left", isButtonEvent: true }),
    ).toBe(false);
    expect(machine.holdsGesture).toBe(false);

    // First start claims the gesture; duplicate start downgrades to update.
    expect(machine.handleStartBackGesture({ progress: 0.1, swipeEdge: "left" })).toBe(true);
    expect(machine.handleStartBackGesture({ progress: 0.3, swipeEdge: "left" })).toBe(true);
    expect(starts).toBe(1);
    expect(updates).toBe(1);
    expect(machine.lastProgress).toBeCloseTo(0.7, 5);

    // Commit releases; trailing cancel is safely ignored.
    machine.handleCommitBackGesture();
    machine.handleCancelBackGesture();
    expect(commits).toBe(1);
    expect(cancels).toBe(0);
    expect(machine.holdsGesture).toBe(false);
  });
});

describe("NSH-68 MotionContract · ActionGlow timing & downstream token drift guards", () => {
  test("resolveVenireTransportPulse honors tap validity and settle absorption", () => {
    const tap = new VenireTransportTap({
      centerRoot: { x: 100, y: 100 },
      uptimeMs: 1000,
      kind: "playPause",
      songId: "track-1",
    });
    const decision = resolveVenireTransportPulse({
      previous: { songId: "track-1", isPlaying: false, queueIndex: 0 },
      current: { songId: "track-1", isPlaying: true, queueIndex: 0 },
      tap,
      nowUptimeMs: 1200,
      lyricsPrimary: false,
      handover: null,
    });
    expect(decision.pulse.tag).toBe("burst");
    expect(decision.tapUsed).toBe(true);

    const settle = VenirePlaySettle.after("track-1", 1000);
    const absorbed = resolveVenireTransportPulse({
      previous: { songId: "track-1", isPlaying: false, queueIndex: 0 },
      current: { songId: "track-1", isPlaying: true, queueIndex: 0 },
      tap: null,
      nowUptimeMs: 1000 + VenireActionGlowMetrics.playSettleDipWindowMs,
      lyricsPrimary: false,
      handover: null,
      settle,
    });
    expect(absorbed.pulse.tag).toBe("none");
    expect(absorbed.tapUsed).toBe(false);
  });

  test("downstream motion modules reuse canonical durations, springs, and reducedMotion", () => {
    expect(PTILO_FEED_CARDS_MOTION_INVENTORY.length).toBeGreaterThanOrEqual(5);
    expect(PTILO_CARD_SPRINGS.defaultSpatial.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness);
    expect(PTILO_CARD_SPRINGS.fastSpatial.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.fastSpatial.stiffness);
    expect(PTILO_CARD_SPRINGS.snappyPress.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.snappyPress.stiffness);
    expect(PTILO_CARD_NSH_SPRINGS.defaultSpatial).toBe("spring(380, 39, 1)");
    expect(PTILO_CARD_NSH_SPRINGS.fastSpatial).toBe("spring(620, 49.85, 1)");
    expect(PTILO_CARD_NSH_SPRINGS.snappyPress).toBe("spring(780, 55.9, 1)");

    expect(PTILO_LOCAL_RANKING_MOTION.progressSweep.durationMs).toBe(VENIRE_MOTION_DURATIONS.defaultEffects);
    expect(PTILO_LOCAL_RANKING_MOTION.fastSpatial.durationMs).toBe(VENIRE_MOTION_DURATIONS.fastEffects);
    expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs).toBe(VENIRE_MOTION_DURATIONS.themeEffects);

    const tiers: readonly VenireMotionTier[] = ["off", "reduced", "standard", "rich"];
    for (const tier of tiers) {
      const card = resolvePtiloCardMotionSpec("enter", tier, false, false);
      const rank = resolveLocalRankingMotionSpec("progressSweep", tier, false, false);
      const tag = resolveArticleHoverLiftMotionSpec(tier, false);
      const expressive = resolveVenireMotionSpec("surfaceCard", tier, false);

      expect(card.durationMs).toBe(expressive.durationMs);
      expect(rank.durationMs).toBe(expressive.durationMs);
      expect(tag.durationMs).toBe(expressive.durationMs);
      expect(card.isInstant).toBe(tier === "off");
      expect(buildVenireTransitionStyle(expressive, "opacity, transform").transitionDuration).toBe(
        tier === "off" ? undefined : `${expressive.durationMs}ms`,
      );
      if (tier === "off") {
        expect(buildVenireLayoutSpring("surfaceCard", tier, false)).toBeNull();
      }
    }
  });
});
