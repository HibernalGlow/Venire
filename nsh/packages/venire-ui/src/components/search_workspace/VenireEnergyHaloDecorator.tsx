/**
 * Atomic 1:1 port of `VenireEnergyHaloDecorator` + `_FeatheredUnderGlowPainter`
 * (`flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`).
 *
 * Keeps the 3-stop atmospheric under-glow strictly below the search pill
 * (`depth = min(12, height * 0.25)`) using analytical 1D Gaussian convolution
 * (zero top-edge bleed), plus an optional loading `VenireEnergyHeaderHorizon(2.5)`.
 */

import { Canvas, createAnimatedValue, effect, View, type Child } from "nsh";
import { VenireEnergyHeaderHorizon } from "../chrome";
import {
  scaleRgbaAlpha,
  VENIRE_ENERGY_HALO_DARK,
  VENIRE_ENERGY_HALO_LIGHT,
} from "./search_tokens";

export interface VenireEnergyHaloDecoratorProps {
  readonly active?: () => boolean;
  readonly isLoading?: () => boolean;
  readonly isDark: () => boolean;
  readonly barHeight?: number;
  readonly children?: Child;
  /** Optional deterministic opacity override `0..1` for motion filmstrip capture. */
  readonly opacityOverride?: () => number;
}

/** Abramowitz & Stegun 7.1.26 approximation of erf(x). */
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

function gaussianBoxAlpha(dy: number, thickness: number, sigma: number): number {
  const half = thickness * 0.5;
  const inv = 1 / (sigma * Math.SQRT2);
  return 0.5 * (erfApprox((dy + half) * inv) - erfApprox((dy - half) * inv));
}

export function VenireEnergyHaloDecorator(
  props: VenireEnergyHaloDecoratorProps,
) {
  const barH = props.barHeight ?? 48;
  const bleedBottom = 18;
  const isActive = () =>
    (props.active ? props.active() : true) ||
    (props.isLoading ? props.isLoading() : false);

  const haloOpacity = createAnimatedValue(isActive() ? 1 : 0);

  effect(() => {
    if (props.opacityOverride) return;
    haloOpacity.timing(isActive() ? 1 : 0, {
      duration: 240,
      easing: [0.05, 0.7, 0.1, 1.0],
    });
  });

  const effectiveOpacity = () =>
    props.opacityOverride ? props.opacityOverride() : undefined;

  return (
    <View class="relative w-full">
      {/* Feathered 3-stop atmospheric under-glow (strictly below the pill) */}
      <View
        class="absolute left-0 right-0"
        style={{
          top: 0,
          height: barH + bleedBottom,
          opacity:
            effectiveOpacity() !== undefined ? effectiveOpacity() : haloOpacity,
        }}
      >
        <Canvas
          class="w-full h-full"
          draw={(cx, sz) => {
            const w = sz.width;
            if (w <= 0 || barH <= 0) return;

            const dark = props.isDark();
            const haloColors = dark
              ? VENIRE_ENERGY_HALO_DARK
              : VENIRE_ENERGY_HALO_LIGHT;
            const depth = Math.min(12.0, barH * 0.25);
            const r = barH * 0.5;
            const baseLeft = r * 0.55;
            const baseRight = w - r * 0.55;
            const baseWidth = Math.max(1, baseRight - baseLeft);
            const baseTop = barH - depth;
            const baseBottom = barH + depth * 0.24;
            const ribbonH = baseBottom - baseTop;
            const ribbonCenterY = (baseTop + baseBottom) * 0.5;

            const makeGrad = (alphaScale: number) => {
              const g = cx.createLinearGradient(baseLeft, 0, baseRight, 0);
              const total = haloColors.length + 2;
              g.addColorStop(0, scaleRgbaAlpha(haloColors[0], 0));
              for (let i = 0; i < haloColors.length; i++) {
                g.addColorStop(
                  (i + 1) / (total - 1),
                  scaleRgbaAlpha(haloColors[i], alphaScale),
                );
              }
              g.addColorStop(
                1,
                scaleRgbaAlpha(haloColors[haloColors.length - 1], 0),
              );
              return g;
            };

            const drawGaussianRibbon = (sigma: number, weight: number) => {
              const yStart = Math.max(
                0,
                Math.floor((ribbonCenterY - sigma * 2.6) * 2) / 2,
              );
              const yEnd = Math.min(
                barH + bleedBottom,
                Math.ceil((ribbonCenterY + sigma * 2.6) * 2) / 2,
              );
              for (let y = yStart; y < yEnd; y += 0.5) {
                const dy = y + 0.25 - ribbonCenterY;
                const a = gaussianBoxAlpha(dy, ribbonH, sigma) * weight;
                if (a < 0.005) continue;
                cx.fillStyle = makeGrad(a);
                cx.fillRect(baseLeft, y, baseWidth, 0.5);
              }
            };

            // Pass 1: Wide atmospheric blur (depth * 0.75)
            drawGaussianRibbon(depth * 0.75, 1.0);
            // Pass 2: Focused inner bloom in dark mode (depth * 0.28)
            if (dark) {
              drawGaussianRibbon(depth * 0.28, 0.85);
            }
          }}
        />
      </View>

      {/* Main Search Pill Content */}
      {props.children}

      {/* Optional Loading Horizon Strip along bottom edge */}
      {props.isLoading && props.isLoading() ? (
        <View
          class="absolute"
          style={{ left: 24, right: 24, bottom: -3 }}
        >
          <VenireEnergyHeaderHorizon
            height={2.5}
            active={() => true}
            isDark={props.isDark}
          />
        </View>
      ) : null}
    </View>
  );
}
