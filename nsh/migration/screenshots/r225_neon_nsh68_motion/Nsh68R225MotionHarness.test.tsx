import { describe, expect, open, test } from "nsh/test";
import { M3 } from "nsh-m3";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_CURVES,
  VENIRE_MOTION_DURATIONS,
  VENIRE_ROLE_TO_M3_MOTION_TOKEN,
  buildVenireLayoutSpring,
  buildVenireTransitionStyle,
  dampingRatioOf,
  evaluateVenireSpringCurve,
  formatVenireNshSpring,
  isCriticallyDamped,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  type VenireMotionRole as ExpressiveMotionRole,
  type VenireMotionTier,
} from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  VenireActionGlowMetrics,
  VenireMotionRegistry,
  VenireMotionRole,
  VenireMotionTheme,
  VenirePlaySettle,
  VenireTransportTap,
  resolveVenireTransportPulse,
} from "../../../packages/venire-ui/src/components/expressive/motion_parity";
import {
  PredictiveBackRouteGestureStateMachine,
  VenirePredictiveBackPageTransitionsBuilder,
  VenireSharedAxisPageTransitionsBuilder,
  evaluateSharedAxisTransition,
  type PageRouteHandle,
} from "../../../packages/venire-ui/src/components/chrome/navigation_transitions_parity";
import {
  PTILO_CARD_NSH_SPRINGS,
  PTILO_CARD_SPRINGS,
  PTILO_FEED_CARDS_MOTION_INVENTORY,
  evalBookmarkHeartScale,
  evalCardPressProgress,
  evalHoverLiftProgress,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardTransform,
} from "../../../packages/venire-ui/src/components/cards/PtiloCardMotion";
import {
  PTILO_LOCAL_RANKING_MOTION,
  evalRankingProgress,
  resolveLocalRankingMotionSpec,
} from "../../../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion";
import {
  PTILO_TAG_ARTICLE_MOTION,
  evalArticleHoverLift,
  resolveArticleHoverLiftMotionSpec,
} from "../../../packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion";
import {
  resolveCarouselDotTransitionStyle,
  resolveCarouselProgress,
  resolveCarouselSlideStyle,
  resolveCarouselTransitionSpec,
} from "../../../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import {
  resolveDetailSidebarM3Token,
  resolveDetailSidebarMotionSpec,
  resolveDetailSidebarPanelStyle,
  type PtiloDetailSidebarMode,
} from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  resolveMobileDockIndicatorStyle,
  resolveMobileDockM3Token,
  resolveMobileDockMotionSpec,
} from "../../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  resolveInlineBubbleM3Token,
  resolveInlineBubbleMotionSpec,
  resolveInlineBubbleProgress,
  resolveInlineBubbleTransitionStyle,
} from "../../../packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry";
import {
  resolveSidebarBubbleMotionSpec,
  resolveSidebarBubbleProgress,
} from "../../../packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles";
import {
  resolveDialogShellMotionSpec,
  resolveDialogShellPanelStyle,
} from "../../../packages/venire-ui/src/components/settings/ptilo_expressive_dialog_shell";
import {
  resolveSideDrawerMotionSpec,
} from "../../../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer";
import {
  resolveWorkspaceSwitcherMotionSpec,
  resolveWorkspaceSwitcherPopoverClasses,
} from "../../../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover";
import {
  resolveTopBarNavM3Token,
  resolveTopBarNavMotionSpec,
  sampleSegmentedMotionProgress,
} from "../../../packages/venire-ui/src/components/chrome/VenireSegmentedBar";
import {
  resolveSidebarM3MotionToken,
  resolveSidebarMotionSpec,
  resolveSidebarTransitionStyle,
} from "../../../packages/venire-ui/src/components/sidebar/VenireSidebar";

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

describe("NSH-68 R225 Global Motion Verification & Contract Suite", () => {
  test("1. nsh-m3@0.3.3 MotionToken inventory, curves & 12-role exhaustive bridge", () => {
    expect(NSH_M3_MOTION_TOKENS).toEqual([
      "fastSpatial",
      "defaultSpatial",
      "slowSpatial",
      "fastEffects",
      "defaultEffects",
      "slowEffects",
    ]);
    expect(VENIRE_MOTION_CURVES.standardDecelerate).toBe("cubic-bezier(0.2, 0, 0, 1)");
    expect(VENIRE_MOTION_CURVES.effectsEaseOut).toBe("ease-out");
    expect(VENIRE_MOTION_DURATIONS.snappyPress).toBe(140);
    expect(Object.keys(VenireMotionRole)).toEqual([...ALL_ROLES]);
    expect(Object.keys(VENIRE_ROLE_TO_M3_MOTION_TOKEN)).toEqual([...ALL_ROLES]);

    for (const role of ALL_ROLES) {
      const token = resolveM3MotionToken(role);
      expect(NSH_M3_MOTION_TOKENS).toContain(token);
      expect(VENIRE_ROLE_TO_M3_MOTION_TOKEN[role]).toBe(token);
    }

    for (const role of ["microEffect", "contentState"] as const) {
      const bridged = resolveBridgedM3LayoutSpring(role, "rich", false);
      expect(bridged).not.toBeNull();
      expect(bridged?.duration).toBe(M3.layoutSpring(resolveM3MotionToken(role)).duration);
      expect(resolveBridgedM3LayoutSpring(role, "rich", true)).toBeNull();
    }
  });

  test("2. Critically-damped zero-overshoot springs & monotonic keyframe progression", () => {
    for (const spring of Object.values(VENIRE_CRITICAL_SPRINGS)) {
      expect(isCriticallyDamped(spring)).toBe(true);
      expect(dampingRatioOf(spring)).toBeGreaterThanOrEqual(0.999);
      let prev = 0;
      for (const t of [0, 0.13, 0.27, 0.4, 0.67, 1.0]) {
        const v = evaluateVenireSpringCurve(spring, t);
        expect(v).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(v).toBeLessThanOrEqual(1);
        prev = v;
      }
      expect(formatVenireNshSpring(spring)).toBe(`spring(${spring.stiffness}, ${spring.damping}, ${spring.mass})`);
    }
    expect(VenireMotionRegistry.mediaStageSpring).toEqual(VENIRE_CRITICAL_SPRINGS.mediaStage);
    expect(VenireMotionRegistry.autoLayoutSpring).toEqual(VENIRE_CRITICAL_SPRINGS.autoLayout);
    expect(VenireMotionRegistry.sharedFlightSpring).toEqual(VENIRE_CRITICAL_SPRINGS.sharedFlight);
  });

  test("3. VenireMotionTheme 4-tier durations, unified curves, copyWith & lerp", () => {
    const rich = VenireMotionTheme.of("rich");
    expect(rich.spatialDurationMs).toBe(VENIRE_MOTION_DURATIONS.themeSpatial);
    expect(rich.effectsDurationMs).toBe(VENIRE_MOTION_DURATIONS.themeEffects);
    expect(rich.resolvedSpatialCurve).toBe(VENIRE_MOTION_CURVES.standardDecelerate);
    expect(rich.effectsCurve).toBe(VENIRE_MOTION_CURVES.effectsEaseOut);
    expect(rich.effectiveSpatial(true)).toBe(0);
    expect(rich.effectiveEffects(true)).toBe(0);

    const reduced = VenireMotionTheme.of("reduced");
    expect(reduced.enableSpatial).toBe(false);
    expect(reduced.effectiveSpatialCurve()).toBe(VENIRE_MOTION_CURVES.effectsEaseOut);
    expect(rich.lerp(VenireMotionTheme.of("off"), 0.5).tier).toBe("off");
  });

  test("4. Navigation transitions, PredictiveBack state machine & ActionGlow pulse", () => {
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
    expect(offFrame).toEqual({ translateX: 0, scale: 1, opacity: 1, secondaryTranslateX: 0, secondaryScale: 1 });

    let starts = 0;
    let commits = 0;
    let cancels = 0;
    const route: PageRouteHandle = {
      isCurrent: true,
      popGestureEnabled: true,
      handleStartBackGesture: () => { starts += 1; },
      handleUpdateBackGestureProgress: () => {},
      handleCommitBackGesture: () => { commits += 1; },
      handleCancelBackGesture: () => { cancels += 1; },
    };
    const machine = new PredictiveBackRouteGestureStateMachine(() => route);
    expect(machine.handleStartBackGesture({ progress: 0.1, swipeEdge: "left" })).toBe(true);
    expect(machine.handleStartBackGesture({ progress: 0.3, swipeEdge: "left" })).toBe(true);
    expect(starts).toBe(1);
    machine.handleCommitBackGesture();
    machine.handleCancelBackGesture();
    expect(commits).toBe(1);
    expect(cancels).toBe(0);

    const tap = new VenireTransportTap({ centerRoot: { x: 100, y: 100 }, uptimeMs: 1000, kind: "playPause", songId: "s1" });
    const d = resolveVenireTransportPulse({
      previous: { songId: "s1", isPlaying: false, queueIndex: 0 },
      current: { songId: "s1", isPlaying: true, queueIndex: 0 },
      tap,
      nowUptimeMs: 1200,
      lyricsPrimary: false,
      handover: null,
    });
    expect(d.pulse.tag).toBe("burst");
    const settle = VenirePlaySettle.after("s1", 1000);
    expect(
      resolveVenireTransportPulse({
        previous: { songId: "s1", isPlaying: false, queueIndex: 0 },
        current: { songId: "s1", isPlaying: true, queueIndex: 0 },
        tap: null,
        nowUptimeMs: 1000 + VenireActionGlowMetrics.playSettleDipWindowMs,
        lyricsPrimary: false,
        handover: null,
        settle,
      }).pulse.tag,
    ).toBe("none");
  });

  test("5. Downstream modules consume canonical VENIRE_MOTION_CURVES & DURATIONS (zero magic drift)", () => {
    expect(PTILO_FEED_CARDS_MOTION_INVENTORY.length).toBeGreaterThanOrEqual(5);
    expect(PTILO_CARD_NSH_SPRINGS.defaultSpatial).toBe(formatVenireNshSpring(VENIRE_CRITICAL_SPRINGS.defaultSpatial));
    expect(PTILO_CARD_NSH_SPRINGS.fastSpatial).toBe(formatVenireNshSpring(VENIRE_CRITICAL_SPRINGS.fastSpatial));
    expect(PTILO_CARD_NSH_SPRINGS.snappyPress).toBe(formatVenireNshSpring(VENIRE_CRITICAL_SPRINGS.snappyPress));
    expect(PTILO_CARD_SPRINGS.defaultSpatial.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness);

    expect(PTILO_LOCAL_RANKING_MOTION.progressSweep.curve).toBe(VENIRE_MOTION_CURVES.standardDecelerate);
    expect(PTILO_LOCAL_RANKING_MOTION.fastSpatial.curve).toBe(VENIRE_MOTION_CURVES.standardDecelerate);
    expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.curve).toBe(VENIRE_MOTION_CURVES.standardDecelerate);
    expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs).toBe(VENIRE_MOTION_DURATIONS.themeEffects);

    expect(evalHoverLiftProgress(180)).toBe(1);
    expect(evalCardPressProgress(true, 140)).toBe(1);
    expect(evalArticleHoverLift(180)).toBe(1);
    expect(sampleSegmentedMotionProgress(240)).toBe(1);

    const tiers: readonly VenireMotionTier[] = ["off", "reduced", "standard", "rich"];
    for (const tier of tiers) {
      const card = resolvePtiloCardMotionSpec("enter", tier, false, false);
      const rank = resolveLocalRankingMotionSpec("progressSweep", tier, false, false);
      const tag = resolveArticleHoverLiftMotionSpec(tier, false);
      const expr = resolveVenireMotionSpec("surfaceCard", tier, false);
      expect(card.durationMs).toBe(expr.durationMs);
      expect(rank.durationMs).toBe(expr.durationMs);
      expect(tag.durationMs).toBe(expr.durationMs);
      if (tier === "off") {
        expect(buildVenireLayoutSpring("surfaceCard", tier, false)).toBeNull();
        expect(buildVenireTransitionStyle(expr, "opacity, transform")).toEqual({});
      }
    }
  });

  test("6. Carousel, Detail Sidebar 4 modes, TopBar, Sidebar, Dock, Bubbles, Dialog & Drawer reducedMotion", () => {
    const offCar = resolveCarouselTransitionSpec("rich", false, true);
    expect(resolveCarouselProgress(0.5, offCar)).toBe(1);
    expect(resolveCarouselSlideStyle(1, 0.5, offCar)).toEqual({ opacity: 1 });
    expect(resolveCarouselDotTransitionStyle(offCar)).toEqual({});

    const modes: readonly PtiloDetailSidebarMode[] = ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"];
    for (const m of modes) {
      expect(NSH_M3_MOTION_TOKENS.includes(resolveDetailSidebarM3Token(m))).toBe(true);
      const off = resolveDetailSidebarMotionSpec(m, "rich", false, true);
      const st = resolveDetailSidebarPanelStyle(m, 0.4, true, off);
      expect(st.opacity).toBe(1);
      expect(st.transform).toBeUndefined();
    }

    expect(resolveTopBarNavM3Token("tab")).toBe("defaultSpatial");
    expect(resolveTopBarNavMotionSpec("tab", "rich", false, true).isInstant).toBe(true);
    expect(resolveSidebarM3MotionToken("rail")).toBe("slowSpatial");
    expect(resolveSidebarTransitionStyle(resolveSidebarMotionSpec("rail", "rich", false, true))).toEqual({});
    expect(resolveMobileDockM3Token("tab")).toBe("defaultSpatial");
    expect(resolveMobileDockIndicatorStyle(resolveMobileDockMotionSpec("tab", "rich", false, true))).toEqual({});
    expect(resolveInlineBubbleM3Token()).toBe("fastEffects");
    expect(resolveInlineBubbleProgress(0.4, true, resolveInlineBubbleMotionSpec("rich", false, true))).toBe(1);
    expect(resolveInlineBubbleTransitionStyle(resolveInlineBubbleMotionSpec("rich", false, true))).toEqual({});
    expect(resolveSidebarBubbleProgress(0.4, 1, resolveSidebarBubbleMotionSpec("bar", "rich", false, true))).toBe(1);
    expect(resolveDialogShellPanelStyle(0.5, true, resolveDialogShellMotionSpec("rich", false, true))).toEqual({ opacity: 1 });
    expect(resolveSideDrawerMotionSpec("rich", false, true).isInstant).toBe(true);
    expect(resolveWorkspaceSwitcherPopoverClasses(resolveWorkspaceSwitcherMotionSpec("rich", false, true)).popupClass).toBe("");
    expect(evalBookmarkHeartScale(50, resolvePtiloCardMotionSpec("bookmarkPulse", "rich", false, true))).toBe(1);
    expect(resolvePtiloCardEnterStyle(0.4, 3, resolvePtiloCardMotionSpec("enter", "rich", false, true))).toEqual({ opacity: 1, translateY: 0, scale: 1, delayMs: 0 });
    expect(resolvePtiloCardTransform(0.7, true, resolvePtiloCardMotionSpec("hover", "rich", false, true))).toBeUndefined();
    expect(evalRankingProgress(10, resolveLocalRankingMotionSpec("progressSweep", "rich", false, true))).toBeCloseTo(0.85, 4);
  });

  test("7. Capture desktop reducedMotion parity stage (960x605)", async () => {
    const desktopReduced = await open("./DesktopReducedStage.tsx", {
      platform: "macos",
      width: 960,
      height: 605,
    });
    expect(desktopReduced.texts()).toContain("reducedMotion=true · 瞬时落位零变换");
    await desktopReduced.screenshot("nsh/desktop_reduced_motion.png");
  });
});
