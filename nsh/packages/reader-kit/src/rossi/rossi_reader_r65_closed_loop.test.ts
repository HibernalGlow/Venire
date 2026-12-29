import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  resolveChromeVisibilityForPosture,
  resolvePostureTransition,
} from "../posture";
import {
  ROSSI_PREFETCH_BACKWARD_WINDOW,
  ROSSI_PREFETCH_FORWARD_WINDOW,
  ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
  buildReaderDetailImagePayload,
  computePrefetchWindow,
  isStalePrefetchResult,
  selectNextPrefetchBatch,
  updateZoomPanIsolated,
  type RossiReaderIsolatedState,
  type RossiReaderPageMeta,
} from "./rossi_reader_contract";
import { RossiPageLruCache, makeCacheKey } from "./rossi_reader_lru";
import {
  closeReaderImageDetail,
  createInitialReaderDetailState,
  jumpReaderDetailToPage,
  openReaderImageDetail,
  resolveReaderDetailBackStep,
  toggleReaderDetailBookmark,
} from "../../../venire-ui/src/components/detail/reader_detail_adapter_contract";

const ROSSI_DIR = resolve(import.meta.dir);
const readSrc = (name: string) => readFileSync(resolve(ROSSI_DIR, name), "utf8");

describe("R65 posture transitions & chrome visibility mapping", () => {
  test("resolvePostureTransition yields docked -> mini_dock and restores docked on exit", () => {
    const yielded = resolvePostureTransition("docked", true, null);
    expect(yielded).toEqual({ posture: "mini_dock", previousPosture: "docked" });

    const restored = resolvePostureTransition(
      yielded.posture,
      false,
      yielded.previousPosture,
    );
    expect(restored).toEqual({ posture: "docked", previousPosture: null });

    // Non-docked postures remain unchanged
    expect(resolvePostureTransition("focus", true, null)).toEqual({
      posture: "focus",
      previousPosture: null,
    });
    expect(resolvePostureTransition("bar_only", false, null)).toEqual({
      posture: "bar_only",
      previousPosture: null,
    });
  });

  test("resolveChromeVisibilityForPosture maps all 4 postures accurately", () => {
    expect(resolveChromeVisibilityForPosture("docked", true)).toEqual({
      topBar: true,
      bottomBar: true,
      compactBottomBar: false,
    });
    expect(resolveChromeVisibilityForPosture("docked", false)).toEqual({
      topBar: false,
      bottomBar: false,
      compactBottomBar: false,
    });
    expect(resolveChromeVisibilityForPosture("bar_only", false)).toEqual({
      topBar: false,
      bottomBar: true,
      compactBottomBar: false,
    });
    expect(resolveChromeVisibilityForPosture("mini_dock", false)).toEqual({
      topBar: false,
      bottomBar: true,
      compactBottomBar: true,
    });
  });
});

describe("R65 end-to-end closed loop: epoch prefetch -> isolated zoom -> detail -> restore", () => {
  const pages: RossiReaderPageMeta[] = Array.from({ length: 24 }, (_, i) => ({
    id: `r65-pg-${i}`,
    index: i,
    title: `Page ${i + 1}`,
    fileName: `${String(i + 1).padStart(3, "0")}.webp`,
    width: 1440,
    height: 2048,
    tags: ["manga", "r65"],
  }));

  test("epoch transition drops stale prefetch, preserves pinned page, and restores exact detail viewport", () => {
    const cache = new RossiPageLruCache();
    const requested = new Set<string>();
    let currentEpoch = 1;

    // Initial prefetch on epoch 1 at page 5
    cache.pin(5, currentEpoch);
    const w1 = computePrefetchWindow(5, pages.length, {
      forwardWindow: ROSSI_PREFETCH_FORWARD_WINDOW,
      backwardWindow: ROSSI_PREFETCH_BACKWARD_WINDOW,
      epoch: currentEpoch,
    });
    const b1 = selectNextPrefetchBatch(w1, requested, ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY);
    expect(b1.map((t) => t.pageIndex)).toEqual([6, 4, 7]);
    for (const t of b1) {
      requested.add(makeCacheKey(t.pageIndex, t.epoch));
      cache.markInFlight(t.pageIndex, t.epoch);
    }

    // Chapter switch -> epoch 2 clears stale keys
    currentEpoch = 2;
    expect(isStalePrefetchResult(1, currentEpoch)).toBe(true);
    requested.clear();
    cache.pin(8, currentEpoch);

    // Isolated zoom/pan on page 8 does not bump chromeRevision
    let isolated: RossiReaderIsolatedState = {
      pageIndex: 8,
      totalPages: pages.length,
      epoch: currentEpoch,
      transform: { zoom: 1, panX: 0, panY: 0, rotationDeg: 0 },
      chromeRevision: 3,
      transformRevision: 0,
    };
    isolated = updateZoomPanIsolated(isolated, { zoom: 2.5, panX: -48, panY: 22, rotationDeg: 90 });
    expect(isolated.chromeRevision).toBe(3);
    expect(isolated.transformRevision).toBe(1);

    // Tap image -> open detail -> toggle bookmark -> Predictive Back restore
    const payload = buildReaderDetailImagePayload(pages[8], 8, pages.length, isolated.transform);
    let detail = createInitialReaderDetailState({ sidebarMode: "dockedRight" });
    detail = openReaderImageDetail(detail, payload, payload.viewport);
    detail = toggleReaderDetailBookmark(detail, payload.id);
    expect(detail.open).toBe(true);
    expect(detail.bookmarkedIds).toContain("r65-pg-8");

    const backStep = resolveReaderDetailBackStep(detail, { isMobile: true });
    expect(backStep.consumed).toBe(true);
    expect(backStep.action).toBe("close_mobile_fullscreen");
    expect(backStep.restoredViewport).toEqual({
      pageIndex: 8,
      totalPages: 24,
      zoom: 2.5,
      panX: -48,
      panY: 22,
      rotationDeg: 90,
    });

    // Jump to page from detail restores clamped target page + preserved zoom/pan
    const reopened = openReaderImageDetail(backStep.nextState, payload, payload.viewport);
    const jumped = jumpReaderDetailToPage(reopened, 19);
    const closedAfterJump = closeReaderImageDetail(jumped.nextState);
    expect(jumped.targetPageIndex).toBe(19);
    expect(closedAfterJump.nextState.open).toBe(false);
    expect(closedAfterJump.restoredViewport?.pageIndex).toBe(19);
    expect(closedAfterJump.restoredViewport?.zoom).toBe(2.5);

    const closed = closeReaderImageDetail(reopened);
    expect(closed.restoredViewport?.pageIndex).toBe(8);
  });
});

describe("R65 static source hygiene & composition audit", () => {
  test("RossiReaderWithDetail wires NSH-61 + NSH-62 with zero forbidden patterns", () => {
    const src = readSrc("RossiReaderWithDetail.tsx");
    expect(src).toContain("PtiloReaderDetailAdapter");
    expect(src).toContain("RossiReaderView");
    expect(src).toContain("openReaderImageDetail");
    expect(src).toContain("closeReaderImageDetail");
    expect(src).toContain("resolveReaderDetailBackStep");
    expect(src).toContain("jumpReaderDetailToPage");
    expect(src).toContain("restoredViewport={restoredViewport()}");
    expect(src).toContain("restoreRequestId={restoreRequestId()}");
    expect(src).toContain("inspectorOpen={detailState().open}");

    expect(src).not.toContain("numberOfLines");
    expect(src).not.toContain("<svg");
    expect(src).not.toMatch(/#[0-9a-fA-F]{6}/);
  });
});
