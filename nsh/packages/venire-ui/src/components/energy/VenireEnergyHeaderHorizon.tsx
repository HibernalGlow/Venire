/**
 * Atomic 1:1 port of `VenireEnergyHeaderHorizon` + `_LuminousHorizonPainter`
 * (`flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`).
 */

import { Canvas, createAnimatedValue, effect, View } from "nsh";
import {
  resolveVenireMotionSpec,
  useVenireMotion,
} from "../expressive/expressive_motion";
import {
  gaussianBoxAlpha,
  hexToRgba,
  VENIRE_ENERGY_SPECTRUM,
} from "./energy_math";

export interface VenireEnergyHeaderHorizonProps {
  /** Core ribbon thickness in points (default `3.0`, Ptilo Discover uses `2.5`). */
  height?: number;
  /** Whether the luminous horizon is active (fades in/out via Venire motion spec). */
  active?: () => boolean;
  /** Dark/Light Energy appearance. */
  isDark: () => boolean;
  /** Optional spectrum override (defaults to canonical 6-stop Energy spectrum). */
  spectrumColors?: readonly string[];
  /** Optional explicit width class override (defaults to `w-full`). */
  class?: string;
  /** Optional accessibility label (defaults to decorative empty string). */
  accessibilityLabel?: string;
  /** High-contrast mode: strengthens core ribbon visibility in both appearances. */
  highContrast?: () => boolean;
}

export function VenireEnergyHeaderHorizon(
  props: VenireEnergyHeaderHorizonProps,
) {
  const thickness = props.height ?? 3.0;
  const totalHeight = thickness + 6.0;
  const bleed = 14;
  const spectrum = props.spectrumColors ?? VENIRE_ENERGY_SPECTRUM;
  const isActive = () => (props.active ? props.active() : true);
  const motion = useVenireMotion();
  const opacity = createAnimatedValue(isActive() ? 1 : 0);

  effect(() => {
    const target = isActive() ? 1 : 0;
    const scope = motion();
    const spec = resolveVenireMotionSpec(
      "contentState",
      scope.tier,
      scope.systemReducedMotion,
    );
    if (spec.isInstant || spec.durationMs <= 0) {
      opacity.set(target);
      return;
    }
    if (!spec.enableSpatialTransform) {
      opacity.timing(target, {
        duration: spec.durationMs,
        easing: "easeOut",
      });
      return;
    }
    opacity.timing(target, {
      duration: spec.durationMs,
      easing: [0.05, 0.7, 0.1, 1.0],
    });
  });

  return (
    <View
      class={`relative ${props.class ?? "w-full"}`}
      role={props.accessibilityLabel ? undefined : "none"}
      accessibilityLabel={props.accessibilityLabel ?? ""}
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
          const hc = props.highContrast ? props.highContrast() : false;
          const baseAlpha = hc ? 1.0 : dark ? 0.92 : 0.72;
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

          const rowStart = Math.max(0, Math.floor((centerY - sigma * 3) * 2) / 2);
          const rowEnd = Math.min(h, Math.ceil((centerY + sigma * 3) * 2) / 2);
          for (let y = rowStart; y < rowEnd; y += 0.5) {
            const dy = y + 0.25 - centerY;
            const g = gaussianBoxAlpha(dy, thickness, sigma);
            if (g < 0.004) continue;
            cx.fillStyle = makeSpectrumGradient(g);
            cx.fillRect(0, y, w, 0.5);
          }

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
