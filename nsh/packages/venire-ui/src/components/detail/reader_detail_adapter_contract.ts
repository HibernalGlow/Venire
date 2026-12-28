/**
 * Pure TypeScript contract & state machine for NSH-62 Reader -> Image Detail thin adapter.
 *
 * Framework-agnostic (zero NSH runtime imports) so logic can be reused by
 * desktop `PtiloDetailSidebarModes` (4 modes), mobile fullscreen Predictive Back,
 * and future Rust Core (`venire_state_core` / `nshm`) migration without rewriting UI.
 *
 * References (read-only):
 * - `backlog/tasks/nsh-62 - Reader-图片详情页交互接入.md`
 * - `nsh/packages/venire-ui/src/components/detail/detail_sidebar_modes_contract.ts`
 */

import {
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  clampSidebarWidth,
  type FloatingPoint,
  type PtiloDetailSidebarMode,
} from "./detail_sidebar_modes_contract";

export const READER_DETAIL_ZOOM_MIN = 0.5;
export const READER_DETAIL_ZOOM_MAX = 8.0;
export const READER_DETAIL_ZOOM_DEFAULT = 1.0;
export const READER_DETAIL_MOBILE_BREAKPOINT = 720;

export interface ReaderViewportSnapshot {
  readonly pageIndex: number;
  readonly totalPages: number;
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly rotationDeg: number;
}

export interface ReaderDetailImageItem {
  readonly id: string;
  readonly pageIndex: number;
  readonly title?: string;
  readonly src?: string;
  readonly fileName?: string;
  readonly resolution?: string;
  readonly width?: number;
  readonly height?: number;
  readonly fileSizeBytes?: number;
  readonly format?: string;
  readonly artistName?: string;
  readonly tags?: readonly string[];
  readonly sourceUrl?: string;
  readonly bookmarked?: boolean;
}

export interface ReaderDetailMetaRow {
  readonly label: string;
  readonly value: string;
}

export type ReaderDetailBackAction =
  | "close_mobile_fullscreen"
  | "collapse_sidebar"
  | "close_detail"
  | "yield_to_reader";

export interface ReaderDetailSessionState {
  readonly open: boolean;
  readonly selectedImage: ReaderDetailImageItem | null;
  readonly savedViewport: ReaderViewportSnapshot | null;
  readonly sidebarMode: PtiloDetailSidebarMode;
  readonly sidebarExpanded: boolean;
  readonly sidebarWidth: number;
  readonly floatingPosition?: FloatingPoint;
  readonly detailZoom: number;
  readonly detailRotationDeg: number;
  readonly bookmarkedIds: readonly string[];
  readonly lastBackAction: ReaderDetailBackAction;
}

export interface ReaderDetailCloseResult {
  readonly nextState: ReaderDetailSessionState;
  readonly restoredViewport: ReaderViewportSnapshot | null;
}

export interface ReaderDetailBackResult {
  readonly consumed: boolean;
  readonly action: ReaderDetailBackAction;
  readonly restoredViewport: ReaderViewportSnapshot | null;
  readonly nextState: ReaderDetailSessionState;
}

export function clampReaderDetailZoom(
  zoom: number,
  min: number = READER_DETAIL_ZOOM_MIN,
  max: number = READER_DETAIL_ZOOM_MAX,
): number {
  if (!Number.isFinite(zoom)) return READER_DETAIL_ZOOM_DEFAULT;
  return Math.max(min, Math.min(max, Math.round(zoom * 100) / 100));
}

export function clampReaderPageIndex(pageIndex: number, totalPages: number): number {
  if (!Number.isFinite(totalPages) || totalPages <= 0) return 0;
  const maxIndex = Math.max(0, Math.floor(totalPages) - 1);
  if (!Number.isFinite(pageIndex)) return 0;
  return Math.max(0, Math.min(maxIndex, Math.floor(pageIndex)));
}

export function normalizeRotationDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const mod = Math.round(deg) % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function snapshotReaderViewport(
  viewport: Partial<ReaderViewportSnapshot>,
): ReaderViewportSnapshot {
  const totalPages =
    Number.isFinite(viewport.totalPages) && (viewport.totalPages ?? 0) > 0
      ? Math.floor(viewport.totalPages!)
      : 1;
  return {
    pageIndex: clampReaderPageIndex(viewport.pageIndex ?? 0, totalPages),
    totalPages,
    zoom: clampReaderDetailZoom(viewport.zoom ?? READER_DETAIL_ZOOM_DEFAULT),
    panX: Number.isFinite(viewport.panX) ? viewport.panX! : 0,
    panY: Number.isFinite(viewport.panY) ? viewport.panY! : 0,
    rotationDeg: normalizeRotationDeg(viewport.rotationDeg ?? 0),
  };
}

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return "未知";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function isReaderDetailMobileLayout(
  viewportWidth: number,
  isPhone?: boolean,
): boolean {
  if (isPhone === true) return true;
  if (isPhone === false) return false;
  return Number.isFinite(viewportWidth) && viewportWidth > 0 && viewportWidth < READER_DETAIL_MOBILE_BREAKPOINT;
}

export function createInitialReaderDetailState(
  overrides: Partial<ReaderDetailSessionState> = {},
): ReaderDetailSessionState {
  return {
    open: overrides.open ?? false,
    selectedImage: overrides.selectedImage ?? null,
    savedViewport: overrides.savedViewport
      ? snapshotReaderViewport(overrides.savedViewport)
      : null,
    sidebarMode: overrides.sidebarMode ?? "dockedRight",
    sidebarExpanded: overrides.sidebarExpanded ?? false,
    sidebarWidth: clampSidebarWidth(overrides.sidebarWidth ?? DETAIL_SIDEBAR_DEFAULT_WIDTH),
    floatingPosition: overrides.floatingPosition,
    detailZoom: clampReaderDetailZoom(overrides.detailZoom ?? READER_DETAIL_ZOOM_DEFAULT),
    detailRotationDeg: normalizeRotationDeg(overrides.detailRotationDeg ?? 0),
    bookmarkedIds: overrides.bookmarkedIds ? [...overrides.bookmarkedIds] : [],
    lastBackAction: overrides.lastBackAction ?? "yield_to_reader",
  };
}

/**
 * Open detail page for an image tapped inside Reader while snapshotting
 * the exact reading viewport (`pageIndex`, `zoom`, `panX`, `panY`, `rotationDeg`).
 */
export function openReaderImageDetail(
  state: ReaderDetailSessionState,
  image: ReaderDetailImageItem,
  viewport: ReaderViewportSnapshot,
): ReaderDetailSessionState {
  const savedViewport = state.open && state.savedViewport
    ? state.savedViewport
    : snapshotReaderViewport(viewport);
  const alreadyBookmarked = state.bookmarkedIds.includes(image.id);
  const bookmarkedIds =
    image.bookmarked && !alreadyBookmarked
      ? [...state.bookmarkedIds, image.id]
      : state.bookmarkedIds;

  return {
    ...state,
    open: true,
    selectedImage: image,
    savedViewport,
    sidebarExpanded: true,
    detailZoom: READER_DETAIL_ZOOM_DEFAULT,
    detailRotationDeg: 0,
    bookmarkedIds,
  };
}

/** Close detail page and hand back the preserved Reader viewport snapshot. */
export function closeReaderImageDetail(
  state: ReaderDetailSessionState,
  action: ReaderDetailBackAction = "close_detail",
): ReaderDetailCloseResult {
  if (!state.open) {
    return {
      nextState: { ...state, lastBackAction: "yield_to_reader" },
      restoredViewport: null,
    };
  }
  const restoredViewport = state.savedViewport
    ? snapshotReaderViewport(state.savedViewport)
    : null;
  return {
    restoredViewport,
    nextState: {
      ...state,
      open: false,
      selectedImage: null,
      savedViewport: null,
      sidebarExpanded: false,
      detailZoom: READER_DETAIL_ZOOM_DEFAULT,
      detailRotationDeg: 0,
      lastBackAction: action,
    },
  };
}

/**
 * Predictive Back consumption step for Reader detail overlay:
 * - Mobile (`isMobile: true`): closes fullscreen detail immediately, restoring viewport.
 * - Desktop (`isMobile: false`): optionally collapses an expanded sidebar first
 *   (keeping `savedViewport` intact), then closes detail on next back.
 * - Closed: returns `consumed: false` (`"yield_to_reader"`).
 */
export function resolveReaderDetailBackStep(
  state: ReaderDetailSessionState,
  options: {
    readonly isMobile: boolean;
    readonly collapseBeforeClose?: boolean;
  },
): ReaderDetailBackResult {
  if (!state.open) {
    return {
      consumed: false,
      action: "yield_to_reader",
      restoredViewport: null,
      nextState: { ...state, lastBackAction: "yield_to_reader" },
    };
  }

  if (options.isMobile) {
    const closed = closeReaderImageDetail(state, "close_mobile_fullscreen");
    return {
      consumed: true,
      action: "close_mobile_fullscreen",
      restoredViewport: closed.restoredViewport,
      nextState: closed.nextState,
    };
  }

  if (options.collapseBeforeClose && state.sidebarExpanded) {
    return {
      consumed: true,
      action: "collapse_sidebar",
      restoredViewport: null,
      nextState: {
        ...state,
        sidebarExpanded: false,
        lastBackAction: "collapse_sidebar",
      },
    };
  }

  const closed = closeReaderImageDetail(state, "close_detail");
  return {
    consumed: true,
    action: "close_detail",
    restoredViewport: closed.restoredViewport,
    nextState: closed.nextState,
  };
}

export function toggleReaderDetailBookmark(
  state: ReaderDetailSessionState,
  imageId: string,
): ReaderDetailSessionState {
  if (!imageId) return state;
  const exists = state.bookmarkedIds.includes(imageId);
  const bookmarkedIds = exists
    ? state.bookmarkedIds.filter((id) => id !== imageId)
    : [...state.bookmarkedIds, imageId];
  return {
    ...state,
    bookmarkedIds,
  };
}

export function updateReaderDetailTransform(
  state: ReaderDetailSessionState,
  patch: { readonly zoom?: number; readonly rotationDeg?: number },
): ReaderDetailSessionState {
  return {
    ...state,
    detailZoom:
      patch.zoom !== undefined ? clampReaderDetailZoom(patch.zoom) : state.detailZoom,
    detailRotationDeg:
      patch.rotationDeg !== undefined
        ? normalizeRotationDeg(patch.rotationDeg)
        : state.detailRotationDeg,
  };
}

export function updateReaderDetailSidebar(
  state: ReaderDetailSessionState,
  patch: {
    readonly mode?: PtiloDetailSidebarMode;
    readonly expanded?: boolean;
    readonly width?: number;
    readonly floatingPosition?: FloatingPoint;
  },
): ReaderDetailSessionState {
  return {
    ...state,
    sidebarMode: patch.mode ?? state.sidebarMode,
    sidebarExpanded: patch.expanded ?? state.sidebarExpanded,
    sidebarWidth:
      patch.width !== undefined
        ? clampSidebarWidth(patch.width)
        : state.sidebarWidth,
    floatingPosition: patch.floatingPosition ?? state.floatingPosition,
  };
}

export function jumpReaderDetailToPage(
  state: ReaderDetailSessionState,
  targetPageIndex: number,
): { readonly nextState: ReaderDetailSessionState; readonly targetPageIndex: number } {
  const totalPages = state.savedViewport?.totalPages ?? 1;
  const clamped = clampReaderPageIndex(targetPageIndex, totalPages);
  const nextSavedViewport = state.savedViewport
    ? { ...state.savedViewport, pageIndex: clamped }
    : null;
  return {
    targetPageIndex: clamped,
    nextState: {
      ...state,
      savedViewport: nextSavedViewport,
    },
  };
}

export function buildReaderDetailMetaRows(
  image: ReaderDetailImageItem | null,
): readonly ReaderDetailMetaRow[] {
  if (!image) return [];
  const rows: ReaderDetailMetaRow[] = [];
  const resolution =
    image.resolution ??
    (image.width && image.height ? `${image.width} × ${image.height}` : undefined);

  if (resolution) rows.push({ label: "分辨率", value: resolution });
  if (image.format) rows.push({ label: "格式", value: image.format.toUpperCase() });
  if (image.fileSizeBytes !== undefined) {
    rows.push({ label: "文件大小", value: formatFileSize(image.fileSizeBytes) });
  }
  if (image.fileName) rows.push({ label: "文件名", value: image.fileName });
  if (image.artistName) rows.push({ label: "作者", value: image.artistName });
  rows.push({ label: "页码", value: `第 ${Math.max(0, image.pageIndex) + 1} 页` });
  if (image.sourceUrl) rows.push({ label: "来源", value: image.sourceUrl });
  return rows;
}
