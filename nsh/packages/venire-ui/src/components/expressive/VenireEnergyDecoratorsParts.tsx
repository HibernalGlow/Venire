/**
 * EnergyUI secondary decorators and shared color/canvas geometry helpers split
 * from `VenireEnergyDecorators.tsx`: luminous header horizon strip, feathered
 * under-glow halo decorator, and interactive 4-pair 1+1=3 overlap lab.
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_decorators.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/widgets/energy_overlap_lab.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_tokens.dart`
 */

import { Canvas, signal, Text, View, type JSX } from "nsh";
import { Badge, Button } from "nsh-m3";
import { VENIRE_ENERGY_HUE_PAIRS } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "./expressive_theme";

/**
 * Default halo & spectrum color stops sampled from `venire_energy_tokens.dart`.
 * Light halo stops are pure decorative pastel gradient stops with no 1:1 M3 theme
 * token in `expressive_theme.tsx`.
 */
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

export function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return [128, 128, 128];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

export function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

export function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHexRgb(a);
  const [br, bg, bb] = parseHexRgb(b);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  const h = (v: number) => v.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(bl)}`;
}

export function traceRoundedRect(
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
      grad.addColorStop(0, hexAlpha(stops[0] ?? VENIRE_ENERGY_HUE_PAIRS.blue.core, 0));
      const count = stops.length;
      for (let i = 0; i < count; i++) {
        const pos = 0.08 + (i / Math.max(1, count - 1)) * 0.84;
        grad.addColorStop(pos, hexAlpha(stops[i], peakAlpha));
      }
      grad.addColorStop(1, hexAlpha(stops[count - 1] ?? VENIRE_ENERGY_HUE_PAIRS.green.shifted, 0));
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
      accessibilityElementsHidden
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
    grad.addColorStop(0, hexAlpha(stops[0] ?? VENIRE_ENERGY_HALO_COLORS.light[0], 0));
    const count = stops.length;
    for (let i = 0; i < count; i++) {
      const pos = 0.1 + (i / Math.max(1, count - 1)) * 0.8;
      grad.addColorStop(pos, hexAlpha(stops[i], peakAlpha));
    }
    grad.addColorStop(1, hexAlpha(stops[count - 1] ?? VENIRE_ENERGY_HALO_COLORS.light[4], 0));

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
        minWidth: 0,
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
  const theme = useVenireExpressiveTheme();
  const height = () => props.height ?? 210;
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
        minWidth: 0,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainer,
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
          gap: 8,
          minWidth: 0,
        }}
      >
        <Badge
          inline
          label="1 + 1 = 3 交叠实验室"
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
          minWidth: 0,
        }}
      >
        {VENIRE_ENERGY_OVERLAP_PAIRS.map((pair) => (
          <View
            style={{
              flex: 1,
              minWidth: 0,
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1, width: "100%", minWidth: 0 }}>
              <Canvas class="w-full h-full" draw={drawPair(pair)} />
            </View>
            <Text
              style={{
                fontSize: 10,
                fontWeight: "600",
                color: theme().colors.onSurfaceVariant,
                textAlign: "center",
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
