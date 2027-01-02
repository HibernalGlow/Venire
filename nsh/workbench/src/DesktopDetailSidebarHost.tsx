import { detailSidebarResize } from "./detailSidebarResize";
import { detailTabStrip, detailTabZone } from "./detailTabStrip";
import { createDetailTabs, type DetailNavigationProps } from "./detailTabs";
import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { createDetailTranslation } from "./detailTranslation";
import { detailTagActions, planTagLayout } from "./detailTagActions";
import { StateFacade } from "venire-state-nshm";
import type { PtiloDetailViewHostProps } from "./detailViewHostProps";
import type { DetailModuleId } from "../../packages/venire-ui/src/tokens/freya_defaults";
import { cleanup, computed, effect, linkedSignal, openUrl, signal, Text, View } from "nsh";
import { PtiloImageDetailPage, type PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail";
import { PtiloDetailInspectorSheet } from "../../packages/venire-ui/src/components/detail/PtiloDetailInspectorSheet";
import { PtiloNovelInspectorPane } from "../../packages/venire-ui/src/components/detail/ptilo_detail_novel_inspector";
import {
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  resolvePtiloDetailZone,
  type PtiloDetailContextId,
} from "../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import { detailHexAlpha } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  DETAIL_CENTER_HORIZONTAL_INSET,
  DETAIL_CENTER_VERTICAL_INSET,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  PtiloFloatingDragHeader,
  PtiloSidebarResizeHandle,
  clampFloatingPosition,
  computeSidebarLayoutMetrics,
  resolveSidebarModePolicy,
  type FloatingPoint,
  type PtiloDetailSidebarMode,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  PtiloDetailModuleOrderCustomizer,
  deserializeDetailSidebarOrderConfig,
  type PtiloDetailModuleEntry,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { computeResponsiveMediaLayout } from "../../packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { LivePtiloArtwork } from "./ptiloBackend";
import { dispatchRpc, fetchArtworkDetail, resolvePtiloUgoiraPlayback } from "./ptiloBackend";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {beginArtworkDrag} from "./detailDrag";
import {observeDetailDownload} from "./detailDownload";
import { registerReactionsStateFacade, sharedReactionsBridge } from "./reactionsCruxBridge";
registerReactionsStateFacade(
  StateFacade as unknown as { reactions(requestJson: string): string },
  dispatchRpc,
);
import { PtiloReaderHost } from "./PtiloReaderHost";
import { ReaderSeriesOverlay } from "./ReaderSeriesOverlay";
import { artworkReaderLaunch, breezeComicReaderLaunch, type BreezeComicChapterRef, type ReaderLaunch } from "./ptilo/readerLaunch";
import { downloadRequest } from "./downloadClient";
import { maybeAutoBookmarkRossiDownload } from "./rossiDownloads";
import { fetchBreezeChapterPages, mutateBookshelf, readBreezeRecord, setBreezeFavorite } from "./rossiBackend";
import type { ComicChapterItem } from "../../packages/venire-ui/src/components/detail/PtiloComicChaptersModule";
import {
  DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH,
  DesktopDetailDockedHeader,
  resolveDesktopSidebarActiveWidth,
  resolveDesktopSidebarHeaderDensity,
  resolveDesktopSidebarModeA11yLabel,
  resolveDesktopSidebarPresentationState,
  type DesktopSidebarPresentationState,
} from "./DesktopDetailSidebarHostParts";
export {
  DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH,
  resolveDesktopSidebarPresentationState,
  resolveDesktopSidebarHeaderDensity,
  resolveDesktopSidebarActiveWidth,
  type DesktopSidebarPresentationState,
};
export type { PtiloDetailViewHostProps } from "./detailViewHostProps";
export function PtiloDetailViewHost(props: PtiloDetailViewHostProps) {
  const theme = useVenireExpressiveTheme();
  const launch = signal<ReaderLaunch | null>(null);
  const series = signal<number | null>(null);
  const unavailable = signal<string | null>(null);
  const historyRevision = signal(0);
  const markedReadIds = signal<Record<string, readonly string[]>>({});
  const chapterStatus = signal<{chapter: ComicChapterItem; loading: boolean} | null>(null);
  const currentDetail = computed(() => {
    const data = props.detailData();
    if (!data?.breezePluginId || !data.comicId) return data;
    const bookKey = data.breezePluginId + ":" + data.comicId;
    const localMarked = markedReadIds()[bookKey] ?? [];
    if (props.rossiReader?.active() || (!props.rossiReader && !historyRevision() && !localMarked.length)) return data;
    const history = readBreezeRecord("histories.get", bookKey);
    if (!history && !localMarked.length) return data;
    const lastReadChapterId = history ? String(history.chapterId) : data.lastReadChapterId;
    const lastReadPageIndex = history ? Number(history.pageIndex ?? 0) : data.lastReadPageIndex;
    const readChapterIds = Array.from(new Set([
      ...(data.readChapterIds ?? []),
      ...localMarked,
      ...(history ? [String(history.chapterId)] : []),
    ]));
    return {...data, lastReadChapterId, lastReadPageIndex, readChapterIds};
  });
  const downloadFeedback = observeDetailDownload(props);
  const translation = props.detailStore ? createDetailTranslation(props.detailStore, currentDetail,
    () => props.inspector?.detail() === "pending" || !!props.inspector?.isCommentsLoading(),
    () => props.inspector?.actionError.set(tr("detail.action_failed"))) : undefined;
  if (props.detailStore) sharedReactionsBridge.bindFreyaStore(props.detailStore);
  const reactionKey = computed(() => {
    const art = props.artwork();
    return art && props.backendReady?.() !== false && !currentDetail()?.breezePluginId
      ? sharedReactionsBridge.artworkKey(art.id) : "";
  });
  effect(() => {
    sharedReactionsBridge.account();
    const key = reactionKey();
    if (!key) return;
    void sharedReactionsBridge.hydrateFromBackend();
    void sharedReactionsBridge.hydrateSubjectFromBackend("artwork", key);
  });
  let generation = 0; let retryOpen: (() => void) | undefined;
  const favoriteRevision = signal(0); const {effectiveFavoriteTags,effectiveMutedTags,tagProjection,tagMeaningBanner,handleFavoriteTag,
    handleMuteTag,handleInspectTag,handleBatchFavorite,handleBatchMute} = detailTagActions(props);
  const favorite = (data: PtiloArtworkDetailData, op = "favorites.get") => {
    favoriteRevision();
    return !!readBreezeRecord(op, data.breezePluginId + ":" + data.comicId);
  };
  cleanup(() => { generation++; });
  const openPixiv = async (art: LivePtiloArtwork, target: "users" | "artworks") => {
    const id = target === "users" ? art.authorId : art.illustId;
    if (art.sourceLabel !== "Pixiv" || !Number.isSafeInteger(id) || id <= 0) return;
    const result = await openUrl(`https://www.pixiv.net/${target}/${id}`).catch(() => ({opened: false}));
    if (!result.opened && props.artwork() === art) props.inspector?.actionError.set(tr("detail.link_failed"));
  };
  const openReader = async (index?: number) => {
    const art = props.artwork();
    const data = props.detailData();
    if (!art || !data || launch()) return;
    const isNovel =
      Boolean(art.novelId && art.novelId > 0) ||
      art.id.startsWith("novel:") ||
      art.sourceLabel.toLowerCase().includes("novel");
    if (isNovel && props.onOpenBubbleNovel) {
      const novelWorkspaceId = art.id.startsWith("novel:") ? art.id : `novel:${art.novelId ?? 0}`;
      const coverUrl = typeof art.cover === "string" && art.cover.trim() ? art.cover : art.previewUrl;
      props.onOpenBubbleNovel(novelWorkspaceId, data.title || art.title, coverUrl);
      return;
    }
    index ??= props.activePage();
    retryOpen = () => void openReader(index);
    if (data.breezePluginId && data.comicId) {
      const history = readBreezeRecord("histories.get", data.breezePluginId + ":" + data.comicId);
      const last = data.chapters?.find(ch => ch.chapterId === (history?.chapterId ?? data.lastReadChapterId));
      const chapter = last ?? data.chapters?.[0];
      if (!chapter) { unavailable.set(art.id); return; }
      const preview = props.inspector?.readerPreviewSelection(art.id, index);
      return openComicChapter(chapter, last ? Number(history?.pageIndex ?? data.lastReadPageIndex ?? 0) : 0, preview);
    }
    unavailable.set(null);
    const attempt = ++generation;
    const thumbnailAt = props.inspector?.readerThumbnails(art.id);
    let next = artworkReaderLaunch(art, data, index, thumbnailAt);
    if (!next && art.sourceLabel === "Pixiv" && art.illustId > 0) {
      try {
        next = artworkReaderLaunch(art, (await fetchArtworkDetail(art)).data, index, thumbnailAt);
      } catch {
        // Keep the current inspector and let its existing retry button re-fetch.
      }
    }
    if (generation !== attempt || props.artwork()?.id !== art.id) return;
    if (next) {
      launch.set(next);
    } else {
      unavailable.set(art.id);
    }
  };
  const openComicChapter = async (
    chapter: ComicChapterItem | BreezeComicChapterRef, pageIndex?: number, preview?: ReaderLaunch["preview"],
  ) => {
    const data = props.detailData();
    const art = props.artwork();
    if (!data?.breezePluginId || !data.comicId || !art) return;
    retryOpen = () => void openComicChapter(chapter, pageIndex, preview);
    unavailable.set(null);
    const attempt = ++generation;
    const ticket = props.rossiReader?.begin();
    if (launch()) chapterStatus.set({chapter, loading: true});
    const res = await fetchBreezeChapterPages({
      pluginId: data.breezePluginId,
      comicId: data.comicId,
      chapterId: chapter.chapterId,
      requestId: chapter.requestId,
      storageChapterId: chapter.storageChapterId,
      extern: chapter.extern,
    }).catch(() => ({ok: false as const}));
    if (generation !== attempt || props.artwork()?.id !== art.id) return;
    if (!res.ok || res.pages.length === 0) {
      if (launch()) chapterStatus.set({chapter, loading: false});
      else unavailable.set(art.id);
      return;
    }
    chapterStatus.set(null);
    const chapters: BreezeComicChapterRef[] = (data.chapters ?? []).map((ch, idx) => ({
      ...ch,
      order: ch.order ?? idx,
    }));
    const next = breezeComicReaderLaunch({
      title: data.title,
      artist: data.artistName,
      tags: data.tags?.map(t => t.label),
      pluginId: data.breezePluginId,
      comicId: data.comicId,
      chapterId: chapter.chapterId,
      chapterTitle: chapter.title,
      chapterOrder: chapter.order ?? 0,
      chapters,
      pages: res.pages,
      thumbnailAt: props.inspector?.readerThumbnails(art.id, {
        pluginId: data.breezePluginId, comicId: data.comicId,
        chapterId: chapter.chapterId, count: res.pages.length,
      }),
      mediaHints:res.mediaHints,
      requested: pageIndex,
      preview,
    });
    if (next && props.rossiReader && ticket !== undefined) props.rossiReader.start(ticket,next);
    else if (next) launch.set(next);
    else unavailable.set(art.id);
  };
  const batchDownloadChapters = async (chapterIds?: readonly string[]) => {
    const data = props.detailData();
    if (!data?.breezePluginId || !data.comicId) throw Error(tr("downloads.unavailable"));
    const book = {
      ...data.breezeMetadata,
      source: data.breezePluginId,
      comicId: data.comicId,
      title: data.title,
      description: data.description,
      chapterCount: data.chapters?.length ?? 0,
      chapterTitle: data.chapters?.[0]?.title ?? "",
    };
    const result = await downloadRequest<{count:number; errors:string[]}>({
      op: "chapters", selected: chapterIds, chapters: data.chapters,
      book: {...data.breezeMetadata, source: data.breezePluginId, comicId: data.comicId,
        title: data.title, description: data.description},
    });
    if (result.count > 0) {
      if (maybeAutoBookmarkRossiDownload({ ...book, action: "enqueue" })) {
        favoriteRevision.update(value => value + 1);
      }
    }
    if (result.errors.length) throw Error(tr("downloads.partial"));
    return result.count;
  };
  const batchMarkChaptersRead = (chapterIds: readonly string[]) => {
    const data = props.detailData();
    if (!data?.breezePluginId || !data.comicId) return;
    const bookKey = `${data.breezePluginId}:${data.comicId}`;
    const succeeded: string[] = [];
    let failed = 0;
    for (const chapterId of chapterIds) {
      const chapter = data.chapters?.find(item => item.chapterId === chapterId);
      const ok = mutateBookshelf("reader.mark", {
        uniqueKey: `${bookKey}:${chapterId}`,
        source: data.breezePluginId,
        comicId: data.comicId,
        chapterId,
        chapterTitle: chapter?.title ?? chapterId,
        chapterOrder: chapter?.order ?? 0,
      });
      if (ok) succeeded.push(chapterId);
      else failed += 1;
    }
    if (succeeded.length > 0) {
      markedReadIds.update(prev => ({
        ...prev,
        [bookKey]: Array.from(new Set([...(prev[bookKey] ?? []), ...succeeded])),
      }));
      historyRevision.update(n => n + 1);
    }
    if (failed > 0) {
      props.inspector?.actionError.set("标记已读失败");
    }
  };
  return (
    <View class="flex-1 overflow-hidden">
      {(() => {
        const data = currentDetail();
        const art = props.artwork();
        if (!data || !art) return null;
        const isNovel =
          Boolean(art.novelId && art.novelId > 0) ||
          art.id.startsWith("novel:") ||
          art.sourceLabel.toLowerCase().includes("novel");
        if (isNovel) {
          const novelWorkspaceId = art.id.startsWith("novel:") ? art.id : `novel:${art.novelId ?? 0}`;
          const coverUrl =
            typeof art.cover === "string" && art.cover.trim() ? art.cover : art.previewUrl;
          return (
            <PtiloNovelInspectorPane
              id={art.novelId && art.novelId > 0 ? String(art.novelId) : art.id}
              title={data.title || art.title}
              coverUrl={coverUrl}
              artistName={data.artistName || art.artistName}
              seriesTitle={data.seriesTitle ?? art.seriesTitle ?? undefined}
              caption={data.description}
              tags={(data.tags ?? []).map((t) => t.label)}
              textLength={0}
              bookmarkCount={data.bookmarks ?? 0}
              isBookmarked={props.bookmarkedIds().includes(art.id)}
              isFollowed={props.isArtistFollowed?.(art) ?? art.authorFollowed}
              isPhone={!props.wideLayout()}
              onStartReading={() => void openReader(0)}
              onOpenArtist={
                props.onOpenBubbleArtist && art.authorId > 0
                  ? () => props.onOpenBubbleArtist?.(art.authorId, art.artistName)
                  : undefined
              }
              onOpenSeries={() => series.set(data.seriesId ?? art.seriesId ?? null)}
              onToggleFollow={() => props.onToggleFollow(art)}
              onToggleBookmark={() => props.onToggleBookmark(art.id,art)}
              onTapTag={props.onToggleTag}
              onPinToBubble={
                props.onOpenBubbleNovel
                  ? () => props.onOpenBubbleNovel?.(novelWorkspaceId, data.title || art.title, coverUrl)
                  : undefined
              }
              onClose={props.onClose}
            />
          );
        }
        return (
          <PtiloImageDetailPage
            gestureBridge={StateFacade} editZone={props.editZone}
            onArtworkDrag={beginArtworkDrag(art, () => props.inspector?.image(0))}
            onDetailScroll={props.onDetailScroll}
            artwork={data}
            rossiLayouts={data.breezePluginId ? props.rossiLayouts : undefined}
            detached={props.detached}
            contextId={props.contextId?.()}
            moduleOrder={props.moduleOrder?.()}
            customizerConfig={props.customizerConfig}
            onCustomizerChange={props.onCustomizerChange}
            imageAt={props.inspector?.image}
            onPreloadPageIndices={data.breezePreviewExtern ? props.inspector?.preloadThumbnails : undefined}
            imageFailed={props.inspector?.failed}
            retryImage={props.inspector?.retryImage}
            isCommentsLoading={props.inspector?.isCommentsLoading}
            commentsError={props.inspector?.commentsError}
            onRetryComments={props.inspector?.retryComments}
            isSendingComment={props.inspector?.isSendingComment}
            onSendComment={art.sourceLabel === "Pixiv" && !data.breezePluginId && props.backendReady?.()
              ? props.inspector?.postComment : undefined}
            onOpenCommentUser={art.sourceLabel === "Pixiv" && !data.breezePluginId ? props.onOpenBubbleArtist : undefined}
            hasMoreComments={props.inspector?.moreComments}
            isLoadingMoreComments={props.inspector?.isCommentsLoading}
            onLoadMoreComments={data.breezeComments || art.sourceLabel==="Pixiv" ? props.inspector?.loadMoreComments : undefined}
            artistWorksError={() => props.inspector?.shelfError("artistWorks") ?? null}
            relatedWorksError={() => props.inspector?.shelfError("relatedWorks") ?? null}
            onRetryArtistWorks={() => void props.inspector?.loadShelf("artistWorks")}
            onRetryRelatedWorks={() => void props.inspector?.loadShelf("relatedWorks")}
            onOpenArtwork={item => {
              const linked = props.inspector?.linkedArtwork(item.id);
              if (linked) props.onOpenLinkedArtwork?.(linked.id, linked);
            }}
            onDownload={props.inspector?.canDownload() ? () => {
              const task = downloadFeedback.task();
              if (downloadFeedback.state() !== "pending")
                void props.inspector?.downloadOriginal(task?.state === "failed" ? task.taskId : undefined);
            } : undefined}
            downloadState={downloadFeedback.state} downloadFeedback={downloadFeedback}
            activePage={props.activePage}
            isBookmarked={() => data.breezePluginId ? favorite(data) : props.bookmarkedIds().includes(art.id)}
            isFollowed={() => data.breezePluginId ? favorite(data, "follows.get") : props.isArtistFollowed?.(art) ?? art.authorFollowed}
            reactionController={sharedReactionsBridge}
            isKept={() => props.keptIds().includes(art.id)}
            isWatchLater={props.watchLaterIds ? () => props.watchLaterIds!().includes(art.id) : undefined}
            translation={translation} isTranslated={translation?.active ?? (props.translatedIds
              ? () => props.translatedIds!().includes(art.id) : undefined)}
            selectedTags={props.selectedTags}
            isDark={props.isDark}
            wideLayout={props.wideLayout()}
            showMobileControlDial={props.showMobileControlDial}
            useQuickStripToolbar={props.useQuickStripToolbar ?? (!!props.editZone && !data.breezePluginId)}
            artworkIndex={props.artworkIndex}
            artworkCount={data.breezePluginId ? 1 : props.artworkCount?.()}
            onStepArtwork={data.breezePluginId ? undefined : props.onStepArtwork}
            swipeSwitchArtwork={props.swipeSwitchArtwork}
            onToggleSwipeSwitchArtwork={props.onToggleSwipeSwitchArtwork}
            keepPlaceholderWhenCollapsed={props.keepPlaceholderWhenCollapsed}
            onToggleKeepPlaceholder={props.onToggleKeepPlaceholder}
            sidebarMode={props.sidebarMode}
            sidebarExpanded={props.sidebarExpanded}
            onSidebarModeChange={props.onSidebarModeChange}
            onSidebarExpandedChange={props.onSidebarExpandedChange}
            onToggleModuleOrder={props.onToggleModuleOrder}
            onPersistModuleOrder={props.onPersistModuleOrder}
            onSelectPage={props.onSelectPage}
            onPopDetail={props.onPopDetail && (data.breezePluginId || (art.sourceLabel==="Pixiv" && art.illustId>0))
              ? ()=>props.onPopDetail?.(art,data,props.activePage()) : undefined}
            onOpenReader={openReader}
            resolveUgoira={resolvePtiloUgoiraPlayback}
            onOpenComicChapter={data.breezePluginId && data.comicId ? (ch, p) => void openComicChapter(ch, p) : undefined}
            onBatchDownloadChapters={data.breezePluginId && data.comicId ? batchDownloadChapters : undefined}
            onBatchMarkChaptersRead={data.breezePluginId && data.comicId ? batchMarkChaptersRead : undefined}
            onOpenBubbleArtist={props.onOpenBubbleArtist && (art.sourceLabel === "Pixiv" || art.sourceLabel === "Pixiv Novel") && art.authorId > 0
              ? () => props.onOpenBubbleArtist?.(art.authorId, art.artistName) : undefined}
            onOpenPixivArtist={art.sourceLabel === "Pixiv" && art.authorId > 0 ? () => void openPixiv(art, "users") : undefined}
            onOpenInBrowser={art.sourceLabel === "Pixiv" && art.illustId > 0 ? () => void openPixiv(art, "artworks") : undefined}
            onOpenSeries={() => series.set(data.seriesId ?? art.seriesId ?? null)}
            sessionError={() => unavailable() === art.id ? tr("detail.original_unavailable") : props.inspector?.sessionError() ?? null}
            onRetrySession={() => unavailable() === art.id ? retryOpen?.() : props.inspector?.retrySession()}
            onToggleBookmark={() => {
              if (!data.breezePluginId) return props.onToggleBookmark(art.id,art);
              if (setBreezeFavorite(data, !favorite(data))) favoriteRevision.update(value => value + 1);
              else props.inspector?.actionError.set("漫画收藏保存失败");
            }}
            onToggleFollow={() => {
              if (!data.breezePluginId) return props.onToggleFollow(art);
              const ok = mutateBookshelf("follows.save", {
                uniqueKey: data.breezePluginId + ":" + data.comicId, source: data.breezePluginId, comicId: data.comicId,
                title: data.title, description: data.description, ...data.breezeMetadata,
                chapterCount: data.chapters?.length ?? 0, chapterTitle: data.chapters?.at(-1)?.title ?? "",
                deleted: favorite(data, "follows.get"),
              });
              if (ok) favoriteRevision.update(value => value + 1);
              else props.inspector?.actionError.set("保存追更失败");
            }}
            onToggleKeep={() => props.onToggleKeep(art)}
            onToggleWatchLater={props.onToggleWatchLater ? () => props.onToggleWatchLater!(art) : undefined}
            onToggleTranslate={translation?.toggle ?? (props.onToggleTranslate ? () => props.onToggleTranslate?.(art) : undefined)}
            planTagLayout={planTagLayout} tagProjection={tagProjection} favoriteTags={effectiveFavoriteTags()}
            mutedTags={effectiveMutedTags()}
            onInspectTagMeaning={handleInspectTag}
            onToggleFavoriteTag={handleFavoriteTag}
            onToggleMuteTag={handleMuteTag}
            onSearchTagFromMenu={props.onSearchTagFromMenu}
            buildTagCopyUrl={props.buildTagCopyUrl}
            onCopyTag={props.onCopyTag}
            onBatchSearchTags={props.onBatchSearchTags ?? props.onSearchTagFromMenu}
            onBatchFavoriteTags={handleBatchFavorite}
            onBatchMuteTags={handleBatchMute}
            tabsSlot={props.tabsSlot}
            tabsCount={props.tabsCount}
            onToggleTag={props.onToggleTag}
            onBackPress={() => {
              props.onClose();
              return true;
            }}
            onClose={props.onClose}
          />
        );
      })()}
      {tagMeaningBanner() ? (
        <View
          testID="detail-tag-meaning-banner"
          class="flex-row items-center justify-between gap-[8px] px-[12px] py-[8px]"
          style={{
            position: "absolute",
            left: 12,
            right: 12,
            bottom: 12,
            borderRadius: 12,
            backgroundColor: detailHexAlpha(
              theme().colors.surfaceContainerHigh,
              props.isDark() ? 0.94 : 0.96,
            ),
            borderWidth: 1,
            borderColor: detailHexAlpha(theme().colors.outlineVariant, 0.45),
            zIndex: 60,
          }}
        >
          <Text
            class="text-[12px] leading-[17px]"
            style={{
              flex: 1,
              color: theme().colors.onSurface,
            }}
          >
            {tagMeaningBanner()!}
          </Text>
          <Text
            accessibilityLabel={tr("common.close")}
            class="text-[12px] font-semibold px-[6px] py-[2px]"
            style={{ color: theme().colors.primary }}
            onPress={() => tagMeaningBanner.set(null)}
          >
            {tr("common.close")}
          </Text>
        </View>
      ) : null}
      {series() ? <ReaderSeriesOverlay id={series()!} onClose={() => series.set(null)} /> : null}
      {launch() ? (
        <PtiloReaderHost
          launch={launch()!}
          resolveUgoira={resolvePtiloUgoiraPlayback}
          onSelectChapter={ch => void openComicChapter(ch, 0)}
          chapterStatus={chapterStatus}
          retryChapter={() => {
            const retry = chapterStatus();
            if (retry && !retry.loading) void openComicChapter(retry.chapter, 0);
          }}
          onClose={lastPage => {
            generation++;
            const source = launch()?.source;
            launch.set(null);
            chapterStatus.set(null);
            if (source?.kind === "breezeComic") historyRevision.update(n => n + 1);
            if (lastPage !== undefined && source?.kind === "ptilo" && props.artwork()?.id === source.artworkId) {
              props.onSelectPage(lastPage);
            }
          }}
        />
      ) : null}
    </View>
  );
}
export function FullPageDetailHost(props: PtiloDetailViewHostProps & DetailNavigationProps & { viewportWidth: () => number }) {
  const navigation = createDetailTabs(props);
  const strip = detailTabStrip(navigation, props.viewportWidth, detailTabZone(props));
  return <PtiloDetailViewHost {...props} tabsCount={strip.tabsCount} tabsSlot={strip.tabsSlot}
    onOpenLinkedArtwork={navigation.handleOpenLinked} onClose={navigation.handleCloseActive}/>;
}

export interface DesktopDetailSidebarHostProps extends Omit<PtiloDetailViewHostProps, "wideLayout"> {
  viewportWidth: () => number;
  viewportHeight?: () => number;
  mode: () => PtiloDetailSidebarMode;
  expanded: () => boolean;
  sidebarWidth?: () => number;
  floatingPosition?: () => FloatingPoint | undefined;
  moduleOrderJson?: () => string | null | undefined;
  /** Optional legacy docked top bar above image; defaults to false (Flutter Quick-Strip below image). */
  showLegacyDockedHeader?: boolean;
  /** Fill parent docked `ResizablePanel` width instead of setting a fixed width on `PanelContent`. */
  fillDockedPanel?: boolean;
  /** Omit the internal `PtiloSidebarResizeHandle` when an outer `ResizablePanelGroup` owns the handle. */
  hideDockedResizeHandle?: boolean;
  onChangeMode: (mode: PtiloDetailSidebarMode) => void;
  onToggleExpanded: () => void;
  onChangeSidebarWidth?: (width: number) => void;
  onChangeFloatingPosition?: (pos: FloatingPoint) => void;
  tabScope?: () => string;
  onSelectArtworkId?: (artworkId: string, artwork?: LivePtiloArtwork, page?: number) => void;
  onSaveModuleOrderJson?: (serializedJson: string, modules: readonly PtiloDetailModuleEntry[]) => void;
}
export function DesktopDetailSidebarHost(props: DesktopDetailSidebarHostProps) {
  const material = SystemMaterial();
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const orderWorkId = computed(() => props.artwork()?.id);
  const orderEditorOpen = linkedSignal<boolean>(() => {
    // A newly selected work must never inherit another work's open dialog.
    orderWorkId();
    return false;
  });
  // Both customization entry points edit the same per-context presentation preferences.
  const config = linkedSignal(() => {
    const saved = props.moduleOrderJson?.();
    const entries = deserializeDetailSidebarOrderConfig(saved);
    const order = saved ? entries.map(e => e.id as DetailModuleId) : props.moduleOrder?.();
    const zone = PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone;
    return normalizePtiloDetailCustomizerConfig({
      globalZone: {
        ...zone,
        moduleOrder: order ?? zone.moduleOrder,
        hiddenModules: entries.filter(e => !e.visible).map(e => e.id as DetailModuleId),
      },
      contextOverrides: PTILO_DETAIL_CUSTOMIZER_DEFAULTS.contextOverrides,
    });
  });
  const effectiveConfig = () => (props.customizerConfig ? props.customizerConfig() : config());
  const activeContextId = (): PtiloDetailContextId => props.contextId?.() ?? "other";
  const activeZone = computed(() => resolvePtiloDetailZone(effectiveConfig(), activeContextId()));
  const moduleEntries = () => {
    const {moduleOrder, hiddenModules, tabsMode} = activeZone();
    return moduleOrder.filter(id => id !== "tabs" || tabsMode === "module").map(id => ({
      id, label: DEFAULT_DETAIL_SIDEBAR_MODULES.find(e => e.id === id)?.label ?? id,
      visible: !hiddenModules.includes(id),
    }));
  };
  const setModules = (entries: readonly PtiloDetailModuleEntry[]) => {
    const current = effectiveConfig();
    const fields = {
      moduleOrder: entries.map(e => e.id as DetailModuleId),
      hiddenModules: entries.filter(e => !e.visible).map(e => e.id as DetailModuleId),
    };
    const ctx = activeContextId();
    if (props.editZone) return props.editZone(ctx, {kind:"patch",fields});
    const next = normalizePtiloDetailCustomizerConfig({...current,contextOverrides:{...current.contextOverrides,[ctx]:{...activeZone(),...fields}}});
    config.set(next);
    props.onCustomizerChange?.(next);
  };
  const localWidth = signal<number>(DETAIL_SIDEBAR_DEFAULT_WIDTH);
  const userResized = signal<boolean>(false);
  const localFloatingPos = signal<FloatingPoint | undefined>(undefined);
  const currentFloatingPos = () => props.floatingPosition?.() ?? localFloatingPos();
  const navigation = createDetailTabs(props);
  const {handleOpenLinked, handleCloseActive} = navigation;
  const dockedPanelWidth = signal<number | undefined>(undefined);
  const effectiveDockedWidth = () =>
    props.fillDockedPanel && dockedPanelWidth() !== undefined
      ? dockedPanelWidth()!
      : metrics().width;
  const strip = detailTabStrip(navigation, effectiveDockedWidth, activeZone);
  const vpWidth = () => Math.max(360, props.viewportWidth());
  const vpHeight = () => Math.max(540, props.viewportHeight?.() ?? Math.round(vpWidth() * 0.64));
  const dragWidth = signal<number | undefined>(undefined);
  const requestedWidth = computed(() => dragWidth() ?? props.sidebarWidth?.() ?? localWidth());
  const mediaLayout = () => {
    const art = props.artwork();
    return computeResponsiveMediaLayout({
      viewportWidth: vpWidth(),
      viewportHeight: vpHeight(),
      mediaWidth: art?.width && art.width > 0 ? art.width : 1200,
      mediaHeight: art?.height && art.height > 0 ? art.height : 1600,
      sidebarForm: props.mode(),
      sidebarWidth: requestedWidth(),
      autoAdaptNarrowWidth: true,
      autoYieldByOrientation: true,
    });
  };
  const activeSidebarWidth = () =>
    resolveDesktopSidebarActiveWidth({
      userResized: dragWidth() !== undefined || userResized() || props.sidebarWidth !== undefined,
      requestedWidth: requestedWidth(),
      recommendedWidth: mediaLayout().recommendedSidebarWidth,
      viewportWidth: vpWidth(),
    });
  const policy = () =>
    resolveSidebarModePolicy({
      mode: props.mode(),
      expanded: props.expanded(),
      availableWidth: vpWidth(),
      sidebarWidth: activeSidebarWidth(),
      sideFloating: activeZone().position === "floatingLeft" || activeZone().position === "floatingRight",
      autoAdaptForNarrowWidth: activeZone().autoAdaptForNarrowWidth,
    });
  const effectiveMode = computed(() => policy().effectiveMode);
  const isFloating = computed(() =>
    effectiveMode() === "floatingCenter" || effectiveMode() === "fullFloating");
  const dome = computed(() => policy().isFallbackActive
    ? activeZone().narrowWidthFallbackStyle === "domeSheet" : activeZone().position === "domeSheet");
  const metrics = computed(() => {
    const position = activeZone().position;
    const anchor = position === "floatingLeft" ? {x:12,y:12}
      : position === "floatingRight" ? {x:vpWidth(),y:12} : currentFloatingPos();
    const box = computeSidebarLayoutMetrics({mode:effectiveMode(),viewportWidth:vpWidth(),
      viewportHeight:vpHeight(),sidebarWidth:activeSidebarWidth(),floatingPosition:anchor});
    return dome() ? {...box,width:vpWidth(),height:Math.round(vpHeight()*0.9)} : box;
  });
  const resizeController = detailSidebarResize(
    () => effectiveMode() === "dockedLeft" ? "left" : "right",
    activeSidebarWidth, vpWidth, w => dragWidth.set(w),
    next => {
      userResized.set(true);
      localWidth.set(next);
      props.onChangeSidebarWidth?.(next);
    },
  );
  const handleFloatingDragDelta = (dx: number, dy: number) => {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const m = metrics();
    const cur = currentFloatingPos();
    const clamped = clampFloatingPosition({
      x: (cur?.x ?? m.left) + dx,
      y: (cur?.y ?? m.top) + dy,
      panelWidth: m.width,
      panelHeight: m.height,
      viewportWidth: vpWidth(),
      viewportHeight: vpHeight(),
    });
    localFloatingPos.set(clamped);
    props.onChangeFloatingPosition?.(clamped);
  };
  const handleFloatingDragEnd = () => {
    const snap = metrics().snapHint;
    if (snap) props.onChangeMode(snap);
  };
  // The detail host owns launch and chapter requests. Measure the panel in
  // property bindings so resizing never replaces the owner of an open Reader.
  const PanelContent = () => {
    const docked = () => effectiveMode() === "dockedLeft" || effectiveMode() === "dockedRight";
    const fillDocked = () => Boolean(props.fillDockedPanel) && docked();
    const dark = props.isDark;
    return (
      <View
        testID={`desktop_detail_sidebar_${effectiveMode()}`}
        accessibilityLabel={resolveDesktopSidebarModeA11yLabel(effectiveMode())}
        accessibilityState={{ expanded: props.expanded() }}
        onLayout={
          fillDocked()
            ? ({ bounds }) => {
                if (bounds.size.width > 0 && bounds.size.width !== dockedPanelWidth()) {
                  dockedPanelWidth.set(bounds.size.width);
                }
              }
            : undefined
        }
        onMouseMove={(e) => {
          if (!resizeController.isTracking()) return;
          if (e.pointerType === "mouse" && e.pressedButton === null) {
            resizeController.end();
            return;
          }
          resizeController.move(e.pagePosition.x);
        }}
        onMouseUp={() => {
          if (resizeController.isTracking()) resizeController.end();
        }}
        class="flex-row overflow-hidden"
        style={{
          ...(effectiveMode() === "fullFloating"
            ? { position: "absolute" as const, left: metrics().left, top: metrics().top }
            : {}),
          width: fillDocked() ? "100%" : metrics().width,
          height: isFloating() ? metrics().height : "100%",
          maxHeight: isFloating() ? "92%" : "100%",
          flexDirection: effectiveMode() === "dockedLeft" ? "row" : "row-reverse",
          backgroundColor: material.detail(dark() ? c().surfaceContainerLow : c().surface),
          borderRadius: effectiveMode() === "floatingCenter" ? 28 : effectiveMode() === "fullFloating" ? 24 : 0,
          borderLeftWidth: effectiveMode() === "dockedRight" ? 1 : 0,
          borderRightWidth: effectiveMode() === "dockedLeft" ? 1 : 0,
          borderWidth: isFloating() ? 1 : undefined,
          borderColor: detailHexAlpha(
            c().outlineVariant,
            isFloating() ? (dark() ? 0.48 : 0.78) : dark() ? 0.24 : 0.48,
          ),
          boxShadow: isFloating()
            ? [
                {
                  x: 0,
                  y: 12,
                  blur: 32,
                  color: detailHexAlpha(c().scrim, dark() ? 0.42 : 0.16),
                },
                {
                  x: 0,
                  y: 2,
                  blur: 8,
                  color: detailHexAlpha(c().scrim, dark() ? 0.24 : 0.08),
                },
              ]
            : "none",
        }}
      >
        <View class="flex-1 flex-col overflow-hidden" style={{ minWidth: 0, height: "100%" }}>
          {effectiveMode() === "fullFloating" && (!activeZone().position || activeZone().position === "fullFloating") ? (
            <PtiloFloatingDragHeader
              snapHint={metrics().snapHint}
              onDragDelta={handleFloatingDragDelta}
              onDragEnd={handleFloatingDragEnd}
              onDockLeft={() => props.onChangeMode("dockedLeft")}
              onDockRight={() => props.onChangeMode("dockedRight")}
              onCenter={() => props.onChangeMode("floatingCenter")}
              onClose={handleCloseActive}
            />
          ) : props.showLegacyDockedHeader ? (
            <DesktopDetailDockedHeader
              mode={effectiveMode()}
              expanded={props.expanded()}
              panelWidth={metrics().width}
              dark={dark()}
              orderEditorOpen={orderEditorOpen()}
              onChangeMode={props.onChangeMode}
              onToggleExpanded={props.onToggleExpanded}
              onToggleOrderEditor={() => orderEditorOpen.update((v) => !v)}
              onClose={handleCloseActive}
            />
          ) : null}
          <PtiloDetailViewHost
            backendReady={props.backendReady} inspector={props.inspector} editZone={props.editZone} detailStore={props.detailStore}
            onOpenLinkedArtwork={handleOpenLinked}
            onPopDetail={props.onPopDetail}
            rossiReader={props.rossiReader}
            rossiLayouts={props.rossiLayouts}
            onOpenBubbleArtist={props.onOpenBubbleArtist}
            onOpenBubbleNovel={props.onOpenBubbleNovel}
            contextId={props.contextId}
            customizerConfig={effectiveConfig}
            tabsCount={strip.tabsCount} tabsSlot={strip.tabsSlot}
            onCustomizerChange={next => {
              config.set(next);
              props.onCustomizerChange?.(next);
            }}
            artwork={props.artwork}
            detailData={props.detailData}
            activePage={props.activePage}
            bookmarkedIds={props.bookmarkedIds}
            isArtistFollowed={props.isArtistFollowed}
            followedArtists={props.followedArtists}
            keptIds={props.keptIds}
            watchLaterIds={props.watchLaterIds}
            translatedIds={props.translatedIds}
            selectedTags={props.selectedTags}
            isDark={props.isDark}
            wideLayout={() => effectiveDockedWidth() >= 640}
            showMobileControlDial={false}
            useQuickStripToolbar={true}
            artworkIndex={props.artworkIndex}
            artworkCount={props.artworkCount}
            onStepArtwork={props.onStepArtwork}
            swipeSwitchArtwork={props.swipeSwitchArtwork}
            onToggleSwipeSwitchArtwork={props.onToggleSwipeSwitchArtwork}
            keepPlaceholderWhenCollapsed={props.keepPlaceholderWhenCollapsed}
            onToggleKeepPlaceholder={props.onToggleKeepPlaceholder}
            sidebarMode={props.mode}
            sidebarExpanded={props.expanded}
            onSidebarModeChange={props.onChangeMode}
            onSidebarExpandedChange={() => props.onToggleExpanded()}
            onToggleModuleOrder={() => orderEditorOpen.update((v) => !v)}
            onPersistModuleOrder={(next, json) => {
              setModules(next);
              props.onSaveModuleOrderJson?.(json, next);
            }}
            onSelectPage={props.onSelectPage}
            onToggleBookmark={props.onToggleBookmark}
            onToggleFollow={props.onToggleFollow}
            onToggleKeep={props.onToggleKeep}
            onToggleWatchLater={props.onToggleWatchLater}
            onToggleTranslate={props.onToggleTranslate}
            favoriteTags={props.favoriteTags}
            mutedTags={props.mutedTags}
            onInspectTagMeaning={props.onInspectTagMeaning}
            onToggleFavoriteTag={props.onToggleFavoriteTag}
            onToggleMuteTag={props.onToggleMuteTag}
            onSearchTagFromMenu={props.onSearchTagFromMenu}
            buildTagCopyUrl={props.buildTagCopyUrl}
            onCopyTag={props.onCopyTag}
            onBatchSearchTags={props.onBatchSearchTags}
            onBatchFavoriteTags={props.onBatchFavoriteTags}
            onBatchMuteTags={props.onBatchMuteTags}
            onToggleTag={props.onToggleTag}
            onClose={handleCloseActive}
          />
        </View>
        {docked() && !props.hideDockedResizeHandle ? (
          <PtiloSidebarResizeHandle
            mode={effectiveMode() === "dockedLeft" ? "dockedLeft" : "dockedRight"}
            controller={resizeController}
            onCollapse={props.onToggleExpanded}
          />
        ) : null}
      </View>
    );
  };
  const presentationState = computed(() =>
    resolveDesktopSidebarPresentationState({
      hasArtwork: Boolean(props.detailData() && props.artwork()),
      isFloating: isFloating(),
      expanded: props.expanded(),
    }));
  return (
    <>
      {presentationState() === "hidden" ? null : isFloating() ? (
        <View
          testID="desktop_detail_sidebar_floating_backdrop"
          class="absolute inset-0 items-center justify-center"
          style={{
            backgroundColor: detailHexAlpha(c().scrim, metrics().scrimOpacity),
            justifyContent: dome() ? "flex-end" : "center",
            paddingHorizontal:
              !dome() && effectiveMode() === "floatingCenter" ? DETAIL_CENTER_HORIZONTAL_INSET : 0,
            paddingVertical:
              !dome() && effectiveMode() === "floatingCenter" ? DETAIL_CENTER_VERTICAL_INSET : 0,
            zIndex: 45,
          }}
        >
          <View
            testID="desktop_detail_sidebar_floating_scrim"
            accessibilityLabel={tr("common.close")}
            onPress={handleCloseActive}
            style={{
              cursor: "pointer",
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
          <PanelContent />
        </View>
      ) : <PanelContent />}
      <PtiloDetailInspectorSheet
        open={orderEditorOpen() && presentationState() !== "hidden"}
        title={tr("detail.sidebar_module_order")}
        width={420}
        onDismiss={() => orderEditorOpen.set(false)}
        renderContent={() => (
          <PtiloDetailModuleOrderCustomizer
            modules={moduleEntries()}
            onChange={(next, json) => {
              setModules(next);
              props.onSaveModuleOrderJson?.(json, next);
            }}
          />
        )}
      />
    </>
  );
}
