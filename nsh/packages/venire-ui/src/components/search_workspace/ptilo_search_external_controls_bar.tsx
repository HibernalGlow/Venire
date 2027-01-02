/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_external_controls_bar.dart`.
 *
 * Shared external search capability control bar for compact, desktop, and bubble layouts.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Icon } from "nsh-m3";
import {
  FILTER_ALT,
  KEYBOARD_ARROW_DOWN,
  MORE_HORIZ,
  REFRESH,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree_PtiloSearchLayoutToggleButton_build } from "./ptilo_search_compact_and_results";

export interface PtiloExternalCapabilityControlBarProps {
  readonly sourceLabel: string;
  readonly sortLabel: string;
  readonly ratingLabel?: string | null;
  readonly supportsRatings?: boolean;
  readonly totalCount: number;
  readonly visibleCount?: number;
  readonly activeFilterCount?: number;
  readonly layoutMode: string;
  readonly compact?: boolean;
  readonly onOpenSourceMenu: () => void;
  readonly onOpenSortMenu: () => void;
  readonly onOpenRatingMenu?: () => void;
  readonly onOpenFilterSheet: () => void;
  readonly onOpenMoreMenu?: () => void;
  readonly onCycleLayout: () => void;
  readonly onRefresh: () => void;
  readonly onSavePreset?: () => void;
  readonly leadingActions?: JSX.Element;
  readonly testID?: string;
}

/** Shared control bar displaying source/sort/rating selectors, filter trigger, count, and actions. */
export function Tree_PtiloExternalCapabilityControlBar_build(
  props: PtiloExternalCapabilityControlBarProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const compact = () => Boolean(props.compact);
  const shown = () => props.visibleCount ?? props.totalCount;
  const countText = () =>
    shown() === props.totalCount
      ? `${props.totalCount} 条结果`
      : `${shown()} / ${props.totalCount}`;
  const filterCount = () => Math.max(0, Math.floor(props.activeFilterCount ?? 0));

  return (
    <View
      testID={props.testID ?? "ptilo_external_capability_controls_bar"}
      style={{ rowGap: 6 }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: compact() ? 4 : 8,
        }}
      >
        <Button
          variant="outlined"
          size={compact() ? "extraSmall" : "small"}
          shape="round"
          accessibilityLabel={`切换搜索源：${props.sourceLabel}`}
          trailingIcon={<Icon source={KEYBOARD_ARROW_DOWN} size={14} />}
          onPress={props.onOpenSourceMenu}
        >
          {props.sourceLabel}
        </Button>

        <Button
          variant="outlined"
          size={compact() ? "extraSmall" : "small"}
          shape="round"
          accessibilityLabel={`排序方式：${props.sortLabel}`}
          trailingIcon={<Icon source={KEYBOARD_ARROW_DOWN} size={14} />}
          onPress={props.onOpenSortMenu}
        >
          {props.sortLabel}
        </Button>

        {props.supportsRatings !== false && props.onOpenRatingMenu ? (
          <Button
            variant="outlined"
            size={compact() ? "extraSmall" : "small"}
            shape="round"
            accessibilityLabel={`分级筛选：${props.ratingLabel ?? "全部分级"}`}
            trailingIcon={<Icon source={KEYBOARD_ARROW_DOWN} size={14} />}
            onPress={() => props.onOpenRatingMenu?.()}
          >
            {props.ratingLabel ?? "全部分级"}
          </Button>
        ) : null}

        <Button
          variant={filterCount() > 0 ? "filled" : "tonal"}
          size={compact() ? "extraSmall" : "small"}
          shape="round"
          accessibilityLabel={
            filterCount() > 0 ? `筛选 (${filterCount()})` : "打开筛选"
          }
          leadingIcon={<Icon source={FILTER_ALT} size={14} />}
          onPress={props.onOpenFilterSheet}
        >
          {filterCount() > 0 ? `筛选 (${filterCount()})` : "筛选"}
        </Button>

        {props.onOpenMoreMenu ? (
          <Button
            variant="text"
            size="extraSmall"
            shape="round"
            accessibilityLabel="更多搜索工具"
            leadingIcon={<Icon source={MORE_HORIZ} size={14} />}
            onPress={() => props.onOpenMoreMenu?.()}
          >
            更多
          </Button>
        ) : null}
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          testID="ptilo_external_result_count"
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSurfaceVariant,
            numberOfLines: 1,
            textOverflow: "ellipsis",
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          {countText()}
        </Text>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {props.leadingActions ?? null}
          {!compact() && props.onSavePreset ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="保存搜索预设"
              onPress={() => props.onSavePreset?.()}
            >
              存预设
            </Button>
          ) : null}
          <Tree_PtiloSearchLayoutToggleButton_build
            layoutMode={props.layoutMode}
            onCycleLayout={props.onCycleLayout}
          />
          {!compact() ? (
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel="刷新搜索结果"
              leadingIcon={<Icon source={REFRESH} size={14} />}
              onPress={props.onRefresh}
            >
              刷新
            </Button>
          ) : null}
        </View>
      </View>
    </View>
  );
}
