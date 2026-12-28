// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page_actions.dart
import { Each, Text, View, type VNode } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface QuickReviewPageActionItem {
  readonly id: string;
  readonly label: string;
  readonly enabled?: boolean;
  readonly onPress?: () => void;
}

export interface QuickReviewPageActionsProps {
  readonly enabled?: boolean;
  readonly canUndo?: boolean;
  readonly isBubble?: boolean;
  readonly layoutMode?: "masonry" | "grid" | "social";
  readonly canHandoff?: boolean;
  readonly onUndo?: () => void;
  readonly onOpenSettings?: () => void;
  readonly onTogglePresentation?: () => void;
  readonly onCycleLayout?: () => void;
  readonly onHandoff?: () => void;
}

export interface QuickReviewConfirmEndBatchProps {
  readonly title?: string;
  readonly message?: string;
  readonly onCancel?: () => void;
  readonly onConfirmEnd?: () => void;
}

/**
 * Header action strip matching `_PtiloQuickReviewPageActions._reviewActions`.
 */
export function Tree__PtiloQuickReviewPageActions__reviewActions(
  props: QuickReviewPageActionsProps = {},
): VNode {
  const enabled = props.enabled ?? true;
  const layoutLabel =
    props.layoutMode === "grid"
      ? "网格视图"
      : props.layoutMode === "social"
        ? "信息流视图"
        : "瀑布流视图";

  const items: QuickReviewPageActionItem[] = [
    {
      id: "reviewUndo",
      label: "撤销",
      enabled: Boolean(props.canUndo),
      onPress: props.onUndo,
    },
    {
      id: "reviewSettings",
      label: "回顾设置",
      enabled,
      onPress: props.onOpenSettings,
    },
    {
      id: "layout",
      label: layoutLabel,
      enabled,
      onPress: props.onCycleLayout,
    },
  ];

  if (props.onTogglePresentation) {
    items.push({
      id: "presentation",
      label: props.isBubble ? "原地打开" : "气泡打开",
      enabled: true,
      onPress: props.onTogglePresentation,
    });
  }

  if (props.canHandoff && props.onHandoff) {
    items.push({
      id: "handoff",
      label: "送入阅读",
      enabled: true,
      onPress: props.onHandoff,
    });
  }

  return (
    <View
      testID="quick-review-actions-row"
      accessibilityLabel="快速回顾操作按钮组"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 6,
        rowGap: 6,
      }}
    >
      <Each items={items} key={(item) => item.id}>
        {(item) => (
          <Button
            testID={`quick_review_action_${item.id}`}
            variant="tonal"
            size="extraSmall"
            label={item.label}
            disabled={item.enabled === false}
            accessibilityLabel={item.label}
            onPress={() => item.onPress?.()}
          />
        )}
      </Each>
    </View>
  );
}

/**
 * Confirmation dialog rendered before ending the current Quick Review batch.
 */
export function Tree__PtiloQuickReviewPageActions__confirmEndBatch(
  props: QuickReviewConfirmEndBatchProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <Card
      testID="quick-review-confirm-end-dialog"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerHigh"
      accessibilityLabel="结束当前批次确认对话框"
      style={{
        width: "100%",
        maxWidth: 420,
        padding: 20,
        rowGap: 12,
      }}
    >
      <Text
        style={{
          fontSize: 18,
          fontWeight: "700",
          color: scheme().onSurface,
        }}
      >
        {props.title ?? "结束当前批次？"}
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: scheme().onSurfaceVariant,
        }}
      >
        {props.message ??
          "这将退出当前批次视图，已读记录与历史批次仍会保留。"}
      </Text>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "flex-end",
          columnGap: 8,
          paddingTop: 4,
        }}
      >
        <Button
          testID="quick-review-end-cancel"
          variant="text"
          size="small"
          label="取消"
          accessibilityLabel="取消结束批次"
          onPress={() => props.onCancel?.()}
        />
        <Button
          testID="quick-review-end-confirm"
          variant="tonal"
          size="small"
          label="结束批次"
          accessibilityLabel="确认结束当前批次"
          onPress={() => props.onConfirmEnd?.()}
        />
      </View>
    </Card>
  );
}
