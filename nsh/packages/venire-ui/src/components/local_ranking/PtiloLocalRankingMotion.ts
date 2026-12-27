/**
 * Motion parameters matching `VenireMotion` (`expressive_motion.dart`)
 * for Ptilo Local Ranking controls & linear progress bar.
 */

export const PTILO_LOCAL_RANKING_MOTION = {
  /** Linear collection progress bar sweep (critically damped). */
  progressSweep: {
    durationMs: 240,
    mass: 1.0,
    stiffness: 380.0,
    damping: 39.0,
    curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)",
    interruptible: true,
  },
  /** Button / dropdown state change. */
  fastSpatial: {
    durationMs: 180,
    mass: 1.0,
    stiffness: 620.0,
    damping: 49.85,
    curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)",
    interruptible: true,
  },
} as const;

function cubicBezier(
  t: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped <= 0) return 0;
  if (clamped >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const u = 0.5 * (lo + hi);
    const inv = 1 - u;
    const x = 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u;
    if (x < clamped) lo = u;
    else hi = u;
  }
  const u = 0.5 * (lo + hi);
  const inv = 1 - u;
  return 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u;
}

export function evalRankingProgress(elapsedMs: number): number {
  const p = cubicBezier(Math.max(0, Math.min(1, elapsedMs / 240)), 0.2, 0.0, 0.0, 1.0);
  return 0.2 + 0.65 * p;
}
