/**
 * Shell-level Quick Review page bound to `FreyaSharedStore` so `App.tsx` stays thin.
 * Reads and persists the exact original Flutter `~/.freya/` (`ptilo_settings_kv`) keys:
 * - `quickReview.controlConfig` (JSON string matching `PtiloQuickReviewControlConfig.toJson()`)
 * - `quickReview.presentation` (`"stack" | "masonry" | "grid" | "social"`)
 * - `ptiloExtensions.completeBatchAdvances` (boolean)
 * - `quickReview.autoEnterReview` (boolean)
 */
import { signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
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
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import type { LivePtiloArtwork } from "../src/ptiloBackend";

const PRESENTATION_LABELS: Readonly<Record<QuickReviewPresentationMode, string>> = {
  stack: "卡片栈",
  social: "信息流",
  grid: "网格",
  masonry: "瀑布流",
};

const PERSIST_OPERATION_LABELS: Readonly<Record<string, string>> = {
  controlConfig: "控制配置",
  presentation: "视图模式",
  autoAdvance: "自动续批",
  autoEnterReview: "自动进入回顾",
};

export interface QuickReviewPersistError {
  readonly key: string;
  readonly operation: string;
  readonly message: string;
  readonly timestamp: string;
}

export function formatQuickReviewPersistError(
  key: string,
  operation: string,
  err: unknown,
): QuickReviewPersistError {
  const message =
    err instanceof Error && err.message.trim().length > 0
      ? err.message
      : typeof err === "string" && err.trim().length > 0
        ? err
        : "未知写入错误";
  return {
    key,
    operation,
    message,
    timestamp: new Date().toISOString(),
  };
}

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
  const lastPersistError = signal<QuickReviewPersistError | null>(null);

  const reviewItems: readonly QuickReviewArtworkItem[] = props.artworks.map((a) => ({
    id: a.id,
    title: a.title,
    artistName: a.artistName,
    bookmarked: props.bookmarkedIds.includes(a.id),
    kept: props.keptIds.includes(a.id),
  }));

  const persistSetting = (
    key: string,
    operation: string,
    value: string | boolean,
  ) => {
    void store
      .setSettingValue(key, value)
      .then(() => {
        const current = lastPersistError();
        if (current && current.key === key) {
          lastPersistError.set(null);
        }
      })
      .catch((err: unknown) => {
        const record = formatQuickReviewPersistError(key, operation, err);
        lastPersistError.set(record);
        props.onPersistError?.(record);
        console.error(
          `[PtiloQuickReviewShellPage] Failed to persist "${record.key}" (${record.operation}) at ${record.timestamp}:`,
          err,
        );
      });
  };

  const persistConfig = (next: PtiloQuickReviewControlConfig) => {
    localConfig.set(next);
    const encoded = JSON.stringify(
      serializeQuickReviewControlConfig(next, { includeLegacySlots: true }),
    );
    persistSetting(QUICK_REVIEW_STORAGE_KEYS.controlConfig, "controlConfig", encoded);
  };

  const persistPresentation = (mode: QuickReviewPresentationMode) => {
    localPresentation.set(mode);
    persistSetting(QUICK_REVIEW_STORAGE_KEYS.presentation, "presentation", mode);
  };

  const persistAutoAdvance = (enabled: boolean) => {
    localAutoAdvance.set(enabled);
    persistSetting(QUICK_REVIEW_STORAGE_KEYS.autoAdvance, "autoAdvance", enabled);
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
        backgroundColor: scheme().surface,
        rowGap: 8,
      }}
    >
      <View
        testID="qr-shell-status-bar"
        accessibilityLabel={`快速回顾状态：${modeLabel}，第 ${batchNumber} 批，已回顾 ${reviewedCount} 项，${isEmpty ? "暂无待回顾作品" : `共 ${props.artworks.length} 项`}`}
        accessibilityState={{ busy: false, selected: activeBatch }}
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: props.isCompact ? 12 : 16,
          paddingVertical: 8,
          marginHorizontal: props.isCompact ? 12 : 20,
          marginTop: 8,
          borderRadius: 16,
          borderCurve: "continuous",
          borderWidth: 1,
          borderColor: scheme().outlineVariant,
          backgroundColor: scheme().surfaceContainerLow,
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 6,
            rowGap: 4,
          }}
        >
          <Badge
            inline
            accessibilityLabel={`当前视图模式：${modeLabel}`}
            label={modeLabel}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Badge
            inline
            accessibilityLabel={`第 ${batchNumber} 批，已回顾 ${reviewedCount} 项`}
            label={`第 ${batchNumber} 批 · 已审 ${reviewedCount}`}
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
          {localAutoAdvance() ? (
            <Badge
              inline
              accessibilityLabel="已完成自动进入下一批已开启"
              label="自动续批"
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
            />
          ) : null}
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: "600",
              color: scheme().onSurfaceVariant,
            }}
          >
            {isEmpty ? "等待作品载入" : `${props.artworks.length} 项待浏览`}
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 6,
            rowGap: 4,
          }}
        >
          <View
            accessibilityLabel={canPrevBatch ? "返回上一批回顾" : "暂无上一批可返回"}
            accessibilityState={{ disabled: !canPrevBatch }}
          >
            <Button
              testID="qr-shell-prev-batch-btn"
              variant="text"
              size="extraSmall"
              label="上一批"
              disabled={!canPrevBatch}
              accessibilityLabel={canPrevBatch ? "返回上一批回顾" : "暂无上一批可返回"}
              onPress={handlePreviousBatch}
            />
          </View>
          <View
            accessibilityLabel={canUndo ? "撤销上一步回顾" : "暂无可撤销操作"}
            accessibilityState={{ disabled: !canUndo }}
          >
            <Button
              testID="qr-shell-undo-btn"
              variant="text"
              size="extraSmall"
              label="撤销"
              disabled={!canUndo}
              accessibilityLabel={canUndo ? "撤销上一步回顾" : "暂无可撤销操作"}
              onPress={handleUndo}
            />
          </View>
          <View
            accessibilityLabel={
              isEmpty
                ? "暂无作品，无法开始批次"
                : activeBatch
                  ? "暂停当前回顾批次"
                  : "开始当前回顾批次"
            }
            accessibilityState={{ selected: activeBatch, disabled: isEmpty }}
          >
            <Button
              testID="qr-shell-toggle-batch-btn"
              variant={activeBatch ? "tonal" : "filled"}
              size="extraSmall"
              label={activeBatch ? "暂停批次" : "开始批次"}
              disabled={isEmpty}
              accessibilityLabel={
                isEmpty
                  ? "暂无作品，无法开始批次"
                  : activeBatch
                    ? "暂停当前回顾批次"
                    : "开始当前回顾批次"
              }
              onPress={() => {
                if (activeBatch) {
                  hasActiveBatch.set(false);
                } else {
                  activeIndex.set(0);
                  hasActiveBatch.set(true);
                }
              }}
            />
          </View>
          {props.onOpenBubbles ? (
            <View
              accessibilityLabel={`打开气泡列表，当前 ${bubbleCount} 个气泡`}
              accessibilityState={{ disabled: false }}
            >
              <Button
                testID="qr-shell-bubbles-btn"
                variant="outlined"
                size="extraSmall"
                label={bubbleCount > 0 ? `气泡 (${bubbleCount})` : "气泡"}
                accessibilityLabel={`打开气泡列表，当前 ${bubbleCount} 个气泡`}
                onPress={props.onOpenBubbles}
              />
            </View>
          ) : null}
        </View>
      </View>

      {errorText ? (
        <View
          accessibilityLabel={`设置保存异常：${errorText}`}
          accessibilityState={{ expanded: true }}
          style={{
            marginHorizontal: props.isCompact ? 12 : 20,
          }}
        >
          <Card
            testID="qr-shell-persist-error"
            variant="outlined"
            shape="medium"
            containerColor="surfaceContainerHigh"
            accessibilityLabel={`设置保存异常：${errorText}`}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderColor: scheme().error,
              columnGap: 10,
            }}
          >
            <Text
              style={{
                flex: 1,
                minWidth: 0,
                fontSize: 12.5,
                fontWeight: "600",
                color: scheme().error,
              }}
            >
              {errorText}
            </Text>
            <View
              style={{ flexShrink: 0 }}
              accessibilityLabel="关闭保存错误提示"
              accessibilityState={{ disabled: false }}
            >
              <Button
                testID="qr-shell-dismiss-error-btn"
                variant="text"
                size="extraSmall"
                label="知道了"
                accessibilityLabel="关闭保存错误提示"
                onPress={() => lastPersistError.set(null)}
              />
            </View>
          </Card>
        </View>
      ) : null}

      {isEmpty ? (
        <View
          testID="qr-shell-empty-state"
          accessibilityLabel="快速回顾暂无待回顾作品"
          accessibilityState={{ busy: false }}
          style={{
            flex: 1,
            width: "100%",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: props.isCompact ? 16 : 24,
            paddingBottom: 24,
          }}
        >
          <Card
            variant="filled"
            shape="extraLarge"
            containerColor="surfaceContainerLow"
            accessibilityLabel="快速回顾空态提示卡片"
            style={{
              width: "100%",
              maxWidth: 460,
              padding: props.isCompact ? 20 : 28,
              rowGap: 12,
              borderWidth: 1,
              borderColor: scheme().outlineVariant,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
              <View
                accessibilityLabel="快速回顾空态徽标"
                style={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  borderRadius: 14,
                  borderCurve: "continuous",
                  backgroundColor: scheme().primaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "800",
                    color: scheme().onPrimaryContainer,
                  }}
                >
                  快评
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "800",
                    color: scheme().onSurface,
                  }}
                >
                  暂无待回顾作品
                </Text>
                <Text
                  style={{
                    fontSize: 12.5,
                    color: scheme().onSurfaceVariant,
                  }}
                >
                  请先载入浏览队列，或重置控制配置后重试。
                </Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: 8,
                rowGap: 8,
                paddingTop: 4,
              }}
            >
              <View
                accessibilityLabel="恢复快速回顾默认控制配置"
                accessibilityState={{ disabled: false }}
              >
                <Button
                  testID="qr-shell-empty-reset-btn"
                  variant="tonal"
                  size="small"
                  label="恢复默认配置"
                  accessibilityLabel="恢复快速回顾默认控制配置"
                  onPress={() => persistConfig(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG)}
                />
              </View>
              {props.onOpenBubbles ? (
                <View
                  accessibilityLabel={`打开气泡列表，当前 ${bubbleCount} 个气泡`}
                  accessibilityState={{ disabled: false }}
                >
                  <Button
                    testID="qr-shell-empty-bubbles-btn"
                    variant="outlined"
                    size="small"
                    label={bubbleCount > 0 ? `查看气泡 (${bubbleCount})` : "查看气泡"}
                    accessibilityLabel={`打开气泡列表，当前 ${bubbleCount} 个气泡`}
                    onPress={props.onOpenBubbles}
                  />
                </View>
              ) : null}
            </View>
          </Card>
        </View>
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
        </View>
      )}
    </View>
  );
}
