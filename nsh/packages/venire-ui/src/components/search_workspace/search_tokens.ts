/**
 * Shared tokens, models, and vector glyph helpers for `search/` atomic components.
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_bar_and_controls.dart`
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart`
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_search_type_controls.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme.dart`
 */

import type { CanvasRenderingContext2D } from "nsh";

export type PtiloSearchTypeId =
  | "smart"
  | "keyword"
  | "illustId"
  | "artistId"
  | "novelId"
  | "urlJump";

export type PtiloMediaLensId =
  | "all"
  | "illust"
  | "manga"
  | "ugoira"
  | "novel";

export type PtiloSearchSourceId =
  | "pixiv"
  | "all_prisma"
  | "danbooru"
  | "gelbooru"
  | "yandere";

export type SearchGlyphName =
  | "search"
  | "sparkle"
  | "tag"
  | "palette"
  | "person"
  | "book"
  | "link"
  | "chevronDown"
  | "close"
  | "tune"
  | "bookmarkAdd"
  | "hub"
  | "globe"
  | "dedupe";

export interface PtiloSearchTypeSpec {
  readonly id: PtiloSearchTypeId;
  readonly shortLabel: string;
  readonly title: string;
  readonly placeholder: string;
  readonly glyph: SearchGlyphName;
}

export const PTILO_SEARCH_TYPES: readonly PtiloSearchTypeSpec[] = [
  {
    id: "smart",
    shortLabel: "智能",
    title: "智能识别",
    placeholder: "搜索标签、作品或画师…",
    glyph: "sparkle",
  },
  {
    id: "keyword",
    shortLabel: "关键词",
    title: "关键词搜索",
    placeholder: "输入关键词或标签组合…",
    glyph: "tag",
  },
  {
    id: "illustId",
    shortLabel: "插画ID",
    title: "插画 ID 直达",
    placeholder: "输入 Pixiv 插画 ID…",
    glyph: "palette",
  },
  {
    id: "artistId",
    shortLabel: "画师ID",
    title: "画师 ID 直达",
    placeholder: "输入画师 ID…",
    glyph: "person",
  },
  {
    id: "novelId",
    shortLabel: "小说ID",
    title: "小说 ID 直达",
    placeholder: "输入小说 ID…",
    glyph: "book",
  },
  {
    id: "urlJump",
    shortLabel: "网址",
    title: "网址跳转",
    placeholder: "粘贴作品或站点 URL…",
    glyph: "link",
  },
] as const;

export interface PtiloMediaLensSpec {
  readonly id: PtiloMediaLensId;
  readonly label: string;
}

export const PTILO_MEDIA_LENSES: readonly PtiloMediaLensSpec[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
] as const;

export interface PtiloSearchSourceSpec {
  readonly id: PtiloSearchSourceId;
  readonly label: string;
  readonly glyph: SearchGlyphName;
  readonly isBooru?: boolean;
}

export const PTILO_SEARCH_SOURCES: readonly PtiloSearchSourceSpec[] = [
  { id: "pixiv", label: "Pixiv", glyph: "palette" },
  { id: "all_prisma", label: "跨源统一", glyph: "hub" },
  { id: "danbooru", label: "Danbooru", glyph: "globe", isBooru: true },
  { id: "gelbooru", label: "Gelbooru", glyph: "globe", isBooru: true },
  { id: "yandere", label: "Yande.re", glyph: "globe", isBooru: true },
] as const;

/** Exact canonical `VenireEnergyTheme.haloColors` from `venire_energy_theme.dart`. */
export const VENIRE_ENERGY_HALO_DARK: readonly string[] = [
  "rgba(49,134,255,0.40)",   // #663186FF
  "rgba(166,178,255,0.32)",  // #52A6B2FF
  "rgba(255,94,153,0.30)",   // #4DFF5E99
] as const;

export const VENIRE_ENERGY_HALO_LIGHT: readonly string[] = [
  "rgba(156,196,255,0.80)",  // #CC9CC4FF
  "rgba(203,182,255,0.72)",  // #B8CBB6FF
  "rgba(247,184,228,0.70)",  // #B3F7B8E4
] as const;

export interface VenireSearchPalette {
  readonly surface: string;
  readonly barBg: string;
  readonly barBorder: string;
  readonly surfaceBright: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
}

export function resolveSearchPalette(isDark: boolean): VenireSearchPalette {
  return isDark
    ? {
        surface: "#000000",
        barBg: "#121419",
        barBorder: "rgba(255,255,255,0.12)",
        surfaceBright: "#252830",
        surfaceContainerHigh: "#1E2024",
        surfaceContainerHighest: "#282B30",
        secondaryContainer: "#282B30",
        onSecondaryContainer: "#F2F3F5",
        primary: "#F2F3F5",
        onPrimary: "#0D0E10",
        primaryContainer: "#233654",
        onPrimaryContainer: "#B8D4FF",
        onSurface: "#F2F3F5",
        onSurfaceVariant: "#9A9EA6",
      }
    : {
        surface: "#FFFFFF",
        barBg: "#FFFFFF",
        barBorder: "rgba(0,0,0,0.08)",
        surfaceBright: "#F3F5F8",
        surfaceContainerHigh: "#E7E9EE",
        surfaceContainerHighest: "#DDE0E7",
        secondaryContainer: "#DDE0E7",
        onSecondaryContainer: "#131518",
        primary: "#131518",
        onPrimary: "#FFFFFF",
        primaryContainer: "#D8E6FF",
        onPrimaryContainer: "#003580",
        onSurface: "#131518",
        onSurfaceVariant: "#5B606B",
      };
}

/** Parse `rgba(r,g,b,a)` string and return a version with scaled alpha. */
export function scaleRgbaAlpha(rgba: string, scale: number): string {
  const m = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return rgba;
  const r = Number(m[1]);
  const g = Number(m[2]);
  const b = Number(m[3]);
  const a = m[4] !== undefined ? Number(m[4]) : 1;
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a * scale)).toFixed(4)})`;
}

/** Draw crisp 24×24-grid vector glyph for search controls. */
export function drawSearchGlyph(
  cx: CanvasRenderingContext2D,
  name: SearchGlyphName,
  cxCenter: number,
  cyCenter: number,
  iconSize: number,
  color: string,
): void {
  const u = iconSize / 24;
  cx.save();
  cx.translate(cxCenter - iconSize / 2, cyCenter - iconSize / 2);
  cx.strokeStyle = color;
  cx.fillStyle = color;
  cx.lineWidth = 1.85 * u;
  cx.lineCap = "round";
  cx.lineJoin = "round";

  switch (name) {
    case "search":
      cx.beginPath();
      cx.arc(10.8 * u, 10.8 * u, 5.8 * u, 0, Math.PI * 2);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(15.2 * u, 15.2 * u);
      cx.lineTo(19.4 * u, 19.4 * u);
      cx.stroke();
      break;
    case "sparkle":
      cx.beginPath();
      cx.moveTo(10.5 * u, 4.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 17.5 * u, 11.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 18.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 3.5 * u, 11.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 4.5 * u);
      cx.closePath();
      cx.stroke();
      cx.beginPath();
      cx.moveTo(18 * u, 3.5 * u);
      cx.lineTo(18 * u, 7.5 * u);
      cx.moveTo(16 * u, 5.5 * u);
      cx.lineTo(20 * u, 5.5 * u);
      cx.stroke();
      break;
    case "tag":
      cx.beginPath();
      cx.moveTo(4.5 * u, 12.2 * u);
      cx.lineTo(12.2 * u, 4.5 * u);
      cx.lineTo(19.5 * u, 4.5 * u);
      cx.lineTo(19.5 * u, 11.8 * u);
      cx.lineTo(11.8 * u, 19.5 * u);
      cx.closePath();
      cx.stroke();
      cx.beginPath();
      cx.arc(15.6 * u, 8.4 * u, 1.3 * u, 0, Math.PI * 2);
      cx.fill();
      break;
    case "palette":
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 7.2 * u, 0, Math.PI * 2);
      cx.stroke();
      for (const [dx, dy] of [
        [9.2, 10],
        [13.6, 8.8],
        [15.2, 12.8],
      ]) {
        cx.beginPath();
        cx.arc(dx * u, dy * u, 1.15 * u, 0, Math.PI * 2);
        cx.fill();
      }
      break;
    case "person":
      cx.beginPath();
      cx.arc(12 * u, 8.2 * u, 3.2 * u, 0, Math.PI * 2);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(5.8 * u, 19.2 * u);
      cx.quadraticCurveTo(12 * u, 13.0 * u, 18.2 * u, 19.2 * u);
      cx.stroke();
      break;
    case "book":
      cx.beginPath();
      cx.roundRect(5.2 * u, 5.0 * u, 13.6 * u, 14.0 * u, 2.0 * u);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(9.2 * u, 5.0 * u);
      cx.lineTo(9.2 * u, 19.0 * u);
      cx.stroke();
      break;
    case "link":
      cx.beginPath();
      cx.roundRect(4.2 * u, 8.6 * u, 9.0 * u, 6.8 * u, 3.4 * u);
      cx.stroke();
      cx.beginPath();
      cx.roundRect(10.8 * u, 8.6 * u, 9.0 * u, 6.8 * u, 3.4 * u);
      cx.stroke();
      break;
    case "chevronDown":
      cx.beginPath();
      cx.moveTo(7.2 * u, 9.8 * u);
      cx.lineTo(12 * u, 14.6 * u);
      cx.lineTo(16.8 * u, 9.8 * u);
      cx.stroke();
      break;
    case "close":
      cx.beginPath();
      cx.moveTo(7.5 * u, 7.5 * u);
      cx.lineTo(16.5 * u, 16.5 * u);
      cx.moveTo(16.5 * u, 7.5 * u);
      cx.lineTo(7.5 * u, 16.5 * u);
      cx.stroke();
      break;
    case "tune":
      cx.beginPath();
      cx.moveTo(4.5 * u, 8 * u);
      cx.lineTo(19.5 * u, 8 * u);
      cx.moveTo(4.5 * u, 16 * u);
      cx.lineTo(19.5 * u, 16 * u);
      cx.stroke();
      cx.beginPath();
      cx.arc(9.5 * u, 8 * u, 2.2 * u, 0, Math.PI * 2);
      cx.fill();
      cx.beginPath();
      cx.arc(14.5 * u, 16 * u, 2.2 * u, 0, Math.PI * 2);
      cx.fill();
      break;
    case "bookmarkAdd":
      cx.beginPath();
      cx.moveTo(6.5 * u, 5.0 * u);
      cx.lineTo(17.5 * u, 5.0 * u);
      cx.lineTo(17.5 * u, 19.5 * u);
      cx.lineTo(12 * u, 15.6 * u);
      cx.lineTo(6.5 * u, 19.5 * u);
      cx.closePath();
      cx.stroke();
      cx.beginPath();
      cx.moveTo(12 * u, 8.2 * u);
      cx.lineTo(12 * u, 12.6 * u);
      cx.moveTo(9.8 * u, 10.4 * u);
      cx.lineTo(14.2 * u, 10.4 * u);
      cx.stroke();
      break;
    case "hub":
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 2.4 * u, 0, Math.PI * 2);
      cx.fill();
      for (const [nx, ny] of [
        [6.5, 7],
        [17.5, 7],
        [12, 18.5],
      ]) {
        cx.beginPath();
        cx.moveTo(12 * u, 12 * u);
        cx.lineTo(nx * u, ny * u);
        cx.stroke();
        cx.beginPath();
        cx.arc(nx * u, ny * u, 1.8 * u, 0, Math.PI * 2);
        cx.fill();
      }
      break;
    case "globe":
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 7.2 * u, 0, Math.PI * 2);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(4.8 * u, 12 * u);
      cx.lineTo(19.2 * u, 12 * u);
      cx.moveTo(12 * u, 4.8 * u);
      cx.quadraticCurveTo(16.2 * u, 12 * u, 12 * u, 19.2 * u);
      cx.moveTo(12 * u, 4.8 * u);
      cx.quadraticCurveTo(7.8 * u, 12 * u, 12 * u, 19.2 * u);
      cx.stroke();
      break;
    case "dedupe":
      cx.beginPath();
      cx.roundRect(5 * u, 5 * u, 9.5 * u, 9.5 * u, 2 * u);
      cx.stroke();
      cx.beginPath();
      cx.roundRect(9.5 * u, 9.5 * u, 9.5 * u, 9.5 * u, 2 * u);
      cx.stroke();
      break;
  }
  cx.restore();
}
