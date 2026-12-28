// vendor/ptilo/flutter/lib/features/library/ptilo_recommended_artists_widget.dart
import { Each, Scroll, signal, Text, View } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export interface RecommendedArtistItem {
  readonly id: string;
  readonly name: string;
  readonly isFollowed?: boolean;
  readonly workCount?: number;
}

export interface PtiloRecommendedArtistsWidgetProps {
  readonly title?: string;
  readonly artists?: readonly RecommendedArtistItem[];
  readonly collapsed?: boolean;
  readonly onToggleCollapse?: () => void;
  readonly onOpenArtist?: (id: string) => void;
  readonly onToggleFollow?: (id: string) => void;
  readonly onRefresh?: () => void;
}

export function Tree__PtiloRecommendedArtistsWidgetState_build(
  props: PtiloRecommendedArtistsWidgetProps,
) {
  const localCollapsed = signal(Boolean(props.collapsed));
  const isCollapsed = () => props.collapsed ?? localCollapsed();
  const toggle = () => {
    localCollapsed.set(!isCollapsed());
    props.onToggleCollapse?.();
  };

  return (
    <Card variant="filled" radius={20} containerColor="surfaceContainerLow">
      <View
        testID="ptilo-recommended-artists-widget"
        style={{ padding: 12, rowGap: 10 }}
      >
        <Tree__PtiloRecommendedArtistsWidgetState__buildAmbientHeader
          title={props.title}
          count={(props.artists ?? []).length}
          collapsed={isCollapsed()}
          onToggleCollapse={toggle}
          onRefresh={props.onRefresh}
        />
        {!isCollapsed() ? (
          <Tree__PtiloRecommendedArtistsWidgetState__buildBody
            artists={props.artists}
            onOpenArtist={props.onOpenArtist}
            onToggleFollow={props.onToggleFollow}
          />
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__PtiloRecommendedArtistsWidgetState__buildCollapseButton(props: {
  readonly collapsed?: boolean;
  readonly onPress?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <IconButton
      testID="rec-artists-collapse-btn"
      variant="standard"
      size="extraSmall"
      shape="round"
      accessibilityLabel={props.collapsed ? "展开推荐画师" : "收起推荐画师"}
      onPress={props.onPress}
    >
      <VenireGlyph
        name={props.collapsed ? "chevronDown" : "chevronUp"}
        size={15}
        color={() => c().onSurfaceVariant}
      />
    </IconButton>
  );
}

export function Tree__PtiloRecommendedArtistsWidgetState__buildAmbientHeader(props: {
  readonly title?: string;
  readonly count?: number;
  readonly collapsed?: boolean;
  readonly onToggleCollapse?: () => void;
  readonly onRefresh?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
      }}
    >
      <VenireGlyph name="sparkle" size={15} color={() => c().primary} />
      <Text
        style={{
          flex: 1,
          fontSize: 13.5,
          fontWeight: "800",
          color: c().onSurface,
        }}
      >
        {props.title ?? "推荐画师"}
      </Text>
      {props.count !== undefined ? (
        <Badge
          inline
          label={`${props.count}`}
          containerColor="primaryContainer"
          contentColor="onPrimaryContainer"
        />
      ) : null}
      {props.onRefresh ? (
        <IconButton
          testID="rec-artists-refresh-btn"
          variant="standard"
          size="extraSmall"
          shape="round"
          accessibilityLabel="刷新推荐画师"
          onPress={props.onRefresh}
        >
          <VenireGlyph name="refresh" size={14} color={() => c().onSurfaceVariant} />
        </IconButton>
      ) : null}
      <Tree__PtiloRecommendedArtistsWidgetState__buildCollapseButton
        collapsed={props.collapsed}
        onPress={props.onToggleCollapse}
      />
    </View>
  );
}

export function Tree__PtiloRecommendedArtistsWidgetState__buildBody(props: {
  readonly artists?: readonly RecommendedArtistItem[];
  readonly onOpenArtist?: (id: string) => void;
  readonly onToggleFollow?: (id: string) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const artists = () => props.artists ?? [];

  if (artists().length === 0) {
    return (
      <Text
        style={{
          paddingVertical: 10,
          textAlign: "center",
          fontSize: 12,
          color: c().onSurfaceVariant,
        }}
      >
        暂无推荐画师
      </Text>
    );
  }

  return (
    <Tree__PtiloRecommendedArtistsWidgetState__buildFollowedRail
      artists={artists()}
      onOpenArtist={props.onOpenArtist}
      onToggleFollow={props.onToggleFollow}
    />
  );
}

export function Tree__PtiloRecommendedArtistsWidgetState__buildFollowedRail(props: {
  readonly artists: readonly RecommendedArtistItem[];
  readonly onOpenArtist?: (id: string) => void;
  readonly onToggleFollow?: (id: string) => void;
}) {
  return (
    <Scroll horizontal>
      <View style={{ flexDirection: "row", columnGap: 10 }}>
        <Each of={props.artists} key={(a) => `rec-artist-${a.id}`}>
          {(artist) => (
            <Tree__PtiloRecommendedArtistsWidgetState__buildArtistCard
              artist={artist()}
              onOpen={() => props.onOpenArtist?.(artist().id)}
              onToggleFollow={() => props.onToggleFollow?.(artist().id)}
            />
          )}
        </Each>
      </View>
    </Scroll>
  );
}

export function Tree__PtiloRecommendedArtistsWidgetState__buildFollowButton(props: {
  readonly isFollowed?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}) {
  return (
    <Button
      testID={props.testID}
      variant={props.isFollowed ? "outlined" : "tonal"}
      size="extraSmall"
      shape="round"
      label={props.isFollowed ? "已关注" : "关注"}
      onPress={props.onPress}
    />
  );
}

export function Tree__PtiloRecommendedArtistsWidgetState__buildArtistCard(props: {
  readonly artist: RecommendedArtistItem;
  readonly onOpen?: () => void;
  readonly onToggleFollow?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const initial = () => props.artist.name.trim().slice(0, 1).toUpperCase() || "A";

  return (
    <View
      role="button"
      testID={`rec-artist-card-${props.artist.id}`}
      onPress={props.onOpen}
      style={{
        width: 128,
        padding: 10,
        borderRadius: 16,
        backgroundColor: c().surfaceContainer,
        rowGap: 8,
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 999,
          backgroundColor: c().primaryContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            fontSize: 16,
            fontWeight: "800",
            color: c().onPrimaryContainer,
          }}
        >
          {initial()}
        </Text>
      </View>
      <Text
        style={{
          fontSize: 12,
          fontWeight: "700",
          color: c().onSurface,
        }}
      >
        {props.artist.name}
      </Text>
      <Tree__PtiloRecommendedArtistsWidgetState__buildFollowButton
        testID={`rec-artist-follow-${props.artist.id}`}
        isFollowed={props.artist.isFollowed}
        onPress={props.onToggleFollow}
      />
    </View>
  );
}
