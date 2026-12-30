/**
 * Shell-level Quick Review page bound to `FreyaSharedStore` so `App.tsx` stays thin.
 * Reads and persists the exact original Flutter `~/.freya/` (`ptilo_settings_kv`) keys:
 * - `quickReview.controlConfig` (JSON string matching `PtiloQuickReviewControlConfig.toJson()`)
 * - `quickReview.presentation` (`"stack" | "masonry" | "grid" | "social"`)
 * - `ptiloExtensions.completeBatchAdvances` (boolean)
 * - `quickReview.autoEnterReview` (boolean)
 *
 * Wired directly to the 1:1 Flutter `venire_quick_review` components:
 * - `QuickReviewBottomBar`
 * - `QuickReviewOptionsContent` (driven by `QuickReviewPreferences`)
 */
import { signal, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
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
import {
  QuickReviewBottomBar,
  QuickReviewOptionsContent,
  type QuickReviewPreferences,
  type QuickReviewResetScope,
} from "../src/flutter_parity/venire_quick_review/quick_review_widgets";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  formatQuickReviewPersistError,
  PERSIST_OPERATION_LABELS,
  PRESENTATION_LABELS,
  QuickReviewPersistErrorBanner,
  QuickReviewShellEmptyState,
  QuickReviewShellStatusBar,
  type QuickReviewPersistError,
} from "./ptilo_quick_review_shell_parts";

export {
  formatQuickReviewPersistError,
  type QuickReviewPersistError,
} from "./ptilo_quick_review_shell_parts";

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
  readonly onPersistError?: (error: QuickReviewPersistError) => void;
}

export function PtiloQuickReviewShellPage(
  props: PtiloQuickReviewShellPageProps,
): JSX.Element {
  const { store } = props;
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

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

  const initialPresentation = readPresentation();
  const batchIndex = signal(0);
  const batchHistoryCount = signal(1);
  const activeIndex = signal(0);
  const hasActiveBatch = signal(
    store.boolValue(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview, true),
  );
  const undoStack = signal<readonly number[]>([]);
  const localConfig = signal<PtiloQuickReviewControlConfig>(readConfig());
  const localPresentation = signal<QuickReviewPresentationMode>(initialPresentation);
  const localAutoAdvance = signal(
    store.boolValue(
      QUICK_REVIEW_STORAGE_KEYS.autoAdvance,
      FREYA_PTILO_DEFAULTS.layout.quickReviewAutoAdvance,
    ),
  );
  const localAutoEnter = signal(
    store.boolValue(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview, true),
  );
  const showOptionsPanel = signal(false);
  const persistBusy = signal(false);
  const reviewPreferences = signal<QuickReviewPreferences>({
    layout: initialPresentation === "stack" ? "focused" : "grid",
    source: "following",
    batchSize: 40,
    filterRead: true,
    includePartialImages: true,
    media: "illustrations",
    openDetailOnImageTap: true,
  });
  const lastPersistError = signal<QuickReviewPersistError | null>(null);

  const resolveArtworkCover = (a: LivePtiloArtwork): string | undefined => {
    if (typeof a.cover === "string" && a.cover.trim().length > 0) {
      return a.cover.trim();
    }
    if (a.cover && typeof a.cover !== "string") {
      return a.cover as unknown as string;
    }
    const candidates = [a.previewUrl, a.pagePreviewUrls?.[0], a.pageUrls?.[0]];
    for (const url of candidates) {
      if (typeof url === "string" && url.trim().length > 0) return url.trim();
    }
    return undefined;
  };

  const reviewItems: readonly QuickReviewArtworkItem[] = props.artworks.map((a) => ({
    id: a.id,
    title: a.title,
    artistName: a.artistName,
    previewUrl: resolveArtworkCover(a),
    pageCount: a.pageCount ?? a.pageUrls?.length ?? 1,
    width: a.width,
    height: a.height,
    bookmarked: props.bookmarkedIds.includes(a.id),
    kept: props.keptIds.includes(a.id),
  }));

  const persistSettingAsync = async (
    key: string,
    operation: string,
    value: string | boolean,
  ): Promise<boolean> => {
    persistBusy.set(true);
    try {
      await store.setSettingValue(key, value);
      const current = lastPersistError();
      if (current && current.key === key) {
        lastPersistError.set(null);
      }
      return true;
    } catch (err: unknown) {
      const record = formatQuickReviewPersistError(key, operation, err);
      lastPersistError.set(record);
      props.onPersistError?.(record);
      console.error(
        `[PtiloQuickReviewShellPage] Failed to persist "${record.key}" (${record.operation}) at ${record.timestamp}:`,
        err,
      );
      return false;
    } finally {
      persistBusy.set(false);
    }
  };

  const persistSetting = (
    key: string,
    operation: string,
    value: string | boolean,
  ) => {
    void persistSettingAsync(key, operation, value);
  };

  const persistConfig = (next: PtiloQuickReviewControlConfig) => {
    localConfig.set(next);
    const encoded = JSON.stringify(
      serializeQuickReviewControlConfig(next, { includeLegacySlots: true }),
    );
    persistSetting(QUICK_REVIEW_STORAGE_KEYS.controlConfig, "controlConfig", encoded);
  };

  const persistPresentationAsync = async (
    mode: QuickReviewPresentationMode,
  ): Promise<boolean> => {
    const ok = await persistSettingAsync(
      QUICK_REVIEW_STORAGE_KEYS.presentation,
      "presentation",
      mode,
    );
    if (ok) {
      localPresentation.set(mode);
      reviewPreferences.update((prev) => ({
        ...prev,
        layout: mode === "stack" ? "focused" : "grid",
      }));
    }
    return ok;
  };

  const persistPresentation = (mode: QuickReviewPresentationMode) => {
    localPresentation.set(mode);
    persistSetting(QUICK_REVIEW_STORAGE_KEYS.presentation, "presentation", mode);
  };

  const persistAutoAdvanceAsync = async (enabled: boolean): Promise<boolean> => {
    const ok = await persistSettingAsync(
      QUICK_REVIEW_STORAGE_KEYS.autoAdvance,
      "autoAdvance",
      enabled,
    );
    if (ok) localAutoAdvance.set(enabled);
    return ok;
  };

  const persistAutoAdvance = (enabled: boolean) => {
    localAutoAdvance.set(enabled);
    persistSetting(QUICK_REVIEW_STORAGE_KEYS.autoAdvance, "autoAdvance", enabled);
  };

  const persistAutoEnterAsync = async (enabled: boolean): Promise<boolean> => {
    const ok = await persistSettingAsync(
      QUICK_REVIEW_STORAGE_KEYS.autoEnterReview,
      "autoEnterReview",
      enabled,
    );
    if (ok) localAutoEnter.set(enabled);
    return ok;
  };

  const persistAutoEnter = (enabled: boolean) => {
    localAutoEnter.set(enabled);
    persistSetting(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview, "autoEnterReview", enabled);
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

  const handleCompleteBatch = () => {
    if (localAutoAdvance()) {
      handleNextBatch();
    } else {
      hasActiveBatch.set(false);
    }
  };

  const handleResetRead = (scope: QuickReviewResetScope) => {
    undoStack.set([]);
    activeIndex.set(0);
    if (scope === "account") {
      batchIndex.set(0);
      batchHistoryCount.set(1);
    }
    hasActiveBatch.set(localAutoEnter());
    showOptionsPanel.set(false);
  };

  const isEmpty = props.artworks.length === 0;
  const persistError = lastPersistError();
  const reviewedCount = undoStack().length;
  const canPrevBatch = batchIndex() > 0;
  const canUndo = reviewedCount > 0;
  const bubbleCount = props.bubbleCount ?? 0;
  const currentMode = localPresentation();
  const modeLabel = PRESENTATION_LABELS[currentMode];
  const batchNumber = batchIndex() + 1;
  const activeBatch = hasActiveBatch();
  const errorText = persistError
    ? `保存设置失败（${PERSIST_OPERATION_LABELS[persistError.operation] ?? persistError.operation}）：${persistError.message}，请重试或稍后再试。`
    : null;

  return (
    <View
      testID="ptilo-quick-review-shell-page"
      accessibilityLabel="快速回顾壳层页面"
      accessibilityState={{ disabled: false }}
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        position: "relative",
        backgroundColor: scheme().surface,
        rowGap: 6,
      }}
    >
      <QuickReviewShellStatusBar
        isCompact={props.isCompact}
        modeLabel={modeLabel}
        batchNumber={batchNumber}
        reviewedCount={reviewedCount}
        artworkCount={props.artworks.length}
        isEmpty={isEmpty}
        activeBatch={activeBatch}
        autoAdvance={localAutoAdvance()}
        canPrevBatch={canPrevBatch}
        canUndo={canUndo}
        bubbleCount={bubbleCount}
        optionsOpen={showOptionsPanel()}
        onPreviousBatch={handlePreviousBatch}
        onUndo={handleUndo}
        onToggleBatch={() => {
          if (activeBatch) {
            hasActiveBatch.set(false);
          } else {
            activeIndex.set(0);
            hasActiveBatch.set(true);
          }
        }}
        onToggleOptions={() => showOptionsPanel.update((v) => !v)}
        onOpenBubbles={props.onOpenBubbles}
      />

      {errorText ? (
        <QuickReviewPersistErrorBanner
          isCompact={props.isCompact}
          errorText={errorText}
          onDismiss={() => lastPersistError.set(null)}
        />
      ) : null}

      {isEmpty ? (
        <QuickReviewShellEmptyState
          isCompact={props.isCompact}
          bubbleCount={bubbleCount}
          onResetConfig={() => persistConfig(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG)}
          onOpenBubbles={props.onOpenBubbles}
        />
      ) : (
        <View style={{ flex: 1, minHeight: 0, width: "100%" }}>
          <Tree__PtiloQuickReviewPageState_build
            artworks={reviewItems}
            hasActiveBatch={activeBatch}
            reviewedCount={reviewedCount}
            currentIndex={activeIndex()}
            presentation={currentMode}
            isPhone={props.isCompact}
            canGoPreviousBatch={canPrevBatch}
            canUndo={canUndo}
            bubbleCount={bubbleCount}
            error={errorText}
            autoAdvance={localAutoAdvance()}
            autoEnterReview={localAutoEnter()}
            controlConfig={localConfig()}
            hideHeader={true}
            hideControlDial={true}
            onStartBatch={() => {
              activeIndex.set(0);
              hasActiveBatch.set(true);
            }}
            onPreviousBatch={handlePreviousBatch}
            onNextBatch={handleNextBatch}
            onCompleteBatch={handleCompleteBatch}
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
        </View>
      )}

      <View
        style={{
          width: "100%",
          paddingHorizontal: props.isCompact ? 10 : 18,
          paddingTop: 2,
          paddingBottom: 10,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <QuickReviewBottomBar
          hasActiveBatch={activeBatch}
          enabled={!isEmpty && !persistBusy()}
          canGoPreviousBatch={canPrevBatch}
          canGoNextSavedBatch={batchIndex() + 1 < batchHistoryCount()}
          onPreviousBatch={handlePreviousBatch}
          onNextBatch={handleNextBatch}
          onCompleteBatch={handleCompleteBatch}
          onEndBatch={() => hasActiveBatch.set(false)}
          onPopOutToBubble={props.onOpenBubbles}
        />
      </View>

      {showOptionsPanel() ? (
        <View
          testID="qr-shell-options-panel"
          accessibilityLabel="快速回顾原版选项面板"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            width: props.isCompact ? "100%" : 420,
            backgroundColor: scheme().surfaceContainerLow,
            borderLeftWidth: props.isCompact ? 0 : 1,
            borderColor: scheme().outlineVariant,
            zIndex: 20,
          }}
        >
          <QuickReviewOptionsContent
            preferences={reviewPreferences()}
            hasAccount={true}
            hasBatch={activeBatch}
            busy={persistBusy()}
            presentation={currentMode}
            gridLabel="网格"
            autoAdvance={localAutoAdvance()}
            autoEnterReview={localAutoEnter()}
            saveError={() => lastPersistError()?.message ?? null}
            onDismiss={() => showOptionsPanel.set(false)}
            onPresentationChange={async (next) => {
              if (
                next !== "stack" &&
                next !== "masonry" &&
                next !== "grid" &&
                next !== "social"
              ) {
                return false;
              }
              return await persistPresentationAsync(next);
            }}
            onAutoAdvanceChange={persistAutoAdvanceAsync}
            onAutoEnterReviewChange={persistAutoEnterAsync}
            onSave={async (next) => {
              reviewPreferences.set(next);
              if (next.layout === "focused" && localPresentation() !== "stack") {
                return await persistPresentationAsync("stack");
              }
              if (next.layout === "grid" && localPresentation() === "stack") {
                return await persistPresentationAsync("masonry");
              }
              return true;
            }}
            onReset={handleResetRead}
          />
        </View>
      ) : null}
    </View>
  );
}
