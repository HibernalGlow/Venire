/**
 * V29-R85-HEL-NSH68-EXTRA-TEST — Pure Motion Tokens & Invariants Guard.
 *
 * Read-only against existing `expressive_motion.tsx` and `nsh/packages/venire-ui/src/`.
 * Strictly uses `nsh/test` (`expect`, `test`) with zero `node:*` imports.
 *
 * Locks down:
 * - All 7 canonical critically-damped zero-overshoot springs (`VENIRE_CRITICAL_SPRINGS`)
 * - Analytic spring curve monotonicity, boundary pinning, and `[0, 1]` clamping
 * - Canonical `VENIRE_MOTION_DURATIONS`, 4-tier order, capabilities, and settings parsing
 * - 12 semantic `VenireMotionRole` -> `nsh-m3@0.3.3` `MotionToken` bridge mappings
 * - Instant snap invariants under `tier === "off"` and `systemDisableAnimations = true`
 * - `reduced` tier fade-only / non-spatial / <=150ms invariants
 * - Downstream card & local ranking motion token alignment and reduced-motion snap
 */

import { expect, test } from "nsh/test";
import {
  NSH_M3_MOTION_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_DURATIONS,
  VENIRE_MOTION_TIER_ORDER,
  VENIRE_ROLE_TO_M3_MOTION_TOKEN,
  buildVenireLayoutSpring,
  buildVenireTransitionStyle,
  dampingRatioOf,
  evaluateVenireSpringCurve,
  getVenireMotionCapabilities,
  isCriticallyDamped,
  parseVenireMotionTier,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionDuration,
  resolveVenireMotionSpec,
  resolveVenireMotionTierFromSettings,
  type VenireMotionRole,
} from "../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  PTILO_CARD_NSH_SPRINGS,
  PTILO_CARD_SPRINGS,
  evalBookmarkHeartScale,
  evalCardPressProgress,
  evalHoverLiftProgress,
  resolvePtiloCardEnterStyle,
  resolvePtiloCardMotionSpec,
  resolvePtiloCardProgress,
  resolvePtiloCardTransform,
} from "../packages/venire-ui/src/components/cards/PtiloCardMotion";
import {
  PTILO_LOCAL_RANKING_MOTION,
  evalRankingProgress,
  resolveLocalRankingMotionRole,
  resolveLocalRankingMotionSpec,
} from "../packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion";
import {
  PTILO_TAG_ARTICLE_MOTION,
  evalArticleHoverLift,
  resolveArticleHoverLiftMotionSpec,
} from "../packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion";

const ALL_MOTION_ROLES: readonly VenireMotionRole[] = [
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

const EXPECTED_SPRING_KEYS = [
  "defaultSpatial",
  "fastSpatial",
  "snappyPress",
  "sheetSettle",
  "mediaStage",
  "autoLayout",
  "sharedFlight",
] as const;

test("NSH-68 Guard #1: all 7 canonical springs are critically damped with zero overshoot", () => {
  expect(Object.keys(VENIRE_CRITICAL_SPRINGS)).toEqual([...EXPECTED_SPRING_KEYS]);

  expect(VENIRE_CRITICAL_SPRINGS.defaultSpatial).toEqual({
    mass: 1.0,
    stiffness: 380.0,
    damping: 39.0,
  });
  expect(VENIRE_CRITICAL_SPRINGS.fastSpatial).toEqual({
    mass: 1.0,
    stiffness: 620.0,
    damping: 49.85,
  });
  expect(VENIRE_CRITICAL_SPRINGS.snappyPress).toEqual({
    mass: 1.0,
    stiffness: 780.0,
    damping: 55.9,
  });
  expect(VENIRE_CRITICAL_SPRINGS.sheetSettle).toEqual({
    mass: 1.0,
    stiffness: 420.0,
    damping: 41.0,
  });
  expect(VENIRE_CRITICAL_SPRINGS.mediaStage).toEqual({
    mass: 1.0,
    stiffness: 340.0,
    damping: 36.9,
  });
  expect(VENIRE_CRITICAL_SPRINGS.autoLayout).toEqual({
    mass: 1.0,
    stiffness: 420.0,
    damping: 41.0,
  });
  expect(VENIRE_CRITICAL_SPRINGS.sharedFlight).toEqual({
    mass: 1.0,
    stiffness: 360.0,
    damping: 38.0,
  });

  const sampleTs = [0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.7, 0.85, 0.95, 1];
  for (const key of EXPECTED_SPRING_KEYS) {
    const spec = VENIRE_CRITICAL_SPRINGS[key];
    const critical = 2 * Math.sqrt(spec.stiffness * spec.mass);
    expect(spec.mass).toBeGreaterThan(0);
    expect(spec.stiffness).toBeGreaterThan(0);
    expect(spec.damping).toBeGreaterThanOrEqual(critical - 1e-3);
    expect(isCriticallyDamped(spec)).toBe(true);
    expect(dampingRatioOf(spec)).toBeGreaterThanOrEqual(0.999);

    // Analytic curve clamping and monotonic non-decreasing zero-overshoot profile.
    expect(evaluateVenireSpringCurve(spec, -0.5)).toBe(0);
    expect(evaluateVenireSpringCurve(spec, 0)).toBe(0);
    expect(evaluateVenireSpringCurve(spec, 1)).toBe(1);
    expect(evaluateVenireSpringCurve(spec, 1.5)).toBe(1);

    let prev = -1;
    for (const t of sampleTs) {
      const value = evaluateVenireSpringCurve(spec, t);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
      expect(value).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = value;
    }
  }
});

test("NSH-68 Guard #2: canonical durations, 4-tier capabilities, and settings parsing", () => {
  expect(VENIRE_MOTION_DURATIONS).toEqual({
    fastEffects: 160,
    defaultEffects: 240,
    sidebarTransition: 300,
    navMorphTransition: 260,
    themeSpatial: 280,
    themeEffects: 180,
  });

  expect(VENIRE_MOTION_TIER_ORDER).toEqual(["rich", "standard", "reduced", "off"]);

  const offCaps = getVenireMotionCapabilities("off");
  expect(offCaps.isOff).toBe(true);
  expect(offCaps.isReducedOrOff).toBe(true);
  expect(offCaps.enableTransitions).toBe(false);
  expect(offCaps.enableSpringPhysics).toBe(false);
  expect(offCaps.enableActionGlow).toBe(false);

  const reducedCaps = getVenireMotionCapabilities("reduced");
  expect(reducedCaps.isOff).toBe(false);
  expect(reducedCaps.isReducedOrOff).toBe(true);
  expect(reducedCaps.enableTransitions).toBe(true);
  expect(reducedCaps.enableSpringPhysics).toBe(false);
  expect(reducedCaps.enableListDiffMotion).toBe(false);
  expect(reducedCaps.enableElasticPress).toBe(false);

  const standardCaps = getVenireMotionCapabilities("standard");
  expect(standardCaps.isReducedOrOff).toBe(false);
  expect(standardCaps.enableSpringPhysics).toBe(true);
  expect(standardCaps.enableActionGlow).toBe(true);
  expect(standardCaps.enableElasticPress).toBe(false);
  expect(standardCaps.enableSparkleShader).toBe(false);

  const richCaps = getVenireMotionCapabilities("rich");
  expect(richCaps.enableElasticPress).toBe(true);
  expect(richCaps.enableGooSurface).toBe(true);
  expect(richCaps.enableSparkleShader).toBe(true);
  expect(richCaps.enableThemeCrossFade).toBe(true);
  expect(richCaps.enableAnimatedGlyphs).toBe(true);
  expect(richCaps.enableActionGlowParticles).toBe(true);
  expect(richCaps.enableActionGlowAmbient).toBe(true);

  expect(parseVenireMotionTier("none")).toBe("off");
  expect(parseVenireMotionTier("DISABLED")).toBe("off");
  expect(parseVenireMotionTier("minimal")).toBe("reduced");
  expect(parseVenireMotionTier("balanced")).toBe("standard");
  expect(parseVenireMotionTier("full")).toBe("rich");
  expect(parseVenireMotionTier("unknown", "standard")).toBe("standard");

  expect(
    resolveVenireMotionTierFromSettings({ rawTier: "standard", legacyReducedMotion: true }),
  ).toBe("standard");
  expect(
    resolveVenireMotionTierFromSettings({ rawTier: "", legacyReducedMotion: true }),
  ).toBe("reduced");
  expect(
    resolveVenireMotionTierFromSettings({ rawTier: null, legacyReducedMotion: false, fallback: "standard" }),
  ).toBe("standard");

  expect(resolveVenireMotionDuration("off", 300)).toBe(0);
  expect(resolveVenireMotionDuration("reduced", 400)).toBe(150);
  expect(resolveVenireMotionDuration("reduced", 240)).toBe(120);
  expect(resolveVenireMotionDuration("reduced", 300, 90)).toBe(90);
  expect(resolveVenireMotionDuration("standard", 240)).toBe(240);
  expect(resolveVenireMotionDuration("rich", 240)).toBe(240);
});

test("NSH-68 Guard #3: 12 semantic roles map strictly to nsh-m3 0.3.3 MotionTokens", () => {
  expect(NSH_M3_MOTION_TOKENS).toEqual([
    "fastSpatial",
    "defaultSpatial",
    "slowSpatial",
    "fastEffects",
    "defaultEffects",
    "slowEffects",
  ]);
  expect(Object.keys(VENIRE_ROLE_TO_M3_MOTION_TOKEN)).toEqual([...ALL_MOTION_ROLES]);

  for (const role of ALL_MOTION_ROLES) {
    const token = resolveM3MotionToken(role);
    expect(token).toBe(VENIRE_ROLE_TO_M3_MOTION_TOKEN[role]);
    expect(NSH_M3_MOTION_TOKENS).toContain(token);
  }
});

test("NSH-68 Guard #4: off tier and systemDisableAnimations snap instantaneously across all 12 roles", () => {
  for (const role of ALL_MOTION_ROLES) {
    const viaOff = resolveVenireMotionSpec(role, "off", false);
    const viaSystem = resolveVenireMotionSpec(role, "rich", true);
    const viaStandardSys = resolveVenireMotionSpec(role, "standard", true);

    for (const spec of [viaOff, viaSystem, viaStandardSys]) {
      expect(spec.role).toBe(role);
      expect(spec.tier).toBe("off");
      expect(spec.isInstant).toBe(true);
      expect(spec.durationMs).toBe(0);
      expect(spec.enableSpatialTransform).toBe(false);
      expect(spec.enableSharedFlight).toBe(false);
      expect(spec.staggerStepMs).toBe(0);
      expect(spec.slideDistance).toBe(0);
      expect(spec.enterScale).toBe(1);
      expect(spec.exitScale).toBe(1);
      expect(isCriticallyDamped(spec.spring)).toBe(true);
      expect(buildVenireLayoutSpring(role, spec.tier, true)).toBeNull();
      expect(resolveBridgedM3LayoutSpring(role, spec.tier, true)).toBeNull();
      expect(buildVenireTransitionStyle(spec, "width, opacity")).toEqual({});
    }
  }
});

test("NSH-68 Guard #5: reduced tier disables spatial transforms, stagger, and spring layout updates", () => {
  for (const role of ALL_MOTION_ROLES) {
    const spec = resolveVenireMotionSpec(role, "reduced", false);
    expect(spec.tier).toBe("reduced");
    expect(spec.isInstant).toBe(false);
    expect(spec.enableSpatialTransform).toBe(false);
    expect(spec.enableSharedFlight).toBe(false);
    expect(spec.staggerStepMs).toBe(0);
    expect(spec.durationMs).toBeGreaterThan(0);
    expect(spec.durationMs).toBeLessThanOrEqual(150);
    expect(isCriticallyDamped(spec.spring)).toBe(true);

    const layoutCfg = buildVenireLayoutSpring(role, "reduced", false);
    expect(layoutCfg).not.toBeNull();
    expect(layoutCfg?.update?.type).toBe("easeOut");
    expect(layoutCfg?.update?.property).toBe("opacity");

    const transition = buildVenireTransitionStyle(spec, "transform, opacity", "opacity");
    expect(transition.transitionProperty).toBe("opacity");
    expect(transition.transitionDuration).toBe(`${spec.durationMs}ms`);
    expect(transition.transitionTimingFunction).toBe("cubic-bezier(0.2, 0, 0, 1)");
  }

  // Standard/rich spatial roles emit critically-damped spring layout configs.
  const navRich = resolveVenireMotionSpec("navWorkspace", "rich", false);
  expect(navRich.enableSpatialTransform).toBe(true);
  const navLayout = buildVenireLayoutSpring("navWorkspace", "rich", false);
  expect(navLayout?.update?.type).toBe("spring");
  expect(navLayout?.update?.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness);
  expect(navLayout?.update?.damping).toBe(VENIRE_CRITICAL_SPRINGS.defaultSpatial.damping);
});

test("NSH-68 Guard #6: downstream card and local ranking motion stay aligned and snap cleanly", () => {
  expect(PTILO_CARD_SPRINGS.defaultSpatial.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness);
  expect(PTILO_CARD_SPRINGS.fastSpatial.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.fastSpatial.stiffness);
  expect(PTILO_CARD_SPRINGS.snappyPress.stiffness).toBe(VENIRE_CRITICAL_SPRINGS.snappyPress.stiffness);
  expect(PTILO_CARD_NSH_SPRINGS.defaultSpatial).toBe("spring(380, 39, 1)");
  expect(PTILO_CARD_NSH_SPRINGS.fastSpatial).toBe("spring(620, 49.85, 1)");
  expect(PTILO_CARD_NSH_SPRINGS.snappyPress).toBe("spring(780, 55.9, 1)");

  const instantCardSpec = resolvePtiloCardMotionSpec("enter", "rich", true, false);
  expect(instantCardSpec.isInstant).toBe(true);
  expect(resolvePtiloCardProgress(0.35, 1, instantCardSpec)).toBe(1);
  expect(resolvePtiloCardProgress(0.35, 0, instantCardSpec)).toBe(0);
  expect(resolvePtiloCardEnterStyle(0.25, 6, instantCardSpec)).toEqual({
    opacity: 1,
    translateY: 0,
    scale: 1,
    delayMs: 0,
  });
  expect(resolvePtiloCardTransform(0.8, true, instantCardSpec)).toBeUndefined();
  expect(evalBookmarkHeartScale(90, instantCardSpec)).toBe(1.0);
  expect(evalHoverLiftProgress(60, 180, instantCardSpec)).toBe(1);
  expect(evalCardPressProgress(true, 40, 140, instantCardSpec)).toBe(1);
  expect(evalCardPressProgress(false, 40, 140, instantCardSpec)).toBe(0);

  expect(resolveLocalRankingMotionRole("progressSweep")).toBe("surfaceCard");
  expect(resolveLocalRankingMotionRole("fastSpatial")).toBe("overlayPopover");
  expect(PTILO_LOCAL_RANKING_MOTION.progressSweep.m3Token).toBe("defaultSpatial");
  expect(PTILO_LOCAL_RANKING_MOTION.fastSpatial.m3Token).toBe("fastSpatial");
  expect(isCriticallyDamped(PTILO_LOCAL_RANKING_MOTION.progressSweep)).toBe(true);
  expect(isCriticallyDamped(PTILO_LOCAL_RANKING_MOTION.fastSpatial)).toBe(true);

  const rankingInstant = resolveLocalRankingMotionSpec("progressSweep", "rich", false, true);
  expect(rankingInstant.isInstant).toBe(true);
  expect(evalRankingProgress(0, rankingInstant)).toBe(0.2);
  expect(evalRankingProgress(100, rankingInstant)).toBe(0.85);

  const rankingRich = resolveLocalRankingMotionSpec("progressSweep", "rich", false, false);
  let prev = 0.2;
  for (const ms of [0, 60, 120, 180, 240]) {
    const p = evalRankingProgress(ms, rankingRich);
    expect(p).toBeGreaterThanOrEqual(prev - 1e-9);
    expect(p).toBeLessThanOrEqual(0.85 + 1e-9);
    prev = p;
  }
});

test("NSH-68 Guard #7: PtiloTagArticleMotion uses expressive_motion spring, tokens, and MotionScope gating", () => {
  expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.role).toBe("surfaceCard");
  expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.m3Token).toBe(resolveM3MotionToken("surfaceCard"));
  expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs).toBe(VENIRE_MOTION_DURATIONS.themeEffects);
  expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.spring).toEqual(VENIRE_CRITICAL_SPRINGS.fastSpatial);
  expect(isCriticallyDamped(PTILO_TAG_ARTICLE_MOTION.hoverLift.spring)).toBe(true);
  expect(PTILO_TAG_ARTICLE_MOTION.hoverLift.maxLiftPx).toBe(-4);

  // Boundary pinning and clamping.
  expect(evalArticleHoverLift(-10)).toBe(0);
  expect(evalArticleHoverLift(0)).toBe(0);
  expect(evalArticleHoverLift(PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs)).toBe(1);
  expect(evalArticleHoverLift(9999)).toBe(1);
  expect(evalArticleHoverLift(0, 0)).toBe(0);
  expect(evalArticleHoverLift(50, 0)).toBe(1);

  // Monotonic non-decreasing, zero overshoot across sample frames.
  let prev = -1;
  for (const ms of [0, 30, 60, 90, 120, 150, 180]) {
    const value = evalArticleHoverLift(ms);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(1);
    expect(value).toBeGreaterThanOrEqual(prev - 1e-9);
    prev = value;
  }

  // Matches expressive_motion analytic spring evaluation directly.
  const mid = 90 / PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs;
  expect(evalArticleHoverLift(90)).toBeCloseTo(
    evaluateVenireSpringCurve(VENIRE_CRITICAL_SPRINGS.fastSpatial, mid),
    9,
  );

  // VenireMotionScope / reduced-motion gating.
  const offSpec = resolveArticleHoverLiftMotionSpec("off", false);
  const sysReducedSpec = resolveArticleHoverLiftMotionSpec("rich", true);
  for (const instantSpec of [offSpec, sysReducedSpec]) {
    expect(instantSpec.isInstant).toBe(true);
    expect(instantSpec.durationMs).toBe(0);
    expect(evalArticleHoverLift(0, 180, instantSpec)).toBe(0);
    expect(evalArticleHoverLift(30, 180, instantSpec)).toBe(1);
  }

  const reducedSpec = resolveArticleHoverLiftMotionSpec("reduced", false);
  expect(reducedSpec.isInstant).toBe(false);
  expect(reducedSpec.enableSpatialTransform).toBe(false);
  expect(reducedSpec.durationMs).toBeLessThanOrEqual(150);
});
