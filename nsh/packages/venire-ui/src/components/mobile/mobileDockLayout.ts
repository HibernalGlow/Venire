/**
 * Pure safe-area and floating-dock layout constants/math extracted from
 * `VenireEnergyFloatingDock.tsx` so headless shell helpers and unit tests
 * can import them without transitively pulling in `expressive_motion.tsx` / `nsh-m3`.
 */

export const MOBILE_DOCK_OUTER_HEIGHT_PX = 64;
export const MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX = 52;
export const MOBILE_DOCK_ORB_SIZE_PX = 56;
export const MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX = 14;
export const MOBILE_DOCK_MAX_CLEARANCE_PX = 104;

export type SafeAreaBottomInput = number | (() => number) | undefined;

export interface ResolveMobileBottomPaddingOptions {
  readonly base?: number;
  readonly fallback?: number;
}

/** Normalizes a static or reactive bottom safe-area inset into a non-negative integer pixel value. */
export function normalizeSafeAreaBottom(safeAreaBottom?: SafeAreaBottomInput): number {
  const raw = typeof safeAreaBottom === "function" ? safeAreaBottom() : (safeAreaBottom ?? 0);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.round(raw);
}

/** Resolves the bottom offset for floating mobile docks above the system gesture bar / home indicator. */
export function resolveMobileDockBottomOffset(
  safeAreaBottom?: SafeAreaBottomInput,
  fallbackBottomInset = MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
): number {
  const sa = normalizeSafeAreaBottom(safeAreaBottom);
  return sa > 0 ? sa + 8 : fallbackBottomInset;
}

/** Resolves mobile scroll content bottom padding using native safe-area inset when available. */
export function resolveMobileBottomPadding(
  safeAreaBottom?: SafeAreaBottomInput,
  options?: ResolveMobileBottomPaddingOptions,
): number {
  const sa = normalizeSafeAreaBottom(safeAreaBottom);
  const base = options?.base ?? MOBILE_DOCK_OUTER_HEIGHT_PX + 20;
  const fallback = options?.fallback ?? MOBILE_DOCK_MAX_CLEARANCE_PX;
  return sa > 0 ? base + sa : fallback;
}
