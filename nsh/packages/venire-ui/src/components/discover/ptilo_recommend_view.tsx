// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_recommend_view.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloRecommendMediaLens = "all" | "illust_manga" | "novel";

export interface PtiloRecommendRankPreviewItem {
  readonly id: string;
  readonly rank: number;
  readonly title: string;
  readonly author?: string;
}

export interface PtiloRecommendViewProps {
  readonly title?: string;
  readonly mediaLens?: PtiloRecommendMediaLens;
  readonly layoutMode?: "stream" | "masonry";
  readonly trendingTags?: readonly string[];
  readonly rankingPreviews?: readonly PtiloRecommendRankPreviewItem[];
  readonly bodySlot?: VNode;
  readonly onChangeLens?: (lens: PtiloRecommendMediaLens) => void;
  readonly onToggleLayout?: () => void;
  readonly onOpenFilter?: () => void;
  readonly onSelectTag?: (tag: string) => void;
  readonly onViewMoreRankings?: () => void;
  readonly onOpenRankItem?: (item: PtiloRecommendRankPreviewItem) => void;
}

/**
 * Expressive rank badge matching `_ExpressiveRankBadge`.
 */
export function Tree__ExpressiveRankBadge_build(
  props: { readonly rank?: number } = {},
): VNode {
  const rank = props.rank ?? 1;
  return (
    <Badge
      inline
      label={`#${rank}`}
      accessibilityLabel={`排名第 ${rank}`}
      containerColor={rank <= 3 ? "primaryContainer" : "secondaryContainer"}
      contentColor={rank <= 3 ? "onPrimaryContainer" : "onSecondaryContainer"}
    />
  );
}

/**
 * Compact ranking preview card matching `_RecommendRankPreviewCard`.
 */
export function Tree__RecommendRankPreviewCard_build(
  props: {
    readonly item?: PtiloRecommendRankPreviewItem;
    readonly onPress?: (item: PtiloRecommendRankPreviewItem) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const item = props.item;
  if (!item) {
    return (
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="空榜单预览"
        style={{ width: 148, padding: 10 }}
      >
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
          暂无数据
        </Text>
      </Card>
    );
  }

  return (
    <Card
      testID={`recommend_rank_preview_${item.id}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`榜单预览 #${item.rank} ${item.title}`}
      style={{ width: 164, padding: 10, rowGap: 6 }}
    >
      <View
        role="button"
        accessibilityLabel={`打开榜单作品 ${item.title}`}
        onPress={() => props.onPress?.(item)}
        style={{ rowGap: 4 }}
      >
        <Tree__ExpressiveRankBadge_build rank={item.rank} />
        <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSurface }}>
          {item.title.length > 24 ? `${item.title.slice(0, 23)}…` : item.title}
        </Text>
        {item.author ? (
          <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
            {item.author}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

/**
 * Horizontal ranking preview strip matching `_RecommendRankingStrip`.
 */
export function Tree__RecommendRankingStrip_build(
  props: {
    readonly items?: readonly PtiloRecommendRankPreviewItem[];
    readonly onViewMore?: () => void;
    readonly onOpenItem?: (item: PtiloRecommendRankPreviewItem) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const items = props.items ?? [];

  return (
    <View style={{ width: "100%", rowGap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
          榜单精选
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          label="查看更多 >"
          accessibilityLabel="查看更多榜单作品"
          onPress={() => props.onViewMore?.()}
        />
      </View>

      {items.length === 0 ? (
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          暂无榜单预览项。
        </Text>
      ) : (
        <Scroll horizontal style={{ width: "100%" }}>
          <View style={{ flexDirection: "row", columnGap: 8 }}>
            <Each items={items} key={(it) => it.id}>
              {(item) => (
                <Tree__RecommendRankPreviewCard_build
                  item={item}
                  onPress={props.onOpenItem}
                />
              )}
            </Each>
          </View>
        </Scroll>
      )}
    </View>
  );
}

/**
 * Trending tags strip matching `_PtiloRecommendViewState._buildTrendingTagsSlivers`.
 */
export function Tree__PtiloRecommendViewState__buildTrendingTagsSlivers(
  props: {
    readonly tags?: readonly string[];
    readonly onSelectTag?: (tag: string) => void;
  } = {},
): VNode {
  const tags = props.tags ?? [];
  if (tags.length === 0) {
    return <View style={{ display: "none" }} />;
  }

  return (
    <Scroll horizontal style={{ width: "100%" }}>
      <View style={{ flexDirection: "row", columnGap: 6 }}>
        <Each items={tags} key={(tag, idx) => `${tag}-${idx}`}>
          {(tag) => (
            <Chip
              variant="assist"
              label={`#${tag}`}
              accessibilityLabel={`筛选推荐标签 ${tag}`}
              onPress={() => props.onSelectTag?.(tag)}
            />
          )}
        </Each>
      </View>
    </Scroll>
  );
}

/**
 * Main recommendation body matching `_PtiloRecommendViewState._buildBody`.
 */
export function Tree__PtiloRecommendViewState__buildBody(
  props: PtiloRecommendViewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View style={{ padding: 14, rowGap: 12, paddingBottom: 24 }}>
        <Tree__PtiloRecommendViewState__buildTrendingTagsSlivers
          tags={props.trendingTags}
          onSelectTag={props.onSelectTag}
        />
        <Tree__RecommendRankingStrip_build
          items={props.rankingPreviews}
          onViewMore={props.onViewMoreRankings}
          onOpenItem={props.onOpenRankItem}
        />
        {props.bodySlot ? (
          props.bodySlot
        ) : (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel="推荐内容"
            style={{ padding: 20, alignItems: "center" }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              暂无推荐内容，请通过 bodySlot 传入推荐流视图。
            </Text>
          </Card>
        )}
      </View>
    </Scroll>
  );
}

/**
 * Complete recommendation view matching `_PtiloRecommendViewState.build`.
 */
export function Tree__PtiloRecommendViewState_build(
  props: PtiloRecommendViewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localLens = signal<PtiloRecommendMediaLens>(props.mediaLens ?? "all");
  const lens = () => props.mediaLens ?? localLens();

  const lensOptions: readonly { readonly id: PtiloRecommendMediaLens; readonly label: string }[] = [
    { id: "all", label: "全部" },
    { id: "illust_manga", label: "插画·漫画" },
    { id: "novel", label: "小说" },
  ];

  return (
    <View
      testID="ptilo_recommend_view"
      accessibilityLabel={props.title ?? "推荐内容"}
      style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingTop: 12,
          paddingBottom: 6,
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
          {props.title ?? "推荐内容"}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
          <Each items={lensOptions} key={(opt) => opt.id}>
            {(opt) => (
              <Chip
                variant="filter"
                selected={lens() === opt.id}
                label={opt.label}
                accessibilityLabel={`媒体透镜：${opt.label}`}
                onPress={() => {
                  localLens.set(opt.id);
                  props.onChangeLens?.(opt.id);
                }}
              />
            )}
          </Each>
          <Button
            variant="outlined"
            size="extraSmall"
            label="筛选"
            accessibilityLabel="筛选推荐流"
            onPress={() => props.onOpenFilter?.()}
          />
          <Button
            variant="tonal"
            size="extraSmall"
            label={props.layoutMode === "masonry" ? "瀑布流" : "信息流"}
            accessibilityLabel="切换布局（长按调整密度）"
            onPress={() => props.onToggleLayout?.()}
          />
        </View>
      </View>

      <Tree__PtiloRecommendViewState__buildBody {...props} />
    </View>
  );
}

/**
 * Convenience feed builder matching `buildPtiloRecommendationFeed`.
 */
export function Tree_buildPtiloRecommendationFeed(
  props: PtiloRecommendViewProps = {},
): VNode {
  return <Tree__PtiloRecommendViewState_build {...props} />;
}
