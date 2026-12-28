/**
 * Shell-level Quick Review page bound to `FreyaSharedStore` so `App.tsx` stays thin.
 * Reads and persists the exact original Flutter `~/.freya/` (`ptilo_settings_kv`) keys:
 * - `quickReview.controlConfig` (JSON string matching `PtiloQuickReviewControlConfig.toJson()`)
 * - `quickReview.presentation` (`"stack" | "masonry" | "grid" | "social"`)
 * - `ptiloExtensions.completeBatchAdvances` (boolean)
 * - `quickReview.autoEnterReview` (boolean)
 */
import { signal, type JSX } from "nsh";
import {
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  parseQuickReviewControlConfig,
  QUICK_REVIEW_STORAGE_KEYS,
  resolveQuickReviewPresentation,
  serializeQuickReviewControlConfig,
  type PtiloQuickReviewControlConfig,
  type QuickReviewPresentationMode,
} from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";
import {
  Tree__PtiloQuickReviewPageState_build,
  type QuickReviewArtworkItem,
} from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_page";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import type { LivePtiloArtwork } from "../src/ptiloBackend";

export interface PtiloQuickReviewShellPageProps {
  readonly store: FreyaSharedStore;
  readonly isCompact: boolean;
  readonly artworks: readonly LivePtiloArtwork[];
  readonly bookmarkedIds: readonly string[];
  readonly keptIds: readonly string[];
  readonly bubbleCount?: number;
  readonly onOpenDetail: (id: string) => void;
  readonly onToggleBookmark: (id: string) => void;
  readonly onToggleKeep: (art: LivePtiloArtwork) => void;
  readonly onOpenBubbles?: () => void;
}

export function PtiloQuickReviewShellPage(
  props: PtiloQuickReviewShellPageProps,
): JSX.Element {
  const { store } = props;

  const fallbackConfig = parseQuickReviewControlConfig(
    FREYA_PTILO_DEFAULTS.quickReview.controlConfig as unknown as Record<string, unknown>,
  );

  const readConfig = (): PtiloQuickReviewControlConfig => {
    const raw = store.stringValue(QUICK_REVIEW_STORAGE_KEYS.controlConfig, "");
    if (raw) return parseQuickReviewControlConfig(raw);
    return fallbackConfig;
  };

  const readPresentation = (): QuickReviewPresentationMode =>
    resolveQuickReviewPresentation(
      (k) => store.stringValue(k, ""),
      (k, fb) => store.boolValue(k, fb),
      FREYA_PTILO_DEFAULTS.quickReview.presentation,
    );

  const batchIndex = signal(0);
  const batchHistoryCount = signal(1);
  const activeIndex = signal(0);
  const hasActiveBatch = signal(
    store.boolValue(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview, true),
  );
  const undoStack = signal<readonly number[]>([]);
  const localConfig = signal<PtiloQuickReviewControlConfig>(readConfig());
  const localPresentation = signal<QuickReviewPresentationMode>(readPresentation());
  const localAutoAdvance = signal(
    store.boolValue(
      QUICK_REVIEW_STORAGE_KEYS.autoAdvance,
      FREYA_PTILO_DEFAULTS.layout.quickReviewAutoAdvance,
    ),
  );
  const localAutoEnter = signal(
    store.boolValue(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview, true),
  );

  const reviewItems: readonly QuickReviewArtworkItem[] = props.artworks.map((a) => ({
    id: a.id,
    title: a.title,
    artistName: a.artistName,
    bookmarked: props.bookmarkedIds.includes(a.id),
    kept: props.keptIds.includes(a.id),
  }));

  const persistConfig = (next: PtiloQuickReviewControlConfig) => {
    localConfig.set(next);
    const encoded = JSON.stringify(
      serializeQuickReviewControlConfig(next, { includeLegacySlots: true }),
    );
    void store.setSettingValue(QUICK_REVIEW_STORAGE_KEYS.controlConfig, encoded).catch(() => {});
  };

  const persistPresentation = (mode: QuickReviewPresentationMode) => {
    localPresentation.set(mode);
    void store.setSettingValue(QUICK_REVIEW_STORAGE_KEYS.presentation, mode).catch(() => {});
  };

  const persistAutoAdvance = (enabled: boolean) => {
    localAutoAdvance.set(enabled);
    void store.setSettingValue(QUICK_REVIEW_STORAGE_KEYS.autoAdvance, enabled).catch(() => {});
  };

  const persistAutoEnter = (enabled: boolean) => {
    localAutoEnter.set(enabled);
    void store.setSettingValue(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview, enabled).catch(() => {});
  };

  const handleAdvanceIndex = (nextIdx: number) => {
    undoStack.update((s) => [...s, activeIndex()]);
    activeIndex.set(nextIdx);
  };

  const handleUndo = () => {
    const stack = undoStack();
    if (stack.length === 0) return;
    activeIndex.set(stack[stack.length - 1]);
    undoStack.set(stack.slice(0, -1));
  };

  const handleNextBatch = () => {
    batchIndex.update((v) => v + 1);
    batchHistoryCount.update((v) => Math.max(v, batchIndex() + 1));
    activeIndex.set(0);
    hasActiveBatch.set(true);
  };

  const handlePreviousBatch = () => {
    if (batchIndex() <= 0) return;
    batchIndex.update((v) => Math.max(0, v - 1));
    activeIndex.set(0);
    hasActiveBatch.set(true);
  };

  return (
    <Tree__PtiloQuickReviewPageState_build
      artworks={reviewItems}
      hasActiveBatch={hasActiveBatch()}
      reviewedCount={undoStack().length}
      currentIndex={activeIndex()}
      presentation={localPresentation()}
      isPhone={props.isCompact}
      canGoPreviousBatch={batchIndex() > 0}
      canUndo={undoStack().length > 0}
      bubbleCount={props.bubbleCount ?? 0}
      autoAdvance={localAutoAdvance()}
      autoEnterReview={localAutoEnter()}
      controlConfig={localConfig()}
      onStartBatch={() => {
        activeIndex.set(0);
        hasActiveBatch.set(true);
      }}
      onPreviousBatch={handlePreviousBatch}
      onNextBatch={handleNextBatch}
      onCompleteBatch={() => {
        if (localAutoAdvance()) {
          handleNextBatch();
        } else {
          hasActiveBatch.set(false);
        }
      }}
      onEndBatch={() => hasActiveBatch.set(false)}
      onUndo={handleUndo}
      onAdvanceIndex={handleAdvanceIndex}
      onOpenDetail={(item) => props.onOpenDetail(item.id)}
      onToggleBookmark={(item) => props.onToggleBookmark(item.id)}
      onToggleKeep={(item) => {
        const found = props.artworks.find((a) => a.id === item.id);
        if (found) props.onToggleKeep(found);
      }}
      onChangePresentation={persistPresentation}
      onAutoAdvanceChange={persistAutoAdvance}
      onAutoEnterReviewChange={persistAutoEnter}
      onConfigChange={persistConfig}
      onResetConfig={() => persistConfig(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG)}
      onOpenBubbles={props.onOpenBubbles}
    />
  );
}
