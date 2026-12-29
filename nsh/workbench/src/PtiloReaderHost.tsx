import { cleanup, Overlay, safeArea, signal, Storage, untracked, View, windowSize, type JSX } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { Reader } from "venire-reader";
import { RossiNativeReader } from "../../packages/reader-kit/src/rossi/RossiNativeReader";
import { PtiloReaderDetailAdapter } from "../../packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter";
import {
  createInitialReaderDetailState, openReaderImageDetail, closeReaderImageDetail,
  snapshotReaderViewport, updateReaderDetailSidebar, updateReaderDetailTransform,
} from "../../packages/venire-ui/src/components/detail/reader_detail_adapter_contract";
import { restoreReaderProgress, type openReaderProgress, type ReaderLaunch } from "./ptilo/readerLaunch";

export interface PtiloReaderHostProps {
  launch: ReaderLaunch;
  onClose: (page?: number) => void;
  onPageChange?: (index: number) => void;
  footer?: JSX.Element;
}

/** Only the overlay is removed on exit. The launching scroll view and detail
 * controls stay mounted and keep their native scroll position and focus. */
export function PtiloReaderHost(props: PtiloReaderHostProps) {
  const progress = signal<ReturnType<typeof openReaderProgress> | null>(null);
  let active = true;
  cleanup(() => { active = false; });
  void restoreReaderProgress(StateFacade, props.launch, Storage, () => active)
    .then(value => { if (active && value) progress.set(value); })
    .catch(e => {
      console.warn("Reader progress initialization failed", e);
      if (active) props.onClose();
    });
  return <>{progress() ? <ReaderOverlay {...props} progress={progress()!} /> : null}</>;
}

function ReaderOverlay(props: PtiloReaderHostProps & {progress: ReturnType<typeof openReaderProgress>}) {
  const launch = props.launch;
  const progress = props.progress;
  const close = () => props.onClose(progress.returnPage());
  const bookmarkRevision = signal(0);
  const detail = signal(createInitialReaderDetailState());
  const toggle = (page: number) => {
    progress.toggle(page);
    bookmarkRevision.update(n => n + 1);
    if (detail().selectedImage?.pageIndex === page) {
      detail.set({...detail(), bookmarkedIds: progress.bookmarked(page) ? [String(page)] : []});
    }
  };
  const closeDetail = () => detail.set(closeReaderImageDetail(detail()).nextState);
  const back = () => {
    if (detail().open) closeDetail();
    else close();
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
      onClose={close}
      onPageChange={page => {
        progress.setPage(page);
        props.onPageChange?.(page);
      }}
      onOpenDetail={showDetail}
      bookmarked={page => { bookmarkRevision(); return progress.bookmarked(page); }}
      onToggleBookmark={toggle}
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
          onToggleBookmark={id => toggle(Number(id))}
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
