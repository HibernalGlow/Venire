/**
 * Real NSH TSX port of `ptilo_following_view.dart`.
 * Following feed view supporting media lens tabs, quick filter strip,
 * layout toggle (masonry/stream), grouped artist cards, and load-more footer.
 */

import { Image, ScrollView, Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_PtiloSliverMasonryGrid_build,
  type PtiloFeedLayoutMode,
} from "../discover/ptilo_masonry_grid";
import {
  Tree_buildPtiloArtworkFeedSliver,
  type PtiloFeedArtworkItem,
} from "../discover/ptilo_artwork_feed";
import { Tree__LayoutModeSwitchButton_build } from "./ptilo_following_layout_button.gen";
import {
  Tree__PtiloFollowingQuickFilterStripState_build,
  type FollowingQuickArtistItem,
  type FollowingQuickBarMode,
  type FollowingRestrictFilter,
} from "./ptilo_following_quick_filter_strip.gen";
import {
  Tree_PtiloGroupedArtistSocialCard_build,
  type FollowingRailArtist,
  type GroupedArtistPreviewWork,
} from "./ptilo_following_user_rail.gen";

export type FollowingMediaLens = "all" | "illust" | "novel";

export interface FollowingArtistGroup {
  readonly artist: FollowingRailArtist;
  readonly works: readonly GroupedArtistPreviewWork[];
}

export interface PtiloFollowingViewProps {
  readonly title?: string;
  readonly loading?: boolean;
  readonly loadingMore?: boolean;
  readonly hasMore?: boolean;
  readonly requiresLogin?: boolean;
  readonly mediaLens: FollowingMediaLens;
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly quickBarMode: FollowingQuickBarMode;
  readonly groupByArtist: boolean;
  readonly hideBookmarked?: boolean;
  readonly hideAi?: boolean;
  readonly restrictFilter?: FollowingRestrictFilter;
  readonly selectedArtistId?: string | null;
  readonly quickArtists?: readonly FollowingQuickArtistItem[];
  readonly artistGroups?: readonly FollowingArtistGroup[];
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly containerWidth?: number;
  readonly loadMoreLabel?: string;
  readonly emptyTitle?: string;
  readonly emptySubtitle?: string;
  readonly showCustomizeBanner?: boolean;
  readonly onChangeMediaLens: (lens: FollowingMediaLens) => void;
  readonly onToggleLayoutMode: () => void;
  readonly onToggleGroupByArtist: () => void;
  readonly onToggleHideBookmarked?: () => void;
  readonly onToggleHideAi?: () => void;
  readonly onSelectRestrict?: (filter: FollowingRestrictFilter) => void;
  readonly onSelectArtist?: (artistId: string | null) => void;
  readonly onOpenFilterSheet?: () => void;
  readonly onOpenCustomize?: () => void;
  readonly onShuffleLayout?: () => void;
  readonly onResetLayout?: () => void;
  readonly onFinishCustomize?: () => void;
  readonly onOpenArtwork: (id: string) => void;
  readonly onOpenArtist: (artistId: string) => void;
  readonly onLoadMore?: () => void;
  readonly onSignIn?: () => void;
}

const MEDIA_LENS_TABS: readonly { readonly value: FollowingMediaLens; readonly label: string }[] = [
  { value: "all", label: "全部" },
  { value: "illust", label: "插画·漫画" },
  { value: "novel", label: "小说" },
];

export function Tree__PtiloFollowingViewState__buildFollowingArtworkCard(props: {
  readonly item: PtiloFeedArtworkItem;
  readonly onOpenArtwork: (id: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;

  return (
    <Card
      variant="outlined"
      style={{
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: colors.surfaceContainerLow,
        borderColor: colors.outlineVariant,
      }}
    >
      <View
        role="button"
        accessibilityLabel={props.item.title}
        onPress={() => props.onOpenArtwork(props.item.id)}
        style={{ flexDirection: "column", alignItems: "stretch" }}
      >
        <View
          style={{
            height: 180,
            backgroundColor: colors.surfaceContainerHighest,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <If when={Boolean(props.item.imageUrl)}>
            <Image
              source={{ uri: props.item.imageUrl ?? "" }}
              style={{ width: "100%", height: 180 }}
              resizeMode="cover"
            />
          </If>
          <If when={!props.item.imageUrl}>
            <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
              暂无预览
            </Text>
          </If>
        </View>
        <View style={{ padding: 10, gap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: colors.onSurface }}>
            {props.item.title}
          </Text>
          <If when={Boolean(props.item.authorName)}>
            <Text style={{ fontSize: 11, color: colors.onSurfaceVariant }}>
              {props.item.authorName ?? ""}
            </Text>
          </If>
        </View>
      </View>
    </Card>
  );
}

export function Tree__PtiloFollowingViewState__buildGroupedArtistSliver(props: {
  readonly groups: readonly FollowingArtistGroup[];
  readonly onOpenArtist: (artistId: string) => void;
  readonly onOpenArtwork: (id: string) => void;
}) {
  return (
    <View style={{ flexDirection: "column", gap: 12 }}>
      <Each of={props.groups} key={(group) => group.artist.id}>
        {(group) => (
          <Tree_PtiloGroupedArtistSocialCard_build
            artist={group().artist}
            works={group().works}
            onOpenArtist={props.onOpenArtist}
            onOpenWork={props.onOpenArtwork}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree__PtiloFollowingViewState__buildMasonrySliver(props: {
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly containerWidth?: number;
  readonly onOpenArtwork: (id: string) => void;
}) {
  return (
    <Tree_PtiloSliverMasonryGrid_build
      items={props.items}
      width={props.containerWidth ?? 960}
      keyExtractor={(item) => item.id}
      renderItem={(item) => (
        <Tree__PtiloFollowingViewState__buildFollowingArtworkCard
          item={item}
          onOpenArtwork={props.onOpenArtwork}
        />
      )}
    />
  );
}

export function Tree__PtiloFollowingViewState__buildSocialSliverFeed(props: {
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly containerWidth?: number;
  readonly onOpenArtwork: (id: string) => void;
}) {
  return (
    <Tree_buildPtiloArtworkFeedSliver
      items={props.items}
      layoutMode={props.layoutMode}
      width={props.containerWidth ?? 960}
      onOpenArtwork={(item) => props.onOpenArtwork(item.id)}
    />
  );
}

export function Tree__PtiloFollowingViewState__buildBody(
  props: PtiloFollowingViewProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const groups = props.artistGroups ?? [];
  const hasContent = props.groupByArtist ? groups.length > 0 : props.items.length > 0;
  const emptyTitle =
    props.emptyTitle ?? (props.requiresLogin ? "登录后查看关注动态" : "暂无关注动态");
  const emptySubtitle =
    props.emptySubtitle ??
    (props.requiresLogin
      ? "绑定账号以同步你关注的画师最新作品"
      : "试试调整筛选条件或稍后下拉刷新");

  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 96,
        gap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text
          style={{
            flex: 1,
            fontSize: 20,
            fontWeight: "700",
            color: colors.onSurface,
          }}
        >
          {props.title ?? "关注"}
        </Text>
        <If when={Boolean(props.loading)}>
          <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>同步中...</Text>
        </If>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Each of={MEDIA_LENS_TABS} key={(tab) => tab.value}>
          {(tab) => {
            const active = props.mediaLens === tab().value;
            return (
              <View
                role="button"
                accessibilityLabel={tab().label}
                onPress={() => props.onChangeMediaLens(tab().value)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: active
                    ? colors.primaryContainer
                    : colors.surfaceContainerHigh,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? "700" : "500",
                    color: active ? colors.onPrimaryContainer : colors.onSurfaceVariant,
                  }}
                >
                  {tab().label}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <If when={Boolean(props.onOpenFilterSheet)}>
          <Button
            variant="tonal"
            size="small"
            label="筛选"
            onPress={() => props.onOpenFilterSheet?.()}
          />
        </If>

        <View style={{ flex: 1 }}>
          <Tree__PtiloFollowingQuickFilterStripState_build
            mode={props.quickBarMode}
            groupByArtist={props.groupByArtist}
            hideBookmarked={props.hideBookmarked}
            hideAi={props.hideAi}
            restrictFilter={props.restrictFilter}
            selectedArtistId={props.selectedArtistId}
            artists={props.quickArtists}
            showCustomizeButton={Boolean(props.onOpenCustomize)}
            onToggleGroupByArtist={props.onToggleGroupByArtist}
            onToggleHideBookmarked={props.onToggleHideBookmarked}
            onToggleHideAi={props.onToggleHideAi}
            onSelectRestrict={props.onSelectRestrict}
            onSelectArtist={props.onSelectArtist}
            onCustomize={props.onOpenCustomize}
          />
        </View>

        <Tree__LayoutModeSwitchButton_build
          compact
          layoutMode={props.layoutMode}
          onToggle={props.onToggleLayoutMode}
        />
      </View>

      <If when={Boolean(props.showCustomizeBanner)}>
        <Card
          variant="filled"
          style={{
            padding: 12,
            borderRadius: 14,
            backgroundColor: colors.secondaryContainer,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: colors.onSecondaryContainer }}>
            布局自定义模式
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <If when={Boolean(props.onShuffleLayout)}>
              <Button
                variant="tonal"
                size="small"
                label="随机换形"
                onPress={() => props.onShuffleLayout?.()}
              />
            </If>
            <If when={Boolean(props.onResetLayout)}>
              <Button
                variant="text"
                size="small"
                label="重置默认"
                onPress={() => props.onResetLayout?.()}
              />
            </If>
            <If when={Boolean(props.onFinishCustomize)}>
              <Button
                variant="filled"
                size="small"
                label="完成"
                onPress={() => props.onFinishCustomize?.()}
              />
            </If>
          </View>
        </Card>
      </If>

      <If when={!hasContent}>
        <Card
          variant="outlined"
          style={{
            padding: 28,
            borderRadius: 18,
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.outlineVariant,
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: "700", color: colors.onSurface }}>
            {emptyTitle}
          </Text>
          <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>
            {emptySubtitle}
          </Text>
          <If when={Boolean(props.requiresLogin && props.onSignIn)}>
            <Button
              variant="filled"
              size="small"
              label="前往登录"
              onPress={() => props.onSignIn?.()}
            />
          </If>
        </Card>
      </If>

      <If when={hasContent && props.groupByArtist}>
        <Tree__PtiloFollowingViewState__buildGroupedArtistSliver
          groups={groups}
          onOpenArtist={props.onOpenArtist}
          onOpenArtwork={props.onOpenArtwork}
        />
      </If>

      <If when={hasContent && !props.groupByArtist && props.layoutMode === "masonry"}>
        <Tree__PtiloFollowingViewState__buildMasonrySliver
          items={props.items}
          containerWidth={props.containerWidth}
          onOpenArtwork={props.onOpenArtwork}
        />
      </If>

      <If when={hasContent && !props.groupByArtist && props.layoutMode !== "masonry"}>
        <Tree__PtiloFollowingViewState__buildSocialSliverFeed
          items={props.items}
          layoutMode={props.layoutMode}
          containerWidth={props.containerWidth}
          onOpenArtwork={props.onOpenArtwork}
        />
      </If>

      <If when={Boolean(props.hasMore && props.onLoadMore)}>
        <View style={{ alignItems: "center", justifyContent: "center", paddingTop: 8 }}>
          <Button
            variant="tonal"
            size="medium"
            disabled={Boolean(props.loadingMore)}
            label={
              props.loadingMore
                ? "正在加载..."
                : (props.loadMoreLabel ?? "加载更多插画")
            }
            onPress={() => props.onLoadMore?.()}
          />
        </View>
      </If>
    </ScrollView>
  );
}

export function Tree__PtiloFollowingViewState_build(
  props: PtiloFollowingViewProps,
) {
  return <Tree__PtiloFollowingViewState__buildBody {...props} />;
}
