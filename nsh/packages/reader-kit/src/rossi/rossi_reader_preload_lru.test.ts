import { describe, expect, test } from "bun:test";
import {
  ROSSI_PREFETCH_BACKWARD_WINDOW,
  ROSSI_PREFETCH_FORWARD_WINDOW,
  ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
  computePrefetchWindow,
  computeVirtualizedViewport,
  isStalePrefetchResult,
  selectNextPrefetchBatch,
  type RossiReaderPageMeta,
} from "./rossi_reader_contract";
import {
  ROSSI_CACHE_DEFAULT_MAX_BYTES,
  ROSSI_CACHE_DEFAULT_MAX_PAGES,
  ROSSI_CACHE_DEFAULT_MAX_RAW_PAGES,
  ROSSI_CACHE_WARNING_MAX_PAGES,
  RossiPageLruCache,
  makeCacheKey,
} from "./rossi_reader_lru";

function makeVariablePages(count: number): RossiReaderPageMeta[] {
  return Array.from({ length: count }, (_, i) => {
    const height = i % 3 === 0 ? 1800 : i % 3 === 1 ? 1200 : 2400;
    return {
      id: `vp-${i}`,
      index: i,
      width: 1200,
      height,
      fileName: `page_${String(i + 1).padStart(4, "0")}.webp`,
    };
  });
}

describe("virtualized viewport window (Roselle GPUI parity)", () => {
  test("slices top, mid, and bottom scroll positions accurately with invariant totalHeight", () => {
    const pages = makeVariablePages(500);
    const viewportWidth = 800;
    const viewportHeight = 900;
    const overscanPx = 450;
    const pageGapPx = 8;

    const top = computeVirtualizedViewport(pages, 0, viewportHeight, {
      viewportWidth,
      overscanPx,
      pageGapPx,
    });
    expect(top.startIndex).toBe(0);
    expect(top.offsetTopPx).toBe(0);
    expect(top.visibleIndices.length).toBeGreaterThan(0);
    expect(top.visibleIndices.length).toBeLessThan(8);

    const midScroll = Math.floor(top.totalHeight / 2);
    const mid = computeVirtualizedViewport(pages, midScroll, viewportHeight, {
      viewportWidth,
      overscanPx,
      pageGapPx,
    });
    expect(mid.startIndex).toBeGreaterThan(100);
    expect(mid.endIndex).toBeLessThan(400);
    expect(mid.totalHeight).toBe(top.totalHeight);

    const spanHeight =
      mid.heights
        .slice(mid.startIndex, mid.endIndex + 1)
        .reduce((acc, h) => acc + h, 0) +
      Math.max(0, mid.endIndex - mid.startIndex) * pageGapPx;
    expect(mid.offsetTopPx + spanHeight + mid.offsetBottomPx).toBe(mid.totalHeight);

    const bottom = computeVirtualizedViewport(pages, top.totalHeight, viewportHeight, {
      viewportWidth,
      overscanPx,
      pageGapPx,
    });
    expect(bottom.endIndex).toBe(499);
    expect(bottom.offsetBottomPx).toBe(0);
  });

  test("clamps negative/NaN scrollY and falls back cleanly on missing or partial dimensions", () => {
    const pages: RossiReaderPageMeta[] = [
      { id: "p0" },
      { id: "p1", height: 950 },
      { id: "p2", width: 0, height: 1200 },
      { id: "p3", width: 1000, height: 500 },
    ];
    const slice = computeVirtualizedViewport(pages, -999, 800, {
      viewportWidth: 1000,
      estimatedPageHeight: 720,
      pageGapPx: 6,
      overscanPx: 0,
    });
    expect(slice.startIndex).toBe(0);
    // When width is 0 (falsy), `computeVirtualizedViewport` takes `!page.width` and uses `page.height` (1200).
    expect(slice.heights).toEqual([720, 950, 1200, 500]);
    expect(slice.totalHeight).toBe(720 + 950 + 1200 + 500 + 3 * 6);

    const nanSlice = computeVirtualizedViewport(pages, Number.NaN, Number.NaN, {
      estimatedPageHeight: 600,
      pageGapPx: 0,
    });
    expect(nanSlice.startIndex).toBe(0);
    expect(Number.isFinite(nanSlice.totalHeight)).toBe(true);
  });

  test("supports zero overscan and single-page strip", () => {
    const single = makeVariablePages(1);
    const slice = computeVirtualizedViewport(single, 0, 800, {
      viewportWidth: 600,
      overscanPx: 0,
      pageGapPx: 12,
    });
    expect(slice.visibleIndices).toEqual([0]);
    expect(slice.offsetTopPx).toBe(0);
    expect(slice.offsetBottomPx).toBe(0);
    expect(slice.totalHeight).toBe(900); // (1800 / 1200) * 600
  });
});

describe("neighbor prefetch window scheduling", () => {
  test("interleaves forward=8 and backward=4 with optional current page priority 0", () => {
    const tasks = computePrefetchWindow(12, 40, {
      epoch: 3,
      includeCurrent: true,
    });
    expect(tasks.length).toBe(1 + ROSSI_PREFETCH_FORWARD_WINDOW + ROSSI_PREFETCH_BACKWARD_WINDOW);
    expect(tasks[0]).toEqual({
      pageIndex: 12,
      direction: "current",
      distance: 0,
      priority: 0,
      epoch: 3,
    });
    expect(tasks.slice(1, 9).map((t) => t.pageIndex)).toEqual([13, 11, 14, 10, 15, 9, 16, 8]);
    expect(tasks.slice(9).map((t) => t.pageIndex)).toEqual([17, 18, 19, 20]);
  });

  test("respects online concurrency cap=3, deduplication, and epoch isolation", () => {
    const tasks = computePrefetchWindow(10, 30, { epoch: 5 });
    const requested = new Set<string>([
      makeCacheKey(11, 5),
      makeCacheKey(9, 4), // different epoch must NOT block epoch 5 page 9
    ]);
    const batch1 = selectNextPrefetchBatch(tasks, requested, ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY);
    expect(batch1.map((t) => t.pageIndex)).toEqual([9, 12, 8]);

    for (const t of batch1) requested.add(makeCacheKey(t.pageIndex, t.epoch));
    const batch2 = selectNextPrefetchBatch(tasks, requested);
    expect(batch2.map((t) => t.pageIndex)).toEqual([13, 7, 14]);

    expect(isStalePrefetchResult(4, 5)).toBe(true);
    expect(isStalePrefetchResult(5, 5)).toBe(false);
    expect(selectNextPrefetchBatch(tasks, requested, 0)).toEqual([]);
  });

  test("handles single-page book and boundary clamping", () => {
    expect(computePrefetchWindow(0, 1)).toEqual([]);
    expect(computePrefetchWindow(0, 1, { includeCurrent: true }).map((t) => t.pageIndex)).toEqual([0]);
    expect(computePrefetchWindow(100, 5, { forwardWindow: 8, backwardWindow: 4 }).map((t) => t.pageIndex)).toEqual([
      3, 2, 1, 0,
    ]);
  });
});

describe("RossiPageLruCache (Roselle/Rossi GPUI PageCache parity)", () => {
  test("uses exact default limits (16 pages, 3 raw pages, 1 GiB)", () => {
    const cache = new RossiPageLruCache();
    expect(cache.getLimits()).toEqual({
      pages: ROSSI_CACHE_DEFAULT_MAX_PAGES,
      rawPages: ROSSI_CACHE_DEFAULT_MAX_RAW_PAGES,
      bytes: ROSSI_CACHE_DEFAULT_MAX_BYTES,
    });
    expect(ROSSI_CACHE_DEFAULT_MAX_PAGES).toBe(16);
    expect(ROSSI_CACHE_DEFAULT_MAX_RAW_PAGES).toBe(3);
    expect(ROSSI_CACHE_DEFAULT_MAX_BYTES).toBe(1024 * 1024 * 1024);
  });

  test("promotes accessed entries to MRU and read-only paletteFor does not perturb LRU order", () => {
    const cache = new RossiPageLruCache({ pages: 3, rawPages: 3, bytes: 10_000 });
    cache.insert({ index: 0, epoch: 1, rawBytes: 100, palette: ["#111111", "#222222"] });
    cache.insert({ index: 1, epoch: 1, rawBytes: 100 });
    cache.insert({ index: 2, epoch: 1, rawBytes: 100 });

    // Read-only palette lookup must not move page 0 to MRU or affect hits
    expect(cache.paletteFor(0, 1)).toEqual(["#111111", "#222222"]);
    expect(cache.stats().hits).toBe(0);
    expect(cache.stats().lruOrderKeys).toEqual(["1:0", "1:1", "1:2"]);

    // Actual get() promotes page 0 to tail (MRU)
    expect(cache.get(0, 1)?.index).toBe(0);
    expect(cache.stats().hits).toBe(1);
    expect(cache.stats().lruOrderKeys).toEqual(["1:1", "1:2", "1:0"]);

    // Miss increments misses without reordering
    expect(cache.get(99, 1)).toBeNull();
    expect(cache.stats().misses).toBe(1);

    // Inserting page 3 evicts page 1 (LRU), keeping 2, 0, 3
    cache.insert({ index: 3, epoch: 1, rawBytes: 100 });
    expect(cache.has(1, 1)).toBe(false);
    expect(cache.stats().evicted).toBe(1);
    expect(cache.stats().lruOrderKeys).toEqual(["1:2", "1:0", "1:3"]);
  });

  test("trims excess raw_pixels beyond raw_pages=3 when pre-rendered frame exists, skipping pinned", () => {
    const cache = new RossiPageLruCache({ pages: 16, rawPages: 3, bytes: 100_000 });
    cache.insert({ index: 0, epoch: 1, rawBytes: 1000, preRenderedRawBytes: 200, sourceSize: [1200, 1800] });
    cache.pin(0, 1);
    cache.insert({ index: 1, epoch: 1, rawBytes: 1000, preRenderedRawBytes: 200 });
    cache.insert({ index: 2, epoch: 1, rawBytes: 1000, preRenderedRawBytes: 200 });
    cache.insert({ index: 3, epoch: 1, rawBytes: 1000, preRenderedRawBytes: 200 });

    const s = cache.stats();
    expect(s.entryCount).toBe(4);
    expect(s.rawCount).toBe(3);
    // Pinned page 0 keeps its raw pixels; oldest non-pinned page 1 is downgraded
    expect(cache.get(0, 1)?.rawBytes).toBe(1000);
    expect(cache.get(0, 1)?.sourceSize).toEqual([1200, 1800]);
    expect(cache.get(1, 1)?.rawBytes).toBe(0);
    expect(cache.get(1, 1)?.preRenderedRawBytes).toBe(200);
  });

  test("protects pinned page under byte-budget eviction and reports overBudgetBytes", () => {
    const cache = new RossiPageLruCache({ pages: 16, rawPages: 16, bytes: 500 });
    cache.insert({ index: 0, epoch: 1, rawBytes: 300 });
    cache.pin(0, 1);
    cache.insert({ index: 1, epoch: 1, rawBytes: 300 });
    // Over 500B budget -> evicts non-pinned page 1
    expect(cache.has(0, 1)).toBe(true);
    expect(cache.has(1, 1)).toBe(false);
    expect(cache.overBudgetBytes()).toBe(0);

    // Tightening budget below pinned page size retains pinned and reports overBudgetBytes
    cache.setBudgetBytes(200);
    expect(cache.has(0, 1)).toBe(true);
    expect(cache.overBudgetBytes()).toBe(100);
  });

  test("raw insert preserves existing enhanced track, pre-rendered frames, sourceSize, and palette", () => {
    const cache = new RossiPageLruCache();
    cache.insert({
      index: 7,
      epoch: 2,
      sourceSize: [2400, 3600],
      enhancedBytes: 8000,
      preRenderedEnhancedBytes: 1200,
      palette: ["#abcdef", "#123456"],
    });

    // Late prefetch raw insert arrives for the same (index, epoch)
    cache.insert({
      index: 7,
      epoch: 2,
      rawBytes: 2000,
    });

    const entry = cache.get(7, 2);
    expect(entry).not.toBeNull();
    expect(entry?.rawBytes).toBe(2000);
    expect(entry?.enhancedBytes).toBe(8000);
    expect(entry?.preRenderedEnhancedBytes).toBe(1200);
    expect(entry?.sourceSize).toEqual([2400, 3600]);
    expect(entry?.palette).toEqual(["#abcdef", "#123456"]);
  });

  test("trimMemory warning caps to 4 entries & drops raw pixels with frames; critical keeps only pinned", () => {
    const cache = new RossiPageLruCache({ pages: 16, rawPages: 16, bytes: 1_000_000 });
    for (let i = 0; i < 6; i++) {
      cache.insert({ index: i, epoch: 1, rawBytes: 1000, preRenderedRawBytes: 250 });
    }
    cache.pin(1, 1);

    const warnEvicted = cache.trimMemory(false);
    expect(warnEvicted).toBe(2);
    expect(cache.stats().entryCount).toBe(ROSSI_CACHE_WARNING_MAX_PAGES);
    expect(cache.has(1, 1)).toBe(true);
    expect(cache.get(1, 1)?.rawBytes).toBe(1000);
    // Non-pinned surviving entries lost rawBytes while keeping pre-rendered frame
    expect(cache.get(3, 1)?.rawBytes).toBe(0);
    expect(cache.get(3, 1)?.preRenderedRawBytes).toBe(250);

    const critEvicted = cache.trimMemory(true);
    expect(critEvicted).toBe(3);
    expect(cache.stats().entryCount).toBe(1);
    expect(cache.has(1, 1)).toBe(true);
  });

  test("evictEnhancedOutsideKeepSet, clearPreRendered, inFlight, and clear work cleanly", () => {
    const cache = new RossiPageLruCache();
    cache.insert({ index: 0, epoch: 1, rawBytes: 100, enhancedBytes: 500, preRenderedEnhancedBytes: 200 });
    cache.insert({ index: 1, epoch: 1, rawBytes: 100, enhancedBytes: 500, preRenderedEnhancedBytes: 200 });
    cache.insert({ index: 2, epoch: 2, rawBytes: 100, enhancedBytes: 500, preRenderedEnhancedBytes: 200 });

    const cleared = cache.evictEnhancedOutsideKeepSet([1], 1);
    expect(cleared).toBe(1);
    expect(cache.get(0, 1)?.enhancedBytes).toBe(0);
    expect(cache.get(1, 1)?.enhancedBytes).toBe(500);
    // Different epoch untouched
    expect(cache.get(2, 2)?.enhancedBytes).toBe(500);

    expect(cache.markInFlight(4, 1)).toBe(true);
    expect(cache.markInFlight(4, 1)).toBe(false);
    expect(cache.isInFlight(4, 1)).toBe(true);
    cache.clearInFlight(4, 1);
    expect(cache.isInFlight(4, 1)).toBe(false);

    cache.clearPreRendered();
    expect(cache.get(1, 1)?.preRenderedEnhancedBytes).toBe(0);
    expect(cache.get(1, 1)?.enhancedBytes).toBe(500);

    cache.clear();
    expect(cache.stats().entryCount).toBe(0);
    expect(cache.stats().pinnedKey).toBeNull();
  });
});

describe("integrated viewport -> prefetch -> LRU simulation", () => {
  test("rapid scrolling keeps pinned current page alive and respects max pages budget", () => {
    const pages = makeVariablePages(60);
    const cache = new RossiPageLruCache({ pages: 16, rawPages: 3, bytes: 100_000_000 });
    const epoch = 10;

    for (const scrollY of [0, 5_000, 15_000, 25_000]) {
      const vp = computeVirtualizedViewport(pages, scrollY, 900, {
        viewportWidth: 800,
        overscanPx: 450,
      });
      const anchor = vp.visibleIndices[0];
      cache.insert({
        index: anchor,
        epoch,
        rawBytes: 2000,
        preRenderedRawBytes: 500,
        sourceSize: [1200, 1800],
      });
      cache.pin(anchor, epoch);

      const tasks = computePrefetchWindow(anchor, pages.length, { epoch });
      const requested = new Set<string>();
      const batch = selectNextPrefetchBatch(tasks, requested);
      for (const task of batch) {
        cache.insert({
          index: task.pageIndex,
          epoch: task.epoch,
          rawBytes: 2000,
          preRenderedRawBytes: 500,
        });
      }

      expect(cache.has(anchor, epoch)).toBe(true);
      expect(cache.stats().entryCount).toBeLessThanOrEqual(16);
      expect(cache.stats().rawCount).toBeLessThanOrEqual(3);
    }
  });
});
