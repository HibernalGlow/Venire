/**
 * Atomic 1:1 port of `VenireWorkspaceEmblem` (`venire_workspace_emblem.dart`).
 * Uses Canvas 2D for all 8 `M3EShapeKind` silhouettes and renders the exact
 * unified site `Glyph` (`ptiloSiteGlyphForKey`) inside the polygon silhouette
 * matching Flutter `PtiloSiteLogoMark` (`useUnifiedGlyph = true`).
 */

import { Canvas, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  resolveWorkspaceShapeKind,
  traceM3EShapePath,
  type M3EShapeKind,
} from "../icons/M3EShapes";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import type { Glyph } from "../icons/glyph";
import { ptiloSiteGlyphForKey } from "../icons/siteGlyphs";
import { alphaBlendCss, resolveSidebarPalette } from "./sidebar_theme";

function relativeLuminance(hex: string): number {
  const cleaned = hex.trim().replace(/^#/, "");
  if (cleaned.length !== 6) return 0;
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function VenireWorkspaceEmblem(props: {
  id: string;
  iconText: string;
  accentColor: string;
  glyph?: VenireGlyphName | Glyph;
  siteKey?: string;
  themeMode?: () => VenireThemeMode;
  index?: number;
  shapeKind?: M3EShapeKind;
  size?: number;
  isActive: () => boolean;
  isDark: () => boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const size = props.size ?? 32;
  const isCalm = () => (props.themeMode ? props.themeMode() === "calm_m3e" : false);
  const label = () => props.iconText.slice(0, 2).toUpperCase();
  const fontSize = Math.max(11, Math.min(22, Math.round(size * 0.36)));
  const shape = () => props.shapeKind ?? resolveWorkspaceShapeKind(props.id, props.index ?? 0);

  const resolvedGlyph = (): VenireGlyphName | Glyph | undefined => {
    if (props.glyph !== undefined) return props.glyph;
    return ptiloSiteGlyphForKey(props.siteKey ?? props.id);
  };

  const fillColor = () => {
    if (props.isActive()) return props.accentColor;
    const pal = resolveSidebarPalette(false, props.isDark(), theme());
    return alphaBlendCss(props.accentColor, props.isDark() ? 0.24 : 0.14, pal.surfaceHighest);
  };

  const fgColor = () => {
    if (!props.isActive()) return props.accentColor;
    return relativeLuminance(props.accentColor) > 0.52 ? "#101318" : "#FFFFFF";
  };

  const glyphColor = () => {
    const pal = resolveSidebarPalette(isCalm(), props.isDark(), theme());
    return props.isActive() ? pal.onSurface : pal.onSurfaceVariant;
  };

  const glyphSize = Math.max(14, Math.min(28, Math.round(size * 0.56)));

  if (resolvedGlyph() !== undefined && isCalm()) {
    const glyphDim = Math.max(16, Math.round(size * 0.72));
    return (
      <View class={`relative items-center justify-center w-[${size}px] h-[${size}px]`}>
        <VenireGlyph
          name={resolvedGlyph()!}
          size={glyphDim}
          color={glyphColor}
          filled={props.isActive}
        />
      </View>
    );
  }

  return (
    <View
      class={`relative items-center justify-center w-[${size}px] h-[${size}px] shrink-0`}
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
      {resolvedGlyph() !== undefined ? (
        <VenireGlyph
          name={resolvedGlyph()!}
          size={glyphSize}
          color={fgColor}
          fill={0}
        />
      ) : (
        <Text
          class={`font-extrabold text-[${fontSize}px]`}
          style={{ color: fgColor() }}
        >
          {label()}
        </Text>
      )}
    </View>
  );
}
