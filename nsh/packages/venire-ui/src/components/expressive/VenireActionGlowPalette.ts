/**
 * Action Glow metrics, types, duration helpers, color math, and easing curves,
 * extracted from `VenireActionGlowLayer.tsx` (`V28-BIG-NSH40-SPLIT-NEXT-R33`).
 */

export const TAU = Math.PI * 2;
export const NOT_RETIRED = Number.MAX_SAFE_INTEGER;

/** Canonical constants ported 1:1 from `VenireActionGlowMetrics`. */
export const VENIRE_ACTION_GLOW_METRICS = {
  playBurstMs: 1900,
  pauseBurstMs: 2200,
  tapDotsMs: 1050,
  lineBandMs: 1400,
  sideFlowMs: 900,
  flowLightMs: 1100,
  playModeOnMs: 800,
  playModeOffMs: 550,
  translationWaveMs: 1900,
  translationWaveBandDp: 40,
  translationWaveMsPerDp: 0.55,
  translationWaveBandLifeMs: 1100,
  maxRunningGlows: 6,
  maxPendingGlows: 6,
  handOverMs: 160,
  fullRatingScale: 10,
  fullRating: 9.5,
  swellPeak: 0.28,
  pulseAlphaDark: 0.42,
  pulseAlphaLight: 0.34,
  glowCapDark: 0.42,
  glowCapLight: 0.4,
  tapPitch: 4.6,
  tapReach: 72,
  tapDotRadius: 1.7,
  tapDotAlphaDark: 0.75,
  tapDotAlphaLight: 0.6,
} as const;

/** All 19 action-light kinds ported 1:1 from `VenireActionGlowKind`. */
export type VenireActionGlowKind =
  | "favoriteOn"
  | "favoriteOff"
  | "gatherInto"
  | "ratingCommit"
  | "ratingClear"
  | "shuffleOn"
  | "shuffleOff"
  | "repeatAll"
  | "repeatOne"
  | "repeatOff"
  | "seekRelease"
  | "noteSave"
  | "noteDelete"
  | "lyricsReveal"
  | "translationWave"
  | "deviceHandoff"
  | "roomLift"
  | "coverHold"
  | "lineGlow";

const KIND_DURATION_MS: Readonly<Record<VenireActionGlowKind, number>> = {
  favoriteOn: 1400,
  favoriteOff: 700,
  gatherInto: 1300,
  ratingCommit: 1300,
  ratingClear: 800,
  shuffleOn: VENIRE_ACTION_GLOW_METRICS.playModeOnMs,
  shuffleOff: VENIRE_ACTION_GLOW_METRICS.playModeOffMs,
  repeatAll: VENIRE_ACTION_GLOW_METRICS.playModeOnMs,
  repeatOne: VENIRE_ACTION_GLOW_METRICS.playModeOnMs,
  repeatOff: VENIRE_ACTION_GLOW_METRICS.playModeOffMs,
  seekRelease: 650,
  noteSave: 1700,
  noteDelete: 700,
  lyricsReveal: 1300,
  translationWave: VENIRE_ACTION_GLOW_METRICS.translationWaveMs,
  deviceHandoff: 2100,
  roomLift: 900,
  coverHold: 700,
  lineGlow: 1400,
};

export function getVenireActionGlowDurationMs(kind: VenireActionGlowKind, value = 0): number {
  if (kind === "ratingCommit" && value >= VENIRE_ACTION_GLOW_METRICS.fullRating) {
    return 1700;
  }
  return KIND_DURATION_MS[kind];
}

export function isPlayModeKind(kind: VenireActionGlowKind): boolean {
  return (
    kind === "shuffleOn" ||
    kind === "shuffleOff" ||
    kind === "repeatAll" ||
    kind === "repeatOne" ||
    kind === "repeatOff"
  );
}

export function isAnchorlessKind(kind: VenireActionGlowKind): boolean {
  return kind === "roomLift" || kind === "lyricsReveal" || kind === "translationWave";
}

export interface VenireGlowRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface VenireGlowPoint {
  readonly x: number;
  readonly y: number;
}

export interface VenireActionGlow {
  readonly kind: VenireActionGlowKind;
  readonly anchor: VenireGlowRect;
  readonly bornMs: number;
  readonly value: number;
  readonly targetY: number;
  readonly area?: VenireGlowRect;
  readonly retiredMs: number;
}

export interface VenireTapDotsEvent {
  readonly bounds: VenireGlowRect;
  readonly lean: number;
  readonly atMs: number;
}

export interface VenireGlowHoldState {
  readonly kind: "rating" | "scrub";
  readonly point: VenireGlowPoint;
  readonly bar: VenireGlowRect;
  readonly value: number;
}

export interface BurstState {
  readonly isPlay: boolean;
  readonly focal?: VenireGlowPoint;
  readonly startMs: number;
  readonly durationMs: number;
}

export interface SideFlowState {
  readonly fromEnd: boolean;
  readonly startMs: number;
}

export interface FlowLightState {
  readonly forward: boolean;
  readonly area?: VenireGlowRect;
  readonly startMs: number;
}

export interface LineBandState {
  readonly y: number;
  readonly startMs: number;
}

export interface VenireGlowPalette {
  readonly dark: boolean;
  readonly p: string;
  readonly s: string;
  readonly t: string;
  readonly playTint: string;
  readonly pauseTint: string;
  readonly tapDotColor: string;
  readonly cap: number;
  readonly pulseCap: number;
}

export function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) || 0;
    const g = parseInt(clean[1] + clean[1], 16) || 0;
    const b = parseInt(clean[2] + clean[2], 16) || 0;
    return [r, g, b];
  }
  const full = clean.slice(0, 6).padEnd(6, "0");
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [93, 122, 68];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r255: number, g255: number, b255: number): [number, number, number] {
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  let h = 0;
  let s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

function hslToCss(h: number, s: number, l: number, alpha = 1): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 1);
  const ll = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const ri = Math.round((r + m) * 255);
  const gi = Math.round((g + m) * 255);
  const bi = Math.round((b + m) * 255);
  return `rgba(${ri}, ${gi}, ${bi}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function withAlpha(color: string, alpha: number): string {
  if (color.startsWith("rgba(")) {
    const idx = color.lastIndexOf(",");
    if (idx > 0) {
      return `${color.slice(0, idx)}, ${clamp(alpha, 0, 1).toFixed(3)})`;
    }
  }
  const [r, g, b] = hexToRgb(color);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function dotColor(baseCss: string, dark: boolean, alpha: number): string {
  const m = baseCss.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  const [r, g, b] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : hexToRgb(baseCss);
  const [h, s, l] = rgbToHsl(r, g, b);
  const light = dark ? Math.min(0.8, l + 0.1) : Math.max(0.4, l - 0.2);
  return hslToCss(h, s, light, alpha);
}

/** Derives a `VenireGlowPalette` 1:1 from theme primary / secondary / tertiary hex colors. */
export function createVenireGlowPalette(
  primary: string,
  secondary: string,
  tertiary: string,
  dark: boolean,
): VenireGlowPalette {
  const tint = (hex: string, satScale: number): string => {
    const [r, g, b] = hexToRgb(hex);
    const [h] = rgbToHsl(r, g, b);
    return hslToCss(h, (dark ? 0.75 : 0.85) * satScale, 0.62, 1);
  };
  const [pr, pg, pb] = hexToRgb(primary);
  const [ph] = rgbToHsl(pr, pg, pb);
  const [tr, tg, tb] = hexToRgb(tertiary);
  const [th] = rgbToHsl(tr, tg, tb);
  return {
    dark,
    p: tint(primary, 1.0),
    s: tint(secondary, 0.5),
    t: tint(tertiary, 1.0),
    playTint: hslToCss(ph, dark ? 0.75 : 0.85, dark ? 0.6 : 0.62, 1),
    pauseTint: hslToCss(th, dark ? 0.6 : 0.7, dark ? 0.6 : 0.62, 1),
    tapDotColor: withAlpha(
      primary,
      dark ? VENIRE_ACTION_GLOW_METRICS.tapDotAlphaDark : VENIRE_ACTION_GLOW_METRICS.tapDotAlphaLight,
    ),
    cap: dark ? VENIRE_ACTION_GLOW_METRICS.glowCapDark : VENIRE_ACTION_GLOW_METRICS.glowCapLight,
    pulseCap: dark
      ? VENIRE_ACTION_GLOW_METRICS.pulseAlphaDark
      : VENIRE_ACTION_GLOW_METRICS.pulseAlphaLight,
  };
}

export function bell(t: number): number {
  return Math.sin(Math.PI * clamp(t, 0, 1));
}

export function softBell(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.3
    ? Math.sin((Math.PI / 2) * (x / 0.3))
    : 0.5 + 0.5 * Math.cos((Math.PI * (x - 0.3)) / 0.7);
}

export function swell(t: number): number {
  const u = clamp(t, 0, 1);
  const peak = VENIRE_ACTION_GLOW_METRICS.swellPeak;
  if (u < peak) return Math.sin(((Math.PI / 2) * u) / peak);
  const v = (u - peak) / (1 - peak);
  return 1 - v * v * (3 - 2 * v);
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

export function smoothstep(x: number): number {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

