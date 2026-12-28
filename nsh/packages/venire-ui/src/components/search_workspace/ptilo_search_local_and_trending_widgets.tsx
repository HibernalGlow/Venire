/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_local_and_trending_widgets.dart`.
 *
 * Trending tags widget card, cover tile, local tab content, matched artists strip,
 * artist results sliver, and Booru feed mode switcher strip.
 */

import { Each, Image, Scroll, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloTrendingTagItem {
  readonly tag: string;
  readonly translated?: string | null;
  readonly coverUrl?: string | null;
}

export interface PtiloMatchedArtistItem {
  readonly id: string;
  readonly name: string;
  readonly workCount?: number;
}

export interface PtiloTrendingTagCoverTileProps {
  readonly item: PtiloTrendingTagItem;
  readonly onPress: (item: PtiloTrendingTagItem) => void;
  readonly testID?: string;
}

export interface PtiloSearchTrendingTagsWidgetCardProps {
  readonly title?: string;
  readonly tags: readonly PtiloTrendingTagItem[];
  readonly onSelectTag: (item: PtiloTrendingTagItem) => void;
  readonly onRefresh?: () => void;
  readonly testID?: string;
}

export interface PtiloSearchLocalTabContentProps {
  readonly children?: JSX.Element;
  readonly header?: JSX.Element;
  readonly emptyMessage?: string;
  readonly isEmpty?: boolean;
  readonly testID?: string;
}

export interface PtiloSearchMatchedArtistsStripProps {
  readonly artists: readonly PtiloMatchedArtistItem[];
  readonly onSelectArtist: (artist: PtiloMatchedArtistItem) => void;
  readonly testID?: string;
}

export interface PtiloSearchArtistResultsSliverProps {
  readonly artists: readonly PtiloMatchedArtistItem[];
  readonly onSelectArtist: (artist: PtiloMatchedArtistItem) => void;
  readonly emptyMessage?: string;
  readonly testID?: string;
}

export interface PtiloBooruFeedModeStripProps {
  readonly modes: readonly { readonly id: string; readonly label: string }[];
  readonly selectedModeId: string;
  readonly onSelectMode: (modeId: string) => void;
  readonly testID?: string;
}

/** Cover tile representing one trending tag. */
export function Tree__TrendingTagCoverTile_build(
  props: PtiloTrendingTagCoverTileProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const src = () => (props.item.coverUrl ?? "").trim();

  return (
    <View
      role="button"
      testID={props.testID ?? `ptilo_trending_tag_tile_${props.item.tag}`}
      accessibilityLabel={props.item.translated ?? props.item.tag}
      onPress={() => props.onPress(props.item)}
      style={{
        width: 112,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <View
        style={{
          width: 112,
          height: 82,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().colors.surfaceContainerHighest,
        }}
      >
        {src().length > 0 ? (
          <Image src={src()} style={{ width: 112, height: 82 }} />
        ) : (
          <Text style={{ fontSize: 18, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
            #
          </Text>
        )}
      </View>
      <View style={{ paddingHorizontal: 8, paddingVertical: 6, rowGap: 1 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.item.translated ?? props.item.tag}
        </Text>
        {props.item.translated ? (
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
            {props.item.tag}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Widget card showing trending tags in a horizontal scrolling strip. */
export function Tree_PtiloSearchTrendingTagsWidgetCard_build(
  props: PtiloSearchTrendingTagsWidgetCardProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_search_trending_tags_card"}
      style={{
        padding: 14,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? "热门标签"}
        </Text>
        {props.onRefresh ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="刷新热门标签"
            onPress={() => props.onRefresh?.()}
          >
            刷新
          </Button>
        ) : null}
      </View>

      {props.tags.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无热门标签
        </Text>
      ) : (
        <Scroll horizontal>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Each
              items={props.tags}
              key={(item, idx) => `trend_${item.tag}_${idx}`}
            >
              {(item) => (
                <Tree__TrendingTagCoverTile_build
                  item={item}
                  onPress={props.onSelectTag}
                />
              )}
            </Each>
          </View>
        </Scroll>
      )}
    </View>
  );
}

/** Inner content block for local search tab. */
export function Tree__PtiloSearchLocalTabContentState__buildContent(
  props: PtiloSearchLocalTabContentProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  if (props.isEmpty) {
    return (
      <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
        {props.emptyMessage ?? "暂无本地搜索结果"}
      </Text>
    );
  }
  return <View style={{ rowGap: 10 }}>{props.children ?? null}</View>;
}

/** Container view for local search tab content. */
export function Tree__PtiloSearchLocalTabContentState_build(
  props: PtiloSearchLocalTabContentProps,
): JSX.Element {
  return (
    <View
      testID={props.testID ?? "ptilo_search_local_tab_content"}
      style={{ rowGap: 10 }}
    >
      {props.header ?? null}
      <Tree__PtiloSearchLocalTabContentState__buildContent {...props} />
    </View>
  );
}

/** Horizontal strip of matched artists above search results. */
export function Tree__PtiloSearchMatchedArtistsStripState_build(
  props: PtiloSearchMatchedArtistsStripProps,
): JSX.Element | null {
  if (props.artists.length === 0) return null;

  return (
    <Scroll
      horizontal
      testID={props.testID ?? "ptilo_search_matched_artists_strip"}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Each
          items={props.artists}
          key={(artist, idx) => `matched_artist_${artist.id}_${idx}`}
        >
          {(artist) => (
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel={`查看画师 ${artist.name}`}
              onPress={() => props.onSelectArtist(artist)}
            >
              {artist.workCount != null
                ? `${artist.name} (${artist.workCount})`
                : artist.name}
            </Button>
          )}
        </Each>
      </View>
    </Scroll>
  );
}

/** Vertical list of artist search results. */
export function Tree_PtiloSearchArtistResultsSliver_build(
  props: PtiloSearchArtistResultsSliverProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  if (props.artists.length === 0) {
    return (
      <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
        {props.emptyMessage ?? "未找到匹配画师"}
      </Text>
    );
  }

  return (
    <View
      testID={props.testID ?? "ptilo_search_artist_results_sliver"}
      style={{ rowGap: 6 }}
    >
      <Each
        items={props.artists}
        key={(artist, idx) => `artist_res_${artist.id}_${idx}`}
      >
        {(artist) => (
          <View
            role="button"
            accessibilityLabel={artist.name}
            onPress={() => props.onSelectArtist(artist)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: theme().colors.surfaceContainerLow,
              borderWidth: 1,
              borderColor: theme().colors.outlineVariant,
            }}
          >
            <View style={{ rowGap: 2 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
                {artist.name}
              </Text>
              {artist.workCount != null ? (
                <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                  {`${artist.workCount} 件作品`}
                </Text>
              ) : null}
            </View>
            <Text style={{ fontSize: 14, color: theme().colors.onSurfaceVariant }}>›</Text>
          </View>
        )}
      </Each>
    </View>
  );
}

/** Horizontal feed mode switcher strip for Booru search sources. */
export function Tree_PtiloBooruFeedModeStrip_build(
  props: PtiloBooruFeedModeStripProps,
): JSX.Element {
  return (
    <Scroll
      horizontal
      testID={props.testID ?? "ptilo_booru_feed_mode_strip"}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Each
          items={props.modes}
          key={(mode, idx) => `booru_mode_${mode.id}_${idx}`}
        >
          {(mode) => (
            <Button
              variant={props.selectedModeId === mode.id ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={`切换模式：${mode.label}`}
              onPress={() => props.onSelectMode(mode.id)}
            >
              {mode.label}
            </Button>
          )}
        </Each>
      </View>
    </Scroll>
  );
}
