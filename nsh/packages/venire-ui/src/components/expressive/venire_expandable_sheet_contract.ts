/**
 * Pure geometry and detent state machine for `VenireExpandableSheet`.
 *
 * Flutter source of truth:
 * - `vendor/rossi/lib/page/comic_read/widgets/settings/parts/reader_settings_extent_part.dart`
 * - `vendor/rossi/lib/page/comic_read/widgets/settings/reader_settings_sheet.dart`
 *
 * Note: keep runtime imports strictly empty (`import type` only) so `bun test` can load this module directly.
 */

import type { SheetDetent } from "nsh-m3";

export const VENIRE_SHEET_DETENTS: readonly number[] = [0.5, 0.72, 0.9, 1.0];
export const VENIRE_M3_SHEET_DETENTS: readonly SheetDetent[] = [
  { fraction: 0.5 },
  { fraction: 0.72 },
  { fraction: 0.9 },
  "fullscreen",
];
export const VENIRE_SHEET_INITIAL_FRACTION = 0.72;
export const VENIRE_SHEET_EXTENDED_FRACTION = 0.9;
export const VENIRE_SHEET_FULLSCREEN_FRACTION = 1.0;
export const VENIRE_SHEET_DISMISS_THRESHOLD = 0.38;
export const VENIRE_SHEET_MIN_FRACTION = 0.32;
export const VENIRE_SHEET_MAX_FLOATING_WIDTH = 1120;
export const VENIRE_SHEET_SIDEBAR_BREAKPOINT = 720;
export const VENIRE_SHEET_FORCE_FULL_HEIGHT = 480;
export const VENIRE_SHEET_FLOATING_RADIUS = 28;

export type VenireSheetTier = "compact" | "mid" | "extended" | "fullscreen";

export interface VenireSheetGeometry {
  readonly fraction: number;
  readonly fullProgress: number;
  readonly isFullscreen: boolean;
  readonly applyTopSafeArea: boolean;
  readonly cardWidth: number;
  readonly cardHeight: number;
  readonly topRadius: number;
  readonly useSidebar: boolean;
  readonly tier: VenireSheetTier;
}

export function clampSheetFraction(
  fraction: number,
  maxHeight: number,
): number {
  if (maxHeight > 0 && maxHeight < VENIRE_SHEET_FORCE_FULL_HEIGHT) {
    return VENIRE_SHEET_FULLSCREEN_FRACTION;
  }
  return Math.max(VENIRE_SHEET_MIN_FRACTION, Math.min(VENIRE_SHEET_FULLSCREEN_FRACTION, fraction));
}

export function resolveSheetTier(fraction: number): VenireSheetTier {
  if (fraction >= 0.97) return "fullscreen";
  if (fraction >= 0.82) return "extended";
  if (fraction >= 0.61) return "mid";
  return "compact";
}

export function computeVenireSheetGeometry(
  rawFraction: number,
  viewportWidth: number,
  viewportHeight: number,
  detents: readonly number[] = VENIRE_SHEET_DETENTS,
): VenireSheetGeometry {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(320, viewportHeight);
  const minDetent = detents.length > 0 ? Math.min(...detents, VENIRE_SHEET_MIN_FRACTION) : VENIRE_SHEET_MIN_FRACTION;
  const fraction =
    safeH < VENIRE_SHEET_FORCE_FULL_HEIGHT
      ? VENIRE_SHEET_FULLSCREEN_FRACTION
      : Math.max(minDetent, Math.min(1.0, rawFraction));
  const fullProgress = Math.max(0, Math.min(1, (fraction - 0.9) / 0.1));
  const floatingWidth = Math.min(safeW, VENIRE_SHEET_MAX_FLOATING_WIDTH);
  const cardWidth = Math.round(floatingWidth + (safeW - floatingWidth) * fullProgress);
  const cardHeight = Math.round(safeH * fraction);
  const topRadius = Math.round(VENIRE_SHEET_FLOATING_RADIUS * (1 - fullProgress));

  return {
    fraction,
    fullProgress,
    isFullscreen: fraction > 0.97,
    applyTopSafeArea: fraction > 0.95,
    cardWidth,
    cardHeight,
    topRadius,
    useSidebar: cardWidth >= VENIRE_SHEET_SIDEBAR_BREAKPOINT,
    tier: resolveSheetTier(fraction),
  };
}

/**
 * Snaps a raw drag/wheel fraction to the nearest detent, or returns `null`
 * when dragged below the dismiss threshold (or flicked downward swiftly).
 */
export function settleSheetFraction(
  fraction: number,
  velocityY = 0,
  detents: readonly number[] = VENIRE_SHEET_DETENTS,
): number | null {
  if (velocityY > 900 || fraction < VENIRE_SHEET_DISMISS_THRESHOLD) {
    return null;
  }
  if (velocityY < -700) {
    // Flick up -> jump to next higher detent.
    const higher = detents.find((d) => d > fraction + 0.03);
    return higher ?? VENIRE_SHEET_FULLSCREEN_FRACTION;
  }
  if (velocityY > 500) {
    // Moderate flick down -> drop to next lower detent.
    for (let i = detents.length - 1; i >= 0; i--) {
      if (detents[i] < fraction - 0.03) return detents[i];
    }
    return null;
  }
  let best = detents[0] ?? VENIRE_SHEET_INITIAL_FRACTION;
  let bestDist = Math.abs(fraction - best);
  for (const d of detents) {
    const dist = Math.abs(fraction - d);
    if (dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}

/**
 * Steps one tier upward (compact -> mid -> extended -> fullscreen) or toggles
 * fullscreen back to initial fraction.
 */
export function stepSheetFractionUp(
  current: number,
  detents: readonly number[] = VENIRE_SHEET_DETENTS,
): number {
  const next = detents.find((d) => d > current + 0.03);
  return next ?? VENIRE_SHEET_FULLSCREEN_FRACTION;
}

export function stepSheetFractionDown(
  current: number,
  detents: readonly number[] = VENIRE_SHEET_DETENTS,
): number | null {
  for (let i = detents.length - 1; i >= 0; i--) {
    if (detents[i] < current - 0.03) return detents[i];
  }
  return null;
}

export function toggleSheetFullscreenFraction(
  current: number,
  initialFraction = VENIRE_SHEET_INITIAL_FRACTION,
): number {
  return current > 0.97 ? initialFraction : VENIRE_SHEET_FULLSCREEN_FRACTION;
}

/** Resolves the nearest `VENIRE_M3_SHEET_DETENTS` index for a height fraction (`>= 0.97` maps to last stop). */
export function resolveVenireSheetDetentIndex(
  fraction: number,
  detents: readonly number[] = VENIRE_SHEET_DETENTS,
): number {
  if (detents.length === 0) return 0;
  if (fraction >= 0.97) return detents.length - 1;
  let bestIndex = 0;
  let bestDist = Math.abs(fraction - detents[0]);
  for (let i = 1; i < detents.length; i++) {
    const dist = Math.abs(fraction - detents[i]);
    if (dist < bestDist) {
      bestIndex = i;
      bestDist = dist;
    }
  }
  return bestIndex;
}

/** Clamps a detent index into `[0, detents.length - 1]` and returns its height fraction. */
export function resolveVenireSheetFractionForIndex(
  index: number,
  detents: readonly number[] = VENIRE_SHEET_DETENTS,
): number {
  if (detents.length === 0) return VENIRE_SHEET_INITIAL_FRACTION;
  const clamped = Math.max(0, Math.min(detents.length - 1, Math.trunc(index)));
  return detents[clamped];
}
