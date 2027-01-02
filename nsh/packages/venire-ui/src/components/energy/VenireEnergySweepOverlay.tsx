/**
 * Reusable directional sweep / progress edge / rounded-rect border orbit overlay
 * backed by `ENERGY_SWEEP_WGSL` via `VenireShaderSurface`, with static fallback.
 */

import { View, type JSX } from "nsh";
import {
  VENIRE_ENERGY_ACCENT_PALETTES,
  type VenireEnergyAccentFamily,
} from "../expressive/VenireEnergyDecorators";
import { VenireShaderSurface } from "../theme/VenireShaderSurface";
import { hexToRgba } from "./energy_math";
import { ENERGY_SWEEP_WGSL, hexToRgbaVec4 } from "./shaders";

export type VenireEnergySweepMode = "buttonSweep" | "progressEdge" | "borderOrbit";

export interface VenireEnergySweepOverlayProps {
  readonly mode?: VenireEnergySweepMode;
  /** Sweep progress `0..1` (button/bar) or orbit head phase. */
  readonly t?: number;
  /** Border orbit fill progress (`< 0` = indeterminate twin-head orbit). */
  readonly progress?: number;
  readonly family?: VenireEnergyAccentFamily;
  readonly alpha?: number;
  readonly borderRadius?: number;
  readonly active?: boolean;
  readonly renderScale?: number;
  readonly testID?: string;
}

function modeToUniform(mode: VenireEnergySweepMode): number {
  if (mode === "progressEdge") return 1;
  if (mode === "borderOrbit") return 2;
  return 0;
}

export function VenireEnergySweepOverlay(props: VenireEnergySweepOverlayProps): JSX.Element {
  const mode = () => props.mode ?? "buttonSweep";
  const active = () => props.active !== false;
  const family = () => VENIRE_ENERGY_ACCENT_PALETTES[props.family ?? "blue"];
  const alpha = () => Math.max(0, Math.min(1, props.alpha ?? 0.92));
  const radius = () => Math.max(0, props.borderRadius ?? 20);
  const t = () => props.t ?? 0;
  const progress = () => props.progress ?? -1;

  return (
    <VenireShaderSurface
      testID={props.testID}
      source={ENERGY_SWEEP_WGSL}
      enabled={active()}
      paused={true}
      renderScale={props.renderScale ?? 1}
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        pointerEvents: "none",
      }}
      uniforms={{
        t: t(),
        mode: modeToUniform(mode()),
        alpha: alpha(),
        radius: radius(),
        progress: progress(),
        core: hexToRgbaVec4(family().ignitionCore),
        edge: hexToRgbaVec4(family().ignitionEdge),
      }}
      fallback={() =>
        active() ? (
          <View
            accessibilityElementsHidden
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              borderRadius: radius(),
              borderWidth: mode() === "borderOrbit" ? 1.5 : 0,
              borderColor:
                mode() === "borderOrbit"
                  ? hexToRgba(family().ignitionEdge, alpha() * 0.6)
                  : "transparent",
              backgroundColor:
                mode() === "borderOrbit"
                  ? "transparent"
                  : hexToRgba(family().ignitionCore, alpha() * 0.14),
              pointerEvents: "none",
            }}
          />
        ) : null
      }
    />
  );
}
