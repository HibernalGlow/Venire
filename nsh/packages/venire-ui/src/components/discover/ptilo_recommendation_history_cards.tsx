// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_recommendation_history_cards.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloHistoryBatchSummary {
  readonly id: string;
  readonly title: string;
  readonly timestampLabel?: string;
  readonly count: number;
  readonly previewLabels?: readonly string[];
}

export function Tree__HistoryPill_build(
  props: { readonly label?: string; readonly active?: boolean; readonly onPress?: () => void } = {},
): VNode {
  return (
    <Chip
      variant="filter"
      selected={props.active ?? false}
      label={props.label ?? "全部"}
      accessibilityLabel={`历史筛选：${props.label ?? "全部"}`}
      onPress={() => props.onPress?.()}
    />
  );
}

export function Tree__HistoryTool_build(
  props: { readonly label?: string; readonly onPress?: () => void } = {},
): VNode {
  return (
    <Button
      variant="tonal"
      size="extraSmall"
      label={props.label ?? "操作"}
      accessibilityLabel={props.label ?? "历史工具操作"}
      onPress={() => props.onPress?.()}
    />
  );
}

export function Tree__HistoryToolbar_build(
  props: {
    readonly totalBatches?: number;
    readonly onLocate?: () => void;
    readonly onRetention?: () => void;
    readonly onClear?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View
      testID="history_toolbar"
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 6 }}
    >
      <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSurfaceVariant }}>
        {`共 ${props.totalBatches ?? 0} 个历史批次`}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Tree__HistoryTool_build label="定位" onPress={props.onLocate} />
        <Tree__HistoryTool_build label="保留策略" onPress={props.onRetention} />
        <Tree__HistoryTool_build label="清空" onPress={props.onClear} />
      </View>
    </View>
  );
}

export function Tree__HistoryBatchPreview_build_tile(
  props: { readonly label?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: scheme().surfaceContainerHigh,
      }}
    >
      <Text style={{ fontSize: 11.5, color: scheme().onSurface }}>
        {props.label ?? "预览"}
      </Text>
    </View>
  );
}

export function Tree__HistoryBatchPreview_build(
  props: { readonly labels?: readonly string[] } = {},
): VNode {
  const labels = (props.labels ?? []).slice(0, 6);
  if (labels.length === 0) {
    return <View style={{ display: "none" }} />;
  }
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
      {labels.map((lbl) => <Tree__HistoryBatchPreview_build_tile label={lbl} />)}
    </View>
  );
}

export function Tree__HistoryBatchCard_build(
  props: {
    readonly batch?: PtiloHistoryBatchSummary;
    readonly onOpen?: (batch: PtiloHistoryBatchSummary) => void;
    readonly onRestore?: (batch: PtiloHistoryBatchSummary) => void;
    readonly onDelete?: (batchId: string) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const batch = props.batch;
  if (!batch) {
    return (
      <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="空历史批次" style={{ padding: 14 }}>
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>无批次数据</Text>
      </Card>
    );
  }
  return (
    <Card
      testID={`history_batch_card_${batch.id}`}
      variant="outlined"
      shape="large"
      containerColor={scheme().surfaceContainerLow}
      accessibilityLabel={`${batch.title}，${batch.count} 项`}
      style={{ padding: 14, rowGap: 8 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>{batch.title}</Text>
          {batch.timestampLabel ? (
            <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>{batch.timestampLabel}</Text>
          ) : null}
        </View>
        <Badge inline label={`${batch.count} 项`} accessibilityLabel={`共 ${batch.count} 项`} containerColor={scheme().secondaryContainer} contentColor={scheme().onSecondaryContainer} />
      </View>
      <Tree__HistoryBatchPreview_build labels={batch.previewLabels} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Button variant="tonal" size="extraSmall" label="查看" accessibilityLabel={`查看 ${batch.title}`} onPress={() => props.onOpen?.(batch)} />
        <Button variant="filled" size="extraSmall" label="恢复" accessibilityLabel={`恢复 ${batch.title}`} onPress={() => props.onRestore?.(batch)} />
        <Button variant="text" size="extraSmall" label="删除" accessibilityLabel={`删除 ${batch.title}`} onPress={() => props.onDelete?.(batch.id)} />
      </View>
    </Card>
  );
}

export function Tree__HistoryLocatorState_build(
  props: { readonly labels?: readonly string[]; readonly onJump?: (index: number) => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const labels = props.labels ?? [];
  return (
    <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="批次时间定位" style={{ padding: 12, rowGap: 8 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        {labels.map((lbl, idx) => (
            <Chip variant="assist" label={lbl} accessibilityLabel={`定位到 ${lbl}`} onPress={() => props.onJump?.(idx)} />
          ))}
      </View>
    </Card>
  );
}

export function Tree__HistoryRetentionState_build(
  props: { readonly days?: number; readonly onSelectDays?: (days: number) => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localDays = signal(props.days ?? 30);
  const options = [7, 30, 90, 180];
  return (
    <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="历史保留策略" style={{ padding: 12, rowGap: 8 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        {options.map((d) => (
            <Chip
              variant="filter"
              selected={(props.days ?? localDays()) === d}
              label={`${d} 天`}
              accessibilityLabel={`保留 ${d} 天历史`}
              onPress={() => {
                localDays.set(d);
                props.onSelectDays?.(d);
              }}
            />
          ))}
      </View>
    </Card>
  );
}
