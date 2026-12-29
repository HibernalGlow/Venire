import { expect, test } from "nsh/test";
import {
  DETAIL_FLOATING_EDGE_MARGIN,
  DETAIL_FLOATING_SNAP_THRESHOLD,
  DETAIL_MINIMUM_BACKGROUND_WIDTH,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  DETAIL_SIDEBAR_MAX_WIDTH,
  DETAIL_SIDEBAR_MIN_WIDTH,
  applySidebarResizeDelta,
  clampFloatingPosition,
  clampFloatingWidth,
  clampSidebarWidth,
  computeSidebarLayoutMetrics,
  getSidebarModeMeta,
  isDockedSidebarMode,
  isFloatingSidebarMode,
  needsNarrowWidthFallback,
  resolveDetailModeFromDart,
  resolveEdgeDockSnap,
  resolveSidebarModePolicy,
  toDartPresentationTuple,
  type PtiloDetailSidebarMode,
} from "../packages/venire-ui/src/components/detail/detail_sidebar_modes_contract";
import {
  READER_DETAIL_MOBILE_BREAKPOINT,
  READER_DETAIL_ZOOM_DEFAULT,
  READER_DETAIL_ZOOM_MAX,
  READER_DETAIL_ZOOM_MIN,
  buildReaderDetailMetaRows,
  clampReaderDetailZoom,
  clampReaderPageIndex,
  closeReaderImageDetail,
  createInitialReaderDetailState,
  formatFileSize,
  isReaderDetailMobileLayout,
  jumpReaderDetailToPage,
  normalizeRotationDeg,
  openReaderImageDetail,
  resolveReaderDetailBackStep,
  snapshotReaderViewport,
  toggleReaderDetailBookmark,
  updateReaderDetailSidebar,
  updateReaderDetailTransform,
  type ReaderDetailImageItem,
  type ReaderViewportSnapshot,
} from "../packages/venire-ui/src/components/detail/reader_detail_adapter_contract";
import {
  buildReaderDetailImagePayload,
  type RossiReaderPageMeta,
} from "../packages/reader-kit/src/rossi/rossi_reader_contract";

function makeImage(overrides: Partial<ReaderDetailImageItem> = {}): ReaderDetailImageItem {
  return {
    id: "img-04",
    pageIndex: 3,
    title: "第四页 封面草稿",
    src: "pages/004.avif",
    fileName: "004.avif",
    width: 1800,
    height: 2400,
    fileSizeBytes: 1_572_864,
    format: "avif",
    artistName: "Artist A",
    tags: ["cover", "sketch"],
    sourceUrl: "works/101/p4",
    bookmarked: false,
    ...overrides,
  };
}

function makeViewport(overrides: Partial<ReaderViewportSnapshot> = {}): ReaderViewportSnapshot {
  return {
    pageIndex: 3,
    totalPages: 24,
    zoom: 1.5,
    panX: -32,
    panY: 16,
    rotationDeg: 90,
    ...overrides,
  };
}

test("formatFileSize covers invalid, bytes, KB, MB, and GB boundaries", () => {
  expect(formatFileSize(undefined)).toBe("未知");
  expect(formatFileSize(Number.NaN)).toBe("未知");
  expect(formatFileSize(Number.POSITIVE_INFINITY)).toBe("未知");
  expect(formatFileSize(-1)).toBe("未知");

  expect(formatFileSize(0)).toBe("0 B");
  expect(formatFileSize(512.4)).toBe("512 B");
  expect(formatFileSize(1023)).toBe("1023 B");
  expect(formatFileSize(1024)).toBe("1.0 KB");
  expect(formatFileSize(1536)).toBe("1.5 KB");
  expect(formatFileSize(1024 * 1024)).toBe("1.00 MB");
  expect(formatFileSize(1_572_864)).toBe("1.50 MB");
  expect(formatFileSize(1024 * 1024 * 1024)).toBe("1.00 GB");
  expect(formatFileSize(2.5 * 1024 * 1024 * 1024)).toBe("2.50 GB");
});

test("zoom, pageIndex, rotation, and viewport snapshot clamp edge inputs", () => {
  expect(READER_DETAIL_ZOOM_MIN).toBe(0.5);
  expect(READER_DETAIL_ZOOM_MAX).toBe(8.0);
  expect(READER_DETAIL_ZOOM_DEFAULT).toBe(1.0);

  expect(clampReaderDetailZoom(Number.NaN)).toBe(1.0);
  expect(clampReaderDetailZoom(Number.NEGATIVE_INFINITY)).toBe(1.0);
  expect(clampReaderDetailZoom(0.1)).toBe(0.5);
  expect(clampReaderDetailZoom(99)).toBe(8.0);
  expect(clampReaderDetailZoom(1.234)).toBe(1.23);
  expect(clampReaderDetailZoom(1.236)).toBe(1.24);
  expect(clampReaderDetailZoom(3.5, 1, 3)).toBe(3);
  expect(clampReaderDetailZoom(0.8, 1, 3)).toBe(1);

  expect(clampReaderPageIndex(2, 0)).toBe(0);
  expect(clampReaderPageIndex(2, -5)).toBe(0);
  expect(clampReaderPageIndex(2, Number.NaN)).toBe(0);
  expect(clampReaderPageIndex(Number.NaN, 10)).toBe(0);
  expect(clampReaderPageIndex(-3, 10)).toBe(0);
  expect(clampReaderPageIndex(4.9, 10)).toBe(4);
  expect(clampReaderPageIndex(10, 10)).toBe(9);

  expect(normalizeRotationDeg(Number.NaN)).toBe(0);
  expect(normalizeRotationDeg(0)).toBe(0);
  // Note: JS -0 passes `mod < 0` as false, so numeric equality holds while Object.is(-0, 0) is false.
  expect(normalizeRotationDeg(-0) === 0).toBe(true);
  expect(normalizeRotationDeg(360)).toBe(0);
  expect(normalizeRotationDeg(-360) === 0).toBe(true);
  expect(normalizeRotationDeg(-90)).toBe(270);
  expect(normalizeRotationDeg(-450)).toBe(270);
  expect(normalizeRotationDeg(450)).toBe(90);
  expect(normalizeRotationDeg(720.2)).toBe(0);

  expect(snapshotReaderViewport({})).toEqual({
    pageIndex: 0,
    totalPages: 1,
    zoom: 1.0,
    panX: 0,
    panY: 0,
    rotationDeg: 0,
  });

  expect(
    snapshotReaderViewport({
      pageIndex: 99,
      totalPages: 10.9,
      zoom: 20,
      panX: Number.NaN,
      panY: Number.POSITIVE_INFINITY,
      rotationDeg: -90,
    }),
  ).toEqual({
    pageIndex: 9,
    totalPages: 10,
    zoom: 8.0,
    panX: 0,
    panY: 0,
    rotationDeg: 270,
  });
});

test("isReaderDetailMobileLayout respects explicit isPhone override and breakpoint", () => {
  expect(READER_DETAIL_MOBILE_BREAKPOINT).toBe(720);
  expect(isReaderDetailMobileLayout(1440, true)).toBe(true);
  expect(isReaderDetailMobileLayout(320, false)).toBe(false);
  expect(isReaderDetailMobileLayout(719)).toBe(true);
  expect(isReaderDetailMobileLayout(720)).toBe(false);
  expect(isReaderDetailMobileLayout(1280)).toBe(false);
  expect(isReaderDetailMobileLayout(0)).toBe(false);
  expect(isReaderDetailMobileLayout(-100)).toBe(false);
  expect(isReaderDetailMobileLayout(Number.NaN)).toBe(false);
  expect(isReaderDetailMobileLayout(Number.POSITIVE_INFINITY)).toBe(false);
});

test("createInitialReaderDetailState normalizes defaults and defensively copies bookmarks", () => {
  const inputBookmarks = ["a", "b"];
  const state = createInitialReaderDetailState({
    sidebarWidth: 9999,
    detailZoom: 0.01,
    detailRotationDeg: -90,
    bookmarkedIds: inputBookmarks,
    savedViewport: { pageIndex: 12, totalPages: 5, zoom: 99, panX: 4, panY: -2, rotationDeg: 450 },
    floatingPosition: { x: 24, y: 36 },
  });
  inputBookmarks.push("mutated");

  expect(state.open).toBe(false);
  expect(state.selectedImage).toBeNull();
  expect(state.sidebarMode).toBe("dockedRight");
  expect(state.sidebarExpanded).toBe(false);
  expect(state.sidebarWidth).toBe(DETAIL_SIDEBAR_MAX_WIDTH);
  expect(state.detailZoom).toBe(READER_DETAIL_ZOOM_MIN);
  expect(state.detailRotationDeg).toBe(270);
  expect(state.bookmarkedIds).toEqual(["a", "b"]);
  expect(state.floatingPosition).toEqual({ x: 24, y: 36 });
  expect(state.lastBackAction).toBe("yield_to_reader");
  expect(state.savedViewport).toEqual({
    pageIndex: 4,
    totalPages: 5,
    zoom: 8.0,
    panX: 4,
    panY: -2,
    rotationDeg: 90,
  });
});

test("openReaderImageDetail resets transient transforms, deduplicates bookmarks, and preserves anchor viewport", () => {
  const base = createInitialReaderDetailState({
    sidebarMode: "dockedLeft",
    detailZoom: 3.5,
    detailRotationDeg: 180,
    bookmarkedIds: ["img-04"],
  });
  const firstVp = makeViewport({ pageIndex: 5, zoom: 2.25, panX: -50, panY: 20, rotationDeg: 90 });
  const opened = openReaderImageDetail(base, makeImage({ id: "img-04", bookmarked: true }), firstVp);

  expect(opened.open).toBe(true);
  expect(opened.sidebarExpanded).toBe(true);
  expect(opened.detailZoom).toBe(READER_DETAIL_ZOOM_DEFAULT);
  expect(opened.detailRotationDeg).toBe(0);
  expect(opened.bookmarkedIds).toEqual(["img-04"]);
  expect(opened.savedViewport).toEqual(firstVp);

  // Switching to another image while open keeps the original savedViewport anchor
  const secondVp = makeViewport({ pageIndex: 8, zoom: 1.0, panX: 0, panY: 0, rotationDeg: 0 });
  const switched = openReaderImageDetail(opened, makeImage({ id: "img-09", pageIndex: 8, bookmarked: true }), secondVp);
  expect(switched.selectedImage?.id).toBe("img-09");
  expect(switched.savedViewport).toEqual(firstVp);
  expect(switched.bookmarkedIds).toEqual(["img-04", "img-09"]);
});

test("closeReaderImageDetail handles closed, open-without-viewport, and preserves persistent preferences", () => {
  const alreadyClosed = createInitialReaderDetailState({ lastBackAction: "close_detail" });
  const closedAgain = closeReaderImageDetail(alreadyClosed);
  expect(closedAgain.restoredViewport).toBeNull();
  expect(closedAgain.nextState.lastBackAction).toBe("yield_to_reader");

  const openNoViewport = createInitialReaderDetailState({
    open: true,
    selectedImage: makeImage(),
    savedViewport: null,
    sidebarMode: "floatingCenter",
    sidebarExpanded: true,
    sidebarWidth: 500,
    floatingPosition: { x: 80, y: 60 },
    bookmarkedIds: ["img-04"],
  });
  const resNoVp = closeReaderImageDetail(openNoViewport, "close_mobile_fullscreen");
  expect(resNoVp.restoredViewport).toBeNull();
  expect(resNoVp.nextState.open).toBe(false);
  expect(resNoVp.nextState.selectedImage).toBeNull();
  expect(resNoVp.nextState.sidebarExpanded).toBe(false);
  expect(resNoVp.nextState.lastBackAction).toBe("close_mobile_fullscreen");
  expect(resNoVp.nextState.sidebarMode).toBe("floatingCenter");
  expect(resNoVp.nextState.sidebarWidth).toBe(500);
  expect(resNoVp.nextState.floatingPosition).toEqual({ x: 80, y: 60 });
  expect(resNoVp.nextState.bookmarkedIds).toEqual(["img-04"]);
});

test("resolveReaderDetailBackStep enforces mobile direct-close and desktop 2-step collapse rules", () => {
  const vp = makeViewport({ pageIndex: 7, totalPages: 18, zoom: 2.0, panX: 11, panY: -9, rotationDeg: 270 });
  const opened = openReaderImageDetail(
    createInitialReaderDetailState({ sidebarMode: "dockedRight" }),
    makeImage({ id: "img-08", pageIndex: 7 }),
    vp,
  );

  // Mobile ignores collapseBeforeClose and closes immediately
  const mobileRes = resolveReaderDetailBackStep(opened, { isMobile: true, collapseBeforeClose: true });
  expect(mobileRes.consumed).toBe(true);
  expect(mobileRes.action).toBe("close_mobile_fullscreen");
  expect(mobileRes.nextState.open).toBe(false);
  expect(mobileRes.restoredViewport).toEqual(vp);

  // Desktop collapseBeforeClose collapses first without losing anchor viewport
  const desktopStep1 = resolveReaderDetailBackStep(opened, { isMobile: false, collapseBeforeClose: true });
  expect(desktopStep1.consumed).toBe(true);
  expect(desktopStep1.action).toBe("collapse_sidebar");
  expect(desktopStep1.nextState.open).toBe(true);
  expect(desktopStep1.nextState.sidebarExpanded).toBe(false);
  expect(desktopStep1.nextState.selectedImage?.id).toBe("img-08");
  expect(desktopStep1.nextState.savedViewport).toEqual(vp);
  expect(desktopStep1.restoredViewport).toBeNull();

  // Desktop second back closes detail and restores exact viewport
  const desktopStep2 = resolveReaderDetailBackStep(desktopStep1.nextState, {
    isMobile: false,
    collapseBeforeClose: true,
  });
  expect(desktopStep2.consumed).toBe(true);
  expect(desktopStep2.action).toBe("close_detail");
  expect(desktopStep2.nextState.open).toBe(false);
  expect(desktopStep2.restoredViewport).toEqual(vp);

  // Closed state always yields
  const closedRes = resolveReaderDetailBackStep(desktopStep2.nextState, { isMobile: false });
  expect(closedRes.consumed).toBe(false);
  expect(closedRes.action).toBe("yield_to_reader");
  expect(closedRes.restoredViewport).toBeNull();
});

test("toggleReaderDetailBookmark, transform, sidebar, and jump helpers keep state isolated", () => {
  const vp = makeViewport({ pageIndex: 2, totalPages: 12, zoom: 1.8, panX: -14, panY: 22, rotationDeg: 90 });
  let state = openReaderImageDetail(
    createInitialReaderDetailState({ bookmarkedIds: ["a", "b"] }),
    makeImage({ id: "c", pageIndex: 2 }),
    vp,
  );

  // Empty ID is an exact no-op
  expect(toggleReaderDetailBookmark(state, "")).toBe(state);

  state = toggleReaderDetailBookmark(state, "c");
  expect(state.bookmarkedIds).toEqual(["a", "b", "c"]);
  state = toggleReaderDetailBookmark(state, "b");
  expect(state.bookmarkedIds).toEqual(["a", "c"]);

  // Partial transform patches update only specified fields
  state = updateReaderDetailTransform(state, { zoom: 2.75 });
  expect(state.detailZoom).toBe(2.75);
  expect(state.detailRotationDeg).toBe(0);
  state = updateReaderDetailTransform(state, { rotationDeg: -90 });
  expect(state.detailZoom).toBe(2.75);
  expect(state.detailRotationDeg).toBe(270);
  expect(state.savedViewport).toEqual(vp);

  // Partial sidebar patches clamp width and keep untouched fields
  state = updateReaderDetailSidebar(state, { width: 100 });
  expect(state.sidebarWidth).toBe(DETAIL_SIDEBAR_MIN_WIDTH);
  expect(state.sidebarMode).toBe("dockedRight");
  state = updateReaderDetailSidebar(state, { mode: "fullFloating", floatingPosition: { x: 48, y: 32 } });
  expect(state.sidebarMode).toBe("fullFloating");
  expect(state.sidebarWidth).toBe(DETAIL_SIDEBAR_MIN_WIDTH);
  expect(state.floatingPosition).toEqual({ x: 48, y: 32 });

  // Jump updates only savedViewport.pageIndex while preserving zoom/pan/rotation
  const jumped = jumpReaderDetailToPage(state, 99);
  expect(jumped.targetPageIndex).toBe(11);
  expect(jumped.nextState.savedViewport).toEqual({ ...vp, pageIndex: 11 });

  // Jump with null savedViewport safely clamps to 0 without throwing
  const noVpState = createInitialReaderDetailState({ savedViewport: null });
  const jumpedNull = jumpReaderDetailToPage(noVpState, 5);
  expect(jumpedNull.targetPageIndex).toBe(0);
  expect(jumpedNull.nextState.savedViewport).toBeNull();
});

test("buildReaderDetailMetaRows respects resolution priority, zero size, and minimal image", () => {
  expect(buildReaderDetailMetaRows(null)).toEqual([]);

  const explicitResRows = buildReaderDetailMetaRows(
    makeImage({ resolution: "4K Ultra", width: 100, height: 200, fileSizeBytes: 0, format: "webp", pageIndex: -3 }),
  );
  expect(explicitResRows.find((r) => r.label === "分辨率")?.value).toBe("4K Ultra");
  expect(explicitResRows.find((r) => r.label === "格式")?.value).toBe("WEBP");
  expect(explicitResRows.find((r) => r.label === "文件大小")?.value).toBe("0 B");
  expect(explicitResRows.find((r) => r.label === "页码")?.value).toBe("第 1 页");

  const minimalRows = buildReaderDetailMetaRows({ id: "min", pageIndex: 6, width: 1200 });
  expect(minimalRows).toEqual([{ label: "页码", value: "第 7 页" }]);

  // Verify Rossi payload -> ReaderDetailImageItem mapping stays compatible
  const page: RossiReaderPageMeta = {
    id: "r-9",
    caption: "Caption Fallback",
    fileName: "009.png",
    width: 1200,
    height: 1600,
    format: "png",
  };
  const payload = buildReaderDetailImagePayload(page, 8, 12, { zoom: 2, panX: 5, panY: -5, rotationDeg: 180 });
  const rowsFromPayload = buildReaderDetailMetaRows({
    id: payload.id,
    pageIndex: payload.pageIndex,
    title: payload.title,
    fileName: payload.fileName,
    width: payload.width,
    height: payload.height,
    format: payload.format,
  });
  expect(payload.title).toBe("Caption Fallback");
  expect(rowsFromPayload.find((r) => r.label === "分辨率")?.value).toBe("1200 × 1600");
  expect(rowsFromPayload.find((r) => r.label === "页码")?.value).toBe("第 9 页");
});

test("detail_sidebar_modes_contract invariants align with NSH-62 reader adapter", () => {
  expect(isDockedSidebarMode("dockedLeft")).toBe(true);
  expect(isDockedSidebarMode("dockedRight")).toBe(true);
  expect(isDockedSidebarMode("floatingCenter")).toBe(false);
  expect(isFloatingSidebarMode("floatingCenter")).toBe(true);
  expect(isFloatingSidebarMode("fullFloating")).toBe(true);
  expect(getSidebarModeMeta("dockedLeft").shortLabel).toBe("左停靠");

  // Narrow-width fallback exact boundary: sidebarWidth + 560
  expect(needsNarrowWidthFallback(420 + DETAIL_MINIMUM_BACKGROUND_WIDTH - 1, 420)).toBe(true);
  expect(needsNarrowWidthFallback(420 + DETAIL_MINIMUM_BACKGROUND_WIDTH, 420)).toBe(false);
  expect(clampSidebarWidth(Number.NaN)).toBe(DETAIL_SIDEBAR_DEFAULT_WIDTH);
  expect(clampFloatingWidth(999, 500)).toBe(500 - DETAIL_FLOATING_EDGE_MARGIN * 2);
  expect(clampFloatingWidth(999, 800)).toBe(480);
  expect(clampFloatingWidth(100, 500)).toBe(320);

  // Resize direction flips between dockedLeft and dockedRight
  expect(applySidebarResizeDelta(400, 40, "dockedLeft")).toBe(440);
  expect(applySidebarResizeDelta(400, 40, "dockedRight")).toBe(360);

  // Floating clamping & edge dock snapping
  const pos = clampFloatingPosition({
    x: -50,
    y: 9999,
    panelWidth: 360,
    panelHeight: 500,
    viewportWidth: 1200,
    viewportHeight: 800,
  });
  expect(pos.x).toBe(DETAIL_FLOATING_EDGE_MARGIN);
  expect(pos.y).toBe(800 - 500 - DETAIL_FLOATING_EDGE_MARGIN);

  expect(resolveEdgeDockSnap({ x: DETAIL_FLOATING_SNAP_THRESHOLD, panelWidth: 360, viewportWidth: 1200 })).toBe(
    "dockedLeft",
  );
  expect(resolveEdgeDockSnap({ x: 400, panelWidth: 360, viewportWidth: 1200 })).toBeNull();
  expect(resolveEdgeDockSnap({ x: 1200 - 360 - DETAIL_FLOATING_SNAP_THRESHOLD, panelWidth: 360, viewportWidth: 1200 })).toBe(
    "dockedRight",
  );

  // Dart enum round-trip symmetry across all 4 desktop modes
  const modes: readonly PtiloDetailSidebarMode[] = ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"];
  for (const mode of modes) {
    const dart = toDartPresentationTuple(mode);
    expect(resolveDetailModeFromDart(dart.presentationStyle, dart.sidebarSide, dart.sidebarPinned)).toBe(mode);
  }
  expect(resolveDetailModeFromDart("domeSheet", "left", true)).toBe("floatingCenter");

  // Phone layout & floating metrics never emit invalid geometry
  const policy = resolveSidebarModePolicy({ mode: "dockedLeft", expanded: false, availableWidth: 1440, sidebarWidth: 420 });
  expect(policy.shouldShowPlaceholder).toBe(true);
  const fullFloatingRect = computeSidebarLayoutMetrics({
    mode: "fullFloating",
    viewportWidth: 1280,
    viewportHeight: 800,
    sidebarWidth: 420,
    floatingPosition: { x: 10, y: 12 },
  });
  expect(fullFloatingRect.snapHint).toBe("dockedLeft");
  expect(fullFloatingRect.showDragHeader).toBe(true);
  expect(fullFloatingRect.showResizeHandle).toBe(false);
});
