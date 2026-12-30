// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_recommendation_paging.dart
import { Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloRecommendationPagingProps {
  readonly hasMore?: boolean;
  readonly loading?: boolean;
  readonly errorText?: string | null;
  readonly sourceLabel?: string;
  readonly onLoadMore?: () => void;
  readonly onRetry?: () => void;
}

export function Tree_PtiloRecommendationSource_build(
  props: { readonly label?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Badge
      inline
      label={props.label ?? "推荐源"}
      accessibilityLabel={`当前推荐源：${props.label ?? "推荐源"}`}
      containerColor={scheme().secondaryContainer}
      contentColor={scheme().onSecondaryContainer}
    />
  );
}

export function Tree_PtiloRecommendationPaging_build(
  props: PtiloRecommendationPagingProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  if (props.errorText) {
    return (
      <Card
        testID="rec_paging_error"
        variant="filled"
        shape="large"
        containerColor={scheme().error}
        accessibilityLabel={`推荐历史操作失败：${props.errorText}`}
        style={{ padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}
      >
        <Text style={{ flex: 1, fontSize: 12.5, color: scheme().onError }}>
          {props.errorText || "推荐历史操作失败"}
        </Text>
        <Button variant="tonal" size="extraSmall" label="重试" accessibilityLabel="重试加载推荐历史" onPress={() => props.onRetry?.()} />
      </Card>
    );
  }

  return (
    <View
      testID="rec_paging_controls"
      style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}
    >
      <Tree_PtiloRecommendationSource_build label={props.sourceLabel} />
      {props.hasMore !== false ? (
        <Button
          variant="outlined"
          size="extraSmall"
          label={props.loading ? "加载中…" : "加载更多"}
          accessibilityLabel="加载更多推荐内容"
          disabled={props.loading}
          onPress={() => props.onLoadMore?.()}
        />
      ) : (
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>已全部加载</Text>
      )}
    </View>
  );
}
