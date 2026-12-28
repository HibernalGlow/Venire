// vendor/ptilo/flutter/lib/features/dialogs/ptilo_unified_collection_filter_content.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, ScrollView, Text, View } from "nsh";
import { Button, Card, Chip, Divider, Switch, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface FilterOptionItem {
  id: string;
  label: string;
  selected?: boolean;
  subtitle?: string;
}

export interface UnifiedFilterContentProps {
  sortMode?: string;
  sortOptions?: readonly FilterOptionItem[];
  onSortChange?: (id: string) => void;
  tagQuery?: string;
  onTagQueryChange?: (q: string) => void;
  thresholdOptions?: readonly FilterOptionItem[];
  selectedThreshold?: string;
  onThresholdChange?: (id: string) => void;
  audienceOptions?: readonly FilterOptionItem[];
  onAudienceToggle?: (id: string) => void;
  aiFilterOptions?: readonly FilterOptionItem[];
  onAiFilterToggle?: (id: string) => void;
  localInstantOnly?: boolean;
  onLocalInstantToggle?: (val: boolean) => void;
  dateRangeLabel?: string;
  onPickDateRange?: () => void;
  matchCount?: number;
  onReset?: () => void;
  onApply?: () => void;
}

export function Tree__UnifiedFilterContentState_build_bentoCard(props: {
  title?: string;
  subtitle?: string;
  badge?: string;
  children?: unknown;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
      <View class="p-[14px] gap-[10px]">
        <View class="flex-row items-center justify-between gap-[8px]">
          <View class="flex-1 gap-[2px]">
            <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
              {props.title ?? "筛选条件"}
            </Text>
            <If when={() => Boolean(props.subtitle)}>
              <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {props.subtitle}
              </Text>
            </If>
          </View>
          <If when={() => Boolean(props.badge)}>
            <Chip label={props.badge ?? ""} selected={false} />
          </If>
        </View>
        {props.children}
      </View>
    </Card>
  );
}

export function Tree__UnifiedFilterContentState_build_tonalPillRow(props: {
  items: readonly FilterOptionItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
}) {
  return (
    <View class="flex-row flex-wrap gap-[8px]">
      <Each
        items={() => props.items}
        key={(item) => item.id}
      >
        {(item) => {
          const isSelected = Boolean(item().selected ?? (props.activeId !== undefined && item().id === props.activeId));
          return (
            <Chip
              label={item().label}
              selected={isSelected}
              onPress={() => props.onSelect?.(item().id)}
            />
          );
        }}
      </Each>
    </View>
  );
}

export function Tree__UnifiedFilterContentState_build(props: UnifiedFilterContentProps) {
  const theme = useVenireExpressiveTheme();
  const sortOptions = props.sortOptions ?? [
    { id: "popular", label: "按热度" },
    { id: "latest", label: "最新" },
    { id: "oldest", label: "最早" },
  ];
  const thresholdOptions = props.thresholdOptions ?? [
    { id: "0", label: "不限" },
    { id: "500", label: "500+" },
    { id: "1000", label: "1000+" },
    { id: "5000", label: "5000+" },
    { id: "10000", label: "10000+" },
  ];
  const audienceOptions = props.audienceOptions ?? [
    { id: "all", label: "全部" },
    { id: "male", label: "男性向" },
    { id: "female", label: "女性向" },
  ];

  return (
    <ScrollView class="flex-1">
      <View class="p-[16px] gap-[12px]">
        <Tree__UnifiedFilterContentState_build_bentoCard
          title="排序方式"
          subtitle="本地即时计算 · 非会员可用"
          badge={props.matchCount !== undefined ? `预览 ${props.matchCount}` : undefined}
        >
          <Tree__UnifiedFilterContentState_build_tonalPillRow
            items={sortOptions}
            activeId={props.sortMode}
            onSelect={props.onSortChange}
          />
        </Tree__UnifiedFilterContentState_build_bentoCard>

        <Tree__UnifiedFilterContentState_build_bentoCard
          title="标签筛选"
          subtitle="支持空格分隔多个标签"
        >
          <TextField
            value={props.tagQuery ?? ""}
            placeholder="输入标签关键词..."
            onChange={(val) => props.onTagQueryChange?.(val)}
          />
        </Tree__UnifiedFilterContentState_build_bentoCard>

        <Tree__UnifiedFilterContentState_build_bentoCard
          title="users入り 热度门槛"
          subtitle="users入り Threshold"
        >
          <Tree__UnifiedFilterContentState_build_tonalPillRow
            items={thresholdOptions}
            activeId={props.selectedThreshold}
            onSelect={props.onThresholdChange}
          />
        </Tree__UnifiedFilterContentState_build_bentoCard>

        <Tree__UnifiedFilterContentState_build_bentoCard title="受众偏好">
          <Tree__UnifiedFilterContentState_build_tonalPillRow
            items={audienceOptions}
            onSelect={props.onAudienceToggle}
          />
        </Tree__UnifiedFilterContentState_build_bentoCard>

        <If when={() => Boolean(props.aiFilterOptions && props.aiFilterOptions.length > 0)}>
          <Tree__UnifiedFilterContentState_build_bentoCard title="AI 作品过滤">
            <Tree__UnifiedFilterContentState_build_tonalPillRow
              items={props.aiFilterOptions ?? []}
              onSelect={props.onAiFilterToggle}
            />
          </Tree__UnifiedFilterContentState_build_bentoCard>
        </If>

        <Tree__UnifiedFilterContentState_build_bentoCard
          title="投稿时间范围"
          subtitle={props.dateRangeLabel ?? "支持快捷区间、日历点选与键盘直输"}
        >
          <View class="flex-row items-center justify-between gap-[12px]">
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {props.dateRangeLabel ?? "全部时间"}
            </Text>
            <Button
              variant="tonal"
              label="选择时间"
              onPress={() => props.onPickDateRange?.()}
            />
          </View>
        </Tree__UnifiedFilterContentState_build_bentoCard>

        <View class="flex-row items-center justify-between px-[4px] py-[6px]">
          <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
            仅使用本地即时筛选
          </Text>
          <Switch
            checked={Boolean(props.localInstantOnly)}
            onChange={(val) => props.onLocalInstantToggle?.(val)}
          />
        </View>

        <Divider />

        <View class="flex-row items-center justify-end gap-[8px]">
          <Button variant="text" label="重置" onPress={() => props.onReset?.()} />
          <Button variant="filled" label="应用筛选" onPress={() => props.onApply?.()} />
        </View>
      </View>
    </ScrollView>
  );
}
