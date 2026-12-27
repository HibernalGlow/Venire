/**
 * Atomic 1:1 port of `VenireEnergyHeaderHorizon` + `_LuminousHorizonPainter`
 * (`flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`).
 *
 * Renders the transparent-edge luminous sharp-leading-edge horizon strip with
 * exact analytical 1D Gaussian convolution (matching Flutter's
 * `MaskFilter.blur(BlurStyle.normal, 5.0 / 4.0)`) + crisp inner spectrum core
 * using NSH 2D `<Canvas>`.
 */

import { Canvas, createAnimatedValue, effect, View } from "nsh";
import { hexToRgba, VENIRE_ENERGY_SPECTRUM } from "./chrome_tokens";

export interface VenireEnergyHeaderHorizonProps {
  /** Core ribbon thickness in points (default `3.0`, Ptilo Discover uses `2.5`). */
  height?: number;
  /** Whether the luminous horizon is active (fades in/out over 240ms recede curve). */
  active?: () => boolean;
  /** Dark/Light Energy appearance. */
  isDark: () => boolean;
  /** Optional spectrum override (defaults to canonical 6-stop Energy spectrum). */
  spectrumColors?: readonly string[];
  /** Optional explicit width class override (defaults to `w-full`). */
  class?: string;
}

/** Abramowitz & Stegun 7.1.26 approximation of erf(x), max error < 1.5e-7. */
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t -
      0.284496736) *
      t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

/** Exact 1D Gaussian blur of a box of height `thickness` at offset `dy` from center. */
function gaussianBoxAlpha(dy: number, thickness: number, sigma: number): number {
  const half = thickness * 0.5;
  const inv = 1 / (sigma * Math.SQRT2);
  return 0.5 * (erfApprox((dy + half) * inv) - erfApprox((dy - half) * inv));
}

export function VenireEnergyHeaderHorizon(
  props: VenireEnergyHeaderHorizonProps,
) {
  const thickness = props.height ?? 3.0;
  const totalHeight = thickness + 6.0;
  const bleed = 14;
  const spectrum = props.spectrumColors ?? VENIRE_ENERGY_SPECTRUM;
  const isActive = () => (props.active ? props.active() : true);
  const opacity = createAnimatedValue(isActive() ? 1 : 0);

  effect(() => {
    const target = isActive() ? 1 : 0;
    opacity.timing(target, {
      duration: 240,
      easing: [0.05, 0.7, 0.1, 1.0],
    });
  });

  return (
    <View
      class={`relative ${props.class ?? "w-full"}`}
      style={{ height: totalHeight, opacity }}
    >
      <Canvas
        class="absolute left-0 right-0"
        style={{ top: -bleed, height: totalHeight + bleed * 2 }}
        draw={(cx, size) => {
          const w = size.width;
          const h = size.height;
          if (w <= 0 || h <= 0) return;

          const dark = props.isDark();
          const baseAlpha = dark ? 0.92 : 0.72;
          // Skia MaskFilter.blur(normal, sigma) effective blur sigma
          const sigma = (dark ? 5.0 : 4.0) * 1.12;
          const stopsCount = spectrum.length + 2;
          const centerY = h * 0.5;

          const makeSpectrumGradient = (alphaScale: number) => {
            const grad = cx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, hexToRgba(spectrum[0], 0));
            for (let i = 0; i < spectrum.length; i++) {
              const offset = (i + 1) / (stopsCount - 1);
              grad.addColorStop(
                offset,
                hexToRgba(spectrum[i], Math.min(1, baseAlpha * alphaScale)),
              );
            }
            grad.addColorStop(
              1,
              hexToRgba(spectrum[spectrum.length - 1], 0),
            );
            return grad;
          };

          // 1. Exact analytical 1D Gaussian-convolved outer glow (0.5px steps for Retina smoothness)
          const rowStart = Math.max(0, Math.floor((centerY - sigma * 3) * 2) / 2);
          const rowEnd = Math.min(h, Math.ceil((centerY + sigma * 3) * 2) / 2);
          for (let y = rowStart; y < rowEnd; y += 0.5) {
            const dy = y + 0.25 - centerY;
            const g = gaussianBoxAlpha(dy, thickness, sigma);
            if (g < 0.004) continue;
            cx.fillStyle = makeSpectrumGradient(g);
            cx.fillRect(0, y, w, 0.5);
          }

          // 2. Sharp leading-edge inner core ribbon (thickness * 0.55)
          const coreH = thickness * 0.55;
          const coreY = centerY - coreH * 0.5;
          cx.fillStyle = makeSpectrumGradient(dark ? 1.0 : 1.32);
          cx.beginPath();
          cx.roundRect(0, coreY, w, coreH, thickness);
          cx.fill();
        }}
      />
    </View>
  );
}
