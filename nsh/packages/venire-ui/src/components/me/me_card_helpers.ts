/**
 * Shared pure card, truncation, safe-area, and masonry-column helpers
 * used across `PtiloMePage` and `PtiloLibraryPage` (and future Group E adapters).
 *
 * Strictly zero hardcoded hex colors — all fallback gradient pairs derive from
 * semantic Material 3 theme color roles.
 */

export interface MeGradientPalette {
  readonly primaryContainer: string;
  readonly secondaryContainer: string;
  readonly tertiaryContainer: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
}

/** Derives 6 stable semantic gradient pairs for artwork/folder fallback surfaces. */
export function resolveMeFallbackGradients(
  colors: MeGradientPalette,
): readonly [string, string][] {
  return [
    [colors.primaryContainer, colors.surfaceContainerLow],
    [colors.secondaryContainer, colors.surfaceContainer],
    [colors.tertiaryContainer, colors.surfaceContainerLow],
    [colors.surfaceContainerHighest, colors.surfaceContainer],
    [colors.surfaceContainerHigh, colors.surfaceContainerLow],
    [colors.primaryContainer, colors.surfaceContainerHigh],
  ];
}

/** Unicode-safe truncation helper for tags, badges, and narrow mobile chips. */
export function truncateMeLabel(raw: string, maxChars: number): string {
  const chars = Array.from(raw);
  if (chars.length <= maxChars) return raw;
  return `${chars.slice(0, Math.max(1, maxChars - 1)).join("")}…`;
}

/** Resolves top padding with safe-area notch/status-bar avoidance. */
export function resolveMeSafeAreaTop(
  safeAreaTop: number | (() => number) | undefined,
  minTop: number,
  extra: number,
): number {
  const raw = typeof safeAreaTop === "function" ? safeAreaTop() : (safeAreaTop ?? 0);
  const safe = Number.isFinite(raw) && raw > 0 ? raw : 0;
  return Math.max(minTop, safe + extra);
}

/** Computes responsive masonry column count safely for wide/narrow switching. */
export function resolveMeGridColumns(width: number, isCompact: boolean): number {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 390;
  if (isCompact || safeWidth < 480) return 2;
  if (safeWidth >= 820) return 5;
  if (safeWidth >= 660) return 4;
  return 3;
}

/** Distributes items round-robin across clamped `[1, 6]` columns. */
export function chunkMeIntoColumns<T>(items: readonly T[], cols: number): T[][] {
  const safeCols = Math.max(1, Math.min(6, Math.floor(Number.isFinite(cols) ? cols : 1)));
  const out: T[][] = Array.from({ length: safeCols }, () => []);
  items.forEach((item, idx) => {
    out[idx % safeCols].push(item);
  });
  return out;
}
