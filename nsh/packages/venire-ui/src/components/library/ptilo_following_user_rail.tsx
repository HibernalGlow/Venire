/**
 * Real NSH TSX port of `ptilo_following_user_rail.dart`.
 * Horizontal artist filter rail and grouped artist social preview card.
 */

import { Image, ScrollView, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface FollowingRailArtist {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl?: string;
  readonly workCount: number;
}

export interface FollowingUserRailProps {
  readonly artists: readonly FollowingRailArtist[];
  readonly totalWorkCount?: number;
  readonly selectedArtistId?: string | null;
  readonly groupByArtist: boolean;
  readonly onToggleGroupByArtist?: () => void;
  readonly onSelectArtist: (artistId: string | null) => void;
}

export interface GroupedArtistPreviewWork {
  readonly id: string;
  readonly title: string;
  readonly thumbnailUrl?: string;
}

export interface GroupedArtistSocialCardProps {
  readonly artist: FollowingRailArtist;
  readonly works: readonly GroupedArtistPreviewWork[];
  readonly subtitle?: string;
  readonly onOpenArtist: (artistId: string) => void;
  readonly onOpenWork: (workId: string) => void;
}

export function Tree_PtiloFollowingUserRail_build(props: FollowingUserRailProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;

  if (props.artists.length === 0) {
    return <View style={{ width: 0, height: 0 }} />;
  }

  const totalCount =
    props.totalWorkCount ??
    props.artists.reduce((sum, artist) => sum + artist.workCount, 0);

  return (
    <View style={{ flexDirection: "column", alignItems: "stretch" }}>
      <View style={{ height: 52, justifyContent: "center" }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 2,
          }}
        >
          <If when={Boolean(props.onToggleGroupByArtist)}>
            <View
              testID="following_rail_group_toggle"
              role="button"
              accessibilityLabel="按画师分组"
              onPress={() => props.onToggleGroupByArtist?.()}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: props.groupByArtist
                  ? colors.secondaryContainer
                  : colors.surfaceContainerHigh,
                borderWidth: 1,
                borderColor: props.groupByArtist ? colors.primary : colors.outlineVariant,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: props.groupByArtist ? "700" : "500",
                  color: props.groupByArtist
                    ? colors.onSecondaryContainer
                    : colors.onSurfaceVariant,
                }}
              >
                按画师分组
              </Text>
            </View>
          </If>

          <View
            testID="following_rail_all_chip"
            role="button"
            accessibilityLabel={`全部 (${totalCount})`}
            onPress={() => props.onSelectArtist(null)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor:
                props.selectedArtistId == null
                  ? colors.primaryContainer
                  : colors.surfaceContainerHigh,
              borderWidth: 1,
              borderColor:
                props.selectedArtistId == null ? colors.primary : colors.outlineVariant,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: props.selectedArtistId == null ? "700" : "500",
                color:
                  props.selectedArtistId == null
                    ? colors.onPrimaryContainer
                    : colors.onSurfaceVariant,
              }}
            >
              {`全部 (${totalCount})`}
            </Text>
          </View>

          <Each of={props.artists} key={(artist) => artist.id}>
            {(artist) => {
              const selected = props.selectedArtistId === artist().id;
              const initial = artist().name.slice(0, 1).toUpperCase() || "?";
              return (
                <View
                  testID={`following_rail_artist_${artist().id}`}
                  role="button"
                  accessibilityLabel={artist().name}
                  onPress={() => props.onSelectArtist(selected ? null : artist().id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingLeft: 4,
                    paddingRight: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: selected
                      ? colors.secondaryContainer
                      : colors.surfaceContainerHigh,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.outlineVariant,
                  }}
                >
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      backgroundColor: colors.surfaceContainerHighest,
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    <If when={Boolean(artist().avatarUrl)}>
                      <Image
                        source={{ uri: artist().avatarUrl ?? "" }}
                        style={{ width: 24, height: 24, borderRadius: 999 }}
                        resizeMode="cover"
                      />
                    </If>
                    <If when={!artist().avatarUrl}>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "700",
                          color: colors.onSurfaceVariant,
                        }}
                      >
                        {initial}
                      </Text>
                    </If>
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: selected ? "700" : "500",
                      color: selected ? colors.onSecondaryContainer : colors.onSurface,
                    }}
                  >
                    {`${artist().name} (${artist().workCount})`}
                  </Text>
                </View>
              );
            }}
          </Each>
        </ScrollView>
      </View>
    </View>
  );
}

export function Tree_PtiloGroupedArtistSocialCard_build(
  props: GroupedArtistSocialCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const initial = props.artist.name.slice(0, 1).toUpperCase() || "?";
  const subtitle = props.subtitle ?? `${props.works.length} 件近期更新`;

  return (
    <Card
      variant="elevated"
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: colors.surfaceContainerLow,
      }}
    >
      <View style={{ flexDirection: "column", alignItems: "stretch", gap: 12 }}>
        <View
          role="button"
          accessibilityLabel={`打开画师 ${props.artist.name}`}
          onPress={() => props.onOpenArtist(props.artist.id)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 999,
              backgroundColor: colors.secondaryContainer,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <If when={Boolean(props.artist.avatarUrl)}>
              <Image
                source={{ uri: props.artist.avatarUrl ?? "" }}
                style={{ width: 38, height: 38, borderRadius: 999 }}
                resizeMode="cover"
              />
            </If>
            <If when={!props.artist.avatarUrl}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: colors.onSecondaryContainer,
                }}
              >
                {initial}
              </Text>
            </If>
          </View>

          <View style={{ flex: 1, flexDirection: "column", alignItems: "flex-start" }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.onSurface }}>
              {props.artist.name}
            </Text>
            <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
              {subtitle}
            </Text>
          </View>

          <Text style={{ fontSize: 18, color: colors.onSurfaceVariant }}>›</Text>
        </View>

        <View style={{ height: 184 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexDirection: "row", gap: 10 }}
          >
            <Each of={props.works} key={(work) => work.id}>
              {(work) => (
                <View
                  role="button"
                  accessibilityLabel={work().title}
                  onPress={() => props.onOpenWork(work().id)}
                  style={{
                    width: 146,
                    height: 184,
                    flexDirection: "column",
                    alignItems: "stretch",
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      flex: 1,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceContainerHighest,
                      overflow: "hidden",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <If when={Boolean(work().thumbnailUrl)}>
                      <Image
                        source={{ uri: work().thumbnailUrl ?? "" }}
                        style={{ width: 146, height: 156 }}
                        resizeMode="cover"
                      />
                    </If>
                    <If when={!work().thumbnailUrl}>
                      <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                        暂无预览
                      </Text>
                    </If>
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: colors.onSurface,
                    }}
                  >
                    {work().title}
                  </Text>
                </View>
              )}
            </Each>
          </ScrollView>
        </View>
      </View>
    </Card>
  );
}
