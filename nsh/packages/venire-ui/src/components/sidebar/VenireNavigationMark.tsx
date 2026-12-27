/**
 * Atomic 1:1 port of `VenireNavigationMark` + `_LayerPaint` (`venire_navigation_layers.dart`).
 *
 * Renders the 1+1=3 overlapping dual-shape icon mark in Canvas 2D with exact
 * Dart transforms, intersection clipping, Energy RadialGradient, and centered glyph.
 */

import { Canvas, View } from "nsh";
import { traceM3EShapePath, type M3EShapeKind } from "../icons/M3EShapes";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";

export interface VenireNavigationLayersSpec {
  readonly back: M3EShapeKind;
  readonly front: M3EShapeKind;
  readonly overlap?: boolean;
}

export interface EnergyFamilyColors {
  readonly basePlane: string;
  readonly midColor: string;
  readonly topColor: string;
  readonly highlightColor: string;
}

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

function rgbaHex(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

function luminance(hexOrRgb: string): number {
  let r = 0;
  let g = 0;
  let b = 0;
  if (hexOrRgb.startsWith("#")) {
    [r, g, b] = parseHex(hexOrRgb);
  } else {
    const m = hexOrRgb.match(/\d+/g);
    if (m) {
      r = Number(m[0]);
      g = Number(m[1]);
      b = Number(m[2]);
    }
  }
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function VenireNavigationMark(props: {
  layers: VenireNavigationLayersSpec;
  family: EnergyFamilyColors;
  glyph: VenireGlyphName;
  selected: () => boolean;
  isDark: () => boolean;
  size?: number;
}) {
  const size = props.size ?? 24;
  const selection = () => (props.selected() ? 1.0 : 0.0);

  const frontColor = () => {
    const surfHigh = props.isDark() ? "#1E2024" : "#E7E9EE";
    const rest = lerpHex(surfHigh, props.family.midColor, 0.36);
    if (selection() >= 0.5) return props.family.topColor;
    return rest;
  };

  const inkColor = () =>
    luminance(frontColor()) > 0.24 ? "#11131A" : "#FFFFFF";

  const glyphSize = () => Math.round(size * (0.68 + 0.035 * selection()));
  const distance = () => 0.135 + selection() * 0.018;
  const offsetX = () => Math.round(distance() * size);
  const offsetY = () => Math.round(distance() * 0.88 * size);

  return (
    <View
      class="relative items-center justify-center"
      style={{ width: size, height: size }}
    >
      <Canvas
        class="absolute inset-0"
        draw={(ctx: any, sz: { width: number; height: number }) => {
          const w = sz.width;
          const h = sz.height;
          const t = selection();
          const extent = Math.min(w, h);
          const cx = w / 2;
          const cy = h / 2;
          const d = 0.135 + t * 0.018;
          const rearSize = 0.91 + t * 0.08;
          const faceSize = 1.0 + t * 0.045;
          const backHex = props.family.basePlane;
          const frontStr = frontColor();
          const jointHex = props.family.highlightColor;

          const posBack = () => {
            ctx.translate(-0.2, -0.18);
            ctx.scale(rearSize, rearSize);
            ctx.translate(-0.5, -0.5);
          };
          const posFront = () => {
            ctx.translate(d, d * 0.88);
            ctx.scale(faceSize, faceSize);
            ctx.translate(-0.5, -0.5);
          };

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(extent, extent);

          // 1. Back silhouette
          ctx.save();
          posBack();
          traceM3EShapePath(ctx, props.layers.back);
          ctx.fillStyle = rgbaHex(backHex, 0.62 + t * 0.38);
          ctx.fill();
          ctx.restore();

          // 2. Front silhouette
          ctx.save();
          posFront();
          traceM3EShapePath(ctx, props.layers.front);
          ctx.fillStyle = frontStr;
          ctx.fill();
          ctx.restore();

          // 3. 1+1=3 intersection clipped to back, painted with Energy RadialGradient
          ctx.save();
          posBack();
          traceM3EShapePath(ctx, props.layers.back);
          ctx.clip();
          ctx.translate(0.5, 0.5);
          ctx.scale(1 / rearSize, 1 / rearSize);
          ctx.translate(0.2, 0.18);
          posFront();
          traceM3EShapePath(ctx, props.layers.front);
          const grad = ctx.createRadialGradient(0.12, 0.165, 0, 0.12, 0.165, 0.84);
          grad.addColorStop(0, lerpHex(jointHex, "#FFFFFF", 0.25));
          grad.addColorStop(0.5, lerpHex(jointHex, props.family.topColor, 0.6));
          grad.addColorStop(1, frontStr);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();

          ctx.restore();
        }}
      />
      <View
        style={{
          marginLeft: offsetX() * 2,
          marginTop: offsetY() * 2,
        }}
      >
        <VenireGlyph name={props.glyph} size={glyphSize()} color={inkColor} />
      </View>
    </View>
  );
}
