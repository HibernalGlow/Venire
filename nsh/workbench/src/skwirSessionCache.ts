/**
 * Thin NSH bridge over Rust Core `core/venire_state_core/src/domain/skwir_session.rs`
 * for `WulfperlSkwirTabView` sidebar keep-alive cache & boot-race recovery (`NSH-120`).
 *
 * Architectural boundary:
 * - Single source of truth: bounded pause cache eviction and `rootsBootState`
 *   recovery live in pure Rust Crux (`StateFacade.rossiQuery` ->
 *   `resolve_skwir_pause_cache_action`).
 * - Standalone `bun test` environments without native `venire-state-nshm` use
 *   the mirror pure fallback below so tests remain deterministic offline.
 */

import { runRossiQuery } from "./rossiCruxBridge";

export const SKWIR_MAX_PAUSED_FALLBACK_ENTRIES = 500;

export type SkwirRootsBootState = "idle" | "loading" | "ready";

export interface SkwirPauseCacheInput {
  readonly nativeMode: boolean;
  readonly suspended: boolean;
  readonly hasReaderLaunch: boolean;
  readonly entryCount: number;
  readonly currentDir: string;
  readonly pendingDirectory: string | null;
  readonly maxEntries?: number;
  readonly rootsBootState?: SkwirRootsBootState;
}

export interface SkwirPauseCacheDecision {
  readonly keepEntries: boolean;
  readonly keepTagIndex: boolean;
  readonly keepBooted: boolean;
  readonly nextPendingDirectory: string | null;
  readonly nextRootsBootState: SkwirRootsBootState;
}

function toNonNegInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

interface RustPauseCacheDecision {
  readonly keep_entries: boolean;
  readonly keep_tag_index: boolean;
  readonly keep_booted: boolean;
  readonly next_pending_directory: string | null;
  readonly next_roots_boot_state: SkwirRootsBootState;
}

function resolveViaRustCore(input: SkwirPauseCacheInput): SkwirPauseCacheDecision | null {
  const res = runRossiQuery<RustPauseCacheDecision>({
    op: "resolve_skwir_pause_cache",
    input: {
      native_mode: input.nativeMode,
      suspended: input.suspended,
      has_reader_launch: input.hasReaderLaunch,
      entry_count: toNonNegInt(input.entryCount),
      current_dir: input.currentDir,
      pending_directory: input.pendingDirectory,
      ...(input.maxEntries !== undefined ? { max_entries: toNonNegInt(input.maxEntries) } : {}),
      roots_boot_state: input.rootsBootState ?? "ready",
    },
  });
  if (!res || typeof res.keep_entries !== "boolean") return null;
  return {
    keepEntries: res.keep_entries,
    keepTagIndex: res.keep_tag_index,
    keepBooted: res.keep_booted,
    nextPendingDirectory: res.next_pending_directory ?? null,
    nextRootsBootState: res.next_roots_boot_state ?? "idle",
  };
}

/**
 * Decides whether to keep or evict the fallback browser's in-memory directory
 * and tag cache when Skwir is paused (sidebar switch / reader overlay) or
 * when native Skwir owns the viewport.
 */
export function resolveSkwirPauseCacheAction(
  input: SkwirPauseCacheInput,
): SkwirPauseCacheDecision {
  const fromRust = resolveViaRustCore(input);
  if (fromRust) return fromRust;

  const bootState: SkwirRootsBootState = input.rootsBootState ?? "ready";
  if (input.nativeMode) {
    return {
      keepEntries: false,
      keepTagIndex: false,
      keepBooted: false,
      nextPendingDirectory: null,
      nextRootsBootState: "idle",
    };
  }
  if (!input.suspended) {
    return {
      keepEntries: true,
      keepTagIndex: true,
      keepBooted: bootState !== "idle",
      nextPendingDirectory: input.pendingDirectory,
      nextRootsBootState: bootState,
    };
  }
  // Pausing while roots fetch is still in flight invalidates the reply; reset
  // to idle so resume retries cleanly instead of sticking on booted = true.
  const nextBoot: SkwirRootsBootState = bootState === "loading" ? "idle" : bootState;
  const keepBooted = nextBoot === "ready";
  const limit = toNonNegInt(input.maxEntries ?? SKWIR_MAX_PAUSED_FALLBACK_ENTRIES);
  const withinBudget = input.entryCount <= limit;
  if (input.hasReaderLaunch || withinBudget) {
    return {
      keepEntries: true,
      keepTagIndex: true,
      keepBooted,
      nextPendingDirectory: input.pendingDirectory,
      nextRootsBootState: nextBoot,
    };
  }
  return {
    keepEntries: false,
    keepTagIndex: false,
    keepBooted,
    nextPendingDirectory: input.pendingDirectory ?? (input.currentDir || null),
    nextRootsBootState: nextBoot,
  };
}
