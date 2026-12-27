/**
 * Motion tokens & exact critically-damped spring evaluators mirroring
 * `VenireMotion` (`expressive_motion.dart`) and `BookmarkArtistAnchor`
 * (`bookmark_artist_cue_widget.dart`).
 */

export interface VenireSpringSpec {
  readonly mass: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly seconds: number;
}

export interface MotionInventoryEntry {
  readonly id: string;
  readonly component: string;
  readonly trigger: string;
  readonly property: string;
  readonly durationMs: number;
  readonly curveOrSpring: string;
  readonly interruptible: boolean;
}

/** Critically-damped zero-overshoot springs (damping >= 2*sqrt(stiffness*mass)). */
export const PTILO_CARD_SPRINGS = {
  /** `VenireMotion.defaultSpatial` — drives bookmark heart scale sequence (240ms). */
  defaultSpatial: {
    mass: 1.0,
    stiffness: 380.0,
    damping: 39.0,
    seconds: 0.55,
  },
  /** `VenireMotion.fastSpatial` — drives desktop card hover lift & elevation. */
  fastSpatial: {
    mass: 1.0,
    stiffness: 620.0,
    damping: 49.85,
    seconds: 0.42,
  },
  /** `VenireMotion.snappyPress` — drives tactile press-down feedback. */
  snappyPress: {
    mass: 1.0,
    stiffness: 780.0,
    damping: 55.9,
    seconds: 0.35,
  },
} as const satisfies Record<string, VenireSpringSpec>;

/** NSH native `transitionTimingFunction` spring strings. */
export const PTILO_CARD_NSH_SPRINGS = {
  defaultSpatial: "spring(380, 39, 1)" as const,
  fastSpatial: "spring(620, 49.85, 1)" as const,
  snappyPress: "spring(780, 55.9, 1)" as const,
};

/**
 * Authoritative Motion Inventory for Ptilo Discover Feed Cards.
 */
export const PTILO_FEED_CARDS_MOTION_INVENTORY: readonly MotionInventoryEntry[] = [
  {
    id: "artwork-card-hover-lift",
    component: "PtiloOverlayArtworkCard",
    trigger: "pointer enter / leave",
    property: "translateY (0 -> -3px), scale (1.0 -> 1.012), boxShadow elevation",
    durationMs: 180,
    curveOrSpring: "VenireMotion.fastSpatial (stiffness=620, damping=49.85, mass=1.0, zero-overshoot)",
    interruptible: true,
  },
  {
    id: "trending-tag-hover-lift",
    component: "PtiloTrendingTagCard",
    trigger: "pointer enter / leave",
    property: "translateY (0 -> -2px), tile border highlight",
    durationMs: 160,
    curveOrSpring: "VenireMotion.fastSpatial (stiffness=620, damping=49.85, mass=1.0, zero-overshoot)",
    interruptible: true,
  },
  {
    id: "bookmark-heart-spring-pulse",
    component: "PtiloBookmarkHeartButton",
    trigger: "unbookmarked -> bookmarked press",
    property: "scale TweenSequence (1.0 -> 0.80 [20%] -> 1.24 [40%] -> 1.0 [40%]) + glyph fill swap",
    durationMs: 240,
    curveOrSpring: "VenireSpringCurve(defaultSpatial: stiffness=380, damping=39.0, mass=1.0, seconds=0.55)",
    interruptible: true,
  },
  {
    id: "card-press-settle",
    component: "PtiloOverlayArtworkCard",
    trigger: "pointer down / up",
    property: "scale (1.0 -> 0.985)",
    durationMs: 140,
    curveOrSpring: "VenireMotion.snappyPress (stiffness=780, damping=55.9, mass=1.0)",
    interruptible: true,
  },
];

/**
 * Exact analytical solution of Flutter's `SpringSimulation(spring, 0.0, 1.0, 0.0)`
 * for critically/over-damped springs, normalized like `VenireSpringCurve`.
 */
export function evalVenireSpring(
  tNorm: number,
  spring: VenireSpringSpec = PTILO_CARD_SPRINGS.defaultSpatial,
): number {
  if (tNorm <= 0) return 0;
  if (tNorm >= 1) return 1;

  const evalRaw = (tSec: number): number => {
    const m = spring.mass;
    const k = spring.stiffness;
    const c = spring.damping;
    const disc = c * c - 4 * m * k;
    const x0 = -1.0; // start at 0, target 1 => displacement -1
    if (disc >= 0) {
      const r1 = (-c + Math.sqrt(disc)) / (2 * m);
      const r2 = (-c - Math.sqrt(disc)) / (2 * m);
      if (Math.abs(r1 - r2) < 1e-6) {
        const w = c / (2 * m);
        return 1.0 + (x0 + w * x0 * tSec) * Math.exp(-w * tSec);
      }
      const c1 = (-r2 * x0) / (r1 - r2);
      const c2 = (r1 * x0) / (r1 - r2);
      return 1.0 + c1 * Math.exp(r1 * tSec) + c2 * Math.exp(r2 * tSec);
    }
    const alpha = c / (2 * m);
    const omega = Math.sqrt(-disc) / (2 * m);
    return (
      1.0 +
      Math.exp(-alpha * tSec) *
        (x0 * Math.cos(omega * tSec) + (alpha / omega) * x0 * Math.sin(omega * tSec))
    );
  };

  const residual = 1.0 - evalRaw(spring.seconds);
  const v = evalRaw(tNorm * spring.seconds) + residual * tNorm;
  return Math.max(0, Math.min(1, v));
}

/**
 * Exact 1:1 port of `BookmarkArtistAnchor._heartScale` (`240ms` total):
 * - `[0.00..0.20]`: `1.00 -> 0.80`
 * - `[0.20..0.60]`: `0.80 -> 1.24`
 * - `[0.60..1.00]`: `1.24 -> 1.00`
 * evaluated along `VenireMotion.standardSpatialCurve`.
 */
export function evalBookmarkHeartScale(elapsedMs: number): number {
  const durationMs = 240;
  if (elapsedMs <= 0 || elapsedMs >= durationMs) return 1.0;
  const u = evalVenireSpring(elapsedMs / durationMs, PTILO_CARD_SPRINGS.defaultSpatial);
  if (u <= 0.2) {
    return 1.0 + (0.8 - 1.0) * (u / 0.2);
  }
  if (u <= 0.6) {
    return 0.8 + (1.24 - 0.8) * ((u - 0.2) / 0.4);
  }
  return 1.24 + (1.0 - 1.24) * ((u - 0.6) / 0.4);
}

/**
 * Evaluates card hover lift progress `[0..1]` at `elapsedMs` (`180ms` window)
 * under `VenireMotion.fastSpatial`.
 */
export function evalHoverLiftProgress(elapsedMs: number, durationMs = 180): number {
  if (elapsedMs <= 0) return 0;
  if (elapsedMs >= durationMs) return 1;
  return evalVenireSpring(elapsedMs / durationMs, PTILO_CARD_SPRINGS.fastSpatial);
}
