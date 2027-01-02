import { SystemMaterial } from "../chrome/system_material";
import { DetailStageContext } from "./PtiloDetailStageContext";
import { detailStripLayout } from "./PtiloDetailSpatialMetrics";
import { PTILO_DETAIL_DEFAULT_TOOLBAR_ACTIONS } from "./detail_customizer_contract";
import type { DetailPosition } from "./detail_zone";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
/**
 * `PtiloImageDetailPageParts` — Extracted cohesive UI blocks, toolbar,
 * action specs, and props contract for `PtiloImageDetailPage.tsx` (V29-R176 split).
 */

import { computed, Scroll, signal, Text, View, type JSX } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton, Menu, MenuItem, Submenu,
} from "nsh-m3";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";
import {
  PICTURE_IN_PICTURE, PICTURE_IN_PICTURE_CENTER, BOOKMARK, PUSH_PIN, SUBTITLES,
  SUBTITLES_OFF, MORE_VERT, DOCK_TO_LEFT, DOCK_TO_RIGHT, BOTTOM_SHEETS, OPEN_IN_FULL,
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
import type { PtiloDetailSidebarMode } from "./PtiloDetailSidebarModes";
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
  readonly onArtworkDrag?:()=>void;
  readonly downloadFeedback?:import("./ptilo_detail_download_feedback").DownloadFeedback;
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
  readonly onSendComment?: (text: string) => void | Promise<boolean>;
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
  readonly planTagLayout?: import("./ptilo_detail_tag_auto_pack").PlanTagLayout;
  readonly tagProjection?: () => import("./PtiloDetailTagGroups").DetailTagProjection | undefined;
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
function downloadLabel(state?: string) {
  return tr(state === "pending" ? "detail.downloading" : state === "ready" ? "detail.saved"
    : state === "failed" ? "detail.save_failed" : "detail.download");
}

function DetailDownloadButton(props: DetailDownloadAction) {
  const theme = useVenireExpressiveTheme();
  return (
    <IconButton testID="detail-toolbar-download" size={36} variant="tonal"
      accessibilityLabel={downloadLabel(props.downloadState?.())} loading={props.downloadState?.() === "pending"}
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
  const actionList = computed(() => {
    const actions: {
      testID?: string;
      label: string;
      selected?: boolean;
      icon: JSX.Element;
      onPress: () => void;
    }[] = [];
    if (props.onPopDetail) {
      actions.push({
        testID: "detail-toolbar-pop-bubble",
        label: tr("detail.pop_bubble"),
        icon: <Icon source={PICTURE_IN_PICTURE} size={17} color="onSecondaryContainer" />,
        onPress: props.onPopDetail,
      });
    }
    actions.push({
      testID: "detail-comments-toggle",
      label: tr("detail.full_comments"),
      icon: <Icon source={LIST} size={16} color="onSurfaceVariant" />,
      onPress: () => props.onOpenInspector("comments"),
    });
    if (props.primaryActions.some(rule => rule.id === "layout")) {
      actions.push({
        label: tr("detail.toggle_layout"),
        icon: <Icon source={LAYERS} size={16} color="onSurfaceVariant" />,
        onPress: props.onCycleLayout,
      });
    }
    actions.push({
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

    return actions;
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
        {props.onDownload ? <DetailDownloadButton onDownload={props.onDownload} downloadState={props.downloadState}/> : null}
        <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
          {actionList().map((act, idx) => (
            <VenireSuperellipseConnectedItem
              testID={act.testID}
              index={idx}
              count={actionList().length}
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
  previewOnly?: boolean;
  expanded?: boolean;
  artistOpen?: boolean;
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

const positions: ReadonlyArray<readonly [DetailPosition, string]> = [
  ["dockedLeft", "detail.mode_docked_left"], ["dockedRight", "detail.mode_docked_right"],
  ["floatingLeft", "detail.mode_floating_left"], ["floatingRight", "detail.mode_floating_right"],
  ["floatingCenter", "detail.layout_floating_center"], ["domeSheet", "detail.layout_dome_sheet"],
  ["fullFloating", "detail.sidebar_mode_full_floating"],
];

const actionLabels = {
  layout: "detail.switch_dock_floating", bubble: "detail.pop_bubble", pin: "detail.pin_sidebar_label",
  danmaku: "detail.canvas_danmaku", close: "detail.close_detail", customize: "detail.customize_detail",
};

export function PtiloDetailQuickStripToolbar(props: PtiloDetailQuickStripToolbarProps) {
  const material = SystemMaterial();
  const stage = DetailStageContext();
  const motion = useVenireMotionRole("overlayPopover");
  const s = () => props.scheme();
  const width = signal(420);
  const hoverTabs = signal(false);
  const moreMenuOpen = signal(false);
  const positionsOpen = signal(false);
  const side = () => !props.previewOnly && stage.side();
  const expanded = () => !props.previewOnly && (props.expanded ?? stage.expanded());
  const artistOpen = () => !props.previewOnly && (props.artistOpen ?? stage.artistOpen());
  const canExpand = () => !side() && !!props.onToggleExpand;
  const inspectorActive = () => props.customizeActive || props.commentsActive;
  const compact = () => !!props.zone?.().compactButtons;
  const position = (): DetailPosition => props.zone?.().position ?? props.sidebarMode?.() ?? "dockedRight";
  const pinned = () => position() === "dockedLeft" || position() === "dockedRight";
  const tools = computed(() => detailStripLayout(
    props.zone?.().toolbarActions ?? PTILO_DETAIL_DEFAULT_TOOLBAR_ACTIONS, position(), {
      pin: !!(props.edit || props.onSidebarModeChange),
      bubble: !!props.onPopDetail, danmaku: !!props.toggleDanmaku,
    },
  ));
  const icon = (id: PtiloDetailToolbarActionId) => {
    switch (id) {
      case "layout":
        switch (position()) {
          case "dockedLeft": case "floatingLeft": return DOCK_TO_LEFT;
          case "dockedRight": case "floatingRight": return DOCK_TO_RIGHT;
          case "domeSheet": return BOTTOM_SHEETS;
          case "fullFloating": return OPEN_IN_FULL;
          default: return PICTURE_IN_PICTURE_CENTER;
        }
      case "bubble": return DASHBOARD;
      case "pin": return PUSH_PIN;
      case "danmaku": return props.danmaku ? SUBTITLES : SUBTITLES_OFF;
      case "close": return CLOSE;
      case "customize": return props.customizeActive ? CLOSE : SETTINGS;
    }
  };
  const selected = (id: PtiloDetailToolbarActionId) => {
    if (id === "layout") return positionsOpen();
    if (id === "pin") return pinned();
    if (id === "danmaku") return !!props.danmaku;
    if (id === "customize") return props.customizeActive;
    return undefined;
  };
  const selectPosition = (mode: DetailPosition) => {
    if (props.edit) props.edit({kind: "position", mode});
    else if (mode === "dockedLeft" || mode === "dockedRight" || mode === "floatingCenter" || mode === "fullFloating") {
      props.onSidebarModeChange?.(mode);
    }
  };
  const positionItems = () => positions.map(([mode, key]) =>
    !props.edit && (mode === "floatingLeft" || mode === "floatingRight" || mode === "domeSheet") ? null :
      <MenuItem testID={`detail-position-${mode}`} label={tr(key)}
        role="menuitemradio" checked={position() === mode} onSelect={() => selectPosition(mode)} />);
  const activate = (id: PtiloDetailToolbarActionId) => {
    switch (id) {
      case "pin":
        if (props.edit) props.edit({kind: "pin"});
        else props.onSidebarModeChange?.(pinned() ? "fullFloating" : "dockedRight");
        break;
      case "bubble": props.onPopDetail?.(); break;
      case "danmaku": props.toggleDanmaku?.(); break;
      case "customize": props.onOpenInspector("customize"); break;
      case "close": props.onClose(); break;
      case "layout": props.onCycleLayout(); break;
    }
  };
  const menuLayout = () => !!(props.edit || props.onSidebarModeChange);
  const inlineAction = (id: PtiloDetailToolbarActionId, index: number, shaped: boolean) => {
    const label = () => tr(actionLabels[id]);
    const size = () => compact() ? 28 : 30;
    const glyph = () => <Icon source={icon(id)} size={16}
      color={selected(id) ? s().onSecondaryContainer : s().onSurfaceVariant}/>;
    if (id === "layout" && menuLayout()) {
      return <Menu testID="detail-position-menu" presentation="auto" align="end"
        open={positionsOpen()} onOpenChange={e => positionsOpen.set(e.open)}
        trigger={<IconButton testID="detail-quick-strip-layout-btn" size={size()} variant="tonal"
          shape={shaped ? "square" : "round"} accessibilityLabel={label()}
          accessibilityState={{expanded: positionsOpen()}}>{glyph()}</IconButton>}>
        {positionItems()}
      </Menu>;
    }
    return <VenireSuperellipseConnectedItem
      testID={id === "bubble" ? "detail-quick-strip-pop-bubble" : `detail-quick-strip-${id}-btn`}
      index={index} count={tools().inline.length} selected={selected(id)}
      size={size()} outerRadius={shaped ? 9 : size() / 2} innerRadius={5}
      style={{paddingHorizontal: compact() ? 7 : 9}}
      fillColor={selected(id) ? s().secondaryContainer : s().surfaceContainerHigh}
      leadingIcon={glyph()} accessibilityLabel={label()}
      label={id === "pin" && !compact() ? tr(pinned() ? "detail.variant_docked" : "detail.variant_floating") : ""}
      onPress={() => activate(id)} />;
  };
  const overflowAction = (id: PtiloDetailToolbarActionId) => {
    const label = () => tr(actionLabels[id]);
    const leading = <Icon source={icon(id)} size={17} color="onSurfaceVariant"/>;
    if (id === "layout" && menuLayout()) {
      return <Submenu label={label()} leadingIcon={leading}>{positionItems()}</Submenu>;
    }
    return <MenuItem testID={`detail-more-${id}-btn`} label={label()} leadingIcon={leading}
      checked={selected(id)} onSelect={() => activate(id)}/>;
  };
  const toggleArtist = () => {
    if (inspectorActive()) props.onOpenInspector(props.customizeActive ? "customize" : "comments");
    else if (props.onToggleArtist?.()) return;
    else if (props.onOpenPixivArtist) props.onOpenPixivArtist();
    else props.onOpenInspector("comments");
  };
  const authorLabel = () => tr(inspectorActive() ? "detail.collapse_panel"
    : artistOpen() ? "detail.sidebar_collapse" : "detail.author_and_related");
  const authorFG = () => artistOpen() || inspectorActive() ? s().onPrimaryContainer : s().onSecondaryContainer;
  const tiny = () => width() < 330;
  return (
    <View testID={props.previewOnly ? "detail-preview-strip" : "detail-quick-strip-toolbar"}
      onLayout={e => { if (e.bounds.size.width > 0) width.set(e.bounds.size.width); }}
      onMouseMove={() => hoverTabs.set(true)} onMouseLeave={() => hoverTabs.set(false)}
      class="shrink-0"
      style={{ paddingHorizontal: side() ? 8 : 10, paddingTop: side() ? 6 : 0, paddingBottom: 4,
        backgroundColor: props.previewOnly || material.active("inspector") ? "transparent" : s().surface,
        pointerEvents: props.previewOnly ? "none" : "auto" }}>
      {props.zone?.().tabsMode === "inline" || (props.zone?.().tabsMode === "hover" && hoverTabs())
        ? props.inlineTabs?.() : null}
      {canExpand() && props.zone?.().showDragHandle !== false ? (
        <View testID="detail-quick-strip-handle" role="button" focusable
          accessibilityLabel={tr("detail.toggle_layout")} accessibilityState={{expanded: expanded()}}
          onPress={() => props.onToggleExpand?.()} class="h-[20px] items-center justify-center" style={{cursor: "pointer"}}>
          <View style={{width: expanded() ? 44 : 36, height: 4, borderRadius: 2,
            backgroundColor: expanded() ? detailHexAlpha(s().primary, 0.72) : detailHexAlpha(s().outlineVariant, 0.65),
            ...buildVenireTransitionStyle(motion(), "width, background-color")}}/>
        </View>
      ) : null}
      <View class="flex-row items-center gap-[6px]">
        <View testID="detail-quick-strip-author-pill" role="button" focusable
          accessibilityLabel={authorLabel()} accessibilityState={{expanded: artistOpen()}}
          onPress={toggleArtist} class="flex-row items-center gap-[4px] h-[32px] px-[8px]"
          style={{minWidth: 0, maxWidth: Math.min(124, width() * 0.24), cursor: "pointer",
            backgroundColor: artistOpen() || inspectorActive() ? s().primaryContainer : s().secondaryContainer,
            borderRadius: artistOpen() ? 12 : 18, borderWidth: 1, borderColor: detailHexAlpha(authorFG(), 0.1),
            ...buildVenireTransitionStyle(motion(), "border-radius, background-color")}}>
          <Icon source={artistOpen() || inspectorActive() ? CHEVRON_LEFT : PERSON} size={14} color={authorFG()}/>
          {!tiny() ? <Text class="text-[12px] font-bold line-clamp-1"
            style={{color: authorFG(), flexShrink: 1, minWidth: 0, textOverflow: "ellipsis"}}>{authorLabel()}</Text> : null}
          {!tiny() && !artistOpen() && !inspectorActive() ? <Icon source={CHEVRON_RIGHT} size={14} color={authorFG()}/> : null}
        </View>
        {props.onDownload ? <DetailDownloadButton onDownload={props.onDownload} downloadState={props.downloadState}/> : null}
        <Scroll testID="detail-quick-strip-window-group" horizontal scrollbar={false}
          style={{flex: 1, minWidth: 0, height: 36}} contentStyle={{alignItems: "center", gap: 2,
            flexDirection: "row", flexGrow: 1, justifyContent: "flex-end"}}>
          {tools().inline.map((rule, i) => inlineAction(rule.id, i, !!rule.shaped))}
        </Scroll>
        <View testID="detail-quick-strip-split-group" class="flex-row items-center gap-[2px] shrink-0">
          {props.onOpenReader ? (
            <View testID="detail-quick-strip-reader-btn" role="button" focusable
              accessibilityLabel={tr("detail.open_reader")} onPress={props.onOpenReader}
              class="flex-row items-center justify-center gap-[4px] px-[10px] h-[32px]"
              style={{cursor: "pointer", backgroundColor: s().primaryContainer,
                borderTopLeftRadius: 18, borderBottomLeftRadius: 18,
                borderTopRightRadius: canExpand() ? 6 : 18, borderBottomRightRadius: canExpand() ? 6 : 18}}>
              <DetailGlyph name="openBook" size={14} color={() => s().onPrimaryContainer}/>
              {!tiny() ? <Text class="text-[12px] font-bold" style={{color: s().onPrimaryContainer}}>{tr("detail.read")}</Text> : null}
            </View>
          ) : null}
          {canExpand() ? (
            <View testID="detail-quick-strip-more-toggle" role="button" focusable
              accessibilityLabel={tr(expanded() ? "detail.collapse" : "detail.more")}
              accessibilityState={{expanded: expanded()}} onPress={() => props.onToggleExpand?.()}
              class="flex-row items-center justify-center gap-[2px] px-[9px] h-[32px]"
              style={{cursor: "pointer", backgroundColor: expanded() ? s().tertiaryContainer : s().surfaceContainerHigh,
                borderTopLeftRadius: props.onOpenReader ? 6 : 18, borderBottomLeftRadius: props.onOpenReader ? 6 : 18,
                borderTopRightRadius: 18, borderBottomRightRadius: 18}}>
              {!tiny() ? <Text class="text-[12px] font-bold" style={{color: expanded() ? s().onTertiaryContainer : s().onSurfaceVariant}}>
                {tr(expanded() ? "detail.collapse" : "detail.more")}
              </Text> : null}
              <View style={{transform: [{rotate: expanded() ? 180 : 0}], ...buildVenireTransitionStyle(motion(), "transform")}}>
                <DetailGlyph name="chevronUp" size={15} color={() => expanded() ? s().onTertiaryContainer : s().onSurfaceVariant}/>
              </View>
            </View>
          ) : null}
        </View>
        <Menu testID="detail-quick-strip-more-menu" presentation="auto" align="end"
          open={moreMenuOpen()} onOpenChange={e => moreMenuOpen.set(e.open)}
          trigger={<IconButton size={32} testID="detail-quick-strip-overflow" variant="tonal"
            accessibilityLabel={tr(moreMenuOpen() ? "detail.collapse_more_menu" : "detail.expand_more_menu")}
            accessibilityState={{expanded: moreMenuOpen()}}>
            <Icon source={MORE_VERT} size={16} color={s().onSurfaceVariant}/>
          </IconButton>}>
          {tools().overflow.map(rule => overflowAction(rule.id))}
          <MenuItem testID="detail-more-comments-btn" checked={props.commentsActive}
            label={tr("detail.all_comments", {count: props.commentsCount})} onSelect={() => props.onOpenInspector("comments")}/>
          {props.onToggleModuleOrder ? <MenuItem testID="detail-more-module-order-btn"
            label={tr("detail.sidebar_module_order")} onSelect={props.onToggleModuleOrder}/> : null}
          {props.onToggleSidebarExpanded ? <MenuItem
            label={tr(props.sidebarExpanded?.() === false ? "detail.sidebar_expand" : "detail.sidebar_collapse")}
            onSelect={props.onToggleSidebarExpanded}/> : null}
        </Menu>
      </View>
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
