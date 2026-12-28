import { expect, test } from "nsh/test";
import {
  PtiloReaderDetailAdapter,
  ReaderDetailMetadataPanel,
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
  toggleReaderDetailBookmark,
  updateReaderDetailSidebar,
  updateReaderDetailTransform,
  type ReaderDetailImageItem,
  type ReaderViewportSnapshot,
} from "./PtiloReaderDetailAdapter";

const SAMPLE_IMAGE: ReaderDetailImageItem = {
  id: "img-p05",
  pageIndex: 4,
  title: "第五页 原画扫描",
  fileName: "ch01_p05.avif",
  width: 2400,
  height: 3600,
  fileSizeBytes: 2_621_440,
  format: "avif",
  artistName: "Test Artist",
  tags: ["原画", "双页"],
};

const SAMPLE_VIEWPORT: ReaderViewportSnapshot = {
  pageIndex: 4,
  totalPages: 24,
  zoom: 1.75,
  panX: -42,
  panY: 18,
  rotationDeg: 90,
};

test("open and close preserve exact Reader pageIndex, zoom, pan, and rotation", () => {
  const initial = createInitialReaderDetailState({ sidebarMode: "dockedRight" });
  const opened = openReaderImageDetail(initial, SAMPLE_IMAGE, SAMPLE_VIEWPORT);

  expect(opened.open).toBe(true);
  expect(opened.sidebarExpanded).toBe(true);
  expect(opened.selectedImage?.id).toBe("img-p05");
  expect(opened.savedViewport).toEqual(SAMPLE_VIEWPORT);
  expect(opened.detailZoom).toBe(1.0);
  expect(opened.detailRotationDeg).toBe(0);

  // Adjusting zoom/rotation inside detail must not mutate saved Reader viewport
  const transformed = updateReaderDetailTransform(opened, { zoom: 3.5, rotationDeg: 270 });
  expect(transformed.detailZoom).toBe(3.5);
  expect(transformed.detailRotationDeg).toBe(270);
  expect(transformed.savedViewport).toEqual(SAMPLE_VIEWPORT);

  // Closing restores exact original Reader viewport
  const closed = closeReaderImageDetail(transformed);
  expect(closed.nextState.open).toBe(false);
  expect(closed.nextState.selectedImage).toBe(null);
  expect(closed.nextState.savedViewport).toBe(null);
  expect(closed.restoredViewport).toEqual(SAMPLE_VIEWPORT);
});

test("Predictive Back handles closed, mobile fullscreen, and desktop collapse-first paths", () => {
  const closed = createInitialReaderDetailState();
  const yieldStep = resolveReaderDetailBackStep(closed, { isMobile: true });
  expect(yieldStep.consumed).toBe(false);
  expect(yieldStep.action).toBe("yield_to_reader");
  expect(yieldStep.restoredViewport).toBe(null);

  const opened = openReaderImageDetail(closed, SAMPLE_IMAGE, SAMPLE_VIEWPORT);

  // Mobile fullscreen closes immediately and restores exact viewport
  const mobileBack = resolveReaderDetailBackStep(opened, { isMobile: true });
  expect(mobileBack.consumed).toBe(true);
  expect(mobileBack.action).toBe("close_mobile_fullscreen");
  expect(mobileBack.nextState.open).toBe(false);
  expect(mobileBack.restoredViewport).toEqual(SAMPLE_VIEWPORT);

  // Desktop collapse-before-close keeps savedViewport until second back press
  const desktopStep1 = resolveReaderDetailBackStep(opened, {
    isMobile: false,
    collapseBeforeClose: true,
  });
  expect(desktopStep1.consumed).toBe(true);
  expect(desktopStep1.action).toBe("collapse_sidebar");
  expect(desktopStep1.nextState.open).toBe(true);
  expect(desktopStep1.nextState.sidebarExpanded).toBe(false);
  expect(desktopStep1.restoredViewport).toBe(null);
  expect(desktopStep1.nextState.savedViewport).toEqual(SAMPLE_VIEWPORT);

  const desktopStep2 = resolveReaderDetailBackStep(desktopStep1.nextState, {
    isMobile: false,
    collapseBeforeClose: true,
  });
  expect(desktopStep2.consumed).toBe(true);
  expect(desktopStep2.action).toBe("close_detail");
  expect(desktopStep2.nextState.open).toBe(false);
  expect(desktopStep2.restoredViewport).toEqual(SAMPLE_VIEWPORT);
});

test("desktop sidebar supports all 4 PtiloDetailSidebarModes without dropping viewport", () => {
  let state = openReaderImageDetail(
    createInitialReaderDetailState(),
    SAMPLE_IMAGE,
    SAMPLE_VIEWPORT,
  );
  for (const mode of ["dockedLeft", "dockedRight", "floatingCenter", "fullFloating"] as const) {
    state = updateReaderDetailSidebar(state, {
      mode,
      width: 460,
      floatingPosition: { x: 40, y: 30 },
    });
    expect(state.sidebarMode).toBe(mode);
    expect(state.sidebarWidth).toBe(460);
    expect(state.savedViewport).toEqual(SAMPLE_VIEWPORT);
  }
});

test("bookmark toggle, jump-to-page clamp, and layout helpers behave accurately", () => {
  let state = openReaderImageDetail(
    createInitialReaderDetailState(),
    SAMPLE_IMAGE,
    SAMPLE_VIEWPORT,
  );
  state = toggleReaderDetailBookmark(state, SAMPLE_IMAGE.id);
  expect(state.bookmarkedIds).toEqual(["img-p05"]);
  state = toggleReaderDetailBookmark(state, SAMPLE_IMAGE.id);
  expect(state.bookmarkedIds).toEqual([]);

  const jumped = jumpReaderDetailToPage(state, 999);
  expect(jumped.targetPageIndex).toBe(23);
  expect(jumped.nextState.savedViewport?.pageIndex).toBe(23);

  expect(clampReaderDetailZoom(0.1)).toBe(0.5);
  expect(clampReaderDetailZoom(99)).toBe(8);
  expect(clampReaderPageIndex(-5, 10)).toBe(0);
  expect(normalizeRotationDeg(-90)).toBe(270);
  expect(normalizeRotationDeg(450)).toBe(90);
  expect(formatFileSize(2_621_440)).toBe("2.50 MB");
  expect(isReaderDetailMobileLayout(390)).toBe(true);
  expect(isReaderDetailMobileLayout(1280)).toBe(false);
  expect(isReaderDetailMobileLayout(1280, true)).toBe(true);
});

test("buildReaderDetailMetaRows formats image metadata cleanly", () => {
  const rows = buildReaderDetailMetaRows(SAMPLE_IMAGE);
  expect(rows.find((r) => r.label === "分辨率")?.value).toBe("2400 × 3600");
  expect(rows.find((r) => r.label === "格式")?.value).toBe("AVIF");
  expect(rows.find((r) => r.label === "文件大小")?.value).toBe("2.50 MB");
  expect(rows.find((r) => r.label === "文件名")?.value).toBe("ch01_p05.avif");
  expect(rows.find((r) => r.label === "页码")?.value).toBe("第 5 页");
});

test("component exports avoid numberOfLines and inline svg", () => {
  for (const fn of [PtiloReaderDetailAdapter, ReaderDetailMetadataPanel]) {
    expect(typeof fn).toBe("function");
    const src = fn.toString();
    expect(src).not.toContain("numberOfLines");
    expect(src).not.toContain("<svg");
  }
});
