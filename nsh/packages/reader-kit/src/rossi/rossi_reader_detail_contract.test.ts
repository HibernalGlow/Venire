import { describe, expect, test } from "bun:test";
import {
  buildReaderDetailImagePayload,
  updateZoomPanIsolated,
  type RossiReaderIsolatedState,
  type RossiReaderPageMeta,
} from "./rossi_reader_contract";
import {
  DETAIL_SIDEBAR_MAX_WIDTH,
  DETAIL_SIDEBAR_MIN_WIDTH,
  computeSidebarLayoutMetrics,
  resolveSidebarModePolicy,
  type PtiloDetailSidebarMode,
} from "../../../venire-ui/src/components/detail/detail_sidebar_modes_contract";
import {
  buildReaderDetailMetaRows,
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

function makePage(overrides: Partial<RossiReaderPageMeta> = {}): RossiReaderPageMeta {
  return {
    id: "p-05",
    index: 4,
    title: "第五页 原画扫描",
    src: "ch01_005.avif",
    fileName: "ch01_005.avif",
    width: 2400,
    height: 3600,
    fileSizeBytes: 2_621_440,
    format: "avif",
    artistName: "Test Artist",
    tags: ["manga", "color"],
    sourceUrl: "works/42/p5",
    bookmarked: false,
    ...overrides,
  };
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

describe("NSH-62 Reader -> Image Detail payload contract", () => {
  test("title fallback order: title -> caption -> fileName -> 1-based page label", () => {
    expect(buildReaderDetailImagePayload(makePage({ title: "T", caption: "C", fileName: "F" }), 0, 5).title).toBe("T");
    expect(buildReaderDetailImagePayload(makePage({ title: undefined, caption: "C", fileName: "F" }), 1, 5).title).toBe("C");
    expect(buildReaderDetailImagePayload(makePage({ title: undefined, caption: undefined, fileName: "F" }), 2, 5).title).toBe("F");
    expect(buildReaderDetailImagePayload(makePage({ title: undefined, caption: undefined, fileName: undefined }), 3, 5).title).toBe("第 4 页");
  });

  test("clamps out-of-range pageIndex, totalPages, zoom, NaN pan, and rotationDeg", () => {
    const clampedLow = buildReaderDetailImagePayload(makePage(), -9, 0, {
      zoom: 0.05,
      panX: Number.NaN,
      panY: Number.POSITIVE_INFINITY,
      rotationDeg: -90,
    });
    expect(clampedLow.pageIndex).toBe(0);
    expect(clampedLow.viewport).toEqual({
      pageIndex: 0,
      totalPages: 1,
      zoom: 0.5,
      panX: 0,
      panY: 0,
      rotationDeg: 270,
    });

    const clampedHigh = buildReaderDetailImagePayload(makePage(), 99, 12, {
      zoom: 42,
      panX: -120,
      panY: 64,
      rotationDeg: 450,
    });
    expect(clampedHigh.pageIndex).toBe(11);
    expect(clampedHigh.viewport).toEqual({
      pageIndex: 11,
      totalPages: 12,
      zoom: 8.0,
      panX: -120,
      panY: 64,
      rotationDeg: 90,
    });
  });

  test("carries isolated Rossi surface transform into detail snapshot without affecting chromeRevision", () => {
    const readerState: RossiReaderIsolatedState = {
      pageIndex: 4,
      totalPages: 24,
      epoch: 2,
      transform: { zoom: 1.0, panX: 0, panY: 0, rotationDeg: 0 },
      chromeRevision: 5,
      transformRevision: 0,
    };
    const zoomed = updateZoomPanIsolated(readerState, {
      zoom: 2.25,
      panX: -84,
      panY: 36,
      rotationDeg: 90,
    });
    expect(zoomed.chromeRevision).toBe(5);
    expect(zoomed.transformRevision).toBe(1);

    const payload = buildReaderDetailImagePayload(
      makePage(),
      zoomed.pageIndex,
      zoomed.totalPages,
      zoomed.transform,
    );
    const opened = openReaderImageDetail(
      createInitialReaderDetailState({ sidebarMode: "dockedRight" }),
      toDetailItem(payload),
      payload.viewport,
    );
    expect(opened.savedViewport).toEqual({
      pageIndex: 4,
      totalPages: 24,
      zoom: 2.25,
      panX: -84,
      panY: 36,
      rotationDeg: 90,
    });

    const closed = closeReaderImageDetail(opened);
    expect(closed.restoredViewport).toEqual(opened.savedViewport);
  });
});

describe("NSH-62 desktop 4-mode sidebar + viewport preservation", () => {
  const ALL_MODES: readonly PtiloDetailSidebarMode[] = [
    "dockedLeft",
    "dockedRight",
    "floatingCenter",
    "fullFloating",
  ];

  test("cycling all 4 desktop modes clamps width, computes valid rects, and preserves viewport on return", () => {
    const payload = buildReaderDetailImagePayload(makePage(), 6, 30, {
      zoom: 1.75,
      panX: -42,
      panY: 18,
      rotationDeg: 180,
    });
    let state = openReaderImageDetail(
      createInitialReaderDetailState({ sidebarMode: "dockedRight" }),
      toDetailItem(payload),
      payload.viewport,
    );

    for (const mode of ALL_MODES) {
      state = updateReaderDetailSidebar(state, {
        mode,
        width: mode === "dockedLeft" ? 120 : 1200,
        floatingPosition: { x: 40, y: 24 },
      });
      expect(state.sidebarMode).toBe(mode);
      expect(state.sidebarWidth).toBe(
        mode === "dockedLeft" ? DETAIL_SIDEBAR_MIN_WIDTH : DETAIL_SIDEBAR_MAX_WIDTH,
      );
      expect(state.savedViewport).toEqual(payload.viewport);

      const policy = resolveSidebarModePolicy({
        mode,
        expanded: true,
        availableWidth: 1440,
        sidebarWidth: 420,
      });
      expect(policy.effectiveMode).toBe(mode);
      expect(policy.isFallbackActive).toBe(false);

      const rect = computeSidebarLayoutMetrics({
        mode,
        viewportWidth: 1440,
        viewportHeight: 900,
        sidebarWidth: 420,
        floatingPosition: { x: 40, y: 24 },
      });
      expect(rect.width).toBeGreaterThan(0);
      expect(rect.height).toBeGreaterThan(0);
      if (mode === "dockedLeft") expect(rect.left).toBe(0);
      if (mode === "dockedRight") expect(rect.left).toBe(1440 - 420);
      if (mode === "floatingCenter") expect(rect.scrimOpacity).toBe(0.48);
      if (mode === "fullFloating") expect(rect.showDragHeader).toBe(true);
    }

    // Detail transforms never pollute saved Reader viewport
    state = updateReaderDetailTransform(state, { zoom: 99, rotationDeg: -90 });
    expect(state.detailZoom).toBe(8.0);
    expect(state.detailRotationDeg).toBe(270);
    expect(state.savedViewport).toEqual(payload.viewport);

    // Default desktop back closes immediately and restores exact snapshot
    const back = resolveReaderDetailBackStep(state, { isMobile: false });
    expect(back.consumed).toBe(true);
    expect(back.action).toBe("close_detail");
    expect(back.nextState.open).toBe(false);
    expect(back.restoredViewport).toEqual(payload.viewport);
  });

  test("narrow desktop falls back docked mode to floatingCenter without dropping viewport", () => {
    const policy = resolveSidebarModePolicy({
      mode: "dockedRight",
      expanded: true,
      availableWidth: 800,
      sidebarWidth: 420,
    });
    expect(policy.effectiveMode).toBe("floatingCenter");
    expect(policy.isFallbackActive).toBe(true);
    expect(policy.isFloating).toBe(true);
    expect(policy.isDocked).toBe(false);
  });

  test("desktop collapseBeforeClose runs 2-step back and restores viewport only on final close", () => {
    const payload = buildReaderDetailImagePayload(makePage(), 9, 20, {
      zoom: 3.0,
      panX: 15,
      panY: -22,
      rotationDeg: 90,
    });
    const opened = openReaderImageDetail(
      createInitialReaderDetailState({ sidebarMode: "dockedLeft" }),
      toDetailItem(payload),
      payload.viewport,
    );

    const step1 = resolveReaderDetailBackStep(opened, {
      isMobile: false,
      collapseBeforeClose: true,
    });
    expect(step1.consumed).toBe(true);
    expect(step1.action).toBe("collapse_sidebar");
    expect(step1.nextState.open).toBe(true);
    expect(step1.nextState.sidebarExpanded).toBe(false);
    expect(step1.restoredViewport).toBeNull();
    expect(step1.nextState.savedViewport).toEqual(payload.viewport);

    const step2 = resolveReaderDetailBackStep(step1.nextState, {
      isMobile: false,
      collapseBeforeClose: true,
    });
    expect(step2.consumed).toBe(true);
    expect(step2.action).toBe("close_detail");
    expect(step2.nextState.open).toBe(false);
    expect(step2.restoredViewport).toEqual(payload.viewport);
  });
});

describe("NSH-62 mobile fullscreen Predictive Back & overlay actions", () => {
  test("breakpoint and policy enforce fullscreen floatingCenter on phone viewports", () => {
    expect(isReaderDetailMobileLayout(390)).toBe(true);
    expect(isReaderDetailMobileLayout(719)).toBe(true);
    expect(isReaderDetailMobileLayout(720)).toBe(false);
    expect(isReaderDetailMobileLayout(1280)).toBe(false);
    expect(isReaderDetailMobileLayout(1280, true)).toBe(true);
    expect(isReaderDetailMobileLayout(390, false)).toBe(false);

    const phonePolicy = resolveSidebarModePolicy({
      mode: "dockedRight",
      expanded: true,
      availableWidth: 390,
      isPhone: true,
    });
    expect(phonePolicy.effectiveMode).toBe("floatingCenter");
    expect(phonePolicy.isFallbackActive).toBe(true);
    expect(phonePolicy.shouldShowPlaceholder).toBe(false);
  });

  test("Predictive Back yields when closed and closes fullscreen immediately with exact viewport", () => {
    const closed = createInitialReaderDetailState();
    const yieldResult = resolveReaderDetailBackStep(closed, { isMobile: true });
    expect(yieldResult.consumed).toBe(false);
    expect(yieldResult.action).toBe("yield_to_reader");
    expect(yieldResult.restoredViewport).toBeNull();

    const payload = buildReaderDetailImagePayload(makePage({ bookmarked: true }), 11, 40, {
      zoom: 2.5,
      panX: -60,
      panY: 45,
      rotationDeg: 270,
    });
    const opened = openReaderImageDetail(closed, toDetailItem(payload), payload.viewport);
    expect(opened.bookmarkedIds).toEqual(["p-05"]);

    // Re-opening another image while already open keeps the original savedViewport anchor
    const secondPayload = buildReaderDetailImagePayload(makePage({ id: "p-06", bookmarked: true }), 12, 40, {
      zoom: 1.0,
      panX: 0,
      panY: 0,
      rotationDeg: 0,
    });
    const reopened = openReaderImageDetail(opened, toDetailItem(secondPayload), secondPayload.viewport);
    expect(reopened.savedViewport).toEqual(payload.viewport);
    expect(reopened.selectedImage?.id).toBe("p-06");
    expect(reopened.bookmarkedIds).toEqual(["p-05", "p-06"]);

    const mobileBack = resolveReaderDetailBackStep(reopened, { isMobile: true });
    expect(mobileBack.consumed).toBe(true);
    expect(mobileBack.action).toBe("close_mobile_fullscreen");
    expect(mobileBack.nextState.open).toBe(false);
    expect(mobileBack.restoredViewport).toEqual(payload.viewport);
  });

  test("bookmark toggle, jump-to-page clamp, and metadata rows preserve zoom/pan/rotation", () => {
    const payload = buildReaderDetailImagePayload(makePage(), 4, 24, {
      zoom: 1.5,
      panX: 12,
      panY: -8,
      rotationDeg: 90,
    });
    let state = openReaderImageDetail(
      createInitialReaderDetailState(),
      toDetailItem(payload),
      payload.viewport,
    );

    state = toggleReaderDetailBookmark(state, "p-05");
    expect(state.bookmarkedIds).toEqual(["p-05"]);
    expect(state.savedViewport).toEqual(payload.viewport);

    const jumped = jumpReaderDetailToPage(state, 999);
    expect(jumped.targetPageIndex).toBe(23);
    expect(jumped.nextState.savedViewport).toEqual({
      ...payload.viewport,
      pageIndex: 23,
    });

    const rows = buildReaderDetailMetaRows(toDetailItem(payload));
    expect(rows.find((r) => r.label === "分辨率")?.value).toBe("2400 × 3600");
    expect(rows.find((r) => r.label === "格式")?.value).toBe("AVIF");
    expect(rows.find((r) => r.label === "文件大小")?.value).toBe("2.50 MB");
    expect(rows.find((r) => r.label === "文件名")?.value).toBe("ch01_005.avif");
    expect(rows.find((r) => r.label === "作者")?.value).toBe("Test Artist");
    expect(rows.find((r) => r.label === "页码")?.value).toBe("第 5 页");
    expect(rows.find((r) => r.label === "来源")?.value).toBe("works/42/p5");
  });
});
