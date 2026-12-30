// vendor/ptilo/flutter/lib/features/dialogs/ptilo_stats_widgets.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Text, View } from "nsh";
import { Button, Card, Chip, LinearProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface StatsBoardProps {
  bookmarkCount?: number;
  downloadCount?: number;
  readingMinutes?: number;
  streakDays?: number;
  personaLabel?: string;
  luckyTag?: string;
  conversionRate?: number;
  topTags?: readonly { tag: string; count: number }[];
  sourceMix?: readonly { source: string; pct: number }[];
  onPickLuckyTag?: (tag: string) => void;
}

export function Tree__StatsExpressiveMetricWidget_build(props: {
  label?: string;
  value?: string;
  subtitle?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow" style={{ flex: 1, minWidth: 120 }}>
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
          {props.label ?? "核心指标"}
        </Text>
        <Text class="text-[20px] font-bold" style={{ color: theme().colors.primary }}>
          {props.value ?? "—"}
        </Text>
        {props.subtitle ? (
          <Text class="text-[10px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__StatsTrendWidget_build(props: { label?: string; values?: readonly number[] }) {
  const theme = useVenireExpressiveTheme();
  const vals = props.values ?? [];
  const maxVal = Math.max(1, ...vals);
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px] gap-[8px]">
        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.label ?? "近期趋势"}
        </Text>
        {vals.length === 0 ? (
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无趋势数据</Text>
        ) : (
          <View class="flex-row items-end gap-[4px]" style={{ height: 48 }}>
            {vals.map(v => (
                <View
                  style={{
                    flex: 1,
                    height: Math.max(6, Math.round((v / maxVal) * 44)),
                    borderRadius: 4,
                    backgroundColor: theme().colors.primaryContainer,
                  }}
                />
              ))}
          </View>
        )}
      </View>
    </Card>
  );
}

export function Tree__StatsHeatmapWidget_build(props: { title?: string; activeCells?: number; cells?: { dayIndex: number; weekIndex: number; intensity: number; count: number }[] }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px] gap-[6px]">
        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.title ?? "活跃热力图"}
        </Text>
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
          {`活跃格子 ${props.activeCells ?? 0} 个`}
        </Text>
        {props.cells?.length ? <View style={{ height: 72, gap: 2 }}>
          {Array.from({ length: 7 }, (_, day) => <View class="flex-row" style={{ flex: 1, gap: 1 }}>
            {props.cells?.filter(cell => cell.dayIndex === day).map(cell =>
              <View accessibilityLabel={String(cell.count)} style={{ flex: 1, borderRadius: 2,
                backgroundColor: theme().colors.primary, opacity: cell.count ? Math.min(1, 0.28 + cell.intensity * 0.18) : 0.08 }} />)}
          </View>)}
        </View> : null}
      </View>
    </Card>
  );
}

export function Tree__StatsTagPreferenceWidget_build(props: {
  topTags?: readonly { tag: string; count: number }[];
}) {
  const theme = useVenireExpressiveTheme();
  const tags = props.topTags ?? [];
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px] gap-[8px]">
        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
          偏好标签
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          {tags.length === 0 ? (
            <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无标签偏好数据</Text>
          ) : (
            tags.map(item => <Chip variant="assist" label={`${item.tag} · ${item.count}`} />)
          )}
        </View>
      </View>
    </Card>
  );
}

export function Tree__StatsConversionWidget_build(props: { rate?: number }) {
  const theme = useVenireExpressiveTheme();
  const r = Math.max(0, Math.min(1, props.rate ?? 0));
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px] gap-[8px]">
        <View class="flex-row items-center justify-between">
          <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
            浏览转收藏率
          </Text>
          <Text class="text-[12px] font-bold" style={{ color: theme().colors.primary }}>
            {`${Math.round(r * 100)}%`}
          </Text>
        </View>
        <LinearProgressIndicator value={r} />
      </View>
    </Card>
  );
}

export function Tree__StatsPlayfulStreakWidget_build(props: { streakDays?: number }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="filled" radius={16} containerColor="secondaryContainer" style={{ flex: 1, minWidth: 120 }}>
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[11px]" style={{ color: theme().colors.onSecondaryContainer }}>连续活跃</Text>
        <Text class="text-[18px] font-bold" style={{ color: theme().colors.onSecondaryContainer }}>
          {`${props.streakDays ?? 0} 天`}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__StatsPlayfulPersonaWidget_build(props: { personaLabel?: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow" style={{ flex: 1, minWidth: 120 }}>
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>鉴赏画像</Text>
        <Text class="text-[14px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
          {props.personaLabel ?? "待生成"}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__StatsPlayfulLuckyPickWidget_build(props: {
  luckyTag?: string;
  onPick?: (tag: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const tag = props.luckyTag ?? "";
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="flex-row items-center justify-between gap-[8px] p-[12px]">
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>今日灵感标签</Text>
          <Text class="text-[14px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
            {tag || "等待同步"}
          </Text>
        </View>
        {tag && props.onPick ? (
          <Button variant="tonal" size="small" label="探索" onPress={() => props.onPick?.(tag)} />
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__StatsSourceMixWidget_build(props: {
  sourceMix?: readonly { source: string; pct: number }[];
}) {
  const theme = useVenireExpressiveTheme();
  const mix = props.sourceMix ?? [];
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[12px] gap-[8px]">
        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
          站点来源分布
        </Text>
        {mix.length === 0 ? (
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无来源统计</Text>
        ) : (
          <View class="flex-col gap-[6px]">
            {mix.map(item => (
                <View class="flex-col gap-[2px]">
                  <View class="flex-row justify-between">
                    <Text class="text-[11px]" style={{ color: theme().colors.onSurface }}>{item.source}</Text>
                    <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>{`${Math.round(item.pct * 100)}%`}</Text>
                  </View>
                  <LinearProgressIndicator value={Math.max(0, Math.min(1, item.pct))} />
                </View>
              ))}
          </View>
        )}
      </View>
    </Card>
  );
}

export function Tree_buildPtiloStatsBoardWidget(props: StatsBoardProps = {}) {
  return (
    <View testID="ptilo-stats-board-widget" class="w-full flex-col gap-[10px]">
      <View class="flex-row flex-wrap gap-[8px]">
        <Tree__StatsExpressiveMetricWidget_build label="累计收藏" value={String(props.bookmarkCount ?? 0)} />
        <Tree__StatsExpressiveMetricWidget_build label="已完成下载" value={String(props.downloadCount ?? 0)} />
        <Tree__StatsPlayfulStreakWidget_build streakDays={props.streakDays} />
        <Tree__StatsPlayfulPersonaWidget_build personaLabel={props.personaLabel} />
      </View>
      <Tree__StatsConversionWidget_build rate={props.conversionRate} />
      <Tree__StatsTagPreferenceWidget_build topTags={props.topTags} />
      <Tree__StatsSourceMixWidget_build sourceMix={props.sourceMix} />
      <Tree__StatsPlayfulLuckyPickWidget_build luckyTag={props.luckyTag} onPick={props.onPickLuckyTag} />
    </View>
  );
}
