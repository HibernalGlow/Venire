/**
 * Atomic 1:1 port of `VenireEnergyOverlapBadge` + `_OverlapBadgePainter`
 * (`flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`).
 *
 * Implements the 4-layer geometric "1 + 1 = 3" translucent overlapping badge:
 * 0. Feathered bioluminescent ambient aura
 * 1. Per-family iconic back translucent plane (with red -12° rotation)
 * 2. 3-stop Hue-Shifted front gradient body
 * 3. Exact clipped Back ∩ Front radial ignition core ("1 + 1 = 3")
 * 4. Crisp top-left glass specular edge rim + aligned foreground vector glyph
 */

import { Canvas, signal, View } from "nsh";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import {
  drawChromeGlyph,
  hexToRgba,
  VENIRE_ENERGY_FAMILIES,
  type ChromeGlyphName,
  type VenireEnergyAccentFamily,
} from "./chrome_tokens";

export interface VenireEnergyOverlapBadgeProps {
  icon: ChromeGlyphName;
  family: VenireEnergyAccentFamily;
  size?: number;
  foregroundColor?: string;
  isDark: () => boolean;
  /** Optional explicit hover/ignition progress `0..1` for deterministic testing. */
  ignite?: () => number;
  /** Optional accessible label describing the badge meaning. */
  accessibilityLabel?: string;
  /** High-contrast mode: reinforces outer rim and inner optical contrast. */
  highContrast?: () => boolean;
  /** Keyboard focus ring state for accessible focus visibility. */
  focused?: () => boolean;
}

export function VenireEnergyOverlapBadge(
  props: VenireEnergyOverlapBadgeProps,
) {
  const size = props.size ?? 34;
  const resolveFg = () =>
    props.foregroundColor ??
    (props.isDark()
      ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface
      : VENIRE_EXPRESSIVE_SURFACES.light.onPrimary);
  const hovered = signal(false);

  const igniteValue = () =>
    props.ignite ? props.ignite() : hovered() ? 1.0 : 0.0;
  const isHighContrast = () => (props.highContrast ? props.highContrast() : false);
  const isFocused = () => (props.focused ? props.focused() : false);

  const bleed = 8;

  return (
    <View
      class="relative"
      accessibilityLabel={props.accessibilityLabel ?? `${props.family} 图标徽标`}
      style={{ width: size, height: size }}
    >
      <Canvas
        class="absolute"
        style={{
          left: -bleed,
          top: -bleed,
          width: size + bleed * 2,
          height: size + bleed * 2,
        }}
        draw={(cx, dim) => {
          const w = size;
          const h = size;
          if (dim.width <= 0 || dim.height <= 0) return;

          cx.save();
          cx.translate(bleed, bleed);

          const fam = VENIRE_ENERGY_FAMILIES[props.family];
          const dark = props.isDark();
          const ignite = Math.max(0, Math.min(1, igniteValue()));
          const shift = ignite * (w * 0.055);

          // Layer 0: Soft bioluminescent ambient aura (mirrors Flutter MaskFilter.blur(w * 0.20))
          const glowAlpha = (dark ? 0.34 : 0.22) + ignite * 0.14;
          const auraGrad = cx.createRadialGradient(
            w * 0.5,
            h * 0.52,
            w * 0.16,
            w * 0.5,
            h * 0.52,
            w * 0.68,
          );
          auraGrad.addColorStop(0, hexToRgba(fam.ambientGlow, glowAlpha * 0.72));
          auraGrad.addColorStop(
            0.55,
            hexToRgba(fam.ambientGlow, glowAlpha * 0.32),
          );
          auraGrad.addColorStop(1, hexToRgba(fam.ambientGlow, 0));
          cx.fillStyle = auraGrad;
          cx.fillRect(-bleed, -bleed, w + bleed * 2, h + bleed * 2);

          // Per-family Back + Front geometry (1:1 from _OverlapBadgePainter)
          let bx = 0;
          let by = 0;
          let bw = 0;
          let bh = 0;
          let br = 0;
          let backRotateRad = 0;
          let backPivotX = 0;
          let backPivotY = 0;

          let fx = 0;
          let fy = 0;
          let fw = 0;
          let fh = 0;
          let fr = 0;
          let igniteAlignX = 0;
          let igniteAlignY = 0;

          switch (props.family) {
            case "blue":
              bx = w * 0.14;
              by = h * 0.03 - shift;
              bw = w * 0.72;
              bh = h * 0.56;
              br = w * 0.24;
              fx = w * 0.08;
              fy = h * 0.15;
              fw = w * 0.84;
              fh = h * 0.8;
              fr = w * 0.26;
              igniteAlignX = 0.15;
              igniteAlignY = -0.85;
              break;
            case "red":
              bx = w * 0.05 - shift;
              by = h * 0.16 + shift * 0.5;
              bw = w * 0.74;
              bh = h * 0.74;
              br = w * 0.22;
              backRotateRad = ((-12 - ignite * 4) * Math.PI) / 180;
              backPivotX = w * 0.42;
              backPivotY = h * 0.54;
              fx = w * 0.15;
              fy = h * 0.08;
              fw = w * 0.8;
              fh = h * 0.8;
              fr = w * 0.25;
              igniteAlignX = -0.75;
              igniteAlignY = 0.75;
              break;
            case "yellow":
              bx = w * 0.26;
              by = h * 0.58 + shift * 0.6;
              bw = w * 0.48;
              bh = h * 0.38;
              br = w * 0.22;
              fx = w * 0.1;
              fy = h * 0.05;
              fw = w * 0.8;
              fh = h * 0.78;
              fr = w * 0.4;
              igniteAlignX = 0.0;
              igniteAlignY = 0.85;
              break;
            case "green":
              bx = w * 0.1;
              by = h * 0.06 - shift;
              bw = w * 0.8;
              bh = h * 0.56;
              br = w * 0.26;
              fx = w * 0.08;
              fy = h * 0.18;
              fw = w * 0.84;
              fh = h * 0.74;
              fr = w * 0.3;
              igniteAlignX = 0.35;
              igniteAlignY = -0.75;
              break;
            case "violet":
              bx = w * 0.04 - shift;
              by = h * 0.16;
              bw = w * 0.58;
              bh = h * 0.68;
              br = w * 0.22;
              fx = w * 0.2;
              fy = h * 0.08;
              fw = w * 0.74;
              fh = h * 0.84;
              fr = w * 0.26;
              igniteAlignX = -0.8;
              igniteAlignY = 0.0;
              break;
            case "cyan":
              bx = w * 0.36 + shift;
              by = h * 0.14;
              bw = w * 0.58;
              bh = h * 0.7;
              br = w * 0.24;
              fx = w * 0.06;
              fy = h * 0.08;
              fw = w * 0.74;
              fh = h * 0.84;
              fr = w * 0.26;
              igniteAlignX = 0.8;
              igniteAlignY = 0.0;
              break;
          }

          const traceBackPath = () => {
            cx.beginPath();
            cx.roundRect(bx, by, bw, bh, br);
          };

          // Layer 1: Back translucent plane
          cx.save();
          if (backRotateRad !== 0) {
            cx.translate(backPivotX, backPivotY);
            cx.rotate(backRotateRad);
            cx.translate(-backPivotX, -backPivotY);
          }
          traceBackPath();
          cx.fillStyle = fam.basePlane;
          cx.fill();
          cx.restore();

          // Layer 2: Rich 3-stop Hue-Shifted front body
          const frontGrad = cx.createLinearGradient(fx, fy, fx + fw, fy + fh);
          frontGrad.addColorStop(0.0, fam.topColor);
          frontGrad.addColorStop(0.58, fam.midColor);
          frontGrad.addColorStop(1.0, fam.highlightColor);
          cx.beginPath();
          cx.roundRect(fx, fy, fw, fh, fr);
          cx.fillStyle = frontGrad;
          cx.fill();

          // Layer 3: Exact clipped geometric intersection (Back ∩ Front) -> "1 + 1 = 3" ignition!
          cx.save();
          if (backRotateRad !== 0) {
            cx.translate(backPivotX, backPivotY);
            cx.rotate(backRotateRad);
            cx.translate(-backPivotX, -backPivotY);
            traceBackPath();
            cx.clip();
            cx.translate(backPivotX, backPivotY);
            cx.rotate(-backRotateRad);
            cx.translate(-backPivotX, -backPivotY);
          } else {
            traceBackPath();
            cx.clip();
          }
          cx.save();
          cx.beginPath();
          cx.roundRect(fx, fy, fw, fh, fr);
          cx.clip();

          // Flutter RadialGradient alignment (-1..1) mapped onto frontRect
          const icx = fx + fw * (0.5 + igniteAlignX * 0.5);
          const icy = fy + fh * (0.5 + igniteAlignY * 0.5);
          const ir = Math.min(fw, fh) * (1.05 + ignite * 0.28);
          const igniteGrad = cx.createRadialGradient(icx, icy, 0, icx, icy, ir);
          igniteGrad.addColorStop(0.0, fam.ignitionCore);
          igniteGrad.addColorStop(
            Math.min(0.88, 0.58 + ignite * 0.12),
            fam.ignitionEdge,
          );
          igniteGrad.addColorStop(1.0, hexToRgba(fam.midColor, 0));
          cx.fillStyle = igniteGrad;
          cx.beginPath();
          cx.roundRect(fx, fy, fw, fh, fr);
          cx.fill();
          cx.restore();
          cx.restore();

          // Layer 4: Crisp top-left glass specular edge rim (boosted in high-contrast mode)
          const hc = isHighContrast();
          const rimBase = VENIRE_EXPRESSIVE_SURFACES.light.onPrimary;
          const rimGrad = cx.createLinearGradient(fx, fy, fx + fw, fy + fh);
          rimGrad.addColorStop(0.0, hexToRgba(rimBase, hc ? 0.92 : 0.42));
          rimGrad.addColorStop(1.0, hexToRgba(rimBase, hc ? 0.48 : 0.04));
          cx.beginPath();
          cx.roundRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1, Math.max(0, fr - 0.5));
          cx.strokeStyle = rimGrad;
          cx.lineWidth = hc ? 1.5 : 0.9;
          cx.stroke();

          // Optional accessible keyboard focus ring
          if (isFocused()) {
            cx.beginPath();
            cx.roundRect(-2.5, -2.5, w + 5, h + 5, w * 0.34);
            cx.strokeStyle = dark
              ? hexToRgba(VENIRE_EXPRESSIVE_SURFACES.dark.onSurface, 0.94)
              : hexToRgba(fam.topColor, 0.95);
            cx.lineWidth = 2.0;
            cx.stroke();
          }

          // Foreground vector glyph with per-family optical alignment (matches Flutter Align)
          const gx = w * (0.5 + fam.iconAlignX * 0.26);
          const gy = h * (0.5 + fam.iconAlignY * 0.26);
          drawChromeGlyph(cx, props.icon, gx, gy, w * 0.48, resolveFg(), hc);
          cx.restore();
        }}
      />
    </View>
  );
}
