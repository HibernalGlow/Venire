// vendor/ptilo/flutter/lib/features/dialogs/ptilo_unified_collection_filter_sheet.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, Text, View } from "nsh";
import { BottomSheet, Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__UnifiedFilterContentState_build,
  type FilterOptionItem,
  type UnifiedFilterContentProps,
} from "./ptilo_unified_collection_filter_content";

export interface UnifiedFilterModalProps extends UnifiedFilterContentProps {
  open: boolean;
  title?: string;
  onDismiss?: () => void;
}

export function Tree__showUnifiedFilterModal(props: UnifiedFilterModalProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <BottomSheet open={props.open} onDismiss={() => props.onDismiss?.()}>
      <View class="gap-[8px] pb-[16px]">
        <View class="flex-row items-center justify-between px-[16px] pt-[8px]">
          <View class="flex-1 gap-[2px]">
            <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
              {props.title ?? "筛选与排序"}
            </Text>
            <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
              选择投稿时间范围、热度门槛与标签条件
            </Text>
          </View>
          <Button variant="text" label="关闭" onPress={() => props.onDismiss?.()} />
        </View>
        <Tree__UnifiedFilterContentState_build
          sortMode={props.sortMode}
          sortOptions={props.sortOptions}
          onSortChange={props.onSortChange}
          tagQuery={props.tagQuery}
          onTagQueryChange={props.onTagQueryChange}
          thresholdOptions={props.thresholdOptions}
          selectedThreshold={props.selectedThreshold}
          onThresholdChange={props.onThresholdChange}
          audienceOptions={props.audienceOptions}
          onAudienceToggle={props.onAudienceToggle}
          aiFilterOptions={props.aiFilterOptions}
          onAiFilterToggle={props.onAiFilterToggle}
          localInstantOnly={props.localInstantOnly}
          onLocalInstantToggle={props.onLocalInstantToggle}
          dateRangeLabel={props.dateRangeLabel}
          onPickDateRange={props.onPickDateRange}
          matchCount={props.matchCount}
          onReset={props.onReset}
          onApply={props.onApply}
        />
      </View>
    </BottomSheet>
  );
}

export function Tree__UnifiedFilterPillRow_build(props: {
  items: readonly FilterOptionItem[];
  onToggle?: (id: string) => void;
}) {
  return (
    <View class="flex-row flex-wrap gap-[8px]">
      <Each
        items={() => props.items}
        key={(item) => item.id}
      >
        {(item) => (
          <Chip
            label={item().label}
            selected={Boolean(item().selected)}
            onPress={() => props.onToggle?.(item().id)}
          />
        )}
      </Each>
    </View>
  );
}
