// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_manga_series_section.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface ArtistMangaSeriesGroup {
  readonly title: string;
  readonly workCount: number;
  readonly totalPages: number;
  readonly coverUrl?: string;
}

export interface PtiloArtistMangaSeriesSectionProps {
  readonly groups?: readonly ArtistMangaSeriesGroup[];
  readonly onOpenSeries?: (group: ArtistMangaSeriesGroup, index: number) => void;
}

export function PtiloArtistMangaSeriesSection(
  props: PtiloArtistMangaSeriesSectionProps,
) {
  const theme = useVenireExpressiveTheme();
  const groups = () => props.groups ?? [];

  return (
    <Show when={() => groups().length > 0}>
      <View style={{ flexDirection: "column", gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={() => ({
              fontSize: 15,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            漫画系列
          </Text>
          <Badge
            inline
            label={() => `${groups().length} 个系列`}
            containerColor={theme().scheme.secondaryContainer}
            contentColor={theme().scheme.onSecondaryContainer}
          />
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <Each of={groups} key={(group, idx) => `${idx}:${group.title}`}>
            {(group, idx) => (
              <Card
                variant="filled"
                radius={18}
                containerColor={theme().scheme.surfaceContainer}
              >
                <Pressable
                  onPress={() => props.onOpenSeries?.(group, idx())}
                  style={{
                    width: 262,
                    padding: 10,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <View
                    style={() => ({
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: theme().scheme.secondaryContainer,
                    })}
                  >
                    <DetailGlyph
                      name="openBook"
                      size={20}
                      color={() => theme().scheme.onSecondaryContainer}
                    />
                  </View>
                  <View style={{ flex: 1, flexDirection: "column", gap: 5 }}>
                    <Text
                      style={() => ({
                        fontSize: 13,
                        fontWeight: "800",
                        color: theme().scheme.onSurface,
                      })}
                    >
                      {group.title}
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
                      <Badge
                        inline
                        label={`共 ${group.workCount} 话`}
                        containerColor={theme().scheme.primaryContainer}
                        contentColor={theme().scheme.onPrimaryContainer}
                      />
                      <Show when={() => group.totalPages > 0}>
                        <Badge
                          inline
                          label={`${group.totalPages}P`}
                          containerColor={theme().scheme.surfaceContainerHigh}
                          contentColor={theme().scheme.onSurfaceVariant}
                        />
                      </Show>
                    </View>
                  </View>
                  <DetailGlyph
                    name="chevronRight"
                    size={16}
                    color={() => theme().scheme.onSurfaceVariant}
                  />
                </Pressable>
              </Card>
            )}
          </Each>
        </View>
      </View>
    </Show>
  );
}

export function Tree_buildPtiloArtistMangaSeriesSlivers(
  props: PtiloArtistMangaSeriesSectionProps,
) {
  return <PtiloArtistMangaSeriesSection {...props} />;
}
