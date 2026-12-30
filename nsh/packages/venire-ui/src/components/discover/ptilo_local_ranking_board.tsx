// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_board.dart
import { Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloLocalRankingMetric {
  readonly label: string;
  readonly value: string;
  readonly highlight?: boolean;
}

export interface PtiloLocalRankingEntry {
  readonly id: string;
  readonly rank: number;
  readonly title: string;
  readonly artistName?: string;
  readonly scoreLabel?: string;
  readonly badgeLabel?: string;
  readonly metrics?: readonly PtiloLocalRankingMetric[];
}

export interface PtiloLocalRankingBoardProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly entries?: readonly PtiloLocalRankingEntry[];
  readonly loading?: boolean;
  readonly emptyText?: string;
  readonly onOpenEntry?: (entry: PtiloLocalRankingEntry) => void;
  readonly onShowMetrics?: (entry: PtiloLocalRankingEntry) => void;
  readonly onRefresh?: () => void;
}

/**
 * Single metric statistic row matching `_MetricStatRow`.
 */
export function Tree__MetricStatRow_build(
  props: {
    readonly label?: string;
    readonly value?: string;
    readonly highlight?: boolean;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 4,
        columnGap: 10,
      }}
    >
      <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
        {props.label ?? "指标"}
      </Text>
      <Text
        style={{
          fontSize: 13,
          fontWeight: props.highlight ? "800" : "600",
          color: props.highlight ? scheme().primary : scheme().onSurface,
        }}
      >
        {props.value ?? "--"}
      </Text>
    </View>
  );
}

/**
 * Overlay rank badge matching `_PresetRankBadgeOverlay`.
 */
export function Tree__PresetRankBadgeOverlay_build(
  props: {
    readonly rank?: number;
    readonly label?: string;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const rank = props.rank ?? 1;
  const isTop3 = rank <= 3;

  return (
    <Badge
      inline
      testID={`local_rank_badge_${rank}`}
      label={props.label ?? `#${rank}`}
      accessibilityLabel={`第 ${rank} 名`}
      containerColor={isTop3 ? scheme().primaryContainer : scheme().secondaryContainer}
      contentColor={isTop3 ? scheme().onPrimaryContainer : scheme().onSecondaryContainer}
    />
  );
}

/**
 * Hero bento card for the top-ranked collected local work.
 */
export function Tree__PtiloLocalRankingCollectedBoardState__buildRankHeroBentoCard(
  props: {
    readonly entry?: PtiloLocalRankingEntry;
    readonly onOpen?: (entry: PtiloLocalRankingEntry) => void;
    readonly onShowMetrics?: (entry: PtiloLocalRankingEntry) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const entry = props.entry;
  if (!entry) {
    return (
      <Card
        variant="outlined"
        shape="large"
        containerColor={scheme().surfaceContainerLow}
        accessibilityLabel="暂无榜首作品"
        style={{ padding: 16 }}
      >
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
          暂无榜首作品数据
        </Text>
      </Card>
    );
  }

  return (
    <Card
      testID={`local_rank_hero_${entry.id}`}
      variant="filled"
      shape="large"
      containerColor={scheme().primaryContainer}
      accessibilityLabel={`榜首作品 ${entry.title}`}
      style={{ padding: 16, rowGap: 10 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Tree__PresetRankBadgeOverlay_build rank={entry.rank} label={entry.badgeLabel ?? `TOP #${entry.rank}`} />
        {entry.scoreLabel ? (
          <Badge
            inline
            label={entry.scoreLabel}
            accessibilityLabel={`热度得分 ${entry.scoreLabel}`}
            containerColor={scheme().secondaryContainer}
            contentColor={scheme().onSecondaryContainer}
          />
        ) : null}
      </View>

      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onPrimaryContainer }}>
          {entry.title}
        </Text>
        {entry.artistName ? (
          <Text style={{ fontSize: 12.5, color: scheme().onPrimaryContainer }}>
            {entry.artistName}
          </Text>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
        <Button
          variant="filled"
          size="extraSmall"
          label="打开作品"
          accessibilityLabel={`打开榜首作品 ${entry.title}`}
          onPress={() => props.onOpen?.(entry)}
        />
        <Button
          variant="tonal"
          size="extraSmall"
          label="热度明细"
          accessibilityLabel={`查看 ${entry.title} 热度指标`}
          onPress={() => props.onShowMetrics?.(entry)}
        />
      </View>
    </Card>
  );
}

/**
 * Work metrics detail card matching `_showWorkMetricsDialog`.
 */
export function Tree__PtiloLocalRankingCollectedBoardState__showWorkMetricsDialog(
  props: {
    readonly entry?: PtiloLocalRankingEntry;
    readonly onClose?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const entry = props.entry;
  const metrics = entry?.metrics ?? [];

  return (
    <Card
      testID="local_rank_metrics_dialog"
      variant="outlined"
      shape="large"
      containerColor={scheme().surfaceContainerLow}
      accessibilityLabel={`作品热度指标：${entry?.title ?? ""}`}
      style={{ padding: 16, rowGap: 10 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
          {entry ? `${entry.title} · 指标明细` : "指标明细"}
        </Text>
        {props.onClose ? (
          <Button
            variant="text"
            size="extraSmall"
            label="关闭"
            accessibilityLabel="关闭指标明细"
            onPress={props.onClose}
          />
        ) : null}
      </View>

      {metrics.length === 0 ? (
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          暂无可展示的热度指标。
        </Text>
      ) : (
        <View style={{ rowGap: 4 }}>
          {metrics.map((m) => (
              <Tree__MetricStatRow_build
                label={m.label}
                value={m.value}
                highlight={m.highlight}
              />
            ))}
        </View>
      )}
    </Card>
  );
}

/**
 * Local collected ranking board matching `PtiloLocalRankingCollectedBoard`.
 */
export function Tree__PtiloLocalRankingCollectedBoardState_build(
  props: PtiloLocalRankingBoardProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const entries = props.entries ?? [];
  const hero = entries[0];
  const rest = entries.slice(1);

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View
        testID="ptilo_local_ranking_board"
        accessibilityLabel={props.title ?? "本地采集榜单"}
        style={{ padding: 14, rowGap: 10, paddingBottom: 24 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              {props.title ?? "本地采集榜单"}
            </Text>
            {props.subtitle ? (
              <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
                {props.subtitle}
              </Text>
            ) : null}
          </View>
          {props.onRefresh ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label={props.loading ? "刷新中…" : "刷新"}
              accessibilityLabel="刷新本地采集榜单"
              disabled={props.loading}
              onPress={props.onRefresh}
            />
          ) : null}
        </View>

        {entries.length === 0 ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor={scheme().surfaceContainerLow}
            accessibilityLabel="暂无采集榜单数据"
            style={{ padding: 20, alignItems: "center" }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              {props.emptyText ?? "当前预设暂无本地采集作品。"}
            </Text>
          </Card>
        ) : (
          <>
            <Tree__PtiloLocalRankingCollectedBoardState__buildRankHeroBentoCard
              entry={hero}
              onOpen={props.onOpenEntry}
              onShowMetrics={props.onShowMetrics}
            />
            <View style={{ rowGap: 8 }}>
              {rest.map((entry) => (
                  <Card
                    testID={`local_rank_item_${entry.id}`}
                    variant="outlined"
                    shape="large"
                    containerColor={scheme().surfaceContainerLow}
                    accessibilityLabel={`第 ${entry.rank} 名：${entry.title}`}
                    style={{
                      padding: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      columnGap: 10,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10, flex: 1, minWidth: 0 }}>
                      <Tree__PresetRankBadgeOverlay_build rank={entry.rank} />
                      <View
                        role="button"
                        accessibilityLabel={`打开作品 ${entry.title}`}
                        onPress={() => props.onOpenEntry?.(entry)}
                        style={{ flex: 1, minWidth: 0, rowGap: 2 }}
                      >
                        <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSurface }}>
                          {entry.title}
                        </Text>
                        {entry.artistName || entry.scoreLabel ? (
                          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
                            {[entry.artistName ?? "", entry.scoreLabel ?? ""].filter(Boolean).join(" · ")}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <Button
                      variant="text"
                      size="extraSmall"
                      label="指标"
                      accessibilityLabel={`查看 ${entry.title} 热度指标`}
                      onPress={() => props.onShowMetrics?.(entry)}
                    />
                  </Card>
                ))}
            </View>
          </>
        )}
      </View>
    </Scroll>
  );
}
