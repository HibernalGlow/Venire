// Extracted data models, pure state machine helpers, and comment floor card
// from PtiloDetailCommentsAndSwipe.tsx ([V29-R175-HEL-SPLIT-DET-CMTS]).

import { Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Card, Chip, Icon, IconButton } from "nsh-m3";
import { FAVORITE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

// ---------------------------------------------------------------------------
// Data models
// ---------------------------------------------------------------------------

export interface PtiloCommentReplyItem {
  readonly id: string;
  readonly userId: number;
  readonly userName: string;
  readonly content: string;
  readonly createdAtLabel?: string;
  readonly likeCount: number;
  readonly liked: boolean;
}

export interface PtiloCommentFloorItem {
  readonly id: string;
  readonly userId: number;
  readonly userName: string;
  readonly content: string;
  readonly createdAtLabel?: string;
  readonly likeCount: number;
  readonly liked: boolean;
  readonly replyCount?: number;
  readonly replies?: readonly PtiloCommentReplyItem[];
}

export type SwipeNavAction =
  | "prev"
  | "next"
  | "bounce-start"
  | "bounce-end"
  | "reset";

export interface SwipeDeltaInput {
  /** Horizontal drag distance in px (positive = drag right / previous item). */
  readonly deltaX: number;
  /** Optional horizontal release velocity in px/s. */
  readonly velocityX?: number;
  /** Distance threshold in px required to commit a page turn (default 72). */
  readonly thresholdPx?: number;
  /** Velocity threshold in px/s required for a fast flick (default 420). */
  readonly velocityThreshold?: number;
  /** Current zero-based index. */
  readonly currentIndex: number;
  /** Total item count. */
  readonly itemCount: number;
  /** Damping factor applied when pulling past boundaries (default 0.32). */
  readonly boundaryResistance?: number;
}

export interface SwipeDeltaOutcome {
  readonly action: SwipeNavAction;
  readonly nextIndex: number;
  readonly dampedOffset: number;
  readonly hitBoundary: boolean;
  readonly boundaryMessage: string | null;
}

// ---------------------------------------------------------------------------
// Pure state machine helpers (unit-testable without runtime harness)
// ---------------------------------------------------------------------------

export function buildLocalCommentEntry(
  text: string,
  nowMs: number = Date.now(),
): PtiloCommentFloorItem {
  const trimmed = text.trim();
  return {
    id: `local_${nowMs}`,
    userId: 0,
    userName: tr("detail.comment_me"),
    content: trimmed,
    createdAtLabel: tr("detail.comment_just_now"),
    likeCount: 0,
    liked: false,
    replyCount: 0,
    replies: [],
  };
}

export function toggleCommentLike(
  comments: readonly PtiloCommentFloorItem[],
  targetId: string,
): PtiloCommentFloorItem[] {
  return comments.map((c) => {
    if (c.id === targetId) {
      const nextLiked = !c.liked;
      return {
        ...c,
        liked: nextLiked,
        likeCount: Math.max(0, c.likeCount + (nextLiked ? 1 : -1)),
      };
    }
    if (c.replies && c.replies.length > 0) {
      let changed = false;
      const nextReplies = c.replies.map((r) => {
        if (r.id !== targetId) return r;
        changed = true;
        const nextLiked = !r.liked;
        return {
          ...r,
          liked: nextLiked,
          likeCount: Math.max(0, r.likeCount + (nextLiked ? 1 : -1)),
        };
      });
      if (changed) {
        return { ...c, replies: nextReplies };
      }
    }
    return c;
  });
}

export function toggleCommentExpanded(
  expandedIds: readonly string[],
  commentId: string,
): string[] {
  return expandedIds.includes(commentId)
    ? expandedIds.filter((id) => id !== commentId)
    : [...expandedIds, commentId];
}

export function appendCommentReplies(
  comments: readonly PtiloCommentFloorItem[],
  parentId: string,
  newReplies: readonly PtiloCommentReplyItem[],
): PtiloCommentFloorItem[] {
  return comments.map((c) => {
    if (c.id !== parentId) return c;
    const existing = c.replies ?? [];
    const seen = new Set(existing.map((r) => r.id));
    const merged = [...existing, ...newReplies.filter((r) => !seen.has(r.id))];
    return {
      ...c,
      replies: merged,
      replyCount: Math.max(c.replyCount ?? 0, merged.length),
    };
  });
}

export function resolveSwipeDeltaOutcome(input: SwipeDeltaInput): SwipeDeltaOutcome {
  const threshold = input.thresholdPx ?? 72;
  const velThreshold = input.velocityThreshold ?? 420;
  const resistance = Math.max(0.05, Math.min(1, input.boundaryResistance ?? 0.32));
  const total = Math.max(0, Math.floor(input.itemCount));
  const idx = total > 0 ? Math.max(0, Math.min(input.currentIndex, total - 1)) : 0;
  const dx = Number.isFinite(input.deltaX) ? input.deltaX : 0;
  const vx = Number.isFinite(input.velocityX) ? (input.velocityX ?? 0) : 0;

  if (total <= 1) {
    const hitStart = dx > 0;
    const hitEnd = dx < 0;
    return {
      action: hitStart ? "bounce-start" : hitEnd ? "bounce-end" : "reset",
      nextIndex: 0,
      dampedOffset: Math.round(dx * resistance),
      hitBoundary: dx !== 0,
      boundaryMessage: hitStart
        ? tr("detail.swipe_first_item")
        : hitEnd
          ? tr("detail.swipe_last_item")
          : null,
    };
  }

  const wantsPrev = dx >= threshold || vx >= velThreshold;
  const wantsNext = dx <= -threshold || vx <= -velThreshold;

  if (wantsPrev) {
    if (idx <= 0) {
      return {
        action: "bounce-start",
        nextIndex: 0,
        dampedOffset: Math.round(dx * resistance),
        hitBoundary: true,
        boundaryMessage: tr("detail.swipe_first_item"),
      };
    }
    return {
      action: "prev",
      nextIndex: idx - 1,
      dampedOffset: 0,
      hitBoundary: false,
      boundaryMessage: null,
    };
  }

  if (wantsNext) {
    if (idx >= total - 1) {
      return {
        action: "bounce-end",
        nextIndex: total - 1,
        dampedOffset: Math.round(dx * resistance),
        hitBoundary: true,
        boundaryMessage: tr("detail.swipe_last_item"),
      };
    }
    return {
      action: "next",
      nextIndex: idx + 1,
      dampedOffset: 0,
      hitBoundary: false,
      boundaryMessage: null,
    };
  }

  return {
    action: "reset",
    nextIndex: idx,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  };
}

export function resolveKeyboardNavKey(
  key: string,
  currentIndex: number,
  itemCount: number,
): { action: "prev" | "next" | "back" | "boundary" | "noop"; nextIndex: number; boundaryMessage: string | null } {
  const total = Math.max(0, Math.floor(itemCount));
  const idx = total > 0 ? Math.max(0, Math.min(currentIndex, total - 1)) : 0;

  if (key === "Escape") {
    return { action: "back", nextIndex: idx, boundaryMessage: null };
  }
  if (key === "ArrowLeft") {
    if (total === 0 || idx <= 0) {
      return { action: "boundary", nextIndex: idx, boundaryMessage: tr("detail.swipe_first_item") };
    }
    return { action: "prev", nextIndex: idx - 1, boundaryMessage: null };
  }
  if (key === "ArrowRight") {
    if (total === 0 || idx >= total - 1) {
      return { action: "boundary", nextIndex: idx, boundaryMessage: tr("detail.swipe_last_item") };
    }
    return { action: "next", nextIndex: idx + 1, boundaryMessage: null };
  }
  return { action: "noop", nextIndex: idx, boundaryMessage: null };
}

// ---------------------------------------------------------------------------
// PtiloCommentFloorCard subcomponent
// ---------------------------------------------------------------------------

export interface PtiloCommentFloorCardProps {
  readonly comment: PtiloCommentFloorItem;
  readonly isLocal: boolean;
  readonly isLiked: (id: string, fallback: boolean) => boolean;
  readonly effectiveLikeCount: (id: string, baseCount: number, baseLiked: boolean) => number;
  readonly isExpanded: (commentId: string) => boolean;
  readonly showLikes?:boolean;
  readonly onToggleLike: (id: string, baseLiked: boolean) => void;
  readonly onToggleExpand: (commentId: string) => void;
  readonly onOpenUser?: (userId: number, userName: string) => void;
}

export function PtiloCommentFloorCard(props: PtiloCommentFloorCardProps) {
  const theme = useVenireExpressiveTheme();
  const cm = () => props.comment;
  const isLocal = () => props.isLocal;
  const liked = () => props.isLiked(cm().id, cm().liked);
  const likes = () => props.effectiveLikeCount(cm().id, cm().likeCount, cm().liked);
  const expanded = () => props.isExpanded(cm().id);
  const replyCount = () => cm().replyCount ?? cm().replies?.length ?? 0;
  const canOpenUser = () => Boolean(props.onOpenUser && cm().userId > 0);
  const displayName = () => cm().userName.trim() || tr("detail.comment_user_fallback", { id: cm().userId });

  return (
    <Card
      testID={`ptilo-comment-floor-${cm().id}`}
      variant="outlined"
      radius={14}
      containerColor={isLocal() ? "secondaryContainer" : "surfaceContainerLow"}
    >
      <View class="p-[12px] gap-[6px]">
        <View class="flex-row items-center justify-between gap-[8px]">
          <View
            class="flex-row items-center gap-[6px]"
            style={{ cursor: "pointer", flex: 1, minWidth: 0 }}
            accessibilityLabel={
              canOpenUser()
                ? `${displayName()}${cm().createdAtLabel ? ` · ${cm().createdAtLabel}` : ""}`
                : undefined
            }
            onPress={canOpenUser() ? () => props.onOpenUser?.(cm().userId, displayName()) : undefined}
          >
            <Text
              class="text-[13px] font-bold truncate"
              style={{
                color: isLocal()
                  ? theme().colors.onSecondaryContainer
                  : theme().colors.onSurface,
              }}
            >
              {displayName()}
            </Text>
            {cm().createdAtLabel ? (
              <Text
                class="text-[11px]"
                style={{
                  color: isLocal()
                    ? theme().colors.onSecondaryContainer
                    : theme().colors.onSurfaceVariant,
                }}
              >
                {cm().createdAtLabel}
              </Text>
            ) : null}
          </View>

          {props.showLikes!==false ? <View class="flex-row items-center gap-[2px]">
            <IconButton
              testID={`ptilo-comment-like-${cm().id}`}
              size="small"
              accessibilityLabel={liked() ? tr("detail.comment_unlike") : tr("detail.comment_like")}
              accessibilityState={{ selected: liked() }}
              tooltip={liked() ? tr("detail.comment_unlike") : tr("detail.comment_like")}
              onPress={() => props.onToggleLike(cm().id, cm().liked)}
            >
              <Icon
                source={FAVORITE}
                size={16}
                color={
                  liked()
                    ? "primary"
                    : isLocal()
                      ? "onSecondaryContainer"
                      : "onSurfaceVariant"
                }
              />
            </IconButton>
            <Text
              class="text-[11px]"
              style={{
                color: liked()
                  ? theme().colors.primary
                  : isLocal()
                    ? theme().colors.onSecondaryContainer
                    : theme().colors.onSurfaceVariant,
              }}
            >
              {`${likes()}`}
            </Text>
          </View> : null}
        </View>

        <Text
          class="text-[13px]"
          style={{
            color: isLocal()
              ? theme().colors.onSecondaryContainer
              : theme().colors.onSurface,
            lineHeight: 20,
          }}
        >
          {cm().content}
        </Text>

        {replyCount() > 0 ? (
          <View class="flex-col gap-[6px] pt-[2px]">
            <View class="flex-row items-center">
              <Chip
                variant="assist"
                label={expanded() ? tr("detail.replies_collapse") : tr("detail.replies_expand", { count: replyCount() })}
                accessibilityLabel={expanded() ? tr("detail.replies_collapse") : tr("detail.replies_expand", { count: replyCount() })}
                accessibilityState={{ expanded: expanded() }}
                onPress={() => props.onToggleExpand(cm().id)}
              />
            </View>
            {expanded() && (cm().replies?.length ?? 0) > 0 ? (
              <View
                class="flex-col gap-[6px] pl-[12px]"
                style={{
                  borderLeftWidth: 2,
                  borderLeftColor: isLocal()
                    ? theme().colors.onSecondaryContainer
                    : theme().colors.outlineVariant,
                }}
              >
                {(cm().replies ?? []).map((r) => {
                  const replyLiked = () => props.isLiked(r.id, r.liked);
                  const replyLikes = () => props.effectiveLikeCount(r.id, r.likeCount, r.liked);
                  return (
                    <View class="flex-col gap-[2px]">
                      <View class="flex-row items-center justify-between gap-[6px]">
                        <Text
                          class="text-[12px] font-semibold truncate"
                          style={{
                            color: isLocal()
                              ? theme().colors.onSecondaryContainer
                              : theme().colors.onSurface,
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          {`${r.userName}${r.createdAtLabel ? ` · ${r.createdAtLabel}` : ""}`}
                        </Text>
                        {props.showLikes!==false ? <Button
                          variant="text"
                          size="small"
                          label={`${replyLikes()}`}
                          accessibilityLabel={
                            replyLiked() ? tr("detail.comment_unlike") : tr("detail.comment_like")
                          }
                          accessibilityState={{ selected: replyLiked() }}
                          leadingIcon={
                            <Icon
                              source={FAVORITE}
                              size={13}
                              color={
                                replyLiked()
                                  ? "primary"
                                  : isLocal()
                                    ? "onSecondaryContainer"
                                    : "onSurfaceVariant"
                              }
                            />
                          }
                          onPress={() => props.onToggleLike(r.id, r.liked)}
                        /> : null}
                      </View>
                      <Text
                        class="text-[12px]"
                        style={{
                          color: isLocal()
                            ? theme().colors.onSecondaryContainer
                            : theme().colors.onSurfaceVariant,
                        }}
                      >
                        {r.content}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}
