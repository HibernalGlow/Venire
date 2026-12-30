/**
 * `PtiloImageDetailPage` — Dual-platform responsive Bento Image Detail Page.
 *
 * - Extracts interactive customization panel into `PtiloDetailInspectorPanel.tsx`.
 * - Extracts Bento module cards (`identity`/`tags`/`comments`/`stats`) & comments list
 *   into `PtiloDetailMediaModules.tsx` (R43 split, keeping both files <= 650 lines).
 * - Desktop (`wideLayout === true`): mounts `VenireNonModalSideDrawer` Inspector.
 * - Mobile (`wideLayout !== true`): mounts `VenireControlDial` + inline expandable card.
 */

import { Scroll, signal, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  BOOKMARK,
  ARROW_BACK as CHEVRON_LEFT,
  CLOSE,
  APPS as DASHBOARD,
  FAVORITE,
  LAYERS as FOLDER,
  LAYERS,
  LAYERS as LIST,
  PERSON,
  SCHEDULE,
  SETTINGS,
  STAR,
  BOOKMARK as TAG,
  TUNE,
  LAYERS as VIEW_AGENDA,
} from "nsh-m3/icons/rounded";
import {
  FREYA_PTILO_DEFAULTS,
  type DetailModuleId,
} from "../../tokens/freya_defaults";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../expressive/expressive_theme";
import {
  VenireControlDial,
  type VenireControlDialActionSpec,
} from "../expressive/VenireControlDial";
import {
  computeVenireSideDrawerWidth,
  VenireNonModalSideDrawer,
} from "../expressive/VenireNonModalSideDrawer";
import {
  clampPtiloDetailPageIndex,
  clampPtiloDetailSideDrawerWidth,
  clampPtiloDetailZoom,
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_DESKTOP_LAYOUT_MODES,
  PTILO_DETAIL_MOBILE_LAYOUT_MODES,
  PTILO_DETAIL_ZOOM_BOUNDS,
  resolvePtiloDetailDoubleTapZoom,
  resolvePtiloDetailToolbarOverflow,
  shouldAutoCollapsePtiloDetailDrawer,
  resolvePtiloDetailZone,
  type PtiloDetailContextId,
  type PtiloDetailCustomizerConfig,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailDialActionId,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
  type PtiloDetailToolbarActionId,
} from "./detail_customizer_contract";
import {
  detailToolbarLabel,
  PtiloDetailInspectorPanel,
} from "./PtiloDetailInspectorPanel";
import {
  PtiloDetailCommentsList,
  PtiloDetailMediaStage,
  PtiloDetailModuleCard,
} from "./PtiloDetailMediaModules";
import { VenireDetailCollapsePill } from "./VenireDetailBentoSurface";
import {
  detailSchemeFromExpressiveColors,
  type DetailRelatedArtworkItem,
  type PtiloArtworkDetailData,
} from "./detail_tokens";
import {
  PtiloDetailSwipeContainer,
  type PtiloCommentFloorItem,
} from "./PtiloDetailCommentsAndSwipe";
import {
  PtiloDetailSidebarModes,
  type PtiloDetailSidebarMode,
} from "./PtiloDetailSidebarModes";
import type { PtiloDetailModuleEntry } from "./PtiloDetailSidebarTabsAndOrder";

export interface PtiloImageDetailPageProps {
  readonly artwork: PtiloArtworkDetailData;
  readonly activePage: () => number;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly isTranslated?: () => boolean;
  readonly selectedTags?: () => readonly string[];
  readonly heartBounceProgress?: () => number;
  readonly isDark: () => boolean;
  readonly amoledBlack?: boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly moduleOrder?: readonly DetailModuleId[];
  readonly customizerConfig?: () => PtiloDetailCustomizerConfig;
  readonly onCustomizerChange?: (next: PtiloDetailCustomizerConfig) => void;
  readonly contextId?: PtiloDetailContextId;
  readonly wideLayout?: boolean;
  readonly showMobileControlDial?: boolean;
  readonly onSelectPage: (index: number) => void;
  readonly onToggleBookmark: () => void;
  readonly onToggleFollow: () => void;
  readonly onToggleKeep?: () => void;
  readonly onToggleWatchLater?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onToggleTag?: (tagLabel: string) => void;
  readonly onDownload?: () => void;
  readonly onOpenReader?: (index?: number) => void;
  readonly onClose: () => void;
  readonly sessionError?: () => string | null;
  readonly onRetrySession?: () => void;
  readonly isCommentsLoading?: () => boolean;
  readonly commentsError?: () => string | null;
  readonly onRetryComments?: () => void;
  readonly coverLoadError?: () => boolean;
  readonly onRetryCover?: () => void;
  readonly dialAccessibilityLabel?: string;
  readonly zoom?: () => number;
  readonly onZoomChange?: (zoom: number) => void;
  readonly viewportWidth?: number;
  readonly rotationDeg?: () => number;
  readonly onDismiss?: () => void;
  readonly onCancel?: () => void;
  readonly onBackPress?: () => boolean;
  // NSH-67 real wiring extensions (all optional for backwards compatibility)
  readonly favoriteTags?: readonly string[];
  readonly mutedTags?: readonly string[];
  readonly onCopyTag?: (tagText: string) => void;
  readonly onBatchSearchTags?: (query: string) => void;
  readonly onBatchFavoriteTags?: (tags: string[]) => void;
  readonly onBatchMuteTags?: (tags: string[]) => void;
  readonly commentsFloors?: () => readonly PtiloCommentFloorItem[];
  readonly localComments?: () => readonly PtiloCommentFloorItem[];
  readonly hasMoreComments?: () => boolean;
  readonly isLoadingMoreComments?: () => boolean;
  readonly isSendingComment?: () => boolean;
  readonly onSendComment?: (text: string) => void;
  readonly onToggleCommentLike?: (commentId: string, nextLiked: boolean) => void;
  readonly onLoadCommentReplies?: (commentId: string) => void;
  readonly onLoadMoreComments?: () => void;
  readonly onOpenCommentUser?: (userId: number, userName: string) => void;
  readonly artistWorksError?: () => string | null;
  readonly relatedWorksError?: () => string | null;
  readonly onRetryArtistWorks?: () => void;
  readonly onRetryRelatedWorks?: () => void;
  readonly onOpenArtwork?: (item: DetailRelatedArtworkItem) => void;
  readonly onPreloadPageIndices?: (indices: readonly number[]) => void;
  readonly onRotationChange?: (deg: number) => void;
  readonly artworkIndex?: () => number;
  readonly artworkCount?: number;
  readonly onStepArtwork?: (nextIndex: number) => void;
  readonly enableSidebarModes?: boolean;
  readonly sidebarMode?: () => PtiloDetailSidebarMode;
  readonly sidebarExpanded?: () => boolean;
  readonly onSidebarModeChange?: (mode: PtiloDetailSidebarMode) => void;
  readonly onSidebarExpandedChange?: (expanded: boolean) => void;
  readonly onPersistModuleOrder?: (next: PtiloDetailModuleEntry[], serializedJson: string) => void;
}

function sideDrawerVariantLabel(variant: string): string {
  switch (variant) {
    case "standard":
      return "标准";
    case "modal":
      return "模态";
    case "dismissible":
      return "可收起";
    case "floating":
      return "悬浮";
    case "docked":
      return "停靠";
    case "overlay":
      return "浮层";
    default:
      return "侧边抽屉";
  }
}

const DIAL_ACTION_SPECS: readonly VenireControlDialActionSpec<PtiloDetailDialActionId>[] = [
  { id: "bookmark", label: "收藏", iconSvg: FAVORITE },
  { id: "follow", label: "关注", iconSvg: PERSON },
  { id: "download", label: "下载", iconSvg: FOLDER },
  { id: "keep", label: "暂存", iconSvg: BOOKMARK },
  { id: "watchLater", label: "稍后看", iconSvg: SCHEDULE },
  { id: "translate", label: "翻译", iconSvg: TAG },
  { id: "reader", label: "阅读", iconSvg: VIEW_AGENDA },
  { id: "comments", label: "评论", iconSvg: LIST },
  { id: "customize", label: "自定义", iconSvg: TUNE },
  { id: "toggleLayout", label: "布局", iconSvg: LAYERS },
  { id: "openExternal", label: "外链", iconSvg: DASHBOARD },
  { id: "share", label: "精选", iconSvg: STAR },
];

function PtiloImageDetailPageBody(props: PtiloImageDetailPageProps) {
  const { artwork } = props;
  const theme = useVenireExpressiveTheme();
  const mode = () =>
    props.themeMode ? props.themeMode() : theme().isEnergy ? "energy" : "calm_m3e";
  const scheme = () => detailSchemeFromExpressiveColors(theme().colors, props.isDark(), props.amoledBlack ?? theme().amoledBlack);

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

  const currentConfig = (): PtiloDetailCustomizerConfig =>
    props.customizerConfig
      ? normalizePtiloDetailCustomizerConfig(props.customizerConfig())
      : internalConfig();

  const updateConfig = (next: PtiloDetailCustomizerConfig) => {
    const normalized = normalizePtiloDetailCustomizerConfig(next);
    if (props.onCustomizerChange) {
      props.onCustomizerChange(normalized);
    } else {
      internalConfig.set(normalized);
    }
  };

  const activeZone = () =>
    resolvePtiloDetailZone(currentConfig(), props.contextId ?? "other");
  const visibleModuleOrder = (): readonly PtiloDetailModuleId[] => {
    const zone = activeZone();
    return zone.moduleOrder.filter((id) => !zone.hiddenModules.includes(id));
  };

  const safePageIndex = () => clampPtiloDetailPageIndex(props.activePage(), artwork.pageCount);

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

  const handleDialAction = (id: PtiloDetailDialActionId) => {
    switch (id) {
      case "bookmark": return props.onToggleBookmark();
      case "follow": return props.onToggleFollow();
      case "download": return props.onDownload?.();
      case "keep": return props.onToggleKeep?.();
      case "watchLater": return props.onToggleWatchLater?.();
      case "translate": return props.onToggleTranslate?.();
      case "reader": return props.onOpenReader?.();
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

  const mediaStage = (
    <PtiloDetailMediaStage
      artwork={artwork}
      activePage={props.activePage}
      safePageIndex={safePageIndex}
      isDark={props.isDark}
      themeMode={mode}
      scheme={scheme}
      wideLayout={props.wideLayout === true}
      desktopMode={() => currentConfig().layout.desktopMode}
      mobileMode={() => currentConfig().layout.mobileMode}
      zoom={effectiveZoom}
      rotationDeg={effectiveRotation}
      coverLoadError={props.coverLoadError}
      onRetryCover={props.onRetryCover}
      onSelectPage={props.onSelectPage}
      onPreloadPageIndices={props.onPreloadPageIndices}
      onDoubleTapZoom={toggleDoubleTapZoom}
      onOpenReader={props.onOpenReader}
      onZoomChange={handleZoomChange}
      onRotateStep={handleRotateStep}
    />
  );

  const renderCommentsList = () => (
    <PtiloDetailCommentsList
      artwork={artwork}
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

  const renderInspectorPanel = () => (
    <PtiloDetailInspectorPanel
      config={currentConfig}
      scheme={scheme}
      wideLayout={props.wideLayout === true}
      drawerWidth={drawerWidth}
      onUpdateConfig={updateConfig}
      onSetDesktopMode={setDesktopMode}
      onSetMobileMode={setMobileMode}
      onMoveToolbarAction={moveToolbarAction}
      onToggleToolbarAction={toggleToolbarAction}
      onMoveModule={moveModule}
      onToggleModuleHidden={toggleModuleHidden}
      onPersistModuleOrder={props.onPersistModuleOrder}
    />
  );

  const infoModules = (
    <View class="flex-col gap-[10px]">
      {visibleModuleOrder().map((moduleId) => (
        <PtiloDetailModuleCard
          moduleId={moduleId}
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
          onOpenPixivArtist={props.onOpenPixivArtist}
          onOpenInBrowser={props.onOpenInBrowser}
          onToggleTranslate={props.onToggleTranslate}
          onToggleTag={props.onToggleTag}
          onCopyTag={props.onCopyTag}
          onBatchSearchTags={props.onBatchSearchTags}
          onBatchFavoriteTags={props.onBatchFavoriteTags}
          onBatchMuteTags={props.onBatchMuteTags}
          onDownload={props.onDownload}
          onOpenReader={props.onOpenReader}
          onOpenCommentsInspector={() => openInspector("comments")}
        />
      ))}
    </View>
  );

  const mainStage = (
    <View
      testID="detail-page-root"
      class="flex-1 flex-col relative"
      style={{ backgroundColor: scheme().surface }}
    >
      <View
        testID="detail-toolbar"
        class="h-[52px] px-[12px] flex-row items-center justify-between gap-[8px]"
        style={{ backgroundColor: scheme().surfaceContainerLow }}
      >
        <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 1, minWidth: 0 }}>
          <IconButton accessibilityLabel={tr("common.back")} variant="tonal" size="small" onPress={handleBackClose}>
            <Icon source={CHEVRON_LEFT} size={18} color="onSurface" />
          </IconButton>
          <Text
            class="text-[16px] leading-[22px] font-extrabold"
            style={{ color: scheme().onSurface, textOverflow: "ellipsis", flexShrink: 1, minWidth: 0 }}
          >
            {tr("detail.artwork_detail")}
          </Text>
        </View>
        <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 0 }}>
          <Chip
            variant="assist"
            label={props.wideLayout ? `${artwork.pageCount}P · ${artwork.resolution}` : `${artwork.pageCount}P`}
          />
          {toolbarReflow().primary.map((rule) => {
            if (rule.id === "customize") {
              const active = props.wideLayout
                ? drawerOpen() && drawerPanel() === "customize"
                : mobilePanel() === "customize";
              return (
                <IconButton
                  testID="detail-customize-toggle"
                  accessibilityLabel={tr("detail.customize_detail")}
                  accessibilityState={{ selected: active }}
                  variant={active ? "filled" : "tonal"}
                  size="small"
                  onPress={() => openInspector("customize")}
                >
                  <Icon source={active ? CLOSE : SETTINGS} size={16} color={active ? "onPrimary" : "onSecondaryContainer"} />
                </IconButton>
              );
            }
            if (rule.id === "layout") {
              return (
                <IconButton
                  accessibilityLabel={tr("detail.toggle_layout")}
                  variant="text"
                  size="small"
                  onPress={() => {
                    if (props.wideLayout) {
                      const modes = PTILO_DETAIL_DESKTOP_LAYOUT_MODES;
                      setDesktopMode(modes[(modes.indexOf(currentConfig().layout.desktopMode) + 1) % modes.length]);
                    } else {
                      const modes = PTILO_DETAIL_MOBILE_LAYOUT_MODES;
                      setMobileMode(modes[(modes.indexOf(currentConfig().layout.mobileMode) + 1) % modes.length]);
                    }
                  }}
                >
                  <Icon source={LAYERS} size={16} color="onSurfaceVariant" />
                </IconButton>
              );
            }
            if (rule.id === "close") {
              return (
                <IconButton accessibilityLabel={tr("detail.close_detail")} variant="text" size="small" onPress={handleBackClose}>
                  <Icon source={CLOSE} size={16} color="onSurfaceVariant" />
                </IconButton>
              );
            }
            const iconMap: Record<string, string> = { pin: STAR, bubble: DASHBOARD, danmaku: LIST };
            return (
              <IconButton
                accessibilityLabel={detailToolbarLabel(rule.id)}
                variant="text"
                size="small"
                onPress={() => openInspector("comments")}
              >
                <Icon source={iconMap[rule.id] ?? TAG} size={16} color="onSurfaceVariant" />
              </IconButton>
            );
          })}
        </View>
      </View>
      <Divider orientation="horizontal" color="outlineVariant" />
      <Scroll class="flex-1">
        <View class="p-[14px] gap-[12px]">
          {props.sessionError?.() ? (
            <Card variant="outlined" style={{ padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <Text accessibilityLabel={tr("detail.session_load_failed", { error: props.sessionError?.() ?? "" })} class="text-[12px] leading-[17px]" style={{ color: scheme().error, flex: 1, minWidth: 0, flexShrink: 1 }}>
                {tr("detail.session_load_failed", { error: props.sessionError?.() ?? "" })}
              </Text>
              {props.onRetrySession ? (
                <Button variant="tonal" size="small" label={tr("common.retry")} accessibilityLabel={tr("detail.retry_session_a11y")} onPress={props.onRetrySession} />
              ) : null}
            </Card>
          ) : null}
          {!props.wideLayout && mobilePanel() !== "none" ? (
            <Card variant="outlined" style={{ padding: 12, gap: 10 }}>
              <View class="flex-row items-center justify-between gap-[8px]">
                <Text class="text-[14px] font-bold" style={{ color: scheme().onSurface, flexShrink: 1, minWidth: 0, textOverflow: "ellipsis" }}>
                  {mobilePanel() === "customize" ? tr("detail.customize_detail") : tr("detail.full_comments")}
                </Text>
                <IconButton accessibilityLabel={tr("detail.close_panel")} variant="text" size="small" onPress={() => mobilePanel.set("none")}>
                  <Icon source={CLOSE} size={16} color="onSurfaceVariant" />
                </IconButton>
              </View>
              {mobilePanel() === "customize" ? renderInspectorPanel() : renderCommentsList()}
            </Card>
          ) : null}
          {props.wideLayout ? (
            <View class="flex-row items-start gap-[12px]">
              {currentConfig().layout.desktopMode === "dockedLeft" ||
              currentConfig().layout.desktopMode === "floatingLeft" ? (
                <>
                  <View style={{ flex: 2, minWidth: 0 }}>{infoModules}</View>
                  <View style={{ flex: 3, minWidth: 0 }}>{mediaStage}</View>
                </>
              ) : (
                <>
                  <View style={{ flex: 3, minWidth: 0 }}>{mediaStage}</View>
                  <View style={{ flex: 2, minWidth: 0 }}>{infoModules}</View>
                </>
              )}
            </View>
          ) : (
            <View class="flex-col gap-[12px]">
              {mediaStage}
              {infoModules}
            </View>
          )}
          <View class="items-center pt-[4px] pb-[72px]">
            <VenireDetailCollapsePill label={tr("detail.collapse_detail")} elevated={true} isDark={props.isDark} themeMode={mode} onPress={handleBackClose} />
          </View>
        </View>
      </Scroll>
      {!props.wideLayout && props.showMobileControlDial !== false ? (
        <View
          class="absolute left-[12px] bottom-[16px]"
          accessibilityLabel={props.dialAccessibilityLabel ?? tr("detail.quick_dial_a11y")}
        >
          <VenireControlDial
            testID="detail-mobile-control-dial"
            actions={DIAL_ACTION_SPECS}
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

  const swipableStage =
    props.onStepArtwork || (props.artworkCount !== undefined && props.artworkCount > 1) ? (
      <PtiloDetailSwipeContainer
        currentIndex={props.artworkIndex ? props.artworkIndex() : 0}
        itemCount={props.artworkCount ?? 1}
        unitLabel={tr("detail.unit_work")}
        onIndexChange={props.onStepArtwork}
        onBack={handleBackClose}
      >
        {mainStage}
      </PtiloDetailSwipeContainer>
    ) : (
      mainStage
    );

  const sidebarDrawerContent = (
    <Scroll class="flex-1">
      <View class="flex-col gap-[10px] pb-[16px]">
        <ButtonGroup variant="connected" size="small">
          <ButtonGroupItem
            label={tr("detail.customize")}
            selected={drawerPanel() === "customize"}
            accessibilityLabel={tr("detail.customize")}
            accessibilityState={{ selected: drawerPanel() === "customize" }}
            onPress={() => drawerPanel.set("customize")}
          />
          <ButtonGroupItem
            label={tr("detail.comments_count", { count: props.commentsFloors ? props.commentsFloors().length : (artwork.comments?.length ?? 0) })}
            selected={drawerPanel() === "comments"}
            accessibilityLabel={tr("detail.comments_count", { count: props.commentsFloors ? props.commentsFloors().length : (artwork.comments?.length ?? 0) })}
            accessibilityState={{ selected: drawerPanel() === "comments" }}
            onPress={() => drawerPanel.set("comments")}
          />
        </ButtonGroup>
        {drawerPanel() === "customize" ? renderInspectorPanel() : renderCommentsList()}
      </View>
    </Scroll>
  );

  if (props.wideLayout && props.enableSidebarModes) {
    return (
      <PtiloDetailSidebarModes
        mode={effectiveSidebarMode()}
        expanded={effectiveSidebarExpanded() || drawerOpen()}
        availableWidth={props.viewportWidth ?? 1280}
        availableHeight={760}
        sidebarWidth={drawerWidth()}
        keepPlaceholderWhenCollapsed={true}
        background={swipableStage}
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
    );
  }

  if (props.wideLayout) {
    return (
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
        {swipableStage}
      </VenireNonModalSideDrawer>
    );
  }
  return swipableStage;
}

export function PtiloImageDetailPage(props: PtiloImageDetailPageProps) {
  // Inherit the enclosing VenireExpressiveThemeProvider (live dynamic color / preset)
  // unless a caller explicitly requests an isolated preset, custom seed, or AMOLED override.
  if (
    props.preset === undefined &&
    props.customSeedColor === undefined &&
    props.amoledBlack === undefined
  ) {
    return <PtiloImageDetailPageBody {...props} />;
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
      preset={resolvedPreset()}
      customSeedColor={props.customSeedColor ?? null}
      amoledBlack={props.amoledBlack ?? false}
      appearanceOverride={props.isDark() ? "dark" : "light"}
    >
      <PtiloImageDetailPageBody {...props} />
    </VenireExpressiveThemeProvider>
  );
}
