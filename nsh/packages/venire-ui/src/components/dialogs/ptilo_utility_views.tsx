// vendor/ptilo/flutter/lib/features/dialogs/ptilo_utility_views.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Scroll, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Dialog, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_buildPtiloStatsBoardWidget,
  type StatsBoardProps,
} from "./ptilo_stats_widgets";

export interface PtiloStatsViewProps extends StatsBoardProps {
  rangeKey?: string;
  ranges?: readonly { key: string; label: string }[];
  onRangeChange?: (key: string) => void;
  activeTab?: string;
  tabs?: readonly { key: string; label: string }[];
  onTabChange?: (key: string) => void;
  onExportCsv?: () => void;
  onCleanupPress?: () => void;
  onShuffleLayout?: () => void;
  onResetLayout?: () => void;
}

export function Tree__PtiloStatsViewState__confirmCleanup(props: {
  open: boolean;
  title?: string;
  description?: string;
  onCancel?: () => void;
  onConfirm?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Dialog open={props.open} onDismiss={() => props.onCancel?.()}>
      <View class="p-[20px] gap-[12px]">
        <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.title ?? "确认清理统计缓存"}
        </Text>
        <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
          {props.description ?? "清理后将移除本地统计历史记录，此操作不可撤销。"}
        </Text>
        <View class="flex-row justify-end gap-[8px] pt-[8px]">
          <Button variant="text" label="取消" onPress={() => props.onCancel?.()} />
          <Button variant="filled" label="确认清理" onPress={() => props.onConfirm?.()} />
        </View>
      </View>
    </Dialog>
  );
}

export function Tree__PtiloStatsViewState__buildContent(props: PtiloStatsViewProps) {
  const theme = useVenireExpressiveTheme();
  const ranges = props.ranges ?? [
    { key: "7d", label: "7 天" },
    { key: "30d", label: "30 天" },
    { key: "90d", label: "90 天" },
    { key: "180d", label: "半年" },
    { key: "365d", label: "全年" },
    { key: "all", label: "全部" },
  ];
  const tabs = props.tabs ?? [
    { key: "overview", label: "总览" },
    { key: "browse", label: "浏览" },
    { key: "interest", label: "兴趣" },
    { key: "discover", label: "发现" },
    { key: "library", label: "图库" },
  ];

  return (
    <Scroll class="flex-1">
      <View class="p-[16px] gap-[12px]">
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="统计时间范围">
          {ranges.map((item) => (
            <ButtonGroupItem
              label={item.label}
              selected={props.rangeKey === item.key}
              onPress={() => props.onRangeChange?.(item.key)}
            />
          ))}
        </ButtonGroup>

        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="统计分类标签">
          {tabs.map((item) => (
            <ButtonGroupItem
              label={item.label}
              selected={props.activeTab === item.key}
              onPress={() => props.onTabChange?.(item.key)}
            />
          ))}
        </ButtonGroup>

        <Tree_buildPtiloStatsBoardWidget
          bookmarkCount={props.bookmarkCount}
          downloadCount={props.downloadCount}
          readingMinutes={props.readingMinutes}
          streakDays={props.streakDays}
          personaLabel={props.personaLabel}
          luckyTag={props.luckyTag}
          conversionRate={props.conversionRate}
          topTags={props.topTags}
          sourceMix={props.sourceMix}
          onPickLuckyTag={props.onPickLuckyTag}
        />

        <Divider />

        <View class="flex-row flex-wrap justify-between items-center gap-[8px]">
          <View class="flex-row gap-[8px]">
            {props.onShuffleLayout ? (
              <Button variant="tonal" label="随机布局" onPress={() => props.onShuffleLayout?.()} />
            ) : null}
            {props.onResetLayout ? (
              <Button variant="text" label="重置布局" onPress={() => props.onResetLayout?.()} />
            ) : null}
          </View>
          <View class="flex-row gap-[8px]">
            {props.onExportCsv ? (
              <Button variant="outlined" label="导出 CSV" onPress={() => props.onExportCsv?.()} />
            ) : null}
            {props.onCleanupPress ? (
              <Button variant="text" label="清理记录" onPress={() => props.onCleanupPress?.()} />
            ) : null}
          </View>
        </View>
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
          统计数据仅在本地汇总计算
        </Text>
      </View>
    </Scroll>
  );
}

export function Tree__PtiloStatsViewState_build(props: PtiloStatsViewProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-1" style={{ backgroundColor: theme().colors.surface }}>
      <Tree__PtiloStatsViewState__buildContent {...props} />
    </View>
  );
}

export interface PtiloMeViewProps {
  title?: string;
  subtitle?: string;
  children?: unknown;
  actions?: readonly { id: string; label: string; onPress: () => void }[];
}

export function Tree_PtiloMeView_build(props: PtiloMeViewProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-1 p-[16px] gap-[12px]" style={{ backgroundColor: theme().colors.surface }}>
      <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
        <View class="p-[16px] gap-[6px]">
          <Text class="text-[18px] font-semibold" style={{ color: theme().colors.onSurface }}>
            {props.title ?? "我的"}
          </Text>
          {props.subtitle ? (
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {props.subtitle}
            </Text>
          ) : null}
        </View>
      </Card>
      {props.actions && props.actions.length > 0 ? (
        <View class="flex-row flex-wrap gap-[8px]">
          {props.actions.map((a) => (
            <Button variant="tonal" label={a.label} onPress={() => a.onPress()} />
          ))}
        </View>
      ) : null}
      {props.children}
    </View>
  );
}
