/**
 * Atomic 1:1 port of `VenireNavigationMark` + `_LayerPaint` (`venire_navigation_layers.dart`).
 *
 * Uses unclipped 38x38 Canvas centered over 24x24 layout box (extent=24) so the
 * back and front M3E silhouettes never clip, matching Flutter CustomPaint 1:1.
 */

import { Canvas, View } from "nsh";
import type { MaterialShape } from "nsh-m3";
import { traceMaterialShapeUnitPath } from "../chrome/navigation_dock_parity_part2";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import {
  colorLuminance,
  lerpColorCss,
  resolveSidebarPalette,
  rgbaColor,
} from "./sidebar_theme";

export interface VenireNavigationLayersSpec {
  readonly back: MaterialShape;
  readonly front: MaterialShape;
  readonly overlap?: boolean;
  readonly randomOnSelect?: boolean;
}

export interface EnergyFamilyColors {
  readonly basePlane: string;
  readonly midColor: string;
  readonly topColor: string;
  readonly highlightColor: string;
}

export function VenireNavigationMark(props: {
  layers: VenireNavigationLayersSpec;
  family: EnergyFamilyColors;
  glyph: VenireGlyphName;
  selected: () => boolean;
  isDark: () => boolean;
  size?: number;
}) {
  const theme = useVenireExpressiveTheme();
  const size = props.size ?? 24;
  const bleed = 8;
  const canvasDim = size + bleed * 2;
  const selection = () => (props.selected() ? 1.0 : 0.0);

  const frontColor = () => {
    const pal = resolveSidebarPalette(false, props.isDark(), theme());
    const rest = lerpColorCss(pal.surfaceHigh, props.family.midColor, 0.36);
    if (selection() >= 0.5) return props.family.topColor;
    return rest;
  };

  const inkColor = () => {
    const darkPal = resolveSidebarPalette(false, true, theme());
    const lightPal = resolveSidebarPalette(false, false, theme());
    return colorLuminance(frontColor()) > 0.24 ? lightPal.onSurface : darkPal.onSurface;
  };

  const glyphSize = () => Math.round(size * (0.68 + 0.035 * selection()));
  const offsetX = () => Math.round((0.135 + selection() * 0.018) * size);
  const offsetY = () => Math.round((0.135 + selection() * 0.018) * 0.88 * size);

  return (
    <View class={`relative items-center justify-center w-[${size}px] h-[${size}px]`}>
      <Canvas
        class={`absolute -left-[${bleed}px] -top-[${bleed}px] w-[${canvasDim}px] h-[${canvasDim}px]`}
        draw={(ctx: any, sz: { width: number; height: number }) => {
          const t = selection();
          const extent = size;
          const cx = sz.width / 2;
          const cy = sz.height / 2;
          const d = 0.135 + t * 0.018;
          const rearSize = 0.91 + t * 0.08;
          const faceSize = 1.0 + t * 0.045;
          const backHex = props.family.basePlane;
          const frontStr = frontColor();
          const jointHex = props.family.highlightColor;
          const lightPal = resolveSidebarPalette(true, false, theme());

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
          traceMaterialShapeUnitPath(ctx, props.layers.back);
          ctx.fillStyle = rgbaColor(backHex, 0.62 + t * 0.38);
          ctx.fill();
          ctx.restore();

          // 2. Front silhouette
          ctx.save();
          posFront();
          traceMaterialShapeUnitPath(ctx, props.layers.front);
          ctx.fillStyle = frontStr;
          ctx.fill();
          ctx.restore();

          // 3. 1+1=3 intersection clipped to back, painted with Energy RadialGradient
          ctx.save();
          posBack();
          traceMaterialShapeUnitPath(ctx, props.layers.back);
          ctx.clip();
          ctx.translate(0.5, 0.5);
          ctx.scale(1 / rearSize, 1 / rearSize);
          ctx.translate(0.2, 0.18);
          posFront();
          traceMaterialShapeUnitPath(ctx, props.layers.front);
          const grad = ctx.createRadialGradient(0.12, 0.165, 0, 0.12, 0.165, 0.84);
          grad.addColorStop(0, lerpColorCss(jointHex, lightPal.onPrimary, 0.25));
          grad.addColorStop(0.5, lerpColorCss(jointHex, props.family.topColor, 0.6));
          grad.addColorStop(1, frontStr);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();

          ctx.restore();
        }}
      />
      <View class={`ml-[${offsetX() * 2}px] mt-[${offsetY() * 2}px]`}>
        <VenireGlyph name={props.glyph} size={glyphSize()} color={inkColor} />
      </View>
    </View>
  );
}
