// Cross-platform Roselle/Rossi NSH Reader orchestrator component.
// - No embedded GPUI (pure TSX Chrome + isolated surface + optional `nsh_gpu` host slot).
// - Aligns Rossi top bar & bottom bar UI via `nsh-m3 0.3.3` + `useVenireExpressiveTheme()`.
// - Schedules neighbor page prefetch (`FORWARD=8`, `BACKWARD=4`, online concurrency cap `3`)
//   with epoch isolation, `RossiPageLruCache` pinning, and stale result dropping.
// - Isolates zoom/pan inside `RossiReaderSurface` so chrome bars never re-render on zoom/pan.
// - Wires four-posture chrome visibility (`posture.ts`) and NSH-62 inspector mutual exclusion.

import { computed, effect, signal, untracked, View } from "nsh";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  resolveChromeVisibilityForPosture,
  type ReaderPosture,
} from "../posture";
import { RossiReaderBottomBar } from "./RossiReaderBottomBar";
import { RossiReaderEdgeProgressBar, RossiReaderPageInfoBadge } from "./RossiReaderOverlayHud";
import { RossiReaderSurface } from "./RossiReaderSurface";
import { RossiReaderTopBar } from "./RossiReaderTopBar";
import {
  ROSSI_PREFETCH_BACKWARD_WINDOW,
  ROSSI_PREFETCH_FORWARD_WINDOW,
  ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
  buildReaderDetailImagePayload,
  clampRossiPageIndex,
  computePrefetchWindow,
  createRossiJumpHistory,
  isStalePrefetchResult,
  normalizeRossiRotationDeg,
  recordRossiJump,
  selectNextPrefetchBatch,
  stepRossiJumpBack,
  stepRossiJumpForward,
  type RossiExternalActionItem,
  type RossiJumpHistoryState,
  type RossiImageDetailPayload,
  type RossiPrefetchTask,
  type RossiReaderFitMode,
  type RossiReaderLayoutMode,
  type RossiReaderPageMeta,
  type RossiReaderPanelId,
  type RossiReaderSortOrder,
  type RossiViewportSnapshot,
  type RossiZoomPanTransform,
} from "./rossi_reader_contract";
import { RossiPageLruCache } from "./rossi_reader_lru";

export interface RossiReaderViewProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly pages: readonly RossiReaderPageMeta[];
  readonly epoch?: number;
  readonly posture?: ReaderPosture;
  readonly inspectorOpen?: boolean;
  readonly initialPageIndex?: number;
  readonly initialLayoutMode?: RossiReaderLayoutMode;
  readonly initialDoublePage?: boolean;
  readonly initialRtl?: boolean;
  readonly initialFitMode?: RossiReaderFitMode;
  readonly initialSortOrder?: RossiReaderSortOrder;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  readonly safeAreaBottom?: number;
  readonly externalActions?: readonly RossiExternalActionItem[];
  readonly bookmarkedIds?: readonly string[];
  readonly lruCache?: RossiPageLruCache;
  readonly restoredViewport?: RossiViewportSnapshot | null;
  readonly restoreRequestId?: number;
  readonly renderNativeGpuHost?: (ctx: {
    readonly currentPage: number;
    readonly transform: RossiZoomPanTransform;
    readonly onTapDetail: () => void;
  }) => unknown;
  readonly onBack?: () => void;
  readonly onPageChange?: (pageIndex: number) => void;
  readonly onPrefetchRequest?: (tasks: readonly RossiPrefetchTask[], epoch: number) => void;
  readonly onImageTapDetail?: (payload: RossiImageDetailPayload) => void;
  readonly onToggleBookmark?: (pageId: string) => void;
  readonly onOpenOverview?: () => void;
  readonly onOpenSettings?: () => void;
  readonly onOpenMore?: () => void;
}

/**
 * Unified Roselle/Rossi NSH Reader core component (`@venire/reader-kit/rossi`).
 */
export function RossiReaderView(props: RossiReaderViewProps) {
  const theme = useVenireExpressiveTheme();

  const currentPage = signal(
    clampRossiPageIndex(props.initialPageIndex ?? 0, props.pages.length),
  );
  const chromeVisible = signal(true);
  const activePanel = signal<RossiReaderPanelId | null>(null);
  const layoutMode = signal<RossiReaderLayoutMode>(props.initialLayoutMode ?? "paged");
  const doublePage = signal<boolean>(props.initialDoublePage ?? false);
  const rtl = signal<boolean>(props.initialRtl ?? false);
  const fitMode = signal<RossiReaderFitMode>(props.initialFitMode ?? "original");
  const fitRequest = signal(0);
  const zoomLabel = signal(1);
  const sortOrder = signal<RossiReaderSortOrder>(props.initialSortOrder ?? "natural");
  const rotationDeg = signal<number>(0);
  const showThumbnailStrip = signal<boolean>(true);
  const bypassEnhanced = signal<boolean>(false);
  const jumpHistory = signal<RossiJumpHistoryState>(createRossiJumpHistory());

  const lruCache = props.lruCache ?? new RossiPageLruCache();
  const requestedKeys = new Set<string>();
  const lastEpoch: { current: number } = { current: props.epoch ?? 0 };
  const lastRestoreId: { current: number } = { current: -1 };
  const latestTransform: { current: RossiZoomPanTransform } = {
    current: { zoom: 1, panX: 0, panY: 0, rotationDeg: 0 },
  };

  const epoch = computed(() => props.epoch ?? 0);
  const viewportWidth = computed(() => props.viewportWidth ?? 1280);
  const viewportHeight = computed(() => props.viewportHeight ?? 800);
  const activePosture = computed<ReaderPosture>(() => props.posture ?? "docked");
  const chromeVis = computed(() =>
    resolveChromeVisibilityForPosture(activePosture(), chromeVisible()),
  );

  // Sync pageIndex & rotationDeg when returning from NSH-62 Image Detail or jumping pages.
  const syncRestoredViewport = () => {
    const vp = props.restoredViewport;
    const reqId = props.restoreRequestId ?? 0;
    if (!vp || reqId === lastRestoreId.current) return;
    lastRestoreId.current = reqId;
    const clamped = clampRossiPageIndex(vp.pageIndex, props.pages.length);
    currentPage.set(clamped);
    rotationDeg.set(normalizeRossiRotationDeg(vp.rotationDeg));
    latestTransform.current = {
      zoom: vp.zoom,
      panX: vp.panX,
      panY: vp.panY,
      rotationDeg: normalizeRossiRotationDeg(vp.rotationDeg),
    };
    dispatchPrefetchFor(clamped);
  };

  const currentBookmarked = computed(() => {
    const page = props.pages[currentPage()];
    if (!page) return false;
    return Boolean(page.bookmarked || props.bookmarkedIds?.includes(page.id));
  });

  const dispatchPrefetchFor = (pageIndex: number) => {
    if (props.pages.length === 0) return;
    const currentEpoch = epoch();
    if (isStalePrefetchResult(lastEpoch.current, currentEpoch)) {
      requestedKeys.clear();
      lastEpoch.current = currentEpoch;
    }
    lruCache.pin(pageIndex, currentEpoch);
    if (!props.onPrefetchRequest) return;
    const windowTasks = computePrefetchWindow(pageIndex, props.pages.length, {
      forwardWindow: ROSSI_PREFETCH_FORWARD_WINDOW,
      backwardWindow: ROSSI_PREFETCH_BACKWARD_WINDOW,
      epoch: currentEpoch,
    });
    const batch = selectNextPrefetchBatch(
      windowTasks,
      requestedKeys,
      ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY,
    );
    if (batch.length === 0) return;
    for (const task of batch) {
      requestedKeys.add(`${task.epoch}:${task.pageIndex}`);
      lruCache.markInFlight(task.pageIndex, task.epoch);
    }
    props.onPrefetchRequest(batch, currentEpoch);
  };

  const goToPage = (nextIndex: number, recordHistory: boolean = true) => {
    if (props.pages.length === 0) return;
    const clamped = clampRossiPageIndex(nextIndex, props.pages.length);
    if (recordHistory) {
      jumpHistory.update((h) => recordRossiJump(h, currentPage(), clamped, props.pages.length));
    }
    currentPage.set(clamped);
    props.onPageChange?.(clamped);
    dispatchPrefetchFor(clamped);
  };

  const stepJumpBack = () => {
    const res = stepRossiJumpBack(jumpHistory(), currentPage(), props.pages.length);
    if (res.targetPage === null) return;
    jumpHistory.set(res.history);
    goToPage(res.targetPage, false);
  };

  const stepJumpForward = () => {
    const res = stepRossiJumpForward(jumpHistory(), currentPage(), props.pages.length);
    if (res.targetPage === null) return;
    jumpHistory.set(res.history);
    goToPage(res.targetPage, false);
  };

  const handleImageTapDetail = (payload: RossiImageDetailPayload) => {
    // Mutually exclude TopBar secondary tool panels when opening NSH-62 Detail / Inspector.
    activePanel.set(null);
    props.onImageTapDetail?.(payload);
  };

  const openCurrentPageDetail = () => {
    const idx = currentPage();
    const page = props.pages[idx];
    if (!page || !props.onImageTapDetail) return;
    handleImageTapDetail(
      buildReaderDetailImagePayload(page, idx, props.pages.length, {
        ...latestTransform.current,
        rotationDeg: rotationDeg(),
      }),
    );
  };

  effect(() => {
    syncRestoredViewport();
  });
  // Trigger initial neighbor prefetch window and re-dispatch on epoch switches.
  effect(() => {
    epoch();
    untracked(() => dispatchPrefetchFor(currentPage()));
  });

  return (
    <View
      testID="rossi-reader-root"
      accessibilityLabel={`Rossi 阅读器 ${props.title ?? ""}`}
      class="w-full h-full flex-col"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {chromeVis().topBar ? (
        <RossiReaderTopBar
          title={props.title ?? "漫画阅读"}
          subtitle={props.subtitle}
          currentPage={currentPage()}
          totalPages={props.pages.length}
          availableWidth={viewportWidth()}
          layoutMode={layoutMode()}
          doublePage={doublePage()}
          rtl={rtl()}
          rotationDeg={rotationDeg()}
          fitMode={fitMode()}
          zoom={zoomLabel()}
          sortOrder={sortOrder()}
          activePanel={props.inspectorOpen ? null : activePanel()}
          bypassEnhanced={bypassEnhanced()}
          externalActions={props.externalActions}
          onBack={props.onBack}
          onTogglePanel={(panel) => activePanel.set(panel)}
          onLayoutModeChange={(mode) => layoutMode.set(mode)}
          onToggleDoublePage={() => doublePage.update((v) => !v)}
          onToggleRtl={() => rtl.update((v) => !v)}
          onRotateStep={() => rotationDeg.update((deg) => normalizeRossiRotationDeg(deg + 90))}
          onResetRotation={() => rotationDeg.set(0)}
          onFitModeChange={fit => {
            fitMode.set(fit);
            fitRequest.update(id => id + 1);
          }}
          onSortOrderChange={(order) => sortOrder.set(order)}
          onToggleBypassEnhanced={() => bypassEnhanced.update((v) => !v)}
          onOpenMore={props.onOpenMore}
          onOpenSettings={props.onOpenSettings}
        />
      ) : null}

      <RossiReaderSurface
        pages={props.pages}
        currentPage={currentPage()}
        layoutMode={layoutMode()}
        doublePage={doublePage()}
        rtl={rtl()}
        fitMode={fitMode()}
        fitRequest={fitRequest()}
        onResetFit={() => fitMode.set("original")}
        rotationDeg={rotationDeg()}
        viewportWidth={viewportWidth()}
        viewportHeight={viewportHeight()}
        restoredViewport={props.restoredViewport}
        restoreRequestId={props.restoreRequestId}
        renderNativeGpuHost={props.renderNativeGpuHost}
        onImageTapDetail={props.onImageTapDetail ? handleImageTapDetail : undefined}
        onToggleChrome={() => chromeVisible.update((v) => !v)}
        onTransformChange={(transform) => {
          // Stored in a plain ref so chrome bars never re-render during zoom/pan.
          latestTransform.current = transform;
          zoomLabel.set(transform.zoom);
        }}
        onVisiblePageChange={(idx) => {
          if (idx !== currentPage()) {
            currentPage.set(idx);
            props.onPageChange?.(idx);
            dispatchPrefetchFor(idx);
          }
        }}
      />

      <RossiReaderPageInfoBadge
        currentPage={currentPage()}
        totalPages={props.pages.length}
        rtl={rtl()}
        vertical={layoutMode() === "vertical"}
        visible={!chromeVis().bottomBar}
        safeAreaBottom={props.safeAreaBottom}
      />

      <RossiReaderEdgeProgressBar
        currentPage={currentPage()}
        totalPages={props.pages.length}
        rtl={layoutMode() !== "vertical" && rtl()}
        visible={!chromeVis().bottomBar}
      />

      {chromeVis().bottomBar ? (
        <RossiReaderBottomBar
          pages={props.pages}
          currentPage={currentPage()}
          viewportWidth={chromeVis().compactBottomBar ? Math.min(viewportWidth(), 480) : viewportWidth()}
          rtl={rtl()}
          showThumbnailStrip={chromeVis().compactBottomBar ? false : showThumbnailStrip()}
          hasExternalActions={(props.externalActions?.length ?? 0) > 0}
          bookmarked={currentBookmarked()}
          safeAreaBottom={props.safeAreaBottom}
          jumpHistory={jumpHistory()}
          onJumpHistoryBack={stepJumpBack}
          onJumpHistoryForward={stepJumpForward}
          onPageChange={(idx) => goToPage(idx, true)}
          onToggleRtl={() => rtl.update((v) => !v)}
          onToggleThumbnailStrip={() => showThumbnailStrip.update((v) => !v)}
          onToggleBookmark={
            props.onToggleBookmark
              ? () => {
                  const page = props.pages[currentPage()];
                  if (page) props.onToggleBookmark?.(page.id);
                }
              : undefined
          }
          onOpenOverview={props.onOpenOverview}
          onOpenDetail={props.onImageTapDetail ? openCurrentPageDetail : undefined}
          onOpenSettings={props.onOpenSettings}
        />
      ) : null}
    </View>
  );
}
