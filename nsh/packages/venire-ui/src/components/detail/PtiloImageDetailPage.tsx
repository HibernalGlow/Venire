import { SystemMaterial } from "../chrome/system_material";
/**
 * `PtiloImageDetailPage` — Dual-platform responsive Bento Image Detail Page.
 *
 * - Extracts interactive customization panel into `PtiloDetailInspectorPanel.tsx`.
 * - Extracts Bento module cards (`identity`/`tags`/`comments`/`stats`) & comments list
 *   into `PtiloDetailMediaModules.tsx` (R43 split).
 * - Extracts toolbar, error banner, mobile inspector card, sidebar drawer content,
 *   action specs & props contract into `PtiloImageDetailPageParts.tsx` (V29-R176 split).
 * - Desktop (`wideLayout === true`): mounts `VenireNonModalSideDrawer` Inspector.
 * - Mobile (`wideLayout !== true`): mounts `VenireControlDial` + inline expandable card.
 */

import { cleanup, computed, Image, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha } from "./detail_tokens";
import { RossiDetailSettings } from "./RossiDetailSettings";
import { ROSSI_DETAIL_DEFAULTS } from "./rossi_detail_layout";
import { tr } from "../../i18n/nsh_i18n";
import { PtiloDetailSpatialLayout } from "./PtiloDetailSpatialLayout";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../expressive/expressive_theme";
import { VenireControlDial } from "../expressive/VenireControlDial";
import {
  computeVenireSideDrawerWidth,
  VenireNonModalSideDrawer,
} from "../expressive/VenireNonModalSideDrawer";
import {
  clampPtiloDetailPageIndex,
  clampPtiloDetailSideDrawerWidth,
  clampPtiloDetailZoom,
  PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION,
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME,
  PTILO_DETAIL_DESKTOP_LAYOUT_MODES,
  PTILO_DETAIL_MOBILE_LAYOUT_MODES,
  PTILO_DETAIL_ZOOM_BOUNDS,
  resolvePtiloDetailDoubleTapZoom,
  resolvePtiloDetailToolbarOverflow,
  resolvePtiloDetailZone,
  shouldAutoCollapsePtiloDetailDrawer,
  type PtiloDetailCustomizerConfig,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailDialActionId,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
  type PtiloDetailToolbarActionId,
} from "./detail_customizer_contract";
import { PtiloDetailInspectorPanel } from "./PtiloDetailInspectorPanel";
import { PtiloComicChaptersModule } from "./PtiloComicChaptersModule";
import {
  PtiloDetailCommentsList,
  PtiloDetailMediaStage,
  PtiloDetailModuleCard,
} from "./PtiloDetailMediaModules";
import { VenireDetailCollapsePill } from "./VenireDetailBentoSurface";
import {
  createVenireHoverRevealState,
  VenireHoverBackPill,
  VenireHoverRevealOverlay,
} from "./VenireHoverChrome";
import { detailSchemeFromExpressiveColors } from "./detail_tokens";
import { createDetailGestures, restingAxes } from "./detail_gestures";
import {
  PtiloDetailSidebarModes,
  type PtiloDetailSidebarMode,
} from "./PtiloDetailSidebarModes";
import {
  PTILO_DETAIL_DIAL_ACTION_SPECS,
  PtiloDetailMobileInspectorCard,
  PtiloDetailQuickStripToolbar,
  PtiloDetailSessionErrorBanner,
  PtiloDetailSidebarDrawerContent,
  PtiloDetailToolbar,
  sideDrawerVariantLabel,
  type PtiloImageDetailPageProps,
} from "./PtiloImageDetailPageParts";

export {
  PTILO_DETAIL_DIAL_ACTION_SPECS,
  PtiloDetailMobileInspectorCard,
  PtiloDetailQuickStripToolbar,
  PtiloDetailSessionErrorBanner,
  PtiloDetailSidebarDrawerContent,
  PtiloDetailToolbar,
  sideDrawerVariantLabel,
  type PtiloDetailMobileInspectorCardProps,
  type PtiloDetailQuickStripToolbarProps,
  type PtiloDetailSessionErrorBannerProps,
  type PtiloDetailSidebarDrawerContentProps,
  type PtiloDetailToolbarProps,
  type PtiloImageDetailPageProps,
} from "./PtiloImageDetailPageParts";

function PtiloImageDetailPageBody(props: PtiloImageDetailPageProps) {
  const material = SystemMaterial();
  const { artwork } = props;
  const source = artwork.breezePluginId;
  const layout = computed(() => source && props.rossiLayouts ? props.rossiLayouts.read(source) : ROSSI_DETAIL_DEFAULTS);
  const draftPercent = signal<number | undefined>(undefined);
  const percent = () => draftPercent() ?? layout().previewPercent;
  const tagsFirst = computed(() => layout().tagsFirst);
  const generalSettings = signal(false);
  const chapterSelection = signal(false);
  const downloadAction = artwork.chapters?.length && props.onBatchDownloadChapters
    ? () => chapterSelection.update(open => !open)
    : props.onDownload;
  const theme = useVenireExpressiveTheme();
  const mode = () => (props.themeMode ? props.themeMode() : theme().mode);
  const scheme = () =>
    detailSchemeFromExpressiveColors(theme().colors, props.isDark(), props.amoledBlack ?? theme().amoledBlack);

  const internalConfig = signal<PtiloDetailCustomizerConfig>(
    normalizePtiloDetailCustomizerConfig(
      props.moduleOrder
        ? {
            ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
            globalZone: {
              ...PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone,
              moduleOrder: props.moduleOrder as readonly PtiloDetailModuleId[],
            },
          }
        : PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
    ),
  );

  const drawerOpen = signal(false);
  const drawerPanel = signal<"customize" | "comments">("customize");
  const mobilePanel = signal<"none" | "customize" | "comments">("none");
  const dialExpanded = signal(false);
  const localZoom = signal<number>(PTILO_DETAIL_ZOOM_BOUNDS.default);
  const localRotation = signal<number>(0);
  const localSidebarMode = signal<PtiloDetailSidebarMode>("dockedRight");
  const localSidebarExpanded = signal<boolean>(false);
  const effectiveZoom = () => clampPtiloDetailZoom(props.zoom ? props.zoom() : localZoom());
  const effectiveRotation = () => (props.rotationDeg ? props.rotationDeg() : localRotation());
  const effectiveSidebarMode = () => (props.sidebarMode ? props.sidebarMode() : localSidebarMode());
  const effectiveSidebarExpanded = () =>
    props.sidebarExpanded ? props.sidebarExpanded() : localSidebarExpanded();

  const handleZoomChange = (next: number) => {
    const clamped = clampPtiloDetailZoom(next);
    localZoom.set(clamped);
    props.onZoomChange?.(clamped);
  };
  const handleRotateStep = (nextDeg: number) => {
    localRotation.set(nextDeg);
    props.onRotationChange?.(nextDeg);
  };
  const toggleDoubleTapZoom = () => {
    handleZoomChange(resolvePtiloDetailDoubleTapZoom(effectiveZoom()));
  };

  const currentConfig = computed((): PtiloDetailCustomizerConfig =>
    props.customizerConfig
      ? normalizePtiloDetailCustomizerConfig(props.customizerConfig())
      : internalConfig());

  const updateConfig = (next: PtiloDetailCustomizerConfig) => {
    const normalized = normalizePtiloDetailCustomizerConfig(next);
    if (props.onCustomizerChange) {
      props.onCustomizerChange(normalized);
    } else {
      internalConfig.set(normalized);
    }
  };

  const activeZone = computed(() =>
    resolvePtiloDetailZone(currentConfig(), props.contextId ?? "other"));
  const hasTabs = () => !!props.tabsSlot && (props.tabsCount?.() ?? 0) > 1;
  const visibleModuleOrder = computed((): readonly PtiloDetailModuleId[] => {
    const zone = activeZone();
    return zone.moduleOrder.filter(id => (id !== "tabs" || (zone.tabsMode === "module" && hasTabs())) && !(source && id === "tags") && !zone.hiddenModules.includes(id));
  });

  const safePageIndex = () => clampPtiloDetailPageIndex(props.activePage(), artwork.pageCount);

  const projection = signal({ axes: restingAxes, settle: false });
  const axes = () => projection().axes;
  const expanded = computed(() => Math.max(axes().x, axes().y, axes().flip) > 0.001);
  const interaction = computed(() => currentConfig().imageInteraction ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION);
  const changeWork = (step: number) => {
    const next = (props.artworkIndex?.() ?? 0) + step;
    if (next >= 0 && next < (props.artworkCount ?? 1)) props.onStepArtwork?.(next);
  };
  const gestures = createDetailGestures(props.gestureBridge, {
    multi: artwork.pageCount > 1,
    wheelPages: () => interaction()?.wheelHorizontalScroll ?? false,
    swipeWorks: () => Boolean(props.onStepArtwork && (props.artworkCount ?? 1) > 1 &&
      (props.swipeSwitchArtwork?.() ?? interaction()?.swipeSwitchArtwork)),
    openReader: props.onOpenReader ? () => props.onOpenReader?.(safePageIndex()) : undefined,
    changeWork,
    changePage: step => {
      const next = safePageIndex() + step;
      if (next >= 0 && next < artwork.pageCount) props.onSelectPage(next);
    },
    render: (axes, settle) => {
      const previous = projection().axes.y;
      projection.set({ axes, settle });
      if (previous !== axes.y) props.onDetailScroll?.(previous, axes.y, 1, true);
    },
  });
  cleanup(gestures.dispose);
  const canvas = gestures.bindings("canvas");

  const drawerWidth = () => {
    const sd = currentConfig().sideDrawer;
    const clamped = clampPtiloDetailSideDrawerWidth(sd.width, sd.maxContainerWidth);
    return computeVenireSideDrawerWidth(sd.variant, clamped, sd.maxContainerWidth);
  };

  const toolbarReflow = () =>
    resolvePtiloDetailToolbarOverflow(
      activeZone().toolbarActions,
      props.wideLayout ? currentConfig().sideDrawer.maxContainerWidth : 390,
      props.wideLayout === true,
    );

  const setDesktopMode = (desktopMode: PtiloDetailDesktopLayoutMode) => {
    const cur = currentConfig();
    updateConfig({ ...cur, layout: { ...cur.layout, desktopMode } });
  };
  const setMobileMode = (mobileMode: PtiloDetailMobileLayoutMode) => {
    const cur = currentConfig();
    updateConfig({ ...cur, layout: { ...cur.layout, mobileMode } });
  };
  const cycleLayoutMode = () => {
    if (props.wideLayout) {
      const modes = PTILO_DETAIL_DESKTOP_LAYOUT_MODES;
      setDesktopMode(modes[(modes.indexOf(currentConfig().layout.desktopMode) + 1) % modes.length]);
    } else {
      const modes = PTILO_DETAIL_MOBILE_LAYOUT_MODES;
      setMobileMode(modes[(modes.indexOf(currentConfig().layout.mobileMode) + 1) % modes.length]);
    }
  };
  const toggleToolbarAction = (id: PtiloDetailToolbarActionId) => {
    const cur = currentConfig();
    const toolbarActions = cur.globalZone.toolbarActions.map((r) =>
      r.id === id ? { ...r, visible: !r.visible } : r,
    );
    updateConfig({ ...cur, globalZone: { ...cur.globalZone, toolbarActions } });
  };
  const moveToolbarAction = (id: PtiloDetailToolbarActionId, delta: -1 | 1) => {
    const cur = currentConfig();
    const list = [...cur.globalZone.toolbarActions];
    const idx = list.findIndex((r) => r.id === id);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return;
    [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
    updateConfig({ ...cur, globalZone: { ...cur.globalZone, toolbarActions: list } });
  };
  const toggleModuleHidden = (id: PtiloDetailModuleId) => {
    const cur = currentConfig();
    const hidden = new Set(cur.globalZone.hiddenModules);
    if (hidden.has(id)) hidden.delete(id);
    else hidden.add(id);
    updateConfig({ ...cur, globalZone: { ...cur.globalZone, hiddenModules: [...hidden] } });
  };
  const moveModule = (id: PtiloDetailModuleId, delta: -1 | 1) => {
    const cur = currentConfig();
    const order = [...cur.globalZone.moduleOrder];
    const idx = order.indexOf(id);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= order.length) return;
    [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
    updateConfig({ ...cur, globalZone: { ...cur.globalZone, moduleOrder: order } });
  };

  const handleBackClose = () => {
    if (props.wideLayout && drawerOpen()) return drawerOpen.set(false);
    if (!props.wideLayout && mobilePanel() !== "none") return mobilePanel.set("none");
    if (!props.wideLayout && dialExpanded()) return dialExpanded.set(false);
    if (expanded()) return gestures.collapse();
    if (props.onBackPress?.()) return;
    props.onDismiss?.();
    props.onCancel?.();
    props.onClose();
  };

  const openInspector = (panel: "customize" | "comments") => {
    if (props.wideLayout) {
      if (drawerOpen() && drawerPanel() === panel) drawerOpen.set(false);
      else {
        drawerPanel.set(panel);
        drawerOpen.set(true);
      }
    } else {
      mobilePanel.set(mobilePanel() === panel ? "none" : panel);
    }
  };

  const dialActions = () => PTILO_DETAIL_DIAL_ACTION_SPECS.filter(({ id }) => {
    switch (id) {
      case "download": return !!downloadAction;
      case "keep": return !!props.onToggleKeep;
      case "watchLater": return !!props.onToggleWatchLater;
      case "translate": return !!props.onToggleTranslate;
      case "reader": return !!props.onOpenReader;
      case "openExternal": return !!props.onOpenInBrowser;
      case "share": return !!props.onOpenPixivArtist;
      default: return true;
    }
  });

  const handleDialAction = (id: PtiloDetailDialActionId) => {
    switch (id) {
      case "bookmark": return props.onToggleBookmark();
      case "follow": return props.onToggleFollow();
      case "download": return downloadAction?.();
      case "keep": return props.onToggleKeep?.();
      case "watchLater": return props.onToggleWatchLater?.();
      case "translate": return props.onToggleTranslate?.();
      case "reader": return props.onOpenReader?.(safePageIndex());
      case "comments": return openInspector("comments");
      case "customize": return openInspector("customize");
      case "toggleLayout": {
        const modes = PTILO_DETAIL_MOBILE_LAYOUT_MODES;
        return setMobileMode(modes[(modes.indexOf(currentConfig().layout.mobileMode) + 1) % modes.length]);
      }
      case "openExternal": return props.onOpenInBrowser?.();
      case "share": return props.onOpenPixivArtist?.();
    }
  };

  const mediaStage = (height: () => number) => (
    <PtiloDetailMediaStage
      artwork={props.translation?.displayed() ?? props.artwork}
      danmakuEnabled={() => interaction().danmakuEnabled}
      commentsFloors={props.commentsFloors}
      activePage={props.activePage}
      safePageIndex={safePageIndex}
      mediaHeight={height()}
      onImageWheel={canvas.onWheel}
      imageAt={props.imageAt}
      imageFailed={props.imageFailed}
      retryImage={props.retryImage}
      isDark={props.isDark}
      themeMode={mode}
      scheme={scheme}
      wideLayout={props.wideLayout === true}
      desktopMode={() => currentConfig().layout.desktopMode}
      mobileMode={() => currentConfig().layout.mobileMode}
      zoom={effectiveZoom}
      rotationDeg={effectiveRotation}
      imageLoadFrame={() => currentConfig().imageLoadFrame ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME}
      carouselSwipeConfig={() => ({
        distancePaging: interaction().carouselDistancePaging,
        distanceThresholdPercent: interaction().carouselDistanceThresholdPercent,
      })}
      coverLoadError={props.coverLoadError}
      onRetryCover={props.onRetryCover}
      onSelectPage={props.onSelectPage}
      onPreloadPageIndices={props.onPreloadPageIndices}
      onDoubleTapZoom={toggleDoubleTapZoom}
      onOpenReader={props.onOpenReader}
      resolveUgoira={props.resolveUgoira}
      onZoomChange={handleZoomChange}
      onRotateStep={handleRotateStep}
    />
  );

  const renderCommentsList = () => (
    <PtiloDetailCommentsList
      artwork={props.translation?.displayed() ?? artwork}
      scheme={scheme}
      isCommentsLoading={props.isCommentsLoading}
      commentsError={props.commentsError}
      onRetryComments={props.onRetryComments}
      commentsFloors={props.commentsFloors}
      localComments={props.localComments}
      hasMoreComments={props.hasMoreComments}
      isLoadingMoreComments={props.isLoadingMoreComments}
      isSendingComment={props.isSendingComment}
      onSendComment={props.onSendComment}
      onToggleCommentLike={props.onToggleCommentLike}
      onLoadCommentReplies={props.onLoadCommentReplies}
      onLoadMoreComments={props.onLoadMoreComments}
      onOpenCommentUser={props.onOpenCommentUser}
      onBackFromComments={() => {
        if (props.wideLayout) drawerOpen.set(false);
        else mobilePanel.set("none");
      }}
    />
  );

  const renderGeneralPanel = () => (
    <PtiloDetailInspectorPanel
      editZone={props.editZone}
      config={currentConfig}
      scheme={scheme}
      wideLayout={props.wideLayout === true}
      drawerWidth={drawerWidth}
      activeContextId={props.contextId}
      sidebarMode={effectiveSidebarMode}
      onSidebarModeChange={props.onSidebarModeChange}
      swipeSwitchArtwork={props.swipeSwitchArtwork}
      onToggleSwipeSwitchArtwork={props.onToggleSwipeSwitchArtwork}
      keepPlaceholderWhenCollapsed={props.keepPlaceholderWhenCollapsed}
      onToggleKeepPlaceholder={props.onToggleKeepPlaceholder}
      onUpdateConfig={updateConfig}
      onSetDesktopMode={setDesktopMode}
      onSetMobileMode={setMobileMode}
      onMoveToolbarAction={moveToolbarAction}
      onToggleToolbarAction={toggleToolbarAction}
      onMoveModule={moveModule}
      onToggleModuleHidden={toggleModuleHidden}
      onPersistModuleOrder={props.onPersistModuleOrder}
      onClose={() => (props.wideLayout ? drawerOpen.set(false) : mobilePanel.set("none"))}
    />
  );

  const renderInspectorPanel = () => source && props.rossiLayouts ? (
    <View class="gap-3">
      <RossiDetailSettings layouts={props.rossiLayouts} pluginId={source} source={artwork.sourceLabel || source}
        scheme={scheme} detached={!!props.detached} preview={draftPercent.set} percent={percent} />
      <Button testID="rossi-general-settings" variant="tonal" size="small" label={tr("rossi.layout_general")}
        accessibilityState={{expanded: generalSettings()}} onPress={() => generalSettings.update(v => !v)} />
      {generalSettings() ? renderGeneralPanel() : null}
    </View>
  ) : renderGeneralPanel();

  const renderCard = (moduleId: PtiloDetailModuleId, showHeader?: () => boolean) => (
        <PtiloDetailModuleCard
          moduleId={moduleId} showHeader={showHeader} translation={props.translation} groupTags={interaction().tagsGroupByCategory}
          artwork={artwork}
          isDark={props.isDark}
          themeMode={mode}
          scheme={scheme}
          isBookmarked={props.isBookmarked}
          isFollowed={props.isFollowed}
          isKept={props.isKept}
          isWatchLater={props.isWatchLater}
          isTranslated={props.isTranslated}
          selectedTags={props.selectedTags}
          favoriteTags={props.favoriteTags}
          mutedTags={props.mutedTags}
          heartBounceProgress={props.heartBounceProgress}
          isCommentsLoading={props.isCommentsLoading}
          commentsError={props.commentsError}
          onRetryComments={props.onRetryComments}
          commentsFloors={props.commentsFloors}
          localComments={props.localComments}
          hasMoreComments={props.hasMoreComments}
          isLoadingMoreComments={props.isLoadingMoreComments}
          isSendingComment={props.isSendingComment}
          onSendComment={props.onSendComment}
          onToggleCommentLike={props.onToggleCommentLike}
          onLoadCommentReplies={props.onLoadCommentReplies}
          onLoadMoreComments={props.onLoadMoreComments}
          onOpenCommentUser={props.onOpenCommentUser}
          artistWorksError={props.artistWorksError}
          relatedWorksError={props.relatedWorksError}
          onRetryArtistWorks={props.onRetryArtistWorks}
          onRetryRelatedWorks={props.onRetryRelatedWorks}
          onOpenArtwork={props.onOpenArtwork}
          onToggleBookmark={props.onToggleBookmark}
          onToggleFollow={props.onToggleFollow}
          onToggleKeep={props.onToggleKeep}
          onToggleWatchLater={props.onToggleWatchLater}
          onOpenSeries={props.onOpenSeries}
          onPopDetail={props.onPopDetail}
          onOpenBubbleArtist={props.onOpenBubbleArtist}
          onOpenPixivArtist={props.onOpenPixivArtist}
          onOpenInBrowser={props.onOpenInBrowser}
          onToggleTranslate={props.onToggleTranslate}
          onToggleTag={props.onToggleTag}
          onInspectTagMeaning={props.onInspectTagMeaning}
          onToggleFavoriteTag={props.onToggleFavoriteTag}
          onToggleMuteTag={props.onToggleMuteTag}
          onSearchTagFromMenu={props.onSearchTagFromMenu}
          buildTagCopyUrl={props.buildTagCopyUrl}
          customTagMenuItems={props.customTagMenuItems}
          extraTagMenuItems={props.extraTagMenuItems}
          onCopyTag={props.onCopyTag}
          onBatchSearchTags={props.onBatchSearchTags}
          onBatchFavoriteTags={props.onBatchFavoriteTags}
          onBatchMuteTags={props.onBatchMuteTags}
          onArtworkDrag={activeZone().showDragOut ? props.onArtworkDrag : undefined}
          onDownload={downloadAction}
          downloadState={props.downloadState} downloadFeedback={props.downloadFeedback}
          onOpenReader={props.onOpenReader}
          planTagLayout={props.planTagLayout} tagProjection={props.tagProjection} reactionController={props.reactionController}
          onOpenCommentsInspector={() => openInspector("comments")}
          tabsSlot={activeZone().tabsMode === "module" && props.tabsSlot
            ? () => props.tabsSlot?.(contentWheelForward)
            : undefined}
          tabsCount={props.tabsCount}
        />
  );
  const header = () => (
    <>
      {props.sessionError?.() ? (
        <PtiloDetailSessionErrorBanner error={props.sessionError()!} scheme={scheme} onRetry={props.onRetrySession} />
      ) : null}
      {!props.wideLayout && mobilePanel() !== "none" ? (
        <PtiloDetailMobileInspectorCard panel={mobilePanel() === "comments" ? "comments" : "customize"} scheme={scheme}
          onClose={() => mobilePanel.set("none")}
          content={mobilePanel() === "customize" ? renderInspectorPanel() : renderCommentsList()} />
      ) : null}
      {source && artwork.tags.length && tagsFirst() ? renderCard("tags") : null}
      {artwork.chapters && artwork.chapters.length > 0 ? (
        <PtiloComicChaptersModule
          compact={!!source}
          selection={chapterSelection}
          chapters={artwork.chapters}
          lastReadChapterId={artwork.lastReadChapterId}
          lastReadPageIndex={artwork.lastReadPageIndex}
          readChapterIds={artwork.readChapterIds}
          downloadedChapterIds={artwork.downloadedChapterIds}
          onOpenChapter={(ch, pageIndex) => {
            if (props.onOpenComicChapter) props.onOpenComicChapter(ch, pageIndex);
            else props.onOpenReader?.(pageIndex ?? 0);
          }}
          onBatchDownload={props.onBatchDownloadChapters}
          onBatchMarkRead={props.onBatchMarkChaptersRead}
        />
      ) : null}
      {source && artwork.tags.length && !tagsFirst() ? renderCard("tags") : null}
    </>
  );
  const commentsCount = props.commentsFloors
    ? props.commentsFloors().length
    : (artwork.comments?.length ?? 0);

  const isCustomizeActive = () =>
    props.wideLayout ? drawerOpen() && drawerPanel() === "customize" : mobilePanel() === "customize";
  const isCommentsActive = () =>
    props.wideLayout ? drawerOpen() && drawerPanel() === "comments" : mobilePanel() === "comments";

  const hoverBackReveal = createVenireHoverRevealState();
  const stripWheelForward = gestures.bindings("strip").onWheel;
  const contentWheelForward = gestures.bindings("content").onWheel;
  const dockCover = () => props.imageAt?.(0) ?? artwork.pageImages?.[0];
  const renderCollapsedDock = () => {
    const s = scheme();
    const cover = dockCover();
    return (
      <View
        testID="ptilo_detail_thumbnail_dock_bar"
        role="button"
        focusable
        accessibilityLabel={tr("detail.restore_image")}
        onPress={gestures.collapse}
        pressedStyle={{ opacity: 0.85 }}
        class="flex-row items-center gap-[10px] px-[8px]"
        style={{
          height: 54,
          borderRadius: 27,
          cursor: "pointer",
          backgroundColor: s.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: detailHexAlpha(s.outlineVariant, 0.42),
        }}
      >
        <View
          testID="ptilo_detail_dock_cover"
          class="items-center justify-center overflow-hidden shrink-0"
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: s.surfaceContainerHighest,
          }}
        >
          {cover ? (
            <Image src={cover} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <Text class="text-[13px] font-bold" style={{ color: s.onSurfaceVariant }}>
              {(artwork.title.trim()[0] ?? "P").toUpperCase()}
            </Text>
          )}
        </View>
        <View class="flex-1 flex-col" style={{ minWidth: 0, gap: 1 }}>
          <Text
            class="text-[12.5px] leading-[16px] font-bold"
            style={{
              color: s.onSurface,
              flexWrap: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {artwork.title}
          </Text>
          <Text
            class="text-[11px] leading-[14px]"
            style={{
              color: s.onSurfaceVariant,
              flexWrap: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {`${artwork.artistName}${artwork.pageCount > 1 ? ` · ${artwork.pageCount}P` : ""} · ${tr("detail.restore_hint")}`}
          </Text>
        </View>
        <View
          class="flex-row items-center gap-[3px] px-[10px] shrink-0"
          style={{
            height: 30,
            borderRadius: 15,
            backgroundColor: s.primaryContainer,
          }}
        >
          <DetailGlyph name="chevronDown" size={14} color={() => s.onPrimaryContainer} />
          <Text class="text-[11.5px] font-bold" style={{ color: s.onPrimaryContainer }}>
            {tr("detail.restore_button")}
          </Text>
        </View>
      </View>
    );
  };

  const mainStage = (
    <View testID="detail-page-root" class="flex-1 relative" style={{backgroundColor: material.detail(scheme().surface)}}
      onContextMenu={handleBackClose}
      onMouseMove={props.wideLayout ? hoverBackReveal.onHostMouseMove : undefined}
      onMouseLeave={props.wideLayout ? hoverBackReveal.onHostMouseLeave : undefined}
      focusable onKeyDown={e => {
        if (e.isComposing || e.repeat || e.modifiers.control || e.modifiers.platform) return;
        if (e.key === "Escape") handleBackClose();
        else if (source && isCustomizeActive()) return;
        else if (e.key === "ArrowDown" || e.key === "ArrowUp") gestures.fold(e.key === "ArrowDown");
        else if (artwork.pageCount <= 1 && e.key === "ArrowLeft") changeWork(-1);
        else if (artwork.pageCount <= 1 && e.key === "ArrowRight") changeWork(1);
      }}>
      <PtiloDetailSpatialLayout comic={!!source} moduleFrame={source ? undefined : () => activeZone().moduleFrame ?? 0}
        onDetailScroll={props.onDetailScroll}
        gestures={gestures}
        projection={projection}
        collapsedDock={renderCollapsedDock}
        belowImageTabs={activeZone().tabsMode === "belowImage" && hasTabs()
          ? () => props.tabsSlot?.(stripWheelForward)
          : undefined}
        restore={() => (
          <VenireDetailCollapsePill
            label={axes().flip > 0.12 ? tr("detail.restore_image") : tr("detail.collapse")}
            icon="chevronDown"
            elevated={true}
            isDark={props.isDark} themeMode={mode} onPress={gestures.collapse}
          />
        )}
        resolution={artwork.resolution}
        coverAspectRatio={artwork.coverAspectRatio}
        count={artwork.pageCount}
        previewPercent={source ? percent : undefined}
        order={visibleModuleOrder}
        scheme={scheme}
        renderCard={renderCard}
        renderMedia={mediaStage}
        onOpenArtist={props.onOpenBubbleArtist ?? props.onOpenPixivArtist}
        compactSheet={() => !props.wideLayout && currentConfig().layout.mobileMode === "compactSheet"}
        immersive={() => !props.wideLayout && currentConfig().layout.mobileMode === "immersive"}
        swap={() => ["dockedLeft", "floatingLeft"].includes(activeZone().position ?? currentConfig().layout.desktopMode)}
        header={header}
        toolbar={
          props.useQuickStripToolbar ? (
            <PtiloDetailQuickStripToolbar
              zone={activeZone} edit={props.editZone ? change => {
                const ctx = props.contextId ?? "other";
                props.editZone?.(ctx, change);
              } : undefined}
              inlineTabs={hasTabs() ? () => props.tabsSlot?.(stripWheelForward) : undefined}
              danmaku={interaction()?.danmakuEnabled}
              toggleDanmaku={() => updateConfig({...currentConfig(),imageInteraction:{...PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION,...interaction(),danmakuEnabled:!interaction()?.danmakuEnabled}})}
              onToggleArtist={gestures.toggleArtist}
              onToggleExpand={gestures.toggleExpand}
              onPopDetail={props.onPopDetail}
              onDownload={downloadAction} downloadState={props.downloadState}
              scheme={scheme}
              pageCount={artwork.pageCount}
              commentsCount={commentsCount}
              customizeActive={isCustomizeActive()}
              commentsActive={isCommentsActive()}
              sidebarMode={props.sidebarMode}
              sidebarExpanded={props.sidebarExpanded}
              onSidebarModeChange={props.onSidebarModeChange}
              onToggleSidebarExpanded={props.onSidebarExpandedChange ? () => props.onSidebarExpandedChange!(!effectiveSidebarExpanded()) : undefined}
              onToggleModuleOrder={props.onToggleModuleOrder}
              onOpenReader={props.onOpenReader ? () => props.onOpenReader!(safePageIndex()) : undefined}
              onOpenPixivArtist={props.onOpenPixivArtist}
              onOpenInspector={openInspector}
              onCycleLayout={cycleLayoutMode}
              onClose={props.onClose}
            />
          ) : (
            <PtiloDetailToolbar
              onPopDetail={props.onPopDetail}
              onDownload={downloadAction} downloadState={props.downloadState}
              scheme={scheme}
              wideLayout={props.wideLayout === true}
              pageCount={artwork.pageCount}
              resolution={artwork.resolution}
              primaryActions={toolbarReflow().primary}
              customizeActive={isCustomizeActive()}
              onBackClose={handleBackClose}
              onOpenInspector={openInspector}
              onCycleLayout={cycleLayoutMode}
            />
          )
        }
      />
      {props.wideLayout ? (
        <VenireHoverRevealOverlay
          testID="ptilo_detail_centered_hover_back_overlay"
          state={hoverBackReveal}
        >
          <VenireHoverBackPill
            testID="ptilo_detail_canvas_hover_back_btn"
            label={tr("common.back")}
            scheme={scheme}
            onPress={handleBackClose}
          />
        </VenireHoverRevealOverlay>
      ) : null}
      {!props.wideLayout && props.showMobileControlDial === true ? (
        <View
          class="absolute left-[12px] bottom-[16px]"
          accessibilityLabel={props.dialAccessibilityLabel ?? tr("detail.quick_dial_a11y")}
        >
          <VenireControlDial
            testID="detail-mobile-control-dial"
            actions={dialActions()}
            bindings={currentConfig().controlDial}
            isPhone={true}
            expanded={dialExpanded()}
            onExpandedChange={(next) => dialExpanded.set(next)}
            onAction={handleDialAction}
          />
        </View>
      ) : null}
    </View>
  );

  const sidebarDrawerContent = (
    <PtiloDetailSidebarDrawerContent
      activePanel={drawerPanel()}
      commentsCount={commentsCount}
      onSelectPanel={(panel) => drawerPanel.set(panel)}
      content={drawerPanel() === "customize" ? renderInspectorPanel() : renderCommentsList()}
    />
  );

  return (<>
    {props.wideLayout && props.enableSidebarModes ? (
      <PtiloDetailSidebarModes
        mode={effectiveSidebarMode()}
        expanded={effectiveSidebarExpanded() || drawerOpen()}
        availableWidth={props.viewportWidth ?? 1280}
        availableHeight={760}
        sidebarWidth={drawerWidth()}
        keepPlaceholderWhenCollapsed={props.keepPlaceholderWhenCollapsed?.() ?? true}
        background={mainStage}
        sidebar={sidebarDrawerContent}
        onChangeMode={(nextMode) => {
          localSidebarMode.set(nextMode);
          props.onSidebarModeChange?.(nextMode);
        }}
        onChangeExpanded={(nextExp) => {
          localSidebarExpanded.set(nextExp);
          drawerOpen.set(nextExp);
          props.onSidebarExpandedChange?.(nextExp);
        }}
        onChangeSidebarWidth={(w) => {
          const cur = currentConfig();
          updateConfig({ ...cur, sideDrawer: { ...cur.sideDrawer, width: w } });
        }}
      />
    ) : props.wideLayout ? (
      <VenireNonModalSideDrawer
        testID="detail-desktop-inspector-drawer"
        open={drawerOpen() && !shouldAutoCollapsePtiloDetailDrawer(props.viewportWidth ?? 1280, Boolean(props.wideLayout))}
        variant={currentConfig().sideDrawer.variant}
        width={drawerWidth()}
        maxContainerWidth={currentConfig().sideDrawer.maxContainerWidth}
        dismissOnContentTap={currentConfig().sideDrawer.dismissOnContentTap}
        title={drawerPanel() === "customize" ? tr("detail.customize_detail") : tr("detail.full_comments")}
        subtitle={`${sideDrawerVariantLabel(currentConfig().sideDrawer.variant)} · ${drawerWidth()}px`}
        onDismiss={() => drawerOpen.set(false)}
        drawerContent={sidebarDrawerContent}
      >
        {mainStage}
      </VenireNonModalSideDrawer>
    ) : mainStage}
  </>);
}

export function PtiloImageDetailPage(props: PtiloImageDetailPageProps) {
  // Inherit the enclosing VenireExpressiveThemeProvider (live dynamic color / preset)
  // unless a caller explicitly requests an isolated preset, custom seed, or AMOLED override.
  if (
    props.preset === undefined &&
    props.customSeedColor === undefined &&
    props.amoledBlack === undefined
  ) {
    return <PtiloImageDetailPageBody {...props} wideLayout={props.wideLayout} />;
  }

  const resolvedPreset = (): VenirePalettePreset => {
    if (props.preset) return props.preset;
    const mode = props.themeMode
      ? props.themeMode()
      : FREYA_PTILO_DEFAULTS.appearance.themeMode;
    return mode === "energy" ? "energy" : "ptiloSage";
  };

  return (
    <VenireExpressiveThemeProvider
      containerColor={null}
      preset={resolvedPreset()}
      customSeedColor={props.customSeedColor ?? null}
      amoledBlack={props.amoledBlack ?? false}
      appearanceOverride={props.isDark() ? "dark" : "light"}
    >
      <PtiloImageDetailPageBody {...props} wideLayout={props.wideLayout} />
    </VenireExpressiveThemeProvider>
  );
}
