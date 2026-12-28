// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_recommended_artists_store.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloRecommendedCreatorItem {
  readonly userId: string;
  readonly name: string;
  readonly worksCount?: number;
  readonly sampleTitles?: readonly string[];
  readonly followed?: boolean;
}

export interface PtiloRecommendedArtistsPanelProps {
  readonly creators?: readonly PtiloRecommendedCreatorItem[];
  readonly loading?: boolean;
  readonly onOpenCreator?: (creator: PtiloRecommendedCreatorItem) => void;
  readonly onToggleFollow?: (creator: PtiloRecommendedCreatorItem) => void;
  readonly onRefresh?: () => void;
  readonly onClose?: () => void;
}

export function Tree__RecommendedArtistsSkeletonList_build(): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const rows = [0, 1, 2];
  return (
    <View style={{ rowGap: 8 }}>
      <Each items={rows} key={(idx) => `skel-${idx}`}>
        {(idx) => (
          <Card
            testID={`rec_artist_skeleton_${idx}`}
            variant="filled"
            shape="large"
            containerColor="surfaceContainerHigh"
            accessibilityLabel="正在加载推荐画师"
            style={{ padding: 14, rowGap: 6 }}
          >
            <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>正在发现相似创作者…</Text>
          </Card>
        )}
      </Each>
    </View>
  );
}

export function Tree_PtiloArtistRecommendationsPanel__buildCreatorCard(
  props: {
    readonly creator?: PtiloRecommendedCreatorItem;
    readonly onOpen?: (creator: PtiloRecommendedCreatorItem) => void;
    readonly onToggleFollow?: (creator: PtiloRecommendedCreatorItem) => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const creator = props.creator;
  if (!creator) {
    return (
      <Card variant="outlined" shape="large" containerColor="surfaceContainerLow" accessibilityLabel="空创作者卡片" style={{ padding: 12 }}>
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>暂无创作者数据</Text>
      </Card>
    );
  }
  const subtitle = creator.worksCount && creator.worksCount > 0
    ? `UID ${creator.userId} · ${creator.worksCount} 件代表作`
    : `UID ${creator.userId}`;
  return (
    <Card
      testID={`rec_artist_card_${creator.userId}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`推荐画师 ${creator.name}`}
      style={{ padding: 14, rowGap: 8 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}>
        <View
          role="button"
          accessibilityLabel={`打开画师 ${creator.name} 主页`}
          onPress={() => props.onOpen?.(creator)}
          style={{ flex: 1, minWidth: 0, rowGap: 2 }}
        >
          <Text style={{ fontSize: 14.5, fontWeight: "700", color: scheme().onSurface }}>{creator.name}</Text>
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>{subtitle}</Text>
        </View>
        <Button
          variant={creator.followed ? "outlined" : "tonal"}
          size="extraSmall"
          label={creator.followed ? "已关注" : "关注"}
          accessibilityLabel={creator.followed ? `取消关注 ${creator.name}` : `关注 ${creator.name}`}
          onPress={() => props.onToggleFollow?.(creator)}
        />
      </View>
      {creator.sampleTitles && creator.sampleTitles.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each items={creator.sampleTitles.slice(0, 3)} key={(t, idx) => `${creator.userId}-${idx}-${t}`}>
            {(title) => (
              <Badge inline label={title} accessibilityLabel={`代表作 ${title}`} containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant" />
            )}
          </Each>
        </View>
      ) : null}
    </Card>
  );
}

export function Tree_PtiloArtistRecommendationsPanel__buildBody(
  props: PtiloRecommendedArtistsPanelProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const creators = props.creators ?? [];
  if (props.loading && creators.length === 0) {
    return <Tree__RecommendedArtistsSkeletonList_build />;
  }
  if (creators.length === 0) {
    return (
      <Card variant="outlined" shape="large" containerColor="surfaceContainerLow" accessibilityLabel="暂无推荐画师" style={{ padding: 20, alignItems: "center" }}>
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>暂无推荐创作者，稍后再试。</Text>
      </Card>
    );
  }
  return (
    <View style={{ rowGap: 10 }}>
      <Each items={creators} key={(c) => c.userId}>
        {(creator) => (
          <Tree_PtiloArtistRecommendationsPanel__buildCreatorCard
            creator={creator}
            onOpen={props.onOpenCreator}
            onToggleFollow={props.onToggleFollow}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree_PtiloArtistRecommendationsPanel_build(
  props: PtiloRecommendedArtistsPanelProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const creators = props.creators ?? [];
  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View testID="ptilo_recommended_artists_panel" style={{ padding: 14, rowGap: 10, paddingBottom: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text style={{ fontSize: 16.5, fontWeight: "800", color: scheme().onSurface }}>为你发现风格相近的新画师</Text>
            <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
              {`${creators.length} 位推荐创作者 · 点击头像或代表作直达`}
            </Text>
          </View>
          <View style={{ flexDirection: "row", columnGap: 6 }}>
            {props.onRefresh ? (
              <Button variant="tonal" size="extraSmall" label="换一批" accessibilityLabel="刷新推荐画师" disabled={props.loading} onPress={props.onRefresh} />
            ) : null}
            {props.onClose ? (
              <Button variant="text" size="extraSmall" label="关闭" accessibilityLabel="关闭推荐画师面板" onPress={props.onClose} />
            ) : null}
          </View>
        </View>
        <Tree_PtiloArtistRecommendationsPanel__buildBody {...props} />
      </View>
    </Scroll>
  );
}

export function Tree_showPtiloArtistRecommendations(
  props: PtiloRecommendedArtistsPanelProps = {},
): VNode {
  return <Tree_PtiloArtistRecommendationsPanel_build {...props} />;
}
