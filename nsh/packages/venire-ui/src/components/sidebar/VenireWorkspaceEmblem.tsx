/**
 * Atomic 1:1 port of `VenireWorkspaceEmblem` (`venire_workspace_emblem.dart`).
 * Uses all 8 authentic `M3EShapeKind` silhouettes via `M3EShapes.ts`.
 */

import { Canvas, Text, View } from "nsh";
import {
  resolveWorkspaceShapeKind,
  traceM3EShapePath,
  type M3EShapeKind,
} from "../icons/M3EShapes";

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function alphaBlend(fgHex: string, alpha: number, bgHex: string): string {
  const [fr, fg, fb] = parseHex(fgHex);
  const [br, bg, bb] = parseHex(bgHex);
  const r = Math.round(fr * alpha + br * (1 - alpha));
  const g = Math.round(fg * alpha + bg * (1 - alpha));
  const b = Math.round(fb * alpha + bb * (1 - alpha));
  return `rgb(${r},${g},${b})`;
}

export function VenireWorkspaceEmblem(props: {
  id: string;
  iconText: string;
  accentColor: string;
  index?: number;
  shapeKind?: M3EShapeKind;
  size?: number;
  isActive: () => boolean;
  isDark: () => boolean;
}) {
  const size = props.size ?? 32;
  const label = props.iconText.slice(0, 2).toUpperCase();
  const fontSize = Math.max(11, Math.min(22, Math.round(size * 0.36)));
  const shape = props.shapeKind ?? resolveWorkspaceShapeKind(props.id, props.index ?? 0);

  const fillColor = () => {
    if (props.isActive()) return props.accentColor;
    const surfHighest = props.isDark() ? "#25282E" : "#E0E3EA";
    return alphaBlend(props.accentColor, props.isDark() ? 0.24 : 0.14, surfHighest);
  };

  const fgColor = () => (props.isActive() ? "#FFFFFF" : props.accentColor);

  return (
    <View
      class="relative items-center justify-center"
      style={{ width: size, height: size }}
    >
      <Canvas
        class="absolute inset-0"
        draw={(ctx: any, sz: { width: number; height: number }) => {
          ctx.save();
          ctx.scale(sz.width, sz.height);
          traceM3EShapePath(ctx, shape);
          ctx.fillStyle = fillColor();
          ctx.fill();
          ctx.restore();
        }}
      />
      <Text
        class="font-extrabold"
        style={{
          fontSize,
          color: fgColor(),
        }}
      >
        {label}
      </Text>
    </View>
  );
}
