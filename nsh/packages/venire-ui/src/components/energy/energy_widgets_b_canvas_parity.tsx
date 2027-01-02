/**
 * Energy widget group B canvas-backed 1:1 parity primitives (split to stay <= 580 lines):
 * - `energy_thinking_morph.dart` (`VenireEnergyThinkingMorph`)
 * - `energy_region_scan.dart` (`VenireEnergyRegionScan`)
 * - `energy_voice_beacon.dart` (`VenireEnergyVoiceBeacon`)
 */

import { Canvas, Text, View, type JSX } from "nsh";
import { VENIRE_ENERGY_HUE_PAIRS, VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import {
  VENIRE_ENERGY_ACCENT_PALETTES,
  type VenireEnergyAccentFamily,
} from "../expressive/VenireEnergyDecorators";
import { VenireShaderSurface } from "../theme/VenireShaderSurface";
import { hexToRgba, lerpColorHex } from "./energy_math";
import { RADIAL_VOICE_BEACON_WGSL, THINKING_MORPH_WGSL } from "./shaders";

export type VenireEnergyState =
  | "idle"
  | "listening"
  | "thinking"
  | "generating"
  | "completed"
  | "error";

export type VenireEnergyScene =
  | "spectrumShiftRibbon"
  | "concentratedBlueHorizon"
  | "radialVoiceBeacon"
  | "borealisNavyDome"
  | "thinkingMorphPolygons"
  | "recededRest";

export const ENERGY_TOKENS = {
  blueBase: VENIRE_ENERGY_HUE_PAIRS.blue.core,
  blueHighlight: "#A6B2FF",
  blueCyanShift: VENIRE_ENERGY_HUE_PAIRS.blue.shifted,
  redBase: VENIRE_ENERGY_HUE_PAIRS.red.core,
  redHighlight: VENIRE_ENERGY_HUE_PAIRS.red.shifted,
  yellowBase: VENIRE_ENERGY_HUE_PAIRS.yellow.core,
  yellowHighlight: VENIRE_ENERGY_HUE_PAIRS.yellow.shifted,
  greenBase: VENIRE_ENERGY_HUE_PAIRS.green.core,
  greenHighlight: VENIRE_ENERGY_HUE_PAIRS.green.shifted,
  darkBorder: "#26292E",
  lightBorder: "#DFE2E8",
  darkCanvas: "#000000",
  darkSurfaceLow: "#0D0E10",
  darkOnSurface: "#F2F3F5",
  darkOnSurfaceVariant: "#9A9EA6",
  lightSurfaceLow: "#F7F8FA",
  lightOnSurface: "#131518",
  lightOnSurfaceVariant: "#5B606B",
} as const;

export function resolveEnergyColors(isDark: boolean) {
  const m3 = isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  return {
    bg: isDark ? ENERGY_TOKENS.darkCanvas : m3.canvas,
    surfaceLow: isDark ? ENERGY_TOKENS.darkSurfaceLow : ENERGY_TOKENS.lightSurfaceLow,
    surfaceContainer: m3.surfaceContainer,
    onSurface: isDark ? ENERGY_TOKENS.darkOnSurface : ENERGY_TOKENS.lightOnSurface,
    onSurfaceVariant: isDark ? ENERGY_TOKENS.darkOnSurfaceVariant : ENERGY_TOKENS.lightOnSurfaceVariant,
    border: isDark ? ENERGY_TOKENS.darkBorder : ENERGY_TOKENS.lightBorder,
    primary: ENERGY_TOKENS.blueBase,
    accentPrimary: m3.primary,
  };
}

function isEnergyActiveState(state: VenireEnergyState): boolean {
  return state === "listening" || state === "thinking" || state === "generating";
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

// 1. energy_thinking_morph.dart — VenireEnergyThinkingMorph

const THINKING_PALETTES: readonly (readonly [string, string])[] = [
  ["#FF6D42", "#FFA582"],
  ["#7BE84B", "#C5F45E"],
  ["#8C7DFF", "#FF7A42"],
  ["#22D48A", "#54EEAE"],
  ["#9C7EFF", "#FF884A"],
  ["#2BE082", "#56A4FF"],
];

function radiusForThinkingShape(idx: number, theta: number): number {
  switch (idx % 6) {
    case 0:
      return 0.84 + 0.16 * Math.cos(2 * (theta - Math.PI / 2));
    case 1:
      return 0.88 + 0.09 * Math.cos(5 * (theta + Math.PI / 10));
    case 2:
      return 0.64 + 0.36 * Math.pow(Math.abs(Math.cos(2 * theta)), 1.6);
    case 3:
      return 0.80 + 0.19 * Math.cos(8 * theta);
    case 4:
      return 0.78 + 0.22 * Math.cos(2 * (theta - Math.PI / 3));
    default:
      return 0.82 + 0.17 * Math.cos(3 * (theta - Math.PI / 6));
  }
}

export interface VenireEnergyThinkingMorphProps {
  readonly size?: number;
  readonly state?: VenireEnergyState;
  readonly animate?: boolean;
  readonly phase?: number;
  readonly testID?: string;
}

export function VenireEnergyThinkingMorph(props: VenireEnergyThinkingMorphProps): JSX.Element {
  const size = props.size ?? 56;
  const state = props.state ?? "thinking";
  const receded = state === "idle" || state === "completed";
  const phaseVal = ((props.phase ?? 2.0) % 6 + 6) % 6;

  return (
    <View
      testID={props.testID}
      accessibilityLabel={receded ? "思考变形指示器（已退场）" : "思考变形指示器"}
      style={{ width: size, height: size, opacity: receded ? 0 : 1 }}
    >
      <VenireShaderSurface
        source={THINKING_MORPH_WGSL}
        paused={receded || props.animate === false}
        frameRate={60}
        class="w-full h-full"
        uniforms={{
          intensity: 0.9,
          recede: receded ? 1 : 0,
          time_offset: phaseVal,
          transparent_bg: 1,
        }}
        fallback={() => (
          <Canvas
            class="w-full h-full"
            draw={(ctx, dim) => {
              const w = dim.width;
              const h = dim.height;
              if (w <= 0 || h <= 0) return;

              const i0 = Math.floor(phaseVal) % 6;
              const i1 = (i0 + 1) % 6;
              const t = easeInOutCubic(phaseVal - Math.floor(phaseVal));
              const cx = w * 0.5;
              const cy = h * 0.5;
              const maxR = Math.min(w, h) * 0.46;
              const steps = 96;

              ctx.beginPath();
              for (let s = 0; s <= steps; s++) {
                const theta = (s / steps) * Math.PI * 2;
                const r0 = radiusForThinkingShape(i0, theta);
                const r1 = radiusForThinkingShape(i1, theta);
                const r = (r0 + (r1 - r0) * t) * maxR;
                const px = cx + Math.cos(theta) * r;
                const py = cy + Math.sin(theta) * r;
                if (s === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();

              const c0 = lerpColorHex(THINKING_PALETTES[i0][0], THINKING_PALETTES[i1][0], t);
              const c1 = lerpColorHex(THINKING_PALETTES[i0][1], THINKING_PALETTES[i1][1], t);
              const grad = ctx.createLinearGradient(0, 0, w, h);
              grad.addColorStop(0, c0);
              grad.addColorStop(1, c1);
              ctx.fillStyle = grad;
              ctx.fill();
            }}
          />
        )}
      />
    </View>
  );
}

// 2. energy_region_scan.dart — VenireEnergyRegionScan

export interface VenireEnergyRegionScanProps {
  readonly children: JSX.Element;
  readonly state?: VenireEnergyState;
  readonly animate?: boolean;
  readonly progress?: number;
  readonly borderRadius?: number;
  readonly isDark?: boolean;
  readonly testID?: string;
}

export function VenireEnergyRegionScan(props: VenireEnergyRegionScanProps): JSX.Element {
  const state = props.state ?? "thinking";
  const scanning = isEnergyActiveState(state);
  const pos = Math.max(0, Math.min(1, props.progress ?? 0.42));
  const radius = props.borderRadius ?? 20;
  const primary = ENERGY_TOKENS.blueBase;
  const highlight = ENERGY_TOKENS.blueHighlight;
  const cyan = ENERGY_TOKENS.greenHighlight;

  return (
    <View
      testID={props.testID}
      style={{ position: "relative", borderRadius: radius, overflow: "hidden" }}
    >
      {props.children}
      <View
        accessibilityElementsHidden
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          opacity: scanning ? 1 : 0,
        }}
      >
        <Canvas
          class="w-full h-full"
          draw={(ctx, dim) => {
            const w = dim.width;
            const h = dim.height;
            if (w <= 0 || h <= 0) return;

            const scanY = h * (0.12 + pos * 0.76);
            const tailH = h * 0.28;
            const tailGrad = ctx.createLinearGradient(0, scanY - tailH, 0, scanY);
            tailGrad.addColorStop(0, "rgba(0,0,0,0)");
            tailGrad.addColorStop(0.62, hexToRgba(primary, 0.14));
            tailGrad.addColorStop(1, hexToRgba(cyan, 0.36));
            ctx.fillStyle = tailGrad;
            ctx.fillRect(0, scanY - tailH, w, tailH);

            const bladeGrad = ctx.createLinearGradient(0, 0, w, 0);
            bladeGrad.addColorStop(0, "rgba(0,0,0,0)");
            bladeGrad.addColorStop(0.2, primary);
            bladeGrad.addColorStop(0.5, "#FFFFFF");
            bladeGrad.addColorStop(0.8, cyan);
            bladeGrad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = bladeGrad;
            ctx.fillRect(0, scanY - 1.5, w, 3);

            const lineGrad = ctx.createLinearGradient(w * 0.06, 0, w * 0.94, 0);
            lineGrad.addColorStop(0, "rgba(0,0,0,0)");
            lineGrad.addColorStop(0.3, highlight);
            lineGrad.addColorStop(0.5, "#FFFFFF");
            lineGrad.addColorStop(0.7, cyan);
            lineGrad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.strokeStyle = lineGrad;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(w * 0.06, scanY);
            ctx.lineTo(w * 0.94, scanY);
            ctx.stroke();

            const pad = 12;
            const arm = 18;
            const r = 10;
            const bGrad = ctx.createLinearGradient(0, 0, w, h);
            bGrad.addColorStop(0, primary);
            bGrad.addColorStop(0.5, highlight);
            bGrad.addColorStop(1, cyan);
            ctx.strokeStyle = bGrad;
            ctx.lineWidth = 2.4;
            ctx.lineCap = "round";

            ctx.beginPath();
            ctx.moveTo(pad, pad + arm);
            ctx.lineTo(pad, pad + r);
            ctx.quadraticCurveTo(pad, pad, pad + r, pad);
            ctx.lineTo(pad + arm, pad);
            ctx.moveTo(w - pad - arm, pad);
            ctx.lineTo(w - pad - r, pad);
            ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + r);
            ctx.lineTo(w - pad, pad + arm);
            ctx.moveTo(pad, h - pad - arm);
            ctx.lineTo(pad, h - pad - r);
            ctx.quadraticCurveTo(pad, h - pad, pad + r, h - pad);
            ctx.lineTo(pad + arm, h - pad);
            ctx.moveTo(w - pad - arm, h - pad);
            ctx.lineTo(w - pad - r, h - pad);
            ctx.quadraticCurveTo(w - pad, h - pad, w - pad, h - pad - r);
            ctx.lineTo(w - pad, h - pad - arm);
            ctx.stroke();
          }}
        />
      </View>
    </View>
  );
}

// 3. energy_voice_beacon.dart — VenireEnergyVoiceBeacon

export interface VenireEnergyVoiceBeaconProps {
  readonly state?: VenireEnergyState;
  readonly height?: number;
  readonly animate?: boolean;
  readonly phase?: number;
  readonly label?: string;
  readonly family?: VenireEnergyAccentFamily;
  readonly isDark?: boolean;
  readonly testID?: string;
}

export function VenireEnergyVoiceBeacon(props: VenireEnergyVoiceBeaconProps): JSX.Element {
  const state = props.state ?? "listening";
  const isActive = isEnergyActiveState(state);
  const height = props.height ?? 96;
  const isDark = props.isDark !== false;
  const phase = props.phase ?? 0.35;
  const familyKey: VenireEnergyAccentFamily = props.family ?? "blue";
  const fam = VENIRE_ENERGY_ACCENT_PALETTES[familyKey];
  const colors = resolveEnergyColors(isDark);

  const isCanonicalBlue = familyKey === "blue";
  const leadLeft = fam.topColor;
  const leadCenter = isCanonicalBlue ? ENERGY_TOKENS.blueHighlight : fam.highlightColor;
  const prismShift = isCanonicalBlue ? "#FFB8E4" : fam.ignitionCore;
  const tailRight = isCanonicalBlue ? ENERGY_TOKENS.blueCyanShift : fam.midColor;

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label ?? "径向语音弧信标"}
      style={{
        position: "relative",
        height,
        width: "100%",
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: isDark ? "#070910" : colors.surfaceLow,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View
        accessibilityElementsHidden
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          opacity: isActive ? 1 : 0,
        }}
      >
        <VenireShaderSurface
          source={RADIAL_VOICE_BEACON_WGSL}
          paused={!isActive || props.animate === false}
          frameRate={60}
          class="w-full h-full"
          uniforms={{
            intensity: 0.95,
            recede: isActive ? 0 : 1,
            time_offset: phase,
            alpha_mode: 1,
          }}
          fallback={() => (
            <Canvas
              class="w-full h-full"
              draw={(ctx, dim) => {
                const w = dim.width;
                const h = dim.height;
                if (w <= 0 || h <= 0) return;

                const pulse = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
                const cx = w * 0.5;
                const cy = h * 1.18;

                const domeRadius = Math.max(w * 0.52, h * 0.85) * (1 + pulse * 0.08);
                const domeGrad = ctx.createRadialGradient(cx, h * 0.96, 4, cx, h * 0.96, domeRadius);
                domeGrad.addColorStop(0, hexToRgba(prismShift, isDark ? 0.42 : 0.36));
                domeGrad.addColorStop(0.34, hexToRgba(leadCenter, isDark ? 0.34 : 0.28));
                domeGrad.addColorStop(0.64, hexToRgba(leadLeft, isDark ? 0.22 : 0.16));
                domeGrad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = domeGrad;
                ctx.fillRect(0, 0, w, h);

                for (let i = 0; i < 3; i++) {
                  const r = h * (0.64 + i * 0.22 + pulse * 0.06);
                  const alpha = Math.max(0.18, Math.min(0.95, 0.86 - i * 0.24));
                  const arcGrad = ctx.createLinearGradient(0, 0, w, 0);
                  arcGrad.addColorStop(0, "rgba(0,0,0,0)");
                  arcGrad.addColorStop(0.18, hexToRgba(leadLeft, alpha));
                  arcGrad.addColorStop(0.38, hexToRgba(leadCenter, alpha));
                  arcGrad.addColorStop(0.54, hexToRgba(isDark ? "#FFFFFF" : prismShift, alpha));
                  arcGrad.addColorStop(0.78, hexToRgba(tailRight, alpha));
                  arcGrad.addColorStop(1, "rgba(0,0,0,0)");

                  ctx.strokeStyle = arcGrad;
                  ctx.lineWidth = i === 0 ? 3.0 : Math.max(1.2, 2.1 - i * 0.4);
                  ctx.beginPath();
                  ctx.arc(cx, cy, r, Math.PI * 1.14, Math.PI * 1.86);
                  ctx.stroke();
                }

                const crestGrad = ctx.createLinearGradient(0, 0, w, 0);
                crestGrad.addColorStop(0, "rgba(0,0,0,0)");
                crestGrad.addColorStop(0.2, leadLeft);
                crestGrad.addColorStop(0.42, leadCenter);
                crestGrad.addColorStop(0.56, isDark ? "#FFFFFF" : prismShift);
                crestGrad.addColorStop(0.78, tailRight);
                crestGrad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.strokeStyle = crestGrad;
                ctx.lineWidth = 2.1;
                ctx.beginPath();
                ctx.moveTo(w * 0.08, h - 2);
                ctx.quadraticCurveTo(cx, h * (0.58 - pulse * 0.06), w * 0.92, h - 2);
                ctx.stroke();
              }}
            />
          )}
        />
      </View>
      {props.label ? (
        <View style={{ position: "absolute", left: 18, top: 14, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              backgroundColor: isActive ? fam.midColor : colors.onSurfaceVariant,
            }}
          />
          <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.onSurface }}>
            {props.label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
