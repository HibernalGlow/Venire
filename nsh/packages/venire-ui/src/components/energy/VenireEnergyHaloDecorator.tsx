/**
 * Atomic 1:1 port of `VenireEnergyHaloDecorator` + `_FeatheredUnderGlowPainter`
 * (`flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`).
 *
 * Lives in the shared `energy/` layer alongside `VenireEnergyHeaderHorizon`
 * so `search_workspace/` never depends on `chrome/`.
 */

import { Canvas, createAnimatedValue, effect, View } from "nsh";
import {
  resolveVenireMotionSpec,
  useVenireMotion,
} from "../expressive/expressive_motion";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import {
  gaussianBoxAlpha,
  scaleRgbaAlpha,
  VENIRE_ENERGY_HALO_DARK,
  VENIRE_ENERGY_HALO_LIGHT,
} from "./energy_math";
import { VenireEnergyHeaderHorizon } from "./VenireEnergyHeaderHorizon";

export interface VenireEnergyHaloDecoratorProps {
  readonly active?: () => boolean;
  readonly isLoading?: () => boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly barHeight?: number;
  readonly children?: any;
  /** Optional deterministic opacity override `0..1` for motion filmstrip capture. */
  readonly opacityOverride?: () => number;
}

export function VenireEnergyHaloDecorator(
  props: VenireEnergyHaloDecoratorProps,
) {
  const barH = props.barHeight ?? 48;
  const bleedBottom = 18;
  const isEnergy = () => (props.themeMode ? props.themeMode() === "energy" : true);
  const isActive = () =>
    isEnergy() &&
    ((props.active ? props.active() : true) ||
      (props.isLoading ? props.isLoading() : false));

  const motion = useVenireMotion();
  const haloOpacity = createAnimatedValue(isActive() ? 1 : 0);

  effect(() => {
    if (props.opacityOverride) return;
    const target = isActive() ? 1 : 0;
    const scope = motion();
    const spec = resolveVenireMotionSpec(
      "contentState",
      scope.tier,
      scope.systemReducedMotion,
    );
    if (spec.isInstant) {
      haloOpacity.set(target);
      return;
    }
    if (!spec.enableSpatialTransform) {
      haloOpacity.timing(target, {
        duration: spec.durationMs,
        easing: "easeOut",
      });
      return;
    }
    haloOpacity.spring(target, {
      stiffness: spec.spring.stiffness,
      damping: spec.spring.damping,
      mass: spec.spring.mass,
    });
  });

  const effectiveOpacity = () =>
    !isEnergy()
      ? 0
      : props.opacityOverride
        ? props.opacityOverride()
        : undefined;

  return (
    <View class="relative w-full" style={{ minWidth: 0 }}>
      {/* Feathered 3-stop atmospheric under-glow (strictly below the pill, Energy mode only) */}
      {isEnergy() ? (
        <View
          class="absolute left-0 right-0"
          role="none"
          accessibilityLabel=""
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

              drawGaussianRibbon(depth * 0.75, 1.0);
              if (dark) {
                drawGaussianRibbon(depth * 0.28, 0.85);
              }
            }}
          />
        </View>
      ) : null}

      {props.children}

      {/* Optional Loading Horizon Strip along bottom edge (Energy mode only) */}
      {isEnergy() && props.isLoading && props.isLoading() ? (
        <View
          class="absolute"
          style={{ left: 24, right: 24, bottom: -3, minWidth: 0 }}
        >
          <VenireEnergyHeaderHorizon
            height={2.5}
            active={() => true}
            isDark={props.isDark}
            accessibilityLabel="正在加载"
          />
        </View>
      ) : null}
    </View>
  );
}
