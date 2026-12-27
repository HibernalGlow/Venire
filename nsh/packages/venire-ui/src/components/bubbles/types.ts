/**
 * Shared data contracts, EnergyUI calibrated palette tokens, tonal color blending,
 * and critically damped spring motion curves for `Venire` workspace bubbles and
 * desktop anchored workspace switcher popover.
 *
 * Ported 1:1 from:
 * - `flutter/packages/venire_workspace_bubbles/lib/src/bubble_models.dart`
 * - `flutter/packages/venire_design_system/lib/src/energy/venire_energy_theme_pack.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_tiles.dart`
 * - `flutter/packages/venire_design_system/lib/src/expressive_motion.dart`
 */

export type WorkspaceBubbleKind =
  | "artist"
  | "novel"
  | "novelSeries"
  | "manga"
  | "specialPanel"
  | "custom";

export type SpecialPanelKind =
  | "recommendedArtists"
  | "quickReview"
  | "search"
  | "localRanking"
  | "settings";

export type BubbleBarVisualState = "collapsed" | "expanded";

export interface WorkspaceBubbleItem {
  readonly workspaceId: string;
  readonly displayTitle: string;
  readonly kind: WorkspaceBubbleKind;
  readonly artistId?: string;
  readonly specialPanelKind?: SpecialPanelKind;
  readonly itemCount?: number;
  readonly progress?: number;
  readonly chapterCount?: number;
  readonly dormant?: boolean;
  readonly backgroundLoading?: boolean;
  readonly customKind?: string;
  readonly subtitleOverride?: string;
}

export interface VenireSwitcherWorkspaceItem {
  readonly id: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle: string;
  readonly accentColor: string;
  readonly badgeText?: string;
  readonly pinned?: boolean;
}

export interface VenireEnergyBubbleScheme {
  readonly isDark: boolean;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondary: string;
  readonly onSecondary: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiary: string;
  readonly onTertiary: string;
  readonly tertiaryContainer: string;
  readonly onTertiaryContainer: string;
  readonly surface: string;
  readonly surfaceContainerLowest: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly outline: string;
  readonly outlineVariant: string;
  /** M3E tonal button fill/foreground matching `M3ETheme.defaults` in Flutter. */
  readonly m3eTonalBg: string;
  readonly m3eTonalFg: string;
}

export const VENIRE_ENERGY_BUBBLE_SCHEME_DARK: VenireEnergyBubbleScheme = {
  isDark: true,
  primary: "#F2F3F5",
  onPrimary: "#0D0E10",
  primaryContainer: "#23262C",
  onPrimaryContainer: "#F5F6F8",
  secondary: "#B5BAC4",
  onSecondary: "#131518",
  secondaryContainer: "#1D1F24",
  onSecondaryContainer: "#F2F3F5",
  tertiary: "#8AAEFF",
  onTertiary: "#0E1526",
  tertiaryContainer: "#202430",
  onTertiaryContainer: "#D7E2FF",
  surface: "#000000",
  surfaceContainerLowest: "#000000",
  surfaceContainerLow: "#0D0E10",
  surfaceContainer: "#151619",
  surfaceContainerHigh: "#1E2024",
  surfaceContainerHighest: "#25282E",
  onSurface: "#F2F3F5",
  onSurfaceVariant: "#8E939D",
  outline: "#3A3E46",
  outlineVariant: "#26292E",
  m3eTonalBg: "#E8DEF8",
  m3eTonalFg: "#4A4458",
};

export const VENIRE_ENERGY_BUBBLE_SCHEME_LIGHT: VenireEnergyBubbleScheme = {
  isDark: false,
  primary: "#181A1F",
  onPrimary: "#FFFFFF",
  primaryContainer: "#E7E9EF",
  onPrimaryContainer: "#131518",
  secondary: "#4D525D",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#ECEEF3",
  onSecondaryContainer: "#181A1F",
  tertiary: "#2B6BE6",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#EAEFF9",
  onTertiaryContainer: "#1D3566",
  surface: "#FFFFFF",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F7F8FA",
  surfaceContainer: "#F0F2F5",
  surfaceContainerHigh: "#E7E9EE",
  surfaceContainerHighest: "#E0E3EA",
  onSurface: "#181A1F",
  onSurfaceVariant: "#5B606B",
  outline: "#C5CBD6",
  outlineVariant: "#DFE2E8",
  m3eTonalBg: "#E8DEF8",
  m3eTonalFg: "#4A4458",
};

export function getEnergyBubbleScheme(isDark: boolean): VenireEnergyBubbleScheme {
  return isDark ? VENIRE_ENERGY_BUBBLE_SCHEME_DARK : VENIRE_ENERGY_BUBBLE_SCHEME_LIGHT;
}

export const VENIRE_CALM_BUBBLE_SCHEME_DARK: VenireEnergyBubbleScheme = {
  isDark: true,
  primary: "#ACD28B",
  onPrimary: "#1B3704",
  primaryContainer: "#314E19",
  onPrimaryContainer: "#C9EEA7",
  secondary: "#C1CEB1",
  onSecondary: "#2A3420",
  secondaryContainer: "#414B35",
  onSecondaryContainer: "#DDEAC9",
  tertiary: "#A0CFD0",
  onTertiary: "#003738",
  tertiaryContainer: "#1E4E4F",
  onTertiaryContainer: "#BCEBEC",
  surface: "#11140E",
  surfaceContainerLowest: "#0C0F0A",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E211A",
  surfaceContainerHigh: "#282B24",
  surfaceContainerHighest: "#33362E",
  onSurface: "#E2E3D8",
  onSurfaceVariant: "#C4C8BA",
  outline: "#8E9285",
  outlineVariant: "#44483E",
  m3eTonalBg: "#414B35",
  m3eTonalFg: "#DDEAC9",
};

export const VENIRE_CALM_BUBBLE_SCHEME_LIGHT: VenireEnergyBubbleScheme = {
  isDark: false,
  primary: "#47672E",
  onPrimary: "#FFFFFF",
  primaryContainer: "#C9EEA7",
  onPrimaryContainer: "#0C2000",
  secondary: "#58624B",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#DDEAC9",
  onSecondaryContainer: "#161E0C",
  tertiary: "#386667",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  surface: "#F9FAEF",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F3F5EA",
  surfaceContainer: "#EDEFE4",
  surfaceContainerHigh: "#E7E9DE",
  surfaceContainerHighest: "#E1E3D8",
  onSurface: "#191D16",
  onSurfaceVariant: "#44483E",
  outline: "#74786D",
  outlineVariant: "#C4C8BA",
  m3eTonalBg: "#DDEAC9",
  m3eTonalFg: "#161E0C",
};

export function getBubbleScheme(
  isDark: boolean,
  themeMode: "energy" | "calm_m3e" = "energy",
): VenireEnergyBubbleScheme {
  if (themeMode === "calm_m3e") {
    return isDark ? VENIRE_CALM_BUBBLE_SCHEME_DARK : VENIRE_CALM_BUBBLE_SCHEME_LIGHT;
  }
  return getEnergyBubbleScheme(isDark);
}

const SPECIAL_PANEL_SUBTITLES: Record<SpecialPanelKind, string> = {
  recommendedArtists: "发现高契合画师",
  quickReview: "快速筛选与回顾",
  search: "插画、画师与小说搜索",
  localRanking: "本地热度统计",
  settings: "应用偏好设置",
};

/** Exact port of `WorkspaceBubbleItem.subtitle`. */
export function resolveBubbleSubtitle(item: WorkspaceBubbleItem): string {
  let base = "";
  if (item.subtitleOverride) {
    base = item.subtitleOverride;
  } else {
    switch (item.kind) {
      case "specialPanel":
        base = item.specialPanelKind
          ? SPECIAL_PANEL_SUBTITLES[item.specialPanelKind]
          : "特殊界面";
        break;
      case "novel": {
        const pct = Math.max(0, Math.min(100, Math.round((item.progress ?? 0) * 100)));
        base = `小说 ${pct}%`;
        break;
      }
      case "novelSeries":
        base =
          (item.chapterCount ?? 0) > 0
            ? `小说系列 · ${item.chapterCount} 章`
            : "小说系列";
        break;
      case "manga": {
        const pct = Math.max(0, Math.min(100, Math.round((item.progress ?? 0) * 100)));
        base = `漫画 ${pct}%`;
        break;
      }
      case "artist":
        base = (item.itemCount ?? 0) > 0 ? `${item.itemCount} 作品` : "";
        break;
      case "custom":
        base = item.customKind ?? "";
        break;
    }
  }
  if (item.dormant) return base ? `${base} · 休眠` : "休眠";
  if (item.backgroundLoading) return base ? `${base} · 加载中` : "加载中";
  return base;
}

/** Exact 2-char uppercase initials for artist bubble avatars. */
export function resolveBubbleInitials(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) return "?";
  const chars = Array.from(trimmed);
  return chars.slice(0, 2).join("").toUpperCase();
}

export function isBubbleSquare(kind: WorkspaceBubbleKind): boolean {
  return kind === "novel" || kind === "novelSeries" || kind === "manga";
}

// ---------------------------------------------------------------------------
// Color utilities (hex / rgba / alphaBlend / lerp)
// ---------------------------------------------------------------------------

export function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const h = (v: number) => clamp(v).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(4)})`;
}

/** Exact port of Flutter `Color.alphaBlend(foreground, background)`. */
export function alphaBlendHex(fgHex: string, fgAlpha: number, bgHex: string): string {
  const [fr, fg, fb] = parseHexRgb(fgHex);
  const [br, bg, bb] = parseHexRgb(bgHex);
  const a = Math.max(0, Math.min(1, fgAlpha));
  const inv = 1 - a;
  return rgbToHex(fr * a + br * inv, fg * a + bg * inv, fb * a + bb * inv);
}

export function lerpHex(aHex: string, bHex: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const [ar, ag, ab] = parseHexRgb(aHex);
  const [br, bg, bb] = parseHexRgb(bHex);
  return rgbToHex(ar + (br - ar) * k, ag + (bg - ag) * k, ab + (bb - ab) * k);
}

export function computeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export interface WorkspaceTonalColors {
  readonly container: string;
  readonly badgeFill: string;
  readonly badgeForeground: string;
  readonly outline: string | null;
}

/** Exact port of `resolveWorkspaceTonalColors` in `venire_workspace_switcher_tiles.dart`. */
export function resolveWorkspaceTonalColors(
  accentHex: string,
  scheme: VenireEnergyBubbleScheme,
  isCurrent: boolean,
  isFocused: boolean,
): WorkspaceTonalColors {
  const isDark = scheme.isDark;
  const baseSurface =
    isCurrent || isFocused ? scheme.surfaceContainerHigh : scheme.surfaceContainerLow;
  const blendAlpha = isCurrent
    ? isDark
      ? 0.24
      : 0.14
    : isFocused
      ? isDark
        ? 0.14
        : 0.08
      : 0.0;

  const container =
    blendAlpha > 0
      ? alphaBlendHex(accentHex, blendAlpha, baseSurface)
      : alphaBlendHex(accentHex, isDark ? 0.045 : 0.025, scheme.surfaceContainer);

  const badgeFill = isCurrent
    ? accentHex
    : alphaBlendHex(accentHex, isDark ? 0.22 : 0.13, container);

  const badgeForeground = isCurrent
    ? computeLuminance(accentHex) > 0.52
      ? "#101318"
      : "#FFFFFF"
    : accentHex;

  const outline = isCurrent
    ? hexWithAlpha(accentHex, isDark ? 0.6 : 0.42)
    : null;

  return { container, badgeFill, badgeForeground, outline };
}

// ---------------------------------------------------------------------------
// Critically damped spring curves (`expressive_motion.dart`)
// ---------------------------------------------------------------------------

/** Critically damped `fastSpatialCurve` (`mass: 1, stiffness: 620, damping: 49.85`, `0.38s`). */
export function venireFastSpatialCurve(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const seconds = 0.38;
  const k = 620.0;
  const c = 49.85;
  const disc = Math.max(1e-6, c * c - 4 * k);
  const sq = Math.sqrt(disc);
  const r1 = (-c + sq) / 2;
  const r2 = (-c - sq) / 2;
  const evalX = (s: number) =>
    1 - (r2 * Math.exp(r1 * s) - r1 * Math.exp(r2 * s)) / (r2 - r1);
  const residual = 1 - evalX(seconds);
  return Math.min(1, Math.max(0, evalX(t * seconds) + residual * t));
}

/** Smooth easeOutCubic matching Flutter `Curves.easeOutCubic` for `VenireMotion.fastEffects` (160ms). */
export function venireEaseOutCubic(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(1 - t, 3);
}
