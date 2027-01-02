// vendor/ptilo/flutter/lib/features/dialogs/ptilo_unified_collection_filter_sheet.dart
// Unified collection filter modal (`Dialog` on desktop, `BottomSheet` on compact).

import { Text, View } from "nsh";
import { BottomSheet, Button, Chip, Dialog } from "nsh-m3";
import type { PtiloArtistTagFacet } from "../detail/ptilo_artist_related_sheet";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloReactionCatalogItem } from "../reactions/ptilo_reaction_store";
import {
  PtiloUnifiedCollectionFilterContent,
  Tree__UnifiedFilterContentState_build,
  type FilterOptionItem,
  type UnifiedFilterContentProps,
} from "./ptilo_unified_collection_filter_content";
import type { PtiloUnifiedFilter } from "./ptilo_unified_filter_model";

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
      {props.items.map((item) => (
        <Chip
          label={item.label}
          selected={Boolean(item.selected)}
          onPress={() => props.onToggle?.(item.id)}
        />
      ))}
    </View>
  );
}

export interface PtiloUnifiedCollectionFilterSheetProps {
  readonly open: boolean;
  readonly compact?: boolean;
  readonly initialFilter: PtiloUnifiedFilter;
  readonly title?: string;
  readonly subtitle?: string;
  readonly totalCount?: number;
  readonly tagFacets?: readonly PtiloArtistTagFacet[];
  readonly reactionCatalog?: readonly PtiloReactionCatalogItem[];
  readonly focusQuery?: boolean;
  readonly onDismiss: () => void;
  readonly onApply: (next: PtiloUnifiedFilter) => void;
}

export function PtiloUnifiedCollectionFilterSheet(
  props: PtiloUnifiedCollectionFilterSheetProps,
) {
  const renderContent = () => (
    <PtiloUnifiedCollectionFilterContent
      open={props.open}
      compact={props.compact}
      initialFilter={props.initialFilter}
      title={props.title}
      subtitle={props.subtitle}
      totalCount={props.totalCount}
      tagFacets={props.tagFacets}
      reactionCatalog={props.reactionCatalog}
      focusQuery={props.focusQuery}
      onDismiss={props.onDismiss}
      onApply={props.onApply}
    />
  );

  if (props.compact) {
    return (
      <BottomSheet
        testID="ptilo_collection_filter_sheet"
        open={props.open}
        modal={true}
        showHandle={true}
        accessibilityLabel="集合筛选"
        onDismiss={props.onDismiss}
      >
        <View class="p-[16px] pb-[20px]">{renderContent()}</View>
      </BottomSheet>
    );
  }

  return (
    <Dialog
      testID="ptilo_collection_filter_sheet"
      variant="basic"
      open={props.open}
      title=""
      accessibilityLabel="集合筛选"
      closeOnBackdrop={true}
      onDismiss={props.onDismiss}
    >
      <View style={{ width: 860, maxWidth: "100%" }}>{renderContent()}</View>
    </Dialog>
  );
}
