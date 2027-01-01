/**
 * Pure bounded keep-alive cache policy for `WulfperlSkwirTabView` (NSH-120).
 *
 * Zero `nsh` or native module imports so it runs directly under `bun test`
 * as well as `nsh test`.
 */

export const SKWIR_MAX_PAUSED_FALLBACK_ENTRIES = 500;

export interface SkwirPauseCacheInput {
  readonly nativeMode: boolean;
  readonly suspended: boolean;
  readonly hasReaderLaunch: boolean;
  readonly entryCount: number;
  readonly currentDir: string;
  readonly pendingDirectory: string | null;
  readonly maxEntries?: number;
}

export interface SkwirPauseCacheDecision {
  readonly keepEntries: boolean;
  readonly keepTagIndex: boolean;
  readonly keepBooted: boolean;
  readonly nextPendingDirectory: string | null;
}

function toNonNegInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

/**
 * Decides whether to keep or evict the fallback browser's in-memory directory
 * and tag cache when Skwir is paused (sidebar switch / reader overlay) or
 * when native Skwir owns the viewport.
 */
export function resolveSkwirPauseCacheAction(
  input: SkwirPauseCacheInput,
): SkwirPauseCacheDecision {
  if (input.nativeMode) {
    return {
      keepEntries: false,
      keepTagIndex: false,
      keepBooted: false,
      nextPendingDirectory: null,
    };
  }
  if (!input.suspended) {
    return {
      keepEntries: true,
      keepTagIndex: true,
      keepBooted: true,
      nextPendingDirectory: input.pendingDirectory,
    };
  }
  const limit = toNonNegInt(input.maxEntries ?? SKWIR_MAX_PAUSED_FALLBACK_ENTRIES);
  const withinBudget = input.entryCount <= limit;
  if (input.hasReaderLaunch || withinBudget) {
    return {
      keepEntries: true,
      keepTagIndex: true,
      keepBooted: true,
      nextPendingDirectory: input.pendingDirectory,
    };
  }
  // Over budget while hidden without an open reader: release large entry lists
  // while keeping `booted` + `pendingDirectory` so return only re-lists the
  // active directory instead of re-fetching roots.
  return {
    keepEntries: false,
    keepTagIndex: false,
    keepBooted: true,
    nextPendingDirectory: input.pendingDirectory ?? (input.currentDir || null),
  };
}
