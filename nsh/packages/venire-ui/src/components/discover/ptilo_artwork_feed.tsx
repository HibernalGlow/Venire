/**
 * Real NSH TSX port of `ptilo_artwork_feed.dart`.
 * Shared masonry / single-column stream feed builder consuming caller-provided data & callbacks.
 */

import { Text, View, type Child } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  computeAdaptiveColumnCount,
  computePtiloAspectRatioOrNull,
  Tree_PtiloSliverMasonryGrid_build,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "./ptilo_masonry_grid";

export interface PtiloFeedArtworkItem {
  readonly id: string;
  readonly title: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly thumbnailUrl?: string;
  readonly width: number;
  readonly height: number;
  readonly bookmarkCount?: number;
  readonly pageCount?: number;
  readonly tags?: readonly string[];
  readonly isAi?: boolean;
  readonly isR18?: boolean;
  readonly isAnimatedGif?: boolean;
}

export interface PtiloArtworkFeedProps {
  readonly destination: string;
  readonly sourcePrefix: string;
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly cardAspectMode?: PtiloCardAspectMode;
  readonly cardInfoStyle?: PtiloCardInfoStyle;
  readonly viewportWidth?: number;
  readonly densityOffset?: number;
  readonly spacing?: number;
  readonly bookmarkedIds?: readonly string[];
  readonly keptIds?: readonly string[];
  readonly onOpenDetail: (item: PtiloFeedArtworkItem) => void;
  readonly onOpenArtist: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (item: PtiloFeedArtworkItem) => void;
  readonly onQuickDownload?: (item: PtiloFeedArtworkItem) => void;
  readonly renderCard?: (
    item: PtiloFeedArtworkItem,
    ctx: { aspectRatio: number | null; isStream: boolean },
  ) => Child;
  readonly testID?: string;
}

export function Tree_buildPtiloArtworkFeedSliver(props: PtiloArtworkFeedProps) {
  const theme = useVenireExpressiveTheme();
  const spacing = props.spacing ?? 12;
  const isStream = props.layoutMode === "stream";
  const aspectMode: PtiloCardAspectMode =
    props.layoutMode === "grid" ? "square" : (props.cardAspectMode ?? "masonry");

  const openAuthor = (art: PtiloFeedArtworkItem) => {
    if (!art.artistId || art.artistId === "artist:0") {
      props.onOpenDetail(art);
      return;
    }
    props.onOpenArtist(art.artistId, art.artistName);
  };

  if (props.items.length === 0) {
    return (
      <View
        testID={props.testID ?? `artwork_feed_empty_${props.destination}`}
        style={{ paddingVertical: 32, alignItems: "center", justifyContent: "center" }}
      >
        <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
          暂无匹配作品
        </Text>
      </View>
    );
  }

  const renderDefaultCard = (art: PtiloFeedArtworkItem) => {
    const isBookmarked = props.bookmarkedIds?.includes(art.id) ?? false;
    return (
      <Card
        variant="outlined"
        accessibilityLabel={`打开作品 ${art.title}`}
        onPress={() => props.onOpenDetail(art)}
        style={{
          backgroundColor: theme().colors.surfaceContainerLow,
          borderColor: theme().colors.outlineVariant,
          borderRadius: 14,
          padding: 10,
          rowGap: 6,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSurface,
            textOverflow: "ellipsis",
          }}
        >
          {art.title}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
          }}
        >
          <View
            role="button"
            accessibilityLabel={`查看画师 ${art.artistName}`}
            onPress={() => openAuthor(art)}
            style={{ flex: 1, minWidth: 0 }}
          >
            <Text
              style={{
                fontSize: 11.5,
                color: theme().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {art.artistName}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: isBookmarked ? theme().colors.primary : theme().colors.onSurfaceVariant,
            }}
          >
            {isBookmarked ? "已收藏" : `${art.bookmarkCount ?? 0}`}
          </Text>
        </View>
      </Card>
    );
  };

  if (isStream) {
    return (
      <View
        testID={props.testID ?? `artwork_feed_stream_${props.destination}`}
        style={{ flexDirection: "column", rowGap: spacing, width: "100%" }}
      >
        {props.items.map((art) => (
          <View key={`${props.sourcePrefix}:${art.id}`}>
            {props.renderCard
              ? props.renderCard(art, {
                  aspectRatio: computePtiloAspectRatioOrNull(art.width, art.height, aspectMode),
                  isStream: true,
                })
              : renderDefaultCard(art)}
          </View>
        ))}
      </View>
    );
  }

  const colCount = computeAdaptiveColumnCount(
    props.viewportWidth ?? 960,
    props.layoutMode,
    props.densityOffset ?? 0,
  );

  return (
    <Tree_PtiloSliverMasonryGrid_build
      testID={props.testID ?? `artwork_feed_masonry_${props.destination}`}
      items={props.items}
      columnCount={colCount}
      mainAxisSpacing={spacing}
      crossAxisSpacing={spacing}
      keyOf={(art) => `${props.sourcePrefix}:${art.id}`}
      renderItem={(art) =>
        props.renderCard
          ? props.renderCard(art, {
              aspectRatio: computePtiloAspectRatioOrNull(art.width, art.height, aspectMode),
              isStream: false,
            })
          : renderDefaultCard(art)
      }
    />
  );
}
