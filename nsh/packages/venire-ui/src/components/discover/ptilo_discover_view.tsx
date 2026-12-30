/**
 * Real NSH TSX port of `ptilo_discover_view.dart`.
 * Provides the Discover home shelf view (hot tags, hottest hero, monthly curated, latest pulse,
 * spotlight specials) and switches into the sub-channel view using caller-supplied data/callbacks.
 */

import { ScrollView, Text, View, type Child } from "nsh";
import { Button, Shape } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__DiscoverHottestHeroBento_build,
  Tree__DiscoverLatestPulseStrip_build,
  Tree__DiscoverMonthlyCuratedBento_build,
} from "./ptilo_discover_shelf_list";
import {
  Tree__PtiloDiscoverSubChannel__buildSubChannelView,
  type DiscoverRankingPeriodId,
  type DiscoverSubChannelId,
} from "./ptilo_discover_sub_channel";
import type { OverlayArtworkCardData } from "./ptilo_feed_cards";
import { Tree_PtiloDiscoverSectionCard_build } from "./ptilo_feed_cards";
import {
  Tree_PtiloHotTagClusterCard_build,
  Tree_PtiloSpotlightArticleCard_build,
  type PtiloSpotlightArticle,
} from "./ptilo_feed_tag_and_article_cards";
import type { PtiloFeedArtworkItem } from "./ptilo_artwork_feed";

export interface DiscoverTrendingTag {
  readonly tag: string;
  readonly displayName: string;
  readonly previewUrl?: string;
}

export interface PtiloDiscoverViewProps {
  readonly subChannel?: DiscoverSubChannelId | null;
  readonly rankingPeriod?: DiscoverRankingPeriodId;
  readonly hotTags: readonly DiscoverTrendingTag[];
  readonly hottestItems: readonly OverlayArtworkCardData[];
  readonly monthlyItems: readonly OverlayArtworkCardData[];
  readonly latestItems: readonly OverlayArtworkCardData[];
  readonly subChannelItems?: readonly PtiloFeedArtworkItem[];
  readonly spotlightArticles?: readonly PtiloSpotlightArticle[];
  readonly loading?: boolean;
  readonly isReordering?: boolean;
  readonly availableWidth?: number;
  readonly onOpenSearch?: () => void;
  readonly onOpenTagSearch?: (tag: string) => void;
  readonly onOpenSubChannel?: (channel: DiscoverSubChannelId | null) => void;
  readonly onSelectRankingPeriod?: (period: DiscoverRankingPeriodId) => void;
  readonly onToggleReorder?: () => void;
  readonly onRefresh?: () => void;
  readonly onOpenDetail: (item: OverlayArtworkCardData) => void;
  readonly onOpenSubDetail?: (item: PtiloFeedArtworkItem) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
}

export function Tree__PtiloDiscoverViewState__buildDiscoverTitleRow(props: {
  readonly title?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
      <Shape shape="sunny" size={28} containerColor="primaryContainer" />
      <Text
        style={{
          fontSize: 20,
          fontWeight: "800",
          color: theme().colors.onSurface,
          textOverflow: "ellipsis",
        }}
      >
        {props.title ?? "发现"}
      </Text>
    </View>
  );
}

export function Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_buildDiscoverWidget_buildTagCard(props: {
  readonly tag: DiscoverTrendingTag;
  readonly onPress?: () => void;
}) {
  return (
    <View style={{ width: 124, flexShrink: 0 }}>
      <Tree_PtiloHotTagClusterCard_build
        zh={props.tag.displayName}
        jp={`#${props.tag.tag}`}
        previewUrl={props.tag.previewUrl}
        onPress={props.onPress}
      />
    </View>
  );
}

export function Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_buildDiscoverWidget(props: {
  readonly widgetId: string;
  readonly data: PtiloDiscoverViewProps;
}) {
  const theme = useVenireExpressiveTheme();
  const d = props.data;
  switch (props.widgetId) {
    case "hotTags":
      return (
        <Tree_PtiloDiscoverSectionCard_build
          title="趋势标签"
          subtitle={
            d.loading && d.hotTags.length === 0
              ? "正在同步热门标签…"
              : `${d.hotTags.length} 个热门标签`
          }
          actionLabel="探索"
          onActionTap={d.onOpenSearch}
        >
          {d.hotTags.length > 0 ? (
            <View style={{ flexDirection: "row", columnGap: 8, overflow: "hidden" }}>
              {d.hotTags.map((tag) => (
                <Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_buildDiscoverWidget_buildTagCard
                  key={tag.tag}
                  tag={tag}
                  onPress={() => d.onOpenTagSearch?.(tag.tag)}
                />
              ))}
            </View>
          ) : (
            <View
              accessibilityLabel={
                d.loading
                  ? "正在加载趋势标签"
                  : "暂无趋势标签，可点击刷新重试或前往搜索"
              }
              style={{
                paddingHorizontal: 12,
                paddingVertical: 14,
                borderRadius: 12,
                backgroundColor: theme().colors.surfaceContainerLow,
              }}
            >
              <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                {d.loading
                  ? "正在加载趋势标签…"
                  : "暂无趋势标签，点击右上角“刷新”重试或前往搜索"}
              </Text>
            </View>
          )}
        </Tree_PtiloDiscoverSectionCard_build>
      );
    case "hottest":
      return (
        <Tree_PtiloDiscoverSectionCard_build
          title="当前最热"
          subtitle={`实时热度 · ${d.hottestItems.length} 件`}
          actionLabel="完整榜单"
          onActionTap={() => d.onOpenSubChannel?.("ranking")}
        >
          <Tree__DiscoverHottestHeroBento_build
            items={d.hottestItems}
            loading={d.loading}
            onOpenDetail={d.onOpenDetail}
            onOpenFull={() => d.onOpenSubChannel?.("ranking")}
            onRetry={d.onRefresh}
          />
        </Tree_PtiloDiscoverSectionCard_build>
      );
    case "monthly":
      return (
        <Tree_PtiloDiscoverSectionCard_build
          title="本月收藏精选"
          subtitle={`月度佳作 · ${d.monthlyItems.length} 件`}
          actionLabel="月榜"
          onActionTap={() => {
            d.onSelectRankingPeriod?.("month");
            d.onOpenSubChannel?.("ranking");
          }}
        >
          <Tree__DiscoverMonthlyCuratedBento_build
            items={d.monthlyItems}
            loading={d.loading}
            onOpenDetail={d.onOpenDetail}
            onOpenFull={() => {
              d.onSelectRankingPeriod?.("month");
              d.onOpenSubChannel?.("ranking");
            }}
            onRetry={d.onRefresh}
          />
        </Tree_PtiloDiscoverSectionCard_build>
      );
    case "latest":
      return (
        <Tree_PtiloDiscoverSectionCard_build
          title="最新投稿"
          subtitle={`全站实时 · ${d.latestItems.length} 件`}
          actionLabel="查看全部"
          onActionTap={() => d.onOpenSubChannel?.("latest")}
        >
          <Tree__DiscoverLatestPulseStrip_build
            items={d.latestItems}
            loading={d.loading}
            onOpenDetail={d.onOpenDetail}
            onOpenFull={() => d.onOpenSubChannel?.("latest")}
            onRetry={d.onRefresh}
          />
        </Tree_PtiloDiscoverSectionCard_build>
      );
    case "pixivision": {
      const articles = d.spotlightArticles ?? [];
      if (articles.length === 0) return null;
      return (
        <Tree_PtiloDiscoverSectionCard_build
          title="Pixivision 特辑"
          subtitle={`${articles.length} 篇精选特辑`}
        >
          <View style={{ flexDirection: "row", columnGap: 10, overflow: "hidden" }}>
            {articles.map((article) => (
              <Tree_PtiloSpotlightArticleCard_build
                key={article.id ?? article.title}
                article={article}
                onPress={() => d.onOpenTagSearch?.(article.title)}
              />
            ))}
          </View>
        </Tree_PtiloDiscoverSectionCard_build>
      );
    }
    default:
      return null;
  }
}

export function Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_scrollView(props: {
  readonly testID?: string;
  readonly children?: Child;
}) {
  return (
    <ScrollView
      testID={props.testID ?? "ptilo_discover_page"}
      style={{ flex: 1, width: "100%" }}
    >
      {props.children}
    </ScrollView>
  );
}

export function Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth(
  props: PtiloDiscoverViewProps,
) {
  const theme = useVenireExpressiveTheme();
  const width = props.availableWidth ?? 1024;
  const horizontalPad = width < 600 ? 14 : width < 1024 ? 16 : 20;
  const widgetIds = ["hotTags", "hottest", "monthly", "latest", "pixivision"];

  return (
    <Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_scrollView>
      <View
        style={{
          paddingHorizontal: horizontalPad,
          paddingVertical: 14,
          rowGap: 12,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
          }}
        >
          <Tree__PtiloDiscoverViewState__buildDiscoverTitleRow />
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            {props.onOpenSearch ? (
              <Button
                testID="ptilo_discover_search_button"
                variant="tonal"
                size="extraSmall"
                label="搜索"
                accessibilityLabel="打开搜索"
                onPress={props.onOpenSearch}
              />
            ) : null}
            {props.onToggleReorder ? (
              <Button
                testID="ptilo_discover_reorder_btn"
                variant={props.isReordering ? "filled" : "text"}
                size="extraSmall"
                label={props.isReordering ? "完成" : "定制"}
                accessibilityLabel={
                  props.isReordering
                    ? "完成发现页小组件布局编辑"
                    : "定制发现页小组件布局"
                }
                onPress={props.onToggleReorder}
              />
            ) : null}
            {props.onRefresh ? (
              <Button
                variant="text"
                size="extraSmall"
                label="刷新"
                accessibilityLabel={
                  props.loading ? "正在刷新发现页货架" : "刷新发现页货架"
                }
                onPress={props.onRefresh}
              />
            ) : null}
          </View>
        </View>

        {props.isReordering ? (
          <View
            accessibilityLabel="编辑模式：可调整发现页货架与展示顺序"
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <Text style={{ fontSize: 12, color: theme().colors.onSecondaryContainer }}>
              编辑模式：可调整发现页货架与展示顺序
            </Text>
          </View>
        ) : null}

        {widgetIds.map((widgetId) => (
          <Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_buildDiscoverWidget
            key={widgetId}
            widgetId={widgetId}
            data={props}
          />
        ))}
      </View>
    </Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth_scrollView>
  );
}

export function Tree__PtiloDiscoverViewState__buildShelfHomeContent(
  props: PtiloDiscoverViewProps,
) {
  return <Tree__PtiloDiscoverViewState__buildShelfHomeContentForWidth {...props} />;
}

export function Tree__PtiloDiscoverViewState__buildShelfHomeView(
  props: PtiloDiscoverViewProps,
) {
  return <Tree__PtiloDiscoverViewState__buildShelfHomeContent {...props} />;
}

export function Tree__PtiloDiscoverViewState_build(
  props: PtiloDiscoverViewProps,
) {
  if (props.subChannel) {
    return (
      <Tree__PtiloDiscoverSubChannel__buildSubChannelView
        channel={props.subChannel}
        rankingPeriod={props.rankingPeriod}
        items={props.subChannelItems ?? []}
        availableWidth={props.availableWidth}
        onBack={() => props.onOpenSubChannel?.(null)}
        onSelectChannel={(next) => props.onOpenSubChannel?.(next)}
        onSelectPeriod={props.onSelectRankingPeriod}
        onRefresh={props.onRefresh}
        onOpenDetail={(item) => {
          if (props.onOpenSubDetail) props.onOpenSubDetail(item);
          else props.onOpenDetail(item);
        }}
        onOpenArtist={(artistId, artistName) => props.onOpenArtist?.(artistId, artistName)}
      />
    );
  }
  return <Tree__PtiloDiscoverViewState__buildShelfHomeView {...props} />;
}
