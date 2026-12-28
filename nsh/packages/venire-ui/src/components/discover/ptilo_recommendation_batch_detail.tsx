// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_recommendation_batch_detail.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloRecBatchDetailItem {
  readonly id: string;
  readonly title: string;
  readonly author?: string;
  readonly tagLabel?: string;
}

export interface PtiloRecBatchDetailProps {
  readonly batchId?: string;
  readonly title?: string;
  readonly timestampLabel?: string;
  readonly items?: readonly PtiloRecBatchDetailItem[];
  readonly loading?: boolean;
  readonly onBack?: () => void;
  readonly onRestore?: () => void;
  readonly onReview?: () => void;
  readonly onOpenItem?: (item: PtiloRecBatchDetailItem) => void;
}

export function Tree__BatchDetailState__review(
  props: { readonly count?: number; readonly onClose?: () => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Card
      testID="rec_batch_review_card"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="批次复核摘要"
      style={{ padding: 14, rowGap: 8 }}
    >
      <Text style={{ fontSize: 14.5, fontWeight: "700", color: scheme().onSurface }}>
        {`批次复核（${props.count ?? 0} 项）`}
      </Text>
      <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
        可对比该批次的推荐构成并决定是否恢复到当前推荐流。
      </Text>
      {props.onClose ? (
        <Button variant="text" size="extraSmall" label="返回" accessibilityLabel="返回批次详情" onPress={props.onClose} />
      ) : null}
    </Card>
  );
}

export function Tree__BatchReviewState_build(
  props: { readonly count?: number; readonly onClose?: () => void } = {},
): VNode {
  return <Tree__BatchDetailState__review {...props} />;
}

export function Tree__BatchDetailState__item(
  props: {
    readonly item?: PtiloRecBatchDetailItem;
    readonly onOpen?: (item: PtiloRecBatchDetailItem) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const item = props.item;
  if (!item) {
    return (
      <Card variant="outlined" shape="large" containerColor="surfaceContainerLow" accessibilityLabel="空作品项" style={{ padding: 12 }}>
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>暂无作品数据</Text>
      </Card>
    );
  }
  return (
    <Card
      testID={`rec_batch_item_${item.id}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={item.title}
      style={{ padding: 12 }}
    >
      <View
        role="button"
        accessibilityLabel={`打开作品 ${item.title}`}
        onPress={() => props.onOpen?.(item)}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}
      >
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSurface }}>{item.title}</Text>
          {item.author ? (
            <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>{item.author}</Text>
          ) : null}
        </View>
        {item.tagLabel ? (
          <Badge inline label={item.tagLabel} accessibilityLabel={`标签 ${item.tagLabel}`} containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__BatchDetailState__header(
  props: PtiloRecBatchDetailProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 6 }}>
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
          {props.title ?? "推荐批次详情"}
        </Text>
        {props.timestampLabel ? (
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>{props.timestampLabel}</Text>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
        {props.onBack ? (
          <Button variant="text" size="extraSmall" label="返回" accessibilityLabel="返回历史列表" onPress={props.onBack} />
        ) : null}
        {props.onReview ? (
          <Button variant="outlined" size="extraSmall" label="复核" accessibilityLabel="复核该推荐批次" onPress={props.onReview} />
        ) : null}
        {props.onRestore ? (
          <Button variant="filled" size="extraSmall" label="恢复" accessibilityLabel="恢复该推荐批次" onPress={props.onRestore} />
        ) : null}
      </View>
    </View>
  );
}

export function Tree__BatchDetailState__feed(
  props: PtiloRecBatchDetailProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const items = props.items ?? [];
  if (items.length === 0) {
    return (
      <Card variant="outlined" shape="large" containerColor="surfaceContainerLow" accessibilityLabel="批次暂无作品" style={{ padding: 20, alignItems: "center" }}>
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>该批次暂无作品记录。</Text>
      </Card>
    );
  }
  return (
    <View style={{ rowGap: 8 }}>
      <Each items={items} key={(it) => it.id}>
        {(it) => <Tree__BatchDetailState__item item={it} onOpen={props.onOpenItem} />}
      </Each>
    </View>
  );
}

export function Tree__BatchDetailState_build(
  props: PtiloRecBatchDetailProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View testID={`rec_batch_detail_${props.batchId ?? "default"}`} style={{ padding: 14, rowGap: 12, paddingBottom: 24 }}>
        <Tree__BatchDetailState__header {...props} />
        <Tree__BatchDetailState__feed {...props} />
      </View>
    </Scroll>
  );
}
