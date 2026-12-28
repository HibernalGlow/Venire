// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_ranking_and_search_views.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloRankingDimensionOption {
  readonly id: string;
  readonly label: string;
}

export interface PtiloRankingViewProps {
  readonly activeLabel?: string;
  readonly activeDimensionId?: string;
  readonly dimensions?: readonly PtiloRankingDimensionOption[];
  readonly selectedDateLabel?: string;
  readonly isToday?: boolean;
  readonly filterCount?: number;
  readonly loading?: boolean;
  readonly contentSlot?: VNode;
  readonly onSelectDimension?: (id: string) => void;
  readonly onResetToday?: () => void;
  readonly onOpenFilters?: () => void;
  readonly onRefresh?: () => void;
}

/**
 * Ranking dimension selector pill matching `_RankingDimensionPill`.
 */
export function Tree__RankingDimensionPill_build(
  props: {
    readonly label?: string;
    readonly selected?: boolean;
    readonly onPress?: () => void;
  } = {},
): VNode {
  return (
    <Chip
      variant="filter"
      selected={props.selected ?? false}
      label={props.label ?? "综合"}
      accessibilityLabel={`榜单维度：${props.label ?? "综合"}`}
      onPress={() => props.onPress?.()}
    />
  );
}

/**
 * Ranking filter pill matching `_RankingFilterPill`.
 */
export function Tree__RankingFilterPill_build(
  props: {
    readonly label?: string;
    readonly activeCount?: number;
    readonly onPress?: () => void;
  } = {},
): VNode {
  const count = props.activeCount ?? 0;
  const text = count > 0 ? `${props.label ?? "全部筛选"} (${count})` : props.label ?? "全部筛选";

  return (
    <Chip
      testID="ptilo_ranking_filter_pill"
      variant="assist"
      label={text}
      accessibilityLabel={`榜单筛选：${text}`}
      onPress={() => props.onPress?.()}
    />
  );
}

/**
 * Inner content wrapper matching `_PtiloRankingViewState._buildContent`.
 */
export function Tree__PtiloRankingViewState__buildContent(
  props: {
    readonly loading?: boolean;
    readonly contentSlot?: VNode;
    readonly emptyText?: string;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  if (props.loading) {
    return (
      <View style={{ padding: 24, alignItems: "center", rowGap: 8 }}>
        <Badge
          inline
          label="加载中"
          accessibilityLabel="榜单加载中"
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          正在拉取最新榜单…
        </Text>
      </View>
    );
  }

  if (props.contentSlot) {
    return props.contentSlot;
  }

  return (
    <Card
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="暂无榜单内容"
      style={{ padding: 20, alignItems: "center" }}
    >
      <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
        {props.emptyText ?? "当前榜单暂无作品数据。"}
      </Text>
    </Card>
  );
}

/**
 * Full ranking view matching `_PtiloRankingViewState.build`.
 */
export function Tree__PtiloRankingViewState_build(
  props: PtiloRankingViewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const dimensions = props.dimensions ?? [
    { id: "daily", label: "今日榜单" },
    { id: "weekly", label: "周榜" },
    { id: "monthly", label: "月榜" },
  ];
  const localDim = signal(props.activeDimensionId ?? dimensions[0]?.id ?? "daily");
  const activeDim = () => props.activeDimensionId ?? localDim();

  return (
    <View
      testID="ptilo_ranking_view"
      accessibilityLabel={`榜单视图：${props.activeLabel ?? "今日榜单"}`}
      style={{ flex: 1, width: "100%", backgroundColor: scheme().surface, rowGap: 10, padding: 14 }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <View style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
            {props.activeLabel ? `榜单筛选 · ${props.activeLabel}` : "今日榜单"}
          </Text>
          <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
            复用搜索筛选全部能力，不改变榜单源数据
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          {props.selectedDateLabel ? (
            <Badge
              inline
              label={props.selectedDateLabel}
              accessibilityLabel={`榜单日期 ${props.selectedDateLabel}`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
          {!props.isToday && props.onResetToday ? (
            <Button
              variant="text"
              size="extraSmall"
              label="重置为今日"
              accessibilityLabel="将榜单日期重置为今日"
              onPress={props.onResetToday}
            />
          ) : null}
          {props.onRefresh ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label="刷新"
              accessibilityLabel="刷新榜单数据"
              disabled={props.loading}
              onPress={props.onRefresh}
            />
          ) : null}
        </View>
      </View>

      <Scroll horizontal style={{ width: "100%" }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <Each items={dimensions} key={(d) => d.id}>
            {(dim) => (
              <Tree__RankingDimensionPill_build
                label={dim.label}
                selected={activeDim() === dim.id}
                onPress={() => {
                  localDim.set(dim.id);
                  props.onSelectDimension?.(dim.id);
                }}
              />
            )}
          </Each>
          <Tree__RankingFilterPill_build
            activeCount={props.filterCount}
            onPress={props.onOpenFilters}
          />
        </View>
      </Scroll>

      <View style={{ flex: 1, minHeight: 0 }}>
        <Tree__PtiloRankingViewState__buildContent
          loading={props.loading}
          contentSlot={props.contentSlot}
        />
      </View>
    </View>
  );
}

/**
 * Convenience feed builder matching `buildPtiloRankingFeed`.
 */
export function Tree_buildPtiloRankingFeed(
  props: PtiloRankingViewProps = {},
): VNode {
  return <Tree__PtiloRankingViewState_build {...props} />;
}
