/**
 * Atomic 1:1 port of `VenireWorkspaceEmblem` (`venire_workspace_emblem.dart`).
 * Uses Canvas 2D for all 8 `M3EShapeKind` silhouettes and theme semantic tokens.
 */

import { Canvas, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  resolveWorkspaceShapeKind,
  traceM3EShapePath,
  type M3EShapeKind,
} from "../icons/M3EShapes";
import { alphaBlendCss, resolveSidebarPalette } from "./sidebar_theme";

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
  const theme = useVenireExpressiveTheme();
  const size = props.size ?? 32;
  const label = () => props.iconText.slice(0, 2).toUpperCase();
  const fontSize = Math.max(11, Math.min(22, Math.round(size * 0.36)));
  const shape = () => props.shapeKind ?? resolveWorkspaceShapeKind(props.id, props.index ?? 0);

  const fillColor = () => {
    if (props.isActive()) return props.accentColor;
    const pal = resolveSidebarPalette(false, props.isDark(), theme());
    return alphaBlendCss(props.accentColor, props.isDark() ? 0.24 : 0.14, pal.surfaceHighest);
  };

  const fgColor = () => {
    if (!props.isActive()) return props.accentColor;
    const pal = resolveSidebarPalette(true, false, theme());
    return pal.onPrimary;
  };

  return (
    <View
      class={`relative items-center justify-center w-[${size}px] h-[${size}px]`}
    >
      <Canvas
        class={`absolute inset-0 w-[${size}px] h-[${size}px]`}
        draw={(ctx: any, sz: { width: number; height: number }) => {
          ctx.save();
          ctx.scale(sz.width, sz.height);
          traceM3EShapePath(ctx, shape());
          ctx.fillStyle = fillColor();
          ctx.fill();
          ctx.restore();
        }}
      />
      <Text
        class={`font-extrabold text-[${fontSize}px]`}
        style={{ color: fgColor() }}
      >
        {label()}
      </Text>
    </View>
  );
}
