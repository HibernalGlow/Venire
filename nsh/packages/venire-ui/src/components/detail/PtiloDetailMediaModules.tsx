/**
 * `PtiloDetailMediaModules` — Bento module, carousel, tag groups, comments pane,
 * and related artwork shelf renderers for `PtiloImageDetailPage` (NSH-67).
 *
 * Reuses:
 * - `VenireGlobalCarousel` (multi-image carousel + preload + error/empty/retry)
 * - `PtiloDetailTagGroups` (grouped collapsible tags + lang toggle + batch ops)
 * - `PtiloDetailCommentsPane` (load/reply/like/send/load-more/empty/error)
 */

import { Image, signal, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Card, Icon, IconButton } from "nsh-m3";
import {
  CLOSE,
  LAYERS,
  REFRESH,
} from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { VenireGlobalCarousel } from "../carousel/VenireGlobalCarousel";
import {
  clampPtiloDetailZoom,
  formatPtiloDetailMediaA11yLabel,
  PTILO_DETAIL_ZOOM_BOUNDS,
  stepPtiloDetailRotation,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
} from "./detail_customizer_contract";
import {
  detailHexAlpha,
  getDetailThumbnailFallbackTints,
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
import { VenireDetailIdentityActionCard } from "./VenireDetailIdentityActionCard";
import {
  formatCompactCount,
  PtiloDetailArtworkShelf,
  PtiloDetailCommentsList,
  toCarouselItems,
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
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onToggleTag?: (tagLabel: string) => void;
  readonly onCopyTag?: (tagText: string) => void;
  readonly onBatchSearchTags?: (query: string) => void;
  readonly onBatchFavoriteTags?: (tags: string[]) => void;
  readonly onBatchMuteTags?: (tags: string[]) => void;
  readonly onDownload?: () => void;
  readonly onOpenReader?: () => void;
  readonly onOpenCommentsInspector: () => void;
}

export function PtiloDetailModuleCard(props: PtiloDetailModuleCardProps) {
  const { artwork } = props;
  switch (props.moduleId) {
    case "identity":
      return (
        <VenireDetailIdentityActionCard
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
          onOpenPixivArtist={props.onOpenPixivArtist}
          onOpenInBrowser={props.onOpenInBrowser}
          onToggleTranslate={props.onToggleTranslate}
          onDownload={props.onDownload}
          onOpenReader={props.onOpenReader}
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
          favoriteTags={props.favoriteTags}
          mutedTags={props.mutedTags}
          displayMode={mode}
          selectedTags={props.selectedTags?.()}
          onDisplayModeChange={() => props.onToggleTranslate?.()}
          onTapTag={(tag: ClassifiedDetailTag) => props.onToggleTag?.(tag.name)}
          onCopyTag={props.onCopyTag}
          onBatchSearch={props.onBatchSearchTags}
          onBatchFavorite={props.onBatchFavoriteTags}
          onBatchMute={props.onBatchMuteTags}
        />
      );
    }
    case "comments":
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
            ].map((stat) => (
              <Card
                variant="filled"
                style={{
                  flex: 1,
                  minWidth: 0,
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
  readonly artwork: PtiloArtworkDetailData;
  readonly activePage: () => number;
  readonly safePageIndex: () => number;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly scheme: () => VenireDetailScheme;
  readonly wideLayout: boolean;
  readonly desktopMode: () => PtiloDetailDesktopLayoutMode;
  readonly mobileMode: () => PtiloDetailMobileLayoutMode;
  readonly zoom: () => number;
  readonly rotationDeg?: () => number;
  readonly coverLoadError?: () => boolean;
  readonly onRetryCover?: () => void;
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
  const stageHeight = () =>
    props.wideLayout
      ? props.desktopMode() === "expanded"
        ? 480
        : 420
      : props.mobileMode() === "immersive"
        ? 360
        : 280;
  const pageTint = (idx: number) => {
    const tints = getDetailThumbnailFallbackTints(props.scheme());
    return artwork.pageColors?.[idx] ?? tints[idx % tints.length];
  };
  let lastTap = 0;

  const renderPageCanvas = (idx: number) => {
    const pageUri = artwork.pageImages?.[idx];
    return (
      <View
        onClick={() => {
          if (props.onOpenReader) return props.onOpenReader(idx);
          const now = Date.now();
          if (now - lastTap < 300) props.onDoubleTapZoom();
          lastTap = now;
        }}
        accessibilityLabel={formatPtiloDetailMediaA11yLabel({
          title: artwork.title,
          pageIndex: idx,
          pageCount: artwork.pageCount,
          zoom: effectiveZoom(),
          rotationDeg: props.rotationDeg?.(),
        })}
        accessibilityState={{ disabled: false }}
        class="w-full overflow-hidden items-center justify-center relative"
        style={{ cursor: "pointer",
          height: stageHeight(),
          borderRadius: 20,
          backgroundColor: pageTint(idx),
        }}
      >
        {pageUri && !props.coverLoadError?.() ? (
          <Image src={pageUri} class="w-full h-full object-cover" />
        ) : (
          <View
            testID="detail-missing-cover"
            accessibilityLabel={tr("detail.missing_cover_a11y")}
            class="items-center justify-center gap-[8px] px-[16px]"
          >
            <View
              class="w-[56px] h-[56px] rounded-[18px] items-center justify-center"
              style={{ backgroundColor: detailHexAlpha(props.scheme().surfaceContainerLowest, 0.78) }}
            >
              <Icon source={LAYERS} size={24} color={props.scheme().onSurface} />
            </View>
            <Text
              class="text-[13px] leading-[18px] font-bold"
              style={{ color: props.scheme().onSurface, textOverflow: "ellipsis", maxWidth: "100%", flexShrink: 1 }}
            >
              {props.coverLoadError?.()
                ? artwork.pageCount > 1
                  ? tr("detail.page_load_failed", { page: idx + 1, total: artwork.pageCount })
                  : tr("detail.cover_load_failed")
                : `${artwork.title} · P${idx + 1}`}
            </Text>
            {props.coverLoadError?.() && props.onRetryCover ? (
              <Button
                variant="tonal"
                size="small"
                label={artwork.pageCount > 1 ? tr("detail.retry_page", { page: idx + 1 }) : tr("detail.retry_cover")}
                accessibilityLabel={
                  artwork.pageCount > 1
                    ? tr("detail.retry_page_a11y", { page: idx + 1, total: artwork.pageCount })
                    : tr("detail.retry_cover_a11y")
                }
                onPress={props.onRetryCover}
              />
            ) : null}
          </View>
        )}
        <View
          accessibilityLabel={tr("detail.page_of_total_a11y", { page: idx + 1, total: Math.max(1, artwork.pageCount) })}
          class="absolute right-[10px] top-[10px] px-[8px] py-[3px] rounded-full"
          style={{ backgroundColor: detailHexAlpha(props.scheme().surfaceContainerHighest, 0.88) }}
        >
          <Text class="text-[11px] leading-[14px] font-bold" style={{ color: props.scheme().onSurface }}>
            {`${idx + 1} / ${Math.max(1, artwork.pageCount)}`}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <VenireDetailBentoSurface
      variant="gallery"
      padding={12}
      isDark={props.isDark}
      themeMode={props.themeMode}
    >
      {artwork.pageCount > 1 ? (
        <VenireGlobalCarousel
          items={toCarouselItems(artwork)}
          activeIndex={props.safePageIndex()}
          indicatorMode="dots"
          showArrows={true}
          showThumbnails={true}
          aspectHeight={stageHeight()}
          error={props.coverLoadError?.() ? tr("detail.page_load_failed", { page: props.safePageIndex() + 1, total: artwork.pageCount }) : null}
          errorRetryLabel={tr("detail.retry_page", { page: props.safePageIndex() + 1 })}
          emptyLabel={tr("detail.no_preview_images")}
          accessibilityLabel={tr("detail.carousel_a11y", { title: artwork.title })}
          renderSlide={(_item, idx) => renderPageCanvas(idx)}
          onIndexChange={(idx) => props.onSelectPage(idx)}
          onPreloadIndices={props.onPreloadPageIndices}
          onRetry={props.onRetryCover}
        />
      ) : (
        renderPageCanvas(props.safePageIndex())
      )}

      {/* Explicit zoom & rotation controls */}
      <View
        testID="detail-zoom-controls"
        class="mt-[8px] flex-row flex-wrap items-center justify-center gap-[6px]"
      >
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
        {props.coverLoadError?.() && props.onRetryCover ? (
          <IconButton
            variant="text"
            size="small"
            accessibilityLabel={tr("detail.retry_clear_error")}
            onPress={props.onRetryCover}
          >
            <Icon source={CLOSE} size={14} color={props.scheme().error} />
          </IconButton>
        ) : null}
      </View>
    </VenireDetailBentoSurface>
  );
}
