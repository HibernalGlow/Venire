/**
 * Sub-blocks and persistence-error helpers extracted from `PtiloQuickReviewShellPage.tsx`.
 */
import { Text, View, type JSX } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { QuickReviewPresentationMode } from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";

export const PRESENTATION_LABELS: Readonly<Record<QuickReviewPresentationMode, string>> = {
  stack: "卡片栈",
  social: "信息流",
  grid: "网格",
  masonry: "瀑布流",
};

export const PERSIST_OPERATION_LABELS: Readonly<Record<string, string>> = {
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

export interface QuickReviewShellStatusBarProps {
  readonly isCompact: boolean;
  readonly modeLabel: string;
  readonly batchNumber: number;
  readonly reviewedCount: number;
  readonly artworkCount: number;
  readonly isEmpty: boolean;
  readonly activeBatch: boolean;
  readonly autoAdvance: boolean;
  readonly canPrevBatch: boolean;
  readonly canUndo: boolean;
  readonly bubbleCount: number;
  readonly optionsOpen?: boolean;
  readonly onPreviousBatch: () => void;
  readonly onUndo: () => void;
  readonly onToggleBatch: () => void;
  readonly onToggleOptions?: () => void;
  readonly onOpenBubbles?: () => void;
}

export function QuickReviewShellStatusBar(
  props: QuickReviewShellStatusBarProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      testID="qr-shell-status-bar"
      accessibilityLabel={`快速回顾状态：${props.modeLabel}，第 ${props.batchNumber} 批，已回顾 ${props.reviewedCount} 项，${props.isEmpty ? "暂无待回顾作品" : `共 ${props.artworkCount} 项`}`}
      accessibilityState={{ busy: false, selected: props.activeBatch }}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: props.isCompact ? 10 : 14,
        paddingVertical: 6,
        marginHorizontal: props.isCompact ? 12 : 20,
        marginTop: 6,
        borderRadius: 18,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        backgroundColor: scheme().surfaceContainerLow,
        columnGap: 8,
        rowGap: 4,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          flexShrink: 1,
          minWidth: 0,
          columnGap: 6,
          rowGap: 4,
        }}
      >
        <View
          style={{
            borderRadius: 999,
            borderCurve: "continuous",
            borderWidth: 1,
            borderColor: scheme().outlineVariant,
          }}
        >
          <Badge
            inline
            accessibilityLabel={`当前视图模式：${props.modeLabel}`}
            label={props.modeLabel}
            containerColor={scheme().surfaceContainerHighest}
            contentColor={scheme().onSurface}
          />
        </View>
        <Badge
          inline
          accessibilityLabel={`第 ${props.batchNumber} 批，已回顾 ${props.reviewedCount} 项`}
          label={`第 ${props.batchNumber} 批 · 已审 ${props.reviewedCount}`}
          containerColor={scheme().primaryContainer}
          contentColor={scheme().onPrimaryContainer}
        />
        {props.autoAdvance ? (
          <Badge
            inline
            accessibilityLabel="已完成自动进入下一批已开启"
            label="自动续批"
            containerColor={scheme().tertiaryContainer}
            contentColor={scheme().onTertiaryContainer}
          />
        ) : null}
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: "600",
            color: scheme().onSurfaceVariant,
          }}
        >
          {props.isEmpty ? "等待作品载入" : `${props.artworkCount} 项`}
        </Text>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          flexShrink: 0,
          columnGap: 4,
          rowGap: 4,
        }}
      >
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={props.canPrevBatch ? "返回上一批回顾" : "暂无上一批可返回"}
          accessibilityState={{ disabled: !props.canPrevBatch }}
        >
          <Button
            testID="qr-shell-prev-batch-btn"
            variant="text"
            size="extraSmall"
            label="上一批"
            disabled={!props.canPrevBatch}
            accessibilityLabel={props.canPrevBatch ? "返回上一批回顾" : "暂无上一批可返回"}
            onPress={props.onPreviousBatch}
          />
        </View>
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={props.canUndo ? "撤销上一步回顾" : "暂无可撤销操作"}
          accessibilityState={{ disabled: !props.canUndo }}
        >
          <Button
            testID="qr-shell-undo-btn"
            variant="text"
            size="extraSmall"
            label="撤销"
            disabled={!props.canUndo}
            accessibilityLabel={props.canUndo ? "撤销上一步回顾" : "暂无可撤销操作"}
            onPress={props.onUndo}
          />
        </View>
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={
            props.isEmpty
              ? "暂无作品，无法开始批次"
              : props.activeBatch
                ? "暂停当前回顾批次"
                : "开始当前回顾批次"
          }
          accessibilityState={{ selected: props.activeBatch, disabled: props.isEmpty }}
        >
          <Button
            testID="qr-shell-toggle-batch-btn"
            variant={props.activeBatch ? "tonal" : "filled"}
            size="extraSmall"
            label={props.activeBatch ? "暂停批次" : "开始批次"}
            disabled={props.isEmpty}
            accessibilityLabel={
              props.isEmpty
                ? "暂无作品，无法开始批次"
                : props.activeBatch
                  ? "暂停当前回顾批次"
                  : "开始当前回顾批次"
            }
            onPress={props.onToggleBatch}
          />
        </View>
        {props.onToggleOptions ? (
          <View
            style={{ flexShrink: 0 }}
            accessibilityLabel={props.optionsOpen ? "收起快速回顾选项面板" : "打开快速回顾选项面板"}
            accessibilityState={{ selected: Boolean(props.optionsOpen), disabled: false }}
          >
            <Button
              testID="qr-shell-options-btn"
              variant={props.optionsOpen ? "filled" : "tonal"}
              size="extraSmall"
              label={props.optionsOpen ? "收起选项" : "选项面板"}
              accessibilityLabel={props.optionsOpen ? "收起快速回顾选项面板" : "打开快速回顾选项面板"}
              onPress={props.onToggleOptions}
            />
          </View>
        ) : null}
        {props.onOpenBubbles ? (
          <View
            style={{ flexShrink: 0 }}
            accessibilityLabel={`打开气泡列表，当前 ${props.bubbleCount} 个气泡`}
            accessibilityState={{ disabled: false }}
          >
            <Button
              testID="qr-shell-bubbles-btn"
              variant="outlined"
              size="extraSmall"
              label={props.bubbleCount > 0 ? `气泡 (${props.bubbleCount})` : "气泡"}
              accessibilityLabel={`打开气泡列表，当前 ${props.bubbleCount} 个气泡`}
              onPress={props.onOpenBubbles}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

export interface QuickReviewPersistErrorBannerProps {
  readonly isCompact: boolean;
  readonly errorText: string;
  readonly onDismiss: () => void;
}

export function QuickReviewPersistErrorBanner(
  props: QuickReviewPersistErrorBannerProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      accessibilityLabel={`设置保存异常：${props.errorText}`}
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
        accessibilityLabel={`设置保存异常：${props.errorText}`}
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
          {props.errorText}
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
            onPress={props.onDismiss}
          />
        </View>
      </Card>
    </View>
  );
}

export interface QuickReviewShellEmptyStateProps {
  readonly isCompact: boolean;
  readonly bubbleCount: number;
  readonly onResetConfig: () => void;
  readonly onOpenBubbles?: () => void;
}

export function QuickReviewShellEmptyState(
  props: QuickReviewShellEmptyStateProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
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
              onPress={props.onResetConfig}
            />
          </View>
          {props.onOpenBubbles ? (
            <View
              accessibilityLabel={`打开气泡列表，当前 ${props.bubbleCount} 个气泡`}
              accessibilityState={{ disabled: false }}
            >
              <Button
                testID="qr-shell-empty-bubbles-btn"
                variant="outlined"
                size="small"
                label={props.bubbleCount > 0 ? `查看气泡 (${props.bubbleCount})` : "查看气泡"}
                accessibilityLabel={`打开气泡列表，当前 ${props.bubbleCount} 个气泡`}
                onPress={props.onOpenBubbles}
              />
            </View>
          ) : null}
        </View>
      </Card>
    </View>
  );
}
