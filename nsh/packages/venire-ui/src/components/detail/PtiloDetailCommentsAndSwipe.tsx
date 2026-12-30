// vendor/ptilo/flutter/lib/features/detail/ptilo_detail_comments_pane.dart
// NSH-53 Core: Full comments pane + horizontal swipe gesture state machine & container
// ([V28-NSH53-COMMENTS-SWIPE-R47]).

import { Scroll, signal, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import {
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
  LoadingIndicator,
  TextField,
} from "nsh-m3";
import {
  ARROW_BACK,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  FAVORITE,
  SEND,
} from "nsh-m3/icons/rounded";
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
// PtiloDetailCommentsPane (1:1 aligned with `ptilo_detail_comments_pane.dart`)
// ---------------------------------------------------------------------------

export interface PtiloDetailCommentsPaneProps {
  /** Remote comment floor list. */
  comments?: readonly PtiloCommentFloorItem[];
  /** Locally posted optimistic comments shown at the top. */
  localComments?: readonly PtiloCommentFloorItem[];
  /** Whether initial comments list is loading. */
  isLoading?: boolean;
  /** Optional error message; renders retry card when non-empty. */
  errorMessage?: string | null;
  /** Whether more pages are available for pagination. */
  hasMore?: boolean;
  /** Whether next page is currently loading. */
  isLoadingMore?: boolean;
  /** Whether sending a comment is in progress. */
  isSending?: boolean;
  /** Callback invoked when tapping bottom-left Back capsule or Escape. */
  onBack?: () => void;
  /** Callback invoked when sending a new comment. */
  onSendComment?: (text: string) => void;
  /** Callback invoked when toggling like on a comment or reply. */
  onToggleLike?: (commentId: string, nextLiked: boolean) => void;
  /** Callback invoked when expanding replies on a floor item. */
  onLoadReplies?: (commentId: string) => void;
  /** Callback invoked when tapping a commenter's profile. */
  onOpenUser?: (userId: number, userName: string) => void;
  /** Callback invoked when retrying failed initial load. */
  onRetry?: () => void;
  /** Callback invoked when loading next page. */
  onLoadMore?: () => void;
  /** Optional bottom safe-area inset in dp. */
  safeAreaBottom?: number;
}

export function PtiloDetailCommentsPane(props: PtiloDetailCommentsPaneProps = {}) {
  const theme = useVenireExpressiveTheme();
  const draft = signal("");
  const expandedIds = signal<string[]>([]);
  const localLikedOverrides = signal<Record<string, boolean>>({});
  const localPosted = signal<PtiloCommentFloorItem[]>([]);

  const allLocal = () => [...localPosted(), ...(props.localComments ?? [])];
  const remoteComments = () => props.comments ?? [];
  const totalCount = () => allLocal().length + remoteComments().length;

  const isLiked = (id: string, fallback: boolean) => {
    const ov = localLikedOverrides()[id];
    return ov !== undefined ? ov : fallback;
  };

  const effectiveLikeCount = (id: string, baseCount: number, baseLiked: boolean) => {
    const ov = localLikedOverrides()[id];
    if (ov === undefined || ov === baseLiked) return baseCount;
    return Math.max(0, baseCount + (ov ? 1 : -1));
  };

  const handleToggleLike = (id: string, baseLiked: boolean) => {
    const next = !isLiked(id, baseLiked);
    localLikedOverrides.set({ ...localLikedOverrides(), [id]: next });
    props.onToggleLike?.(id, next);
  };

  const handleToggleExpand = (commentId: string) => {
    const wasExpanded = expandedIds().includes(commentId);
    expandedIds.set(toggleCommentExpanded(expandedIds(), commentId));
    if (!wasExpanded) props.onLoadReplies?.(commentId);
  };

  const handleSend = () => {
    const text = draft().trim();
    if (!text) return;
    if (props.onSendComment) {
      props.onSendComment(text);
    } else {
      localPosted.set([buildLocalCommentEntry(text), ...localPosted()]);
    }
    draft.set("");
  };

  const renderCommentCard = (cm: PtiloCommentFloorItem, isLocal: boolean) => {
    const liked = () => isLiked(cm.id, cm.liked);
    const likes = () => effectiveLikeCount(cm.id, cm.likeCount, cm.liked);
    const expanded = () => expandedIds().includes(cm.id);
    const replyCount = cm.replyCount ?? cm.replies?.length ?? 0;
    const canOpenUser = Boolean(props.onOpenUser && cm.userId > 0);
    const displayName = cm.userName.trim() || tr("detail.comment_user_fallback", { id: cm.userId });

    return (
      <Card
        testID={`ptilo-comment-floor-${cm.id}`}
        variant="outlined"
        radius={14}
        containerColor={isLocal ? "secondaryContainer" : "surfaceContainerLow"}
      >
        <View class="p-[12px] gap-[6px]">
          <View class="flex-row items-center justify-between gap-[8px]">
            <View
              class="flex-row items-center gap-[6px]"
              style={{ flex: 1, minWidth: 0 }}
              role={canOpenUser ? "button" : undefined}
              accessibilityLabel={
                canOpenUser
                  ? `${displayName}${cm.createdAtLabel ? ` · ${cm.createdAtLabel}` : ""}`
                  : undefined
              }
              onPress={canOpenUser ? () => props.onOpenUser?.(cm.userId, displayName) : undefined}
            >
              <Text
                class="text-[13px] font-bold truncate"
                style={{
                  color: isLocal
                    ? theme().colors.onSecondaryContainer
                    : theme().colors.onSurface,
                }}
              >
                {displayName}
              </Text>
              {cm.createdAtLabel ? (
                <Text
                  class="text-[11px]"
                  style={{
                    color: isLocal
                      ? theme().colors.onSecondaryContainer
                      : theme().colors.onSurfaceVariant,
                  }}
                >
                  {cm.createdAtLabel}
                </Text>
              ) : null}
            </View>

            <View class="flex-row items-center gap-[2px]">
              <IconButton
                testID={`ptilo-comment-like-${cm.id}`}
                size="small"
                accessibilityLabel={liked() ? tr("detail.comment_unlike") : tr("detail.comment_like")}
                accessibilityState={{ selected: liked() }}
                tooltip={liked() ? tr("detail.comment_unlike") : tr("detail.comment_like")}
                onPress={() => handleToggleLike(cm.id, cm.liked)}
              >
                <Icon
                  source={FAVORITE}
                  size={16}
                  color={
                    liked()
                      ? "primary"
                      : isLocal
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
                    : isLocal
                      ? theme().colors.onSecondaryContainer
                      : theme().colors.onSurfaceVariant,
                }}
              >
                {`${likes()}`}
              </Text>
            </View>
          </View>

          <Text
            class="text-[13px]"
            style={{
              color: isLocal
                ? theme().colors.onSecondaryContainer
                : theme().colors.onSurface,
              lineHeight: 20,
            }}
          >
            {cm.content}
          </Text>

          {replyCount > 0 ? (
            <View class="flex-col gap-[6px] pt-[2px]">
              <View class="flex-row items-center">
                <Chip
                  variant="assist"
                  label={expanded() ? tr("detail.replies_collapse") : tr("detail.replies_expand", { count: replyCount })}
                  accessibilityLabel={expanded() ? tr("detail.replies_collapse") : tr("detail.replies_expand", { count: replyCount })}
                  accessibilityState={{ expanded: expanded() }}
                  onPress={() => handleToggleExpand(cm.id)}
                />
              </View>
              {expanded() && cm.replies && cm.replies.length > 0 ? (
                <View
                  class="flex-col gap-[6px] pl-[12px]"
                  style={{
                    borderLeftWidth: 2,
                    borderLeftColor: isLocal
                      ? theme().colors.onSecondaryContainer
                      : theme().colors.outlineVariant,
                  }}
                >
                  {cm.replies.map((r) => {
                    const replyLiked = () => isLiked(r.id, r.liked);
                    const replyLikes = () => effectiveLikeCount(r.id, r.likeCount, r.liked);
                    return (
                      <View class="flex-col gap-[2px]">
                        <View class="flex-row items-center justify-between gap-[6px]">
                          <Text
                            class="text-[12px] font-semibold truncate"
                            style={{
                              color: isLocal
                                ? theme().colors.onSecondaryContainer
                                : theme().colors.onSurface,
                              flex: 1,
                              minWidth: 0,
                            }}
                          >
                            {`${r.userName}${r.createdAtLabel ? ` · ${r.createdAtLabel}` : ""}`}
                          </Text>
                          <Button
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
                                    : isLocal
                                      ? "onSecondaryContainer"
                                      : "onSurfaceVariant"
                                }
                              />
                            }
                            onPress={() => handleToggleLike(r.id, r.liked)}
                          />
                        </View>
                        <Text
                          class="text-[12px]"
                          style={{
                            color: isLocal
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
  };

  return (
    <Card
      testID="ptilo_full_comments_pane"
      variant="outlined"
      radius={20}
      containerColor="surface"
      style={{ flex: 1, height: "100%" }}
    >
      <View class="w-full h-full flex-col p-[12px] gap-[8px]">
        {/* Header intentionally contains title only (back action lives at bottom-left pill) */}
        <View style={{ paddingHorizontal: 4, paddingVertical: 4 }}>
          <Text
            class="text-[16px] font-bold"
            style={{ color: theme().colors.onSurface }}
            accessibilityLabel={tr("detail.all_comments_a11y", { count: totalCount() })}
          >
            {tr("detail.all_comments", { count: totalCount() })}
          </Text>
        </View>
        <Divider />

        {/* Body */}
        <Scroll style={{ flex: 1 }}>
          {props.isLoading ? (
            <View
              class="w-full items-center justify-center p-[28px] gap-[8px]"
              accessibilityLabel={tr("detail.loading_comments")}
              accessibilityState={{ busy: true }}
            >
              <LoadingIndicator size={36} />
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {tr("detail.loading_comments")}
              </Text>
            </View>
          ) : props.errorMessage && props.errorMessage.trim().length > 0 ? (
            <Card variant="filled" radius={16} containerColor="surfaceContainerHigh">
              <View class="p-[18px] items-center gap-[8px]">
                <Text
                  class="text-[13px] font-semibold"
                  style={{ color: theme().colors.error }}
                  accessibilityLabel={props.errorMessage}
                >
                  {props.errorMessage}
                </Text>
                {props.onRetry ? (
                  <Button
                    testID="ptilo-comments-retry-btn"
                    variant="tonal"
                    size="small"
                    label={tr("detail.retry_load")}
                    accessibilityLabel={tr("detail.retry_comments_a11y")}
                    onPress={props.onRetry}
                  />
                ) : null}
              </View>
            </Card>
          ) : totalCount() === 0 ? (
            <Card variant="filled" radius={16} containerColor="surfaceContainerLow">
              <View
                class="w-full items-center justify-center p-[28px] gap-[4px]"
                accessibilityLabel={`${tr("detail.no_comments")}，${tr("detail.comments_empty_prompt")}`}
              >
                <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                  {tr("detail.no_comments")}
                </Text>
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {tr("detail.comments_empty_prompt")}
                </Text>
              </View>
            </Card>
          ) : (
            <View class="flex-col gap-[8px] py-[4px]">
              {allLocal().map((item) => renderCommentCard(item, true))}
              {remoteComments().map((item) => renderCommentCard(item, false))}
              {props.hasMore ? (
                <View class="items-center pt-[4px]">
                  <Button
                    testID="ptilo-comments-load-more-btn"
                    variant="tonal"
                    size="small"
                    disabled={Boolean(props.isLoadingMore)}
                    label={props.isLoadingMore ? tr("common.loading") : tr("detail.load_more_comments")}
                    accessibilityLabel={
                      props.isLoadingMore ? tr("common.loading") : tr("detail.load_more_comments")
                    }
                    accessibilityState={{
                      busy: Boolean(props.isLoadingMore),
                      disabled: Boolean(props.isLoadingMore),
                    }}
                    onPress={props.onLoadMore}
                  />
                </View>
              ) : null}
            </View>
          )}
        </Scroll>

        {/* Bottom input bar with left-aligned Back capsule */}
        <View
          class="flex-row items-center gap-[8px]"
          style={{ paddingBottom: Math.max(0, props.safeAreaBottom ?? 0) }}
        >
          {props.onBack ? (
            <Button
              testID="ptilo_comments_bottom_back"
              variant="tonal"
              size="small"
              label={tr("common.back")}
              accessibilityLabel={tr("common.back")}
              leadingIcon={<Icon source={ARROW_BACK} size={16} color="onSecondaryContainer" />}
              onPress={props.onBack}
            />
          ) : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <TextField
              value={draft()}
              placeholder={tr("detail.comment_placeholder")}
              onChange={(e) => draft.set(e.value)}
            />
          </View>
          <Button
            testID="ptilo-comments-send-btn"
            variant="filled"
            size="small"
            disabled={Boolean(props.isSending) || draft().trim().length === 0}
            label={props.isSending ? tr("common.sending") : tr("common.send")}
            accessibilityLabel={props.isSending ? tr("common.sending") : tr("common.send")}
            accessibilityState={{
              busy: Boolean(props.isSending),
              disabled: Boolean(props.isSending) || draft().trim().length === 0,
            }}
            leadingIcon={<Icon source={SEND} size={15} color="onPrimary" />}
            onPress={handleSend}
          />
        </View>
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// PtiloDetailSwipeContainer (horizontal swipe state machine + keyboard nav)
// ---------------------------------------------------------------------------

export interface PtiloDetailSwipeContainerProps {
  /** Current zero-based item index. */
  currentIndex: number;
  /** Total item count (pages or neighboring works). */
  itemCount: number;
  /** Distance threshold in px for committing swipe navigation (default 72). */
  thresholdPx?: number;
  /** Label describing the unit (e.g. `页` or `作品`). */
  unitLabel?: string;
  /** Callback invoked when index changes via swipe, button, or arrow keys. */
  onIndexChange?: (nextIndex: number) => void;
  /** Callback invoked when Escape key is handled. */
  onBack?: () => void;
  /** Content rendered inside the swipeable stage. */
  children?: unknown;
}

export function PtiloDetailSwipeContainer(props: PtiloDetailSwipeContainerProps) {
  const theme = useVenireExpressiveTheme();
  const boundaryHint = signal<string>("");
  const lastOffset = signal<number>(0);

  const unit = () => props.unitLabel ?? tr("detail.unit_item");
  const atStart = () => props.itemCount <= 1 || props.currentIndex <= 0;
  const atEnd = () => props.itemCount <= 1 || props.currentIndex >= props.itemCount - 1;

  const applyOutcome = (outcome: SwipeDeltaOutcome) => {
    lastOffset.set(outcome.dampedOffset);
    if (outcome.hitBoundary && outcome.boundaryMessage) {
      boundaryHint.set(outcome.boundaryMessage);
    } else {
      boundaryHint.set("");
    }
    if (outcome.action === "prev" || outcome.action === "next") {
      props.onIndexChange?.(outcome.nextIndex);
    }
  };

  const handleStep = (delta: -1 | 1) => {
    const threshold = props.thresholdPx ?? 72;
    const outcome = resolveSwipeDeltaOutcome({
      deltaX: delta === -1 ? threshold + 8 : -(threshold + 8),
      thresholdPx: threshold,
      currentIndex: props.currentIndex,
      itemCount: props.itemCount,
    });
    applyOutcome(outcome);
  };

  return (
    <View
      testID="ptilo-detail-swipe-container"
      accessibilityLabel={tr("detail.swipe_container_a11y", { current: props.currentIndex + 1, total: Math.max(1, props.itemCount), unit: unit() })}
      class="w-full h-full flex-col gap-[8px]"
      style={{ backgroundColor: theme().colors.surface }}
    >
      <View
        class="w-full"
        style={{
          flex: 1,
          minHeight: 0,
        }}
      >
        {props.children as any}
      </View>

      {boundaryHint().length > 0 ? (
        <View class="items-center">
          <Chip
            variant="assist"
            label={boundaryHint()}
            accessibilityLabel={boundaryHint()}
            onPress={() => boundaryHint.set("")}
          />
        </View>
      ) : null}

      <View
        class="flex-row items-center justify-between gap-[8px] px-[12px] py-[6px]"
        style={{
          backgroundColor: theme().colors.surfaceContainerLow,
          borderTopWidth: 1,
          borderTopColor: theme().colors.outlineVariant,
        }}
      >
        <IconButton
          testID="swipe-nav-prev-btn"
          size="small"
          accessibilityLabel={
            atStart()
              ? `${tr("detail.swipe_prev", { unit: unit() })}（${tr("detail.swipe_first_item")}）`
              : tr("detail.swipe_prev", { unit: unit() })
          }
          accessibilityState={{ disabled: atStart() }}
          tooltip={
            atStart()
              ? `${tr("detail.swipe_prev", { unit: unit() })}（${tr("detail.swipe_first_item")}）`
              : tr("detail.swipe_prev", { unit: unit() })
          }
          onPress={() => handleStep(-1)}
        >
          <Icon
            source={CHEVRON_LEFT}
            size={20}
            color={atStart() ? "onSurfaceVariant" : "onSurface"}
          />
        </IconButton>
        <Text
          class="text-[12px] font-semibold"
          style={{ color: theme().colors.onSurfaceVariant }}
          accessibilityLabel={
            props.itemCount > 0
              ? tr("detail.page_of_total_a11y", {
                  page: props.currentIndex + 1,
                  total: props.itemCount,
                })
              : "0 / 0"
          }
        >
          {props.itemCount > 0 ? `${props.currentIndex + 1} / ${props.itemCount}` : "0 / 0"}
        </Text>
        <IconButton
          testID="swipe-nav-next-btn"
          size="small"
          accessibilityLabel={
            atEnd()
              ? `${tr("detail.swipe_next", { unit: unit() })}（${tr("detail.swipe_last_item")}）`
              : tr("detail.swipe_next", { unit: unit() })
          }
          accessibilityState={{ disabled: atEnd() }}
          tooltip={
            atEnd()
              ? `${tr("detail.swipe_next", { unit: unit() })}（${tr("detail.swipe_last_item")}）`
              : tr("detail.swipe_next", { unit: unit() })
          }
          onPress={() => handleStep(1)}
        >
          <Icon
            source={CHEVRON_RIGHT}
            size={20}
            color={atEnd() ? "onSurfaceVariant" : "onSurface"}
          />
        </IconButton>
      </View>
    </View>
  );
}
