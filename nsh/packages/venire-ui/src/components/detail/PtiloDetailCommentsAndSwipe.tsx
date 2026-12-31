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
  SEND,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  buildLocalCommentEntry,
  PtiloCommentFloorCard,
  resolveKeyboardNavKey,
  resolveSwipeDeltaOutcome,
  toggleCommentExpanded,
  type PtiloCommentFloorItem,
  type SwipeDeltaOutcome,
} from "./PtiloDetailCommentsParts";

export type {
  PtiloCommentReplyItem,
  PtiloCommentFloorItem,
  SwipeNavAction,
  SwipeDeltaInput,
  SwipeDeltaOutcome,
} from "./PtiloDetailCommentsParts";
export {
  buildLocalCommentEntry,
  toggleCommentLike,
  toggleCommentExpanded,
  appendCommentReplies,
  resolveSwipeDeltaOutcome,
  resolveKeyboardNavKey,
  PtiloCommentFloorCard,
} from "./PtiloDetailCommentsParts";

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

  const isExpanded = (commentId: string) => expandedIds().includes(commentId);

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
              {allLocal().map((item) => (
                <PtiloCommentFloorCard
                  comment={item}
                  isLocal={true}
                  isLiked={isLiked}
                  effectiveLikeCount={effectiveLikeCount}
                  isExpanded={isExpanded}
                  onToggleLike={handleToggleLike}
                  onToggleExpand={handleToggleExpand}
                  onOpenUser={props.onOpenUser}
                />
              ))}
              {remoteComments().map((item) => (
                <PtiloCommentFloorCard
                  comment={item}
                  isLocal={false}
                  isLiked={isLiked}
                  effectiveLikeCount={effectiveLikeCount}
                  isExpanded={isExpanded}
                  onToggleLike={handleToggleLike}
                  onToggleExpand={handleToggleExpand}
                  onOpenUser={props.onOpenUser}
                />
              ))}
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
              leadingIcon={<Icon source={ARROW_BACK} size={16} color={theme().colors.onSecondaryContainer} />}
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
            leadingIcon={<Icon source={SEND} size={15} color={theme().colors.onPrimary} />}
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
  /** Whether horizontal touch/pointer drag switches items (default true for standalone, gated by user setting in app). */
  swipeGestureEnabled?: boolean;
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
  const dragStartX = signal<number | null>(null);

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

  const handleDragStart = (clientX: number) => {
    if (props.swipeGestureEnabled === false) return;
    if (!Number.isFinite(clientX)) return;
    dragStartX.set(clientX);
  };

  const handleDragEnd = (clientX: number) => {
    const start = dragStartX();
    dragStartX.set(null);
    if (props.swipeGestureEnabled === false) return;
    if (start === null || !Number.isFinite(clientX)) return;
    const deltaX = clientX - start;
    if (Math.abs(deltaX) < 12) return;
    const outcome = resolveSwipeDeltaOutcome({
      deltaX,
      thresholdPx: props.thresholdPx ?? 72,
      currentIndex: props.currentIndex,
      itemCount: props.itemCount,
    });
    applyOutcome(outcome);
  };

  const handleDragCancel = () => {
    dragStartX.set(null);
    lastOffset.set(0);
  };

  const handleKeyDown = (event: { key?: string; preventDefault?: () => void }) => {
    const key = event?.key ?? "";
    const result = resolveKeyboardNavKey(key, props.currentIndex, props.itemCount);
    if (result.action === "noop") return;
    event.preventDefault?.();
    if (result.action === "back") {
      props.onBack?.();
      return;
    }
    if (result.action === "boundary") {
      if (result.boundaryMessage) boundaryHint.set(result.boundaryMessage);
      return;
    }
    boundaryHint.set("");
    lastOffset.set(0);
    props.onIndexChange?.(result.nextIndex);
  };

  return (
    <View
      testID="ptilo-detail-swipe-container"
      accessibilityLabel={tr("detail.swipe_container_a11y", { current: props.currentIndex + 1, total: Math.max(1, props.itemCount), unit: unit() })}
      class="w-full h-full flex-col gap-[8px]"
      style={{ backgroundColor: theme().colors.surface }}
      onKeyDown={handleKeyDown}
    >
      <View
        class="w-full"
        style={{
          flex: 1,
          minHeight: 0,
        }}
        onTouchStart={(e) => handleDragStart(e.pageX)}
        onTouchEnd={(e) => handleDragEnd(e.pageX)}
        onTouchCancel={() => handleDragCancel()}
        onPressDown={(e) => {
          if (dragStartX() === null) handleDragStart(e.pagePosition.x);
        }}
        onPressUp={(e) => {
          if (dragStartX() !== null) handleDragEnd(e.pagePosition.x);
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
