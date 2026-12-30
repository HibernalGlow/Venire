/**
 * Venire Material 3 Expressive Auto-Motion helpers, geometry math, constants,
 * shared-origin registry, context, scope, and hook.
 *
 * Extracted from `VenireAutoMotion.tsx` to keep module size cohesive (<460 lines).
 * All public symbols are re-exported verbatim from `VenireAutoMotion.tsx`.
 */

import { context, type JSX } from "nsh";

// ---------------------------------------------------------------------------
// Color & Scalar Helpers
// ---------------------------------------------------------------------------

export function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.replace("#", "").trim();
  const clean =
    raw.length === 3
      ? `${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`
      : raw;
  if (clean.length !== 6) {
    return `rgba(0, 0, 0, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  }
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  if (!Number.isFinite(v)) return v > 0 ? 1 : 0;
  return Math.min(1, Math.max(0, v));
}

function rectCenter(r: VenireRect): { x: number; y: number } {
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
}

function distanceBetween(
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// ---------------------------------------------------------------------------
// Geometry & Constants
// ---------------------------------------------------------------------------

export interface VenireRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface VenireSharedOriginSnapshot {
  readonly globalRect: VenireRect;
  readonly borderRadius: number;
  readonly aspectRatio?: number;
}

export const VENIRE_AUTO_MOTION_CONSTANTS = {
  minAnchorSizeDp: 12.0,
  excludeCenterThresholdDp: 24.0,
  excludeWidthThresholdDp: 24.0,
  flightMinCenterDistanceDp: 18.0,
  flightMinWidthDiffDp: 18.0,
  flightArcLiftDp: -14.0,
  flightFadeOutStart: 0.82,
  flightDurationMs: 360,
  defaultAnchorRadiusDp: 18.0,
  shadowAlphaStart: 0.22,
  shadowAlphaEnd: 0.04,
  shadowBlurStart: 18.0,
  shadowBlurEnd: 4.0,
  shadowOffsetYStart: 8.0,
  shadowOffsetYEnd: 2.0,
} as const;

/**
 * Pure frame interpolation matching Flutter `_VenireSharedFlightActor`.
 * Computes rect, parabolic arc lift, border radius, opacity fade-out, and shadow
 * for normalized spring progress `t` in `[0, 1]`.
 */
export interface SharedFlightFrameParams {
  readonly sourceRect: VenireRect;
  readonly targetRect: VenireRect;
  readonly sourceRadius: number;
  readonly targetRadius: number;
}

export interface SharedFlightFrame {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly borderRadius: number;
  readonly opacity: number;
  readonly shadowAlpha: number;
  readonly shadowBlur: number;
  readonly shadowOffsetY: number;
}

export function resolveSharedFlightFrame(
  params: SharedFlightFrameParams,
  rawT: number,
): SharedFlightFrame {
  const t = clamp01(rawT);
  const left = lerp(params.sourceRect.left, params.targetRect.left, t);
  const baseTop = lerp(params.sourceRect.top, params.targetRect.top, t);
  const width = Math.max(1, lerp(params.sourceRect.width, params.targetRect.width, t));
  const height = Math.max(1, lerp(params.sourceRect.height, params.targetRect.height, t));

  const arcLift = VENIRE_AUTO_MOTION_CONSTANTS.flightArcLiftDp * 4.0 * t * (1.0 - t);
  const borderRadius = Math.max(0, lerp(params.sourceRadius, params.targetRadius, t));

  const fadeStart = VENIRE_AUTO_MOTION_CONSTANTS.flightFadeOutStart;
  const opacity = t > fadeStart ? clamp01((1.0 - t) / (1.0 - fadeStart)) : 1.0;

  return {
    left,
    top: baseTop + arcLift,
    width,
    height,
    borderRadius,
    opacity,
    shadowAlpha: lerp(
      VENIRE_AUTO_MOTION_CONSTANTS.shadowAlphaStart,
      VENIRE_AUTO_MOTION_CONSTANTS.shadowAlphaEnd,
      t,
    ),
    shadowBlur: lerp(
      VENIRE_AUTO_MOTION_CONSTANTS.shadowBlurStart,
      VENIRE_AUTO_MOTION_CONSTANTS.shadowBlurEnd,
      t,
    ),
    shadowOffsetY: lerp(
      VENIRE_AUTO_MOTION_CONSTANTS.shadowOffsetYStart,
      VENIRE_AUTO_MOTION_CONSTANTS.shadowOffsetYEnd,
      t,
    ),
  };
}

export function shouldLaunchSharedFlight(
  sourceRect: VenireRect,
  targetRect: VenireRect,
): boolean {
  const cDist = distanceBetween(rectCenter(sourceRect), rectCenter(targetRect));
  const wDiff = Math.abs(sourceRect.width - targetRect.width);
  return (
    cDist >= VENIRE_AUTO_MOTION_CONSTANTS.flightMinCenterDistanceDp ||
    wDiff >= VENIRE_AUTO_MOTION_CONSTANTS.flightMinWidthDiffDp
  );
}

// ---------------------------------------------------------------------------
// Shared Origin Registry & Scope
// ---------------------------------------------------------------------------

export interface SharedOriginEntry {
  readonly measure: () => Promise<VenireSharedOriginSnapshot | null>;
  readonly getSnapshot: () => VenireSharedOriginSnapshot | null;
}

/**
 * Cross-pane / same-screen shared origin registry.
 * Mirrors Flutter `VenireSharedOriginRegistry`: zero idle controllers and zero
 * extra render layers; measures anchor bounds on demand when a flight starts.
 */
export class VenireSharedOriginRegistry {
  private readonly entries = new Map<string, SharedOriginEntry[]>();

  register(tag: string, entry: SharedOriginEntry): void {
    const list = this.entries.get(tag) ?? [];
    const idx = list.indexOf(entry);
    if (idx !== -1) list.splice(idx, 1);
    list.push(entry);
    this.entries.set(tag, list);
  }

  unregister(tag: string, entry: SharedOriginEntry): void {
    const list = this.entries.get(tag);
    if (!list) return;
    const idx = list.indexOf(entry);
    if (idx !== -1) list.splice(idx, 1);
    if (list.length === 0) {
      this.entries.delete(tag);
    }
  }

  private matchesSnapshot(
    snapshot: VenireSharedOriginSnapshot | null,
    excludeRect?: VenireRect,
  ): snapshot is VenireSharedOriginSnapshot {
    if (!snapshot) return false;
    const r = snapshot.globalRect;
    if (
      !Number.isFinite(r.left) ||
      !Number.isFinite(r.top) ||
      r.width < VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp ||
      r.height < VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp
    ) {
      return false;
    }
    if (excludeRect) {
      const cDist = distanceBetween(rectCenter(r), rectCenter(excludeRect));
      const wDiff = Math.abs(r.width - excludeRect.width);
      if (
        cDist < VENIRE_AUTO_MOTION_CONSTANTS.excludeCenterThresholdDp &&
        wDiff < VENIRE_AUTO_MOTION_CONSTANTS.excludeWidthThresholdDp
      ) {
        return false;
      }
    }
    return true;
  }

  /** Synchronous best-effort snapshot from cached layout bounds. */
  peek(tag: string, excludeRect?: VenireRect): VenireSharedOriginSnapshot | null {
    const list = this.entries.get(tag);
    if (!list || list.length === 0) return null;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const snap = list[i].getSnapshot();
      if (this.matchesSnapshot(snap, excludeRect)) {
        return snap;
      }
    }
    return null;
  }

  /** Live async measurement via NSH `ViewRef.measure()`, newest-first. */
  async measure(
    tag: string,
    excludeRect?: VenireRect,
  ): Promise<VenireSharedOriginSnapshot | null> {
    const list = this.entries.get(tag);
    if (!list || list.length === 0) return null;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const snap = await list[i].measure();
      if (this.matchesSnapshot(snap, excludeRect)) {
        return snap;
      }
    }
    return null;
  }
}

export const VenireSharedOriginContext = context<VenireSharedOriginRegistry | null>(
  null,
);

export interface VenireSharedOriginScopeProps {
  readonly registry?: VenireSharedOriginRegistry;
  readonly children?: JSX.Element;
}

/** Provides a `VenireSharedOriginRegistry` to descendant panes and cards. */
export function VenireSharedOriginScope(props: VenireSharedOriginScopeProps) {
  const owned = new VenireSharedOriginRegistry();
  const active = props.registry ?? owned;
  return (
    <VenireSharedOriginContext.Provider value={active}>
      {props.children}
    </VenireSharedOriginContext.Provider>
  );
}

/** Read the nearest `VenireSharedOriginRegistry` (or `null` if unmounted). */
export function useVenireSharedOriginRegistry(): VenireSharedOriginRegistry | null {
  return VenireSharedOriginContext();
}
