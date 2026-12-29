import { Overlay, safeArea, signal, untracked, View, windowSize, type JSX } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { Reader } from "venire-reader";
import { RossiNativeReader } from "../../packages/reader-kit/src/rossi/RossiNativeReader";
import { PtiloReaderDetailAdapter } from "../../packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter";
import {
  createInitialReaderDetailState, openReaderImageDetail, closeReaderImageDetail,
  snapshotReaderViewport, updateReaderDetailSidebar, updateReaderDetailTransform,
} from "../../packages/venire-ui/src/components/detail/reader_detail_adapter_contract";
import { openReaderProgress, type ReaderLaunch } from "./ptilo/readerLaunch";

export interface PtiloReaderHostProps {
  launch: ReaderLaunch;
  onClose: () => void;
  onPageChange?: (index: number) => void;
  footer?: JSX.Element;
}

/** Only the overlay is removed on exit. The launching scroll view and detail
 * controls stay mounted and keep their native scroll position and focus. */
export function PtiloReaderHost(props: PtiloReaderHostProps) {
  const launch = props.launch;
  const progress = openReaderProgress(StateFacade, launch);
  const detail = signal(createInitialReaderDetailState());
  const closeDetail = () => detail.set(closeReaderImageDetail(detail()).nextState);
  const back = () => {
    if (detail().open) closeDetail();
    else props.onClose();
    return true;
  };
  const showDetail = (pageIndex: number) => {
    const source = launch.source;
    const page = source.kind === "ptilo" ? source.pages[pageIndex] : undefined;
    const id = String(pageIndex);
    const viewport = snapshotReaderViewport({pageIndex, totalPages: launch.count ?? pageIndex + 1});
    const selected = {
      id, pageIndex, title: launch.title, artistName: launch.artist, tags: launch.tags,
      src: page?.src.startsWith("/") ? page.src : undefined,
      sourceUrl: source.kind === "local" ? source.path : page?.src,
    };
    detail.set({...openReaderImageDetail(detail(), selected, viewport),
      bookmarkedIds: progress.bookmarked(pageIndex) ? [id] : [],
    });
  };
  const viewport = untracked(() => (
    <RossiNativeReader
      title={launch.title}
      sourceDescriptor={progress.descriptor}
      viewportWidth={windowSize().width}
      viewportHeight={windowSize().height}
      safeAreaTop={safeArea().top}
      safeAreaBottom={safeArea().bottom}
      onClose={props.onClose}
      onPageChange={page => {
        progress.setPage(page);
        props.onPageChange?.(page);
      }}
      onOpenDetail={showDetail}
    />
  ));
  const sidebar = (patch: Parameters<typeof updateReaderDetailSidebar>[1]) =>
    detail.update(state => updateReaderDetailSidebar(state, patch));
  return (
    <Overlay onCancel={back} style={{top: 0, bottom: 0, left: 0, right: 0}}>
      <View testID="ptilo-rossi-reader" class="flex-1 relative flex-col">
        <View class="flex-1 overflow-hidden">
        <PtiloReaderDetailAdapter
          readerContent={viewport}
          state={detail()}
          availableWidth={windowSize().width}
          availableHeight={windowSize().height}
          safeAreaTop={safeArea().top}
          safeAreaBottom={safeArea().bottom}
          onCloseDetail={closeDetail}
          onPredictiveBack={back}
          onChangeSidebarMode={mode => sidebar({mode})}
          onChangeSidebarExpanded={expanded => sidebar({expanded})}
          onChangeSidebarWidth={width => sidebar({width})}
          onChangeFloatingPosition={floatingPosition => sidebar({floatingPosition})}
          onToggleBookmark={id => {
            const page = Number(id);
            progress.toggle(page);
            detail.set({...detail(), bookmarkedIds: progress.bookmarked(page) ? [id] : []});
          }}
          onChangeDetailZoom={zoom => detail.update(state => updateReaderDetailTransform(state, {zoom}))}
          onRotate90={() => detail.update(state => updateReaderDetailTransform(state, {rotationDeg: state.detailRotationDeg + 90}))}
          onResetTransform={() => detail.update(state => updateReaderDetailTransform(state, {zoom: 1, rotationDeg: 0}))}
          onJumpToPage={page => { Reader.goTo(page); closeDetail(); }}
        />
        </View>
        {props.footer}
      </View>
    </Overlay>
  );
}
