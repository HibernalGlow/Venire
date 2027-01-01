/**
 * `PtiloDetailMediaModules` — Bento module, carousel, tag groups, comments pane,
 * and related artwork shelf renderers for `PtiloImageDetailPage` (NSH-67).
 *
 * Reuses:
 * - `PtiloDetailMedia` (native pager, inline tabs and thumbnail strip)
 * - `PtiloDetailTagGroups` (grouped collapsible tags + lang toggle + batch ops)
 * - `PtiloDetailCommentsPane` (load/reply/like/send/load-more/empty/error)
 */

import { computed, Image, linkedSignal, List, type ListRef, signal, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Icon, IconButton } from "nsh-m3";
import {
  CLOSE,
  REFRESH,
} from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import type { VenireCarouselSwipeConfig } from "../carousel/venire_carousel_layout";
import { getPreloadNeighborIndices } from "../carousel/VenireGlobalCarousel";
import { PtiloDetailMedia, detailPageLimit } from "./PtiloDetailMedia";
import { DetailStageContext } from "./PtiloDetailStageContext";
import { detailGridColumns } from "./PtiloDetailSpatialMetrics";
import { PtiloDetailDanmaku, type DetailDanmakuLine, type DetailDanmakuPaint } from "./PtiloDetailDanmaku";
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
  type DetailCommentItem,
  type DetailRelatedArtworkItem,
  type PtiloArtworkDetailData,
  type VenireDetailScheme,
} from "./detail_tokens";
import type { PtiloCommentFloorItem } from "./PtiloDetailCommentsAndSwipe";
import {
  PtiloDetailTagGroups,
  type ClassifiedDetailTag,
  type DetailTagInput,
} from "./PtiloDetailTagGroups";
import { DetailGlyph } from "./DetailGlyph";
import {
  VenireDetailBentoSectionHeader,
  VenireDetailBentoSurface,
  VenireDetailMiniPill,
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

function toTagGroupInputs(artwork: PtiloArtworkDetailData, translation?: import("./detail_translation").DetailTranslation): DetailTagInput[] {
  return artwork.tags.map((t,index) => ({
    origin: translation?.tagOrigin?.(index)?.source,
    provider: translation?.tagOrigin?.(index)?.provider ?? undefined,
    name: t.label,
    translatedName: t.translatedLabel,
  }));
}

export interface PtiloDetailModuleCardProps {
  readonly moduleId: PtiloDetailModuleId;
  readonly groupTags?: boolean;
  readonly artwork: PtiloArtworkDetailData;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly scheme: () => VenireDetailScheme;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly translation?: import("./detail_translation").DetailTranslation;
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
  readonly onInspectTagMeaning?: (tag: string) => void;
  readonly onToggleFavoriteTag?: (tag: string) => void;
  readonly onToggleMuteTag?: (tag: string) => void;
  readonly onSearchTagFromMenu?: (tag: string) => void;
  readonly buildTagCopyUrl?: (cleanTag: string, siteId?: string) => string | null;
  readonly customTagMenuItems?: (
    tag: ClassifiedDetailTag,
  ) => readonly import("../dialogs/ptilo_dialog_models").PtiloTagActionMenuItemSpec[];
  readonly extraTagMenuItems?: (
    tag: ClassifiedDetailTag,
  ) => readonly import("../dialogs/ptilo_dialog_models").PtiloTagActionMenuItemSpec[];
  readonly onCopyTag?: (tagText: string) => void;
  readonly onBatchSearchTags?: (query: string) => void;
  readonly onBatchFavoriteTags?: (tags: string[]) => void;
  readonly onBatchMuteTags?: (tags: string[]) => void;
  readonly onDownload?: () => void;
  readonly onArtworkDrag?:()=>void;
  readonly downloadFeedback?:import("./ptilo_detail_download_feedback").DownloadFeedback;
  readonly downloadState?: () => "idle" | "pending" | "ready" | "failed";
  readonly onOpenReader?: () => void;
  readonly tagProjection?: () => import("./PtiloDetailTagGroups").DetailTagProjection | undefined;
  readonly reactionController?: ReactionController;
  readonly onOpenCommentsInspector: () => void;
  readonly tabsSlot?: () => import("nsh").JSX.Element | null;
  readonly tabsCount?: () => number;
}

export function PtiloDetailModuleCard(props: PtiloDetailModuleCardProps) {
  const { artwork } = props;
  const display = () => props.translation?.displayed() ?? artwork;
  switch (props.moduleId) {
    case "tabs": {
      if (!props.tabsSlot) return null;
      const count = () => props.tabsCount?.() ?? 0;
      return (
        <VenireDetailBentoSurface
          variant="stats"
          padding={10}
          isDark={props.isDark}
          themeMode={props.themeMode}
        >
          <View testID="detail-module-tabs" class="flex-col gap-[6px]">
            <VenireDetailBentoSectionHeader
              title={tr("detail.panel_tabs")}
              countText={count() > 0 ? String(count()) : undefined}
              accentColor={props.scheme().primary}
              isDark={props.isDark}
              themeMode={props.themeMode}
            />
            {props.tabsSlot?.()}
          </View>
        </VenireDetailBentoSurface>
      );
    }
    case "identity":
      return (
        <VenireDetailIdentityActionCard
          comic={Boolean(artwork.breezePluginId)}
          title={display().title} translation={props.translation}
          artistName={display().artistName}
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
          onArtworkDrag={props.onArtworkDrag} onDownload={props.onDownload}
          downloadState={props.downloadState} downloadFeedback={props.downloadFeedback}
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
      return (
        <PtiloDetailTagGroups tagProjection={props.tagProjection}
          title={tr("detail.tags")}
          tags={toTagGroupInputs(display(),props.translation)} groupByCategory={props.groupTags}
          siteId={artwork.breezePluginId ? artwork.breezePluginId : artwork.sourceLabel}
          favoriteTags={artwork.breezePluginId ? artwork.tags.filter(t => t.tone === "favorite").map(t => t.label) : props.favoriteTags}
          mutedTags={props.mutedTags}
          displayMode={props.translation?.mode() === "originalOnly" ? "original" :
            props.translation?.tagsTranslated ? props.translation.tagsTranslated() ? "translated" : "original" :
            props.isTranslated ? props.isTranslated() ? "translated" : "original" : undefined}
          languageLocked={props.translation?.mode() === "originalOnly"}
          selectedTags={props.selectedTags?.()}
          buildCopyUrl={props.buildTagCopyUrl}
          customTagMenuItems={props.customTagMenuItems}
          extraTagMenuItems={props.extraTagMenuItems}
          onDisplayModeChange={props.translation?.toggleTags ?? props.onToggleTranslate}
          onInspectTagMeaning={props.onInspectTagMeaning}
          onToggleFavoriteTag={props.onToggleFavoriteTag}
          onToggleMuteTag={props.onToggleMuteTag}
          onSearchTagFromMenu={props.onSearchTagFromMenu}
          onTapTag={(tag: ClassifiedDetailTag) => props.onToggleTag?.(artwork.breezePluginId ? tag.name : tag.key)}
          onClearSelection={() => props.selectedTags?.().forEach(tag => props.onToggleTag?.(tag))}
          onCopyTag={props.onCopyTag}
          onBatchSearch={props.onBatchSearchTags}
          onBatchFavorite={props.onBatchFavoriteTags}
          onBatchMute={props.onBatchMuteTags}
        />
      );
    }
    case "comments": {
      if (artwork.breezePluginId && !artwork.breezeComments) return null;
      const floors = () => props.commentsFloors?.() ?? [];
      const previewItems = computed(() => {
        if (floors().length) return floors();
        const data = display(), rows = data.comments ?? [], order = data.commentPreviewOrder;
        return order && order.length === rows.length ? order.map(i=>rows[i]) : rows;
      });
      const count = () => previewItems().length;
      const errText = () => props.commentsError?.();
      const stage = DetailStageContext();
      let pager:ListRef|undefined, cursor=0;
      const cellWidth=signal(240);
      const openAuthor = (cm: PtiloCommentFloorItem | DetailCommentItem, author:string) => {
        const id = "userId" in cm ? cm.userId : cm.authorId;
        if (id && id > 0 && props.onOpenCommentUser) props.onOpenCommentUser(id,author);
        else props.onOpenCommentsInspector();
      };
      return <>{stage.compactComments() && !errText() && (count() || !props.isCommentsLoading?.()) ? (
        <View testID="ptilo_detail_comment_teaser" class="flex-row items-center gap-[8px] rounded-[16px] px-[10px]"
          style={{height:48,backgroundColor:props.scheme().surfaceContainerLow}}>
          {!count() ? <Button testID="ptilo_open_full_comments" variant="text"
            label={tr("detail.no_comments")} onPress={props.onOpenCommentsInspector}/> :
          <List<PtiloCommentFloorItem | DetailCommentItem> testID="ptilo_detail_comment_pager"
            horizontal pagingEnabled each={previewItems()} ref={node=>{pager=node;}}
            style={{flex:1,minWidth:0,height:48}} estimatedItemSize={cellWidth()}
            onLayout={e=>{if(e.bounds.size.width>0)cellWidth.set(e.bounds.size.width);}}
            viewabilityConfig={{itemVisibleThreshold:0.51}}
            onViewableItemsChange={e=>{if(e.viewableItems.length)cursor=e.viewableItems[0].index;}}>
            {item=>{
              const author=()=>{
                const cm=item();
                return "userName" in cm ? cm.userName.trim() || tr("detail.comment_user_fallback",{id:cm.userId}) : cm.author;
              };
              const text=()=>{
                const cm=item();
                return ("content" in cm ? cm.content : cm.text).replaceAll("\n"," / ").trim() || tr("detail.comment_no_text");
              };
              return <View class="flex-row items-center gap-[8px]" style={{width:cellWidth(),height:48}}>
                <View role="button" accessibilityLabel={author()} onPress={()=>openAuthor(item(),author())}
                  class="items-center justify-center rounded-full" style={{width:28,height:28,backgroundColor:props.scheme().primaryContainer}}>
                  <Text style={{color:props.scheme().onPrimaryContainer}}>{author().slice(0,1)}</Text>
                </View>
                <View role="button" style={{flex:1,minWidth:0}} onPress={props.onOpenCommentsInspector}>
                  <Text class="truncate" style={{color:props.scheme().onSurface}}>{text()}</Text>
                </View>
              </View>;
            }}
          </List>}
          {count()>1 ? <IconButton size="small" testID="ptilo-comment-next" accessibilityLabel={tr("detail.comment_next")}
            onPress={()=>{if(count())pager?.scrollToIndex({index:(cursor+1)%count(),animated:true});}}>
            <DetailGlyph name="chevronRight" size={16} color={()=>props.scheme().primary}/>
          </IconButton> : null}
        </View>
      ) : (
        <VenireDetailBentoSurface
          variant="comments"
          padding={14}
          isDark={props.isDark}
          themeMode={props.themeMode}
        >
          <VenireDetailBentoSectionHeader
            title={tr("detail.comments")}
            countText={String(count())}
            accentColor={props.scheme().secondary}
            isDark={props.isDark}
            themeMode={props.themeMode}
            trailing={
              <View
                testID="detail-comments-open-all"
                accessibilityLabel={tr("common.all")}
                onPress={props.onOpenCommentsInspector}
                class="flex-row items-center gap-[2px] px-[4px] py-[2px]"
                style={{ cursor: "pointer", flexShrink: 0 }}
              >
                <Text class="text-[12px] leading-[16px] font-bold" style={{ color: props.scheme().primary }}>
                  {tr("common.all")}
                </Text>
                <DetailGlyph name="chevronRight" size={14} color={() => props.scheme().primary} />
              </View>
            }
          />
          {!count() && props.isCommentsLoading?.() ? (
            <View class="mt-[8px] px-[10px] py-[10px] rounded-[14px]" style={{ backgroundColor: props.scheme().surfaceContainerHigh }}>
              <Text class="text-[12px] leading-[17px]" style={{ color: props.scheme().onSurfaceVariant }}>
                {tr("detail.loading_comments")}
              </Text>
            </View>
          ) : !count() && errText() ? (
            <View class="mt-[8px] flex-row items-center justify-between gap-[8px] px-[10px] py-[8px] rounded-[14px]" style={{ backgroundColor: props.scheme().surfaceContainerHigh }}>
              <Text class="text-[12px] leading-[17px]" style={{ color: props.scheme().error, flex: 1, minWidth: 0 }}>
                {tr("detail.comments_load_failed", { error: errText() })}
              </Text>
              {props.onRetryComments ? (
                <Button variant="tonal" size="small" label={tr("common.retry")} onPress={props.onRetryComments} />
              ) : null}
            </View>
          ) : count() === 0 ? (
            <View
              onPress={props.onOpenCommentsInspector}
              class="mt-[8px] px-[10px] py-[10px] rounded-[14px]"
              style={{ cursor: "pointer", backgroundColor: props.scheme().surfaceContainerHigh }}
            >
              <Text class="text-[12px] leading-[17px]" style={{ color: props.scheme().onSurfaceVariant }}>
                {tr("detail.no_comments")}
              </Text>
            </View>
          ) : (
            <List<PtiloCommentFloorItem | DetailCommentItem> class="mt-[8px]" each={previewItems()} estimatedItemSize={62}
              style={{ height: Math.min(stage.side() ? 220 : 200, count() * 68) }} contentStyle={{gap: 6}}>
              {item => {
                const author = () => {
                  const cm = item();
                  return "userId" in cm ? cm.userName.trim() || tr("detail.comment_user_fallback", {id: cm.userId}) : cm.author;
                };
                const timestamp = () => {
                  const cm = item();
                  return "userId" in cm ? cm.createdAtLabel : cm.timestamp;
                };
                const body = () => {
                  const cm = item();
                  return ("userId" in cm ? cm.content : cm.text) || tr("detail.comment_no_text");
                };
                return (
                  <View
                    class="flex-row items-start gap-[8px] px-[10px] py-[8px] rounded-[14px]"
                    style={{
                      cursor: "pointer",
                      backgroundColor: detailHexAlpha(props.scheme().surfaceContainerHigh, 0.78),
                    }}
                  >
                    <View
                      role="button" focusable accessibilityLabel={author()}
                      onPress={() => {
                        const cm = item();
                        openAuthor(cm,author());
                      }}
                      class="w-[26px] h-[26px] rounded-full items-center justify-center"
                      style={{ flexShrink: 0, backgroundColor: props.scheme().primaryContainer }}
                    >
                      <Text class="text-[11px] font-bold" style={{ color: props.scheme().onPrimaryContainer }}>
                        {(author().trim()[0] ?? "?").toUpperCase()}
                      </Text>
                    </View>
                    <View role="button" focusable onPress={props.onOpenCommentsInspector}
                      class="flex-1 flex-col gap-[2px]" style={{ minWidth: 0 }}>
                      <View class="flex-row items-center justify-between gap-[6px]">
                        <Text
                          class="text-[11px] leading-[15px] font-bold truncate"
                          style={{ color: props.scheme().primary, flexShrink: 1, minWidth: 0 }}
                        >
                          {author()}
                        </Text>
                        {timestamp() ? (
                          <Text
                            class="text-[10px] leading-[14px]"
                            style={{ color: detailHexAlpha(props.scheme().onSurfaceVariant, 0.72), flexShrink: 0 }}
                          >
                            {timestamp()}
                          </Text>
                        ) : null}
                      </View>
                      <Text
                        class="text-[12px] leading-[17px]"
                        style={{ color: props.scheme().onSurface }}
                      >
                        {body()}
                      </Text>
                    </View>
                  </View>
                );
              }}
            </List>
          )}
        </VenireDetailBentoSurface>
      )}</>;
    }
    case "artistMore": {
      const openArtist = props.onOpenPixivArtist ?? props.onOpenBubbleArtist;
      return (
        <PtiloDetailArtworkShelf
          title={tr("detail.more_by_artist")}
          items={artwork.artistWorks ?? []}
          emptyLabel={tr("detail.no_more_by_artist")}
          errorText={props.artistWorksError?.()}
          onRetry={props.onRetryArtistWorks}
          onOpenArtwork={props.onOpenArtwork}
          trailingAction={openArtist ? tr("detail.artist_homepage_short") : undefined}
          onOpenTrailing={openArtist}
          scheme={props.scheme}
          isDark={props.isDark}
          themeMode={props.themeMode}
        />
      );
    }
    case "related":
      return (
        <PtiloDetailArtworkShelf
          title={tr("detail.related_works")}
          items={artwork.relatedWorks ?? []}
          emptyLabel={tr("detail.no_related_works")}
          errorText={props.relatedWorksError?.()}
          onRetry={props.onRetryRelatedWorks}
          onOpenArtwork={props.onOpenArtwork}
          showExpandControls={true}
          scheme={props.scheme}
          isDark={props.isDark}
          themeMode={props.themeMode}
        />
      );
    case "stats": {
      const rawId = artwork.id.split(":").pop() ?? artwork.id;
      const caption = () => display().description?.trim() ?? "";
      return (
        <VenireDetailBentoSurface
          variant="stats"
          padding={14}
          isDark={props.isDark}
          themeMode={props.themeMode}
        >
          <View class="flex-row flex-wrap gap-[6px]">
            <VenireDetailMiniPill
              label={`${tr("detail.stat_bookmarks")} ${formatCompactCount(artwork.bookmarks)}`}
              highlighted={() => true}
              isDark={props.isDark}
              themeMode={props.themeMode}
            />
            {artwork.views > 0 ? (
              <VenireDetailMiniPill
                label={`${tr("detail.stat_views")} ${formatCompactCount(artwork.views)}`}
                isDark={props.isDark}
                themeMode={props.themeMode}
              />
            ) : null}
            <VenireDetailMiniPill
              label={`${artwork.pageCount}P`}
              highlighted={() => true}
              isDark={props.isDark}
              themeMode={props.themeMode}
            />
            {artwork.resolution ? (
              <VenireDetailMiniPill
                label={artwork.resolution}
                isDark={props.isDark}
                themeMode={props.themeMode}
              />
            ) : null}
            {rawId ? (
              <VenireDetailMiniPill
                label={`#${rawId}`}
                isDark={props.isDark}
                themeMode={props.themeMode}
              />
            ) : null}
            {props.onOpenInBrowser ? (
              <VenireDetailMiniPill
                label={tr("detail.original_url")}
                leadingIcon="openExternal"
                highlighted={() => true}
                isDark={props.isDark}
                themeMode={props.themeMode}
                onPress={props.onOpenInBrowser}
              />
            ) : null}
          </View>
          {caption() ? (
            <Text
              class="mt-[8px] text-[12px] leading-[17px]"
              style={{ color: props.scheme().onSurface }}
            >
              {caption()}
            </Text>
          ) : null}
        </VenireDetailBentoSurface>
      );
    }
    default:
      return null;
  }
}

export interface PtiloDetailMediaStageProps {
  readonly danmakuEnabled?: boolean | (() => boolean);
  readonly danmakuItems?: readonly DetailDanmakuLine[] | (() => readonly DetailDanmakuLine[]);
  readonly danmakuPaint?: DetailDanmakuPaint;
  readonly commentsFloors?: () => readonly PtiloCommentFloorItem[];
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
  readonly carouselSwipeConfig?: () => VenireCarouselSwipeConfig;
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
  const stage = DetailStageContext();
  const danmaku = () => typeof props.danmakuEnabled === "function" ? props.danmakuEnabled() : props.danmakuEnabled;
  const lines = computed((): readonly DetailDanmakuLine[] => {
    if (!danmaku() || !stage.mediaVisible()) return [];
    if (props.danmakuItems) return typeof props.danmakuItems === "function" ? props.danmakuItems() : props.danmakuItems;
    // Only paint the current viewport. An explicit Crux projection (including
    // an empty one) supersedes these already loaded detail rows.
    const floors = props.commentsFloors?.();
    const comments = floors?.length ? floors : props.artwork.comments ?? [];
    const limit = Math.max(0, Math.min(48, props.danmakuPaint?.maxOnScreen ?? 18));
    const result: DetailDanmakuLine[] = [];
    for (let i = 0; i < Math.min(limit, comments.length); i++) {
      const cm = comments[i];
      const text = ("content" in cm ? cm.content : cm.text).trim();
      if (text) result.push({source: "comments", text});
    }
    for (let i = 0; i < Math.min(8, props.artwork.tags.length) && result.length < limit; i++) {
      const label = props.artwork.tags[i].label;
      result.push({source: "tags", text: label.startsWith("#") ? label : `#${label}`});
    }
    return result;
  });
  const gridWidth = signal(320);
  const gridPages = computed(() => Array.from({length: Math.min(props.artwork.pageCount, detailPageLimit)}, (_, i) => i));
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
  const image = (i: number) => props.imageAt?.(i) ?? props.artwork.pageImages?.[i];
  // A fully covered native surface must leave the tree to release its
  // playback lease and status timer. Still images keep their decoded pager.
  const mountPager = computed(() => {
    if (stage.mediaVisible()) return true;
    const kind = props.artwork.mediaItems?.[props.safePageIndex()]?.kind;
    return kind !== "video" && kind !== "ugoira";
  });
  const grid = signal(false);
  const tools = linkedSignal(() => {
    props.safePageIndex();
    return false;
  });
  const select = (index: number) => {
    props.onSelectPage(index);
    if (!props.artwork.breezePreviewExtern && props.onPreloadPageIndices) {
      props.onPreloadPageIndices(getPreloadNeighborIndices(index, props.artwork.pageCount, 1, false));
    }
    grid.set(false);
  };
  return (
    <View class="relative">
      {mountPager() ? <PtiloDetailMedia
        onImageWheel={props.onImageWheel}
        onImageTools={() => tools.set(true)}
        count={props.artwork.pageCount}
        resolution={props.artwork.resolution}
        height={height()}
        active={props.safePageIndex}
        image={image}
        preloadThumbnails={props.artwork.breezePreviewExtern ? props.onPreloadPageIndices : undefined}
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
        carouselSwipeConfig={props.carouselSwipeConfig}
      /> : null}
      {lines().length && !grid() ? (
        <PtiloDetailDanmaku scheme={props.scheme} items={lines()} paint={props.danmakuPaint}
          bottomInset={props.artwork.pageCount > 1 ? 66 : 0}/>
      ) : null}
      {stage.mediaVisible() && tools() ? (
        <View testID="detail-zoom-controls" class="absolute right-[10px] flex-row items-center rounded-full"
          style={{ bottom: props.artwork.pageCount > 1 ? 72 : 8,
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
      {stage.mediaVisible() && grid() ? (
        <View class="absolute inset-0 p-[8px] rounded-[20px]" style={{backgroundColor: props.scheme().surfaceContainer}}>
          <View class="flex-row items-center justify-between">
            <Text style={{color: props.scheme().onSurface}}>{tr("detail.page_grid")}</Text>
            <IconButton variant="text" size="small" accessibilityLabel={tr("detail.close_panel")} onPress={() => grid.set(false)}>
              <Icon source={CLOSE} size={16} color={props.scheme().onSurface}/>
            </IconButton>
          </View>
          <List<number> testID="detail-page-grid-list" class="flex-1"
            each={gridPages()} numColumns={detailGridColumns(gridWidth())} estimatedItemSize={80}
            initialScrollIndex={props.safePageIndex()} contentStyle={{gap: 6}}
            onLayout={e => gridWidth.set(e.bounds.size.width)}
            onViewableItemsChange={props.onPreloadPageIndices
              ? ({viewableItems}) => props.onPreloadPageIndices?.(viewableItems.map(entry => entry.index))
              : undefined}>
            {i => (
              <View testID={`detail-grid-${i()}`} role="button" focusable onPress={() => select(i())}
                accessibilityLabel={tr("detail.switch_to_page_a11y", {page: i()+1})}
                accessibilityState={{selected: i() === props.safePageIndex()}}
                class="h-[74px] items-center justify-center rounded-[14px] overflow-hidden"
                style={{backgroundColor: props.scheme().surfaceContainerHigh, borderWidth: 2,
                  borderColor: i() === props.safePageIndex() ? props.scheme().primary : props.scheme().outlineVariant}}>
                {image(i()) ? <Image class="w-full h-full object-cover" src={image(i())!} /> : null}
                <Text class="absolute rounded-full px-[6px]" style={{color: props.scheme().onSurface,
                  backgroundColor: detailHexAlpha(props.scheme().surface, 0.8)}}>{i()+1}</Text>
              </View>
            )}
          </List>
        </View>
      ) : null}
    </View>
  );
}
