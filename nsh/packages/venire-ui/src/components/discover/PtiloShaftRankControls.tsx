/**
 * Independent Group C adapters for Shaft ranking channel tabs, metric pills,
 * Bento header/chips, empty states, and error states.
 *
 * Grounded in:
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_cards.dart`
 * - `vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_view.dart`
 *
 * Does NOT modify shared cards (`shaft_rank_cards/*`) or `.gen.tsx` files.
 */

import { Scroll, Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { ShaftDiscoverIcon } from "./ShaftDiscoverIcon";
import {
  isShaftArtistHighlight,
  PTILO_SHAFT_RANK_CHANNELS,
  shaftHexAlpha,
  shaftRankEmptyMessage,
  type PtiloShaftRankChannelId,
  type PtiloShaftRankChannelSpec,
  type ShaftDiscoverIconName,
} from "./ptilo_shaft_rank_models";

export interface PtiloShaftRankMetricPillProps {
  readonly icon: ShaftDiscoverIconName;
  readonly label: () => string;
  readonly highlighted?: boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly testID?: string;
}

/** 1:1 port of `_MetricPill` in `ptilo_shaft_rank_cards.dart#L598-L647`. */
export function PtiloShaftRankMetricPill(props: PtiloShaftRankMetricPillProps) {
  const bg = () =>
    props.highlighted
      ? props.scheme().primaryContainer
      : props.scheme().surfaceContainerHighest;
  const fg = () =>
    props.highlighted
      ? props.scheme().onPrimaryContainer
      : props.scheme().onSurfaceVariant;

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label()}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: bg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
        flexShrink: 0,
      }}
    >
      <ShaftDiscoverIcon name={props.icon} size={13} color={fg} />
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 11,
          lineHeight: 16,
          letterSpacing: 0.5,
          fontWeight: "800",
          color: fg(),
        }}
      >
        {props.label()}
      </Text>
    </View>
  );
}

export interface PtiloShaftChannelTabProps {
  readonly channel: PtiloShaftRankChannelSpec;
  readonly selected: () => boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly onSelect: (channel: PtiloShaftRankChannelSpec) => void;
}

/** 1:1 port of `FilterChip` in `ptilo_shaft_rank_view.dart#L700-L710`. */
export function PtiloShaftChannelTab(props: PtiloShaftChannelTabProps) {
  const bg = () =>
    props.selected()
      ? props.scheme().primaryContainer
      : props.scheme().surfaceContainerLow;
  const fg = () =>
    props.selected()
      ? props.scheme().onPrimaryContainer
      : props.scheme().onSurface;
  const borderColor = () =>
    props.selected()
      ? shaftHexAlpha(props.scheme().primary, 0.55)
      : props.scheme().outlineVariant;

  return (
    <View
      role="button"
      testID={`shaft_channel_tab_${props.channel.id}`}
      accessibilityLabel={`${props.channel.label}，${props.selected() ? "已选中" : "未选中"}`}
      accessibilityState={{ selected: props.selected() }}
      onPress={() => props.onSelect(props.channel)}
      style={{
        height: 32,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: borderColor(),
        backgroundColor: bg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        flexShrink: 0,
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 0.92 }}
      activeStyle={{ opacity: 0.84 }}
    >
      <ShaftDiscoverIcon
        name={props.channel.icon}
        size={16}
        color={() =>
          props.selected()
            ? props.scheme().onPrimaryContainer
            : props.scheme().primary
        }
      />
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 13,
          lineHeight: 18,
          letterSpacing: 0.1,
          fontWeight: props.selected() ? "700" : "600",
          color: fg(),
        }}
      >
        {props.channel.shortLabel}
      </Text>
    </View>
  );
}

export interface PtiloShaftChannelBarProps {
  readonly activeId: () => PtiloShaftRankChannelId;
  readonly scheme: () => VenireDetailScheme;
  readonly onSelect: (channel: PtiloShaftRankChannelSpec) => void;
  readonly testID?: string;
}

/** Horizontal scrollable row of all 15 Shaft ranking channel tabs. */
export function PtiloShaftChannelBar(props: PtiloShaftChannelBarProps) {
  return (
    <Scroll
      horizontal={true}
      testID={props.testID ?? "shaft_channel_bar"}
      accessibilityLabel="Shaft 榜单分类筛选"
      style={{ flexGrow: 0 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 6,
        }}
      >
        {PTILO_SHAFT_RANK_CHANNELS.map((ch) => (
          <PtiloShaftChannelTab
            channel={ch}
            selected={() => props.activeId() === ch.id}
            scheme={props.scheme}
            onSelect={props.onSelect}
          />
        ))}
      </View>
    </Scroll>
  );
}

export interface PtiloShaftBentoHeaderProps {
  readonly scheme: () => VenireDetailScheme;
  readonly onOpenAll: () => void;
}

/** Header row from `PtiloDiscoverShaftRanksBento` (`ptilo_shaft_rank_cards.dart#L28-L75`). */
export function PtiloShaftBentoHeader(props: PtiloShaftBentoHeaderProps) {
  return (
    <View
      testID="discover_shaft_ranks_header"
      style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 10,
          backgroundColor: props.scheme().primary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ShaftDiscoverIcon
          name="emoji_events_rounded"
          size={15}
          color={() => props.scheme().onPrimary}
        />
      </View>
      <Text
        style={{
          flex: 1,
          minWidth: 0,
          fontFamily: "PingFang SC",
          fontSize: 14,
          lineHeight: 20,
          letterSpacing: 0.1,
          fontWeight: "900",
          color: props.scheme().onSecondaryContainer,
          textOverflow: "ellipsis",
        }}
      >
        {"Shaft 精选榜单 · 画师 / 系列 / 专题"}
      </Text>
      <View
        role="button"
        testID="discover_shaft_ranks_open_all"
        accessibilityLabel={`查看全部 ${PTILO_SHAFT_RANK_CHANNELS.length} 个 Shaft 榜单`}
        onPress={props.onOpenAll}
        style={{
          paddingHorizontal: 9,
          paddingVertical: 4,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: shaftHexAlpha(props.scheme().primary, 0.24),
          backgroundColor: shaftHexAlpha(props.scheme().surface, 0.9),
          cursor: "pointer",
        }}
        hoverStyle={{ opacity: 0.9 }}
        activeStyle={{ opacity: 0.8 }}
      >
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 11,
            lineHeight: 16,
            letterSpacing: 0.5,
            fontWeight: "800",
            color: props.scheme().primary,
          }}
        >
          {`全部 ${PTILO_SHAFT_RANK_CHANNELS.length} 榜 →`}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloShaftBentoChannelChipProps {
  readonly channel: PtiloShaftRankChannelSpec;
  readonly scheme: () => VenireDetailScheme;
  readonly onOpenChannel: (channel: PtiloShaftRankChannelSpec) => void;
}

/** Featured channel chip card from `PtiloDiscoverShaftRanksBento` (`L91-L163`). */
export function PtiloShaftBentoChannelChip(
  props: PtiloShaftBentoChannelChipProps,
) {
  const highlighted = isShaftArtistHighlight(props.channel);
  const bg = () =>
    highlighted
      ? props.scheme().primaryContainer
      : props.scheme().surfaceContainerHigh;
  const fg = () =>
    highlighted
      ? props.scheme().onPrimaryContainer
      : props.scheme().onSurface;
  const subtitleFg = () =>
    highlighted
      ? shaftHexAlpha(props.scheme().onPrimaryContainer, 0.86)
      : props.scheme().onSurfaceVariant;
  const borderColor = () =>
    highlighted
      ? shaftHexAlpha(props.scheme().primary, 0.36)
      : shaftHexAlpha(props.scheme().outlineVariant, 0.45);

  return (
    <View
      role="button"
      testID={`discover_shaft_chip_${props.channel.id}`}
      accessibilityLabel={
        highlighted
          ? `${props.channel.label}，画师精选，${props.channel.subtitle}`
          : `${props.channel.label}，${props.channel.subtitle}`
      }
      onPress={() => props.onOpenChannel(props.channel)}
      style={{
        width: 126,
        minHeight: 88,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: borderColor(),
        backgroundColor: bg(),
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "space-between",
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 0.92 }}
      activeStyle={{ opacity: 0.84 }}
    >
      <View
        style={{
          width: "100%",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <ShaftDiscoverIcon name={props.channel.icon} size={18} color={fg} />
        <If when={highlighted}>
          <View
            testID={`discover_shaft_chip_badge_${props.channel.id}`}
            style={{
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: shaftHexAlpha(props.scheme().primary, 0.2),
            }}
          >
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 10,
                lineHeight: 14,
                fontWeight: "800",
                color: props.scheme().primary,
              }}
            >
              {"画师"}
            </Text>
          </View>
        </If>
      </View>
      <View style={{ width: "100%", flexDirection: "column", rowGap: 2 }}>
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "800",
            color: fg(),
            textOverflow: "ellipsis",
          }}
        >
          {props.channel.shortLabel}
        </Text>
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 11,
            lineHeight: 16,
            color: subtitleFg(),
            textOverflow: "ellipsis",
          }}
        >
          {props.channel.subtitle}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloShaftEmptyStateProps {
  readonly channel: () => PtiloShaftRankChannelSpec;
  readonly scheme: () => VenireDetailScheme;
  readonly testID?: string;
}

/** 1:1 port of the 4 empty states in `ptilo_shaft_rank_view.dart#L825-L901`. */
export function PtiloShaftEmptyState(props: PtiloShaftEmptyStateProps) {
  return (
    <View
      testID={props.testID ?? "ptilo_shaft_rank_empty"}
      accessibilityLabel={shaftRankEmptyMessage(props.channel())}
      style={{
        padding: 24,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 14,
          lineHeight: 20,
          fontWeight: "400",
          color: props.scheme().onSurface,
        }}
      >
        {shaftRankEmptyMessage(props.channel())}
      </Text>
    </View>
  );
}

export interface PtiloShaftErrorStateProps {
  readonly message: () => string;
  readonly scheme: () => VenireDetailScheme;
  readonly onRetry: () => void;
  readonly testID?: string;
}

/** 1:1 port of the error branch in `ptilo_shaft_rank_view.dart#L741-L775`. */
export function PtiloShaftErrorState(props: PtiloShaftErrorStateProps) {
  return (
    <View
      testID={props.testID ?? "ptilo_shaft_rank_error"}
      accessibilityLabel={`加载 Shaft 榜单失败：${props.message()}`}
      style={{
        padding: 24,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
      }}
    >
      <ShaftDiscoverIcon
        name="cloud_off_rounded"
        size={40}
        color={() => props.scheme().error}
      />
      <View style={{ height: 10 }} />
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 16,
          lineHeight: 24,
          fontWeight: "800",
          color: props.scheme().onSurface,
        }}
      >
        {"加载 Shaft 榜单失败"}
      </Text>
      <View style={{ height: 6 }} />
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 12,
          lineHeight: 16,
          color: props.scheme().onSurfaceVariant,
          textAlign: "center",
        }}
      >
        {props.message()}
      </Text>
      <View style={{ height: 14 }} />
      <View
        role="button"
        testID="ptilo_shaft_rank_retry"
        accessibilityLabel="重试加载 Shaft 榜单"
        onPress={props.onRetry}
        style={{
          paddingHorizontal: 20,
          paddingVertical: 10,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: shaftHexAlpha(props.scheme().secondary, 0.35),
          backgroundColor: props.scheme().secondaryContainer,
          cursor: "pointer",
        }}
        hoverStyle={{ opacity: 0.92 }}
        activeStyle={{ opacity: 0.84 }}
      >
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "600",
            color: props.scheme().onSecondaryContainer,
          }}
        >
          {"重试"}
        </Text>
      </View>
    </View>
  );
}
