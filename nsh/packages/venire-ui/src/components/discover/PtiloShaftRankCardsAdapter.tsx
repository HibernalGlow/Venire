/**
 * Independent Group C adapters for Shaft ranking cards (`ptilo_shaft_rank_cards.dart`).
 * Reuses generated `../shaft_rank_cards/PtiloShaftRankBadge.gen` directly without
 * modifying any shared card or compat layer.
 */

import { Image, Scroll, Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { PtiloShaftRankBadge } from "../shaft_rank_cards/PtiloShaftRankBadgeReactive";
import { PtiloShaftRankMetricPill } from "./PtiloShaftRankControls";
import { ShaftDiscoverIcon } from "./ShaftDiscoverIcon";
import {
  formatShaftCompactCount,
  shaftArtistAverageBookmarks,
  shaftArtistDisplayName,
  shaftArtistKey,
  shaftHexAlpha,
  shaftSeriesDisplayTitle,
  type PtiloShaftArtistRankEntry,
  type PtiloShaftPreviewWorkEntry,
  type PtiloShaftSeriesRankEntry,
  type PtiloShaftTrendingArtistEntry,
} from "./ptilo_shaft_rank_models";

export interface PtiloShaftTrendingArtistRankCardProps {
  readonly rank: number;
  readonly item: PtiloShaftTrendingArtistEntry;
  readonly scheme: () => VenireDetailScheme;
  readonly onOpenArtist: (artistId: string, artistName: string) => void;
  readonly testID?: string;
}

/**
 * 1:1 port of `PtiloShaftTrendingArtistCard` (`ptilo_shaft_rank_cards.dart#L383-L473`).
 * Fixes audit gaps present in the read-only shared card:
 * - forwards reactive `scheme` to generated `PtiloShaftRankBadge.gen`
 * - calls `onOpenArtist("artist:<userId>", item.name)`
 * - falls back to `ID <userId>` when `item.name` is empty
 * - hides `@account` when `item.account` is empty
 * - includes `trending_up_rounded` icon inside `_MetricPill`
 */
export function PtiloShaftTrendingArtistRankCard(
  props: PtiloShaftTrendingArtistRankCardProps,
) {
  const title = () => shaftArtistDisplayName(props.item.userId, props.item.name);

  return (
    <View
      role="button"
      testID={props.testID ?? `shaft_trending_artist_card_${props.item.userId}`}
      accessibilityLabel={title()}
      onPress={() =>
        props.onOpenArtist(shaftArtistKey(props.item.userId), props.item.name)
      }
      style={{
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 20,
        backgroundColor: props.scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: shaftHexAlpha(props.scheme().outlineVariant, 0.45),
        overflow: "hidden",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 12,
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 0.95 }}
      activeStyle={{ opacity: 0.88 }}
    >
      <View style={{ flexShrink: 0 }}>
        <PtiloShaftRankBadge rank={() => props.rank} scheme={props.scheme} />
      </View>

      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 999,
          overflow: "hidden",
          flexShrink: 0,
          backgroundColor: props.scheme().tertiaryContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <If
          when={props.item.avatarUrl.length > 0}
          else={
            <ShaftDiscoverIcon
              name="person_rounded"
              size={22}
              color={() => props.scheme().onTertiaryContainer}
            />
          }
        >
          <Image
            src={props.item.avatarUrl}
            style={{ width: 44, height: 44, objectFit: "cover" }}
          />
        </If>
      </View>

      <View style={{ flex: 1, minWidth: 0, flexDirection: "column" }}>
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 16,
            lineHeight: 24,
            fontWeight: "800",
            color: props.scheme().onSurface,
            textOverflow: "ellipsis",
          }}
        >
          {title()}
        </Text>
        <If when={props.item.account.length > 0}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 12,
              lineHeight: 16,
              color: props.scheme().onSurfaceVariant,
              textOverflow: "ellipsis",
            }}
          >
            {`@${props.item.account}`}
          </Text>
        </If>
      </View>

      <PtiloShaftRankMetricPill
        icon="trending_up_rounded"
        label={() => `+${formatShaftCompactCount(props.item.followCount)} 关注`}
        highlighted
        scheme={props.scheme}
      />
    </View>
  );
}

export interface PtiloShaftArtistRankCardAdapterProps {
  readonly rank: number;
  readonly item: PtiloShaftArtistRankEntry;
  readonly sortMode: () => "total" | "avg";
  readonly scheme: () => VenireDetailScheme;
  readonly onOpenArtist: (artistId: string, artistName: string) => void;
  readonly onOpenDetail: (art: PtiloShaftPreviewWorkEntry) => void;
  readonly testID?: string;
}

/** 1:1 port of `PtiloShaftArtistRankCard` (`ptilo_shaft_rank_cards.dart#L202-L380`). */
export function PtiloShaftArtistRankCardAdapter(
  props: PtiloShaftArtistRankCardAdapterProps,
) {
  const title = () => shaftArtistDisplayName(props.item.userId, props.item.name);
  const metricLabel = () =>
    props.sortMode() === "avg"
      ? `均赞 ${formatShaftCompactCount(Math.round(shaftArtistAverageBookmarks(props.item)))}`
      : `总收藏 ${formatShaftCompactCount(props.item.totalBookmarks)}`;
  const previews = () => props.item.previewWorks.slice(0, 6);

  return (
    <View
      testID={props.testID ?? `shaft_artist_rank_card_${props.item.userId}`}
      style={{
        padding: 14,
        borderRadius: 22,
        backgroundColor: props.scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: shaftHexAlpha(props.scheme().outlineVariant, 0.45),
        overflow: "hidden",
        flexDirection: "column",
        alignItems: "stretch",
      }}
    >
      <View
        role="button"
        testID={`shaft_artist_rank_header_${props.item.userId}`}
        accessibilityLabel={title()}
        onPress={() =>
          props.onOpenArtist(shaftArtistKey(props.item.userId), props.item.name)
        }
        style={{
          borderRadius: 14,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 10,
          cursor: "pointer",
        }}
        hoverStyle={{ opacity: 0.94 }}
        activeStyle={{ opacity: 0.86 }}
      >
        <View style={{ flexShrink: 0 }}>
          <PtiloShaftRankBadge rank={() => props.rank} scheme={props.scheme} />
        </View>

        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 999,
            overflow: "hidden",
            flexShrink: 0,
            backgroundColor: props.scheme().primaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <If
            when={props.item.avatarUrl.length > 0}
            else={
              <ShaftDiscoverIcon
                name="person_rounded"
                size={22}
                color={() => props.scheme().onPrimaryContainer}
              />
            }
          >
            <Image
              src={props.item.avatarUrl}
              style={{ width: 44, height: 44, objectFit: "cover" }}
            />
          </If>
        </View>

        <View style={{ flex: 1, minWidth: 0, flexDirection: "column" }}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 16,
              lineHeight: 24,
              fontWeight: "800",
              color: props.scheme().onSurface,
              textOverflow: "ellipsis",
            }}
          >
            {title()}
          </Text>
          <If when={props.item.account.length > 0}>
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 12,
                lineHeight: 16,
                color: props.scheme().onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {`@${props.item.account}`}
            </Text>
          </If>
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            columnGap: 6,
            rowGap: 4,
          }}
        >
          <PtiloShaftRankMetricPill
            icon="favorite_rounded"
            label={metricLabel}
            highlighted
            scheme={props.scheme}
          />
          <If when={props.item.workCount > 0}>
            <PtiloShaftRankMetricPill
              icon="photo_library_outlined"
              label={() => `${props.item.workCount} 作`}
              scheme={props.scheme}
            />
          </If>
        </View>
      </View>

      <If when={previews().length > 0}>
        <View style={{ height: 12 }} />
        <Scroll horizontal={true} style={{ height: 128 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
            }}
          >
            <Each of={previews()} key={(art) => art.id}>
              {(art) => (
                <View
                  role="button"
                  testID={`shaft_artist_preview_${art().id}`}
                  accessibilityLabel={art().title || `画师作品预览 ${art().id}`}
                  onPress={() => props.onOpenDetail(art())}
                  style={{
                    width: 109,
                    height: 128,
                    borderRadius: 14,
                    overflow: "hidden",
                    backgroundColor:
                      art().fallbackColor || props.scheme().surfaceContainerHigh,
                    cursor: "pointer",
                    position: "relative",
                  }}
                >
                  <If when={art().thumbnailUrl.length > 0}>
                    <Image
                      src={art().thumbnailUrl}
                      style={{ width: 109, height: 128, objectFit: "cover" }}
                    />
                  </If>
                  <If when={art().bookmarkCount > 0}>
                    <View
                      style={{
                        position: "absolute",
                        right: 6,
                        bottom: 6,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 999,
                        backgroundColor: shaftHexAlpha(
                          props.scheme().surfaceContainerLowest,
                          props.scheme().isDark ? 0.82 : 0.88,
                        ),
                        borderWidth: 1,
                        borderColor: shaftHexAlpha(
                          props.scheme().outlineVariant,
                          0.35,
                        ),
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "PingFang SC",
                          fontSize: 10,
                          lineHeight: 14,
                          fontWeight: "700",
                          color: props.scheme().onSurface,
                        }}
                      >
                        {`♥ ${formatShaftCompactCount(art().bookmarkCount)}`}
                      </Text>
                    </View>
                  </If>
                </View>
              )}
            </Each>
          </View>
        </Scroll>
      </If>
    </View>
  );
}

export interface PtiloShaftSeriesRankCardAdapterProps<
  TWork = PtiloShaftPreviewWorkEntry,
> {
  readonly rank: number;
  readonly item: PtiloShaftSeriesRankEntry<TWork>;
  readonly scheme: () => VenireDetailScheme;
  readonly onOpenArtist: (artistId: string, artistName: string) => void;
  readonly onOpenDetail: (art: TWork) => void;
  readonly testID?: string;
}

/** 1:1 port of `PtiloShaftSeriesRankCard` (`ptilo_shaft_rank_cards.dart#L477-L596`). */
export function PtiloShaftSeriesRankCardAdapter<
  TWork = PtiloShaftPreviewWorkEntry,
>(props: PtiloShaftSeriesRankCardAdapterProps<TWork>) {
  const title = () =>
    shaftSeriesDisplayTitle(props.item.seriesId, props.item.title);
  const isNovel = () => props.item.type === "novel";

  function handleCardPress() {
    if (props.item.coverWork != null) {
      props.onOpenDetail(props.item.coverWork);
    } else if (props.item.userId > 0) {
      props.onOpenArtist(
        shaftArtistKey(props.item.userId),
        props.item.userName,
      );
    }
  }

  return (
    <View
      role="button"
      testID={props.testID ?? `shaft_series_rank_card_${props.item.seriesId}`}
      accessibilityLabel={title()}
      onPress={handleCardPress}
      style={{
        padding: 12,
        borderRadius: 20,
        backgroundColor: props.scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: shaftHexAlpha(props.scheme().outlineVariant, 0.45),
        overflow: "hidden",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 0.95 }}
      activeStyle={{ opacity: 0.88 }}
    >
      <View style={{ flexShrink: 0 }}>
        <PtiloShaftRankBadge rank={() => props.rank} scheme={props.scheme} />
      </View>

      <View
        style={{
          width: 72,
          height: 92,
          borderRadius: 14,
          overflow: "hidden",
          flexShrink: 0,
          backgroundColor: props.scheme().secondaryContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <If
          when={props.item.coverUrl.length > 0}
          else={
            <ShaftDiscoverIcon
              name={
                isNovel()
                  ? "menu_book_rounded"
                  : "collections_bookmark_rounded"
              }
              size={24}
              color={() => props.scheme().onSecondaryContainer}
            />
          }
        >
          <Image
            src={props.item.coverUrl}
            style={{ width: 72, height: 92, objectFit: "cover" }}
          />
        </If>
      </View>

      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 16,
            lineHeight: 24,
            fontWeight: "800",
            color: props.scheme().onSurface,
            textOverflow: "ellipsis",
          }}
        >
          {title()}
        </Text>
        <If when={props.item.userName.length > 0}>
          <View style={{ height: 6 }} />
          <View
            role={props.item.userId > 0 ? "button" : undefined}
            testID={`shaft_series_author_${props.item.seriesId}`}
            onPress={() => {
              if (props.item.userId > 0) {
                props.onOpenArtist(
                  shaftArtistKey(props.item.userId),
                  props.item.userName,
                );
              }
            }}
            style={{
              borderRadius: 8,
              cursor: props.item.userId > 0 ? "pointer" : "default",
            }}
          >
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 12,
                lineHeight: 16,
                fontWeight: "700",
                color: props.scheme().primary,
                textOverflow: "ellipsis",
              }}
            >
              {props.item.userName}
            </Text>
          </View>
        </If>
        <View style={{ height: 8 }} />
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 6,
            rowGap: 4,
          }}
        >
          <PtiloShaftRankMetricPill
            icon="favorite_rounded"
            label={() => formatShaftCompactCount(props.item.totalBookmarks)}
            highlighted
            scheme={props.scheme}
          />
          <PtiloShaftRankMetricPill
            icon="layers_outlined"
            label={() => `${props.item.workCount} 话`}
            scheme={props.scheme}
          />
          <PtiloShaftRankMetricPill
            icon={isNovel() ? "menu_book_rounded" : "auto_stories_outlined"}
            label={() => (isNovel() ? "小说系列" : "漫画系列")}
            scheme={props.scheme}
          />
        </View>
      </View>
    </View>
  );
}
