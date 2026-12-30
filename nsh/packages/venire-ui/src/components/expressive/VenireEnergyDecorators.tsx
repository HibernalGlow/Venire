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

import { Canvas, signal, View, type JSX } from "nsh";
import { Badge, Icon, Shape, type MaterialShape } from "nsh-m3";
import { VENIRE_ENERGY_HUE_PAIRS } from "../../tokens/venire_theme";
import { hexAlpha, lerpHex, traceRoundedRect } from "./VenireEnergyDecoratorsParts";

export {
  VENIRE_ENERGY_HALO_COLORS,
  VENIRE_ENERGY_SPECTRUM_COLORS,
  VENIRE_ENERGY_OVERLAP_PAIRS,
  VenireEnergyHeaderHorizon,
  VenireEnergyHaloDecorator,
  VenireEnergyOverlapLab,
} from "./VenireEnergyDecoratorsParts";
export type {
  VenireEnergyOverlapPairSpec,
  VenireEnergyHeaderHorizonProps,
  VenireEnergyHaloDecoratorProps,
  VenireEnergyOverlapLabProps,
} from "./VenireEnergyDecoratorsParts";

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

/** Deterministically maps any tab/navigation index to one of the 6 Energy families. */
export function energyAccentFamilyForIndex(index: number): VenireEnergyAccentFamily {
  const n = VENIRE_ENERGY_ACCENT_FAMILIES.length;
  const i = ((index % n) + n) % n;
  return VENIRE_ENERGY_ACCENT_FAMILIES[i];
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
  readonly accessibilityLabel?: string;
  readonly disabled?: boolean;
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
      accessibilityLabel={props.accessibilityLabel ?? (props.onPress ? "能量徽标操作" : undefined)}
      accessibilityState={
        props.onPress
          ? { selected: props.ignited ?? false, disabled: props.disabled ?? false }
          : undefined
      }
      onPress={
        props.onPress && !props.disabled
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
        flexShrink: 0,
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
        opacity: props.disabled ? 0.42 : 1,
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
