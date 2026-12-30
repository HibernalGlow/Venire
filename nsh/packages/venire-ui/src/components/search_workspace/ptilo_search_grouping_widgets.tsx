// Hand-rewritten NSH TSX barrel & legacy `Tree_*` adapters from vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart (R45).
// Eliminates all 8 `⟦nX⟧` placeholders, `props.scope`, and `key="index"` stubs.

import { Text, View } from "nsh";
import { Icon, IconButton } from "nsh-m3";
import { CLOSE, STAR } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  PtiloSearchCategoryGroupHeader,
  type PtiloSearchCategoryGroupHeaderProps,
} from "./PtiloSearchCategoryGroupHeader";
import {
  PtiloSearchCategoryGroupedWrap,
  type PtiloSearchCategoryGroupedWrapProps,
} from "./PtiloSearchCategoryGroupedWrap";
import {
  PtiloSearchHeaderTogglePill,
  type PtiloSearchHeaderTogglePillProps,
} from "./PtiloSearchHeaderTogglePill";
import {
  PtiloSearchMiniDockPill,
  type PtiloSearchMiniDockPillProps,
} from "./PtiloSearchMiniDockPill";
import {
  PtiloSearchTimelineView,
  type PtiloSearchTimelineViewProps,
} from "./PtiloSearchTimelineView";
import {
  _TimelineBucketSection,
  type _TimelineBucketSectionProps,
} from "./_TimelineBucketSection";

export {
  PtiloSearchCategoryGroupHeader,
  PtiloSearchCategoryGroupedWrap,
  PtiloSearchHeaderTogglePill,
  PtiloSearchMiniDockPill,
  PtiloSearchTimelineView,
  _TimelineBucketSection,
};

export interface PtiloSearchHistoryPillProps {
  readonly label?: string;
  readonly countText?: string | null;
  readonly pinned?: boolean;
  readonly onPress?: () => void;
  readonly onPin?: () => void;
  readonly onRemove?: () => void;
  readonly testID?: string;
}

export function PtiloSearchHistoryPill(props: PtiloSearchHistoryPillProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID={props.testID ?? `ptilo-history-pill-${props.label ?? "item"}`}
      role="button"
      accessibilityLabel={props.label ?? "搜索历史"}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingLeft: 10,
        paddingRight: props.onRemove || props.onPin ? 4 : 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: props.pinned
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          lineHeight: 16,
          fontWeight: "600",
          color: props.pinned
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurface,
          textOverflow: "ellipsis",
        }}
      >
        {props.label ?? ""}
      </Text>
      {props.countText ? (
        <Text
          style={{
            fontSize: 10,
            lineHeight: 14,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.countText}
        </Text>
      ) : null}
      {props.onPin ? (
        <IconButton
          accessibilityLabel={props.pinned ? "取消置顶" : "置顶搜索词"}
          variant="text"
          size="small"
          onPress={props.onPin}
        >
          <Icon
            source={STAR}
            size={13}
            color={props.pinned ? theme().colors.primary : theme().colors.onSurfaceVariant}
          />
        </IconButton>
      ) : null}
      {props.onRemove ? (
        <IconButton
          accessibilityLabel={`移除 ${props.label ?? "搜索词"}`}
          variant="text"
          size="small"
          onPress={props.onRemove}
        >
          <Icon source={CLOSE} size={13} color={theme().colors.onSurfaceVariant} />
        </IconButton>
      ) : null}
    </View>
  );
}

export function Tree_PtiloSearchHeaderTogglePill_build(
  props: PtiloSearchHeaderTogglePillProps,
) {
  return <PtiloSearchHeaderTogglePill {...props} />;
}

export function Tree_PtiloSearchCategoryGroupHeader_build(
  props: PtiloSearchCategoryGroupHeaderProps,
) {
  return <PtiloSearchCategoryGroupHeader {...props} />;
}

export function Tree_PtiloSearchTimelineView_build<T>(
  props: PtiloSearchTimelineViewProps<T>,
) {
  return <PtiloSearchTimelineView {...props} />;
}

export function Tree__TimelineBucketSection_build<T>(
  props: _TimelineBucketSectionProps<T>,
) {
  return <_TimelineBucketSection {...props} />;
}

export function Tree_PtiloSearchCategoryGroupedWrap_build<T>(
  props: PtiloSearchCategoryGroupedWrapProps<T>,
) {
  return <PtiloSearchCategoryGroupedWrap {...props} />;
}

export function Tree_PtiloSearchMiniDockPill_build(
  props: PtiloSearchMiniDockPillProps,
) {
  return <PtiloSearchMiniDockPill {...props} />;
}

export function Tree_PtiloSearchHistoryPill_build(
  props: PtiloSearchHistoryPillProps = {},
) {
  return <PtiloSearchHistoryPill {...props} />;
}
