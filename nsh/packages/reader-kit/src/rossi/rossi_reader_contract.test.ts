import { describe, expect, test } from "bun:test";
import {
  ROSSI_PREFETCH_BACKWARD_WINDOW,
  ROSSI_PREFETCH_FORWARD_WINDOW,
  ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
  buildReaderDetailImagePayload,
  clampRossiPageIndex,
  clampRossiZoom,
  computePrefetchWindow,
  computeVirtualizedViewport,
  isStalePrefetchResult,
  normalizeRossiRotationDeg,
  resolveRossiBottomBarLayout,
  resolveRossiBottomBarMaxWidth,
  resolveRossiTopBarLayout,
  resolveVisibleSpreadIndices,
  selectNextPrefetchBatch,
  updateZoomPanIsolated,
  type RossiReaderIsolatedState,
  type RossiReaderPageMeta,
} from "./rossi_reader_contract";

function makePages(count: number, width = 1200, height = 1800): RossiReaderPageMeta[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p-${i}`,
    index: i,
    fileName: `ch01_${String(i + 1).padStart(3, "0")}.avif`,
    width,
    height,
    fileSizeBytes: 512_000,
    format: "avif",
    artistName: "Test Artist",
    tags: ["manga", "page"],
  }));
}

describe("resolveRossiTopBarLayout breakpoints", () => {
  test("mobile below 520dp uses two rows", () => {
    const layout = resolveRossiTopBarLayout(390, false);
    expect(layout.isMobile).toBe(true);
    expect(layout.isSingleRow).toBe(false);
    expect(layout.rowCount).toBe(2);
  });

  test("regular desktop splits between 880 and 1319 paneWidth, single row >= 1320", () => {
    const split = resolveRossiTopBarLayout(1000, false); // paneWidth = 1016
    expect(split.isMobile).toBe(false);
    expect(split.usesSpaciousSplitRow).toBe(true);
    expect(split.rowCount).toBe(2);

    const single = resolveRossiTopBarLayout(1320, false); // paneWidth = 1336
    expect(single.isSingleRow).toBe(true);
    expect(single.rowCount).toBe(1);
  });

  test("external actions split between 600 and 1559 paneWidth, single row >= 1560", () => {
    const split = resolveRossiTopBarLayout(1400, true); // paneWidth = 1416
    expect(split.usesSpaciousSplitRow).toBe(true);
    expect(split.isSingleRow).toBe(false);

    const single = resolveRossiTopBarLayout(1560, true); // paneWidth = 1576
    expect(single.isSingleRow).toBe(true);
    expect(single.rowCount).toBe(1);
  });
});

describe("resolveRossiBottomBarLayout & max width", () => {
  test("matches Rossi linear width clamp formula", () => {
    expect(resolveRossiBottomBarMaxWidth(390)).toBe(370);
    expect(resolveRossiBottomBarMaxWidth(600)).toBe(580);
    expect(resolveRossiBottomBarMaxWidth(1000)).toBe(760);
    expect(resolveRossiBottomBarMaxWidth(1920)).toBe(880);
  });

  test("adjusts button sizes and strip height across breakpoints", () => {
    const ultraNarrowExt = resolveRossiBottomBarLayout(360, true);
    expect(ultraNarrowExt.buttonSize).toBe(40);
    expect(ultraNarrowExt.fusedStripHeight).toBe(84);
    expect(ultraNarrowExt.moveSettingsToMoreMenu).toBe(true);

    const compact = resolveRossiBottomBarLayout(480, false);
    expect(compact.buttonSize).toBe(44);
    expect(compact.fusedStripHeight).toBe(84);
    expect(compact.moveSettingsToMoreMenu).toBe(false);

    const desktop = resolveRossiBottomBarLayout(1280, true);
    expect(desktop.buttonSize).toBe(48);
    expect(desktop.fusedStripHeight).toBe(92);
    expect(desktop.moveSettingsToMoreMenu).toBe(false);
  });
});

describe("neighbor prefetch window scheduler", () => {
  test("interleaves forward=8 and backward=4 around current page", () => {
    expect(ROSSI_PREFETCH_FORWARD_WINDOW).toBe(8);
    expect(ROSSI_PREFETCH_BACKWARD_WINDOW).toBe(4);
    const tasks = computePrefetchWindow(10, 30, { epoch: 2 });
    expect(tasks.length).toBe(12);
    expect(tasks.slice(0, 6).map((t) => t.pageIndex)).toEqual([11, 9, 12, 8, 13, 7]);
    expect(tasks.every((t) => t.epoch === 2)).toBe(true);
    expect(tasks.filter((t) => t.direction === "forward").length).toBe(8);
    expect(tasks.filter((t) => t.direction === "backward").length).toBe(4);
  });

  test("clamps at start and end edges and handles empty lists", () => {
    expect(computePrefetchWindow(0, 0)).toEqual([]);
    const startTasks = computePrefetchWindow(0, 3);
    expect(startTasks.map((t) => t.pageIndex)).toEqual([1, 2]);
    const endTasks = computePrefetchWindow(2, 3);
    expect(endTasks.map((t) => t.pageIndex)).toEqual([1, 0]);
  });

  test("caps online concurrency to 3 and deduplicates requested keys", () => {
    expect(ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY).toBe(3);
    const tasks = computePrefetchWindow(5, 20, { epoch: 7 });
    const requested = new Set<string>(["7:6"]);
    const batch = selectNextPrefetchBatch(tasks, requested);
    expect(batch.length).toBe(3);
    expect(batch.map((t) => t.pageIndex)).toEqual([4, 7, 3]);
    expect(isStalePrefetchResult(6, 7)).toBe(true);
    expect(isStalePrefetchResult(7, 7)).toBe(false);
  });
});

describe("virtualized viewport planner", () => {
  test("renders only visible + overscan window for 500-page strip", () => {
    const pages = makePages(500, 1000, 1500);
    const slice = computeVirtualizedViewport(pages, 12_000, 800, {
      viewportWidth: 800,
      overscanPx: 600,
      pageGapPx: 8,
    });
    expect(slice.visibleIndices.length).toBeGreaterThan(0);
    expect(slice.visibleIndices.length).toBeLessThan(10);
    expect(slice.offsetTopPx).toBeGreaterThan(0);
    expect(slice.offsetBottomPx).toBeGreaterThan(0);
    expect(slice.totalHeight).toBe(500 * 1200 + 499 * 8);
  });

  test("handles empty pages and missing dimensions without NaN/jitter", () => {
    const empty = computeVirtualizedViewport([], 0, 800);
    expect(empty.visibleIndices).toEqual([]);
    expect(empty.totalHeight).toBe(0);

    const noSizePages: RossiReaderPageMeta[] = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const slice = computeVirtualizedViewport(noSizePages, 0, 800, {
      estimatedPageHeight: 600,
      pageGapPx: 10,
    });
    expect(slice.heights).toEqual([600, 600, 600]);
    expect(slice.totalHeight).toBe(1820);
  });
});

describe("zoom/pan isolation and image detail payload", () => {
  test("transform updates increment only transformRevision and never chromeRevision", () => {
    const initial: RossiReaderIsolatedState = {
      pageIndex: 4,
      totalPages: 24,
      epoch: 1,
      transform: { zoom: 1, panX: 0, panY: 0, rotationDeg: 0 },
      chromeRevision: 3,
      transformRevision: 0,
    };

    const zoomed = updateZoomPanIsolated(initial, { zoom: 2.5, panX: -40, panY: 18 });
    expect(zoomed.transformRevision).toBe(1);
    expect(zoomed.chromeRevision).toBe(3);
    expect(zoomed.transform).toEqual({ zoom: 2.5, panX: -40, panY: 18, rotationDeg: 0 });

    const rotated = updateZoomPanIsolated(zoomed, { zoom: 99, rotationDeg: -90 });
    expect(rotated.transformRevision).toBe(2);
    expect(rotated.chromeRevision).toBe(3);
    expect(rotated.transform.zoom).toBe(8.0);
    expect(rotated.transform.rotationDeg).toBe(270);
  });

  test("clamp/normalize helpers and double-page RTL pairing", () => {
    expect(clampRossiPageIndex(-3, 10)).toBe(0);
    expect(clampRossiPageIndex(99, 10)).toBe(9);
    expect(clampRossiZoom(0.05)).toBe(0.5);
    expect(clampRossiZoom(20)).toBe(8.0);
    expect(normalizeRossiRotationDeg(450)).toBe(90);

    expect(resolveVisibleSpreadIndices(2, 10, true, false)).toEqual([2, 3]);
    expect(resolveVisibleSpreadIndices(2, 10, true, true)).toEqual([3, 2]);
    expect(resolveVisibleSpreadIndices(9, 10, true, true)).toEqual([8, 9].reverse());
  });

  test("buildReaderDetailImagePayload preserves exact viewport snapshot for NSH-62 adapter", () => {
    const [page] = makePages(1);
    const payload = buildReaderDetailImagePayload(page, 4, 24, {
      zoom: 1.75,
      panX: -42,
      panY: 18,
      rotationDeg: 90,
    });
    expect(payload.id).toBe("p-0");
    expect(payload.pageIndex).toBe(4);
    expect(payload.format).toBe("avif");
    expect(payload.viewport).toEqual({
      pageIndex: 4,
      totalPages: 24,
      zoom: 1.75,
      panX: -42,
      panY: 18,
      rotationDeg: 90,
    });
  });
});
