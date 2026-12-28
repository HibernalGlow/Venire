// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_run_controls.dart
import { Each, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloLocalRankingVersionItem {
  readonly id: string;
  readonly label: string;
  readonly timestamp?: string;
}

export interface PtiloLocalRankingRunStat {
  readonly label: string;
  readonly value: string;
}

export interface PtiloLocalRankingRunControlsProps {
  readonly running?: boolean;
  readonly paused?: boolean;
  readonly statusLabel?: string;
  readonly versions?: readonly PtiloLocalRankingVersionItem[];
  readonly stats?: readonly PtiloLocalRankingRunStat[];
  readonly onRunIncremental?: () => void;
  readonly onRunFull?: () => void;
  readonly onTogglePause?: () => void;
  readonly onOpenVersions?: () => void;
  readonly onOpenStats?: () => void;
  readonly onSelectVersion?: (version: PtiloLocalRankingVersionItem) => void;
}

/**
 * Version history sheet preview matching `PtiloLocalRankingRunControls._openVersions`.
 */
export function Tree_PtiloLocalRankingRunControls__openVersions(
  props: PtiloLocalRankingRunControlsProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const versions = props.versions ?? [];

  return (
    <Card
      testID="local_ranking_versions_panel"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="历史快照版本"
      style={{ padding: 14, rowGap: 8 }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
        历史快照版本
      </Text>
      {versions.length === 0 ? (
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          暂无历史版本记录。
        </Text>
      ) : (
        <Each items={versions} key={(v) => v.id}>
          {(v) => (
            <View
              role="button"
              accessibilityLabel={`切换到版本 ${v.label}`}
              onPress={() => props.onSelectVersion?.(v)}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "600", color: scheme().onSurface }}>
                {v.label}
              </Text>
              {v.timestamp ? (
                <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
                  {v.timestamp}
                </Text>
              ) : null}
            </View>
          )}
        </Each>
      )}
    </Card>
  );
}

/**
 * Run statistics card matching `PtiloLocalRankingRunControls._openStats`.
 */
export function Tree_PtiloLocalRankingRunControls__openStats(
  props: PtiloLocalRankingRunControlsProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const stats = props.stats ?? [];

  return (
    <Card
      testID="local_ranking_stats_panel"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="采集统计信息"
      style={{ padding: 14, rowGap: 8 }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
        采集统计
      </Text>
      {stats.length === 0 ? (
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          暂无运行统计数据。
        </Text>
      ) : (
        <Each items={stats} key={(s, idx) => `${s.label}-${idx}`}>
          {(stat) => (
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
                {stat.label}
              </Text>
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
                {stat.value}
              </Text>
            </View>
          )}
        </Each>
      )}
    </Card>
  );
}

/**
 * Run actions menu strip matching `PtiloLocalRankingRunControls._menu`.
 */
export function Tree_PtiloLocalRankingRunControls__menu(
  props: PtiloLocalRankingRunControlsProps = {},
): VNode {
  return (
    <View
      testID="local_ranking_run_menu"
      style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}
    >
      <Button
        variant="tonal"
        size="extraSmall"
        label="增量采集"
        accessibilityLabel="执行增量采集"
        disabled={props.running}
        onPress={() => props.onRunIncremental?.()}
      />
      <Button
        variant="outlined"
        size="extraSmall"
        label="全量刷新"
        accessibilityLabel="执行全量刷新"
        disabled={props.running}
        onPress={() => props.onRunFull?.()}
      />
      <Button
        variant="text"
        size="extraSmall"
        label="版本"
        accessibilityLabel="查看历史快照版本"
        onPress={() => props.onOpenVersions?.()}
      />
      <Button
        variant="text"
        size="extraSmall"
        label="统计"
        accessibilityLabel="查看采集统计信息"
        onPress={() => props.onOpenStats?.()}
      />
    </View>
  );
}

/**
 * Complete run controls row matching `PtiloLocalRankingRunControls.build`.
 */
export function Tree_PtiloLocalRankingRunControls_build(
  props: PtiloLocalRankingRunControlsProps = {},
): VNode {
  const running = props.running ?? false;
  const paused = props.paused ?? false;

  return (
    <View
      testID="ptilo_local_ranking_run_controls"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: 8,
        rowGap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
        <Badge
          inline
          label={props.statusLabel ?? (running ? (paused ? "已暂停" : "采集中") : "空闲")}
          accessibilityLabel={`采集状态：${props.statusLabel ?? (running ? "采集中" : "空闲")}`}
          containerColor={running ? "primaryContainer" : "secondaryContainer"}
          contentColor={running ? "onPrimaryContainer" : "onSecondaryContainer"}
        />
        {running ? (
          <Button
            variant="outlined"
            size="extraSmall"
            label={paused ? "继续" : "暂停"}
            accessibilityLabel={paused ? "继续采集" : "暂停采集"}
            onPress={() => props.onTogglePause?.()}
          />
        ) : null}
      </View>
      <Tree_PtiloLocalRankingRunControls__menu {...props} />
    </View>
  );
}
