/**
 * Motion parameters matching `VenireMotion` (`expressive_motion.tsx` / `nsh-m3@0.3.3`)
 * for Ptilo Local Ranking controls & linear progress bar.
 */

import {
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_CURVES,
  VENIRE_MOTION_DURATIONS,
  evaluateVenireSpringCurve,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
} from "../expressive/expressive_motion";

export type PtiloLocalRankingMotionTarget = "progressSweep" | "fastSpatial";

export function resolveLocalRankingMotionRole(
  target: PtiloLocalRankingMotionTarget,
): VenireMotionRole {
  return target === "progressSweep" ? "surfaceCard" : "overlayPopover";
}

export function resolveLocalRankingMotionSpec(
  target: PtiloLocalRankingMotionTarget,
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  return resolveVenireMotionSpec(
    resolveLocalRankingMotionRole(target),
    tier,
    systemReducedMotion || explicitReducedMotion,
  );
}

export const PTILO_LOCAL_RANKING_MOTION = {
  /** Linear collection progress bar sweep (critically damped, `nsh-m3` `defaultSpatial`). */
  progressSweep: {
    role: "surfaceCard" as const,
    m3Token: resolveM3MotionToken("surfaceCard"),
    durationMs: VENIRE_MOTION_DURATIONS.defaultEffects,
    mass: VENIRE_CRITICAL_SPRINGS.defaultSpatial.mass,
    stiffness: VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness,
    damping: VENIRE_CRITICAL_SPRINGS.defaultSpatial.damping,
    curve: VENIRE_MOTION_CURVES.standardDecelerate,
    interruptible: true,
  },
  /** Button / dropdown state change (critically damped, `nsh-m3` `fastSpatial`). */
  fastSpatial: {
    role: "overlayPopover" as const,
    m3Token: resolveM3MotionToken("overlayPopover"),
    durationMs: VENIRE_MOTION_DURATIONS.fastEffects,
    mass: VENIRE_CRITICAL_SPRINGS.fastSpatial.mass,
    stiffness: VENIRE_CRITICAL_SPRINGS.fastSpatial.stiffness,
    damping: VENIRE_CRITICAL_SPRINGS.fastSpatial.damping,
    curve: VENIRE_MOTION_CURVES.standardDecelerate,
    interruptible: true,
  },
} as const;

export function evalRankingProgress(
  elapsedMs: number,
  spec?: VenireMotionSpec,
): number {
  if (spec?.isInstant) {
    return elapsedMs <= 0 ? 0.2 : 0.85;
  }
  const durationMs = spec?.durationMs ?? PTILO_LOCAL_RANKING_MOTION.progressSweep.durationMs;
  if (durationMs <= 0) return elapsedMs <= 0 ? 0.2 : 0.85;
  const t = Math.max(0, Math.min(1, elapsedMs / durationMs));
  const spring = spec?.spring ?? VENIRE_CRITICAL_SPRINGS.defaultSpatial;
  const p = evaluateVenireSpringCurve(spring, t, Math.max(0.16, durationMs / 1000));
  return 0.2 + 0.65 * p;
}
