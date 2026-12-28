/**
 * Pure pagination throttle guard and end-of-list state helpers shared by
 * Ptilo Local Ranking and Search Results Pane. Zero hardcoded colors.
 */

export const DEFAULT_LOAD_MORE_THROTTLE_MS = 400;

export interface LoadMoreThrottleGuard {
  /** Returns true when a load-more request is allowed and records `nowMs`. */
  tryAcquire(nowMs?: number): boolean;
  /** Resets cooldown state (e.g., on query change, refresh, or filter reset). */
  reset(): void;
  /** Remaining cooldown milliseconds at `nowMs`. */
  remainingMs(nowMs?: number): number;
}

export function createLoadMoreThrottleGuard(
  cooldownMs: number = DEFAULT_LOAD_MORE_THROTTLE_MS,
): LoadMoreThrottleGuard {
  const safeCooldown = Math.max(0, cooldownMs);
  let lastTriggerMs: number | null = null;

  return {
    tryAcquire(nowMs: number = Date.now()): boolean {
      if (lastTriggerMs !== null && nowMs - lastTriggerMs < safeCooldown) {
        return false;
      }
      lastTriggerMs = nowMs;
      return true;
    },
    reset(): void {
      lastTriggerMs = null;
    },
    remainingMs(nowMs: number = Date.now()): number {
      if (lastTriggerMs === null) return 0;
      return Math.max(0, safeCooldown - (nowMs - lastTriggerMs));
    },
  };
}

export interface PaginationFooterInput {
  readonly searching: boolean;
  readonly hasError: boolean;
  readonly loadingMore: boolean;
  readonly hasMore: boolean;
  readonly itemCount: number;
}

export type PaginationFooterMode =
  | "hidden"
  | "load_more"
  | "loading_more"
  | "end";

export function resolvePaginationFooterMode(
  input: PaginationFooterInput,
): PaginationFooterMode {
  if (input.searching || input.hasError || input.itemCount <= 0) {
    return "hidden";
  }
  if (input.loadingMore) {
    return "loading_more";
  }
  if (input.hasMore) {
    return "load_more";
  }
  return "end";
}

export function formatPaginationEndLabel(
  itemCount: number,
  unit: string = "项",
): string {
  const count = Math.max(0, Math.floor(itemCount));
  return count > 0 ? `已显示全部 ${count} ${unit}` : "已显示全部结果";
}
