/**
 * Real NSH TSX port of `ptilo_discover_sub_channel.dart`.
 * Renders Discover sub-channel tabs (recommend/ranking/following/latest), ranking period selector,
 * feed layout toggle, artwork grid/stream, and load-more control.
 */

import { Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_buildPtiloArtworkFeedSliver,
  type PtiloFeedArtworkItem,
} from "./ptilo_artwork_feed";
import type { PtiloFeedLayoutMode } from "./ptilo_masonry_grid";

export type DiscoverSubChannelId = "recommend" | "ranking" | "following" | "latest";
export type DiscoverRankingPeriodId = "day" | "week" | "month" | "original" | "rookie";

const CHANNEL_TABS: readonly { id: DiscoverSubChannelId; label: string }[] = [
  { id: "recommend", label: "推荐" },
  { id: "ranking", label: "排行" },
  { id: "following", label: "关注" },
  { id: "latest", label: "最新" },
];

const RANKING_PERIODS: readonly { id: DiscoverRankingPeriodId; label: string }[] = [
  { id: "day", label: "日榜" },
  { id: "week", label: "周榜" },
  { id: "month", label: "月榜" },
  { id: "original", label: "原创" },
  { id: "rookie", label: "新人" },
];

export interface DiscoverSubChannelProps {
  readonly channel: DiscoverSubChannelId;
  readonly rankingPeriod?: DiscoverRankingPeriodId;
  readonly layoutMode?: PtiloFeedLayoutMode;
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly loadingMore?: boolean;
  readonly availableWidth?: number;
  readonly onBack?: () => void;
  readonly onSelectChannel?: (next: DiscoverSubChannelId) => void;
  readonly onSelectPeriod?: (next: DiscoverRankingPeriodId) => void;
  readonly onCycleLayout?: () => void;
  readonly onRefresh?: () => void;
  readonly onLoadMore?: () => void;
  readonly onOpenDetail: (item: PtiloFeedArtworkItem) => void;
  readonly onOpenArtist: (artistId: string, artistName: string) => void;
}

export function Tree__PtiloDiscoverSubChannel__buildSubChannelContentForWidth(
  props: DiscoverSubChannelProps,
) {
  const theme = useVenireExpressiveTheme();
  const width = props.availableWidth ?? 960;
  const horizontalPad = width < 600 ? 14 : width < 1024 ? 16 : 20;
  const layoutMode: PtiloFeedLayoutMode = props.layoutMode ?? "masonry";

  return (
    <View
      testID="ptilo_discover_subchannel_page"
      style={{
        flexDirection: "column",
        paddingHorizontal: horizontalPad,
        paddingVertical: 12,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          {props.onBack ? (
            <Button
              testID="ptilo_discover_subchannel_back"
              variant="tonal"
              size="extraSmall"
              label="返回"
              accessibilityLabel="返回发现页"
              onPress={props.onBack}
            />
          ) : null}
          <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="发现子频道">
            {CHANNEL_TABS.map((tab) => (
              <ButtonGroupItem
                label={tab.label}
                selected={props.channel === tab.id}
                accessibilityLabel={`切换到${tab.label}频道`}
                onPress={() => props.onSelectChannel?.(tab.id)}
              />
            ))}
          </ButtonGroup>
        </View>

        {(props.onCycleLayout || props.onRefresh) ? (
          <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="子频道工具栏">
            {props.onCycleLayout ? (
              <ButtonGroupItem
                label={layoutMode === "stream" ? "信息流" : "瀑布流"}
                selected={layoutMode === "stream"}
                accessibilityLabel="切换作品流布局"
                onPress={props.onCycleLayout}
              />
            ) : null}
            {props.onRefresh ? (
              <ButtonGroupItem
                label="刷新"
                accessibilityLabel="刷新子频道作品"
                onPress={props.onRefresh}
              />
            ) : null}
          </ButtonGroup>
        ) : null}
      </View>

      {props.channel === "ranking" ? (
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="排行榜周期">
          {RANKING_PERIODS.map((p) => (
            <ButtonGroupItem
              label={p.label}
              selected={(props.rankingPeriod ?? "day") === p.id}
              accessibilityLabel={`切换排行榜周期 ${p.label}`}
              onPress={() => props.onSelectPeriod?.(p.id)}
            />
          ))}
        </ButtonGroup>
      ) : null}

      <Tree_buildPtiloArtworkFeedSliver
        destination={`discover_${props.channel}`}
        sourcePrefix={`discover_ch_${props.channel}`}
        items={props.items}
        layoutMode={layoutMode}
        viewportWidth={width}
        onOpenDetail={props.onOpenDetail}
        onOpenArtist={props.onOpenArtist}
      />

      {props.onLoadMore ? (
        <View style={{ alignItems: "center", paddingVertical: 10 }}>
          <Button
            testID="ptilo_discover_subchannel_load_more"
            variant="tonal"
            label={props.loadingMore ? "加载中..." : "加载更多作品"}
            accessibilityLabel="加载更多子频道作品"
            disabled={props.loadingMore}
            onPress={props.onLoadMore}
          />
        </View>
      ) : props.items.length > 0 ? (
        <View style={{ alignItems: "center", paddingVertical: 10 }}>
          <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
            已显示全部 {props.items.length} 件
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function Tree__PtiloDiscoverSubChannel__buildSubChannelContent(
  props: DiscoverSubChannelProps,
) {
  return <Tree__PtiloDiscoverSubChannel__buildSubChannelContentForWidth {...props} />;
}

export function Tree__PtiloDiscoverSubChannel__buildSubChannelView(
  props: DiscoverSubChannelProps,
) {
  return <Tree__PtiloDiscoverSubChannel__buildSubChannelContent {...props} />;
}
