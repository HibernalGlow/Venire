/**
 * Motion tokens & critically-damped spring evaluators for Ptilo feed cards.
 *
 * Aligned directly to the unified `expressive_motion.tsx` bridge (which maps
 * Venire's 12 semantic roles to `nsh-m3@0.3.3` `MotionToken`s while preserving
 * the `venire.DESIGN` zero-overshoot critical-damping invariant).
 *
 * Zero duplicate spring constants: `PTILO_CARD_SPRINGS` derives directly from
 * `VENIRE_CRITICAL_SPRINGS`.
 */

import type { MotionToken } from "nsh-m3";
import {
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_DURATIONS,
  evaluateVenireSpringCurve,
  formatVenireNshSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireSpringSpec as ExpressiveSpringSpec,
} from "../expressive/expressive_motion";

export interface VenireSpringSpec extends ExpressiveSpringSpec {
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

export type PtiloCardMotionTarget = "enter" | "press" | "hover" | "bookmarkPulse";

export interface PtiloCardMotionSpec extends VenireMotionSpec {
  readonly target: PtiloCardMotionTarget;
  readonly m3Token: MotionToken;
}

export interface PtiloCardEnterStyle {
  readonly opacity: number;
  readonly translateY: number;
  readonly scale: number;
  readonly delayMs: number;
}

/** Critically-damped zero-overshoot springs sourced from `VENIRE_CRITICAL_SPRINGS`. */
export const PTILO_CARD_SPRINGS = {
  /** `VenireMotion.defaultSpatial` — drives bookmark heart scale sequence (240ms) & card enter. */
  defaultSpatial: {
    ...VENIRE_CRITICAL_SPRINGS.defaultSpatial,
    seconds: 0.55,
  },
  /** `VenireMotion.fastSpatial` — drives desktop card hover lift & elevation. */
  fastSpatial: {
    ...VENIRE_CRITICAL_SPRINGS.fastSpatial,
    seconds: 0.42,
  },
  /** `VenireMotion.snappyPress` — drives tactile press-down feedback. */
  snappyPress: {
    ...VENIRE_CRITICAL_SPRINGS.snappyPress,
    seconds: 0.35,
  },
} as const satisfies Record<string, VenireSpringSpec>;

/** NSH native `transitionTimingFunction` spring strings derived from canonical specs. */
export const PTILO_CARD_NSH_SPRINGS = {
  defaultSpatial: formatVenireNshSpring(VENIRE_CRITICAL_SPRINGS.defaultSpatial),
  fastSpatial: formatVenireNshSpring(VENIRE_CRITICAL_SPRINGS.fastSpatial),
  snappyPress: formatVenireNshSpring(VENIRE_CRITICAL_SPRINGS.snappyPress),
} as const;

/**
 * Authoritative Motion Inventory for Ptilo Discover / Waterfall Feed Cards.
 */
export const PTILO_FEED_CARDS_MOTION_INVENTORY: readonly MotionInventoryEntry[] = [
  {
    id: "artwork-card-enter-stagger",
    component: "PtiloOverlayArtworkCard / PtiloTrendingTagCard",
    trigger: "waterfall feed mount / batch insert",
    property: "opacity (0 -> 1), translateY (12px -> 0), scale (0.98 -> 1.0), stagger 28ms",
    durationMs: VENIRE_MOTION_DURATIONS.defaultEffects,
    curveOrSpring: "surfaceCard -> nsh-m3 defaultSpatial (critical: stiffness=380, damping=39.0, mass=1.0)",
    interruptible: true,
  },
  {
    id: "artwork-card-hover-lift",
    component: "PtiloOverlayArtworkCard",
    trigger: "pointer enter / leave",
    property: "translateY (0 -> -3px), scale (1.0 -> 1.012), boxShadow elevation",
    durationMs: VENIRE_MOTION_DURATIONS.fastEffects,
    curveOrSpring: "overlayPopover -> nsh-m3 fastSpatial (critical: stiffness=620, damping=49.85, mass=1.0)",
    interruptible: true,
  },
  {
    id: "trending-tag-hover-lift",
    component: "PtiloTrendingTagCard",
    trigger: "pointer enter / leave",
    property: "translateY (0 -> -2px), tile border highlight",
    durationMs: VENIRE_MOTION_DURATIONS.fastEffects,
    curveOrSpring: "overlayPopover -> nsh-m3 fastSpatial (critical: stiffness=620, damping=49.85, mass=1.0)",
    interruptible: true,
  },
  {
    id: "bookmark-heart-spring-pulse",
    component: "PtiloBookmarkHeartButton",
    trigger: "unbookmarked -> bookmarked press",
    property: "scale TweenSequence (1.0 -> 0.80 [20%] -> 1.24 [40%] -> 1.0 [40%]) + glyph fill swap",
    durationMs: VENIRE_MOTION_DURATIONS.defaultEffects,
    curveOrSpring: "surfaceCard -> nsh-m3 defaultSpatial (critical: stiffness=380, damping=39.0, mass=1.0, seconds=0.55)",
    interruptible: true,
  },
  {
    id: "card-press-settle",
    component: "PtiloOverlayArtworkCard / PtiloTrendingTagCard",
    trigger: "pointer down / up",
    property: "scale (1.0 -> 0.985)",
    durationMs: VENIRE_MOTION_DURATIONS.snappyPress,
    curveOrSpring: "microEffect -> nsh-m3 fastEffects / snappyPress (critical: stiffness=780, damping=55.9, mass=1.0)",
    interruptible: true,
  },
];

/** Maps each card interaction target to its canonical Venire semantic motion role. */
export function resolvePtiloCardMotionRole(target: PtiloCardMotionTarget): VenireMotionRole {
  switch (target) {
    case "enter":
    case "bookmarkPulse":
      return "surfaceCard";
    case "hover":
      return "overlayPopover";
    case "press":
      return "microEffect";
  }
}

/**
 * Resolves the unified card motion spec bridged with `nsh-m3@0.3.3` `MotionToken`
 * and honoring `reducedMotion` / `systemReducedMotion` / `tier === "off"`.
 */
export function resolvePtiloCardMotionSpec(
  target: PtiloCardMotionTarget,
  tier: VenireMotionTier = "rich",
  systemReducedMotion = false,
  explicitReducedMotion = false,
): PtiloCardMotionSpec {
  const role = resolvePtiloCardMotionRole(target);
  const disable = explicitReducedMotion || systemReducedMotion;
  const effectiveTier: VenireMotionTier = disable ? "off" : tier;
  const spec = resolveVenireMotionSpec(role, effectiveTier, disable);
  return {
    ...spec,
    target,
    m3Token: resolveM3MotionToken(role),
  };
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Resolves progress `[0..1]`, snapping directly to `targetState` when motion is instant
 * (`reducedMotion` / `systemReducedMotion` / `tier === "off"`).
 */
export function resolvePtiloCardProgress(
  rawProgress: number,
  targetState: 0 | 1,
  spec: Pick<VenireMotionSpec, "isInstant">,
): number {
  if (spec.isInstant) return targetState;
  return clamp01(rawProgress);
}

/**
 * Computes waterfall card enter visuals (opacity, translateY, scale, stagger delay).
 * - `off` / `reducedMotion`: instant final resting state (`opacity: 1, translateY: 0, scale: 1, delayMs: 0`).
 * - `reduced` tier: fade-only with zero spatial transform and zero stagger.
 * - `standard` / `rich`: critically-damped fade + lift + subtle scale with capped stagger.
 */
export function resolvePtiloCardEnterStyle(
  rawProgress: number,
  index: number,
  spec: Pick<VenireMotionSpec, "isInstant" | "enableSpatialTransform" | "slideDistance" | "enterScale" | "staggerStepMs">,
): PtiloCardEnterStyle {
  if (spec.isInstant) {
    return { opacity: 1, translateY: 0, scale: 1, delayMs: 0 };
  }
  const p = clamp01(rawProgress);
  if (!spec.enableSpatialTransform) {
    return { opacity: p, translateY: 0, scale: 1, delayMs: 0 };
  }
  const clampedIdx = Math.max(0, Math.min(8, Math.floor(index)));
  return {
    opacity: p,
    translateY: spec.slideDistance * (1 - p),
    scale: spec.enterScale + (1 - spec.enterScale) * p,
    delayMs: clampedIdx * spec.staggerStepMs,
  };
}

export type PtiloCardTransformItem =
  | { readonly translateY: number }
  | { readonly scale: number };

/**
 * Computes combined hover lift + tactile press transform for waterfall cards.
 * Returns `undefined` when `isInstant` or spatial transforms are disabled (`reduced`/`off`).
 */
export function resolvePtiloCardTransform(
  hoverProgress: number,
  pressed: boolean,
  spec: Pick<VenireMotionSpec, "isInstant" | "enableSpatialTransform">,
  options: { readonly liftPx?: number; readonly hoverScaleDelta?: number; readonly pressScale?: number } = {},
): PtiloCardTransformItem[] | undefined {
  if (spec.isInstant || !spec.enableSpatialTransform) {
    return undefined;
  }
  const liftPx = options.liftPx ?? 3;
  const hoverScaleDelta = options.hoverScaleDelta ?? 0.012;
  const pressScale = options.pressScale ?? 0.985;
  const hp = clamp01(hoverProgress);
  const scale = (1 + hoverScaleDelta * hp) * (pressed ? pressScale : 1);
  return [
    { translateY: -liftPx * hp },
    { scale },
  ];
}

/**
 * Delegates to `evaluateVenireSpringCurve` so card motion shares the exact
 * analytical critically-damped solver with `expressive_motion.tsx`.
 */
export function evalVenireSpring(
  tNorm: number,
  spring: VenireSpringSpec = PTILO_CARD_SPRINGS.defaultSpatial,
): number {
  return evaluateVenireSpringCurve(spring, tNorm, spring.seconds);
}

/**
 * Exact 1:1 port of `BookmarkArtistAnchor._heartScale` (`240ms` total):
 * - `[0.00..0.20]`: `1.00 -> 0.80`
 * - `[0.20..0.60]`: `0.80 -> 1.24`
 * - `[0.60..1.00]`: `1.24 -> 1.00`
 * Immediately returns `1.0` when `spec` indicates reduced/instant motion.
 */
export function evalBookmarkHeartScale(
  elapsedMs: number,
  spec?: Pick<VenireMotionSpec, "isInstant" | "enableSpatialTransform">,
): number {
  if (spec && (spec.isInstant || !spec.enableSpatialTransform)) return 1.0;
  const durationMs = VENIRE_MOTION_DURATIONS.defaultEffects;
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
 * under `VenireMotion.fastSpatial`, snapping cleanly when `spec.isInstant`.
 */
export function evalHoverLiftProgress(
  elapsedMs: number,
  durationMs: number = VENIRE_MOTION_DURATIONS.themeEffects,
  spec?: Pick<VenireMotionSpec, "isInstant">,
): number {
  if (elapsedMs <= 0) return 0;
  if (spec?.isInstant || elapsedMs >= durationMs) return 1;
  return evalVenireSpring(elapsedMs / durationMs, PTILO_CARD_SPRINGS.fastSpatial);
}

/**
 * Evaluates tactile card press progress `[0..1]` at `elapsedMs` (`140ms` window)
 * under `VenireMotion.snappyPress`, snapping cleanly when `spec.isInstant`.
 */
export function evalCardPressProgress(
  pressed: boolean,
  elapsedMs: number,
  durationMs: number = VENIRE_MOTION_DURATIONS.snappyPress,
  spec?: Pick<VenireMotionSpec, "isInstant">,
): number {
  if (spec?.isInstant) return pressed ? 1 : 0;
  const t =
    elapsedMs <= 0
      ? 0
      : elapsedMs >= durationMs
        ? 1
        : evalVenireSpring(elapsedMs / durationMs, PTILO_CARD_SPRINGS.snappyPress);
  return pressed ? t : 1 - t;
}
