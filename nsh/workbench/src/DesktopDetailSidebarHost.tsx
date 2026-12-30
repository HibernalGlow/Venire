import { cleanup, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../../packages/venire-ui/src/components/detail";
import { detailHexAlpha } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  PtiloFloatingDragHeader,
  PtiloSidebarModeSwitcher,
  PtiloSidebarResizeHandle,
  clampFloatingPosition,
  clampSidebarWidth,
  computeSidebarLayoutMetrics,
  resolveSidebarModePolicy,
  type FloatingPoint,
  type PtiloDetailSidebarMode,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  PtiloDetailModuleOrderCustomizer,
  PtiloDetailSidebarTabStrip,
  closeDetailTab,
  deserializeDetailSidebarOrderConfig,
  openOrActivateDetailTab,
  type PtiloDetailModuleEntry,
  type PtiloDetailSidebarTab,
  type PtiloDetailTabStyle,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import {
  computeResponsiveMediaLayout,
  describeResponsiveMediaLayout,
} from "../../packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { LivePtiloArtwork } from "./ptiloBackend";
import { fetchArtworkDetail } from "./ptiloBackend";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { PtiloReaderHost } from "./PtiloReaderHost";
import { ReaderSeriesOverlay } from "./ReaderSeriesOverlay";
import { artworkReaderLaunch, type ReaderLaunch } from "./ptilo/readerLaunch";

export interface PtiloDetailViewHostProps {
  artwork: () => LivePtiloArtwork | null;
  detailData: () => PtiloArtworkDetailData | null;
  activePage: () => number;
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
  const openReader = async (index?: number) => {
    const art = props.artwork();
    const data = props.detailData();
    if (!art || !data || launch()) return;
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
            onOpenSeries={() => series.set(data.seriesId ?? art.seriesId ?? null)}
            sessionError={() => unavailable() === art.id ? tr("detail.original_unavailable") : null}
            onRetrySession={() => void openReader(requested)}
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

export type DesktopSidebarPresentationState =
  | "hidden"
  | "collapsedEdgePill"
  | "expandedPanel";

/** Narrow docked threshold below which the header switches mode pills to compact icon-only. */
export const DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH = 460;

/** Resolves whether the desktop detail sidebar renders expanded, collapsed edge pill, or hidden. */
export function resolveDesktopSidebarPresentationState(params: {
  readonly hasArtwork: boolean;
  readonly isFloating: boolean;
  readonly expanded: boolean;
}): DesktopSidebarPresentationState {
  if (!params.hasArtwork) return "hidden";
  if (params.isFloating) {
    return params.expanded ? "expandedPanel" : "hidden";
  }
  return params.expanded ? "expandedPanel" : "collapsedEdgePill";
}

/** Resolves header density so `模块排序` and `关闭` never clip at 34% docked width. */
export function resolveDesktopSidebarHeaderDensity(panelWidth: number): {
  readonly iconOnlyModeSwitcher: boolean;
} {
  return {
    iconOnlyModeSwitcher: !Number.isFinite(panelWidth) || panelWidth < DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH,
  };
}

/** Resolves active docked sidebar width, honoring manual drag width without orientation snapback. */
export function resolveDesktopSidebarActiveWidth(params: {
  readonly userResized: boolean;
  readonly requestedWidth: number;
  readonly recommendedWidth: number;
  readonly viewportWidth: number;
}): number {
  const raw = params.userResized ? params.requestedWidth : params.recommendedWidth;
  return clampSidebarWidth(raw, params.viewportWidth);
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
      userResized: userResized(),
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
    if (snap) {
      props.onChangeMode(snap);
    }
  };

  const renderPanelContent = () => {
    const currentTabs = syncArtworkTab();
    const layoutInfo = mediaLayout();
    const mode = effectiveMode();
    const m = metrics();
    const docked = mode === "dockedLeft" || mode === "dockedRight";
    const dark = props.isDark();
    const modeA11yLabel =
      mode === "dockedRight"
        ? "桌面详情右侧停靠栏"
        : mode === "dockedLeft"
          ? "桌面详情左侧停靠栏"
          : mode === "floatingCenter"
            ? "桌面详情居中悬浮窗"
            : "桌面详情自由悬浮窗";

    return (
      <View
        testID={`desktop_detail_sidebar_${mode}`}
        accessibilityLabel={modeA11yLabel}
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
          backgroundColor: c().surface,
          borderRadius: mode === "floatingCenter" ? 28 : mode === "fullFloating" ? 24 : 0,
          borderLeftWidth: mode === "dockedRight" ? 1 : 0,
          borderRightWidth: mode === "dockedLeft" ? 1 : 0,
          borderWidth: isFloating() ? 1 : undefined,
          borderColor: detailHexAlpha(c().outlineVariant, dark ? 0.5 : 0.42),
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
            <View
              testID="desktop_detail_docked_header"
              accessibilityLabel="桌面详情侧栏顶栏"
              class="flex-row flex-wrap items-center justify-between px-[10px] py-[6px] shrink-0 overflow-hidden"
              style={{
                width: "100%",
                minWidth: 0,
                backgroundColor: c().surfaceContainerLow,
                borderBottomWidth: 1,
                borderBottomColor: detailHexAlpha(c().outlineVariant, dark ? 0.48 : 0.36),
                columnGap: 6,
                rowGap: 4,
              }}
            >
              <View style={{ flexShrink: 1, minWidth: 0, maxWidth: "100%" }}>
                <PtiloSidebarModeSwitcher
                  mode={mode}
                  expanded={props.expanded()}
                  compact={true}
                  iconOnly={resolveDesktopSidebarHeaderDensity(m.width).iconOnlyModeSwitcher}
                  onChangeMode={props.onChangeMode}
                  onToggleExpanded={props.onToggleExpanded}
                />
              </View>
              <View
                class="flex-row flex-wrap items-center"
                style={{
                  columnGap: 4,
                  rowGap: 4,
                  flexShrink: 0,
                  maxWidth: "100%",
                  justifyContent: "flex-end",
                  marginLeft: "auto",
                }}
              >
                <View
                  accessibilityState={{
                    expanded: orderEditorOpen(),
                    selected: orderEditorOpen(),
                  }}
                  style={{ flexShrink: 0 }}
                >
                  <Button
                    testID="desktop_detail_module_order_toggle"
                    variant={orderEditorOpen() ? "filled" : "tonal"}
                    size="extraSmall"
                    accessibilityLabel={
                      orderEditorOpen() ? "完成模块排序并收起面板" : "打开模块排序面板"
                    }
                    label={orderEditorOpen() ? "完成排序" : "模块排序"}
                    onPress={() => orderEditorOpen.update((v) => !v)}
                  />
                </View>
                <View accessibilityState={{ expanded: true }} style={{ flexShrink: 0 }}>
                  <Button
                    testID="desktop_detail_sidebar_close"
                    variant="text"
                    size="extraSmall"
                    accessibilityLabel="关闭详情侧栏"
                    label="关闭"
                    onPress={props.onClose}
                  />
                </View>
              </View>
            </View>
          )}

          {currentTabs.length > 0 ? (
            <View
              class="shrink-0"
              style={{
                paddingHorizontal: 8,
                paddingTop: 6,
                paddingBottom: 4,
                backgroundColor: c().surfaceContainerLow,
                borderBottomWidth: 1,
                borderBottomColor: detailHexAlpha(c().outlineVariant, dark ? 0.34 : 0.26),
              }}
            >
              <PtiloDetailSidebarTabStrip
                tabs={currentTabs}
                activeTabId={activeTabId()}
                tabStyle={tabStyle()}
                showNewButton={false}
                showCloseAll={currentTabs.length > 1}
                onSelectTab={handleSelectTab}
                onCloseTab={handleCloseTab}
                onCloseAllTabs={() => {
                  tabs.set([]);
                  activeTabId.set(null);
                  props.onClose();
                }}
              />
            </View>
          ) : null}

          <View
            testID="desktop_detail_responsive_badge_row"
            class="flex-row items-center justify-between px-[10px] py-[4px] shrink-0 overflow-hidden"
            style={{
              minWidth: 0,
              columnGap: 8,
              backgroundColor: dark ? c().surfaceContainerLowest : c().surfaceContainer,
              borderBottomWidth: 1,
              borderBottomColor: detailHexAlpha(c().outlineVariant, dark ? 0.34 : 0.24),
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                minWidth: 0,
                fontSize: 10.5,
                fontWeight: "500",
                color: c().onSurfaceVariant,
              }}
            >
              {describeResponsiveMediaLayout(layoutInfo)}
            </Text>
            <View
              role="button"
              testID="desktop_detail_tab_style_cycle"
              accessibilityLabel={`切换标签栏显示样式，当前为 ${tabStyle()}`}
              accessibilityState={{ selected: tabStyle() !== "standard" }}
              onPress={() => {
                const order: readonly PtiloDetailTabStyle[] = [
                  "standard",
                  "compact",
                  "coverOnly",
                  "labelOnly",
                ];
                const idx = order.indexOf(tabStyle());
                tabStyle.set(order[(idx + 1) % order.length]);
              }}
              class="px-[6px] py-[2px] rounded-full"
              style={{
                flexShrink: 0,
                backgroundColor: c().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: detailHexAlpha(c().outline, dark ? 0.42 : 0.3),
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "600", color: c().onSurface }}>
                {`标签:${tabStyle()}`}
              </Text>
            </View>
          </View>

          {orderEditorOpen() ? (
            <View
              class="p-[10px] shrink-0"
              style={{
                backgroundColor: c().surface,
                borderBottomWidth: 1,
                borderBottomColor: detailHexAlpha(c().outlineVariant, dark ? 0.34 : 0.24),
              }}
            >
              <PtiloDetailModuleOrderCustomizer
                modules={localModules()}
                onChange={(next, json) => {
                  localModules.set(next);
                  props.onSaveModuleOrderJson?.(json, next);
                }}
                onReset={() => {
                  const defaults = [...DEFAULT_DETAIL_SIDEBAR_MODULES];
                  localModules.set(defaults);
                }}
              />
            </View>
          ) : null}

          <PtiloDetailViewHost
            artwork={props.artwork}
            detailData={props.detailData}
            activePage={props.activePage}
            bookmarkedIds={props.bookmarkedIds}
            followedArtists={props.followedArtists}
            keptIds={props.keptIds}
            selectedTags={props.selectedTags}
            isDark={props.isDark}
            wideLayout={() => mode === "floatingCenter"}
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

  const renderCollapsedEdgePill = () => {
    const mode = effectiveMode();
    const isLeft = mode === "dockedLeft";
    const dark = props.isDark();
    return (
      <View
        testID="desktop_detail_sidebar_collapsed_edge_pill"
        accessibilityState={{ expanded: false }}
        style={{
          position: "absolute",
          top: "50%",
          left: isLeft ? 8 : undefined,
          right: isLeft ? undefined : 8,
          zIndex: 44,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: detailHexAlpha(c().outlineVariant, dark ? 0.48 : 0.36),
          backgroundColor: c().surfaceContainerHigh,
        }}
      >
        <Button
          testID="desktop_detail_sidebar_expand_btn"
          variant="tonal"
          size="small"
          accessibilityLabel={isLeft ? "展开左侧详情停靠栏" : "展开右侧详情停靠栏"}
          label={isLeft ? "展开 ›" : "‹ 展开"}
          onPress={props.onToggleExpanded}
        />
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
            backgroundColor: detailHexAlpha(
              c().surfaceContainerLowest,
              metrics().scrimOpacity,
            ),
            zIndex: 45,
          }}
        >
          {renderPanelContent()}
        </View>
      ) : presentationState() === "expandedPanel" ? (
        renderPanelContent()
      ) : (
        renderCollapsedEdgePill()
      )}
    </>
  );
}
