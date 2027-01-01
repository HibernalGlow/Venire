import { StateFacade } from "venire-state-nshm";
import type { createImageDetail } from "./ptilo/imageDetail";
import type { DetailModuleId } from "../../packages/venire-ui/src/tokens/freya_defaults";
import { cleanup, computed, linkedSignal, openUrl, signal, Text, View } from "nsh";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../../packages/venire-ui/src/components/detail";
import {
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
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
  type PtiloDetailModuleEntry,
  type PtiloDetailSidebarTab,
  type PtiloDetailTabStyle,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { computeResponsiveMediaLayout } from "../../packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { LivePtiloArtwork } from "./ptiloBackend";
import { dispatchRpc, fetchArtworkDetail, resolvePtiloUgoiraPlayback } from "./ptiloBackend";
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
  DETAIL_TAB_STYLE_CYCLE,
  DesktopDetailDockedHeader,
  DesktopDetailModuleOrderSection,
  DesktopDetailResponsiveBadgeRow,
  DesktopDetailTabStripSection,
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
  onOpenLinkedArtwork?: (id: string, item: LivePtiloArtwork) => void;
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
  onToggleBookmark: (id: string) => void;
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
  let generation = 0;
  let retryOpen: (() => void) | undefined;
  const favoriteRevision = signal(0);
  const localFavoriteTags = signal<readonly string[]>([]);
  const localMutedTags = signal<readonly string[]>([]);
  const tagMeaningBanner = signal<string | null>(null);
  const cleanTag = (raw: string) => raw.trim().replace(/^#+/, "").trim();
  const effectiveFavoriteTags = () => props.favoriteTags ? props.favoriteTags() : localFavoriteTags();
  const effectiveMutedTags = () => props.mutedTags ? props.mutedTags() : localMutedTags();
  const handleFavoriteTag = (tag: string) => {
    if (props.onToggleFavoriteTag) return props.onToggleFavoriteTag(tag);
    const name = cleanTag(tag);
    if (!name) return;
    const prev = localFavoriteTags();
    localFavoriteTags.set(prev.includes(name) ? prev.filter(t => t !== name) : [...prev, name]);
    void dispatchRpc<{ tags?: unknown }>("tags.favorites.toggle", { tag: name })
      .then(res => {
        if (Array.isArray(res?.tags)) {
          localFavoriteTags.set(res.tags.filter((t): t is string => typeof t === "string" && t.trim().length > 0));
        }
      })
      .catch(() => localFavoriteTags.set(prev));
  };
  const handleMuteTag = (tag: string) => {
    if (props.onToggleMuteTag) return props.onToggleMuteTag(tag);
    const name = cleanTag(tag);
    if (!name) return;
    const prev = localMutedTags();
    const wasMuted = prev.includes(name);
    localMutedTags.set(wasMuted ? prev.filter(t => t !== name) : [...prev, name]);
    void dispatchRpc(wasMuted ? "mute.tag.remove" : "mute.tag.add", { tag: name })
      .catch(() => localMutedTags.set(prev));
  };
  const handleInspectTag = (tag: string) => {
    if (props.onInspectTagMeaning) return props.onInspectTagMeaning(tag);
    const name = cleanTag(tag);
    if (!name) return;
    const site = (props.artwork()?.sourceLabel || "pixiv").toLowerCase();
    void dispatchRpc<Record<string, unknown>>("tags.lookup", { site, tag: name, locale: "zh-CN" })
      .then(res => {
        const meaning =
          (typeof res?.description === "string" && res.description.trim()) ||
          (typeof res?.meaning === "string" && res.meaning.trim()) ||
          (typeof res?.translation === "string" && res.translation.trim()) ||
          (typeof res?.translated === "string" && res.translated.trim()) ||
          (typeof res?.label === "string" && res.label.trim()) ||
          "暂无更多释义";
        tagMeaningBanner.set(`${name}：${meaning}`);
      })
      .catch(() => tagMeaningBanner.set(`${name}：查询释义失败`));
  };
  const handleBatchFavorite = (tags: string[]) => {
    if (props.onBatchFavoriteTags) return props.onBatchFavoriteTags(tags);
    const cleaned = Array.from(new Set(tags.map(cleanTag).filter(Boolean)));
    if (!cleaned.length) return;
    void dispatchRpc("tags.plan_batch_actions", {
      selectedTags: cleaned,
      favoriteTags: [...effectiveFavoriteTags()],
      mutedTags: [...effectiveMutedTags()],
    }).finally(() => {
      for (const name of cleaned) {
        if (!effectiveFavoriteTags().includes(name)) handleFavoriteTag(name);
      }
    });
  };
  const handleBatchMute = (tags: string[]) => {
    if (props.onBatchMuteTags) return props.onBatchMuteTags(tags);
    const cleaned = Array.from(new Set(tags.map(cleanTag).filter(Boolean)));
    if (!cleaned.length) return;
    void dispatchRpc("tags.plan_batch_actions", {
      selectedTags: cleaned,
      favoriteTags: [...effectiveFavoriteTags()],
      mutedTags: [...effectiveMutedTags()],
    }).finally(() => {
      for (const name of cleaned) {
        if (!effectiveMutedTags().includes(name)) handleMuteTag(name);
      }
    });
  };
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
        return (
          <PtiloImageDetailPage
            gestureBridge={StateFacade}
            onDetailScroll={props.onDetailScroll}
            artwork={data}
            rossiLayouts={data.breezePluginId ? props.rossiLayouts : undefined}
            detached={props.detached}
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
            onDownload={props.inspector?.canDownload() ? props.inspector.downloadOriginal : undefined}
            downloadState={props.inspector?.download}
            activePage={props.activePage}
            isBookmarked={() => data.breezePluginId ? favorite(data) : props.bookmarkedIds().includes(art.id)}
            isFollowed={() => data.breezePluginId ? favorite(data, "follows.get") : props.followedArtists().includes(art.artistName)}
            reactionController={sharedReactionsBridge}
            isKept={() => props.keptIds().includes(art.id) || sharedReactionsBridge.subjectState("artwork", art.id).isKept}
            isWatchLater={props.watchLaterIds ? () => props.watchLaterIds!().includes(art.id) : undefined}
            isTranslated={props.translatedIds ? () => props.translatedIds!().includes(art.id) : undefined}
            selectedTags={props.selectedTags}
            isDark={props.isDark}
            wideLayout={props.wideLayout()}
            showMobileControlDial={props.showMobileControlDial}
            useQuickStripToolbar={props.useQuickStripToolbar}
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
            onOpenBubbleArtist={props.onOpenBubbleArtist && art.sourceLabel === "Pixiv" && art.authorId > 0
              ? () => props.onOpenBubbleArtist?.(art.authorId, art.artistName) : undefined}
            onOpenPixivArtist={art.sourceLabel === "Pixiv" && art.authorId > 0 ? () => void openPixiv(art, "users") : undefined}
            onOpenInBrowser={art.sourceLabel === "Pixiv" && art.illustId > 0 ? () => void openPixiv(art, "artworks") : undefined}
            onOpenSeries={() => series.set(data.seriesId ?? art.seriesId ?? null)}
            sessionError={() => unavailable() === art.id ? tr("detail.original_unavailable") : props.inspector?.sessionError() ?? null}
            onRetrySession={() => unavailable() === art.id ? retryOpen?.() : props.inspector?.retrySession()}
            onToggleBookmark={() => {
              if (!data.breezePluginId) return props.onToggleBookmark(art.id);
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
            onToggleKeep={() => {
              const nextKept = !(props.keptIds().includes(art.id) || sharedReactionsBridge.subjectState("artwork", art.id).isKept);
              sharedReactionsBridge.toggleExplicitKeep(art.id, nextKept);
              props.onToggleKeep(art);
            }}
            onToggleWatchLater={props.onToggleWatchLater ? () => props.onToggleWatchLater!(art) : undefined}
            onToggleTranslate={props.onToggleTranslate ? () => props.onToggleTranslate!(art) : undefined}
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

  const tabStyle = signal<PtiloDetailTabStyle>("standard");
  const orderEditorOpen = signal(false);
  // Both customization entry points edit the same presentation preferences.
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
    });
  });
  const moduleEntries = () => {
    const {moduleOrder, hiddenModules} = config().globalZone;
    return moduleOrder.map(id => ({
      id, label: DEFAULT_DETAIL_SIDEBAR_MODULES.find(e => e.id === id)?.label ?? id,
      visible: !hiddenModules.includes(id),
    }));
  };
  const setModules = (entries: readonly PtiloDetailModuleEntry[]) => {
    const current = config();
    config.set(normalizePtiloDetailCustomizerConfig({
      ...current,
      globalZone: {
        ...current.globalZone,
        moduleOrder: entries.map(e => e.id as DetailModuleId),
        hiddenModules: entries.filter(e => !e.visible).map(e => e.id as DetailModuleId),
      },
    }));
  };
  const localWidth = signal<number>(DETAIL_SIDEBAR_DEFAULT_WIDTH);
  const userResized = signal<boolean>(false);
  const localFloatingPos = signal<FloatingPoint | undefined>(undefined);
  const currentFloatingPos = () => props.floatingPosition?.() ?? localFloatingPos();

  // Keep the source with each visual tab so shelf items can be reopened
  // even when they no longer occur in the active feed.
  type Tab = PtiloDetailSidebarTab & { artwork: LivePtiloArtwork };
  const closed = signal<{id: string} | null>(null);
  const activeTabId = () => props.artwork()?.id ?? null;
  const tabState = computed<{tabs: readonly Tab[]; closed: {id: string} | null}>((previous) => {
    const art = props.artwork();
    const event = closed();
    if (!art) return {tabs: [], closed: event};
    const current = previous?.tabs ?? [];
    const remaining = event && event !== previous?.closed ? current.filter(t => t.id !== event.id) : current;
    const pageCount = Math.max(1, props.detailData()?.pageCount ?? art.pageCount ?? 1);
    const tab: Tab = {
      id: art.id, artwork: art,
      title: art.title || `#${art.id}`,
      thumbnail: art.previewUrl || undefined,
      iconLabel: (art.title || "P").slice(0, 1).toUpperCase(),
      subtitle: pageCount > 1 ? `${pageCount}P` : art.artistName,
    };
    return {tabs: openOrActivateDetailTab(remaining, tab, 12).tabs as readonly Tab[], closed: event};
  });
  const tabs = () => tabState().tabs;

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
      autoAdaptForNarrowWidth: true,
    });

  const effectiveMode = computed(() => policy().effectiveMode);
  const isFloating = computed(() =>
    effectiveMode() === "floatingCenter" || effectiveMode() === "fullFloating");

  const metrics = computed(() =>
    computeSidebarLayoutMetrics({
      mode: effectiveMode(),
      viewportWidth: vpWidth(),
      viewportHeight: vpHeight(),
      sidebarWidth: activeSidebarWidth(),
      floatingPosition: currentFloatingPos(),
    }));

  const handleSelectTab = (tabId: string) => {
    if (tabId !== activeTabId()) {
      props.onSelectArtworkId?.(tabId, tabs().find(t => t.id === tabId)?.artwork);
    }
  };

  const handleCloseTab = (tabId: string) => {
    const next = closeDetailTab(tabs(), activeTabId(), tabId);
    if (next.activeTabId) handleSelectTab(next.activeTabId);
    else props.onClose();
    closed.set({id: tabId});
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

  const handleCycleTabStyle = () => {
    const idx = DETAIL_TAB_STYLE_CYCLE.indexOf(tabStyle());
    tabStyle.set(DETAIL_TAB_STYLE_CYCLE[(idx + 1) % DETAIL_TAB_STYLE_CYCLE.length]);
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
          {effectiveMode() === "fullFloating" ? (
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

          {tabs().length > 1 ? (
            <DesktopDetailTabStripSection
              tabs={tabs()}
              activeTabId={activeTabId()}
              tabStyle={tabStyle()}
              dark={dark()}
              onSelectTab={handleSelectTab}
              onCloseTab={handleCloseTab}
              onCloseAllTabs={props.onClose}
            />
          ) : null}

          {tabs().length > 1 ? <DesktopDetailResponsiveBadgeRow
            layoutInfo={mediaLayout()}
            tabStyle={tabStyle()}
            dark={dark()}
            onCycleTabStyle={handleCycleTabStyle}
          /> : null}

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
            inspector={props.inspector}
            onOpenLinkedArtwork={props.onOpenLinkedArtwork}
            onPopDetail={props.onPopDetail}
            rossiReader={props.rossiReader}
            rossiLayouts={props.rossiLayouts}
            onOpenBubbleArtist={props.onOpenBubbleArtist}
            customizerConfig={() => props.customizerConfig ? props.customizerConfig() : config()}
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
            paddingHorizontal:
              effectiveMode() === "floatingCenter" ? DETAIL_CENTER_HORIZONTAL_INSET : 0,
            paddingVertical:
              effectiveMode() === "floatingCenter" ? DETAIL_CENTER_VERTICAL_INSET : 0,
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
