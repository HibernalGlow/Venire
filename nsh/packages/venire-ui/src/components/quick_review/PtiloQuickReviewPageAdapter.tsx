/**
 * Atomic 1:1 composition adapters for:
 * - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page.dart`
 * - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page_actions.dart`
 * - `vendor/ptilo/flutter/lib/features/quick_review/ptilo_scoped_quick_review.dart`
 */

import { signal, Text, View } from "nsh";
import { getDownloadScheme } from "../downloads/ptilo_download_models";
import { PtiloDownloadConfirmDialog } from "../downloads/PtiloDownloadProgressAndStatus";
import {
  PtiloQuickReviewControlDialAdapter,
  PtiloQuickReviewHeaderAdapter,
  PtiloQuickReviewStartCardAdapter,
} from "./PtiloQuickReviewChromeAdapter";
import {
  PtiloSpringStackReviewStageAdapter,
  type PtiloQuickReviewArtworkItem,
} from "./PtiloQuickReviewStageAdapter";
import {
  type PtiloQuickReviewControlConfig,
  type QuickReviewDialActionId,
  type QuickReviewPresentationMode,
} from "./ptilo_quick_review_models";

export type { QuickReviewPresentationMode };

function presentationLabel(mode: QuickReviewPresentationMode): string {
  switch (mode) {
    case "stack":
      return "布局：卡片栈";
    case "social":
      return "布局：信息流";
    case "grid":
      return "布局：网格";
    case "masonry":
      return "布局：瀑布流";
  }
}

function nextPresentationMode(mode: QuickReviewPresentationMode): QuickReviewPresentationMode {
  switch (mode) {
    case "masonry":
      return "grid";
    case "grid":
      return "social";
    case "social":
      return "stack";
    case "stack":
      return "masonry";
  }
}

export interface PtiloQuickReviewPageAdapterProps {
  readonly artworks: () => readonly PtiloQuickReviewArtworkItem[];
  readonly hasActiveBatch: () => boolean;
  readonly reviewedCount: () => number;
  readonly batchIndex?: () => number;
  readonly batchHistoryCount?: () => number;
  readonly canGoPreviousBatch: () => boolean;
  readonly canUndo?: () => boolean;
  readonly busy?: () => boolean;
  readonly ready?: () => boolean;
  readonly error?: () => string | null;
  readonly sourceLabel?: string | null;
  readonly config?: () => PtiloQuickReviewControlConfig | undefined;
  readonly presentation?: () => QuickReviewPresentationMode;
  readonly bubbleCount?: () => number;
  readonly isBubble?: boolean;
  readonly isDark: () => boolean;
  readonly isPhone?: () => boolean;
  readonly onStartBatch: () => void;
  readonly onCompleteBatch: () => void;
  readonly onNextBatch: () => void;
  readonly onPreviousBatch: () => void;
  readonly onEndBatchConfirmed: () => void;
  readonly onUndo?: () => void;
  readonly onCycleLayout?: (next: QuickReviewPresentationMode) => void;
  readonly onOpenSettings: () => void;
  readonly onOpenBubbles?: () => void;
  readonly onOpenEmojiReaction?: (artwork: PtiloQuickReviewArtworkItem | undefined) => void;
  readonly onTogglePresentation?: () => void;
  readonly onOpenDetail?: (artwork: PtiloQuickReviewArtworkItem) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (artwork: PtiloQuickReviewArtworkItem) => void;
  readonly onToggleKeep?: (artwork: PtiloQuickReviewArtworkItem) => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

export function PtiloQuickReviewPageAdapter(props: PtiloQuickReviewPageAdapterProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const stackIndex = signal(0);
  const confirmEndOpen = signal(false);
  const localPresentation = signal<QuickReviewPresentationMode>("masonry");

  const activePresentation = () =>
    props.presentation ? props.presentation() : localPresentation();

  const isEnabled = () =>
    (props.ready ? props.ready() : true) && !(props.busy ? props.busy() : false);

  const cycleLayout = () => {
    const next = nextPresentationMode(activePresentation());
    localPresentation.set(next);
    props.onCycleLayout?.(next);
  };

  const dispatchDialAction = (action: QuickReviewDialActionId) => {
    switch (action) {
      case "complete_batch":
        props.onCompleteBatch();
        break;
      case "next_batch":
        props.onNextBatch();
        break;
      case "previous_batch":
        props.onPreviousBatch();
        break;
      case "open_bubbles":
        props.onOpenBubbles?.();
        break;
      case "end_batch":
        confirmEndOpen.set(true);
        break;
      case "toggle_layout":
        cycleLayout();
        break;
      case "open_settings":
        props.onOpenSettings();
        break;
      case "open_emoji_reaction": {
        const items = props.artworks();
        const safeIdx = Math.max(0, Math.min(stackIndex(), Math.max(0, items.length - 1)));
        props.onOpenEmojiReaction?.(items.length > 0 ? items[safeIdx] : undefined);
        break;
      }
      case "none":
        break;
    }
  };

  return (
    <View
      testID={props.testID ?? "ptilo_quick_review_page"}
      style={{ flexDirection: "column", rowGap: 10 }}
    >
      <PtiloQuickReviewHeaderAdapter
        isDark={props.isDark}
        showBackButton={Boolean(props.onClose)}
        onBack={props.onClose}
        onOpenSettings={props.onOpenSettings}
        state={() => ({
          hasActiveBatch: props.hasActiveBatch(),
          reviewedCount: props.reviewedCount(),
          totalItemCount: props.artworks().length,
          batchIndex: props.batchIndex?.() ?? 1,
          batchHistoryCount: props.batchHistoryCount?.() ?? 1,
          busy: Boolean(props.busy?.()),
          hasAccount: true,
          sourceLabel: props.sourceLabel,
          mediaLabel: "插画",
          preferenceSourceLabel: "推荐",
        })}
      />

      {/* Page Actions Strip (mirrors _PtiloQuickReviewPageActions._reviewActions) */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <View
          testID="quick_review_undo"
          role="button"
          onPress={() => {
            if (isEnabled() && props.canUndo?.()) props.onUndo?.();
          }}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: scheme().surfaceContainerHigh,
            opacity: isEnabled() && props.canUndo?.() ? 1 : 0.45,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>撤销回顾</Text>
        </View>

        <View
          testID="quick_review_layout_toggle"
          role="button"
          onPress={cycleLayout}
          style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
            {presentationLabel(activePresentation())}
          </Text>
        </View>

        {props.onTogglePresentation ? (
          <View
            testID="quick_review_presentation_toggle"
            role="button"
            onPress={props.onTogglePresentation}
            style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
              {props.isBubble ? "原地打开" : "气泡打开"}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Main Content */}
      {!props.hasActiveBatch() ? (
        <PtiloQuickReviewStartCardAdapter
          isDark={props.isDark}
          state={() => ({
            mediaLabel: "插画",
            sourceLabel: props.sourceLabel,
            preferenceSourceLabel: "推荐",
            batchSize: 20,
            filterRead: true,
            includePartialImages: true,
            hasAccount: true,
            canGoPreviousBatch: props.canGoPreviousBatch(),
            enabled: isEnabled(),
            error: props.error?.() ?? null,
          })}
          onStart={props.onStartBatch}
          onPreviousBatch={props.onPreviousBatch}
          onSettings={props.onOpenSettings}
        />
      ) : null}

      {props.hasActiveBatch() && activePresentation() === "stack" ? (
        <PtiloSpringStackReviewStageAdapter
          artworks={props.artworks}
          currentIndex={stackIndex}
          onAdvanceIndex={(idx) => stackIndex.set(idx)}
          isDark={props.isDark}
          onOpenDetail={props.onOpenDetail}
          onToggleBookmark={props.onToggleBookmark}
          onToggleKeep={props.onToggleKeep}
          onOpenArtist={props.onOpenArtist}
        />
      ) : null}

      {props.hasActiveBatch() && activePresentation() !== "stack" ? (
        <View
          testID="quick_review_feed_list"
          style={{
            flexDirection: activePresentation() === "grid" ? "row" : "column",
            flexWrap: activePresentation() === "grid" ? "wrap" : "nowrap",
            columnGap: activePresentation() === "grid" ? 8 : 0,
            rowGap: 8,
          }}
        >
          {props.artworks().map((art) => (
            <View
              testID={`qr_feed_item_${art.id}`}
              role="button"
              onPress={() => {
                if (isEnabled()) props.onOpenDetail?.(art);
              }}
              style={{
                width:
                  activePresentation() === "grid"
                    ? props.isPhone?.()
                      ? "48%"
                      : "31%"
                    : "100%",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                padding: 12,
                borderRadius: 14,
                backgroundColor: scheme().surfaceContainerLow,
                borderWidth: 1,
                borderColor: scheme().outlineVariant,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSurface }}>{art.title}</Text>
                <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>{art.artistName}</Text>
              </View>
              <View
                testID={`qr_feed_artist_${art.id}`}
                role="button"
                onPress={() => props.onOpenArtist?.(art.artistId, art.artistName)}
                style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
              >
                <Text style={{ fontSize: 10, fontWeight: "700", color: scheme().onSecondaryContainer }}>画师</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {/* End Batch Confirm Dialog */}
      <PtiloDownloadConfirmDialog
        testID="quick_review_end_batch_confirm"
        open={confirmEndOpen}
        isDark={props.isDark}
        title="结束当前批次"
        body="这会退出当前批次视图，已读记录与历史批次仍会保留。"
        confirmLabel="结束批次"
        onCancel={() => confirmEndOpen.set(false)}
        onConfirm={() => {
          confirmEndOpen.set(false);
          if (isEnabled()) props.onEndBatchConfirmed();
        }}
      />

      {/* Bottom Control Dial */}
      <PtiloQuickReviewControlDialAdapter
        config={props.config}
        isDark={props.isDark}
        isPhone={() => Boolean(props.isPhone?.())}
        enabled={isEnabled}
        hasActiveBatch={props.hasActiveBatch}
        canGoPreviousBatch={props.canGoPreviousBatch}
        bubbleCount={() => props.bubbleCount?.() ?? 0}
        onDispatchAction={dispatchDialAction}
      />
    </View>
  );
}

export interface PtiloScopedQuickReviewProps {
  readonly title: string;
  readonly works: () => readonly PtiloQuickReviewArtworkItem[];
  readonly config?: () => PtiloQuickReviewControlConfig | undefined;
  readonly isDark: () => boolean;
  readonly batchSize?: number;
  readonly onNextBatch?: () => void;
  readonly onPreviousBatch?: () => void;
  readonly onOpenSettings?: () => void;
  readonly onOpenEmojiReaction?: (artwork: PtiloQuickReviewArtworkItem | undefined) => void;
  readonly onOpenDetail?: (artwork: PtiloQuickReviewArtworkItem) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onClose: () => void;
  readonly testID?: string;
}

const SCOPED_BATCH_SIZE_OPTIONS: readonly number[] = [10, 20, 50];

export interface ScopedBatchState<T> {
  readonly totalBatches: number;
  readonly clampedBatchIndex: number;
  readonly items: readonly T[];
  readonly canGoPreviousBatch: boolean;
  readonly canGoNextBatch: boolean;
}

export function computeScopedBatchState<T>(
  allItems: readonly T[],
  batchIndex: number,
  batchSize: number,
): ScopedBatchState<T> {
  const safeSize = Math.max(1, Math.floor(batchSize));
  const totalBatches = Math.max(1, Math.ceil(allItems.length / safeSize));
  const clampedBatchIndex = Math.max(0, Math.min(Math.floor(batchIndex), totalBatches - 1));
  const start = clampedBatchIndex * safeSize;
  const items = allItems.length <= safeSize ? allItems : allItems.slice(start, start + safeSize);
  return {
    totalBatches,
    clampedBatchIndex,
    items,
    canGoPreviousBatch: clampedBatchIndex > 0,
    canGoNextBatch: clampedBatchIndex + 1 < totalBatches,
  };
}

/**
 * 1:1 port of `_PtiloScopedQuickReviewRoute` (`ptilo_scoped_quick_review.dart`):
 * - Guards empty `works`
 * - Manages scoped batch pagination and inline settings when host omits callbacks
 * - Calls `onClose()` before forwarding `onOpenDetail` / `onOpenArtist` (matching Navigator.pop)
 */
export function PtiloScopedQuickReviewAdapter(props: PtiloScopedQuickReviewProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const hasBatch = signal(true);
  const batchIndex = signal(0);
  const maxBatchIndex = signal(0);
  const settingsOpen = signal(false);
  const localBatchSize = signal(
    props.batchSize && props.batchSize > 0 ? Math.floor(props.batchSize) : 20,
  );

  const batchState = () =>
    computeScopedBatchState(props.works(), batchIndex(), localBatchSize());

  const handleNextBatch = () => {
    if (props.onNextBatch) {
      props.onNextBatch();
      return;
    }
    const state = batchState();
    if (state.canGoNextBatch) {
      const next = state.clampedBatchIndex + 1;
      batchIndex.set(next);
      maxBatchIndex.set(Math.max(maxBatchIndex(), next));
      hasBatch.set(true);
    } else {
      hasBatch.set(false);
    }
  };

  const handlePreviousBatch = () => {
    if (props.onPreviousBatch) {
      props.onPreviousBatch();
      return;
    }
    const state = batchState();
    if (state.canGoPreviousBatch) {
      batchIndex.set(state.clampedBatchIndex - 1);
      hasBatch.set(true);
    }
  };

  const handleOpenSettings = () => {
    if (props.onOpenSettings) {
      props.onOpenSettings();
      return;
    }
    settingsOpen.update((open) => !open);
  };

  const applyBatchSize = (nextSize: number) => {
    localBatchSize.set(Math.max(1, Math.floor(nextSize)));
    batchIndex.set(0);
    hasBatch.set(true);
  };

  return (
    props.works().length > 0 ? (
      <View style={{ flexDirection: "column", rowGap: 8 }}>
        <PtiloQuickReviewPageAdapter
          testID={props.testID ?? "ptilo_scoped_quick_review"}
          artworks={() => batchState().items}
          hasActiveBatch={hasBatch}
          reviewedCount={() => 0}
          batchIndex={() => batchState().clampedBatchIndex + 1}
          batchHistoryCount={() => Math.max(maxBatchIndex() + 1, batchState().totalBatches)}
          canGoPreviousBatch={() => batchState().canGoPreviousBatch}
          sourceLabel={props.title}
          config={props.config}
          isDark={props.isDark}
          onStartBatch={() => hasBatch.set(true)}
          onCompleteBatch={() => hasBatch.set(false)}
          onNextBatch={handleNextBatch}
          onPreviousBatch={handlePreviousBatch}
          onEndBatchConfirmed={() => {
            hasBatch.set(false);
            props.onClose();
          }}
          onOpenSettings={handleOpenSettings}
          onOpenEmojiReaction={props.onOpenEmojiReaction}
          onOpenDetail={(art) => {
            props.onClose();
            props.onOpenDetail?.(art);
          }}
          onOpenArtist={(artistId, artistName) => {
            props.onClose();
            props.onOpenArtist?.(artistId, artistName);
          }}
          onClose={props.onClose}
        />

        {settingsOpen() && !props.onOpenSettings ? (
          <View
            testID="scoped_quick_review_settings_panel"
            style={{
              padding: 12,
              borderRadius: 16,
              backgroundColor: scheme().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: scheme().outlineVariant,
              flexDirection: "column",
              rowGap: 8,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
                回顾批次设置
              </Text>
              <View
                testID="scoped_quick_review_settings_close"
                role="button"
                onPress={() => settingsOpen.set(false)}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: scheme().secondaryContainer,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
                  关闭
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              {SCOPED_BATCH_SIZE_OPTIONS.map((size) => (
                <View
                  testID={`scoped_quick_review_batch_size_${size}`}
                  role="button"
                  onPress={() => applyBatchSize(size)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor:
                      localBatchSize() === size
                        ? scheme().primary
                        : scheme().surfaceContainer,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "700",
                      color:
                        localBatchSize() === size
                          ? scheme().onPrimary
                          : scheme().onSurface,
                    }}
                  >
                    {`每批 ${size} 项`}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    ) : null
  );
}
