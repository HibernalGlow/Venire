// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_recommendation_history_page.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__HistoryBatchCard_build,
  Tree__HistoryToolbar_build,
  type PtiloHistoryBatchSummary,
} from "./ptilo_recommendation_history_cards";

export interface PtiloRecHistoryPageProps {
  readonly batches?: readonly PtiloHistoryBatchSummary[];
  readonly loading?: boolean;
  readonly onOpenBatch?: (batch: PtiloHistoryBatchSummary) => void;
  readonly onRestoreBatch?: (batch: PtiloHistoryBatchSummary) => void;
  readonly onDeleteBatch?: (batchId: string) => void;
  readonly onFind?: () => void;
  readonly onRetention?: () => void;
  readonly onClearAll?: () => void;
  readonly onClose?: () => void;
}

export function Tree__HistoryImage_build(
  props: { readonly label?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View
      style={{
        borderRadius: 10,
        padding: 10,
        backgroundColor: scheme().surfaceContainerHigh,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>{props.label ?? "缩略图"}</Text>
    </View>
  );
}

export function Tree__HistoryState__find(props: { readonly onPress?: () => void } = {}): VNode {
  return <Button variant="tonal" size="extraSmall" label="定位" accessibilityLabel="定位历史批次" onPress={() => props.onPress?.()} />;
}

export function Tree__HistoryState__retention(props: { readonly onPress?: () => void } = {}): VNode {
  return <Button variant="outlined" size="extraSmall" label="保留策略" accessibilityLabel="设置历史保留策略" onPress={() => props.onPress?.()} />;
}

export function Tree__HistoryState__remove(props: { readonly onPress?: () => void } = {}): VNode {
  return <Button variant="text" size="extraSmall" label="删除" accessibilityLabel="删除当前历史批次" onPress={() => props.onPress?.()} />;
}

export function Tree__HistoryState__buildHistory(props: PtiloRecHistoryPageProps = {}): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const batches = props.batches ?? [];
  if (batches.length === 0) {
    return (
      <Card variant="outlined" shape="large" containerColor="surfaceContainerLow" accessibilityLabel="暂无推荐历史" style={{ padding: 20, alignItems: "center" }}>
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>暂无推荐历史记录。</Text>
      </Card>
    );
  }
  return (
    <View style={{ rowGap: 10 }}>
      <Each items={batches} key={(b) => b.id}>
        {(batch) => (
          <Tree__HistoryBatchCard_build
            batch={batch}
            onOpen={props.onOpenBatch}
            onRestore={props.onRestoreBatch}
            onDelete={props.onDeleteBatch}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree__HistoryState_build(props: PtiloRecHistoryPageProps = {}): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const batches = props.batches ?? [];
  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View testID="ptilo_recommendation_history_page" style={{ padding: 14, rowGap: 12, paddingBottom: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>推荐历史</Text>
            <Badge inline label={`${batches.length}`} accessibilityLabel={`共 ${batches.length} 个批次`} containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
          </View>
          {props.onClose ? (
            <Button variant="text" size="extraSmall" label="关闭" accessibilityLabel="关闭推荐历史页面" onPress={props.onClose} />
          ) : null}
        </View>
        <Tree__HistoryToolbar_build
          totalBatches={batches.length}
          onLocate={props.onFind}
          onRetention={props.onRetention}
          onClear={props.onClearAll}
        />
        <Tree__HistoryState__buildHistory {...props} />
      </View>
    </Scroll>
  );
}

export function Tree_openPtiloRecommendationHistory(props: PtiloRecHistoryPageProps = {}): VNode {
  return <Tree__HistoryState_build {...props} />;
}
