// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_cards.dart
import { Scroll, Text, View, type VNode } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloShaftArtistRankItem {
  readonly userId: string;
  readonly name: string;
  readonly rank: number;
  readonly workCount?: number;
  readonly metricLabel?: string;
}

export interface PtiloShaftSeriesRankItem {
  readonly seriesId: string;
  readonly title: string;
  readonly rank: number;
  readonly kind?: "novel" | "manga";
  readonly workCount?: number;
}

export function Tree__MetricPill_build(
  props: { readonly label?: string } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Badge
      inline
      label={props.label ?? "--"}
      accessibilityLabel={props.label ?? "指标"}
      containerColor={scheme().surfaceContainerHigh}
      contentColor={scheme().onSurfaceVariant}
    />
  );
}

export function Tree_PtiloShaftRankBadge_build(
  props: { readonly rank?: number } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const rank = props.rank ?? 1;
  return (
    <Badge
      inline
      label={`#${rank}`}
      accessibilityLabel={`Shaft 排名第 ${rank}`}
      containerColor={rank <= 3 ? scheme().primaryContainer : scheme().secondaryContainer}
      contentColor={rank <= 3 ? scheme().onPrimaryContainer : scheme().onSecondaryContainer}
    />
  );
}

export function Tree_PtiloShaftArtistRankCard_build(
  props: { readonly item?: PtiloShaftArtistRankItem; readonly onOpen?: (item: PtiloShaftArtistRankItem) => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const item = props.item;
  if (!item) {
    return (
      <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="空画师榜单卡片" style={{ padding: 12 }}>
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>暂无数据</Text>
      </Card>
    );
  }
  return (
    <Card
      testID={`shaft_artist_rank_${item.userId}`}
      variant="outlined"
      shape="large"
      containerColor={scheme().surfaceContainerLow}
      accessibilityLabel={`画师 #${item.rank} ${item.name}`}
      style={{ padding: 12, rowGap: 6 }}
    >
      <View role="button" accessibilityLabel={`打开画师 ${item.name}`} onPress={() => props.onOpen?.(item)} style={{ rowGap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <Tree_PtiloShaftRankBadge_build rank={item.rank} />
          <Tree__MetricPill_build label={item.metricLabel ?? `${item.workCount ?? 0} 作`} />
        </View>
        <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>{item.name}</Text>
        <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>{`ID ${item.userId}`}</Text>
      </View>
    </Card>
  );
}

export function Tree_PtiloShaftTrendingArtistCard_build(
  props: { readonly item?: PtiloShaftArtistRankItem; readonly onOpen?: (item: PtiloShaftArtistRankItem) => void } = {},
): VNode {
  return <Tree_PtiloShaftArtistRankCard_build {...props} />;
}

export function Tree_PtiloShaftSeriesRankCard_build(
  props: { readonly item?: PtiloShaftSeriesRankItem; readonly onOpen?: (item: PtiloShaftSeriesRankItem) => void } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const item = props.item;
  if (!item) {
    return (
      <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="空系列榜单卡片" style={{ padding: 12 }}>
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>暂无数据</Text>
      </Card>
    );
  }
  const kindLabel = item.kind === "novel" ? "小说系列" : "漫画系列";
  return (
    <Card
      testID={`shaft_series_rank_${item.seriesId}`}
      variant="outlined"
      shape="large"
      containerColor={scheme().surfaceContainerLow}
      accessibilityLabel={`${kindLabel} #${item.rank} ${item.title}`}
      style={{ padding: 12, rowGap: 6 }}
    >
      <View role="button" accessibilityLabel={`打开系列 ${item.title}`} onPress={() => props.onOpen?.(item)} style={{ rowGap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <Tree_PtiloShaftRankBadge_build rank={item.rank} />
          <Tree__MetricPill_build label={`${item.workCount ?? 0} 话`} />
        </View>
        <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>{item.title}</Text>
        <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>{`${kindLabel} · 系列 #${item.seriesId}`}</Text>
      </View>
    </Card>
  );
}

export function Tree_PtiloDiscoverShaftRanksBento_build(
  props: {
    readonly artists?: readonly PtiloShaftArtistRankItem[];
    readonly series?: readonly PtiloShaftSeriesRankItem[];
    readonly onOpenArtist?: (item: PtiloShaftArtistRankItem) => void;
    readonly onOpenSeries?: (item: PtiloShaftSeriesRankItem) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const artists = props.artists ?? [];
  const series = props.series ?? [];
  return (
    <Scroll style={{ width: "100%" }}>
      <View testID="shaft_ranks_bento" style={{ rowGap: 10, paddingBottom: 12 }}>
        <Text style={{ fontSize: 15.5, fontWeight: "800", color: scheme().onSurface }}>
          Shaft 精选榜单 · 画师 / 系列 / 专题
        </Text>
        <View style={{ rowGap: 8 }}>
          {artists.map((item) => <Tree_PtiloShaftArtistRankCard_build item={item} onOpen={props.onOpenArtist} />)}
          {series.map((item) => <Tree_PtiloShaftSeriesRankCard_build item={item} onOpen={props.onOpenSeries} />)}
        </View>
      </View>
    </Scroll>
  );
}
