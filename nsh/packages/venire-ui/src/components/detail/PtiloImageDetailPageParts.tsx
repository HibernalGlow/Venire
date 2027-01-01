import { DetailPositionMenu } from "./DetailPositionMenu";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
/**
 * `PtiloImageDetailPageParts` — Extracted cohesive UI blocks, toolbar,
 * action specs, and props contract for `PtiloImageDetailPage.tsx` (V29-R176 split).
 */

import { Canvas, type CanvasRenderingContext2D, Scroll, signal, Text, View, type JSX } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";
import {
  PICTURE_IN_PICTURE, BOOKMARK,
  ARROW_BACK as CHEVRON_LEFT,
  CHEVRON_RIGHT,
  CLOSE,
  APPS as DASHBOARD,
  FAVORITE,
  DOWNLOAD as FOLDER, DOWNLOAD_DONE,
  LAYERS,
  CHAT as LIST,
  PERSON,
  SCHEDULE,
  SETTINGS,
  STAR,
  TRANSLATE as TAG,
  TUNE,
  VIEW_AGENDA,
} from "nsh-m3/icons/rounded";
import type { DetailModuleId } from "../../tokens/freya_defaults";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import type { VenirePalettePreset } from "../expressive/expressive_theme";
import type { VenireControlDialActionSpec } from "../expressive/VenireControlDial";
import type {
  PtiloDetailContextId,
  PtiloDetailCustomizerConfig,
  PtiloDetailDialActionId,
  PtiloDetailToolbarActionId,
} from "./detail_customizer_contract";
import {
  detailHexAlpha,
  type detailSchemeFromExpressiveColors,
  type DetailRelatedArtworkItem,
  type PtiloArtworkDetailData,
} from "./detail_tokens";
import type { ReactionController } from "../reactions";
import { DetailGlyph } from "./DetailGlyph";
import type { ComicChapterItem } from "./PtiloComicChaptersModule";
import type { PtiloCommentFloorItem } from "./PtiloDetailCommentsAndSwipe";
import {
  PtiloSidebarModeSwitcher,
  type PtiloDetailSidebarMode,
} from "./PtiloDetailSidebarModes";
import type { PtiloDetailModuleEntry } from "./PtiloDetailSidebarTabsAndOrder";

type DetailColorScheme = ReturnType<typeof detailSchemeFromExpressiveColors>;

export interface PtiloImageDetailPageProps {
  readonly editZone?: import("./detail_zone").EditZone;
  readonly rossiLayouts?: import("./rossi_detail_layout").RossiDetailLayouts;
  readonly detached?: boolean;
  readonly gestureBridge: import("./detail_gestures").DetailGestureBridge;
  readonly artwork: PtiloArtworkDetailData;
  readonly activePage: () => number;
  readonly imageAt?: (index: number) => string | import("nsh").ImageAsset | undefined;
  readonly imageFailed?: (index: number) => boolean;
  readonly retryImage?: (index: number) => void;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly translation?: import("./detail_translation").DetailTranslation;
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
  readonly onDetailScroll?: import("./detail_gestures").DetailScrollListener;
  readonly onPopDetail?: () => void;
  readonly onOpenBubbleArtist?: () => void;
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onToggleTag?: (tagLabel: string) => void;
  readonly onDownload?: () => void;
  readonly downloadState?: () => "idle" | "pending" | "ready" | "failed";
  readonly onOpenReader?: (index?: number) => void;
  readonly resolveUgoira?: (illustId: number) => Promise<import("./ptilo_detail_ugoira_player_parts").UgoiraResolvedGif | null>;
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
  readonly onInspectTagMeaning?: (tag: string) => void;
  readonly onToggleFavoriteTag?: (tag: string) => void;
  readonly onToggleMuteTag?: (tag: string) => void;
  readonly onSearchTagFromMenu?: (tag: string) => void;
  readonly buildTagCopyUrl?: (cleanTag: string, siteId?: string) => string | null;
  readonly customTagMenuItems?: (
    tag: import("./PtiloDetailTagGroups").ClassifiedDetailTag,
  ) => readonly import("../dialogs/ptilo_dialog_models").PtiloTagActionMenuItemSpec[];
  readonly extraTagMenuItems?: (
    tag: import("./PtiloDetailTagGroups").ClassifiedDetailTag,
  ) => readonly import("../dialogs/ptilo_dialog_models").PtiloTagActionMenuItemSpec[];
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
  readonly swipeSwitchArtwork?: () => boolean;
  readonly onToggleSwipeSwitchArtwork?: (enabled: boolean) => void;
  readonly keepPlaceholderWhenCollapsed?: () => boolean;
  readonly onToggleKeepPlaceholder?: (enabled: boolean) => void;
  readonly useQuickStripToolbar?: boolean;
  readonly enableSidebarModes?: boolean;
  readonly sidebarMode?: () => PtiloDetailSidebarMode;
  readonly sidebarExpanded?: () => boolean;
  readonly onSidebarModeChange?: (mode: PtiloDetailSidebarMode) => void;
  readonly onSidebarExpandedChange?: (expanded: boolean) => void;
  readonly onToggleModuleOrder?: () => void;
  readonly onPersistModuleOrder?: (next: PtiloDetailModuleEntry[], serializedJson: string) => void;
  // NSH-93 Breeze comic chapters wiring (all optional for Pixiv/Booru compatibility)
  readonly onOpenComicChapter?: (chapter: ComicChapterItem, pageIndex?: number) => void;
  readonly onBatchDownloadChapters?: (chapterIds?: readonly string[]) => Promise<number>;
  readonly onBatchMarkChaptersRead?: (chapterIds: readonly string[]) => void;
  readonly reactionController?: ReactionController;
  readonly tabsSlot?: (onVerticalWheel?: (e: import("nsh").WheelEvent) => void) => JSX.Element | null;
  readonly tabsCount?: () => number;
}

export function sideDrawerVariantLabel(variant: string): string {
  switch (variant) {
    case "standard":
      return tr("detail.variant_standard");
    case "modal":
      return tr("detail.variant_modal");
    case "dismissible":
      return tr("detail.variant_dismissible");
    case "floating":
      return tr("detail.variant_floating");
    case "docked":
      return tr("detail.variant_docked");
    case "overlay":
      return tr("detail.variant_overlay");
    default:
      return tr("detail.variant_side_drawer");
  }
}

export const PTILO_DETAIL_DIAL_ACTION_SPECS: readonly VenireControlDialActionSpec<PtiloDetailDialActionId>[] = [
  { id: "bookmark", label: tr("detail.bookmark"), iconSvg: FAVORITE },
  { id: "follow", label: tr("detail.follow"), iconSvg: PERSON },
  { id: "download", label: tr("detail.download"), iconSvg: FOLDER },
  { id: "keep", label: tr("detail.keep"), iconSvg: BOOKMARK },
  { id: "watchLater", label: tr("detail.watch_later"), iconSvg: SCHEDULE },
  { id: "translate", label: tr("detail.translate"), iconSvg: TAG },
  { id: "reader", label: tr("detail.read"), iconSvg: VIEW_AGENDA },
  { id: "comments", label: tr("detail.comments"), iconSvg: LIST },
  { id: "customize", label: tr("detail.customize"), iconSvg: TUNE },
  { id: "toggleLayout", label: tr("detail.layout"), iconSvg: LAYERS },
  { id: "openExternal", label: tr("detail.external_link"), iconSvg: DASHBOARD },
  { id: "share", label: tr("detail.featured"), iconSvg: STAR },
];

interface DetailDownloadAction {
  onDownload?: () => void;
  downloadState?: PtiloImageDetailPageProps["downloadState"];
}
function DetailDownloadButton(props: DetailDownloadAction) {
  const theme = useVenireExpressiveTheme();
  return (
    <IconButton testID="detail-toolbar-download" size="small" variant="tonal"
      accessibilityLabel={tr("detail.download")} loading={props.downloadState?.() === "pending"}
      onPress={props.onDownload}>
      <Icon source={props.downloadState?.() === "ready" ? DOWNLOAD_DONE : FOLDER} size={19}
        color={props.downloadState?.() === "failed" ? theme().colors.error : theme().colors.onSecondaryContainer} />
    </IconButton>
  );
}

export interface PtiloDetailToolbarProps extends DetailDownloadAction {
  readonly onPopDetail?: () => void;
  readonly scheme: () => DetailColorScheme;
  readonly wideLayout: boolean;
  readonly pageCount: number;
  readonly resolution: string;
  readonly primaryActions: readonly { readonly id: PtiloDetailToolbarActionId }[];
  readonly customizeActive: boolean;
  readonly onBackClose: () => void;
  readonly onOpenInspector: (panel: "customize" | "comments") => void;
  readonly onCycleLayout: () => void;
}

export function PtiloDetailToolbar(props: PtiloDetailToolbarProps) {
  const showLayout = props.primaryActions.some(rule => rule.id === "layout");
  const actionList: {
    testID?: string;
    label: string;
    selected?: boolean;
    icon: JSX.Element;
    onPress: () => void;
  }[] = [];
  if (props.onDownload) {
    actionList.push({
      testID: "detail-toolbar-download",
      label: tr("detail.download"),
      icon: (
        <Icon
          source={props.downloadState?.() === "ready" ? DOWNLOAD_DONE : FOLDER}
          size={17}
          color={props.downloadState?.() === "failed" ? "error" : "onSecondaryContainer"}
        />
      ),
      onPress: props.onDownload,
    });
  }
  if (props.onPopDetail) {
    actionList.push({
      testID: "detail-toolbar-pop-bubble",
      label: tr("detail.pop_bubble"),
      icon: <Icon source={PICTURE_IN_PICTURE} size={17} color="onSecondaryContainer" />,
      onPress: props.onPopDetail,
    });
  }
  actionList.push({
    testID: "detail-comments-toggle",
    label: tr("detail.full_comments"),
    icon: <Icon source={LIST} size={16} color="onSurfaceVariant" />,
    onPress: () => props.onOpenInspector("comments"),
  });
  if (showLayout) {
    actionList.push({
      label: tr("detail.toggle_layout"),
      icon: <Icon source={LAYERS} size={16} color="onSurfaceVariant" />,
      onPress: props.onCycleLayout,
    });
  }
  actionList.push({
    testID: "detail-customize-toggle",
    label: tr("detail.customize_detail"),
    selected: props.customizeActive,
    icon: (
      <Icon
        source={props.customizeActive ? CLOSE : SETTINGS}
        size={16}
        color={props.customizeActive ? "onPrimary" : "onSecondaryContainer"}
      />
    ),
    onPress: () => props.onOpenInspector("customize"),
  });

  return (
    <View
      testID="detail-toolbar"
      class="h-[44px] px-[8px] flex-row items-center justify-between gap-[6px]"
      style={{ backgroundColor: "transparent" }}
    >
      <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 1, minWidth: 0 }}>
        <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
          <VenireSuperellipseConnectedItem
            testID="detail-back"
            index={0}
            count={1}
            size={36}
            outerRadius={18}
            label=""
            leadingIcon={<Icon source={CHEVRON_LEFT} size={18} color="onSurface" />}
            accessibilityLabel={tr("common.back")}
            onPress={props.onBackClose}
          />
        </VenireSuperellipseConnectedGroup>
        <Chip
          variant="assist"
          label={props.wideLayout ? `${props.pageCount}P · ${props.resolution}` : `${props.pageCount}P`}
        />
      </View>
      <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 0 }}>
        <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
          {actionList.map((act, idx) => (
            <VenireSuperellipseConnectedItem
              testID={act.testID}
              index={idx}
              count={actionList.length}
              size={36}
              outerRadius={18}
              selected={act.selected}
              label=""
              leadingIcon={act.icon}
              accessibilityLabel={act.label}
              onPress={act.onPress}
            />
          ))}
        </VenireSuperellipseConnectedGroup>
      </View>
    </View>
  );
}

export interface PtiloDetailQuickStripToolbarProps extends DetailDownloadAction {
  zone?: () => import("./detail_customizer_contract").PtiloDetailZoneConfig;
  edit?: (change:import("./detail_zone").DetailEdit) => void;
  inlineTabs?: () => JSX.Element | null;
  danmaku?: boolean;
  toggleDanmaku?: () => void;
  readonly onPopDetail?: () => void;
  readonly onToggleArtist?: () => boolean;
  readonly onToggleExpand?: () => boolean;
  readonly scheme: () => DetailColorScheme;
  readonly pageCount: number;
  readonly commentsCount: number;
  readonly customizeActive: boolean;
  readonly commentsActive: boolean;
  readonly sidebarMode?: () => PtiloDetailSidebarMode;
  readonly sidebarExpanded?: () => boolean;
  readonly onSidebarModeChange?: (mode: PtiloDetailSidebarMode) => void;
  readonly onToggleSidebarExpanded?: () => void;
  readonly onToggleModuleOrder?: () => void;
  readonly onOpenReader?: () => void;
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInspector: (panel: "customize" | "comments") => void;
  readonly onCycleLayout: () => void;
  readonly onClose: () => void;
}

function drawQuickStripGridDots(ctx: CanvasRenderingContext2D, color: string) {
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = color;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(4 + c * 4, 4 + r * 4, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawQuickStripDockRight(ctx: CanvasRenderingContext2D, color: string) {
  ctx.clearRect(0, 0, 16, 16);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(2, 3, 12, 10, 2.2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(9.8, 4.4, 2.8, 7.2);
}

function drawQuickStripMoreVert(ctx: CanvasRenderingContext2D, color: string) {
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = color;
  for (const cy of [4, 8, 12]) {
    ctx.beginPath();
    ctx.arc(8, cy, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function PtiloDetailQuickStripToolbar(props: PtiloDetailQuickStripToolbarProps) {
  const moreMenuOpen = signal(false);
  const s = () => props.scheme();
  const inspectorActive = () => props.customizeActive || props.commentsActive;
  const currentMode = (): PtiloDetailSidebarMode => props.sidebarMode ? props.sidebarMode() : "dockedRight";

  const positionsOpen = signal(false);
  const hoverTabs = signal(false);
  const width = signal(420);
  const tools = () => (props.zone?.().toolbarActions ?? []).filter(t => t.visible &&
    (t.id !== "bubble" || props.onPopDetail) && (t.id !== "pin" || props.edit || props.onToggleSidebarExpanded));
  const capacity = () => Math.max(0,Math.min(6,Math.floor((width() - (props.onDownload ? 286 : 246))/38)));
  const primary = () => tools().filter(t => !t.overflowOnly).slice(0,capacity());
  const overflow = () => tools().filter(t => !primary().some(p => p.id === t.id));
  const tool = (id:PtiloDetailToolbarActionId) => {
    const selected = () => id === "layout" ? positionsOpen() : id === "danmaku" ? !!props.danmaku :
      id === "pin" && (currentMode() === "dockedLeft" || currentMode() === "dockedRight");
    const press = () => {
      moreMenuOpen.set(false);
      if (id === "layout") return positionsOpen.update(v => !v);
      positionsOpen.set(false);
      if (id === "pin") return props.edit ? props.edit({kind:"pin"}) : props.onToggleSidebarExpanded?.();
      if (id === "bubble") return props.onPopDetail?.();
      if (id === "danmaku") return props.toggleDanmaku?.();
      if (id === "customize") return props.onOpenInspector("customize");
      props.onClose();
    };
    const labels = {layout:"detail.switch_dock_floating",bubble:"detail.pop_bubble",pin:"detail.pin",
      danmaku:"detail.danmaku",close:"detail.close_detail",customize:"detail.customize_detail"};
    return <IconButton size={props.zone?.().compactButtons ? 32 : 34}
      testID={id === "bubble" ? "detail-quick-strip-pop-bubble" : `detail-quick-strip-${id}-btn`}
      variant={selected() ? "filled" : "tonal"} accessibilityLabel={tr(labels[id])}
      accessibilityState={{selected:selected()}} onPress={press}>
      {id === "layout" || id === "pin" ? <Canvas style={{width:16,height:16}}
        draw={ctx => (id === "layout" ? drawQuickStripDockRight : drawQuickStripGridDots)(ctx,selected()?s().onPrimary:s().onSurfaceVariant)}/>
        : <Icon source={id === "bubble" ? PICTURE_IN_PICTURE : id === "close" ? CLOSE : id === "danmaku" ? LIST : SETTINGS}
          size={17} color={selected() ? "onPrimary" : "onSecondaryContainer"}/>}
    </IconButton>;
  };

  return (
    <View
      testID="detail-quick-strip-toolbar"
      onLayout={e => {if(e.bounds.size.width > 0) width.set(e.bounds.size.width)}}
      onMouseMove={() => hoverTabs.set(true)} onMouseLeave={() => hoverTabs.set(false)}
      class="flex-col px-[10px] pt-[6px] pb-[8px] gap-[6px]"
      style={{ backgroundColor: s().surface }}
    >
      {props.zone?.().tabsMode === "inline" || (props.zone?.().tabsMode === "hover" && hoverTabs()) ? props.inlineTabs?.() : null}
      {props.zone?.().showDragHandle !== false ? <View
        testID="detail-quick-strip-handle"
        accessibilityLabel={tr("detail.toggle_layout")}
        onPress={() => props.onToggleExpand?.()}
        class="w-full items-center py-[3px]"
        style={{ cursor: "pointer" }}
      >
        <View
          style={{
            width: moreMenuOpen() ? 46 : 38,
            height: 4,
            borderRadius: 999,
            backgroundColor: detailHexAlpha(s().primary, 0.72),
          }}
        />
      </View> : null}

      {/* Single expressive Quick-Strip Row (1:1 detail-dockedRight.png) */}
      <View class="flex-row items-center justify-between gap-[6px]" style={{ minHeight: 36 }}>
        {/* Left: [👤 作者·推荐 >] subtle tonal pill */}
        <View
          testID="detail-quick-strip-author-pill"
          accessibilityLabel={inspectorActive() ? tr("detail.collapse_panel") : tr("detail.author_and_related")}
          class="flex-row items-center gap-[5px] px-[11px] h-[34px]"
          style={{
            cursor: "pointer",
            borderRadius: 17,
            backgroundColor: inspectorActive() ? s().primaryContainer : s().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: inspectorActive()
              ? detailHexAlpha(s().primary, 0.4)
              : detailHexAlpha(s().outlineVariant, 0.35),
            flexShrink: 1,
            minWidth: 0,
          }}
          onPress={() => {
            if (inspectorActive()) {
              props.onOpenInspector(props.customizeActive ? "customize" : "comments");
            } else if (props.onToggleArtist?.()) {
              return;
            } else if (props.onOpenPixivArtist) {
              props.onOpenPixivArtist();
            } else {
              props.onOpenInspector("comments");
            }
          }}
        >
          <Icon
            source={inspectorActive() ? CHEVRON_LEFT : PERSON}
            size={15}
            color={inspectorActive() ? s().onPrimaryContainer : s().primary}
          />
          <Text
            class="text-[12px] font-semibold"
            style={{
              color: inspectorActive() ? s().onPrimaryContainer : s().onSurface,
              textOverflow: "ellipsis",
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {inspectorActive() ? tr("detail.collapse_panel") : tr("detail.author_and_related")}
          </Text>
          {!inspectorActive() ? (
            <Icon source={CHEVRON_RIGHT} size={14} color={s().onSurfaceVariant} />
          ) : null}
        </View>

        {/* Right: [⊞ | ◫] Connected Group + [📖 阅读 | 收起 ∨ / 更多 ∧] Split Group + Circular [⋮] */}
        <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 0 }}>
        {props.onDownload ? <DetailDownloadButton onDownload={props.onDownload} downloadState={props.downloadState} /> : null}
          <View testID="detail-quick-strip-window-group" class="flex-row items-center gap-[2px]">
            {primary().map(rule => tool(rule.id))}
          </View>
          <View testID="detail-quick-strip-split-group" class="flex-row items-center gap-[2px]">
            {props.onOpenReader ? (
              <View
                testID="detail-quick-strip-reader-btn"
                accessibilityLabel={tr("detail.open_reader")}
                class="flex-row items-center justify-center gap-[4px] px-[11px] h-[34px]"
                style={{
                  cursor: "pointer",
                  backgroundColor: s().primaryContainer,
                  borderTopLeftRadius: 17,
                  borderBottomLeftRadius: 17,
                  borderTopRightRadius: 4,
                  borderBottomRightRadius: 4,
                }}
                onPress={props.onOpenReader}
              >
                <DetailGlyph name="openBook" size={15} color={() => s().onPrimaryContainer} />
                <Text class="text-[12px] font-bold" style={{ color: s().onPrimaryContainer }}>
                  {tr("detail.read")}
                </Text>
              </View>
            ) : null}
            <View
              testID="detail-quick-strip-more-toggle"
              accessibilityLabel={moreMenuOpen() ? tr("detail.collapse_more_menu") : tr("detail.expand_more_menu")}
              accessibilityState={{ expanded: moreMenuOpen() }}
              class="flex-row items-center justify-center gap-[3px] px-[11px] h-[34px]"
              style={{
                cursor: "pointer",
                backgroundColor: moreMenuOpen() ? s().tertiaryContainer : s().surfaceContainerHigh,
                borderTopLeftRadius: props.onOpenReader ? 4 : 17,
                borderBottomLeftRadius: props.onOpenReader ? 4 : 17,
                borderTopRightRadius: 17,
                borderBottomRightRadius: 17,
              }}
              onPress={() => { positionsOpen.set(false); moreMenuOpen.update((v) => !v); }}
            >
              <Text
                class="text-[12px] font-semibold"
                style={{ color: moreMenuOpen() ? s().onTertiaryContainer : s().onSurface }}
              >
                {moreMenuOpen() ? tr("detail.collapse") : tr("detail.more")}
              </Text>
              <DetailGlyph
                name={moreMenuOpen() ? "chevronDown" : "chevronUp"}
                size={13}
                color={() => moreMenuOpen() ? s().onTertiaryContainer : s().onSurfaceVariant}
              />
            </View>
          </View>

          {/* Far-Right Circular [⋮] Button (opens Customizer 1:1 with detail-dockedRight.png) */}
          <View
            testID="detail-customize-toggle"
            accessibilityLabel={tr("detail.customize_detail")}
            accessibilityState={{ selected: props.customizeActive }}
            class="w-[34px] h-[34px] items-center justify-center"
            style={{
              cursor: "pointer",
              borderRadius: 17,
              backgroundColor: props.customizeActive ? s().primary : s().surfaceContainerHigh,
            }}
            onPress={() => props.onOpenInspector("customize")}
          >
            {props.customizeActive ? (
              <Icon source={CLOSE} size={16} color={s().onPrimary} />
            ) : (
              <Canvas
                style={{ width: 16, height: 16 }}
                draw={(ctx) => drawQuickStripMoreVert(ctx, s().onSurfaceVariant)}
              />
            )}
          </View>
        </View>
      </View>

      {positionsOpen() && props.edit ? <DetailPositionMenu
        position={() => props.zone?.().position ?? currentMode()}
        select={mode => {positionsOpen.set(false);props.edit?.({kind:"position",mode})}}/> : null}
      {/* Anchored More Menu Popover (mode Connected Group + comments/customize/order/close) */}
      {moreMenuOpen() ? (
        <Card
          testID="detail-quick-strip-more-menu"
          variant="outlined"
          style={{
            padding: 10,
            gap: 8,
            borderRadius: 16,
            backgroundColor: s().surfaceContainerLow,
            borderColor: detailHexAlpha(s().outlineVariant, 0.55),
          }}
        >
          <View class="flex-row flex-wrap items-center gap-[4px]">
            {overflow().map(rule => tool(rule.id))}
            {props.onToggleSidebarExpanded ? <Button label={tr("detail.sidebar_collapse")} size="extraSmall"
              onPress={props.onToggleSidebarExpanded}/> : null}
          </View>
          {props.edit ? <DetailPositionMenu position={() => props.zone?.().position ?? currentMode()}
            select={mode => {moreMenuOpen.set(false);props.edit?.({kind:"position",mode})}}/> :
            props.onSidebarModeChange ? <PtiloSidebarModeSwitcher mode={currentMode()} expanded={true} compact
              onChangeMode={props.onSidebarModeChange}/> : null}
          <View class="flex-row flex-wrap items-center gap-[6px]">
            <Button
              testID="detail-more-comments-btn"
              variant={props.commentsActive ? "filled" : "tonal"}
              size="extraSmall"
              label={tr("detail.all_comments", { count: props.commentsCount })}
              onPress={() => {
                moreMenuOpen.set(false);
                props.onOpenInspector("comments");
              }}
            />
            <Button
              testID="detail-more-customize-btn"
              variant={props.customizeActive ? "filled" : "tonal"}
              size="extraSmall"
              label={tr("detail.live_settings_title")}
              onPress={() => {
                moreMenuOpen.set(false);
                props.onOpenInspector("customize");
              }}
            />
            {props.onToggleModuleOrder ? (
              <Button
                testID="detail-more-module-order-btn"
                variant="tonal"
                size="extraSmall"
                label={tr("detail.sidebar_module_order")}
                onPress={() => {
                  moreMenuOpen.set(false);
                  props.onToggleModuleOrder?.();
                }}
              />
            ) : null}
            <Button
              testID="detail-more-close-btn"
              variant="outlined"
              size="extraSmall"
              label={tr("detail.close_detail")}
              onPress={() => {
                moreMenuOpen.set(false);
                props.onClose();
              }}
            />
          </View>
        </Card>
      ) : null}
    </View>
  );
}

export interface PtiloDetailSessionErrorBannerProps {
  readonly error: string;
  readonly scheme: () => DetailColorScheme;
  readonly onRetry?: () => void;
}

export function PtiloDetailSessionErrorBanner(props: PtiloDetailSessionErrorBannerProps) {
  const message = tr("detail.session_load_failed", { error: props.error });
  return (
    <Card
      variant="outlined"
      style={{ padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}
    >
      <Text
        accessibilityLabel={message}
        class="text-[12px] leading-[17px]"
        style={{ color: props.scheme().error, flex: 1, minWidth: 0, flexShrink: 1 }}
      >
        {message}
      </Text>
      {props.onRetry ? (
        <Button
          variant="tonal"
          size="small"
          label={tr("common.retry")}
          accessibilityLabel={tr("detail.retry_session_a11y")}
          onPress={props.onRetry}
        />
      ) : null}
    </Card>
  );
}

export interface PtiloDetailMobileInspectorCardProps {
  readonly panel: "customize" | "comments";
  readonly scheme: () => DetailColorScheme;
  readonly onClose: () => void;
  readonly content: JSX.Element;
}

export function PtiloDetailMobileInspectorCard(props: PtiloDetailMobileInspectorCardProps) {
  return (
    <Card variant="outlined" style={{ padding: 12, gap: 10 }}>
      <View class="flex-row items-center justify-between gap-[8px]">
        <Text
          class="text-[14px] font-bold"
          style={{ color: props.scheme().onSurface, flexShrink: 1, minWidth: 0, textOverflow: "ellipsis" }}
        >
          {props.panel === "customize" ? tr("detail.customize_detail") : tr("detail.full_comments")}
        </Text>
        <IconButton accessibilityLabel={tr("detail.close_panel")} variant="text" size="small" onPress={props.onClose}>
          <Icon source={CLOSE} size={16} color={props.scheme().onSurfaceVariant} />
        </IconButton>
      </View>
      {props.content}
    </Card>
  );
}

export interface PtiloDetailSidebarDrawerContentProps {
  readonly activePanel: "customize" | "comments";
  readonly commentsCount: number;
  readonly onSelectPanel: (panel: "customize" | "comments") => void;
  readonly content: JSX.Element;
}

export function PtiloDetailSidebarDrawerContent(props: PtiloDetailSidebarDrawerContentProps) {
  const commentsLabel = tr("detail.comments_count", { count: props.commentsCount });
  return (
    <Scroll testID="detail-inspector-content" class="flex-1">
      <View class="flex-col gap-[10px] pb-[16px]">
        <ButtonGroup variant="connected" size="small">
          <ButtonGroupItem
            label={tr("detail.customize")}
            selected={props.activePanel === "customize"}
            accessibilityLabel={tr("detail.customize")}
            accessibilityState={{ selected: props.activePanel === "customize" }}
            onPress={() => props.onSelectPanel("customize")}
          />
          <ButtonGroupItem
            label={commentsLabel}
            selected={props.activePanel === "comments"}
            accessibilityLabel={commentsLabel}
            accessibilityState={{ selected: props.activePanel === "comments" }}
            onPress={() => props.onSelectPanel("comments")}
          />
        </ButtonGroup>
        {props.content}
      </View>
    </Scroll>
  );
}
