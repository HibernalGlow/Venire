/**
 * Pure TypeScript reference model of the Roselle / Rossi GPUI `PageCache`
 * dual-track LRU eviction and memory-budget scheduler.
 *
 * Zero NSH / DOM / FRB imports so the exact scheduling invariants are
 * unit-testable in Bun/Node and map 1:1 to Rust `rossi_reader_nshm`.
 *
 * Reference (read-only):
 * - `vendor/rossi/rust/gpu_present/src/mac_presenter/cache.rs`
 */

export const ROSSI_CACHE_DEFAULT_MAX_PAGES = 16;
export const ROSSI_CACHE_DEFAULT_MAX_RAW_PAGES = 3;
export const ROSSI_CACHE_DEFAULT_MAX_BYTES = 1024 * 1024 * 1024; // 1 GiB
export const ROSSI_CACHE_WARNING_MAX_PAGES = 4;

export interface RossiCacheLimits {
  readonly pages: number;
  readonly rawPages: number;
  readonly bytes: number;
}

export interface RossiCachedPageMeta {
  readonly index: number;
  readonly epoch: number;
  sourceSize: readonly [number, number] | null;
  rawBytes: number;
  enhancedBytes: number;
  preRenderedRawBytes: number;
  preRenderedEnhancedBytes: number;
  palette: readonly [string, string] | null;
}

export interface RossiInsertPageInput {
  readonly index: number;
  readonly epoch: number;
  readonly sourceSize?: readonly [number, number] | null;
  readonly rawBytes?: number;
  readonly enhancedBytes?: number;
  readonly preRenderedRawBytes?: number;
  readonly preRenderedEnhancedBytes?: number;
  readonly palette?: readonly [string, string] | null;
}

export interface RossiCacheStats {
  readonly entryCount: number;
  readonly rawCount: number;
  readonly enhancedCount: number;
  readonly totalBytes: number;
  readonly budgetBytes: number;
  readonly overBudgetBytes: number;
  readonly hits: number;
  readonly misses: number;
  readonly prefetched: number;
  readonly evicted: number;
  readonly inFlightCount: number;
  readonly pinnedKey: string | null;
  readonly lruOrderKeys: readonly string[];
}

export function makeCacheKey(index: number, epoch: number): string {
  return `${epoch}:${index}`;
}

export function defaultRossiCacheLimits(): RossiCacheLimits {
  return {
    pages: ROSSI_CACHE_DEFAULT_MAX_PAGES,
    rawPages: ROSSI_CACHE_DEFAULT_MAX_RAW_PAGES,
    bytes: ROSSI_CACHE_DEFAULT_MAX_BYTES,
  };
}

function entryBytes(e: RossiCachedPageMeta): number {
  return e.rawBytes + e.enhancedBytes + e.preRenderedRawBytes + e.preRenderedEnhancedBytes;
}

/**
 * Dual-track LRU page cache matching `vendor/rossi/rust/gpu_present/src/mac_presenter/cache.rs`:
 * - Tracks `(index, epoch)` entries ordered LRU (front) -> MRU (back).
 * - Protects `pinned` (current displayed page) from eviction and raw trimming.
 * - Preserves `sourceSize`, `enhancedBytes`, `preRenderedEnhancedBytes`, and `palette`
 *   when a raw prefetch insert races with an already-injected enhanced track.
 * - Supports `trimMemory(critical)` and `evictEnhancedOutsideKeepSet(keepSet, epoch)`.
 */
export class RossiPageLruCache {
  private entries: RossiCachedPageMeta[] = [];
  private inFlight = new Set<string>();
  private pinned: { index: number; epoch: number } | null = null;
  private limits: RossiCacheLimits;
  private hits = 0;
  private misses = 0;
  private prefetched = 0;
  private evicted = 0;

  constructor(limits: Partial<RossiCacheLimits> = {}) {
    const defaults = defaultRossiCacheLimits();
    this.limits = {
      pages: Math.max(0, Math.floor(limits.pages ?? defaults.pages)),
      rawPages: Math.max(0, Math.floor(limits.rawPages ?? defaults.rawPages)),
      bytes: Math.max(0, Math.floor(limits.bytes ?? defaults.bytes)),
    };
  }

  getLimits(): RossiCacheLimits {
    return { ...this.limits };
  }

  bytes(): number {
    let sum = 0;
    for (const e of this.entries) sum += entryBytes(e);
    return sum;
  }

  overBudgetBytes(): number {
    return Math.max(0, this.bytes() - this.limits.bytes);
  }

  has(index: number, epoch: number): boolean {
    return this.entries.some((e) => e.index === index && e.epoch === epoch);
  }

  isPinned(index: number, epoch: number): boolean {
    return this.pinned !== null && this.pinned.index === index && this.pinned.epoch === epoch;
  }

  markInFlight(index: number, epoch: number): boolean {
    const key = makeCacheKey(index, epoch);
    if (this.inFlight.has(key)) return false;
    this.inFlight.add(key);
    return true;
  }

  clearInFlight(index: number, epoch: number): void {
    this.inFlight.delete(makeCacheKey(index, epoch));
  }

  isInFlight(index: number, epoch: number): boolean {
    return this.inFlight.has(makeCacheKey(index, epoch));
  }

  /**
   * Read-only palette lookup: does NOT touch LRU order or hit/miss counters.
   */
  paletteFor(index: number, epoch: number): readonly [string, string] | null {
    const found = this.entries.find((e) => e.index === index && e.epoch === epoch);
    return found ? found.palette : null;
  }

  /**
   * Access an entry and promote it to MRU (tail of the queue).
   */
  get(index: number, epoch: number): RossiCachedPageMeta | null {
    const at = this.entries.findIndex((e) => e.index === index && e.epoch === epoch);
    if (at < 0) {
      this.misses += 1;
      return null;
    }
    const [entry] = this.entries.splice(at, 1);
    this.entries.push(entry);
    this.hits += 1;
    return { ...entry };
  }

  /**
   * Insert or update an entry on the raw/prefetch track without clobbering an
   * already-attached enhanced track or previously sampled ambient palette.
   */
  insert(input: RossiInsertPageInput): void {
    const next: RossiCachedPageMeta = {
      index: input.index,
      epoch: input.epoch,
      sourceSize: input.sourceSize ?? null,
      rawBytes: Math.max(0, input.rawBytes ?? 0),
      enhancedBytes: Math.max(0, input.enhancedBytes ?? 0),
      preRenderedRawBytes: Math.max(0, input.preRenderedRawBytes ?? 0),
      preRenderedEnhancedBytes: Math.max(0, input.preRenderedEnhancedBytes ?? 0),
      palette: input.palette ?? null,
    };

    const at = this.entries.findIndex((e) => e.index === next.index && e.epoch === next.epoch);
    if (at >= 0) {
      const [prev] = this.entries.splice(at, 1);
      next.sourceSize = next.sourceSize ?? prev.sourceSize;
      if (next.enhancedBytes === 0 && prev.enhancedBytes > 0) {
        next.enhancedBytes = prev.enhancedBytes;
      }
      if (next.preRenderedEnhancedBytes === 0 && prev.preRenderedEnhancedBytes > 0) {
        next.preRenderedEnhancedBytes = prev.preRenderedEnhancedBytes;
      }
      if (next.preRenderedRawBytes === 0 && prev.preRenderedRawBytes > 0) {
        next.preRenderedRawBytes = prev.preRenderedRawBytes;
      }
      if (next.palette === null && prev.palette !== null) {
        next.palette = prev.palette;
      }
    }

    this.entries.push(next);
    this.prefetched += 1;
    this.enforceLimits();
  }

  pin(index: number, epoch: number): void {
    this.pinned = { index, epoch };
    this.enforceLimits();
  }

  setBudgetBytes(bytes: number): void {
    this.limits = { ...this.limits, bytes: Math.max(0, Math.floor(bytes)) };
    this.enforceLimits();
  }

  clearPreRendered(): void {
    for (const entry of this.entries) {
      entry.preRenderedRawBytes = 0;
      entry.preRenderedEnhancedBytes = 0;
    }
  }

  clear(): void {
    this.entries = [];
    this.inFlight.clear();
    this.pinned = null;
  }

  /**
   * Respond to OS memory pressure without ever dropping the pinned page.
   * - `critical = true`: retain only the pinned page.
   * - `critical = false`: drop raw pixels on non-pinned entries that already
   *   have pre-rendered viewport frames, then cap entries to 4.
   */
  trimMemory(critical: boolean): number {
    const beforeEvicted = this.evicted;
    if (critical) {
      const kept: RossiCachedPageMeta[] = [];
      for (const entry of this.entries) {
        if (this.isPinned(entry.index, entry.epoch)) {
          kept.push(entry);
        } else {
          this.evicted += 1;
        }
      }
      this.entries = kept;
      return this.evicted - beforeEvicted;
    }

    for (const entry of this.entries) {
      if (!this.isPinned(entry.index, entry.epoch) && entry.preRenderedRawBytes > 0) {
        entry.rawBytes = 0;
      }
    }
    while (this.entries.length > ROSSI_CACHE_WARNING_MAX_PAGES) {
      const at = this.entries.findIndex((e) => !this.isPinned(e.index, e.epoch));
      if (at < 0) break;
      this.entries.splice(at, 1);
      this.evicted += 1;
    }
    return this.evicted - beforeEvicted;
  }

  /**
   * Evict enhanced-track buffers for entries in `epoch` outside `keepSet`.
   */
  evictEnhancedOutsideKeepSet(keepSet: readonly number[], epoch: number): number {
    const keep = new Set(keepSet);
    let cleared = 0;
    for (const entry of this.entries) {
      if (entry.epoch === epoch && !keep.has(entry.index)) {
        if (entry.enhancedBytes > 0 || entry.preRenderedEnhancedBytes > 0) {
          entry.enhancedBytes = 0;
          entry.preRenderedEnhancedBytes = 0;
          cleared += 1;
        }
      }
    }
    return cleared;
  }

  stats(): RossiCacheStats {
    const rawCount = this.entries.filter((e) => e.rawBytes > 0).length;
    const enhancedCount = this.entries.filter((e) => e.enhancedBytes > 0).length;
    const totalBytes = this.bytes();
    return {
      entryCount: this.entries.length,
      rawCount,
      enhancedCount,
      totalBytes,
      budgetBytes: this.limits.bytes,
      overBudgetBytes: Math.max(0, totalBytes - this.limits.bytes),
      hits: this.hits,
      misses: this.misses,
      prefetched: this.prefetched,
      evicted: this.evicted,
      inFlightCount: this.inFlight.size,
      pinnedKey: this.pinned ? makeCacheKey(this.pinned.index, this.pinned.epoch) : null,
      lruOrderKeys: this.entries.map((e) => makeCacheKey(e.index, e.epoch)),
    };
  }

  private enforceLimits(): void {
    let rawCount = this.entries.filter((e) => e.rawBytes > 0).length;
    for (const entry of this.entries) {
      if (rawCount <= this.limits.rawPages) break;
      if (
        !this.isPinned(entry.index, entry.epoch) &&
        entry.rawBytes > 0 &&
        entry.preRenderedRawBytes > 0
      ) {
        entry.rawBytes = 0;
        rawCount -= 1;
      }
    }

    while (this.entries.length > this.limits.pages || this.bytes() > this.limits.bytes) {
      const at = this.entries.findIndex((e) => !this.isPinned(e.index, e.epoch));
      if (at < 0) break;
      this.entries.splice(at, 1);
      this.evicted += 1;
    }
  }
}
