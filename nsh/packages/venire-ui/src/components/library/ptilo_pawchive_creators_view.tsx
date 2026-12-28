// vendor/ptilo/flutter/lib/features/library/ptilo_pawchive_creators_view.dart
import { Each, Text, View } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PawchiveCreatorItem {
  readonly id: string;
  readonly name: string;
  readonly service?: string;
  readonly postCount?: number;
}

export interface PtiloPawchiveCreatorsViewProps {
  readonly creators?: readonly PawchiveCreatorItem[];
  readonly loading?: boolean;
  readonly emptyMessage?: string;
  readonly onOpenCreator?: (id: string) => void;
  readonly onRefresh?: () => void;
}

export function Tree__PtiloPawchiveCreatorsViewState_build(
  props: PtiloPawchiveCreatorsViewProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const creators = () => props.creators ?? [];

  return (
    <View
      testID="ptilo-pawchive-creators-view"
      style={{ padding: 14, rowGap: 10 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text
          style={{
            fontSize: 14.5,
            fontWeight: "800",
            color: c().onSurface,
          }}
        >
          {`已关注创作者 (${creators().length})`}
        </Text>
        {props.onRefresh ? (
          <Button
            testID="pawchive-creators-refresh"
            variant="outlined"
            size="extraSmall"
            shape="round"
            label={props.loading ? "加载中…" : "刷新"}
            disabled={Boolean(props.loading)}
            onPress={props.onRefresh}
          />
        ) : null}
      </View>

      {creators().length === 0 ? (
        <Text
          style={{
            paddingVertical: 20,
            textAlign: "center",
            fontSize: 12.5,
            color: c().onSurfaceVariant,
          }}
        >
          {props.emptyMessage ?? "暂无已关注的创作者"}
        </Text>
      ) : (
        <View style={{ rowGap: 8 }}>
          <Each of={creators()} key={(creator) => `creator-${creator.id}`}>
            {(creator) => (
              <Tree__PtiloPawchiveCreatorsViewState__buildCreatorCard
                creator={creator()}
                onPress={() => props.onOpenCreator?.(creator().id)}
              />
            )}
          </Each>
        </View>
      )}
    </View>
  );
}

export interface PawchiveCreatorCardProps {
  readonly creator: PawchiveCreatorItem;
  readonly onPress?: () => void;
}

export function Tree__PtiloPawchiveCreatorsViewState__buildCreatorCard(
  props: PawchiveCreatorCardProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const initial = () => props.creator.name.trim().slice(0, 1).toUpperCase() || "C";

  return (
    <Card variant="filled" radius={16} containerColor="surfaceContainer">
      <View
        role="button"
        testID={`pawchive-creator-${props.creator.id}`}
        onPress={props.onPress}
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 10,
          padding: 12,
        }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 999,
            backgroundColor: c().primaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: "800",
              color: c().onPrimaryContainer,
            }}
          >
            {initial()}
          </Text>
        </View>
        <View style={{ flex: 1, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 13.5,
              fontWeight: "700",
              color: c().onSurface,
            }}
          >
            {props.creator.name}
          </Text>
          {props.creator.service ? (
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              {props.creator.service}
            </Text>
          ) : null}
        </View>
        {props.creator.postCount !== undefined ? (
          <Badge
            inline
            label={`${props.creator.postCount}`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        ) : null}
      </View>
    </Card>
  );
}
