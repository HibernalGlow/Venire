/**
 * `PtiloImageDetailPageParts` — Extracted cohesive UI blocks, toolbar,
 * action specs, and props contract for `PtiloImageDetailPage.tsx` (V29-R176 split).
 */

import { Scroll, Text, View, type JSX } from "nsh";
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
import { detailToolbarLabel } from "./PtiloDetailInspectorPanel";
import type {
  detailSchemeFromExpressiveColors,
  DetailRelatedArtworkItem,
  PtiloArtworkDetailData,
} from "./detail_tokens";
import type { PtiloCommentFloorItem } from "./PtiloDetailCommentsAndSwipe";
import type { PtiloDetailSidebarMode } from "./PtiloDetailSidebarModes";
import type { PtiloDetailModuleEntry } from "./PtiloDetailSidebarTabsAndOrder";

type DetailColorScheme = ReturnType<typeof detailSchemeFromExpressiveColors>;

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

export function sideDrawerVariantLabel(variant: string): string {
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

export const PTILO_DETAIL_DIAL_ACTION_SPECS: readonly VenireControlDialActionSpec<PtiloDetailDialActionId>[] = [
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

export interface PtiloDetailToolbarProps {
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
  return (
    <View
      testID="detail-toolbar"
      class="h-[52px] px-[12px] flex-row items-center justify-between gap-[8px]"
      style={{ backgroundColor: props.scheme().surfaceContainerLow }}
    >
      <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 1, minWidth: 0 }}>
        <IconButton
          accessibilityLabel={tr("common.back")}
          variant="tonal"
          size="small"
          onPress={props.onBackClose}
        >
          <Icon source={CHEVRON_LEFT} size={18} color={props.scheme().onSurface} />
        </IconButton>
        <Text
          class="text-[16px] leading-[22px] font-extrabold"
          style={{ color: props.scheme().onSurface, textOverflow: "ellipsis", flexShrink: 1, minWidth: 0 }}
        >
          {tr("detail.artwork_detail")}
        </Text>
      </View>
      <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 0 }}>
        <Chip
          variant="assist"
          label={props.wideLayout ? `${props.pageCount}P · ${props.resolution}` : `${props.pageCount}P`}
        />
        {props.primaryActions.map((rule) => {
          if (rule.id === "customize") {
            const active = props.customizeActive;
            return (
              <IconButton
                testID="detail-customize-toggle"
                accessibilityLabel={tr("detail.customize_detail")}
                accessibilityState={{ selected: active }}
                variant={active ? "filled" : "tonal"}
                size="small"
                onPress={() => props.onOpenInspector("customize")}
              >
                <Icon
                  source={active ? CLOSE : SETTINGS}
                  size={16}
                  color={active ? "onPrimary" : "onSecondaryContainer"}
                />
              </IconButton>
            );
          }
          if (rule.id === "layout") {
            return (
              <IconButton
                accessibilityLabel={tr("detail.toggle_layout")}
                variant="text"
                size="small"
                onPress={props.onCycleLayout}
              >
                <Icon source={LAYERS} size={16} color={props.scheme().onSurfaceVariant} />
              </IconButton>
            );
          }
          if (rule.id === "close") {
            return (
              <IconButton
                accessibilityLabel={tr("detail.close_detail")}
                variant="text"
                size="small"
                onPress={props.onBackClose}
              >
                <Icon source={CLOSE} size={16} color={props.scheme().onSurfaceVariant} />
              </IconButton>
            );
          }
          const iconMap: Record<string, string> = { pin: STAR, bubble: DASHBOARD, danmaku: LIST };
          return (
            <IconButton
              accessibilityLabel={detailToolbarLabel(rule.id)}
              variant="text"
              size="small"
              onPress={() => props.onOpenInspector("comments")}
            >
              <Icon source={iconMap[rule.id] ?? TAG} size={16} color={props.scheme().onSurfaceVariant} />
            </IconButton>
          );
        })}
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
    <Scroll class="flex-1">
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
