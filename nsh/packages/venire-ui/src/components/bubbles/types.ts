/**
 * Shared data contracts, EnergyUI calibrated palette tokens, semantic expressive
 * theme adapter, tonal color blending, and critically damped spring motion curves
 * for `Venire` workspace bubbles and desktop anchored workspace switcher popover.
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

export type BubbleBarVisualState = "stashed" | "collapsed" | "expanded";

export type BubbleThemeMode = "energy" | "calm_m3e" | "yoin";

export type BubbleCornerBadgeTone = "primary" | "secondary" | "tertiary";

export interface BubbleCornerBadgeSpec {
  readonly text: string;
  readonly tone: BubbleCornerBadgeTone;
}

export interface WorkspaceBubbleItem {
  readonly workspaceId: string;
  readonly displayTitle: string;
  readonly kind: WorkspaceBubbleKind;
  readonly artistId?: string;
  readonly avatarUrl?: string | null;
  readonly rossiBadge?: import("./RossiPageAvatar").RossiPageBadge;
  readonly ordinal?: number | null;
  readonly route?: string | null;
  readonly searchQuery?: string | null;
  readonly contentId?: number | null;
  readonly tab?: "illusts" | "manga" | "novels";
  readonly offset?: number;
  readonly specialPanelKind?: SpecialPanelKind;
  readonly itemCount?: number;
  readonly progress?: number;
  readonly chapterCount?: number;
  readonly dormant?: boolean;
  readonly backgroundLoading?: boolean;
  readonly customKind?: string;
  readonly subtitleOverride?: string;
}

import type { Glyph } from "../icons/glyph";

export interface VenireSwitcherWorkspaceItem {
  readonly id: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle: string;
  readonly accentColor: string;
  readonly badgeText?: string;
  readonly pinned?: boolean;
  readonly siteKey?: string;
  readonly glyph?: Glyph;
}

/**
 * Minimal semantic color-role subset accepted from `VenireExpressiveThemeProvider`
 * (`VenireResolvedColors`) without importing hardcoded theme hexes into `bubbles/`.
 */
export interface BubbleExpressiveColorRoles {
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

import {
  VENIRE_ENERGY_HUE_PAIRS,
  VENIRE_ENERGY_SURFACES,
} from "../../tokens/venire_theme";

export const VENIRE_ENERGY_BUBBLE_SCHEME_DARK: VenireEnergyBubbleScheme = {
  isDark: true,
  primary: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  onPrimary: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
  primaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
  onPrimaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  secondary: "#B5BAC4",
  onSecondary: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
  secondaryContainer: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
  onSecondaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  tertiary: VENIRE_ENERGY_HUE_PAIRS.blue.soft,
  onTertiary: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
  tertiaryContainer: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
  onTertiaryContainer: VENIRE_ENERGY_HUE_PAIRS.blue.shifted,
  surface: VENIRE_ENERGY_SURFACES.dark.canvas,
  surfaceContainerLowest: VENIRE_ENERGY_SURFACES.dark.canvas,
  surfaceContainerLow: VENIRE_ENERGY_SURFACES.dark.surfaceLow,
  surfaceContainer: VENIRE_ENERGY_SURFACES.dark.surfaceContainer,
  surfaceContainerHigh: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
  surfaceContainerHighest: VENIRE_ENERGY_SURFACES.dark.neutralTonal,
  onSurface: VENIRE_ENERGY_SURFACES.dark.neutralInk,
  onSurfaceVariant: "#8E939D",
  outline: "#3A3E46",
  outlineVariant: VENIRE_ENERGY_SURFACES.dark.outlineHairline,
  m3eTonalBg: VENIRE_ENERGY_SURFACES.dark.surfaceHigh,
  m3eTonalFg: VENIRE_ENERGY_SURFACES.dark.neutralInk,
};

export const VENIRE_ENERGY_BUBBLE_SCHEME_LIGHT: VenireEnergyBubbleScheme = {
  isDark: false,
  primary: VENIRE_ENERGY_SURFACES.light.neutralInk,
  onPrimary: VENIRE_ENERGY_SURFACES.light.canvas,
  primaryContainer: VENIRE_ENERGY_SURFACES.light.neutralTonal,
  onPrimaryContainer: VENIRE_ENERGY_SURFACES.light.neutralInk,
  secondary: "#4D525D",
  onSecondary: VENIRE_ENERGY_SURFACES.light.canvas,
  secondaryContainer: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
  onSecondaryContainer: VENIRE_ENERGY_SURFACES.light.neutralInk,
  tertiary: VENIRE_ENERGY_HUE_PAIRS.blue.core,
  onTertiary: VENIRE_ENERGY_SURFACES.light.canvas,
  tertiaryContainer: VENIRE_ENERGY_SURFACES.light.neutralTonal,
  onTertiaryContainer: VENIRE_ENERGY_SURFACES.light.neutralInk,
  surface: VENIRE_ENERGY_SURFACES.light.canvas,
  surfaceContainerLowest: VENIRE_ENERGY_SURFACES.light.canvas,
  surfaceContainerLow: VENIRE_ENERGY_SURFACES.light.surfaceLow,
  surfaceContainer: VENIRE_ENERGY_SURFACES.light.surfaceContainer,
  surfaceContainerHigh: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
  surfaceContainerHighest: VENIRE_ENERGY_SURFACES.light.neutralTonal,
  onSurface: VENIRE_ENERGY_SURFACES.light.neutralInk,
  onSurfaceVariant: "#5B606B",
  outline: "#C5CBD6",
  outlineVariant: VENIRE_ENERGY_SURFACES.light.outlineHairline,
  m3eTonalBg: VENIRE_ENERGY_SURFACES.light.surfaceHigh,
  m3eTonalFg: VENIRE_ENERGY_SURFACES.light.neutralInk,
};

export function getEnergyBubbleScheme(isDark: boolean): VenireEnergyBubbleScheme {
  return isDark ? VENIRE_ENERGY_BUBBLE_SCHEME_DARK : VENIRE_ENERGY_BUBBLE_SCHEME_LIGHT;
}

/**
 * Builds a bubble color scheme purely from semantic M3E color roles provided by
 * `VenireExpressiveThemeProvider` (`useVenireExpressiveTheme().colors`).
 * Eliminates all hardcoded olive/green hex literals from `bubbles/`.
 */
export function createBubbleSchemeFromExpressiveColors(
  colors: BubbleExpressiveColorRoles,
  isDark: boolean,
): VenireEnergyBubbleScheme {
  return {
    isDark,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    secondary: colors.secondary,
    onSecondary: colors.onSecondary,
    secondaryContainer: colors.secondaryContainer,
    onSecondaryContainer: colors.onSecondaryContainer,
    tertiary: colors.tertiary,
    onTertiary: colors.onTertiary,
    tertiaryContainer: colors.tertiaryContainer,
    onTertiaryContainer: colors.onTertiaryContainer,
    surface: colors.surface,
    surfaceContainerLowest: colors.surfaceContainerLowest,
    surfaceContainerLow: colors.surfaceContainerLow,
    surfaceContainer: colors.surfaceContainer,
    surfaceContainerHigh: colors.surfaceContainerHigh,
    surfaceContainerHighest: colors.surfaceContainerHighest,
    onSurface: colors.onSurface,
    onSurfaceVariant: colors.onSurfaceVariant,
    outline: colors.outline,
    outlineVariant: colors.outlineVariant,
    m3eTonalBg: colors.secondaryContainer,
    m3eTonalFg: colors.onSecondaryContainer,
  };
}

/**
 * Resolves the active bubble color scheme:
 * - When `expressiveColors` is supplied and `themeMode` is in the expressive family
 *   (`"calm_m3e"` or `"yoin"`), derives 100% from `VenireExpressiveThemeProvider` semantic roles.
 * - Otherwise falls back to the neutral EnergyUI palette.
 */
export function getBubbleScheme(
  isDark: boolean,
  themeMode: BubbleThemeMode = "calm_m3e",
  expressiveColors?: BubbleExpressiveColorRoles,
): VenireEnergyBubbleScheme {
  if (expressiveColors && themeMode !== "energy") {
    return createBubbleSchemeFromExpressiveColors(expressiveColors, isDark);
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

/**
 * Exact 1:1 port of corner badge resolution in Flutter `WorkspaceBubbleTile`
 * (`workspace_bubble_avatar.dart`).
 */
export function resolveBubbleCornerBadge(
  item: WorkspaceBubbleItem,
  instanceOrdinal?: number,
): BubbleCornerBadgeSpec | null {
  if (instanceOrdinal != null) {
    return { text: `${instanceOrdinal}`, tone: "secondary" };
  }
  if (item.kind === "novel" || item.kind === "manga") {
    const pct = Math.max(0, Math.min(100, Math.floor((item.progress ?? 0) * 100)));
    return { text: `${pct}%`, tone: "tertiary" };
  }
  if (item.kind === "novelSeries") {
    return {
      text: (item.chapterCount ?? 0) > 0 ? `${item.chapterCount}章` : "系",
      tone: "primary",
    };
  }
  if (item.kind === "specialPanel") {
    return { text: "特", tone: "secondary" };
  }
  if ((item.itemCount ?? 0) > 0) {
    return { text: `${item.itemCount}`, tone: "tertiary" };
  }
  return null;
}

/**
 * Exact 1:1 port of `_NovelProgressRingPainter` geometry & threshold
 * (`workspace_bubble_avatar.dart`).
 */
export interface NovelProgressRingGeometry {
  readonly progress: number;
  readonly showTrack: boolean;
  readonly showArc: boolean;
  readonly strokeWidth: number;
  readonly inset: number;
  readonly radius: number;
  readonly startAngle: number;
  readonly sweepAngle: number;
  readonly endAngle: number;
}

export function resolveNovelProgressRing(
  rawProgress: number | undefined,
  size: number,
): NovelProgressRingGeometry {
  const safe = Number.isFinite(rawProgress) ? (rawProgress as number) : 0;
  const progress = Math.max(0, Math.min(1, safe));
  const strokeWidth = 2.5;
  const inset = strokeWidth / 2;
  const startAngle = -Math.PI / 2;
  const sweepAngle = Math.PI * 2 * progress;
  return {
    progress,
    showTrack: true,
    showArc: progress > 0.005,
    strokeWidth,
    inset,
    radius: Math.max(0, size / 2 - inset),
    startAngle,
    sweepAngle,
    endAngle: startAngle + sweepAngle,
  };
}

/** Exact 2-char uppercase initials for artist bubble avatars (fallback `'P'` matching Flutter). */
export function resolveBubbleInitials(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) return "P";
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
      ? scheme.isDark
        ? scheme.surfaceContainerLow
        : scheme.onSurface
      : scheme.isDark
        ? scheme.onSurface
        : scheme.surface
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

// ---------------------------------------------------------------------------
// Interactive surface state-layer & single-border contract (NSH-11 R29)
// ---------------------------------------------------------------------------

export type VenireSurfaceInteractionState =
  | "rest"
  | "hover"
  | "focus"
  | "press"
  | "disabled";

export interface VenireInteractiveSurfaceStateInput {
  readonly selected?: boolean;
  readonly hovered?: boolean;
  readonly focused?: boolean;
  readonly pressed?: boolean;
  readonly disabled?: boolean;
  /** Optional explicit override (takes precedence over boolean flags). */
  readonly state?: VenireSurfaceInteractionState;
  readonly radius?: number;
  readonly pressedRadius?: number;
  readonly compactHitTarget?: boolean;
  readonly scheme: VenireEnergyBubbleScheme;
}

export interface VenireSurfaceStateLayerSpec {
  readonly state: VenireSurfaceInteractionState;
  readonly interactive: boolean;
  readonly stateLayerAlpha: number;
  readonly contentOpacity: number;
  readonly borderWidth: number;
  readonly borderAlpha: number;
  readonly borderColor: string;
  readonly radius: number;
  readonly hitTargetMinPx: number;
}

/** Canonical single-layer border alpha for selected `VenireInteractiveSurface` (never double-stacked 0.5775). */
export const VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35;

/**
 * Pure state-layer resolver aligning NSH interactive surfaces with Flutter
 * `VenireInteractiveSurface` (single-layer border, radius morph, M3 state layers,
 * and minimum touch/compact hit targets).
 */
export function resolveVenireInteractiveSurfaceState(
  input: VenireInteractiveSurfaceStateInput,
): VenireSurfaceStateLayerSpec {
  const state: VenireSurfaceInteractionState = input.state
    ? input.state
    : input.disabled
      ? "disabled"
      : input.pressed
        ? "press"
        : input.focused
          ? "focus"
          : input.hovered
            ? "hover"
            : "rest";

  const restRadius = input.radius ?? 16;
  const pressedRadius = input.pressedRadius ?? 12;
  const interactive = state !== "disabled";

  const stateLayerAlpha =
    state === "press"
      ? 0.12
      : state === "focus"
        ? 0.12
        : state === "hover"
          ? 0.08
          : 0;

  const contentOpacity = state === "disabled" ? 0.38 : 1;
  const isSelected = Boolean(input.selected);
  const borderAlpha = isSelected
    ? state === "disabled"
      ? VENIRE_SURFACE_SELECTED_BORDER_ALPHA * 0.38
      : VENIRE_SURFACE_SELECTED_BORDER_ALPHA
    : state === "focus"
      ? 0.55
      : 0;

  const borderColor =
    borderAlpha > 0
      ? hexWithAlpha(input.scheme.primary, borderAlpha)
      : "transparent";

  return {
    state,
    interactive,
    stateLayerAlpha,
    contentOpacity,
    borderWidth: 1,
    borderAlpha,
    borderColor,
    radius: state === "press" ? pressedRadius : restRadius,
    hitTargetMinPx: input.compactHitTarget ? 24 : 44,
  };
}
