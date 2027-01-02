/**
 * Real NSH TSX port of `ptilo_discover_shelf_list.dart`.
 * Implements Discover shelves: horizontal shelf list, hottest hero bento, latest pulse strip,
 * monthly curated bento, skeletons, and inline empty/retry cards.
 */

import { Image, Text, View } from "nsh";
import { Button, Card, Shape } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__PtiloOverlayArtworkCardState_build,
  type OverlayArtworkCardData,
} from "./ptilo_feed_cards";

export interface RankPillProps {
  readonly label: string;
  readonly backgroundColor: string;
  readonly foregroundColor: string;
}

export function Tree__RankPill_build(props: RankPillProps) {
  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: props.backgroundColor,
      }}
    >
      <Text style={{ fontSize: 10, fontWeight: "800", color: props.foregroundColor }}>
        {props.label}
      </Text>
    </View>
  );
}

export interface DiscoverArtworkHeroTileProps {
  readonly artwork: OverlayArtworkCardData;
  readonly radius?: number;
  readonly rankLabel?: string;
  readonly badgeBg?: string;
  readonly badgeFg?: string;
  readonly subtitle?: string;
  readonly onPress: () => void;
}

export function Tree__DiscoverArtworkHeroTile_build(
  props: DiscoverArtworkHeroTileProps,
) {
  const theme = useVenireExpressiveTheme();
  const overlayTextColor = () =>
    theme().isDark ? theme().colors.onSurface : theme().colors.inverseOnSurface;
  const a11ySummary = () =>
    [props.rankLabel, props.artwork.title, props.subtitle].filter(Boolean).join("，");
  return (
    <View
      role="button"
      accessibilityLabel={`打开精选作品 ${a11ySummary()}`}
      onPress={props.onPress}
      style={{
        flex: 1,
        minHeight: 92,
        borderRadius: props.radius ?? 20,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerHighest,
      }}
    >
      {props.artwork.thumbnailUrl ? (
        <Image
          source={props.artwork.thumbnailUrl}
          accessibilityLabel={props.artwork.title}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : null}
      {props.rankLabel ? (
        <View style={{ position: "absolute", top: 8, left: 8 }}>
          <Tree__RankPill_build
            label={props.rankLabel}
            backgroundColor={props.badgeBg ?? theme().colors.primary}
            foregroundColor={props.badgeFg ?? theme().colors.onPrimary}
          />
        </View>
      ) : null}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 10,
          paddingVertical: 8,
          rowGap: 2,
        }}
      >
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: theme().colors.scrim,
            opacity: theme().isDark ? 0.62 : 0.56,
          }}
        />
        <Text
          style={{
            fontSize: 12,
            fontWeight: "800",
            color: overlayTextColor(),
            numberOfLines: 1,
            flexShrink: 1,
            minWidth: 0,
            textOverflow: "ellipsis",
          }}
        >
          {props.artwork.title}
        </Text>
        {props.subtitle ? (
          <Text
            style={{
              fontSize: 10,
              fontWeight: "600",
              color: overlayTextColor(),
              opacity: 0.9,
              numberOfLines: 1,
              flexShrink: 1,
              minWidth: 0,
              textOverflow: "ellipsis",
            }}
          >
            {props.subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function Tree__DiscoverHottestSkeleton_build() {
  const theme = useVenireExpressiveTheme();
  const blockBg = () => theme().colors.surfaceContainerHighest;
  return (
    <View style={{ flexDirection: "row", columnGap: 8, minHeight: 200 }}>
      <View style={{ flex: 6, borderRadius: 26, borderCurve: "continuous", backgroundColor: blockBg() }} />
      <View style={{ flex: 4, flexDirection: "column", rowGap: 8 }}>
        <View style={{ flex: 1, borderRadius: 20, borderCurve: "continuous", backgroundColor: blockBg() }} />
        <View style={{ flex: 1, borderRadius: 20, borderCurve: "continuous", backgroundColor: blockBg() }} />
        <View style={{ height: 34, borderRadius: 999, backgroundColor: blockBg() }} />
      </View>
    </View>
  );
}

export function Tree__DiscoverMonthlySkeleton_build() {
  const theme = useVenireExpressiveTheme();
  const blockBg = () => theme().colors.surfaceContainerHighest;
  return (
    <View style={{ flexDirection: "row", columnGap: 8, minHeight: 190 }}>
      <View style={{ flex: 5, borderRadius: 22, borderCurve: "continuous", backgroundColor: blockBg() }} />
      <View style={{ flex: 5, flexDirection: "column", rowGap: 8 }}>
        <View style={{ flex: 1, borderRadius: 18, borderCurve: "continuous", backgroundColor: blockBg() }} />
        <View style={{ flex: 1, borderRadius: 18, borderCurve: "continuous", backgroundColor: blockBg() }} />
      </View>
    </View>
  );
}

export interface DiscoverInlineEmptyBodyProps {
  readonly message: string;
  readonly hint: string;
  readonly onRetry?: () => void;
}

export function Tree__DiscoverInlineEmptyBody_build(
  props: DiscoverInlineEmptyBodyProps,
) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        paddingVertical: 18,
        alignItems: "center",
        justifyContent: "center",
        rowGap: 8,
      }}
    >
      <Shape shape="cookie12Sided" size={40} containerColor="secondaryContainer" />
      <Text style={{ fontSize: 13.5, fontWeight: "800", color: theme().colors.onSurface }}>
        {props.message}
      </Text>
      <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
        {props.hint}
      </Text>
      {props.onRetry ? (
        <Button
          variant="tonal"
          size="extraSmall"
          label="刷新重试"
          accessibilityLabel="刷新并重试加载货架"
          onPress={props.onRetry}
        />
      ) : null}
    </View>
  );
}

export interface DiscoverShelfPlaceholderCardProps {
  readonly title: string;
  readonly emptyMessage: string;
  readonly emptyHint: string;
  readonly onRetry?: () => void;
}

export function Tree__DiscoverShelfPlaceholderCard_build(
  props: DiscoverShelfPlaceholderCardProps,
) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      variant="outlined"
      accessibilityLabel={`${props.title}，${props.emptyMessage}`}
      style={{
        borderRadius: 26,
        borderCurve: "continuous",
        padding: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text
        style={{
          fontSize: 15,
          fontWeight: "900",
          lineHeight: 20,
          color: theme().colors.onSurface,
        }}
      >
        {props.title}
      </Text>
      <Tree__DiscoverInlineEmptyBody_build
        message={props.emptyMessage}
        hint={props.emptyHint}
        onRetry={props.onRetry}
      />
    </Card>
  );
}

export interface DiscoverHorizontalShelfListProps {
  readonly items: readonly OverlayArtworkCardData[];
  readonly bookmarkedIds?: readonly string[];
  readonly onOpenDetail: (item: OverlayArtworkCardData) => void;
  readonly onToggleBookmark?: (item: OverlayArtworkCardData) => void;
  readonly onOpenArtist?: (item: OverlayArtworkCardData) => void;
}

export function Tree__DiscoverHorizontalShelfList_build_buildCard(props: {
  readonly item: OverlayArtworkCardData;
  readonly bookmarked: boolean;
  readonly onOpenDetail: () => void;
  readonly onToggleBookmark: () => void;
  readonly onOpenArtist: () => void;
}) {
  return (
    <View style={{ width: 156, flexShrink: 0 }}>
      <Tree__PtiloOverlayArtworkCardState_build
        artwork={props.item}
        bookmarked={props.bookmarked}
        onOpenDetail={props.onOpenDetail}
        onToggleBookmark={props.onToggleBookmark}
        onOpenArtist={props.onOpenArtist}
      />
    </View>
  );
}

export function Tree__DiscoverHorizontalShelfList_build(
  props: DiscoverHorizontalShelfListProps,
) {
  if (props.items.length === 0) return null;
  return (
    <View style={{ flexDirection: "row", columnGap: 8, overflow: "hidden" }}>
      {props.items.map((item) => (
        <Tree__DiscoverHorizontalShelfList_build_buildCard
          key={item.id}
          item={item}
          bookmarked={props.bookmarkedIds?.includes(item.id) ?? false}
          onOpenDetail={() => props.onOpenDetail(item)}
          onToggleBookmark={() => props.onToggleBookmark?.(item)}
          onOpenArtist={() => props.onOpenArtist?.(item)}
        />
      ))}
    </View>
  );
}

export interface DiscoverShelfBentoProps {
  readonly items: readonly OverlayArtworkCardData[];
  readonly loading?: boolean;
  readonly onOpenDetail: (item: OverlayArtworkCardData) => void;
  readonly onOpenFull?: () => void;
  readonly onRetry?: () => void;
}

export function Tree__DiscoverHottestHeroBento_build(
  props: DiscoverShelfBentoProps,
) {
  const theme = useVenireExpressiveTheme();
  if (props.items.length === 0) {
    if (props.loading) return <Tree__DiscoverHottestSkeleton_build />;
    return (
      <Tree__DiscoverShelfPlaceholderCard_build
        title="当前最热"
        emptyMessage="暂无当前最热作品"
        emptyHint="请检查网络连接或账号状态后重试"
        onRetry={props.onRetry}
      />
    );
  }
  if (props.items.length < 3) {
    return (
      <Tree__DiscoverHorizontalShelfList_build
        items={props.items}
        onOpenDetail={props.onOpenDetail}
      />
    );
  }
  const [hero, second, third] = props.items;
  return (
    <View style={{ flexDirection: "row", columnGap: 10, minHeight: 220 }}>
      <View style={{ flex: 6 }}>
        <Tree__DiscoverArtworkHeroTile_build
          artwork={hero}
          radius={26}
          rankLabel="#1 当前最热"
          badgeBg={theme().colors.primary}
          badgeFg={theme().colors.onPrimary}
          subtitle={hero.artistName}
          onPress={() => props.onOpenDetail(hero)}
        />
      </View>
      <View style={{ flex: 4, flexDirection: "column", rowGap: 8 }}>
        <Tree__DiscoverArtworkHeroTile_build
          artwork={second}
          radius={20}
          rankLabel="#2"
          badgeBg={theme().colors.secondaryContainer}
          badgeFg={theme().colors.onSecondaryContainer}
          onPress={() => props.onOpenDetail(second)}
        />
        <Tree__DiscoverArtworkHeroTile_build
          artwork={third}
          radius={20}
          rankLabel="#3"
          badgeBg={theme().colors.tertiaryContainer}
          badgeFg={theme().colors.onTertiaryContainer}
          onPress={() => props.onOpenDetail(third)}
        />
        {props.onOpenFull ? (
          <Button
            variant="tonal"
            size="extraSmall"
            label={`热榜 ${props.items.length}+`}
            accessibilityLabel={`查看完整当前最热榜单，共 ${props.items.length} 件以上作品`}
            onPress={props.onOpenFull}
          />
        ) : null}
      </View>
    </View>
  );
}

export function Tree__DiscoverLatestPulseStrip_build(
  props: DiscoverShelfBentoProps,
) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", columnGap: 10, alignItems: "stretch" }}>
      <View
        role="button"
        accessibilityLabel={`查看全部最新投稿，当前 ${props.items.length} 件作品`}
        onPress={() => props.onOpenFull?.()}
        style={{
          width: 88,
          justifyContent: "space-between",
          paddingHorizontal: 10,
          paddingVertical: 10,
          borderRadius: 18,
          borderCurve: "continuous",
          backgroundColor: theme().colors.tertiaryContainer,
          rowGap: 8,
        }}
      >
        <Shape shape="softBurst" size={34} containerColor="tertiary" />
        <View style={{ rowGap: 2 }}>
          <Text
            style={{
              fontSize: 26,
              fontWeight: "900",
              color: theme().colors.onTertiaryContainer,
            }}
          >
            {props.items.length}
          </Text>
          <Text
            style={{
              fontSize: 11,
              fontWeight: "800",
              color: theme().colors.onTertiaryContainer,
            }}
          >
            最新投稿 →
          </Text>
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, justifyContent: "center" }}>
        {props.items.length === 0 ? (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            暂无最新作品
          </Text>
        ) : (
          <Tree__DiscoverHorizontalShelfList_build
            items={props.items}
            onOpenDetail={props.onOpenDetail}
          />
        )}
      </View>
    </View>
  );
}

export function Tree__DiscoverMonthlyCuratedBento_build(
  props: DiscoverShelfBentoProps,
) {
  const theme = useVenireExpressiveTheme();
  const actionA11yLabel = () =>
    props.items.length === 0 && !props.loading
      ? "重试加载本月收藏精选"
      : props.items.length === 0 && props.loading
        ? "正在加载本月收藏精选"
        : `查看全部本月收藏精选，当前 ${props.items.length} 件佳作`;
  return (
    <View style={{ flexDirection: "column", rowGap: 12 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
          paddingBottom: 2,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1, minWidth: 0 }}>
          <Shape shape="flower" size={28} containerColor="secondary" />
          <Text
            accessibilityLabel="本月收藏精选"
            style={{
              fontSize: 14.5,
              fontWeight: "900",
              lineHeight: 20,
              color: theme().colors.onSurface,
              numberOfLines: 1,
              flexShrink: 1,
              minWidth: 0,
              textOverflow: "ellipsis",
            }}
          >
            本月收藏精选
          </Text>
        </View>
        {props.onOpenFull || props.onRetry ? (
          <Button
            variant="tonal"
            size="extraSmall"
            label={
              props.items.length === 0 && props.loading
                ? "加载中…"
                : `${props.items.length} 佳作`
            }
            accessibilityLabel={actionA11yLabel()}
            onPress={() => {
              if (props.items.length === 0 && !props.loading) {
                props.onRetry?.();
              } else {
                props.onOpenFull?.();
              }
            }}
          />
        ) : null}
      </View>
      {props.items.length === 0 ? (
        props.loading ? (
          <Tree__DiscoverMonthlySkeleton_build />
        ) : (
          <Tree__DiscoverInlineEmptyBody_build
            message="暂无本月收藏精选"
            hint="刷新后将同步月榜佳作"
            onRetry={props.onRetry}
          />
        )
      ) : props.items.length >= 3 ? (
        <View style={{ flexDirection: "row", columnGap: 8, minHeight: 210 }}>
          <View style={{ flex: 5 }}>
            <Tree__DiscoverArtworkHeroTile_build
              artwork={props.items[0]}
              radius={22}
              rankLabel={`♥ ${props.items[0].bookmarkCount}`}
              badgeBg={theme().colors.secondary}
              badgeFg={theme().colors.onSecondary}
              subtitle={props.items[0].artistName}
              onPress={() => props.onOpenDetail(props.items[0])}
            />
          </View>
          <View style={{ flex: 5, flexDirection: "column", rowGap: 8 }}>
            <Tree__DiscoverArtworkHeroTile_build
              artwork={props.items[1]}
              radius={18}
              rankLabel={`♥ ${props.items[1].bookmarkCount}`}
              onPress={() => props.onOpenDetail(props.items[1])}
            />
            <Tree__DiscoverArtworkHeroTile_build
              artwork={props.items[2]}
              radius={18}
              rankLabel={`♥ ${props.items[2].bookmarkCount}`}
              onPress={() => props.onOpenDetail(props.items[2])}
            />
          </View>
        </View>
      ) : (
        <Tree__DiscoverHorizontalShelfList_build
          items={props.items}
          onOpenDetail={props.onOpenDetail}
        />
      )}
    </View>
  );
}
