/**
 * Atomic 1:1 port of `VenireNavigationMark` + `_LayerPaint` (`venire_navigation_layers.dart`).
 *
 * Unclipped Canvas centered over `size x size` layout box so back and front M3E silhouettes
 * never clip, animating `selection` (0..1) and `pulse = sin(t * PI)` across selection toggles.
 */

import { Canvas, cleanup, effect, signal, untracked, View } from "nsh";
import type { MaterialShape } from "nsh-m3";
import { traceMaterialShapeUnitPath } from "../chrome/navigation_dock_parity_part2";
import { resolveVenireMotionSpec, useVenireMotion } from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { colorLuminance, lerpColorCss, rgbaColor } from "./sidebar_theme";

export interface VenireNavigationLayersSpec {
  readonly back: MaterialShape;
  readonly front: MaterialShape;
  readonly overlap?: boolean;
  readonly randomOnSelect?: boolean;
}

export interface EnergyFamilyColors {
  readonly basePlane: string;
  readonly midColor: string;
  readonly topColor: string;
  readonly highlightColor: string;
}

function easeInOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function VenireNavigationMark(props: {
  layers: VenireNavigationLayersSpec;
  family: EnergyFamilyColors;
  familyName?: string;
  glyph: VenireGlyphName;
  selected: () => boolean;
  isDark: () => boolean;
  isCalm?: () => boolean;
  onPill?: boolean;
  reduceMotion?: () => boolean;
  size?: number;
}) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const size = props.size ?? 24;
  const bleed = 8;
  const canvasDim = size + bleed * 2;
  const onPill = Boolean(props.onPill);

  const selection = signal(props.selected() ? 1 : 0);
  let rafId = 0;
  const cancelRaf = () => {
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  cleanup(cancelRaf);

  const isReduced = () =>
    Boolean(props.reduceMotion?.()) || motion().systemReducedMotion || motion().isOff;

  effect(() => {
    const target = props.selected() ? 1 : 0;
    const m = motion();
    const spec = resolveVenireMotionSpec("navTab", m.tier, isReduced());
    cancelRaf();
    if (spec.isInstant || typeof requestAnimationFrame !== "function") {
      selection.set(target);
      return;
    }
    const from = untracked(selection);
    if (Math.abs(target - from) < 0.001) {
      selection.set(target);
      return;
    }
    const duration = Math.max(120, spec.durationMs);
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, (typeof now === "number" ? now : Date.now()) - start);
      const p = Math.min(1, elapsed / duration);
      selection.set(from + (target - from) * easeInOutCubic(p));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };
    rafId = requestAnimationFrame(tick);
  });

  const isEnergy = () => (props.isCalm ? !props.isCalm() : true);
  const pulse = () => (isReduced() ? 0 : Math.sin(selection() * Math.PI));

  const calmTone = () => {
    const c = theme().colors;
    const name = props.familyName ?? "blue";
    if (name === "blue" || name === "cyan") return c.primary;
    if (name === "red" || name === "violet") return c.tertiary;
    return c.secondary;
  };

  const frontColor = () => {
    const t = selection();
    const c = theme().colors;
    if (isEnergy()) {
      const rest = lerpColorCss(c.surfaceContainerHigh, props.family.midColor, 0.36);
      const active = onPill ? props.family.basePlane : props.family.topColor;
      return lerpColorCss(rest, active, t);
    }
    const tone = calmTone();
    const rest = lerpColorCss(c.surfaceContainerHigh, tone, 0.27);
    return lerpColorCss(rest, onPill ? c.surface : tone, t);
  };

  const inkColor = () => (colorLuminance(frontColor()) > 0.24 ? "#11131A" : "#FFFFFF");
  const frontDist = () => 0.135 + selection() * 0.018 - pulse() * 0.065;
  const glyphSize = () => Math.round(size * (0.68 + 0.035 * selection()));

  return (
    <View
      class="relative items-center justify-center"
      style={{ width: size, height: size }}
    >
      <Canvas
        class="absolute"
        style={{ left: -bleed, top: -bleed, width: canvasDim, height: canvasDim }}
        draw={(ctx: any, sz: { width: number; height: number }) => {
          const t = selection();
          const p = pulse();
          const energy = isEnergy();
          const c = theme().colors;
          const d = frontDist();
          const rearSize = 0.91 + t * 0.08 + p * (energy ? 0.04 : 0.14);
          const faceSize = 1.0 + t * 0.045 + p * 0.055;
          const backRot = -p * (energy ? 0.18 : 0.52) - (energy ? 0 : t * 0.15);
          const frontRot = p * (energy ? 0.1 : 0.32);
          const backColor = energy
            ? lerpColorCss(props.family.basePlane, props.family.midColor, onPill ? t * 0.45 : 0)
            : lerpColorCss(c.primaryContainer, c.tertiary, 0.55);
          const frontStr = frontColor();
          const jointColor = energy
            ? props.family.highlightColor
            : lerpColorCss(c.secondaryContainer, c.primary, 0.5);

          const posBack = () => {
            ctx.translate(-0.2 - p * 0.075, -0.18 + p * 0.08);
            ctx.rotate(backRot);
            ctx.scale(rearSize, rearSize);
            ctx.translate(-0.5, -0.5);
          };
          const posFront = () => {
            ctx.translate(d, d * 0.88);
            ctx.rotate(frontRot);
            ctx.scale(faceSize, faceSize);
            ctx.translate(-0.5, -0.5);
          };

          ctx.save();
          if (typeof ctx.clearRect === "function") {
            ctx.clearRect(0, 0, sz.width, sz.height);
          }
          ctx.translate(sz.width / 2, sz.height / 2);
          ctx.scale(size, size);

          // 1. Back silhouette
          ctx.save();
          posBack();
          traceMaterialShapeUnitPath(ctx, props.layers.back);
          ctx.fillStyle = rgbaColor(backColor, 0.62 + t * 0.38);
          ctx.fill();
          ctx.restore();

          // 2. Front silhouette
          ctx.save();
          posFront();
          traceMaterialShapeUnitPath(ctx, props.layers.front);
          ctx.fillStyle = frontStr;
          ctx.fill();
          ctx.restore();

          // 3. 1+1=3 intersection clipped to back silhouette (exact inverse transform)
          ctx.save();
          posBack();
          traceMaterialShapeUnitPath(ctx, props.layers.back);
          ctx.clip();
          ctx.translate(0.5, 0.5);
          ctx.scale(1 / rearSize, 1 / rearSize);
          ctx.rotate(-backRot);
          ctx.translate(0.2 + p * 0.075, 0.18 - p * 0.08);
          posFront();
          traceMaterialShapeUnitPath(ctx, props.layers.front);
          if (energy && typeof ctx.createRadialGradient === "function") {
            const gx = 0.12 + p * 0.3;
            const gy = 0.165;
            const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, 0.84);
            grad.addColorStop(0, lerpColorCss(jointColor, "#FFFFFF", 0.25 + p * 0.34));
            grad.addColorStop(0.5, lerpColorCss(jointColor, frontStr, 0.6));
            grad.addColorStop(1, frontStr);
            ctx.fillStyle = grad;
          } else {
            ctx.fillStyle = lerpColorCss(jointColor, frontStr, 0.42);
          }
          ctx.fill();
          ctx.restore();

          ctx.restore();
        }}
      />
      <View
        style={{
          pointerEvents: "none",
          transform: [
            { translateX: frontDist() * size },
            { translateY: frontDist() * size * 0.88 },
          ],
        }}
      >
        <VenireGlyph name={props.glyph} size={glyphSize()} color={inkColor} />
      </View>
    </View>
  );
}
