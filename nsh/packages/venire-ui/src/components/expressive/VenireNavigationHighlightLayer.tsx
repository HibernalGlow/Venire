/**
 * 1:1 port of Flutter `VenireNavigationHighlight` + `VenireNavigationSelection`
 * (`flutter/packages/venire_design_system/lib/src/navigation/venire_navigation_highlight.dart`)
 * backed by `nsh-m3@0.4.3` native `<Shape>` (all 35 official M3E shapes +
 * automatic `MotionToken::DefaultSpatial.spring()` silhouette morphing).
 *
 * Original Flutter pulse math (exact constants):
 * - `bend = energy ? 0.14 : 0.38` (rad)
 * - `pulse = enableSpatial && !reduced ? sin(t * PI) : 0`
 * - Back:  `x = right - span * (0.24 + overlap * 0.14 + pulse * 0.08)`
 *          `y = top + h * (0.73 - pulse * 0.12)`
 *          `rot = -0.17 - pulse * bend`
 *          `opacity = ((energy ? 0.25 : 0.21) - overlap * 0.09) * strength`
 * - Front: `x = right - span * (0.13 + pulse * 0.07)`
 *          `y = top + h * (0.69 + pulse * 0.05)`
 *          `rot = 0.20 + pulse * bend`
 *          `opacity = ((energy ? 0.21 : 0.18) * overlap) * strength`
 */

import { cleanup, effect, signal, untracked, View } from "nsh";
import { Shape, type ColorRole } from "nsh-m3";
import type { VenireNavigationLayersSpec } from "../sidebar/VenireNavigationMark";
import { resolveVenireMotionSpec, useVenireMotion } from "./expressive_motion";

const RAD_TO_DEG = 180 / Math.PI;

export interface VenireNavigationHighlightLayerProps {
  readonly layers: () => VenireNavigationLayersSpec | undefined;
  readonly selected: () => boolean;
  readonly isEnergy: () => boolean;
  readonly role: ColorRole;
  readonly backRoleOnSolid?: ColorRole;
  readonly onSolid?: boolean;
  readonly height: number;
  readonly maxWidth?: number;
  readonly borderRadius?: number;
}

/** Ease-out cubic matching M3E spatial deceleration. */
function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Shared animated shape-silhouette highlight layer for sidebar rows and mobile dock pills.
 * Drives `strength` (`0..1`) and `pulse = sin(t * PI)` across selection transitions while
 * delegating silhouette geometry and shape morphing to `nsh-m3@0.4.3` `<Shape>`.
 */
export function VenireNavigationHighlightLayer(props: VenireNavigationHighlightLayerProps) {
  const motion = useVenireMotion();
  const h = props.height;
  const maxW = props.maxWidth ?? Math.round(h * 2.1);
  const radius = props.borderRadius ?? 999;

  // Selection strength `t` in [0, 1]
  const strength = signal(props.selected() ? 1 : 0);
  // Track last active shape pair so exiting silhouettes remain visible during fade-out
  let lastLayers: VenireNavigationLayersSpec | undefined = props.layers();
  let rafId = 0;

  const cancelRaf = () => {
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  cleanup(cancelRaf);

  effect(() => {
    const sel = props.selected();
    const nextLayers = props.layers();
    if (nextLayers) lastLayers = nextLayers;
    const target = sel ? 1 : 0;
    const m = motion();
    const spec = resolveVenireMotionSpec("navTab", m.tier, m.systemReducedMotion);

    cancelRaf();
    if (spec.isInstant || typeof requestAnimationFrame !== "function") {
      strength.set(target);
      return;
    }

    const from = untracked(strength);
    if (Math.abs(target - from) < 0.001) {
      strength.set(target);
      return;
    }

    const duration = Math.max(120, spec.durationMs);
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, (typeof now === "number" ? now : Date.now()) - start);
      const p = Math.min(1, elapsed / duration);
      strength.set(from + (target - from) * easeOutCubic(p));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };
    rafId = requestAnimationFrame(tick);
  });

  const activeLayers = () => props.layers() ?? lastLayers;
  const alpha = () => Math.max(0, Math.min(1, strength()));
  const pulse = () => {
    const m = motion();
    if (m.systemReducedMotion || m.isOff) return 0;
    return Math.sin(alpha() * Math.PI);
  };
  const energy = () => props.isEnergy();
  const hasOverlap = () => Boolean(activeLayers()?.overlap);
  const overlapVal = () => (hasOverlap() ? 1 : 0);
  const bend = () => (energy() ? 0.14 : 0.38);

  const backOpacity = () => {
    const base = (energy() ? 0.25 : 0.21) - overlapVal() * 0.09;
    return Math.max(0, base * alpha());
  };
  const frontOpacity = () => {
    const base = (energy() ? 0.21 : 0.18) * overlapVal();
    return Math.max(0, base * alpha());
  };

  const backSize = Math.round(h * 1.06);
  const frontSize = Math.round(h * 1.08);
  const span = Math.min(maxW, h * 2.1);

  const backRotDeg = () => (-0.17 - pulse() * bend()) * RAD_TO_DEG;
  const frontRotDeg = () => (0.2 + pulse() * bend()) * RAD_TO_DEG;

  const backTx = () => -pulse() * 0.08 * span;
  const backTy = () => -pulse() * 0.12 * h;
  const frontTx = () => -pulse() * 0.07 * span;
  const frontTy = () => pulse() * 0.05 * h;

  const backRight = () =>
    Math.round(span * (0.24 + overlapVal() * 0.14) - backSize * 0.5);
  const backTop = () => Math.round(h * 0.73 - backSize * 0.5);

  const frontRight = () => Math.round(span * 0.13 - frontSize * 0.5);
  const frontTop = () => Math.round(h * 0.69 - frontSize * 0.5);

  const backColorRole = (): ColorRole => {
    if (props.onSolid && props.backRoleOnSolid) return props.backRoleOnSolid;
    return hasOverlap() ? "primaryContainer" : props.role;
  };
  const frontColorRole = (): ColorRole => {
    if (props.onSolid && props.backRoleOnSolid) return props.backRoleOnSolid;
    return props.role;
  };

  return activeLayers() && alpha() > 0.005 ? (
    <View
      style={{
        position: "absolute",
        right: 0,
        top: 0,
        width: maxW,
        height: h,
        borderRadius: radius,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      <View
        style={{
          position: "absolute",
          right: backRight(),
          top: backTop(),
          opacity: backOpacity(),
          transform: [{ translateX: backTx() }, { translateY: backTy() }],
          pointerEvents: "none",
        }}
      >
        <Shape
          shape={activeLayers()!.back}
          size={backSize}
          rotation={backRotDeg()}
          containerColor={backColorRole()}
        />
      </View>
      {hasOverlap() ? (
        <View
          style={{
            position: "absolute",
            right: frontRight(),
            top: frontTop(),
            opacity: frontOpacity(),
            transform: [{ translateX: frontTx() }, { translateY: frontTy() }],
            pointerEvents: "none",
          }}
        >
          <Shape
            shape={activeLayers()!.front}
            size={frontSize}
            rotation={frontRotDeg()}
            containerColor={frontColorRole()}
          />
        </View>
      ) : null}
    </View>
  ) : null;
}
