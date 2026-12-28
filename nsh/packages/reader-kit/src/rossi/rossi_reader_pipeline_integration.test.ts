/**
 * End-to-end integration tests for the Roselle/Rossi NSH Reader full chain (NSH-61 + NSH-62):
 *   Prefetch/LRU (`rossi_reader_lru.ts`)
 *   -> Virtualized viewport & Pagination (paged / double-page / RTL / vertical)
 *   -> Isolated Zoom/Pan (`chromeRevision` frozen, `transformRevision` incremented)
 *   -> Image Tap -> Detail Adapter (`PtiloReaderDetailAdapter` contract)
 *   -> Desktop 4-mode sidebar / Mobile fullscreen Predictive Back
 *   -> Jump-to-page & Viewport Restore round-trip
 *   -> Static source-wiring audit of `RossiReaderView.tsx`, `RossiReaderSurface.tsx`, `PtiloReaderDetailAdapter.tsx`
 */

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ROSSI_PREFETCH_BACKWARD_WINDOW,
  ROSSI_PREFETCH_FORWARD_WINDOW,
  ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
  buildReaderDetailImagePayload,
  clampRossiPageIndex,
  computePrefetchWindow,
  computeVirtualizedViewport,
  isStalePrefetchResult,
  resolveVisibleSpreadIndices,
  selectNextPrefetchBatch,
  updateZoomPanIsolated,
  type RossiReaderIsolatedState,
  type RossiReaderPageMeta,
} from "./rossi_reader_contract";
import { RossiPageLruCache } from "./rossi_reader_lru";
import {
  closeReaderImageDetail,
  createInitialReaderDetailState,
  isReaderDetailMobileLayout,
  jumpReaderDetailToPage,
  openReaderImageDetail,
  resolveReaderDetailBackStep,
  toggleReaderDetailBookmark,
  updateReaderDetailSidebar,
  updateReaderDetailTransform,
  type ReaderDetailImageItem,
} from "../../../venire-ui/src/components/detail/reader_detail_adapter_contract";
import { resolveSidebarModePolicy } from "../../../venire-ui/src/components/detail/detail_sidebar_modes_contract";

const ROSSI_DIR = resolve(import.meta.dir);
const DETAIL_DIR = resolve(import.meta.dir, "../../../venire-ui/src/components/detail");

function buildComicPages(count: number): RossiReaderPageMeta[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `comic-p-${String(i + 1).padStart(3, "0")}`,
    index: i,
    title: `第 ${i + 1} 页`,
    src: `file:///cache/comic/p_${i + 1}.avif`,
    fileName: `p_${String(i + 1).padStart(3, "0")}.avif`,
    width: 1200,
    height: i % 3 === 0 ? 1800 : 1600,
    fileSizeBytes: 512_000 + i * 1024,
    format: "avif",
    artistName: "Roselle Artist",
    tags: ["manga", i % 2 === 0 ? "spread" : "single"],
    sourceUrl: `https://example.invalid/work/1/page/${i + 1}`,
    bookmarked: i === 2,
  }));
}

function toDetailItem(
  payload: ReturnType<typeof buildReaderDetailImagePayload>,
): ReaderDetailImageItem {
  return {
    id: payload.id,
    pageIndex: payload.pageIndex,
    title: payload.title,
    src: payload.src,
    fileName: payload.fileName,
    width: payload.width,
    height: payload.height,
    fileSizeBytes: payload.fileSizeBytes,
    format: payload.format,
    artistName: payload.artistName,
    tags: payload.tags,
    sourceUrl: payload.sourceUrl,
    bookmarked: payload.bookmarked,
  };
}

describe("NSH-62 full-chain integration: preload -> paginate -> zoom -> detail -> restore", () => {
  test("paged navigation + neighbor prefetch + LRU pinning + stale epoch drop", () => {
    const pages = buildComicPages(30);
    const lru = new RossiPageLruCache({
      pages: 16,
      rawPages: 3,
      bytes: 64 * 1024 * 1024,
    });
    const requestedKeys = new Set<string>();
    const epoch = 1;

    // Start at page 5
    const win = computePrefetchWindow(5, pages.length, {
      forwardWindow: ROSSI_PREFETCH_FORWARD_WINDOW,
      backwardWindow: ROSSI_PREFETCH_BACKWARD_WINDOW,
      epoch,
      includeCurrent: true,
    });
    expect(win[0]).toEqual({
      pageIndex: 5,
      direction: "current",
      distance: 0,
      priority: 0,
      epoch,
    });
    expect(win.filter((t) => t.direction === "forward").length).toBe(8);
    expect(win.filter((t) => t.direction === "backward").length).toBe(4);

    // First batch capped at online concurrency 3
    const batch1 = selectNextPrefetchBatch(win, requestedKeys, ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY);
    expect(batch1.map((t) => t.pageIndex)).toEqual([5, 6, 4]);
    for (const task of batch1) {
      requestedKeys.add(`${task.epoch}:${task.pageIndex}`);
      expect(lru.markInFlight(task.pageIndex, task.epoch)).toBe(true);
      lru.insert({
        index: task.pageIndex,
        epoch: task.epoch,
        rawBytes: 1024 * 1024,
        preRenderedRawBytes: 0,
        sourceSize: [pages[task.pageIndex].width!, pages[task.pageIndex].height!],
      });
      lru.clearInFlight(task.pageIndex, task.epoch);
    }

    // Pin current visible page 5 before zooming & opening detail
    lru.pin(5, epoch);
    expect(lru.get(5, epoch)).not.toBeNull();

    // Switch epoch (e.g. re-sort or comic switch): stale result from epoch 1 must be ignored
    const nextEpoch = 2;
    expect(isStalePrefetchResult(batch1[0].epoch, nextEpoch)).toBe(true);
    expect(isStalePrefetchResult(nextEpoch, nextEpoch)).toBe(false);

    // Memory critical trim keeps pinned page 5 alive for instant return from detail
    lru.trimMemory(true);
    expect(lru.get(5, epoch)).not.toBeNull();
    expect(lru.get(6, epoch)).toBeNull();
    expect(lru.get(4, epoch)).toBeNull();
  });

  test("double-page RTL spread + isolated zoom -> tap image -> desktop 4-mode detail -> return exact viewport", () => {
    const pages = buildComicPages(24);
    const spread = resolveVisibleSpreadIndices(5, pages.length, true, true);
    expect(spread).toEqual([5, 4]); // RTL pair (4,5) rendered [5, 4]

    let readerState: RossiReaderIsolatedState = {
      pageIndex: 5,
      totalPages: pages.length,
      epoch: 3,
      transform: { zoom: 1.0, panX: 0, panY: 0, rotationDeg: 0 },
      chromeRevision: 10,
      transformRevision: 0,
    };

    // High-frequency zoom/pan sequence keeps chromeRevision frozen
    readerState = updateZoomPanIsolated(readerState, { zoom: 1.5, panX: -30, panY: 12 });
    readerState = updateZoomPanIsolated(readerState, { zoom: 2.5, panX: -96, panY: 44, rotationDeg: 90 });
    expect(readerState.chromeRevision).toBe(10);
    expect(readerState.transformRevision).toBe(2);

    // Tap active page 5 to open image detail
    const payload = buildReaderDetailImagePayload(
      pages[readerState.pageIndex],
      readerState.pageIndex,
      readerState.totalPages,
      readerState.transform,
    );
    expect(payload.id).toBe("comic-p-006");
    expect(payload.viewport).toEqual({
      pageIndex: 5,
      totalPages: 24,
      zoom: 2.5,
      panX: -96,
      panY: 44,
      rotationDeg: 90,
    });

    // Open desktop sidebar detail, cycle modes, zoom/rotate inside detail, bookmark
    let detailState = openReaderImageDetail(
      createInitialReaderDetailState({ sidebarMode: "dockedRight" }),
      toDetailItem(payload),
      payload.viewport,
    );
    expect(detailState.open).toBe(true);
    expect(detailState.sidebarExpanded).toBe(true);

    for (const mode of ["dockedLeft", "floatingCenter", "fullFloating", "dockedRight"] as const) {
      detailState = updateReaderDetailSidebar(detailState, { mode, width: 420 });
      const policy = resolveSidebarModePolicy({
        mode,
        expanded: detailState.sidebarExpanded,
        availableWidth: 1440,
        sidebarWidth: detailState.sidebarWidth,
      });
      expect(policy.effectiveMode).toBe(mode);
    }

    detailState = updateReaderDetailTransform(detailState, { zoom: 4.0, rotationDeg: 180 });
    detailState = toggleReaderDetailBookmark(detailState, payload.id);
    expect(detailState.bookmarkedIds).toContain(payload.id);

    // Predictive Back 2-step on desktop collapses first, closes second, preserving original zoom/pan/rotation
    const step1 = resolveReaderDetailBackStep(detailState, {
      isMobile: false,
      collapseBeforeClose: true,
    });
    expect(step1.consumed).toBe(true);
    expect(step1.action).toBe("collapse_sidebar");
    expect(step1.restoredViewport).toBeNull();

    const step2 = resolveReaderDetailBackStep(step1.nextState, {
      isMobile: false,
      collapseBeforeClose: true,
    });
    expect(step2.consumed).toBe(true);
    expect(step2.action).toBe("close_detail");
    expect(step2.restoredViewport).toEqual({
      pageIndex: 5,
      totalPages: 24,
      zoom: 2.5,
      panX: -96,
      panY: 44,
      rotationDeg: 90,
    });
  });

  test("vertical webtoon scroll slice -> tap page -> mobile fullscreen Predictive Back -> jump to page", () => {
    const pages = buildComicPages(120);
    const slice = computeVirtualizedViewport(pages, 18_000, 844, {
      viewportWidth: 390,
      overscanPx: 600,
    });
    expect(slice.visibleIndices.length).toBeGreaterThan(0);
    expect(slice.visibleIndices.length).toBeLessThan(20);
    expect(slice.offsetTopPx).toBeGreaterThan(0);
    expect(slice.offsetBottomPx).toBeGreaterThan(0);

    const tappedIndex = slice.visibleIndices[Math.floor(slice.visibleIndices.length / 2)];
    const clamped = clampRossiPageIndex(tappedIndex, pages.length);
    const payload = buildReaderDetailImagePayload(pages[clamped], clamped, pages.length, {
      zoom: 1.25,
      panX: 0,
      panY: -20,
      rotationDeg: 0,
    });

    expect(isReaderDetailMobileLayout(390)).toBe(true);
    let detailState = openReaderImageDetail(
      createInitialReaderDetailState(),
      toDetailItem(payload),
      payload.viewport,
    );

    // Jump from detail to page 88 (clamped inside 0..119), preserving zoom/pan/rotation
    const jumped = jumpReaderDetailToPage(detailState, 88);
    expect(jumped.targetPageIndex).toBe(88);
    detailState = jumped.nextState;

    // Mobile Predictive Back closes fullscreen immediately and returns updated viewport
    const back = resolveReaderDetailBackStep(detailState, { isMobile: true });
    expect(back.consumed).toBe(true);
    expect(back.action).toBe("close_mobile_fullscreen");
    expect(back.restoredViewport).toEqual({
      pageIndex: 88,
      totalPages: 120,
      zoom: 1.25,
      panX: 0,
      panY: -20,
      rotationDeg: 0,
    });

    // Closing an already-closed session yields to Reader
    const afterClose = closeReaderImageDetail(back.nextState);
    expect(afterClose.restoredViewport).toBeNull();
    expect(afterClose.nextState.lastBackAction).toBe("yield_to_reader");
  });
});

describe("NSH-62 static source wiring audit", () => {
  test("RossiReaderView wires prefetch, isolated surface transform ref, and detail callback", () => {
    const viewSrc = readFileSync(resolve(ROSSI_DIR, "RossiReaderView.tsx"), "utf8");
    expect(viewSrc).toContain("computePrefetchWindow");
    expect(viewSrc).toContain("selectNextPrefetchBatch");
    expect(viewSrc).toContain("onPrefetchRequest");
    expect(viewSrc).toContain("latestTransform.current = transform");
    expect(viewSrc).toContain("onImageTapDetail");
    expect(viewSrc).toContain("onOpenDetail={props.onImageTapDetail ? openCurrentPageDetail : undefined}");
    expect(viewSrc).not.toContain("numberOfLines");
    expect(viewSrc).not.toContain("<svg");
  });

  test("RossiReaderSurface wires virtualized scroll, isolated zoom signals, native GPU slot, and image tap detail", () => {
    const surfaceSrc = readFileSync(resolve(ROSSI_DIR, "RossiReaderSurface.tsx"), "utf8");
    expect(surfaceSrc).toContain("computeVirtualizedViewport");
    expect(surfaceSrc).toContain("buildReaderDetailImagePayload");
    expect(surfaceSrc).toContain("renderNativeGpuHost");
    expect(surfaceSrc).toContain("rossi-page-detail-btn-");
    expect(surfaceSrc).toContain("rossi-zoom-in-btn");
    expect(surfaceSrc).toContain("rossi-zoom-out-btn");
    expect(surfaceSrc).toContain("rossi-zoom-reset-btn");
    expect(surfaceSrc).not.toContain("numberOfLines");
    expect(surfaceSrc).not.toContain("<svg");
  });

  test("PtiloReaderDetailAdapter wires desktop 4-mode sidebar and mobile Predictive Back without remounting readerContent", () => {
    const adapterSrc = readFileSync(resolve(DETAIL_DIR, "PtiloReaderDetailAdapter.tsx"), "utf8");
    expect(adapterSrc).toContain("PtiloDetailSidebarModes");
    expect(adapterSrc).toContain("VenireFloatingBackButton");
    expect(adapterSrc).toContain("isReaderDetailMobileLayout");
    expect(adapterSrc).toContain("background={props.readerContent}");
    expect(adapterSrc).toContain("reader-detail-mobile-reader-bg");
    expect(adapterSrc).not.toContain("numberOfLines");
    expect(adapterSrc).not.toContain("<svg");
  });
});
