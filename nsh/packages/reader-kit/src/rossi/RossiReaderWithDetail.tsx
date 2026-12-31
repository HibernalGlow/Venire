// End-to-end composed Roselle/Rossi NSH Reader + Image Detail adapter (NSH-61 + NSH-62).
// Connects preload window, isolated zoom/pan, pagination, tap-to-detail (desktop 4-mode
// sidebar + mobile fullscreen Predictive Back), bookmark sync, and exact viewport restore.

import { signal } from "nsh";
import {
  PtiloReaderDetailAdapter,
  READER_DETAIL_ZOOM_DEFAULT,
  closeReaderImageDetail,
  createInitialReaderDetailState,
  jumpReaderDetailToPage,
  openReaderImageDetail,
  resolveReaderDetailBackStep,
  toggleReaderDetailBookmark,
  updateReaderDetailSidebar,
  updateReaderDetailTransform,
  type ReaderDetailSessionState,
} from "../../../venire-ui/src/components/detail/PtiloReaderDetailAdapter";
import type { PtiloDetailSidebarMode } from "../../../venire-ui/src/components/detail/detail_sidebar_modes_contract";
import { RossiReaderView, type RossiReaderViewProps } from "./RossiReaderView";
import {
  buildReaderDetailImagePayload,
  type RossiImageDetailPayload,
  type RossiViewportSnapshot,
} from "./rossi_reader_contract";

export interface RossiReaderWithDetailProps
  extends Omit<RossiReaderViewProps, "inspectorOpen" | "restoredViewport" | "restoreRequestId"> {
  readonly isPhone?: boolean;
  readonly safeAreaTop?: number;
  readonly initialDetailMode?: PtiloDetailSidebarMode;
  readonly initialDetailOpen?: boolean;
  readonly onDetailStateChange?: (state: ReaderDetailSessionState) => void;
  readonly onViewportRestored?: (snapshot: RossiViewportSnapshot) => void;
}

export function RossiReaderWithDetail(props: RossiReaderWithDetailProps) {
  const initialState = (() => {
    const base = createInitialReaderDetailState({
      sidebarMode: props.initialDetailMode ?? "dockedRight",
      bookmarkedIds: props.bookmarkedIds ?? [],
    });
    if (props.initialDetailOpen && props.pages.length > 0) {
      const idx = Math.max(0, Math.min(props.pages.length - 1, props.initialPageIndex ?? 0));
      const p = props.pages[idx];
      const payload = buildReaderDetailImagePayload(p, idx, props.pages.length, {
        zoom: 1,
        panX: 0,
        panY: 0,
        rotationDeg: 0,
      });
      return openReaderImageDetail(
        base,
        {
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
        },
        payload.viewport,
      );
    }
    return base;
  })();

  const detailState = signal<ReaderDetailSessionState>(initialState);
  const restoredViewport = signal<RossiViewportSnapshot | null>(null);
  const restoreRequestId = signal<number>(0);

  const updateDetail = (next: ReaderDetailSessionState) => {
    detailState.set(next);
    props.onDetailStateChange?.(next);
  };

  const applyRestore = (vp: RossiViewportSnapshot | null) => {
    if (!vp) return;
    restoredViewport.set(vp);
    restoreRequestId.update((n) => n + 1);
    props.onViewportRestored?.(vp);
  };

  const handleOpenDetail = (payload: RossiImageDetailPayload) => {
    props.onImageTapDetail?.(payload);
    const next = openReaderImageDetail(
      detailState(),
      {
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
      },
      payload.viewport,
    );
    updateDetail(next);
  };

  const handleCloseDetail = () => {
    const res = closeReaderImageDetail(detailState());
    updateDetail(res.nextState);
    applyRestore(res.restoredViewport);
  };

  const handlePredictiveBack = (): boolean => {
    const step = resolveReaderDetailBackStep(detailState(), {
      isMobile: Boolean(props.isPhone || (props.viewportWidth ?? 1280) < 720),
    });
    if (!step.consumed) return false;
    updateDetail(step.nextState);
    applyRestore(step.restoredViewport);
    return true;
  };

  const handleJumpToPage = (pageIndex: number) => {
    const jumped = jumpReaderDetailToPage(detailState(), pageIndex);
    const closed = closeReaderImageDetail(jumped.nextState);
    updateDetail(closed.nextState);
    applyRestore(closed.restoredViewport);
    props.onPageChange?.(jumped.targetPageIndex);
  };

  const handleToggleBookmark = (imageId: string) => {
    updateDetail(toggleReaderDetailBookmark(detailState(), imageId));
    props.onToggleBookmark?.(imageId);
  };

  const {
    isPhone: _isPhone,
    safeAreaTop: _safeAreaTop,
    initialDetailMode: _initialDetailMode,
    initialDetailOpen: _initialDetailOpen,
    onDetailStateChange: _onDetailStateChange,
    onViewportRestored: _onViewportRestored,
    ...readerProps
  } = props;

  const readerNode = (
    <RossiReaderView
      {...readerProps}
      inspectorOpen={detailState().open}
      bookmarkedIds={detailState().bookmarkedIds}
      restoredViewport={restoredViewport()}
      restoreRequestId={restoreRequestId()}
      onImageTapDetail={handleOpenDetail}
      onToggleBookmark={handleToggleBookmark}
    />
  );

  return (
    <PtiloReaderDetailAdapter
      state={detailState()}
      availableWidth={props.viewportWidth ?? 1280}
      availableHeight={props.viewportHeight ?? 800}
      isPhone={props.isPhone}
      safeAreaTop={props.safeAreaTop}
      safeAreaBottom={props.safeAreaBottom}
      readerContent={readerNode}
      onChangeSidebarMode={(mode) =>
        updateDetail(updateReaderDetailSidebar(detailState(), { mode }))
      }
      onChangeSidebarExpanded={(expanded) =>
        updateDetail(updateReaderDetailSidebar(detailState(), { expanded }))
      }
      onChangeSidebarWidth={(width) =>
        updateDetail(updateReaderDetailSidebar(detailState(), { width }))
      }
      onChangeFloatingPosition={(floatingPosition) =>
        updateDetail(updateReaderDetailSidebar(detailState(), { floatingPosition }))
      }
      onToggleBookmark={handleToggleBookmark}
      onChangeDetailZoom={(zoom) =>
        updateDetail(updateReaderDetailTransform(detailState(), { zoom }))
      }
      onRotate90={() =>
        updateDetail(
          updateReaderDetailTransform(detailState(), {
            rotationDeg: detailState().detailRotationDeg + 90,
          }),
        )
      }
      onResetTransform={() =>
        updateDetail(
          updateReaderDetailTransform(detailState(), {
            zoom: READER_DETAIL_ZOOM_DEFAULT,
            rotationDeg: 0,
          }),
        )
      }
      onJumpToPage={handleJumpToPage}
      onCloseDetail={handleCloseDetail}
      onPredictiveBack={handlePredictiveBack}
    />
  );
}
