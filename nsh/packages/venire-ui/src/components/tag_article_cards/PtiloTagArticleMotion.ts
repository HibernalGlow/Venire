/**
 * Motion inventory for Ptilo Tag Cluster & Spotlight Article Cards
 * (`ptilo_feed_tag_and_article_cards.dart`).
 */

import {
  evaluateVenireSpringCurve,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_CURVES,
  VENIRE_MOTION_DURATIONS,
  type VenireMotionSpec,
  type VenireMotionTier,
} from "../expressive/expressive_motion";

export const PTILO_TAG_ARTICLE_MOTION = {
  hoverLift: {
    role: "surfaceCard" as const,
    m3Token: resolveM3MotionToken("surfaceCard"),
    durationMs: VENIRE_MOTION_DURATIONS.themeEffects,
    spring: VENIRE_CRITICAL_SPRINGS.fastSpatial,
    curve: VENIRE_MOTION_CURVES.standardDecelerate,
    maxLiftPx: -4,
  },
} as const;

/**
 * Resolves the `VenireMotionSpec` for article hover lift under the active
 * `VenireMotionScope` tier and system reduced-motion setting.
 */
export function resolveArticleHoverLiftMotionSpec(
  tier: VenireMotionTier = "rich",
  systemDisableAnimations = false,
): VenireMotionSpec {
  return resolveVenireMotionSpec(
    PTILO_TAG_ARTICLE_MOTION.hoverLift.role,
    tier,
    systemDisableAnimations,
  );
}

/**
 * Evaluates critically-damped zero-overshoot progress `[0..1]` for hover lift
 * backed by `expressive_motion.tsx` (`evaluateVenireSpringCurve`).
 * Snaps immediately when `spec?.isInstant` (`tier === "off"` or reduced motion).
 */
export function evalArticleHoverLift(
  elapsedMs: number,
  durationMs: number = PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs,
  spec?: VenireMotionSpec,
): number {
  if (spec?.isInstant) return elapsedMs <= 0 ? 0 : 1;
  const resolvedDuration = Math.max(0, durationMs);
  if (resolvedDuration === 0) return elapsedMs <= 0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, elapsedMs / resolvedDuration));
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return evaluateVenireSpringCurve(
    spec?.spring ?? PTILO_TAG_ARTICLE_MOTION.hoverLift.spring,
    t,
  );
}
