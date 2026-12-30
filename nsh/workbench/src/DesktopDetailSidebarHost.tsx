import type { createImageDetail } from "./ptilo/imageDetail";
import type { DetailModuleId } from "../../packages/venire-ui/src/tokens/freya_defaults";
import { cleanup, openUrl, signal, View } from "nsh";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../../packages/venire-ui/src/components/detail";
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
import { artworkReaderLaunch, type ReaderLaunch } from "./ptilo/readerLaunch";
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
  onSelectArtworkId?: (artworkId: string) => void;
  onSaveModuleOrderJson?: (serializedJson: string, modules: readonly PtiloDetailModuleEntry[]) => void;
}

export function DesktopDetailSidebarHost(props: DesktopDetailSidebarHostProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const tabs = signal<readonly PtiloDetailSidebarTab[]>([]);
  const activeTabId = signal<string | null>(null);
  const tabStyle = signal<PtiloDetailTabStyle>("standard");
  const orderEditorOpen = signal(false);
  const localModules = signal<readonly PtiloDetailModuleEntry[]>(
    deserializeDetailSidebarOrderConfig(props.moduleOrderJson?.()),
  );
  const localWidth = signal<number>(DETAIL_SIDEBAR_DEFAULT_WIDTH);
  const userResized = signal<boolean>(false);
  const localFloatingPos = signal<FloatingPoint | undefined>(undefined);
  const currentFloatingPos = () => props.floatingPosition?.() ?? localFloatingPos();

  const syncArtworkTab = (): readonly PtiloDetailSidebarTab[] => {
    const art = props.artwork();
    const current = tabs();
    if (!art) return current;
    const pageCount = Math.max(1, props.detailData()?.pageCount ?? art.pageCount ?? 1);
    const nextTab: PtiloDetailSidebarTab = {
      id: art.id,
      title: art.title || `#${art.id}`,
      thumbnail: art.previewUrl || undefined,
      iconLabel: (art.title || "P").slice(0, 1).toUpperCase(),
      subtitle: pageCount > 1 ? `${pageCount}P` : art.artistName,
    };
    const alreadyActive = activeTabId() === art.id && current.some((t) => t.id === art.id);
    if (!alreadyActive) {
      const updated = openOrActivateDetailTab(current, nextTab, 12);
      tabs.set(updated.tabs);
      activeTabId.set(updated.activeTabId);
      return updated.tabs;
    }
    return current;
  };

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

  const handleCloseTab = (tabId: string) => {
    const next = closeDetailTab(tabs(), activeTabId(), tabId);
    tabs.set(next.tabs);
    activeTabId.set(next.activeTabId);
    if (!next.activeTabId) {
      props.onClose();
    } else if (next.activeTabId !== props.artwork()?.id) {
      props.onSelectArtworkId?.(next.activeTabId);
    }
  };

  const handleSelectTab = (tabId: string) => {
    activeTabId.set(tabId);
    if (tabId !== props.artwork()?.id) {
      props.onSelectArtworkId?.(tabId);
    }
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
    const currentTabs = syncArtworkTab();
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
              onCloseAllTabs={() => {
                tabs.set([]);
                activeTabId.set(null);
                props.onClose();
              }}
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
              modules={localModules()}
              dark={dark}
              onChange={(next, json) => {
                localModules.set(next);
                props.onSaveModuleOrderJson?.(json, next);
              }}
              onReset={(defaults) => localModules.set(defaults)}
            />
          ) : null}

          <PtiloDetailViewHost
            inspector={props.inspector}
            onOpenLinkedArtwork={props.onOpenLinkedArtwork}
            moduleOrder={props.moduleOrder}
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
