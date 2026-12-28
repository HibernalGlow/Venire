// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_scoped_quick_review.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface ScopedQuickReviewProps {
  readonly title?: string;
  readonly workCount?: number;
  readonly currentIndex?: number;
  readonly onAdvanceIndex?: (nextIndex: number) => void;
  readonly onOpenDetail?: (index: number) => void;
  readonly onClose?: () => void;
  readonly renderBody?: (opts: {
    readonly currentIndex: number;
    readonly onAdvanceIndex: (nextIndex: number) => void;
    readonly onClose?: () => void;
  }) => VNode;
}

/**
 * Route view wrapping a scoped Quick Review session (e.g., search or artist works).
 */
export function Tree__PtiloScopedQuickReviewRouteState_build(
  props: ScopedQuickReviewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localIndex = signal(props.currentIndex ?? 0);
  const total = props.workCount ?? 0;
  const activeIdx = props.currentIndex ?? localIndex();

  const handleAdvance = (nextIdx: number) => {
    const bounded = total > 0 ? Math.max(0, Math.min(total - 1, nextIdx)) : 0;
    localIndex.set(bounded);
    props.onAdvanceIndex?.(bounded);
  };

  return (
    <View
      testID="scoped-quick-review-route"
      accessibilityLabel={`限定范围快速回顾：${props.title ?? "作品集"}`}
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: scheme().surface,
        padding: 12,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: scheme().onSurface,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {props.title ?? "限定范围快速回顾"}
          </Text>
          <Badge
            inline
            accessibilityLabel={`共 ${total} 篇作品`}
            label={`${total} 篇`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        </View>
        {props.onClose ? (
          <Button
            testID="scoped-quick-review-close"
            variant="tonal"
            size="extraSmall"
            label="关闭"
            accessibilityLabel="关闭限定范围回顾"
            onPress={props.onClose}
          />
        ) : null}
      </View>

      {props.renderBody ? (
        props.renderBody({
          currentIndex: activeIdx,
          onAdvanceIndex: handleAdvance,
          onClose: props.onClose,
        })
      ) : (
        <Card
          variant="outlined"
          shape="large"
          containerColor="surfaceContainerLow"
          accessibilityLabel="限定范围回顾内容区"
          style={{ flex: 1, padding: 20, justifyContent: "center", alignItems: "center", rowGap: 10 }}
        >
          <Text style={{ fontSize: 14, color: scheme().onSurfaceVariant }}>
            {total > 0 ? `当前第 ${activeIdx + 1} / ${total} 篇` : "暂无可回顾的作品"}
          </Text>
          {total > 0 && props.onOpenDetail ? (
            <Button
              testID="scoped-quick-review-open-detail"
              variant="filled"
              size="small"
              label="查看详情"
              accessibilityLabel="查看当前作品详情"
              onPress={() => props.onOpenDetail?.(activeIdx)}
            />
          ) : null}
        </Card>
      )}
    </View>
  );
}

/**
 * Convenience entry point matching `openPtiloScopedQuickReview`.
 */
export function Tree_openPtiloScopedQuickReview(
  props: ScopedQuickReviewProps = {},
): VNode {
  return Tree__PtiloScopedQuickReviewRouteState_build(props);
}
