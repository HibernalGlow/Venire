/**
 * EnergyUI decorators, 1+1=3 translucent overlapping icon badges, feathered
 * under-glow halos, luminous header horizon strip, and interactive overlap lab.
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_overlap_lab.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_tokens.dart`
 *
 * Reuses `VENIRE_ENERGY_HUE_PAIRS` from `../../tokens/venire_theme` and
 * `nsh-m3@0.3.3` `<Shape>`, `<Badge>`, and `<Icon>` primitives.
 */

import { Canvas, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Icon, Shape, type MaterialShape } from "nsh-m3";
import { VENIRE_ENERGY_HUE_PAIRS } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "./expressive_theme";

/**
 * 6 single-hue Energy accent families: 4 official Google AI Era primaries
 * (`blue`, `red`, `yellow`, `green`) + 2 harmonious auxiliaries (`violet`, `cyan`).
 */
export type VenireEnergyAccentFamily =
  | "blue"
  | "red"
  | "yellow"
  | "green"
  | "violet"
  | "cyan";

export const VENIRE_ENERGY_ACCENT_FAMILIES: readonly VenireEnergyAccentFamily[] = [
  "blue",
  "red",
  "yellow",
  "green",
  "violet",
  "cyan",
] as const;

export interface VenireEnergyAccentPalette {
  readonly basePlane: string;
  readonly topColor: string;
  readonly midColor: string;
  readonly highlightColor: string;
  readonly pillStartColor: string;
  readonly pillEndColor: string;
  readonly onPillForeground: string;
  readonly pillForegroundShadowColor: string;
  readonly ignitionCore: string;
  readonly ignitionEdge: string;
  readonly ambientGlow: string;
  readonly m3Shape: MaterialShape;
  readonly glyphOffsetX: number;
  readonly glyphOffsetY: number;
}

/**
 * Exact Hue-Shifting & 1+1=3 palettes derived from `energy_decorators.dart`
 * anchored to `VENIRE_ENERGY_HUE_PAIRS` for the 4 core primaries.
 */
export const VENIRE_ENERGY_ACCENT_PALETTES: Record<
  VenireEnergyAccentFamily,
  VenireEnergyAccentPalette
> = {
  blue: {
    basePlane: "#B5DCFF",
    topColor: "#006AFF",
    midColor: VENIRE_ENERGY_HUE_PAIRS.blue.core,
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.blue.soft,
    pillStartColor: "#006AFF",
    pillEndColor: VENIRE_ENERGY_HUE_PAIRS.blue.shifted,
    onPillForeground: "#FFFFFF",
    pillForegroundShadowColor: "rgba(0,0,0,0.16)",
    ignitionCore: "#DCE2FF",
    ignitionEdge: "#8F9CFF",
    ambientGlow: "#2D82FF",
    m3Shape: "cookie4Sided",
    glyphOffsetX: 0,
    glyphOffsetY: 0.06,
  },
  red: {
    basePlane: "#FFB8D8",
    topColor: "#FF1F3A",
    midColor: VENIRE_ENERGY_HUE_PAIRS.red.core,
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.red.shifted,
    pillStartColor: "#FF1F3A",
    pillEndColor: "#FF68A8",
    onPillForeground: "#FFFFFF",
    pillForegroundShadowColor: "rgba(0,0,0,0.16)",
    ignitionCore: "#FFB8E4",
    ignitionEdge: "#FF59A6",
    ambientGlow: "#FF3868",
    m3Shape: "clover4Leaf",
    glyphOffsetX: 0.04,
    glyphOffsetY: 0.01,
  },
  yellow: {
    basePlane: "#FF9800",
    topColor: "#FFA800",
    midColor: VENIRE_ENERGY_HUE_PAIRS.yellow.core,
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.yellow.shifted,
    pillStartColor: "#F58A00",
    pillEndColor: "#FF6E9C",
    onPillForeground: "#FFFFFF",
    pillForegroundShadowColor: "rgba(138,62,0,0.30)",
    ignitionCore: "#FFE8FA",
    ignitionEdge: "#FFA9E8",
    ambientGlow: "#FFB800",
    m3Shape: "sunny",
    glyphOffsetX: 0,
    glyphOffsetY: -0.03,
  },
  green: {
    basePlane: "#00D676",
    topColor: "#00AD44",
    midColor: VENIRE_ENERGY_HUE_PAIRS.green.core,
    highlightColor: VENIRE_ENERGY_HUE_PAIRS.green.shifted,
    pillStartColor: "#00AD44",
    pillEndColor: "#42E6D6",
    onPillForeground: "#FFFFFF",
    pillForegroundShadowColor: "rgba(0,0,0,0.16)",
    ignitionCore: "#B8FCFF",
    ignitionEdge: "#4BE4FF",
    ambientGlow: "#00C86B",
    m3Shape: "cookie6Sided",
    glyphOffsetX: 0,
    glyphOffsetY: 0.04,
  },
  violet: {
    basePlane: "#C5CEFF",
    topColor: "#5A5BFF",
    midColor: "#7B82FF",
    highlightColor: "#AAB8FF",
    pillStartColor: "#5A5BFF",
    pillEndColor: "#AAB8FF",
    onPillForeground: "#FFFFFF",
    pillForegroundShadowColor: "rgba(0,0,0,0.16)",
    ignitionCore: "#E6EAFF",
    ignitionEdge: "#99A6FF",
    ambientGlow: "#6E74FF",
    m3Shape: "gem",
    glyphOffsetX: 0.07,
    glyphOffsetY: 0,
  },
  cyan: {
    basePlane: "#B3F4FF",
    topColor: "#009CEB",
    midColor: "#2CC8FF",
    highlightColor: "#7AF2FF",
    pillStartColor: "#008AD8",
    pillEndColor: "#1EC8E8",
    onPillForeground: "#FFFFFF",
    pillForegroundShadowColor: "rgba(0,0,0,0.16)",
    ignitionCore: "#D8FBFF",
    ignitionEdge: "#56E4FF",
    ambientGlow: "#10B8FF",
    m3Shape: "softBurst",
    glyphOffsetX: -0.05,
    glyphOffsetY: 0.01,
  },
};

/** Default halo & spectrum color stops sampled from `venire_energy_tokens.dart`. */
export const VENIRE_ENERGY_HALO_COLORS = {
  light: ["#BBD6FF", "#D4C6FF", "#F7C5E8", "#C9F5C4", "#BCE3FF"] as const,
  dark: [
    VENIRE_ENERGY_HUE_PAIRS.blue.core,
    VENIRE_ENERGY_HUE_PAIRS.blue.shifted,
    VENIRE_ENERGY_HUE_PAIRS.red.shifted,
    VENIRE_ENERGY_HUE_PAIRS.green.shifted,
  ] as const,
} as const;

export const VENIRE_ENERGY_SPECTRUM_COLORS: readonly string[] = [
  VENIRE_ENERGY_HUE_PAIRS.blue.core,
  VENIRE_ENERGY_HUE_PAIRS.blue.shifted,
  VENIRE_ENERGY_HUE_PAIRS.red.shifted,
  VENIRE_ENERGY_HUE_PAIRS.yellow.core,
  VENIRE_ENERGY_HUE_PAIRS.green.shifted,
] as const;

/** Exact 4-pair 1+1=3 sandbox palettes from `venire_energy_tokens.dart`. */
export interface VenireEnergyOverlapPairSpec {
  readonly id: "red" | "blue" | "yellow" | "green";
  readonly label: string;
  readonly squareColor: string;
  readonly circleColor: string;
  readonly coreColor: string;
  readonly edgeColor: string;
  readonly defaultOffsetX: number;
  readonly defaultOffsetY: number;
}

export const VENIRE_ENERGY_OVERLAP_PAIRS: readonly VenireEnergyOverlapPairSpec[] = [
  {
    id: "red",
    label: "红 ∩ 粉",
    squareColor: "#FFDFF0",
    circleColor: "#FF293B",
    coreColor: "#FF86C4",
    edgeColor: "#FF438E",
    defaultOffsetX: 0.54,
    defaultOffsetY: 0.62,
  },
  {
    id: "blue",
    label: "蓝 ∩ 天青",
    squareColor: "#BFE6FF",
    circleColor: "#007BFF",
    coreColor: "#B5B0FF",
    edgeColor: "#7B8EFF",
    defaultOffsetX: 0.54,
    defaultOffsetY: 0.62,
  },
  {
    id: "yellow",
    label: "黄 ∩ 琥珀",
    squareColor: "#FFE600",
    circleColor: "#FFA800",
    coreColor: "#FFD4F4",
    edgeColor: "#FF9CE0",
    defaultOffsetX: 0.54,
    defaultOffsetY: 0.62,
  },
  {
    id: "green",
    label: "绿 ∩ 薄荷",
    squareColor: "#B3F4BA",
    circleColor: "#00B24A",
    coreColor: "#8CF4FF",
    edgeColor: "#3AD4FF",
    defaultOffsetX: 0.54,
    defaultOffsetY: 0.62,
  },
] as const;

/** Deterministically maps any tab/navigation index to one of the 6 Energy families. */
export function energyAccentFamilyForIndex(index: number): VenireEnergyAccentFamily {
  const n = VENIRE_ENERGY_ACCENT_FAMILIES.length;
  const i = ((index % n) + n) % n;
  return VENIRE_ENERGY_ACCENT_FAMILIES[i];
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return [128, 128, 128];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHexRgb(a);
  const [br, bg, bb] = parseHexRgb(b);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  const h = (v: number) => v.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(bl)}`;
}

/**
 * Restrained resting-state hue hint for unselected icons (mirrors Dart
 * `VenireEnergyAccentFamily.restingTint`).
 */
export function energyRestingTint(
  neutralHex: string,
  family: VenireEnergyAccentFamily,
  isDark: boolean,
): string {
  const palette = VENIRE_ENERGY_ACCENT_PALETTES[family];
  const weight = isDark ? 0.54 : 0.48;
  const target = isDark ? palette.midColor : palette.topColor;
  return lerpHex(neutralHex, target, weight);
}

function traceRoundedRect(
  ctx: any,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const cr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, cr);
  } else {
    ctx.moveTo(x + cr, y);
    ctx.lineTo(x + w - cr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
    ctx.lineTo(x + w, y + h - cr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
    ctx.lineTo(x + cr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
    ctx.lineTo(x, y + cr);
    ctx.quadraticCurveTo(x, y, x + cr, y);
    ctx.closePath();
  }
}

interface LayerRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly r: number;
  readonly rotateDeg?: number;
}

function getFamilyGeometry(
  family: VenireEnergyAccentFamily,
  w: number,
  h: number,
  ignite: number,
): {
  readonly back: LayerRect;
  readonly front: LayerRect;
  readonly igniteX: number;
  readonly igniteY: number;
} {
  const shift = ignite * (w * 0.055);
  switch (family) {
    case "blue":
      return {
        back: { x: w * 0.14, y: h * 0.03 - shift, w: w * 0.72, h: h * 0.56, r: w * 0.24 },
        front: { x: w * 0.08, y: h * 0.15, w: w * 0.84, h: h * 0.80, r: w * 0.26 },
        igniteX: w * 0.56,
        igniteY: h * 0.21,
      };
    case "red":
      return {
        back: {
          x: w * 0.05 - shift,
          y: h * 0.16 + shift * 0.5,
          w: w * 0.74,
          h: h * 0.74,
          r: w * 0.22,
          rotateDeg: -12 - ignite * 4,
        },
        front: { x: w * 0.15, y: h * 0.08, w: w * 0.80, h: h * 0.80, r: w * 0.25 },
        igniteX: w * 0.25,
        igniteY: h * 0.78,
      };
    case "yellow":
      return {
        back: { x: w * 0.26, y: h * 0.58 + shift * 0.6, w: w * 0.48, h: h * 0.38, r: w * 0.22 },
        front: { x: w * 0.10, y: h * 0.05, w: w * 0.80, h: h * 0.78, r: w * 0.40 },
        igniteX: w * 0.50,
        igniteY: h * 0.77,
      };
    case "green":
      return {
        back: { x: w * 0.10, y: h * 0.06 - shift, w: w * 0.80, h: h * 0.56, r: w * 0.26 },
        front: { x: w * 0.08, y: h * 0.18, w: w * 0.84, h: h * 0.74, r: w * 0.30 },
        igniteX: w * 0.65,
        igniteY: h * 0.27,
      };
    case "violet":
      return {
        back: { x: w * 0.04 - shift, y: h * 0.16, w: w * 0.58, h: h * 0.68, r: w * 0.22 },
        front: { x: w * 0.20, y: h * 0.08, w: w * 0.74, h: h * 0.84, r: w * 0.26 },
        igniteX: w * 0.27,
        igniteY: h * 0.50,
      };
    case "cyan":
      return {
        back: { x: w * 0.36 + shift, y: h * 0.14, w: w * 0.58, h: h * 0.70, r: w * 0.24 },
        front: { x: w * 0.06, y: h * 0.08, w: w * 0.74, h: h * 0.84, r: w * 0.26 },
        igniteX: w * 0.80,
        igniteY: h * 0.50,
      };
  }
}

export interface VenireEnergyOverlapBadgeProps {
  /** Accent family (defaults to `"blue"`). */
  readonly family?: VenireEnergyAccentFamily;
  /** Outer badge square size in logical pixels (defaults to `34`). */
  readonly size?: number;
  /** Dark surface mode for stronger bioluminescent ambient glow. */
  readonly isDark?: boolean;
  /** Active/ignited state (shifts layers apart & brightens 1+1=3 intersection). */
  readonly ignited?: boolean;
  /** Optional SVG string rendered via `nsh-m3` `<Icon>` at center. */
  readonly iconSource?: string;
  /** Foreground color for centered icon/children (defaults to `#FFFFFF`). */
  readonly foregroundColor?: string;
  /** Optional custom centered element (overrides `iconSource`). */
  readonly children?: JSX.Element;
  /** Optional numeric badge count anchored via `nsh-m3` `<Badge>`. */
  readonly badgeCount?: number | null;
  /** Optional text label badge anchored via `nsh-m3` `<Badge>`. */
  readonly badgeLabel?: string | null;
  /** Optional subtle `nsh-m3` `<Shape>` halo ring behind the overlap planes. */
  readonly showShapeBackdrop?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

/**
 * Geometric "1 + 1 = 3" translucent overlapping icon badge modeled after
 * `VenireEnergyOverlapBadge` in `energy_decorators.dart`.
 */
export function VenireEnergyOverlapBadge(props: VenireEnergyOverlapBadgeProps) {
  const pressed = signal(false);
  const family = () => props.family ?? "blue";
  const palette = () => VENIRE_ENERGY_ACCENT_PALETTES[family()];
  const size = () => props.size ?? 34;
  const isDark = () => Boolean(props.isDark);
  const ignite = () => (props.ignited || pressed() ? 1 : 0);

  const drawBadge = (ctx: any, sz: { width: number; height: number }) => {
    const w = sz.width;
    const h = sz.height;
    if (w <= 0 || h <= 0) return;

    const pal = palette();
    const ig = ignite();
    const geom = getFamilyGeometry(family(), w, h, ig);

    // Layer 0: Subtle bioluminescent ambient aura
    const auraRadius = w * (0.56 + ig * 0.08);
    const auraGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.52,
      w * 0.12,
      w * 0.5,
      h * 0.52,
      auraRadius,
    );
    auraGrad.addColorStop(
      0,
      hexAlpha(pal.ambientGlow, (isDark() ? 0.34 : 0.22) + ig * 0.14),
    );
    auraGrad.addColorStop(1, hexAlpha(pal.ambientGlow, 0));
    ctx.fillStyle = auraGrad;
    ctx.fillRect(0, 0, w, h);

    // Helper to trace back path (supports angled red card)
    const traceBack = () => {
      ctx.save();
      if (geom.back.rotateDeg) {
        ctx.translate(w * 0.42, h * 0.54);
        ctx.rotate((geom.back.rotateDeg * Math.PI) / 180);
        ctx.translate(-w * 0.42, -h * 0.54);
      }
      traceRoundedRect(ctx, geom.back.x, geom.back.y, geom.back.w, geom.back.h, geom.back.r);
      ctx.restore();
    };

    // Layer 1: Back translucent plane
    traceBack();
    ctx.fillStyle = pal.basePlane;
    ctx.fill();

    // Layer 2: Rich 3-stop Hue-Shifted front body
    const frontGrad = ctx.createLinearGradient(
      geom.front.x,
      geom.front.y,
      geom.front.x + geom.front.w,
      geom.front.y + geom.front.h,
    );
    frontGrad.addColorStop(0, pal.topColor);
    frontGrad.addColorStop(0.58, pal.midColor);
    frontGrad.addColorStop(1, pal.highlightColor);
    traceRoundedRect(
      ctx,
      geom.front.x,
      geom.front.y,
      geom.front.w,
      geom.front.h,
      geom.front.r,
    );
    ctx.fillStyle = frontGrad;
    ctx.fill();

    // Layer 3: Clipped geometric intersection (Back ∩ Front) -> 1+1=3 ignition
    ctx.save();
    traceBack();
    ctx.clip();
    traceRoundedRect(
      ctx,
      geom.front.x,
      geom.front.y,
      geom.front.w,
      geom.front.h,
      geom.front.r,
    );
    ctx.clip();

    const igniteRadius = Math.max(geom.front.w, geom.front.h) * (0.68 + ig * 0.16);
    const igniteGrad = ctx.createRadialGradient(
      geom.igniteX,
      geom.igniteY,
      0,
      geom.igniteX,
      geom.igniteY,
      igniteRadius,
    );
    igniteGrad.addColorStop(0, pal.ignitionCore);
    igniteGrad.addColorStop(Math.min(0.88, 0.58 + ig * 0.12), pal.ignitionEdge);
    igniteGrad.addColorStop(1, hexAlpha(pal.midColor, 0));
    ctx.fillStyle = igniteGrad;
    ctx.fillRect(geom.front.x - 2, geom.front.y - 2, geom.front.w + 4, geom.front.h + 4);
    ctx.restore();

    // Layer 4: Crisp top-left glass specular edge rim
    const rimGrad = ctx.createLinearGradient(
      geom.front.x,
      geom.front.y,
      geom.front.x + geom.front.w,
      geom.front.y + geom.front.h,
    );
    rimGrad.addColorStop(0, "rgba(255,255,255,0.42)");
    rimGrad.addColorStop(1, "rgba(255,255,255,0.04)");
    traceRoundedRect(
      ctx,
      geom.front.x + 0.5,
      geom.front.y + 0.5,
      geom.front.w - 1,
      geom.front.h - 1,
      Math.max(0, geom.front.r - 0.5),
    );
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  };

  const badgeCore = (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      onPress={
        props.onPress
          ? () => {
              pressed.set(true);
              props.onPress?.();
              pressed.set(false);
            }
          : undefined
      }
      style={{
        width: size(),
        height: size(),
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {props.showShapeBackdrop ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            opacity: 0.22,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Shape
            shape={palette().m3Shape}
            size={size()}
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
        </View>
      ) : null}

      <Canvas class="absolute inset-0" draw={drawBadge} />

      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          transform: [
            { translateX: palette().glyphOffsetX * size() },
            { translateY: palette().glyphOffsetY * size() },
          ],
        }}
      >
        {props.children ? (
          props.children
        ) : props.iconSource ? (
          <Icon
            source={props.iconSource}
            size={Math.round(size() * 0.48)}
            color={props.foregroundColor ?? "#FFFFFF"}
          />
        ) : null}
      </View>
    </View>
  );

  if (props.badgeCount != null || props.badgeLabel != null) {
    return (
      <Badge
        count={props.badgeCount ?? undefined}
        label={props.badgeLabel ?? undefined}
        containerColor="error"
        contentColor="onError"
      >
        {badgeCore}
      </Badge>
    );
  }

  return badgeCore;
}

export interface VenireEnergyHeaderHorizonProps {
  readonly isDark?: boolean;
  readonly thickness?: number;
  readonly active?: boolean;
  readonly spectrumColors?: readonly string[];
  readonly testID?: string;
}

/**
 * Transparent-edge luminous sharp-leading-edge horizon strip matching
 * `VenireEnergyHeaderHorizon` in `energy_decorators.dart`.
 */
export function VenireEnergyHeaderHorizon(props: VenireEnergyHeaderHorizonProps) {
  const thickness = () => props.thickness ?? 3;
  const active = () => props.active !== false;
  const isDark = () => Boolean(props.isDark);
  const colors = () => props.spectrumColors ?? VENIRE_ENERGY_SPECTRUM_COLORS;

  const drawHorizon = (ctx: any, sz: { width: number; height: number }) => {
    const w = sz.width;
    const h = sz.height;
    if (w <= 0 || h <= 0 || !active()) return;

    const t = thickness();
    const stops = colors();
    const alpha = isDark() ? 0.92 : 0.72;

    const buildGrad = (peakAlpha: number) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, hexAlpha(stops[0] ?? "#3186FF", 0));
      const count = stops.length;
      for (let i = 0; i < count; i++) {
        const pos = 0.08 + (i / Math.max(1, count - 1)) * 0.84;
        grad.addColorStop(pos, hexAlpha(stops[i], peakAlpha));
      }
      grad.addColorStop(1, hexAlpha(stops[count - 1] ?? "#6CD4FF", 0));
      return grad;
    };

    // Soft outer atmospheric bloom band
    const glowH = t + 4;
    traceRoundedRect(ctx, 0, (h - glowH) * 0.5, w, glowH, glowH * 0.5);
    ctx.fillStyle = buildGrad(alpha * 0.34);
    ctx.fill();

    // Sharp inner luminous core
    const coreH = Math.max(1.2, t * 0.55);
    traceRoundedRect(ctx, 0, (h - coreH) * 0.5, w, coreH, coreH * 0.5);
    ctx.fillStyle = buildGrad(alpha);
    ctx.fill();
  };

  return (
    <View
      testID={props.testID}
      style={{
        height: thickness() + 6,
        width: "100%",
        opacity: active() ? 1 : 0,
      }}
    >
      <Canvas class="w-full h-full" draw={drawHorizon} />
    </View>
  );
}

export interface VenireEnergyHaloDecoratorProps {
  readonly children: JSX.Element;
  readonly isDark?: boolean;
  readonly active?: boolean;
  readonly isLoading?: boolean;
  readonly haloColors?: readonly string[];
  readonly borderRadius?: number;
  readonly testID?: string;
}

/**
 * Feathered under-glow decorator for pill search bars & active AI touchpoints,
 * matching `VenireEnergyHaloDecorator` in `energy_decorators.dart`.
 */
export function VenireEnergyHaloDecorator(props: VenireEnergyHaloDecoratorProps) {
  const isDark = () => Boolean(props.isDark);
  const active = () => props.active !== false;
  const isLoading = () => Boolean(props.isLoading);
  const visible = () => active() || isLoading();
  const colors = () =>
    props.haloColors ??
    (isDark() ? VENIRE_ENERGY_HALO_COLORS.dark : VENIRE_ENERGY_HALO_COLORS.light);

  const drawHalo = (ctx: any, sz: { width: number; height: number }) => {
    const w = sz.width;
    const h = sz.height;
    if (w <= 0 || h <= 0 || !visible()) return;

    const depth = Math.min(12, h * 0.25);
    const padX = Math.min(w * 0.14, (props.borderRadius ?? 24) * 0.55);
    const stops = colors();
    const peakAlpha = isDark() ? 0.56 : 0.68;

    const grad = ctx.createLinearGradient(padX, 0, w - padX, 0);
    grad.addColorStop(0, hexAlpha(stops[0] ?? "#BBD6FF", 0));
    const count = stops.length;
    for (let i = 0; i < count; i++) {
      const pos = 0.1 + (i / Math.max(1, count - 1)) * 0.8;
      grad.addColorStop(pos, hexAlpha(stops[i], peakAlpha));
    }
    grad.addColorStop(1, hexAlpha(stops[count - 1] ?? "#BCE3FF", 0));

    // Feathered bottom ribbon (kept below input so it doesn't bleed upward)
    traceRoundedRect(
      ctx,
      padX,
      h - depth * 0.85,
      Math.max(0, w - padX * 2),
      depth * 1.1,
      depth * 0.55,
    );
    ctx.fillStyle = grad;
    ctx.fill();
  };

  return (
    <View
      testID={props.testID}
      style={{
        position: "relative",
        overflow: "visible",
      }}
    >
      <Canvas
        class="absolute inset-0"
        style={{ opacity: visible() ? 1 : 0 }}
        draw={drawHalo}
      />
      {props.children}
      {isLoading() ? (
        <View
          style={{
            position: "absolute",
            left: 24,
            right: 24,
            bottom: 0,
          }}
        >
          <VenireEnergyHeaderHorizon isDark={isDark()} thickness={2.5} active />
        </View>
      ) : null}
    </View>
  );
}

export interface VenireEnergyOverlapLabProps {
  readonly height?: number;
  readonly isDark?: boolean;
  readonly testID?: string;
}

/**
 * Interactive 4-pair "1 + 1 = 3" translucent geometry sandbox modeled after
 * `VenireEnergyOverlapLab` in `energy_overlap_lab.dart`.
 *
 * Uses `nsh-m3` `<Shape>` / `<Badge>` labels and tap-to-cycle intersection
 * offsets so it works consistently across headless and desktop NSH runtimes.
 */
export function VenireEnergyOverlapLab(props: VenireEnergyOverlapLabProps) {
  const height = () => props.height ?? 210;
  const isDark = () => Boolean(props.isDark);
  const shiftStep = signal(0);
  let isStepping = false;

  const OFFSETS: readonly [number, number][] = [
    [0.54, 0.60],
    [0.64, 0.50],
    [0.44, 0.48],
    [0.50, 0.68],
  ];

  const drawPair =
    (pair: VenireEnergyOverlapPairSpec) =>
    (ctx: any, sz: { width: number; height: number }) => {
      const w = sz.width;
      const h = sz.height;
      if (w <= 0 || h <= 0) return;

      const sqSize = Math.min(w * 0.56, h * 0.52);
      const sqX = w * 0.44 - sqSize * 0.5;
      const sqY = h * 0.44 - sqSize * 0.5;
      const sqR = sqSize * 0.18;

      const [ox, oy] = OFFSETS[shiftStep() % OFFSETS.length];
      const cx = w * ox;
      const cy = h * oy;
      const radius = sqSize * 0.54;

      // 1. Base rounded square
      traceRoundedRect(ctx, sqX, sqY, sqSize, sqSize, sqR);
      ctx.fillStyle = pair.squareColor;
      ctx.fill();

      // 2. Top circle
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = pair.circleColor;
      ctx.fill();

      // 3. Intersection clip -> Designed 3rd Luminous Color ("1 + 1 = 3")
      ctx.save();
      traceRoundedRect(ctx, sqX, sqY, sqSize, sqSize, sqR);
      ctx.clip();
      const grad = ctx.createRadialGradient(
        cx - radius * 0.45,
        cy - radius * 0.45,
        0,
        cx,
        cy,
        radius * 1.15,
      );
      grad.addColorStop(0, pair.coreColor);
      grad.addColorStop(0.55, pair.edgeColor);
      grad.addColorStop(1, pair.circleColor);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    };

  return (
    <View
      testID={props.testID ?? "venire_energy_overlap_lab"}
      style={{
        height: height(),
        width: "100%",
        borderRadius: 24,
        backgroundColor: isDark() ? "#151619" : "#FFFFFF",
        padding: 12,
        gap: 8,
        flexDirection: "column",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Badge
          inline
          label="1 + 1 = 3 Overlap Lab"
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          label="切换交叠偏移"
          accessibilityLabel="切换交叠偏移"
          testID="venire_energy_overlap_lab_step"
          disabled={false}
          onPress={() => {
            if (isStepping) return;
            isStepping = true;
            try {
              shiftStep.update((n) => (n + 1) % OFFSETS.length);
            } finally {
              isStepping = false;
            }
          }}
        />
      </View>

      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "stretch",
          gap: 8,
        }}
      >
        {VENIRE_ENERGY_OVERLAP_PAIRS.map((pair) => (
          <View
            style={{
              flex: 1,
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1, width: "100%" }}>
              <Canvas class="w-full h-full" draw={drawPair(pair)} />
            </View>
            <Text
              style={{
                fontSize: 10,
                fontWeight: "600",
                color: isDark() ? "#9A9EA6" : "#5B606B",
              }}
            >
              {pair.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
