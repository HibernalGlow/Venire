import type { createImageDetail } from "./ptilo/imageDetail";
import type { DetailModuleId } from "../../packages/venire-ui/src/tokens/freya_defaults";
import { cleanup, computed, linkedSignal, openUrl, signal, View } from "nsh";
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
import { fetchArtworkDetail } from "./ptiloBackend";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { PtiloReaderHost } from "./PtiloReaderHost";
import { ReaderSeriesOverlay } from "./ReaderSeriesOverlay";
import { artworkReaderLaunch, breezeComicReaderLaunch, type BreezeComicChapterRef, type ReaderLaunch } from "./ptilo/readerLaunch";
import { fetchBreezeChapterPages, mutateBookshelf } from "./rossiBackend";
import type { ComicChapterItem } from "../../packages/venire-ui/src/components/detail/PtiloComicChaptersModule";
import {
  DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH,
  DETAIL_TAB_STYLE_CYCLE,
  DesktopDetailCollapsedEdgePill,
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
  onOpenLinkedArtwork?: (id: string, item: LivePtiloArtwork) => void;
  moduleOrder?: () => readonly DetailModuleId[];
  customizerConfig?: () => PtiloDetailCustomizerConfig;
  onCustomizerChange?: (config: PtiloDetailCustomizerConfig) => void;
  bookmarkedIds: () => readonly string[];
  followedArtists: () => readonly string[];
  keptIds: () => readonly string[];
  selectedTags: () => readonly string[];
  isDark: () => boolean;
  wideLayout: () => boolean;
  showMobileControlDial?: boolean;
  onSelectPage: (page: number) => void;
  onToggleBookmark: (id: string) => void;
  onToggleFollow: (art: LivePtiloArtwork) => void;
  onToggleKeep: (art: LivePtiloArtwork) => void;
  onToggleTag: (tag: string) => void;
  onClose: () => void;
}

export function PtiloDetailViewHost(props: PtiloDetailViewHostProps) {
  const launch = signal<ReaderLaunch | null>(null);
  const series = signal<number | null>(null);
  const unavailable = signal<string | null>(null);
  let generation = 0;
  let requested: number | undefined;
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
    requested = index;
    unavailable.set(null);
    const attempt = ++generation;
    let next = artworkReaderLaunch(art, data, index);
    if (!next && art.sourceLabel === "Pixiv" && art.illustId > 0) {
      try {
        next = artworkReaderLaunch(art, (await fetchArtworkDetail(art)).data, index);
      } catch {
        // Keep the current inspector and let its existing retry button re-fetch.
      }
    }
    if (generation !== attempt || props.artwork()?.id !== art.id) return;
    if (next) launch.set(next);
    else unavailable.set(art.id);
  };
  const openComicChapter = async (chapter: ComicChapterItem | BreezeComicChapterRef, pageIndex?: number) => {
    const data = props.detailData();
    const art = props.artwork();
    if (!data?.breezePluginId || !data.comicId || !art) return;
    unavailable.set(null);
    const attempt = ++generation;
    const res = await fetchBreezeChapterPages({
      pluginId: data.breezePluginId,
      comicId: data.comicId,
      chapterId: chapter.chapterId,
    });
    if (generation !== attempt || props.artwork()?.id !== art.id) return;
    if (!res.ok || res.pages.length === 0) {
      unavailable.set(art.id);
      return;
    }
    const chapters: BreezeComicChapterRef[] = (data.chapters ?? []).map((ch, idx) => ({
      chapterId: ch.chapterId,
      title: ch.title,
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
      requested: pageIndex,
    });
    if (next) launch.set(next);
    else unavailable.set(art.id);
  };
  const batchDownloadChapters = (chapterIds: readonly string[]) => {
    const data = props.detailData();
    if (!data?.breezePluginId || !data.comicId) return;
    for (const chapterId of chapterIds) {
      mutateBookshelf("download_tasks.put", {
        uniqueKey: `${data.breezePluginId}:${data.comicId}:${chapterId}`,
        source: data.breezePluginId,
        comicId: data.comicId,
        chapterId,
        title: data.title,
        status: "queued",
      });
    }
  };
  const batchMarkChaptersRead = (chapterIds: readonly string[]) => {
    const data = props.detailData();
    if (!data?.breezePluginId || !data.comicId) return;
    const nowIso = new Date().toISOString();
    for (const chapterId of chapterIds) {
      mutateBookshelf("reader.chapter_put", {
        uniqueKey: `${data.breezePluginId}:${data.comicId}:${chapterId}`,
        source: data.breezePluginId,
        comicId: data.comicId,
        chapterId,
        lastPageIndex: 0,
        updatedAt: nowIso,
      });
    }
  };
  return (
    <View class="flex-1 overflow-hidden">
      {(() => {
        const data = props.detailData();
        const art = props.artwork();
        if (!data || !art) return null;
        return (
          <PtiloImageDetailPage
            artwork={data}
            moduleOrder={props.moduleOrder?.()}
            customizerConfig={props.customizerConfig}
            onCustomizerChange={props.onCustomizerChange}
            imageAt={props.inspector?.image}
            imageFailed={props.inspector?.failed}
            retryImage={props.inspector?.retryImage}
            isCommentsLoading={props.inspector?.isCommentsLoading}
            commentsError={props.inspector?.commentsError}
            onRetryComments={props.inspector?.retryComments}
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
            isBookmarked={() => props.bookmarkedIds().includes(art.id)}
            isFollowed={() => props.followedArtists().includes(art.artistName)}
            isKept={() => props.keptIds().includes(art.id)}
            selectedTags={props.selectedTags}
            isDark={props.isDark}
            wideLayout={props.wideLayout()}
            showMobileControlDial={props.showMobileControlDial}
            onSelectPage={props.onSelectPage}
            onOpenReader={openReader}
            onOpenComicChapter={data.breezePluginId && data.comicId ? (ch, p) => void openComicChapter(ch, p) : undefined}
            onBatchDownloadChapters={data.breezePluginId && data.comicId ? batchDownloadChapters : undefined}
            onBatchMarkChaptersRead={data.breezePluginId && data.comicId ? batchMarkChaptersRead : undefined}
            onOpenPixivArtist={art.sourceLabel === "Pixiv" && art.authorId > 0 ? () => void openPixiv(art, "users") : undefined}
            onOpenInBrowser={art.sourceLabel === "Pixiv" && art.illustId > 0 ? () => void openPixiv(art, "artworks") : undefined}
            onOpenSeries={() => series.set(data.seriesId ?? art.seriesId ?? null)}
            sessionError={() => unavailable() === art.id ? tr("detail.original_unavailable") : props.inspector?.sessionError() ?? null}
            onRetrySession={() => unavailable() === art.id ? void openReader(requested) : props.inspector?.retrySession()}
            onToggleBookmark={() => props.onToggleBookmark(art.id)}
            onToggleFollow={() => props.onToggleFollow(art)}
            onToggleKeep={() => props.onToggleKeep(art)}
            onToggleTag={props.onToggleTag}
            onBackPress={() => {
              props.onClose();
              return true;
            }}
            onClose={props.onClose}
          />
        );
      })()}
      {series() ? <ReaderSeriesOverlay id={series()!} onClose={() => series.set(null)} /> : null}
      {launch() ? (
        <PtiloReaderHost
          launch={launch()!}
          onSelectChapter={ch => void openComicChapter(ch, 0)}
          onClose={lastPage => {
            const source = launch()?.source;
            launch.set(null);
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
  const requestedWidth = () => props.sidebarWidth?.() ?? localWidth();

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

  const effectiveMode = (): PtiloDetailSidebarMode => policy().effectiveMode;
  const isFloating = () =>
    effectiveMode() === "floatingCenter" || effectiveMode() === "fullFloating";

  const metrics = () =>
    computeSidebarLayoutMetrics({
      mode: effectiveMode(),
      viewportWidth: vpWidth(),
      viewportHeight: vpHeight(),
      sidebarWidth: activeSidebarWidth(),
      floatingPosition: currentFloatingPos(),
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

  const renderPanelContent = () => {
    const currentTabs = tabs();
    const layoutInfo = mediaLayout();
    const mode = effectiveMode();
    const m = metrics();
    const docked = mode === "dockedLeft" || mode === "dockedRight";
    const dark = props.isDark();

    return (
      <View
        testID={`desktop_detail_sidebar_${mode}`}
        accessibilityLabel={resolveDesktopSidebarModeA11yLabel(mode)}
        accessibilityState={{ expanded: props.expanded() }}
        class="flex-row overflow-hidden"
        style={{
          ...(mode === "fullFloating"
            ? { position: "absolute" as const, left: m.left, top: m.top }
            : {}),
          width: m.width,
          height: isFloating() ? m.height : "100%",
          maxHeight: isFloating() ? "92%" : "100%",
          flexDirection: mode === "dockedLeft" ? "row" : "row-reverse",
          backgroundColor: dark ? c().surfaceContainerLow : c().surface,
          borderRadius: mode === "floatingCenter" ? 28 : mode === "fullFloating" ? 24 : 0,
          borderLeftWidth: mode === "dockedRight" ? 1 : 0,
          borderRightWidth: mode === "dockedLeft" ? 1 : 0,
          borderWidth: isFloating() ? 1 : undefined,
          borderColor: detailHexAlpha(
            c().outlineVariant,
            isFloating() ? (dark ? 0.48 : 0.78) : dark ? 0.44 : 0.72,
          ),
          boxShadow: isFloating()
            ? [
                {
                  x: 0,
                  y: 12,
                  blur: 32,
                  color: detailHexAlpha(c().scrim, dark ? 0.42 : 0.16),
                },
                {
                  x: 0,
                  y: 2,
                  blur: 8,
                  color: detailHexAlpha(c().scrim, dark ? 0.24 : 0.08),
                },
              ]
            : "none",
        }}
      >
        <View class="flex-1 flex-col overflow-hidden" style={{ minWidth: 0, height: "100%" }}>
          {mode === "fullFloating" ? (
            <PtiloFloatingDragHeader
              snapHint={m.snapHint}
              onDragDelta={handleFloatingDragDelta}
              onDragEnd={handleFloatingDragEnd}
              onDockLeft={() => props.onChangeMode("dockedLeft")}
              onDockRight={() => props.onChangeMode("dockedRight")}
              onCenter={() => props.onChangeMode("floatingCenter")}
              onClose={props.onClose}
            />
          ) : (
            <DesktopDetailDockedHeader
              mode={mode}
              expanded={props.expanded()}
              panelWidth={m.width}
              dark={dark}
              orderEditorOpen={orderEditorOpen()}
              onChangeMode={props.onChangeMode}
              onToggleExpanded={props.onToggleExpanded}
              onToggleOrderEditor={() => orderEditorOpen.update((v) => !v)}
              onClose={props.onClose}
            />
          )}

          {currentTabs.length > 1 ? (
            <DesktopDetailTabStripSection
              tabs={currentTabs}
              activeTabId={activeTabId()}
              tabStyle={tabStyle()}
              dark={dark}
              onSelectTab={handleSelectTab}
              onCloseTab={handleCloseTab}
              onCloseAllTabs={props.onClose}
            />
          ) : null}

          {currentTabs.length > 1 ? <DesktopDetailResponsiveBadgeRow
            layoutInfo={layoutInfo}
            tabStyle={tabStyle()}
            dark={dark}
            onCycleTabStyle={handleCycleTabStyle}
          /> : null}

          {orderEditorOpen() ? (
            <DesktopDetailModuleOrderSection
              modules={moduleEntries()}
              dark={dark}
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
            customizerConfig={config}
            onCustomizerChange={next => config.set(next)}
            artwork={props.artwork}
            detailData={props.detailData}
            activePage={props.activePage}
            bookmarkedIds={props.bookmarkedIds}
            followedArtists={props.followedArtists}
            keptIds={props.keptIds}
            selectedTags={props.selectedTags}
            isDark={props.isDark}
            wideLayout={() => m.width >= 640}
            showMobileControlDial={false}
            onSelectPage={props.onSelectPage}
            onToggleBookmark={props.onToggleBookmark}
            onToggleFollow={props.onToggleFollow}
            onToggleKeep={props.onToggleKeep}
            onToggleTag={props.onToggleTag}
            onClose={props.onClose}
          />
        </View>

        {docked ? (
          <PtiloSidebarResizeHandle
            mode={mode}
            onResizeDelta={handleResizeDelta}
            onCollapse={props.onToggleExpanded}
          />
        ) : null}
      </View>
    );
  };

  const presentationState = () =>
    resolveDesktopSidebarPresentationState({
      hasArtwork: Boolean(props.detailData() && props.artwork()),
      isFloating: isFloating(),
      expanded: props.expanded(),
    });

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
          {renderPanelContent()}
        </View>
      ) : presentationState() === "expandedPanel" ? (
        renderPanelContent()
      ) : (
        <DesktopDetailCollapsedEdgePill
          isLeft={effectiveMode() === "dockedLeft"}
          dark={props.isDark()}
          onExpand={props.onToggleExpanded}
        />
      )}
    </>
  );
}
