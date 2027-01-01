import { createDetailTranslation } from "./detailTranslation";
import { detailTagActions } from "./detailTagActions";
import { StateFacade } from "venire-state-nshm";
import type { createImageDetail } from "./ptilo/imageDetail";
import type { DetailModuleId } from "../../packages/venire-ui/src/tokens/freya_defaults";
import { cleanup, computed, effect, linkedSignal, openUrl, signal, Text, View, type ImageAsset, type JSX, type WheelEvent } from "nsh";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../../packages/venire-ui/src/components/detail";
import { PtiloNovelInspectorPane } from "../../packages/venire-ui/src/components/detail/ptilo_detail_novel_inspector";
import {
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  resolvePtiloDetailZone,
  type PtiloDetailContextId,
  type PtiloDetailCustomizerConfig,
} from "../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import { detailHexAlpha } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  DETAIL_CENTER_HORIZONTAL_INSET,
  DETAIL_CENTER_VERTICAL_INSET,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  PtiloFloatingDragHeader,
  PtiloSidebarResizeHandle,
  clampFloatingPosition,
  clampSidebarWidth,
  computeSidebarLayoutMetrics,
  resolveSidebarModePolicy,
  type FloatingPoint,
  type PtiloDetailSidebarMode,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  closeDetailTab,
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  deserializeDetailSidebarOrderConfig,
  openOrActivateDetailTab,
  PtiloDetailSidebarTabStrip,
  reorderDetailTab,
  type PtiloDetailModuleEntry,
  type PtiloDetailSidebarTab,
  type PtiloDetailTabStyle,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { computeResponsiveMediaLayout } from "../../packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { LivePtiloArtwork } from "./ptiloBackend";
import { dispatchRpc, fetchArtworkDetail, resolveCachedImageUrl, resolvePtiloUgoiraPlayback } from "./ptiloBackend";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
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
  DesktopDetailModuleOrderSection,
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
export interface PtiloDetailViewHostProps {
  editZone?: import("../../packages/venire-ui/src/components/detail/detail_zone").EditZone;
  detailStore?: import("./freyaSharedStore").FreyaSharedStore;
  artwork: () => LivePtiloArtwork | null;
  detailData: () => PtiloArtworkDetailData | null;
  activePage: () => number;
  inspector?: ReturnType<typeof createImageDetail>;
  onDetailScroll?: import("../../packages/venire-ui/src/components/detail/detail_gestures").DetailScrollListener;
  onPopDetail?: (art:LivePtiloArtwork, data:PtiloArtworkDetailData, page:number) => void;
  rossiLayouts?: import("../../packages/venire-ui/src/components/detail/rossi_detail_layout").RossiDetailLayouts;
  detached?: boolean;
  rossiReader?: import("../pages/rossi/rossiPages").RossiPages["reader"];
  onOpenBubbleArtist?: (artistId: number, name: string) => void;
  onOpenBubbleNovel?: (workspaceId: string, novelTitle: string, coverUrl?: string) => void;
  onOpenLinkedArtwork?: (id: string, item: LivePtiloArtwork) => void;
  contextId?: () => PtiloDetailContextId;
  moduleOrder?: () => readonly DetailModuleId[];
  customizerConfig?: () => PtiloDetailCustomizerConfig;
  onCustomizerChange?: (config: PtiloDetailCustomizerConfig) => void;
  bookmarkedIds: () => readonly string[];
  followedArtists: () => readonly string[];
  keptIds: () => readonly string[];
  watchLaterIds?: () => readonly string[];
  translatedIds?: () => readonly string[];
  selectedTags: () => readonly string[];
  isDark: () => boolean;
  wideLayout: () => boolean;
  showMobileControlDial?: boolean;
  useQuickStripToolbar?: boolean;
  artworkIndex?: () => number;
  artworkCount?: () => number;
  onStepArtwork?: (nextIndex: number) => void;
  swipeSwitchArtwork?: () => boolean;
  onToggleSwipeSwitchArtwork?: (enabled: boolean) => void;
  keepPlaceholderWhenCollapsed?: () => boolean;
  onToggleKeepPlaceholder?: (enabled: boolean) => void;
  sidebarMode?: () => PtiloDetailSidebarMode;
  sidebarExpanded?: () => boolean;
  onSidebarModeChange?: (mode: PtiloDetailSidebarMode) => void;
  onSidebarExpandedChange?: (expanded: boolean) => void;
  onToggleModuleOrder?: () => void;
  onPersistModuleOrder?: (next: PtiloDetailModuleEntry[], serializedJson: string) => void;
  onSelectPage: (page: number) => void;
  onToggleBookmark: (id: string, art?:LivePtiloArtwork) => void;
  onToggleFollow: (art: LivePtiloArtwork) => void;
  onToggleKeep: (art: LivePtiloArtwork) => void;
  onToggleWatchLater?: (art: LivePtiloArtwork) => void;
  onToggleTranslate?: (art: LivePtiloArtwork) => void;
  favoriteTags?: () => readonly string[];
  mutedTags?: () => readonly string[];
  onInspectTagMeaning?: (tag: string) => void;
  onToggleFavoriteTag?: (tag: string) => void;
  onToggleMuteTag?: (tag: string) => void;
  onSearchTagFromMenu?: (tag: string) => void;
  buildTagCopyUrl?: (cleanTag: string, siteId?: string) => string | null;
  onCopyTag?: (tagText: string) => void;
  onBatchSearchTags?: (query: string) => void;
  onBatchFavoriteTags?: (tags: string[]) => void;
  onBatchMuteTags?: (tags: string[]) => void;
  tabsSlot?: (onVerticalWheel?: (e: WheelEvent) => void) => JSX.Element | null;
  tabsCount?: () => number;
  onToggleTag: (tag: string) => void;
  onClose: () => void;
}
export function PtiloDetailViewHost(props: PtiloDetailViewHostProps) {
  const launch = signal<ReaderLaunch | null>(null);
  const series = signal<number | null>(null);
  const unavailable = signal<string | null>(null);
  const historyRevision = signal(0);
  const chapterStatus = signal<{chapter: ComicChapterItem; loading: boolean} | null>(null);
  const currentDetail = computed(() => {
    const data = props.detailData();
    if (!data?.breezePluginId || !data.comicId) return data;
    if (props.rossiReader?.active() || (!props.rossiReader && !historyRevision())) return data;
    const history = readBreezeRecord("histories.get", data.breezePluginId + ":" + data.comicId);
    if (!history) return data;
    const lastReadChapterId = String(history.chapterId);
    return {...data, lastReadChapterId, lastReadPageIndex: Number(history.pageIndex ?? 0),
      readChapterIds: Array.from(new Set([...(data.readChapterIds ?? []), lastReadChapterId]))};
  });
  const translation = props.detailStore ? createDetailTranslation(props.detailStore, currentDetail,
    () => props.inspector?.detail() === "pending" || !!props.inspector?.isCommentsLoading(),
    () => props.inspector?.actionError.set(tr("detail.action_failed"))) : undefined;
  const runCruxWork = (action: "bookmark" | "follow" | "keep" | "later", selected: boolean, invoke: () => void) => {
    const art = props.artwork(), data = currentDetail();
    if (!art || !data) return invoke();
    let ticket: number | undefined;
    try {
      const reply = JSON.parse(StateFacade.detailPanel(JSON.stringify({op: "work", action, selected,
        work: {id: data.id || art.id, accountId: 0, authorId: art.authorId || 0,
          title: data.title || art.title, artistName: data.artistName || art.artistName, previewUrl: art.previewUrl || ""}})));
      ticket = typeof reply?.output?.ticket === "number" ? reply.output.ticket : undefined;
    } catch {}
    try { invoke(); if (ticket !== undefined) StateFacade.detailPanel(JSON.stringify({op: "finish", ticket, ok: true})); }
    catch (error) { if (ticket !== undefined) StateFacade.detailPanel(JSON.stringify({op: "finish", ticket, ok: false})); throw error; }
  };
  const runCruxDownload = (invoke: () => void) => {
    const data = currentDetail(); if (!data) return invoke();
    let ticket: number | undefined; try { const reply = JSON.parse(StateFacade.detailPanel(JSON.stringify({op: "toggle", action: "download", key: data.id, selected: false})));
      ticket = typeof reply?.output?.ticket === "number" ? reply.output.ticket : undefined; } catch {}
    try { invoke(); if (ticket !== undefined) StateFacade.detailPanel(JSON.stringify({op: "finish", ticket, ok: true})); }
    catch (error) { if (ticket !== undefined) StateFacade.detailPanel(JSON.stringify({op: "finish", ticket, ok: false})); throw error; }
  };
  let generation = 0;
  let retryOpen: (() => void) | undefined;
  const favoriteRevision = signal(0);
  const {effectiveFavoriteTags,effectiveMutedTags,tagMeaningBanner,handleFavoriteTag,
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
    for (const chapterId of chapterIds) {
      const chapter = data.chapters?.find(item => item.chapterId === chapterId);
      mutateBookshelf("reader.mark", {
        uniqueKey: `${data.breezePluginId}:${data.comicId}:${chapterId}`,
        source: data.breezePluginId,
        comicId: data.comicId,
        chapterId,
        chapterTitle: chapter?.title ?? chapterId,
        chapterOrder: chapter?.order ?? 0,
      });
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
              isFollowed={props.followedArtists().includes(art.artistName)}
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
            hasMoreComments={props.inspector?.moreComments}
            onLoadMoreComments={data.breezeComments ? props.inspector?.loadComments : undefined}
            artistWorksError={() => props.inspector?.shelfError("artistWorks") ?? null}
            relatedWorksError={() => props.inspector?.shelfError("relatedWorks") ?? null}
            onRetryArtistWorks={() => void props.inspector?.loadShelf("artistWorks")}
            onRetryRelatedWorks={() => void props.inspector?.loadShelf("relatedWorks")}
            onOpenArtwork={item => {
              const linked = props.inspector?.linkedArtwork(item.id);
              if (linked) props.onOpenLinkedArtwork?.(linked.id, linked);
            }}
            onDownload={props.inspector?.canDownload() ? () => runCruxDownload(props.inspector!.downloadOriginal) : undefined}
            downloadState={props.inspector?.download}
            activePage={props.activePage}
            isBookmarked={() => data.breezePluginId ? favorite(data) : props.bookmarkedIds().includes(art.id)}
            isFollowed={() => data.breezePluginId ? favorite(data, "follows.get") : props.followedArtists().includes(art.artistName)}
            reactionController={sharedReactionsBridge}
            isKept={() => props.keptIds().includes(art.id) || sharedReactionsBridge.subjectState("artwork", art.id).isKept}
            isWatchLater={props.watchLaterIds ? () => props.watchLaterIds!().includes(art.id) : undefined}
            translation={translation} isTranslated={translation?.active}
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
            onToggleBookmark={() => runCruxWork("bookmark", data.breezePluginId ? favorite(data) : props.bookmarkedIds().includes(art.id), () => {
              if (!data.breezePluginId) return props.onToggleBookmark(art.id,art);
              if (setBreezeFavorite(data, !favorite(data))) favoriteRevision.update(value => value + 1);
              else props.inspector?.actionError.set("漫画收藏保存失败");
            })}
            onToggleFollow={() => runCruxWork("follow", data.breezePluginId ? favorite(data, "follows.get") : props.followedArtists().includes(art.artistName), () => {
              if (!data.breezePluginId) return props.onToggleFollow(art);
              const ok = mutateBookshelf("follows.save", {
                uniqueKey: data.breezePluginId + ":" + data.comicId, source: data.breezePluginId, comicId: data.comicId,
                title: data.title, description: data.description, ...data.breezeMetadata,
                chapterCount: data.chapters?.length ?? 0, chapterTitle: data.chapters?.at(-1)?.title ?? "",
                deleted: favorite(data, "follows.get"),
              });
              if (ok) favoriteRevision.update(value => value + 1);
              else props.inspector?.actionError.set("保存追更失败");
            })}
            onToggleKeep={() => runCruxWork("keep", props.keptIds().includes(art.id) || sharedReactionsBridge.subjectState("artwork", art.id).isKept, () => props.onToggleKeep(art))}
            onToggleWatchLater={props.onToggleWatchLater ? () => runCruxWork("later", props.watchLaterIds?.().includes(art.id) ?? false, () => props.onToggleWatchLater!(art)) : undefined}
            onToggleTranslate={translation?.toggle}
            favoriteTags={effectiveFavoriteTags()}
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
            backgroundColor: props.isDark() ? "rgba(32,33,36,0.94)" : "rgba(255,255,255,0.96)",
            zIndex: 60,
          }}
        >
          <Text
            class="text-[12px] leading-[17px]"
            style={{
              flex: 1,
              color: props.isDark() ? "#e8eaed" : "#1f1f1f",
            }}
          >
            {tagMeaningBanner()!}
          </Text>
          <Text
            accessibilityLabel={tr("common.close")}
            class="text-[12px] font-semibold px-[6px] py-[2px]"
            style={{ color: props.isDark() ? "#a8c7fa" : "#0b57d0" }}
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
  onChangeMode: (mode: PtiloDetailSidebarMode) => void;
  onToggleExpanded: () => void;
  onChangeSidebarWidth?: (width: number) => void;
  onChangeFloatingPosition?: (pos: FloatingPoint) => void;
  onSelectArtworkId?: (artworkId: string, artwork?: LivePtiloArtwork) => void;
  onSaveModuleOrderJson?: (serializedJson: string, modules: readonly PtiloDetailModuleEntry[]) => void;
}
export function DesktopDetailSidebarHost(props: DesktopDetailSidebarHostProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const orderEditorOpen = signal(false);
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
  const activeZone = () => resolvePtiloDetailZone(effectiveConfig(), activeContextId());
  const activeTabsStyle = (): PtiloDetailTabStyle => activeZone().tabsStyle ?? "auto";
  const activeTabsShowClose = () => activeZone().tabsShowCloseButton === true;
  const activeTabsEnabled = () => activeZone().tabsMode !== "module" || !activeZone().hiddenModules.includes("tabs");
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
    if (props.editZone) return props.editZone(current.contextOverrides[ctx] ? ctx : "global", {kind:"patch",fields});
    const next = normalizePtiloDetailCustomizerConfig({...current,globalZone:{...current.globalZone,...fields}});
    config.set(next);
    props.onCustomizerChange?.(next);
  };
  const localWidth = signal<number>(DETAIL_SIDEBAR_DEFAULT_WIDTH);
  const userResized = signal<boolean>(false);
  const localFloatingPos = signal<FloatingPoint | undefined>(undefined);
  const currentFloatingPos = () => props.floatingPosition?.() ?? localFloatingPos();
  const isUsableLocalCover = (src: string | ImageAsset | undefined | null): src is string | ImageAsset => {
    if (!src) return false;
    if (typeof src !== "string") return true;
    const clean = src.trim();
    if (!clean) return false;
    // Raw Pixiv CDN URLs require Referer headers; resolve via backend cache instead.
    if (clean.includes("pximg.net")) return false;
    return true;
  };
  // Keep the source with each visual tab so shelf items can be reopened
  // even when they no longer occur in the active feed.
  type Tab = PtiloDetailSidebarTab & { artwork: LivePtiloArtwork };
  type TabAction =
    | { kind: "close"; id: string }
    | { kind: "closeOthers"; keepId: string }
    | { kind: "move"; fromId: string; targetId: string; after: boolean };
  const tabAction = signal<TabAction | null>(null);
  const activeTabId = () => props.artwork()?.id ?? null;
  const tabCovers = signal<Record<string, string | ImageAsset>>({});
  const inFlightCovers = new Set<string>();
  const tabState = computed<{ tabs: readonly Tab[]; action: TabAction | null }>((previous) => {
    const art = props.artwork();
    const action = tabAction();
    if (!art) return { tabs: [], action };
    let current = previous?.tabs ?? [];
    if (action && action !== previous?.action) {
      if (action.kind === "close") {
        current = current.filter((t) => t.id !== action.id);
      } else if (action.kind === "closeOthers") {
        current = current.filter((t) => t.id === action.keepId);
      } else if (action.kind === "move") {
        const fromIdx = current.findIndex((t) => t.id === action.fromId);
        const targetIdx = current.findIndex((t) => t.id === action.targetId);
        if (fromIdx >= 0 && targetIdx >= 0 && fromIdx !== targetIdx) {
          let toIdx = action.after ? targetIdx + 1 : targetIdx;
          if (fromIdx < toIdx) toIdx -= 1;
          current = reorderDetailTab(current, fromIdx, toIdx) as readonly Tab[];
        }
      }
    }
    const pageCount = Math.max(1, props.detailData()?.pageCount ?? art.pageCount ?? 1);
    const localThumb = isUsableLocalCover(art.cover)
      ? art.cover
      : isUsableLocalCover(art.previewUrl)
        ? art.previewUrl
        : undefined;
    const tab: Tab = {
      id: art.id, artwork: art,
      title: art.title || `#${art.id}`,
      thumbnail: localThumb,
      iconLabel: (art.title || "P").slice(0, 1).toUpperCase(),
      subtitle: pageCount > 1 ? `${pageCount}P` : art.artistName,
    };
    return { tabs: openOrActivateDetailTab(current, tab, 12).tabs as readonly Tab[], action };
  });
  const tabs = () => tabState().tabs;
  effect(() => {
    const art = props.artwork();
    const inspectorCover = props.inspector?.image(0);
    if (art && isUsableLocalCover(inspectorCover) && tabCovers()[art.id] !== inspectorCover) {
      tabCovers.update((prev) => ({ ...prev, [art.id]: inspectorCover }));
    }
    for (const t of tabs()) {
      if (tabCovers()[t.id] || isUsableLocalCover(t.thumbnail)) continue;
      const remoteUrl = (t.artwork.previewUrl || (typeof t.artwork.cover === "string" ? t.artwork.cover : "")).trim();
      if (!remoteUrl || inFlightCovers.has(t.id)) continue;
      inFlightCovers.add(t.id);
      void resolveCachedImageUrl(remoteUrl, t.artwork.sourceLabel)
        .then((resolved) => {
          if (resolved) {
            tabCovers.update((prev) => (prev[t.id] === resolved ? prev : { ...prev, [t.id]: resolved }));
          }
        })
        .finally(() => {
          inFlightCovers.delete(t.id);
        });
    }
  });
  const resolvedTabs = () => {
    const map = tabCovers();
    return tabs().map((t) => ({
      ...t,
      thumbnail: map[t.id] ?? t.thumbnail,
    }));
  };
  const vpWidth = () => Math.max(360, props.viewportWidth());
  const vpHeight = () => Math.max(540, props.viewportHeight?.() ?? Math.round(vpWidth() * 0.64));
  const requestedWidth = computed(() => props.sidebarWidth?.() ?? localWidth());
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
      userResized: userResized() || props.sidebarWidth !== undefined,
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
  const handleSelectTab = (tabId: string) => {
    if (tabId !== activeTabId()) {
      props.onSelectArtworkId?.(tabId, tabs().find(t => t.id === tabId)?.artwork);
    }
  };
  const handleCloseTab = (tabId: string) => {
    const next = closeDetailTab(tabs(), activeTabId(), tabId);
    if (next.activeTabId) handleSelectTab(next.activeTabId);
    else props.onClose();
    tabAction.set({ kind: "close", id: tabId });
  };
  const handleCloseOtherTabs = (keepId: string) => {
    if (keepId !== activeTabId()) handleSelectTab(keepId);
    tabAction.set({ kind: "closeOthers", keepId });
  };
  const handleMoveTab = (fromId: string, targetId: string, after: boolean) => {
    tabAction.set({ kind: "move", fromId, targetId, after });
  };
  const handleResizeDelta = (deltaWidth: number) => {
    const next = clampSidebarWidth(activeSidebarWidth() + deltaWidth, vpWidth());
    userResized.set(true);
    localWidth.set(next);
    props.onChangeSidebarWidth?.(next);
  };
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
    const dark = props.isDark;
    return (
      <View
        testID={`desktop_detail_sidebar_${effectiveMode()}`}
        accessibilityLabel={resolveDesktopSidebarModeA11yLabel(effectiveMode())}
        accessibilityState={{ expanded: props.expanded() }}
        class="flex-row overflow-hidden"
        style={{
          ...(effectiveMode() === "fullFloating"
            ? { position: "absolute" as const, left: metrics().left, top: metrics().top }
            : {}),
          width: metrics().width,
          height: isFloating() ? metrics().height : "100%",
          maxHeight: isFloating() ? "92%" : "100%",
          flexDirection: effectiveMode() === "dockedLeft" ? "row" : "row-reverse",
          backgroundColor: dark() ? c().surfaceContainerLow : c().surface,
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
              onClose={props.onClose}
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
              onClose={props.onClose}
            />
          ) : null}
          {orderEditorOpen() ? (
            <DesktopDetailModuleOrderSection
              modules={moduleEntries()}
              dark={dark()}
              onChange={(next, json) => {
                setModules(next);
                props.onSaveModuleOrderJson?.(json, next);
              }}
              onReset={setModules}
            />
          ) : null}
          <PtiloDetailViewHost
            inspector={props.inspector} editZone={props.editZone} detailStore={props.detailStore}
            onOpenLinkedArtwork={props.onOpenLinkedArtwork}
            onPopDetail={props.onPopDetail}
            rossiReader={props.rossiReader}
            rossiLayouts={props.rossiLayouts}
            onOpenBubbleArtist={props.onOpenBubbleArtist}
            onOpenBubbleNovel={props.onOpenBubbleNovel}
            contextId={props.contextId}
            customizerConfig={effectiveConfig}
            tabsCount={() => (activeTabsEnabled() ? tabs().length : 0)}
            tabsSlot={(onVerticalWheel) =>
              activeTabsEnabled() && tabs().length > 1 ? (
                <PtiloDetailSidebarTabStrip
                  tabs={resolvedTabs()}
                  activeTabId={activeTabId()}
                  tabStyle={activeTabsStyle()} maxTabWidth={activeZone().tabsMaxWidth}
                  containerWidth={metrics().width}
                  showNewButton={false}
                  showCloseAll={tabs().length > 1}
                  showCloseButton={activeTabsShowClose()}
                  bare={true}
                  onVerticalWheel={onVerticalWheel}
                  onSelectTab={handleSelectTab}
                  onCloseTab={handleCloseTab}
                  onCloseAllTabs={props.onClose}
                  onMoveTab={handleMoveTab}
                  onCloseOtherTabs={handleCloseOtherTabs}
                />
              ) : null
            }
            onCustomizerChange={next => {
              config.set(next);
              props.onCustomizerChange?.(next);
            }}
            artwork={props.artwork}
            detailData={props.detailData}
            activePage={props.activePage}
            bookmarkedIds={props.bookmarkedIds}
            followedArtists={props.followedArtists}
            keptIds={props.keptIds}
            watchLaterIds={props.watchLaterIds}
            translatedIds={props.translatedIds}
            selectedTags={props.selectedTags}
            isDark={props.isDark}
            wideLayout={() => metrics().width >= 640}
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
            onClose={props.onClose}
          />
        </View>
        {docked() ? (
          <PtiloSidebarResizeHandle
            mode={effectiveMode() === "dockedLeft" ? "dockedLeft" : "dockedRight"}
            onResizeDelta={handleResizeDelta}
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
            onPress={props.onClose}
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
    </>
  );
}
