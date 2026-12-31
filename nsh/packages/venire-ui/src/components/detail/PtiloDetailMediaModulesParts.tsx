/**
 * `PtiloDetailMediaModulesParts` — Reusable sub-modules extracted from
 * `PtiloDetailMediaModules` for `PtiloImageDetailPage` (NSH-67).
 *
 * Exports:
 * - `formatCompactCount` / `toCarouselItems`
 * - `PtiloDetailCommentsList` (+ props)
 * - `PtiloDetailArtworkShelf` (+ props)
 */

import { Image, Text, View } from "nsh";
import { VenireExpressiveCarousel } from "../carousel/VenireExpressiveCarousel";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Card, Icon, LoadingIndicator } from "nsh-m3";
import { LAYERS } from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import type { VenireCarouselItem } from "../carousel/VenireGlobalCarousel";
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
} from "./VenireDetailBentoSurface";

export function formatCompactCount(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

function toCommentFloors(artwork: PtiloArtworkDetailData): PtiloCommentFloorItem[] {
  return (artwork.comments ?? []).map((c, idx) => ({
    id: c.id || `c_${idx}`,
    userId: idx + 1,
    userName: c.author,
    content: c.text,
    createdAtLabel: c.timestamp,
    likeCount: 0,
    liked: false,
    replyCount: 0,
    replies: [],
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
  readonly onSendComment?: (text: string) => void;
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

export interface PtiloDetailArtworkShelfProps {
  readonly title: string;
  readonly items: readonly DetailRelatedArtworkItem[];
  readonly emptyLabel: string;
  readonly errorText?: string | null;
  readonly onRetry?: () => void;
  readonly onOpenArtwork?: (item: DetailRelatedArtworkItem) => void;
  readonly scheme: () => VenireDetailScheme;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
}

export function PtiloDetailArtworkShelf(props: PtiloDetailArtworkShelfProps) {
  const tints = () => getDetailThumbnailFallbackTints(props.scheme());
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
      />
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
      ) : (
        <View class="mt-[10px] w-full" style={{ height: 132 }} accessibilityLabel={props.title}
          onTouchStart={e => e.stopPropagation()}
          onWheel={() => { /* Native horizontal list owns wheel input inside its bounds. */ }}>
          <VenireExpressiveCarousel layout="uncontained" embedded itemExtent={124} radius={12}
            count={Math.min(props.items.length, 12)} renderPage={idx => {
              const item = props.items[idx];
              return (
                <View
                  testID={`detail-shelf-item-${item.id}`}
                  accessibilityLabel={tr("detail.open_artwork_a11y", { title: item.title })}
                  accessibilityState={{ disabled: false }}
                  onPress={() => props.onOpenArtwork?.(item)}
                  style={{ cursor: "pointer", width: 124, gap: 4, flexShrink: 0 }}
                >
                  <View
                    class="w-full overflow-hidden rounded-[12px] items-center justify-center relative"
                    style={{
                      height: 92,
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
                        class="absolute right-[4px] top-[4px] px-[5px] py-[1px] rounded-full"
                        style={{ backgroundColor: detailHexAlpha(props.scheme().surfaceContainerHighest, 0.88) }}
                      >
                        <Text class="text-[10px] font-bold" style={{ color: props.scheme().onSurface }}>
                          {`${item.pageCount}P`}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    class="text-[11px] leading-[15px] font-semibold"
                    style={{ color: props.scheme().onSurface, textOverflow: "ellipsis", minWidth: 0, flexShrink: 1 }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    class="text-[10px] leading-[13px]"
                    style={{ color: props.scheme().onSurfaceVariant, textOverflow: "ellipsis", minWidth: 0, flexShrink: 1 }}
                  >
                    {item.artistName}
                  </Text>
                </View>
              );
            }} />
        </View>
      )}
    </VenireDetailBentoSurface>
  );
}
