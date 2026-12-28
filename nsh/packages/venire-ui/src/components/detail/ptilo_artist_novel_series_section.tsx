// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_novel_series_section.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface ArtistNovelSeriesGroup {
  readonly title: string;
  readonly chapterCount: number;
  readonly seriesId?: number | null;
}

export interface ArtistNovelItem {
  readonly id: string;
  readonly title: string;
  readonly seriesTitle?: string | null;
  readonly tags?: readonly string[];
}

export interface PtiloArtistNovelSeriesSectionProps {
  readonly groups?: readonly ArtistNovelSeriesGroup[];
  readonly onOpenSeries?: (group: ArtistNovelSeriesGroup, index: number) => void;
  readonly onMergeDownload?: () => void;
}

export function PtiloArtistNovelSeriesSection(
  props: PtiloArtistNovelSeriesSectionProps,
) {
  const theme = useVenireExpressiveTheme();
  const groups = () => props.groups ?? [];

  return (
    <Show when={() => groups().length > 0}>
      <View style={{ flexDirection: "column", gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <Text
            style={() => ({
              fontSize: 15,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            小说系列
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Badge
              inline
              label={() => `${groups().length} 个系列`}
              containerColor={theme().scheme.secondaryContainer}
              contentColor={theme().scheme.onSecondaryContainer}
            />
            <Pressable
              onPress={() => props.onMergeDownload?.()}
              style={() => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: theme().scheme.tertiaryContainer,
              })}
            >
              <DetailGlyph
                name="download"
                size={14}
                color={() => theme().scheme.onTertiaryContainer}
              />
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: "700",
                  color: theme().scheme.onTertiaryContainer,
                })}
              >
                {groups().length >= 2 ? "跨系列合并下载" : "合并下载"}
              </Text>
            </Pressable>
          </View>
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
                    width: 248,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <View
                    style={() => ({
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: theme().scheme.tertiaryContainer,
                    })}
                  >
                    <DetailGlyph
                      name="book"
                      size={20}
                      color={() => theme().scheme.onTertiaryContainer}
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
                    <Badge
                      inline
                      label={`共 ${group.chapterCount} 章`}
                      containerColor={theme().scheme.primaryContainer}
                      contentColor={theme().scheme.onPrimaryContainer}
                    />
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

export interface PtiloArtistExpressiveNovelTileProps {
  readonly novel?: ArtistNovelItem;
  readonly onOpenNovel?: (novel: ArtistNovelItem) => void;
  readonly onOpenSeries?: (seriesTitle: string) => void;
}

export function PtiloArtistExpressiveNovelTile(
  props: PtiloArtistExpressiveNovelTileProps,
) {
  const theme = useVenireExpressiveTheme();
  const novel = () => props.novel;
  const seriesTitle = () => novel()?.seriesTitle?.trim() ?? "";

  return (
    <Card
      variant="filled"
      radius={16}
      containerColor={theme().scheme.surfaceContainer}
    >
      <Pressable
        onPress={() => {
          const n = novel();
          if (n) props.onOpenNovel?.(n);
        }}
        style={{
          paddingHorizontal: 12,
          paddingVertical: 10,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        <View
          style={() => ({
            width: 40,
            height: 52,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHighest,
          })}
        >
          <DetailGlyph
            name="book"
            size={18}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </View>
        <View style={{ flex: 1, flexDirection: "column", gap: 4 }}>
          <Text
            style={() => ({
              fontSize: 14,
              fontWeight: "700",
              color: theme().scheme.onSurface,
            })}
          >
            {novel()?.title ?? "未命名小说"}
          </Text>
          <Show when={() => seriesTitle().length > 0}>
            <Pressable
              onPress={() => props.onOpenSeries?.(seriesTitle())}
              style={() => ({
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: theme().scheme.tertiaryContainer,
              })}
            >
              <DetailGlyph
                name="book"
                size={12}
                color={() => theme().scheme.onTertiaryContainer}
              />
              <Text
                style={() => ({
                  fontSize: 11,
                  fontWeight: "700",
                  color: theme().scheme.onTertiaryContainer,
                })}
              >
                {`系列 · 《${seriesTitle()}》`}
              </Text>
            </Pressable>
          </Show>
          <Show when={() => (novel()?.tags?.length ?? 0) > 0}>
            <Text
              style={() => ({
                fontSize: 11,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {(novel()?.tags ?? []).slice(0, 4).join(" · ")}
            </Text>
          </Show>
        </View>
        <DetailGlyph
          name="chevronRight"
          size={16}
          color={() => theme().scheme.onSurfaceVariant}
        />
      </Pressable>
    </Card>
  );
}

export function Tree_buildPtiloArtistNovelSeriesSlivers(
  props: PtiloArtistNovelSeriesSectionProps,
) {
  return <PtiloArtistNovelSeriesSection {...props} />;
}

export function Tree_PtiloArtistExpressiveNovelTile_build(
  props: PtiloArtistExpressiveNovelTileProps,
) {
  return <PtiloArtistExpressiveNovelTile {...props} />;
}
