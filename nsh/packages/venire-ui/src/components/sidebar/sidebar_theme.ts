/**
 * Shared semantic color & color-math helpers for `VenireSidebar` components.
 * Eliminates hardcoded surface/border/text hex literals across `components/sidebar/`
 * by reading directly from `useVenireExpressiveTheme()` (`nsh-m3@0.3.3` bridge),
 * `VENIRE_EXPRESSIVE_SURFACES`, and `VENIRE_ENERGY_SURFACES`.
 */

import {
  VENIRE_ENERGY_HUE_PAIRS,
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
  VENIRE_YOIN_SURFACES,
  type VenireThemeMode,
} from "../../tokens/venire_theme";
import { YOIN_THEME_PACK_ID } from "../../tokens/theme_packs";
import type { VenireExpressiveThemeState } from "../expressive/expressive_theme";

export interface SidebarResolvedPalette {
  readonly paneBg: string;
  readonly paneBorder: string;
  readonly headerFillExpanded: string;
  readonly surfaceContainer: string;
  readonly surfaceHigh: string;
  readonly surfaceHighest: string;
  readonly border: string;
  readonly borderRgbTuple: readonly [number, number, number];
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly unfoldBg: string;
}

export function parseColorRgb(raw: string): [number, number, number] {
  const trimmed = raw.trim();
  if (trimmed.startsWith("#")) {
    const h = trimmed.slice(1);
    const full =
      h.length === 3
        ? `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`
        : h.slice(0, 6);
    return [
      parseInt(full.slice(0, 2), 16) || 0,
      parseInt(full.slice(2, 4), 16) || 0,
      parseInt(full.slice(4, 6), 16) || 0,
    ];
  }
  const m = trimmed.match(/\d+(\.\d+)?/g);
  if (m && m.length >= 3) {
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  return [128, 128, 128];
}

export function rgbaColor(raw: string, alpha: number): string {
  const [r, g, b] = parseColorRgb(raw);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

export function alphaBlendRgb(
  fg: string,
  alpha: number,
  bg: string,
): [number, number, number] {
  const [fr, fgG, fb] = parseColorRgb(fg);
  const [br, bgG, bb] = parseColorRgb(bg);
  return [
    Math.round(fr * alpha + br * (1 - alpha)),
    Math.round(fgG * alpha + bgG * (1 - alpha)),
    Math.round(fb * alpha + bb * (1 - alpha)),
  ];
}

export function alphaBlendCss(fg: string, alpha: number, bg: string): string {
  const [r, g, b] = alphaBlendRgb(fg, alpha, bg);
  return `rgb(${r},${g},${b})`;
}

export function lerpColorCss(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseColorRgb(a);
  const [br, bg, bb] = parseColorRgb(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

export function lerpTupleToCss(
  a: readonly [number, number, number],
  b: string,
  t: number,
): string {
  const [br, bg, bb] = parseColorRgb(b);
  const r = Math.round(a[0] + (br - a[0]) * t);
  const g = Math.round(a[1] + (bg - a[1]) * t);
  const bl = Math.round(a[2] + (bb - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

export function colorLuminance(raw: string): number {
  const [r, g, b] = parseColorRgb(raw);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * Resolves unified sidebar semantic colors from `VenireExpressiveThemeProvider`
 * (when brightness matches) or canonical token tables in `venire_theme.ts`.
 */
export function resolveSidebarPalette(
  isCalm: boolean,
  isDark: boolean,
  expressive: VenireExpressiveThemeState,
  themeMode?: VenireThemeMode,
): SidebarResolvedPalette {
  const mode = isDark ? "dark" : "light";

  if (isCalm) {
    const isYoin = themeMode === "yoin" || expressive.packId === YOIN_THEME_PACK_ID;
    const fb = isYoin ? VENIRE_YOIN_SURFACES[mode] : VENIRE_EXPRESSIVE_SURFACES[mode];
    const match =
      expressive.isDark === isDark &&
      !expressive.isEnergy &&
      (isYoin ? expressive.packId === YOIN_THEME_PACK_ID : expressive.packId !== YOIN_THEME_PACK_ID);
    const c = match ? expressive.colors : null;
    const border = c ? c.outlineVariant : fb.borderHex;
    const surfaceContainer = c ? c.surfaceContainer : fb.surfaceContainer;
    const surfaceHigh = c ? c.surfaceContainerHigh : fb.surfaceHigh;
    const paneBg = isYoin
      ? (c ? c.surfaceContainerLow : fb.surfaceLow)
      : surfaceContainer;
    return {
      paneBg,
      paneBorder: border,
      headerFillExpanded: isYoin ? paneBg : (isDark ? surfaceContainer : fb.canvas),
      surfaceContainer: isYoin ? paneBg : (isDark ? surfaceContainer : fb.canvas),
      surfaceHigh,
      surfaceHighest: c ? c.surfaceContainerHighest : fb.surfaceHighest,
      border,
      borderRgbTuple: parseColorRgb(border),
      onSurface: c ? c.onSurface : fb.onSurface,
      onSurfaceVariant: c ? c.onSurfaceVariant : fb.onSurfaceVariant,
      primary: c ? c.primary : fb.primary,
      onPrimary: c ? c.onPrimary : fb.onPrimary,
      secondaryContainer: c ? c.secondaryContainer : fb.secondaryContainer,
      onSecondaryContainer: c ? c.onSecondaryContainer : fb.onSecondaryContainer,
      unfoldBg: surfaceHigh,
    };
  }

  const e = VENIRE_ENERGY_SURFACES[mode];
  const matchEnergy = expressive.isDark === isDark && expressive.isEnergy;
  const ec = matchEnergy ? expressive.colors : null;
  const onSurface = ec ? ec.onSurface : e.neutralInk;
  const surfaceLow = ec ? ec.surfaceContainerLow : e.surfaceLow;
  const surfaceContainer = ec ? ec.surfaceContainer : e.surfaceContainer;
  const surfaceHigh = ec ? ec.surfaceContainerHigh : e.surfaceHigh;
  const surfaceHighest = ec ? ec.surfaceContainerHighest : e.neutralTonal;
  const border = ec ? ec.outlineVariant : e.outlineHairline;
  const canvas = ec ? ec.surface : e.canvas;
  const mutedInk = rgbaColor(onSurface, isDark ? 0.62 : 0.64);
  return {
    paneBg: surfaceLow,
    paneBorder: border,
    headerFillExpanded: surfaceContainer,
    surfaceContainer,
    surfaceHigh,
    surfaceHighest,
    border,
    borderRgbTuple: parseColorRgb(border),
    onSurface,
    onSurfaceVariant: mutedInk,
    primary: VENIRE_ENERGY_HUE_PAIRS.blue.core,
    onPrimary: canvas,
    secondaryContainer: surfaceHigh,
    onSecondaryContainer: onSurface,
    unfoldBg: rgbaColor(canvas, isDark ? 0.4 : 0.65),
  };
}
