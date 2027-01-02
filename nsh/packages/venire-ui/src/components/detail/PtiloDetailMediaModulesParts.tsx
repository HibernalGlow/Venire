/**
 * `PtiloDetailMediaModulesParts` — Reusable sub-modules extracted from
 * `PtiloDetailMediaModules` for `PtiloImageDetailPage` (NSH-67).
 *
 * Exports:
 * - `formatCompactCount` / `toCarouselItems`
 * - `PtiloDetailCommentsList` (+ props)
 * - `PtiloDetailArtworkShelf` (+ props)
 */

import { Image, signal, Text, View } from "nsh";
import { VenireExpressiveCarousel } from "../carousel/VenireExpressiveCarousel";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Card, Icon, LoadingIndicator } from "nsh-m3";
import { LAYERS } from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import type { VenireCarouselItem } from "../carousel/VenireGlobalCarousel";
import { DetailGlyph } from "./DetailGlyph";
import {
  detailHexAlpha,
  getDetailThumbnailFallbackTints,
  type DetailRelatedArtworkItem,
  type PtiloArtworkDetailData,
  type VenireDetailScheme,
} from "./detail_tokens";
import {
  PtiloDetailCommentsPane,
  type PtiloCommentFloorItem,
} from "./PtiloDetailCommentsAndSwipe";
import {
  VenireDetailBentoSectionHeader,
  VenireDetailBentoSurface,
  VenireDetailMiniPill,
} from "./VenireDetailBentoSurface";

export function formatCompactCount(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

function toCommentFloors(artwork: PtiloArtworkDetailData): PtiloCommentFloorItem[] {
  return (artwork.comments ?? []).map((c, idx) => ({
    id: c.id || `c_${idx}`,
    userId: c.authorId ?? 0,
    userName: c.author,
    content: c.text || tr("detail.comment_no_text"),
    createdAtLabel: c.timestamp,
    likeCount: 0,
    liked: false,
    replyCount: c.replies?.length ?? 0,
    replies: c.replies?.map(r=>({id:r.id,userId:r.authorId??0,userName:r.author,
      content:r.text || tr("detail.comment_no_text"),createdAtLabel:r.timestamp,liked:false,likeCount:0})) ?? [],
  }));
}

export function toCarouselItems(artwork: PtiloArtworkDetailData): VenireCarouselItem[] {
  const count = Math.max(0, Math.floor(artwork.pageCount));
  const items: VenireCarouselItem[] = [];
  for (let i = 0; i < count; i++) {
    const rawImg = artwork.pageImages?.[i];
    const imageUrl = typeof rawImg === "string" ? rawImg : undefined;
    items.push({
      id: `${artwork.id}_p${i + 1}`,
      imageUrl,
      thumbnailUrl: imageUrl,
      title: `${artwork.title} · P${i + 1}`,
      accessibilityLabel: tr("detail.artwork_page_of_total_a11y", { title: artwork.title, page: i + 1, total: count }),
    });
  }
  return items;
}

export interface PtiloDetailCommentsListProps {
  readonly artwork: PtiloArtworkDetailData;
  readonly scheme: () => VenireDetailScheme;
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
  readonly onBackFromComments?: () => void;
}

export function PtiloDetailCommentsList(props: PtiloDetailCommentsListProps) {
  const hasInteractive = Boolean(
    props.commentsFloors ||
      props.onSendComment ||
      props.onToggleCommentLike ||
      props.onLoadCommentReplies ||
      props.onLoadMoreComments,
  );

  if (hasInteractive && !props.artwork.breezePluginId) {
    return (
      <PtiloDetailCommentsPane
        live={props.artwork.sourceLabel==="Pixiv"}
        comments={props.commentsFloors ? props.commentsFloors() : toCommentFloors(props.artwork)}
        localComments={props.localComments?.()}
        isLoading={props.isCommentsLoading?.()}
        errorMessage={props.commentsError?.()}
        hasMore={props.hasMoreComments?.()}
        isLoadingMore={props.isLoadingMoreComments?.()}
        isSending={props.isSendingComment?.()}
        onBack={props.onBackFromComments}
        onSendComment={props.onSendComment}
        onToggleLike={props.onToggleCommentLike}
        onLoadReplies={props.onLoadCommentReplies}
        onOpenUser={props.onOpenCommentUser}
        onRetry={props.onRetryComments}
        onLoadMore={props.onLoadMoreComments}
      />
    );
  }

  return <>{renderCommentRows(props)}</>;
}

// Read the request signals in a reactive JSX expression. A rejected request
// changes the load state without replacing the artwork.
function renderCommentRows(props: PtiloDetailCommentsListProps) {
  const existing = props.artwork.comments?.length ?? 0;
  if (!existing && props.isCommentsLoading?.()) {
    return (
      <Card variant="outlined" style={{ padding: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <LoadingIndicator size={18} />
        <Text class="text-[12px] leading-[17px]" style={{ color: props.scheme().onSurfaceVariant }}>
          {tr("detail.loading_comments")}
        </Text>
      </Card>
    );
  }
  const errText = props.commentsError?.();
  if (!existing && errText) {
    return (
      <Card variant="outlined" style={{ padding: 12, gap: 8, alignItems: "flex-start" }}>
        <Text
          accessibilityLabel={tr("detail.comments_load_failed", { error: errText })}
          class="text-[12px] leading-[17px]"
          style={{ color: props.scheme().error }}
        >
          {tr("detail.comments_load_failed", { error: errText })}
        </Text>
        {props.onRetryComments ? (
          <Button
            variant="tonal"
            size="small"
            testID="detail-comments-retry"
            label={tr("detail.retry_comments")}
            accessibilityLabel={tr("detail.retry_comments_a11y")}
            onPress={props.onRetryComments}
          />
        ) : null}
      </Card>
    );
  }
  const comments = props.artwork.comments ?? [];
  if (comments.length === 0) {
    return (
      <Card variant="outlined" style={{ padding: 12 }}>
        <Text
          accessibilityLabel={tr("detail.no_comments")}
          class="text-[12px] leading-[17px]"
          style={{ color: props.scheme().onSurfaceVariant }}
        >
          {tr("detail.no_comments")}
        </Text>
      </Card>
    );
  }
  return (
    <View class="flex-col gap-[8px]">
      {comments.map((c) => (
        <Card variant="filled" style={{ padding: 10, gap: 3 }}>
          <View class="flex-row items-center justify-between gap-[8px]">
            <Text
              class="text-[12px] leading-[16px] font-bold"
              style={{ color: props.scheme().onSurface, flexShrink: 1, minWidth: 0, textOverflow: "ellipsis" }}
            >
              {c.author}
            </Text>
            <Text
              class="text-[10px] leading-[14px]"
              style={{ color: props.scheme().onSurfaceVariant, flexShrink: 0 }}
            >
              {c.timestamp}
            </Text>
          </View>
          <Text class="text-[12px] leading-[17px]" style={{ color: props.scheme().onSurfaceVariant, flexShrink: 1 }}>
            {c.text}
          </Text>
          {c.replies?.map(reply => (
            <Text class="pl-[12px] text-[12px] leading-[17px]" style={{color:props.scheme().onSurfaceVariant}}>
              {reply.author + " · " + reply.text}
            </Text>
          ))}
        </Card>
      ))}
      {props.artwork.breezeComments && props.hasMoreComments?.() ? (
        <Button testID="detail-comments-more" size="small" variant="text"
          disabled={props.isCommentsLoading?.()}
          label={tr(errText ? "detail.retry_comments" : "detail.load_more_comments")}
          onPress={errText ? props.onRetryComments : props.onLoadMoreComments} />
      ) : null}
    </View>
  );
}

const PREVIEW_TILE_PRESETS = [
  { label: "小", size: 64 },
  { label: "中", size: 96 },
  { label: "大", size: 136 },
  { label: "超大", size: 176 },
] as const;

export interface PtiloDetailArtworkShelfProps {
  readonly title: string;
  readonly items: readonly DetailRelatedArtworkItem[];
  readonly emptyLabel: string;
  readonly errorText?: string | null;
  readonly onRetry?: () => void;
  readonly onOpenArtwork?: (item: DetailRelatedArtworkItem) => void;
  readonly trailingAction?: string;
  readonly onOpenTrailing?: () => void;
  readonly showExpandControls?: boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
}

export function PtiloDetailArtworkShelf(props: PtiloDetailArtworkShelfProps) {
  const tints = () => getDetailThumbnailFallbackTints(props.scheme());
  const manualTileSize = signal<number | null>(null);
  const showSizeBar = signal(false);
  const expandedGrid = signal(false);
  const tileExtent = () => manualTileSize() ?? 96;

  const renderMiniTile = (item: DetailRelatedArtworkItem, idx: number, extent: number) => (
    <View
      testID={`detail-shelf-item-${item.id}`}
      accessibilityLabel={tr("detail.open_artwork_a11y", { title: item.title })}
      accessibilityState={{ disabled: false }}
      onPress={() => props.onOpenArtwork?.(item)}
      class="overflow-hidden rounded-[14px] items-center justify-center relative"
      style={{
        cursor: "pointer",
        width: extent,
        height: extent,
        flexShrink: 0,
        backgroundColor: item.tintHex ?? tints()[idx % tints().length],
        borderWidth: 1,
        borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.25),
      }}
    >
      {item.coverUrl ? (
        <Image src={item.coverUrl} class="w-full h-full object-cover" />
      ) : (
        <Icon source={LAYERS} size={20} color={props.scheme().onSurfaceVariant} />
      )}
      {item.pageCount && item.pageCount > 1 ? (
        <View
          class="absolute right-[6px] top-[6px] px-[6px] py-[2px] rounded-full"
          style={{ backgroundColor: props.scheme().mediaScrim }}
        >
          <Text class="text-[10px] leading-[12px] font-bold" style={{ color: props.scheme().onMediaScrim }}>
            {`${item.pageCount}P`}
          </Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <VenireDetailBentoSurface
      variant="extension"
      padding={14}
      isDark={props.isDark}
      themeMode={props.themeMode}
    >
      <VenireDetailBentoSectionHeader
        title={props.title}
        countText={`${props.items.length}`}
        accentColor={props.scheme().secondary}
        isDark={props.isDark}
        themeMode={props.themeMode}
        trailing={
          <View class="flex-row items-center gap-[6px]">
            <VenireDetailMiniPill
              label={manualTileSize() === null ? tr("detail.tile_size_auto") : `${manualTileSize()}dp`}
              highlighted={() => showSizeBar() || manualTileSize() !== null}
              isDark={props.isDark}
              themeMode={props.themeMode}
              onPress={() => showSizeBar.update((v) => !v)}
            />
            {props.showExpandControls ? (
              <VenireDetailMiniPill
                label={expandedGrid() ? tr("detail.collapse") : tr("detail.expand")}
                trailingIcon={expandedGrid() ? "chevronUp" : "chevronDown"}
                highlighted={() => expandedGrid()}
                isDark={props.isDark}
                themeMode={props.themeMode}
                onPress={() => expandedGrid.update((v) => !v)}
              />
            ) : props.trailingAction && props.onOpenTrailing ? (
              <View
                accessibilityLabel={props.trailingAction}
                onPress={props.onOpenTrailing}
                class="flex-row items-center gap-[2px] px-[4px] py-[2px]"
                style={{ cursor: "pointer", flexShrink: 0 }}
              >
                <Text
                  class="text-[12px] leading-[16px] font-bold"
                  style={{ color: props.scheme().primary }}
                >
                  {props.trailingAction}
                </Text>
                <DetailGlyph name="chevronRight" size={14} color={() => props.scheme().primary} />
              </View>
            ) : null}
          </View>
        }
      />
      {showSizeBar() ? (
        <View class="mt-[8px] flex-row flex-wrap items-center gap-[6px]">
          <VenireDetailMiniPill
            label={tr("detail.tile_size_auto")}
            highlighted={() => manualTileSize() === null}
            isDark={props.isDark}
            themeMode={props.themeMode}
            onPress={() => manualTileSize.set(null)}
          />
          {PREVIEW_TILE_PRESETS.map((preset) => (
            <VenireDetailMiniPill
              label={`${preset.label} ${preset.size}`}
              highlighted={() => manualTileSize() === preset.size}
              isDark={props.isDark}
              themeMode={props.themeMode}
              onPress={() => manualTileSize.set(preset.size)}
            />
          ))}
        </View>
      ) : null}
      {props.errorText ? (
        <View class="mt-[10px] flex-row items-center justify-between gap-[8px]">
          <Text class="text-[12px]" style={{ color: props.scheme().error, flex: 1, minWidth: 0, flexShrink: 1 }}>
            {tr("detail.shelf_load_failed", { title: props.title, error: props.errorText ?? "" })}
          </Text>
          {props.onRetry ? (
            <Button
              variant="tonal"
              size="small"
              label={tr("common.retry")}
              accessibilityLabel={tr("common.retry")}
              onPress={props.onRetry}
            />
          ) : null}
        </View>
      ) : props.items.length === 0 ? (
        <Text class="mt-[10px] text-[12px]" style={{ color: props.scheme().onSurfaceVariant }}>
          {props.emptyLabel}
        </Text>
      ) : props.showExpandControls && expandedGrid() ? (
        <View class="mt-[10px] flex-row flex-wrap gap-[8px]" accessibilityLabel={props.title}>
          {props.items.slice(0, 12).map((item, idx) => renderMiniTile(item, idx, tileExtent()))}
        </View>
      ) : (
        <View class="mt-[10px] w-full" style={{ height: tileExtent() }} accessibilityLabel={props.title}
          onTouchStart={e => e.stopPropagation()}
          onWheel={() => { /* Native horizontal list owns wheel input inside its bounds. */ }}>
          <VenireExpressiveCarousel layout="uncontained" embedded itemExtent={tileExtent()} radius={14}
            count={Math.min(props.items.length, 12)} renderPage={idx => renderMiniTile(props.items[idx], idx, tileExtent())} />
        </View>
      )}
    </VenireDetailBentoSurface>
  );
}
