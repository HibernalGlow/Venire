import { acquireReaderLayer } from "./readerLayer";
export { readerLayerVisible } from "./readerLayer";
import { coverDetailPlayback } from "../../packages/venire-ui/src/components/detail/NativePlaybackSurface";
import { computed, effect, cleanup, Overlay, safeArea, signal, Storage, Text, untracked, View, windowSize, type JSX } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { StateFacade } from "venire-state-nshm";

import { RossiNativeReader } from "../../packages/reader-kit/src/rossi/RossiNativeReader";
import { PtiloReaderDetailAdapter } from "../../packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter";
import {
  createMediaDescriptor,
  isVideoMediaUrl,
  VenireUnifiedMediaSurface,
  type UgoiraResolvedGif,
  type VenireMediaDescriptor,
} from "../../packages/venire-ui/src/components/detail";
import { detailHexAlpha } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  createInitialReaderDetailState, openReaderImageDetail, closeReaderImageDetail,
  snapshotReaderViewport, updateReaderDetailSidebar, updateReaderDetailTransform,
} from "../../packages/venire-ui/src/components/detail/reader_detail_adapter_contract";
import { restoreReaderProgress, type BreezeComicChapterRef, type openReaderProgress, type ReaderLaunch } from "./ptilo/readerLaunch";
import { resolveOriginalMedia, resolvePtiloUgoiraPlayback } from "./ptiloBackend";
import { downloadRequest } from "./downloadClient";
import { maybeAutoBookmarkRossiDownload } from "./rossiDownloads";
import { loadRossiPreferences, queryBookshelf, saveRossiReaderPreferences, recordBreezeReadingProgress, resolveBreezeCover } from "./rossiBackend";
import {
  closeRossiReaderSession,
  getRossiReaderSessionView,
  hydrateRossiReaderGlobalPreference,
  mergeRossiReaderPreferences,
  openRossiReaderSession,
  registerRossiStateFacade,
  setRossiBookPreferenceOverride,
  toBookPreferenceOverride,
  turnRossiReaderPage,
} from "./rossiCruxBridge";

registerRossiStateFacade(StateFacade);

export interface PtiloReaderHostProps {
  launch: ReaderLaunch;
  onClose: (page?: number) => void;
  onPageChange?: (index: number, pageCount?: number) => void;
  onSelectChapter?: (chapter: BreezeComicChapterRef) => void;
  chapterStatus?: () => {chapter: {title: string}; loading: boolean} | null;
  retryChapter?: () => void;
  /** Optional Pixiv Ugoira resolver; defaults to `resolvePtiloUgoiraPlayback`. */
  resolveUgoira?: (illustId: number) => Promise<UgoiraResolvedGif | null>;
  /** Optional bookshelf context ordering for Crux prev/next book navigation. */
  shelfContextKeys?: readonly string[];
  footer?: JSX.Element;
}

export function resolveReaderMediaAt(
  launch: ReaderLaunch,
  pageIndex: number,
): VenireMediaDescriptor | null {
  const explicit = launch.mediaItems?.[pageIndex];
  if (explicit && (explicit.kind === "video" || explicit.kind === "ugoira")) {
    return explicit;
  }
  if (launch.source.kind === "local" && pageIndex === 0 && isVideoMediaUrl(launch.source.path)) {
    return createMediaDescriptor({
      src: launch.source.path,
      hints: { siteKey: "local" },
      fallbackId: launch.source.path,
      label: launch.title,
    });
  }
  if (launch.source.kind !== "local") {
    const page = launch.source.pages[pageIndex];
    if (page && isVideoMediaUrl(page.src)) {
      return createMediaDescriptor({
        src: page.src,
        posterUrl: page.thumbnailUrl,
        hints: { siteKey: launch.source.kind==="ptilo" ? launch.source.sourceId : launch.source.pluginId },
        fallbackId: `${launch.source.kind==="ptilo" ? launch.source.artworkId : launch.source.comicId}:p${pageIndex}`,
      });
    }
  }
  return null;
}

function hasReadableContent(launch: ReaderLaunch): boolean {
  if (launch.mediaItems && launch.mediaItems.length > 0) return true;
  return launch.source.kind === "local"
    ? launch.source.path.trim().length > 0
    : launch.source.pages.length > 0;
}

function formatInitError(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }
  return "阅读状态暂时不可用";
}

function readerLaunchIdentity(launch: ReaderLaunch): string {
  const src = launch.source;
  if (src.kind === "breezeComic") {
    return `breezeComic:${src.pluginId}:${src.comicId}:${src.chapterId}`;
  }
  if (src.kind === "ptilo") {
    return `ptilo:${src.sourceId}:${src.artworkId}`;
  }
  return src.matchedPages?.length
    ? `local:${src.path}:matched:${src.matchedPages.join("\0")}`
    : `local:${src.path}`;
}

/** Only the overlay is removed on exit. The launching scroll view and detail
 * controls stay mounted and keep their native scroll position and focus. */
export function PtiloReaderHost(props: PtiloReaderHostProps) {
  cleanup(acquireReaderLayer());
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const progress = signal<ReturnType<typeof openReaderProgress> | null>(null);
  const errorMessage = signal<string | null>(null);
  const loading = signal(hasReadableContent(props.launch));
  let active = true;
  let requestId = 0;
  let lastLaunchKey: string | null = null;
  cleanup(() => { active = false; });

  const loadProgress = () => {
    const currentLaunch = props.launch;
    if (!hasReadableContent(currentLaunch)) {
      loading.set(false);
      errorMessage.set(null);
      return;
    }
    const currentRequest = ++requestId;
    loading.set(true);
    errorMessage.set(null);
    void restoreReaderProgress(StateFacade, currentLaunch, Storage, () => active && currentRequest === requestId)
      .then(value => {
        if (!active || currentRequest !== requestId) return;
        if (value) {
          progress.set(value);
        } else {
          errorMessage.set("未能恢复阅读进度");
        }
        loading.set(false);
      })
      .catch(e => {
        console.warn("Reader progress initialization failed", e);
        if (!active || currentRequest !== requestId) return;
        errorMessage.set(formatInitError(e));
        loading.set(false);
      });
  };

  effect(() => {
    const nextKey = readerLaunchIdentity(props.launch);
    if (lastLaunchKey === nextKey) return;
    lastLaunchKey = nextKey;
    progress.set(null);
    loadProgress();
  });

  const closeOverlay = () => {
    props.onClose();
    return true;
  };

  const renderStatusOverlay = (opts: {
    testID: string;
    label: string;
    title: string;
    description: string;
    isError?: boolean;
    busy?: boolean;
    onRetry?: () => void;
    cancelLabel?: string;
  }) => (
    <Overlay onCancel={closeOverlay} style={{ top: 0, bottom: 0, left: 0, right: 0 }}>
      <View
        testID={opts.testID}
        accessibilityLabel={opts.label}
        accessibilityState={{ busy: Boolean(opts.busy) }}
        class="flex-1 items-center justify-center"
        style={{
          backgroundColor: c().surface,
          paddingTop: Math.max(24, safeArea().top),
          paddingBottom: Math.max(24, safeArea().bottom),
          paddingLeft: 24,
          paddingRight: 24,
        }}
      >
        <View
          class="flex-col items-center"
          style={{
            maxWidth: 360,
            width: "100%",
            borderRadius: 20,
            padding: 24,
            rowGap: 12,
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: opts.isError
              ? detailHexAlpha(c().error, 0.4)
              : detailHexAlpha(c().outlineVariant, 0.32),
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: opts.isError ? c().error : c().onSurface,
              textAlign: "center",
            }}
          >
            {opts.title}
          </Text>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 20,
              color: c().onSurfaceVariant,
              textAlign: "center",
            }}
          >
            {opts.description}
          </Text>
          <View class="flex-row items-center justify-center flex-wrap" style={{ columnGap: 10, rowGap: 8, marginTop: 4 }}>
            {opts.onRetry ? (
              <Button
                testID="ptilo-rossi-reader-retry-btn"
                variant="filled"
                size="small"
                label="重试"
                accessibilityLabel="重试初始化阅读进度"
                accessibilityState={{ disabled: false }}
                onPress={opts.onRetry}
              />
            ) : null}
            <Button
              testID="ptilo-rossi-reader-close-btn"
              variant={opts.onRetry ? "tonal" : "filled"}
              size="small"
              label={opts.cancelLabel ?? "返回"}
              accessibilityLabel="关闭阅读器并返回"
              accessibilityState={{ disabled: false }}
              onPress={closeOverlay}
            />
          </View>
        </View>
      </View>
    </Overlay>
  );

  return (
    <>
      {progress() ? (
        <ReaderOverlay {...props} progress={progress()!} />
      ) : !hasReadableContent(props.launch) ? (
        renderStatusOverlay({
          testID: "ptilo-rossi-reader-empty",
          label: `阅读器空态：${props.launch.title}`,
          title: "暂无可阅读页面",
          description:
            props.launch.source.kind === "local"
              ? "未获取到有效的本地文件路径，请返回列表确认文件是否存在后重新打开。"
              : "当前作品缺少可用原图页面，请返回作品详情刷新后重试。",
        })
      ) : errorMessage() ? (
        renderStatusOverlay({
          testID: "ptilo-rossi-reader-error",
          label: `阅读器加载失败：${props.launch.title}`,
          title: "阅读进度初始化失败",
          description: `${errorMessage()}。您可以点击重试恢复，或返回上一页后重新打开。`,
          isError: true,
          onRetry: loadProgress,
        })
      ) : loading() ? (
        renderStatusOverlay({
          testID: "ptilo-rossi-reader-loading",
          label: `正在恢复阅读进度：${props.launch.title}`,
          title: "正在打开阅读器…",
          description: `正在为「${props.launch.title}」恢复上次阅读位置与书签。`,
          busy: true,
          cancelLabel: "取消",
        })
      ) : null}
    </>
  );
}

function ReaderOverlay(props: PtiloReaderHostProps & {progress: ReturnType<typeof openReaderProgress>}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const launch = props.launch;
  const progress = props.progress;
  coverDetailPlayback();
  const syncBreezeHistory = (pageIndex: number) => {
    if (launch.source.kind !== "breezeComic") return;
    turnRossiReaderPage(pageIndex);
    try {
      recordBreezeReadingProgress({
        pluginId: launch.source.pluginId,
        comicId: launch.source.comicId,
        title: launch.source.comicTitle ?? launch.title,
        chapterId: launch.source.chapterId,
        chapterTitle: launch.source.chapterTitle,
        chapterOrder: launch.source.chapterOrder,
        pageIndex,
        pageCount: launch.count,
      });
    } catch {
      // Offline/headless environments without BreezeFacade degrade cleanly.
    }
  };
  const totalPages = Math.max(
    1,
    launch.count ??
      launch.mediaItems?.length ??
      (launch.source.kind === "local" ? 1 : launch.source.pages.length),
  );
  // The local archive index is not available until Rust opens the book.
  const requestedPage = Math.max(0, progress.descriptor.page ?? launch.requested ?? 0);
  const initialPage = launch.source.kind === "local" && launch.count == null
    ? requestedPage : Math.min(totalPages - 1, requestedPage);
  const rossiBookKey = launch.source.kind === "breezeComic"
    ? `${launch.source.pluginId}:${launch.source.comicId}`
    : launch.source.kind === "ptilo"
      ? `ptilo:${launch.source.sourceId}:${launch.source.artworkId}`
      : `local:${launch.source.path}`;
  const baseRossiPrefs = loadRossiPreferences(rossiBookKey);
  const hasPerWorkOverride = signal(false);
  const ptiloGlobalStorageKey = "ptilo.reader.prefs.v1:global";
  const ptiloWorkStorageKey = `ptilo.reader.prefs.v1:work:${rossiBookKey}`;
  if (launch.source.kind === "breezeComic") {
    hydrateRossiReaderGlobalPreference({readMode: 1, ...baseRossiPrefs});
    openRossiReaderSession({
      uniqueKey: rossiBookKey,
      chapterId: launch.source.chapterId,
      pageIndex: initialPage,
      shelfContextKeys: props.shelfContextKeys,
    });
    cleanup(() => { closeRossiReaderSession(); });
  }
  let effectiveRossiPrefs = launch.source.kind === "breezeComic"
    ? mergeRossiReaderPreferences(baseRossiPrefs, getRossiReaderSessionView())
    : baseRossiPrefs;
  const clearPerWorkOverride = () => {
    hasPerWorkOverride.set(false);
    void Storage.setItem(ptiloWorkStorageKey, "{}").catch(() => {});
  };
  const close = () => {
    const lastPage = progress.returnPage();
    if (lastPage !== undefined) syncBreezeHistory(lastPage);
    if (launch.source.kind === "breezeComic") closeRossiReaderSession();
    props.onClose(lastPage);
  };
  const currentPage = signal(initialPage);
  const checked = signal<{index:number; media:VenireMediaDescriptor | null} | null>(null);
  const retry = signal(0);
  effect(() => {
    retry();
    const index = currentPage();
    const item = launch.mediaItems?.[index];
    let live = true;
    if (!item?.needsProbe) return;
    checked.set(null);
    cleanup(() => { live = false; });
    void resolveOriginalMedia(item).then(media => {
      if (live) checked.set({index, media});
    }, () => {
      if (live) checked.set({index, media:null});
    });
  });
  const activeMedia = computed(() => {
    const index = currentPage();
    const item = launch.mediaItems?.[index];
    if (!item?.needsProbe) return resolveReaderMediaAt(launch,index);
    const result = checked();
    const media = result?.index===index && result.media || item;
    return media.kind==="image" && !media.needsProbe ? null : media;
  });
  const mixed = launch.mediaItems?.some(item => item.kind !== "image" || item.needsProbe) ||
    (launch.source.kind !== "local" && launch.source.pages.some(page => isVideoMediaUrl(page.src)));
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
    const page = source.kind === "local" ? undefined : source.pages[pageIndex];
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
  const stepMediaPage = (delta: -1 | 1) => {
    const next = Math.max(0, Math.min(totalPages - 1, currentPage() + delta));
    if (next === currentPage()) return;
    currentPage.set(next);
    progress.setPage(next);
    syncBreezeHistory(next);
    props.onPageChange?.(next, totalPages > 0 ? totalPages : undefined);

  };

  let jumpToPage: ((index:number)=>void) | undefined;
  const comic = launch.source.kind === "breezeComic" ? launch.source : undefined;
  const isChapterDownloaded = () => {
    if (!comic) return false;
    try {
      const rows = queryBookshelf("downloads.chapters", {
        source: comic.pluginId,
        comicId: comic.comicId,
        chapterId: comic.chapterId,
      }) as Record<string, unknown>[];
      return rows.some(row => row.chapterId === comic.chapterId);
    } catch {
      return false;
    }
  };
  const chapterDownloaded = signal(isChapterDownloaded());
  const downloadingChapter = signal(false);
  const downloadCurrentChapter = comic ? () => {
    if (downloadingChapter()) return;
    downloadingChapter.set(true);
    void downloadRequest<{ count: number; errors: string[] }>({
      op: "chapters",
      selected: [comic.chapterId],
      chapters: comic.chapters,
      book: {
        source: comic.pluginId,
        comicId: comic.comicId,
        title: comic.comicTitle ?? launch.title,
      },
    })
      .then(result => {
        if (result.count > 0) {
          chapterDownloaded.set(true);
          maybeAutoBookmarkRossiDownload({
            source: comic.pluginId,
            comicId: comic.comicId,
            title: comic.comicTitle ?? launch.title,
            chapterCount: comic.chapters.length,
            chapterTitle: comic.chapterTitle,
            action: "enqueue",
          });
        }
      })
      .catch(err => {
        console.warn("[PtiloReaderHost] downloadCurrentChapter failed:", err);
      })
      .finally(() => {
        downloadingChapter.set(false);
      });
  } : undefined;
  const overviewChapters = comic && comic.chapters.length > 1 && props.onSelectChapter ? {
    current: comic.chapterId, title: comic.chapterTitle, items: comic.chapters,
    select: (index: number) => props.onSelectChapter?.(comic.chapters[index]),
  } : undefined;
  const imageViewport = () => untracked(() => (
    <RossiNativeReader
      overviewChapters={overviewChapters}
      title={launch.title}
      artist={launch.artist}
      workKey={rossiBookKey}
      hasPerWorkOverride={hasPerWorkOverride()}
      onClearPerWorkOverride={clearPerWorkOverride}
      sourceDescriptor={{...progress.descriptor, page:currentPage(), mixedMedia:mixed,
        ...(progress.descriptor.kind!=="local" && mixed ? {
          pages:progress.descriptor.pages.map((p,i)=>({
            ...p, standalone:!!launch.mediaItems?.[i]?.needsProbe || !!resolveReaderMediaAt(launch,i),
            src:i===currentPage() && checked()?.index===i && checked()?.media ? checked()!.media!.src : p.src,
          }))
        } : {})}}
      rossiPreferences={effectiveRossiPrefs}
      onSavePreferences={(patch, scope = "global") => {
        const savedNative = saveRossiReaderPreferences(rossiBookKey, patch);
        // For Ptilo & local sources where BreezeFacade may not be mounted, persist via NSH Storage.
        const storageKey = scope === "perWork" ? ptiloWorkStorageKey : ptiloGlobalStorageKey;
        if (scope === "perWork") hasPerWorkOverride.set(true);
        if (!savedNative && launch.source.kind === "breezeComic") return false;
        effectiveRossiPrefs = {...effectiveRossiPrefs, ...patch};
        if (launch.source.kind !== "breezeComic") {
          void Storage.setItem(storageKey, JSON.stringify(effectiveRossiPrefs)).catch(() => {});
        }
        if (launch.source.kind === "breezeComic") {
          if (scope === "perWork") {
            setRossiBookPreferenceOverride(rossiBookKey, toBookPreferenceOverride(patch));
          } else {
            hydrateRossiReaderGlobalPreference(effectiveRossiPrefs);
          }
        }
        return true;
      }}
      resolveImage={resolveBreezeCover}
      onJumpReady={jump => { jumpToPage = jump; }}
      isMediaPage={index => index===currentPage() ? !!activeMedia() :
        !!launch.mediaItems?.[index]?.needsProbe || !!resolveReaderMediaAt(launch,index)}
      viewportWidth={windowSize().width}
      viewportHeight={windowSize().height}
      safeAreaTop={safeArea().top}
      safeAreaBottom={safeArea().bottom}
      downloaded={chapterDownloaded()}
      onDownload={downloadCurrentChapter}
      onClose={close}
      onPageChange={(page, pageCount) => {
        currentPage.set(page);
        progress.setPage(page);
        syncBreezeHistory(page);
        props.onPageChange?.(page, pageCount ?? (totalPages > 0 ? totalPages : undefined));
      }}
      onOpenDetail={showDetail}
      bookmarked={page => { bookmarkRevision(); return progress.bookmarked(page); }}
      onToggleBookmark={toggle}
    />
  ));
  // Mount only the active surface. Never open a video URL through the image decoder.
  const viewport = () => {
    const media = activeMedia();
    if (!media) return imageViewport();
    return (
      <View
        testID="ptilo-reader-media-stage"
        class="flex-1 relative overflow-hidden"
        style={{
          backgroundColor: c().surfaceContainerLowest,
        }}
      >
        <View class="flex-1 overflow-hidden">
          {media.needsProbe ? (
            <View class="flex-1 items-center justify-center">
              {checked()?.media===null ?
                <Button variant="tonal" label={tr("common.retry")} onPress={()=>retry.update(n=>n+1)}/> :
                <Text style={{color:c().onSurface}}>{tr("common.loading")}</Text>}
            </View>
          ) : <VenireUnifiedMediaSurface
            media={media}
            surfaceRole="reader"
            resolveUgoira={props.resolveUgoira ?? resolvePtiloUgoiraPlayback}
            fillContainer={true}
          />}
        </View>
        <View
          testID="ptilo-reader-media-topbar"
          class="flex-row items-center justify-between"
          style={{
            position: "absolute",
            top: safeArea().top + 10,
            left: 12,
            right: 12,
            zIndex: 20,
            columnGap: 8,
            pointerEvents: "box-none",
          }}
        >
          <ButtonGroup variant="connected" size="small" accessibilityLabel="阅读器导航">
            <ButtonGroupItem
              testID="ptilo-reader-media-back-btn"
              label="返回"
              onPress={close}
            />
            {totalPages > 1 ? (
              <ButtonGroupItem
                testID="ptilo-reader-media-prev-btn"
                label="上一页"
                disabled={currentPage() <= 0}
                onPress={() => stepMediaPage(-1)}
              />
            ) : null}
            {totalPages > 1 ? (
              <ButtonGroupItem
                testID="ptilo-reader-media-next-btn"
                label="下一页"
                disabled={currentPage() >= totalPages - 1}
                onPress={() => stepMediaPage(1)}
              />
            ) : null}
            <ButtonGroupItem
              testID="ptilo-reader-media-detail-btn"
              label={totalPages > 1 ? `详情 · ${currentPage() + 1}/${totalPages}` : "详情"}
              onPress={() => showDetail(currentPage())}
            />
          </ButtonGroup>
        </View>
      </View>
    );
  };
  const sidebar = (patch: Parameters<typeof updateReaderDetailSidebar>[1]) =>
    detail.update(state => updateReaderDetailSidebar(state, patch));
  return (
    <Overlay onCancel={back} style={{top: 0, bottom: 0, left: 0, right: 0}}>
      <View
        testID="ptilo-rossi-reader"
        accessibilityLabel={`阅读器：${launch.title}`}
        accessibilityState={{ expanded: detail().open }}
        class="flex-1 relative flex-col"
        style={{ backgroundColor: c().surface }}
      >
        <View
          class="flex-1 overflow-hidden"
          accessibilityLabel={`阅读内容区域：${launch.title}`}
          style={{ backgroundColor: c().surfaceContainerLowest }}
        >
        <PtiloReaderDetailAdapter
          readerContent={viewport()}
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
          onJumpToPage={page => {
            if (activeMedia()) {
              currentPage.set(page);
              progress.setPage(page);
              syncBreezeHistory(page);
              props.onPageChange?.(page, totalPages > 0 ? totalPages : undefined);
            } else jumpToPage?.(page);
            closeDetail();
          }}
        />
        </View>
        {props.chapterStatus?.() ? (
          <View testID="rossi-chapter-status" class="flex-row items-center px-4 py-2">
            <Text class="flex-1" style={{color: c().onSurface, numberOfLines: 2}}>
              {tr(props.chapterStatus()!.loading ? "rossi.opening_chapter" : "rossi.chapter_failed",
                {title: props.chapterStatus()!.chapter.title})}
            </Text>
            {!props.chapterStatus()!.loading ? (
              <Button testID="rossi-retry-chapter" size="small" variant="tonal"
                label={tr("rossi.retry")} onPress={() => props.retryChapter?.()} />
            ) : null}
          </View>
        ) : null}
        {launch.source.kind === "breezeComic" && launch.source.chapters.length > 1 && props.onSelectChapter ? (() => {
          const src = launch.source;
          const idx = src.chapters.findIndex(ch => ch.chapterId === src.chapterId);
          const prevCh = idx > 0 ? src.chapters[idx - 1] : undefined;
          const nextCh = idx >= 0 && idx + 1 < src.chapters.length ? src.chapters[idx + 1] : undefined;
          return (
            <View
              testID="ptilo-rossi-breeze-chapter-bar"
              class="flex-row items-center justify-between px-4 py-2"
              style={{ backgroundColor: c().surfaceContainerHigh, borderTopWidth: 1, borderColor: detailHexAlpha(c().outlineVariant, 0.3) }}
            >
              <Button
                testID="ptilo-rossi-breeze-prev-chapter"
                variant="tonal"
                size="small"
                label={tr("rossi.previous_chapter")}
                disabled={!prevCh}
                onPress={() => prevCh && props.onSelectChapter?.(prevCh)}
              />
              <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurface }}>
                {src.chapterTitle}
              </Text>
              <Button
                testID="ptilo-rossi-breeze-next-chapter"
                variant="tonal"
                size="small"
                label={tr("rossi.next_chapter")}
                disabled={!nextCh}
                onPress={() => nextCh && props.onSelectChapter?.(nextCh)}
              />
            </View>
          );
        })() : null}
        {props.footer}
      </View>
    </Overlay>
  );
}
