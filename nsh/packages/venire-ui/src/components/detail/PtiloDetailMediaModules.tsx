/**
 * `PtiloDetailMediaModules` — Bento module, carousel, tag groups, comments pane,
 * and related artwork shelf renderers for `PtiloImageDetailPage` (NSH-67).
 *
 * Reuses:
 * - `PtiloDetailMedia` (native pager, inline tabs and thumbnail strip)
 * - `PtiloDetailTagGroups` (grouped collapsible tags + lang toggle + batch ops)
 * - `PtiloDetailCommentsPane` (load/reply/like/send/load-more/empty/error)
 */

import { Image, linkedSignal, Scroll, signal, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Card, Icon, IconButton } from "nsh-m3";
import {
  CLOSE,
  REFRESH,
} from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { getPreloadNeighborIndices } from "../carousel/VenireGlobalCarousel";
import { PtiloDetailMedia } from "./PtiloDetailMedia";
import {
  clampPtiloDetailZoom,
  PTILO_DETAIL_ZOOM_BOUNDS,
  stepPtiloDetailRotation,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
  type PtiloImageLoadFrameConfig,
} from "./detail_customizer_contract";
import {
  detailHexAlpha,
  type DetailRelatedArtworkItem,
  type PtiloArtworkDetailData,
  type VenireDetailScheme,
} from "./detail_tokens";
import type { PtiloCommentFloorItem } from "./PtiloDetailCommentsAndSwipe";
import {
  PtiloDetailTagGroups,
  type ClassifiedDetailTag,
  type DetailTagInput,
  type TagDisplayMode,
} from "./PtiloDetailTagGroups";
import {
  VenireDetailBentoSectionHeader,
  VenireDetailBentoSurface,
} from "./VenireDetailBentoSurface";
import type { ReactionController } from "../reactions";
import { VenireDetailIdentityActionCard } from "./VenireDetailIdentityActionCard";
import {
  formatCompactCount,
  PtiloDetailArtworkShelf,
  PtiloDetailCommentsList,
} from "./PtiloDetailMediaModulesParts";

export {
  formatCompactCount,
  PtiloDetailArtworkShelf,
  PtiloDetailCommentsList,
  toCarouselItems,
  type PtiloDetailArtworkShelfProps,
  type PtiloDetailCommentsListProps,
} from "./PtiloDetailMediaModulesParts";

function toTagGroupInputs(artwork: PtiloArtworkDetailData): DetailTagInput[] {
  return artwork.tags.map((t) => ({
    name: t.label,
    translatedName: t.translatedLabel,
  }));
}

export interface PtiloDetailModuleCardProps {
  readonly moduleId: PtiloDetailModuleId;
  readonly artwork: PtiloArtworkDetailData;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly scheme: () => VenireDetailScheme;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly isTranslated?: () => boolean;
  readonly selectedTags?: () => readonly string[];
  readonly favoriteTags?: readonly string[];
  readonly mutedTags?: readonly string[];
  readonly heartBounceProgress?: () => number;
  readonly isCommentsLoading?: () => boolean;
  readonly commentsError?: () => string | null;
  readonly onRetryComments?: () => void;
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
  readonly onToggleBookmark: () => void;
  readonly onToggleFollow: () => void;
  readonly onToggleKeep?: () => void;
  readonly onToggleWatchLater?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onPopDetail?: () => void;
  readonly onOpenBubbleArtist?: () => void;
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onToggleTag?: (tagLabel: string) => void;
  readonly onCopyTag?: (tagText: string) => void;
  readonly onBatchSearchTags?: (query: string) => void;
  readonly onBatchFavoriteTags?: (tags: string[]) => void;
  readonly onBatchMuteTags?: (tags: string[]) => void;
  readonly onDownload?: () => void;
  readonly downloadState?: () => "idle" | "pending" | "ready" | "failed";
  readonly onOpenReader?: () => void;
  readonly reactionController?: ReactionController;
  readonly onOpenCommentsInspector: () => void;
}

export function PtiloDetailModuleCard(props: PtiloDetailModuleCardProps) {
  const { artwork } = props;
  switch (props.moduleId) {
    case "identity":
      return (
        <VenireDetailIdentityActionCard
          comic={Boolean(artwork.breezePluginId)}
          title={artwork.title}
          artistName={artwork.artistName}
          artistHandle={artwork.artistHandle}
          artistInitial={artwork.artistInitial}
          artistAccentHex={artwork.artistAccentHex}
          sourceLabel={artwork.sourceLabel}
          seriesTitle={artwork.seriesTitle}
          pixivUserId={artwork.pixivUserId}
          isBookmarked={props.isBookmarked}
          isFollowed={props.isFollowed}
          isKept={props.isKept}
          isWatchLater={props.isWatchLater}
          isTranslated={props.isTranslated}
          heartBounceProgress={props.heartBounceProgress}
          isDark={props.isDark}
          themeMode={props.themeMode}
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
          onDownload={props.onDownload}
          downloadState={props.downloadState}
          onOpenReader={props.onOpenReader}
          artworkId={artwork.id}
          reactionController={props.reactionController}
        />
      );
    case "tags": {
      if (artwork.tags.length === 0) {
        return (
          <VenireDetailBentoSurface
            variant="tags"
            padding={14}
            isDark={props.isDark}
            themeMode={props.themeMode}
          >
            <VenireDetailBentoSectionHeader
              title={tr("detail.tags")}
              countText="0"
              accentColor={props.scheme().primary}
              isDark={props.isDark}
              themeMode={props.themeMode}
            />
            <Text class="mt-[10px] text-[12px] leading-[17px]" style={{ color: props.scheme().onSurfaceVariant }}>
              {tr("detail.no_tags")}
            </Text>
          </VenireDetailBentoSurface>
        );
      }
      const mode: TagDisplayMode | undefined =
        props.isTranslated !== undefined
          ? props.isTranslated()
            ? "translated"
            : "original"
          : undefined;
      return (
        <PtiloDetailTagGroups
          title={tr("detail.tags")}
          tags={toTagGroupInputs(artwork)}
          favoriteTags={artwork.breezePluginId ? artwork.tags.filter(t => t.tone === "favorite").map(t => t.label) : props.favoriteTags}
          mutedTags={props.mutedTags}
          displayMode={mode}
          selectedTags={props.selectedTags?.()}
          onDisplayModeChange={() => props.onToggleTranslate?.()}
          onTapTag={(tag: ClassifiedDetailTag) => props.onToggleTag?.(artwork.breezePluginId ? tag.name : tag.key)}
          onClearSelection={() => props.selectedTags?.().forEach(tag => props.onToggleTag?.(tag))}
          onCopyTag={props.onCopyTag}
          onBatchSearch={props.onBatchSearchTags}
          onBatchFavorite={props.onBatchFavoriteTags}
          onBatchMute={props.onBatchMuteTags}
        />
      );
    }
    case "comments":
      if (artwork.breezePluginId && !artwork.breezeComments) return null;
      return (
        <VenireDetailBentoSurface
          variant="comments"
          padding={14}
          isDark={props.isDark}
          themeMode={props.themeMode}
        >
          <VenireDetailBentoSectionHeader
            title={tr("detail.intro_and_comments")}
            countText={`${props.commentsFloors ? props.commentsFloors().length : (artwork.comments?.length ?? 0)}`}
            accentColor={props.scheme().secondary}
            trailingLabel={tr("common.all")}
            trailingIcon="chevronRight"
            onTrailingPress={props.onOpenCommentsInspector}
            isDark={props.isDark}
            themeMode={props.themeMode}
          />
          {artwork.description ? (
            <Text class="mt-[10px] mb-[8px] text-[13px] leading-[19px]" style={{ color: props.scheme().onSurfaceVariant }}>
              {artwork.description}
            </Text>
          ) : (
            <View class="h-[8px]" />
          )}
          <PtiloDetailCommentsList
            artwork={artwork}
            scheme={props.scheme}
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
          />
        </VenireDetailBentoSurface>
      );
    case "artistMore":
      return (
        <PtiloDetailArtworkShelf
          title={tr("detail.more_by_artist")}
          items={artwork.artistWorks ?? []}
          emptyLabel={tr("detail.no_more_by_artist")}
          errorText={props.artistWorksError?.()}
          onRetry={props.onRetryArtistWorks}
          onOpenArtwork={props.onOpenArtwork}
          scheme={props.scheme}
          isDark={props.isDark}
          themeMode={props.themeMode}
        />
      );
    case "related":
      return (
        <PtiloDetailArtworkShelf
          title={tr("detail.related_works")}
          items={artwork.relatedWorks ?? []}
          emptyLabel={tr("detail.no_related_works")}
          errorText={props.relatedWorksError?.()}
          onRetry={props.onRetryRelatedWorks}
          onOpenArtwork={props.onOpenArtwork}
          scheme={props.scheme}
          isDark={props.isDark}
          themeMode={props.themeMode}
        />
      );
    case "stats":
      return (
        <VenireDetailBentoSurface
          variant="stats"
          padding={14}
          isDark={props.isDark}
          themeMode={props.themeMode}
        >
          <VenireDetailBentoSectionHeader
            title={tr("detail.artwork_info")}
            countText={artwork.resolution}
            accentColor={props.scheme().tertiary}
            isDark={props.isDark}
            themeMode={props.themeMode}
          />
          <View class="mt-[10px] flex-row flex-wrap gap-[8px]">
            {[
              { label: tr("detail.stat_views"), value: formatCompactCount(artwork.views) },
              {
                label: tr("detail.stat_likes"),
                value: artwork.likes !== undefined ? formatCompactCount(artwork.likes) : "—",
              },
              { label: tr("detail.stat_bookmarks"), value: formatCompactCount(artwork.bookmarks) },
              { label: tr("detail.stat_date"), value: artwork.publishDate },
              ...(artwork.sourceLabel ? [{ label: artwork.sourceLabel, value: artwork.id.split(":").pop() }] : []),
            ].map((stat) => (
              <Card
                variant="filled"
                style={{
                  flex: 1,
                  minWidth: 88,
                  paddingVertical: 8,
                  paddingHorizontal: 6,
                  alignItems: "center",
                }}
              >
                <Text
                  class="text-[13px] leading-[17px] font-extrabold"
                  style={{ color: props.scheme().onSurface, textOverflow: "ellipsis", maxWidth: "100%" }}
                >
                  {stat.value}
                </Text>
                <Text
                  class="mt-[2px] text-[10px] leading-[13px] font-medium"
                  style={{ color: props.scheme().onSurfaceVariant, textOverflow: "ellipsis", maxWidth: "100%" }}
                >
                  {stat.label}
                </Text>
              </Card>
            ))}
          </View>
        </VenireDetailBentoSurface>
      );
    default:
      return null;
  }
}

export interface PtiloDetailMediaStageProps {
  readonly onImageWheel?: (e: import("nsh").WheelEvent) => void;
  readonly artwork: PtiloArtworkDetailData;
  readonly activePage: () => number;
  readonly mediaHeight?: number;
  readonly imageAt?: (index: number) => string | import("nsh").ImageAsset | undefined;
  readonly imageFailed?: (index: number) => boolean;
  readonly retryImage?: (index: number) => void;
  readonly safePageIndex: () => number;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly scheme: () => VenireDetailScheme;
  readonly wideLayout: boolean;
  readonly desktopMode: () => PtiloDetailDesktopLayoutMode;
  readonly mobileMode: () => PtiloDetailMobileLayoutMode;
  readonly zoom: () => number;
  readonly rotationDeg?: () => number;
  readonly imageLoadFrame?: () => PtiloImageLoadFrameConfig;
  readonly coverLoadError?: () => boolean;
  readonly onRetryCover?: () => void;
  readonly resolveUgoira?: (illustId: number) => Promise<import("./ptilo_detail_ugoira_player_parts").UgoiraResolvedGif | null>;
  readonly onSelectPage: (index: number) => void;
  readonly onPreloadPageIndices?: (indices: readonly number[]) => void;
  readonly onDoubleTapZoom: () => void;
  readonly onOpenReader?: (index: number) => void;
  readonly onZoomChange?: (zoom: number) => void;
  readonly onRotateStep?: (nextDeg: number) => void;
}

export function PtiloDetailMediaStage(props: PtiloDetailMediaStageProps) {
  const { artwork } = props;
  const localZoom = signal(props.zoom());
  const effectiveZoom = () => (props.onZoomChange ? props.zoom() : localZoom());
  const applyZoom = (next: number) => {
    const clamped = clampPtiloDetailZoom(next);
    if (props.onZoomChange) {
      props.onZoomChange(clamped);
    } else {
      localZoom.set(clamped);
    }
  };
  const height = () => props.mediaHeight ?? (props.wideLayout ? 420 : 280);
  const image = (i: number) => props.imageAt?.(i) ?? artwork.pageImages?.[i];
  const grid = signal(false);
  const tools = linkedSignal(() => {
    props.safePageIndex();
    return false;
  });
  const select = (index: number) => {
    props.onSelectPage(index);
    if (!artwork.breezePreviewExtern && props.onPreloadPageIndices) {
      props.onPreloadPageIndices(getPreloadNeighborIndices(index, artwork.pageCount, 1, false));
    }
    grid.set(false);
  };
  return (
    <View class="relative">
      <PtiloDetailMedia
        onImageWheel={props.onImageWheel}
        onImageTools={() => tools.set(true)}
        count={artwork.pageCount}
        resolution={props.artwork.resolution}
        height={height()}
        active={props.safePageIndex}
        image={image}
        preloadThumbnails={artwork.breezePreviewExtern ? props.onPreloadPageIndices : undefined}
        mediaAt={(i) => props.artwork.mediaItems?.[i]}
        resolveUgoira={props.resolveUgoira}
        failed={props.imageFailed ?? (i => i === props.safePageIndex() && Boolean(props.coverLoadError?.()))}
        retry={props.retryImage ?? props.onRetryCover}
        scheme={props.scheme}
        select={select}
        open={() => {
          if (tools()) tools.set(false);
          else props.onOpenReader?.(props.safePageIndex());
        }}
        showGrid={() => { tools.set(false); grid.set(true); }}
        onDoubleTap={props.onOpenReader ? undefined : props.onDoubleTapZoom}
        zoom={effectiveZoom}
        rotation={props.rotationDeg}
        imageLoadFrame={props.imageLoadFrame}
      />
      {tools() ? (
        <View testID="detail-zoom-controls" class="absolute right-[10px] flex-row items-center rounded-full"
          style={{ bottom: artwork.pageCount > 1 ? 72 : 8,
            backgroundColor: detailHexAlpha(props.scheme().surfaceContainer, 0.92) }}>
          <Button
            testID="detail-zoom-out-btn"
            variant="text"
            size="small"
            label="−"
            disabled={effectiveZoom() <= PTILO_DETAIL_ZOOM_BOUNDS.min}
            accessibilityLabel={tr("detail.zoom_out")}
            accessibilityState={{ disabled: effectiveZoom() <= PTILO_DETAIL_ZOOM_BOUNDS.min }}
            onPress={() => applyZoom(effectiveZoom() - 0.25)}
          />
          <Button
            testID="detail-zoom-reset-btn"
            variant="tonal"
            size="small"
            label={`${Math.round(effectiveZoom() * 100)}%`}
            accessibilityLabel={tr("detail.zoom_reset")}
            accessibilityState={{ selected: effectiveZoom() === PTILO_DETAIL_ZOOM_BOUNDS.default }}
            onPress={() => applyZoom(PTILO_DETAIL_ZOOM_BOUNDS.default)}
          />
          <Button
            testID="detail-zoom-in-btn"
            variant="text"
            size="small"
            label="+"
            disabled={effectiveZoom() >= PTILO_DETAIL_ZOOM_BOUNDS.max}
            accessibilityLabel={tr("detail.zoom_in")}
            accessibilityState={{ disabled: effectiveZoom() >= PTILO_DETAIL_ZOOM_BOUNDS.max }}
            onPress={() => applyZoom(effectiveZoom() + 0.25)}
          />
          {props.onRotateStep ? (
            <IconButton
              testID="detail-rotate-btn"
              variant="text"
              size="small"
              accessibilityLabel={tr("detail.rotate_cw")}
              onPress={() => props.onRotateStep?.(stepPtiloDetailRotation(props.rotationDeg?.() ?? 0, 90))}
            >
              <Icon source={REFRESH} size={15} color={props.scheme().onSurfaceVariant} />
            </IconButton>
          ) : null}
          <IconButton variant="text" size="small" testID="detail-close-image-tools"
            accessibilityLabel={tr("detail.close_panel")} onPress={() => tools.set(false)}>
            <Icon source={CLOSE} size={16} color={props.scheme().onSurface} />
          </IconButton>
        </View>
      ) : null}
      {grid() ? (
        <View class="absolute inset-0 p-[8px] rounded-[20px]" style={{backgroundColor: props.scheme().surfaceContainer}}>
          <View class="flex-row items-center justify-between">
            <Text style={{color: props.scheme().onSurface}}>{tr("detail.page_grid")}</Text>
            <IconButton variant="text" size="small" accessibilityLabel={tr("detail.close_panel")} onPress={() => grid.set(false)}>
              <Icon source={CLOSE} size={16} color={props.scheme().onSurface}/>
            </IconButton>
          </View>
          <Scroll class="flex-1">
            <View class="flex-row flex-wrap gap-[6px]">
              {Array.from({length: artwork.pageCount}, (_, i) => (
                <View testID={`detail-grid-${i}`} onPress={() => select(i)}
                  accessibilityLabel={tr("detail.switch_to_page_a11y", {page: i+1})}
                  accessibilityState={{selected: i === props.safePageIndex()}}
                  class="w-[74px] h-[74px] items-center justify-center rounded-[14px] overflow-hidden"
                  style={{backgroundColor: props.scheme().surfaceContainerHigh, borderWidth: 2,
                    borderColor: i === props.safePageIndex() ? props.scheme().primary : props.scheme().outlineVariant}}>
                  {image(i) ? <Image class="w-full h-full object-cover" src={image(i)!} /> : null}
                  <Text class="absolute rounded-full px-[6px]" style={{color: props.scheme().onSurface,
                    backgroundColor: detailHexAlpha(props.scheme().surface, 0.8)}}>{i+1}</Text>
                </View>
              ))}
            </View>
          </Scroll>
        </View>
      ) : null}
    </View>
  );
}
