// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_manga_series_section.dart

import { Image, Scroll, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha } from "./detail_tokens";

export interface ArtistMangaSeriesGroup {
  readonly seriesId?: number | null;
  readonly title: string;
  readonly workCount: number;
  readonly totalPages: number;
  readonly coverUrl?: string;
}

export interface PtiloArtistMangaSeriesSectionProps {
  readonly groups?: readonly ArtistMangaSeriesGroup[];
  readonly showEmptyFallback?: boolean;
  readonly onOpenSeries?: (
    group: ArtistMangaSeriesGroup,
    index: number,
  ) => void;
}

export function PtiloArtistMangaSeriesSection(
  props: PtiloArtistMangaSeriesSectionProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const groups = () => props.groups ?? [];

  if (groups().length === 0) {
    if (props.showEmptyFallback !== true) return null;
    return (
      <View
        accessibilityLabel="暂无漫画系列"
        style={{
          marginHorizontal: 12,
          marginVertical: 8,
          paddingHorizontal: 14,
          paddingVertical: 14,
          borderRadius: 16,
          borderCurve: "continuous",
          backgroundColor: c().surfaceContainerLow,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            fontSize: 13,
            color: c().onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          暂无漫画系列
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        flexDirection: "column",
        gap: 8,
        paddingHorizontal: 12,
        paddingTop: 6,
        paddingBottom: 10,
        minWidth: 0,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          minWidth: 0,
        }}
      >
        <Text
          style={{
            fontSize: 15,
            fontWeight: "800",
            color: c().onSurface,
            flexShrink: 1,
          }}
        >
          漫画系列
        </Text>
        <View
          style={{
            paddingHorizontal: 9,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: c().secondaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: c().onSecondaryContainer,
            }}
          >
            {`${groups().length} 个系列`}
          </Text>
        </View>
      </View>

      <Scroll horizontal scrollbar={false}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {groups().map((group, idx) => (
            <View
              accessibilityLabel={`打开漫画系列：${group.title}，共 ${group.workCount} 话${group.totalPages > 0 ? `，${group.totalPages} 页` : ""}`}
              onPress={() => props.onOpenSeries?.(group, idx)}
              style={{
                width: 262,
                height: 112,
                padding: 10,
                borderRadius: 18,
                borderCurve: "continuous",
                backgroundColor: c().surfaceContainer,
                borderWidth: 1,
                borderColor: detailHexAlpha(c().outlineVariant, 0.25),
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
              }}
            >
              <View
                style={{
                  width: 58,
                  height: 82,
                  borderRadius: 12,
                  borderCurve: "continuous",
                  overflow: "hidden",
                  flexShrink: 0,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: c().secondaryContainer,
                }}
              >
                {group.coverUrl ? (
                  <Image
                    src={group.coverUrl}
                    class="w-full h-full"
                    style={{ objectFit: "cover" }}
                  />
                ) : (
                  <DetailGlyph
                    name="openBook"
                    size={22}
                    color={() => c().onSecondaryContainer}
                  />
                )}
              </View>

              <View
                style={{
                  flex: 1,
                  minWidth: 0,
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "800",
                    lineHeight: 18,
                    color: c().onSurface,
                    numberOfLines: 2,
                    textOverflow: "ellipsis",
                  }}
                >
                  {group.title}
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: 5,
                    minWidth: 0,
                  }}
                >
                  <View
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 999,
                      backgroundColor: c().primaryContainer,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        color: c().onPrimaryContainer,
                      }}
                    >
                      {`共 ${group.workCount} 话`}
                    </Text>
                  </View>
                  {group.totalPages > 0 ? (
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 999,
                        backgroundColor: c().surfaceContainerHigh,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "600",
                          color: c().onSurfaceVariant,
                        }}
                      >
                        {`${group.totalPages}P`}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={{ flexShrink: 0 }}>
                <DetailGlyph
                  name="chevronRight"
                  size={16}
                  color={() => c().onSurfaceVariant}
                />
              </View>
            </View>
          ))}
        </View>
      </Scroll>
    </View>
  );
}

export function Tree_buildPtiloArtistMangaSeriesSlivers(
  props: PtiloArtistMangaSeriesSectionProps,
) {
  return <PtiloArtistMangaSeriesSection {...props} />;
}
