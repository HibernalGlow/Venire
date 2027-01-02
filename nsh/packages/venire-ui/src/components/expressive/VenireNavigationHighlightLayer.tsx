/**
 * 1:1 port of Flutter `VenireNavigationHighlight` + `VenireNavigationSelection`
 * (`flutter/packages/venire_design_system/lib/src/navigation/venire_navigation_highlight.dart`).
 *
 * Uses a clipped `<Canvas>` calling `traceMaterialShapeUnitPath` so Energy family hex tints,
 * `lerp(tint, #FFFFFF, 0.26)` rear tints, `onSolid` white face tints, and non-square
 * aspect-stretched silhouettes (`span * 0.62 x h * 1.06`, `span * 0.54 x h * 1.08`) match Flutter 1:1.
 */

import { Canvas, cleanup, computed, effect, signal, untracked, View } from "nsh";
import type { ColorRole } from "nsh-m3";
import { materialShapePath } from "../icons/M3EShapes";
import type { VenireNavigationLayersSpec } from "../sidebar/VenireNavigationMark";
import { lerpColorCss, rgbaColor } from "../sidebar/sidebar_theme";
import { resolveVenireMotionSpec, useVenireMotion } from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";

const FALLBACK_WHITE = "#FFFFFF";

export interface VenireNavigationHighlightLayerProps {
  readonly layers: () => VenireNavigationLayersSpec | undefined;
  readonly selected: () => boolean;
  readonly isEnergy: () => boolean;
  /** Preferred exact hex tint (e.g. `accentFamily.midColor`, `colors.primary`, `pill.coreColor`, `colors.tertiaryContainer`). */
  readonly tintHex?: () => string;
  /** Fallback M3 color role used only when `tintHex` is omitted. */
  readonly role?: ColorRole;
  readonly backRoleOnSolid?: ColorRole;
  readonly onSolid?: boolean;
  readonly height: number;
  /** Optional width cap; omit on variable-width dock pills so the canvas fills the pill (`left: 0, right: 0`). */
  readonly maxWidth?: number;
  readonly borderRadius?: number;
  /** Optional external animation controls so sliding dock pills drive synchronized highlight frames. */
  readonly strengthOverride?: () => number;
  readonly pulseOverride?: () => number;
  readonly progressOverride?: () => number;
}

export interface NavigationSilhouetteSpec {
  readonly color: string;
  readonly opacity: number;
  readonly tx: number;
  readonly ty: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotation: number;
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

/** Trace a rounded rectangle clip path with fallback when `ctx.roundRect` is unavailable. */
export function traceRoundedRectClip(
  ctx: any,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Exact Flutter `VenireNavigationHighlight.paintIn` math exposed for headless unit verification. */
export function computeNavigationHighlightGeometry(params: {
  readonly width: number;
  readonly height: number;
  readonly energy: boolean;
  readonly onSolid: boolean;
  readonly tint: string;
  readonly overlap: number;
  readonly strength: number;
  readonly pulse: number;
}): {
  readonly span: number;
  readonly back: NavigationSilhouetteSpec;
  readonly front: NavigationSilhouetteSpec | null;
} {
  const w = params.width;
  const h = params.height;
  const span = Math.min(w, h * 2.1);
  const bend = params.energy ? 0.14 : 0.38;
  const overlap = Math.max(0, Math.min(1, params.overlap));
  const alpha = Math.max(0, Math.min(1, params.strength));
  const rearTint = params.onSolid ? params.tint : lerpColorCss(params.tint, FALLBACK_WHITE, 0.26);
  const faceTint = params.onSolid ? (params.energy ? FALLBACK_WHITE : params.tint) : params.tint;

  return {
    span,
    back: {
      color: lerpColorCss(faceTint, rearTint, overlap),
      opacity: ((params.energy ? 0.25 : 0.21) - overlap * 0.09) * alpha,
      tx: w - span * (0.24 + overlap * 0.14 + params.pulse * 0.08),
      ty: h * (0.73 - params.pulse * 0.12),
      scaleX: span * 0.62,
      scaleY: h * 1.06,
      rotation: -0.17 - params.pulse * bend,
    },
    front:
      overlap > 0
        ? {
            color: faceTint,
            opacity: (params.energy ? 0.21 : 0.18) * overlap * alpha,
            tx: w - span * (0.13 + params.pulse * 0.07),
            ty: h * (0.69 + params.pulse * 0.05),
            scaleX: span * 0.54,
            scaleY: h * 1.08,
            rotation: 0.2 + params.pulse * bend,
          }
        : null,
  };
}

function resolveRoleHex(role: ColorRole | undefined, colors: Record<string, string>): string {
  if (!role) return colors.primary ?? FALLBACK_WHITE;
  return colors[role] ?? colors.primary ?? FALLBACK_WHITE;
}

export function VenireNavigationHighlightLayer(props: VenireNavigationHighlightLayerProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const h = props.height;
  const radius = props.borderRadius ?? 999;

  const layers = computed(() => props.layers());
  const strength = signal(props.selected() ? 1 : 0);
  const overlapProgress = signal(layers()?.overlap ? 1 : 0);
  let prevOverlap = layers()?.overlap ? 1 : 0;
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
    const nextLayers = layers();
    const targetStrength = sel ? 1 : 0;
    const targetOverlap = nextLayers?.overlap ? 1 : 0;
    const m = motion();
    const spec = resolveVenireMotionSpec("navTab", m.tier, m.systemReducedMotion);

    if (props.strengthOverride) {
      cancelRaf();
      overlapProgress.set(targetOverlap);
      prevOverlap = targetOverlap;
      return;
    }

    cancelRaf();
    if (spec.isInstant || typeof requestAnimationFrame !== "function") {
      strength.set(targetStrength);
      overlapProgress.set(targetOverlap);
      prevOverlap = targetOverlap;
      return;
    }

    const fromStrength = untracked(strength);
    const fromOverlap = untracked(overlapProgress);
    if (
      Math.abs(targetStrength - fromStrength) < 0.001 &&
      Math.abs(targetOverlap - fromOverlap) < 0.001
    ) {
      strength.set(targetStrength);
      overlapProgress.set(targetOverlap);
      prevOverlap = targetOverlap;
      return;
    }

    const duration = Math.max(120, spec.durationMs);
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, (typeof now === "number" ? now : Date.now()) - start);
      const p = Math.min(1, elapsed / duration);
      const eased = easeOutCubic(p);
      strength.set(fromStrength + (targetStrength - fromStrength) * eased);
      overlapProgress.set(fromOverlap + (targetOverlap - fromOverlap) * eased);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevOverlap = targetOverlap;
        rafId = 0;
      }
    };
    rafId = requestAnimationFrame(tick);
  });

  const effectiveStrength = () =>
    Math.max(0, Math.min(1, props.strengthOverride ? props.strengthOverride() : strength()));
  const effectivePulse = () => {
    const m = motion();
    if (m.systemReducedMotion || m.isOff || m.tier === "reduced") return 0;
    if (props.pulseOverride) return props.pulseOverride();
    return Math.sin(effectiveStrength() * Math.PI);
  };
  const effectiveOverlap = () => {
    if (props.progressOverride) {
      const target = layers()?.overlap ? 1 : 0;
      return prevOverlap + (target - prevOverlap) * Math.max(0, Math.min(1, props.progressOverride()));
    }
    return overlapProgress();
  };
  const resolvedTint = () => {
    if (props.tintHex) return props.tintHex();
    const colors = theme().colors as unknown as Record<string, string>;
    const role = props.onSolid && props.backRoleOnSolid ? props.backRoleOnSolid : props.role;
    return resolveRoleHex(role, colors);
  };

  // Component bodies run once. Keep the visibility binding alive even for
  // initially inactive rows, and release the canvas after the outgoing fade.
  return (
    <If when={effectiveStrength() > 0.005 && !!layers()}>
      <View
        testID="navigation-highlight"
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          ...(props.maxWidth !== undefined ? { width: props.maxWidth } : { left: 0 }),
          height: h,
          borderRadius: radius,
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        <Canvas
          class="w-full h-full"
          draw={(ctx: any, sz: { width: number; height: number }) => {
            const lyr = layers();
            if (!lyr || sz.width <= 0 || sz.height <= 0) return;
            const geom = computeNavigationHighlightGeometry({
              width: sz.width,
              height: sz.height,
              energy: props.isEnergy(),
              onSolid: Boolean(props.onSolid),
              tint: resolvedTint(),
              overlap: effectiveOverlap(),
              strength: effectiveStrength(),
              pulse: effectivePulse(),
            });

            const drawSilhouette = (
              shape: VenireNavigationLayersSpec["back"],
              s: NavigationSilhouetteSpec,
            ) => {
              if (s.opacity <= 0.002) return;
              ctx.save();
              ctx.translate(s.tx, s.ty);
              ctx.rotate(s.rotation);
              ctx.scale(s.scaleX, s.scaleY);
              ctx.translate(-0.5, -0.5);
              ctx.fillStyle = rgbaColor(s.color, s.opacity);
              ctx.fill(materialShapePath(shape));
              ctx.restore();
            };

            ctx.save();
            if (typeof ctx.clearRect === "function") {
              ctx.clearRect(0, 0, sz.width, sz.height);
            }
            traceRoundedRectClip(ctx, 0, 0, sz.width, sz.height, radius);
            ctx.clip();
            drawSilhouette(lyr.back, geom.back);
            if (geom.front) {
              drawSilhouette(lyr.front, geom.front);
            }
            ctx.restore();
          }}
        />
      </View>
    </If>
  );
}
