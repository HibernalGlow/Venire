// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_novel_series_section.dart

import { Image, Scroll, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha } from "./detail_tokens";

export interface ArtistNovelSeriesGroup {
  readonly title: string;
  readonly chapterCount: number;
  readonly seriesId?: number | null;
}

export interface ArtistNovelItem {
  readonly id: string;
  readonly title: string;
  readonly coverUrl?: string;
  readonly seriesId?: number | null;
  readonly seriesTitle?: string | null;
  readonly tags?: readonly string[];
  readonly totalBookmarks?: number;
  readonly totalViews?: number;
  readonly isBookmarked?: boolean;
  readonly isR18?: boolean;
  readonly isAi?: boolean;
  readonly createDate?: string;
  readonly textLength?: number;
}

export interface PtiloArtistNovelSeriesSectionProps {
  readonly groups?: readonly ArtistNovelSeriesGroup[];
  readonly showEmptyFallback?: boolean;
  readonly onOpenSeries?: (
    group: ArtistNovelSeriesGroup,
    index: number,
  ) => void;
  readonly onMergeDownload?: () => void;
}

export function PtiloArtistNovelSeriesSection(
  props: PtiloArtistNovelSeriesSectionProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const groups = () => props.groups ?? [];

  if (groups().length === 0) {
    if (props.showEmptyFallback !== true) return null;
    return (
      <View
        accessibilityLabel="暂无小说系列"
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
          暂无小说系列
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
        paddingTop: 8,
        paddingBottom: 6,
        minWidth: 0,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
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
          小说系列
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            minWidth: 0,
          }}
        >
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
          {props.onMergeDownload ? (
            <View
              accessibilityLabel="合并下载小说系列"
              onPress={() => props.onMergeDownload?.()}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: c().tertiaryContainer,
              }}
            >
              <DetailGlyph
                name="download"
                size={14}
                color={() => c().onTertiaryContainer}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: c().onTertiaryContainer,
                }}
              >
                {groups().length >= 2 ? "跨系列合并下载" : "合并下载"}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <Scroll horizontal scrollbar={false}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {groups().map((group, idx) => (
            <View
              accessibilityLabel={`打开小说系列：${group.title}，共 ${group.chapterCount} 章`}
              onPress={() => props.onOpenSeries?.(group, idx)}
              style={{
                width: 248,
                padding: 12,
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
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  borderCurve: "continuous",
                  flexShrink: 0,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: c().tertiaryContainer,
                }}
              >
                <DetailGlyph
                  name="book"
                  size={20}
                  color={() => c().onTertiaryContainer}
                />
              </View>
              <View
                style={{
                  flex: 1,
                  minWidth: 0,
                  flexDirection: "column",
                  gap: 5,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "800",
                    color: c().onSurface,
                    numberOfLines: 2,
                    textOverflow: "ellipsis",
                  }}
                >
                  {group.title}
                </Text>
                <View
                  style={{
                    alignSelf: "flex-start",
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
                    {`共 ${group.chapterCount} 章`}
                  </Text>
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

export interface PtiloArtistExpressiveNovelTileProps {
  readonly novel?: ArtistNovelItem;
  readonly onOpenNovel?: (novel: ArtistNovelItem) => void;
  readonly onOpenSeries?: (
    seriesTitle: string,
    seriesId?: number | null,
  ) => void;
}

export function PtiloArtistExpressiveNovelTile(
  props: PtiloArtistExpressiveNovelTileProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const novel = () => props.novel;
  const seriesTitle = () => novel()?.seriesTitle?.trim() ?? "";

  return (
    <View
      accessibilityLabel={`打开小说 ${novel()?.title ?? "未命名小说"}`}
      onPress={() => {
        const n = novel();
        if (n) props.onOpenNovel?.(n);
      }}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 16,
        borderCurve: "continuous",
        backgroundColor: c().surfaceContainer,
        borderWidth: 1,
        borderColor: detailHexAlpha(c().outlineVariant, 0.22),
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minWidth: 0,
      }}
    >
      <View
        style={{
          width: 40,
          height: 52,
          borderRadius: 10,
          borderCurve: "continuous",
          overflow: "hidden",
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: c().surfaceContainerHighest,
        }}
      >
        {novel()?.coverUrl ? (
          <Image
            src={novel()!.coverUrl!}
            class="w-full h-full"
            style={{ objectFit: "cover" }}
          />
        ) : (
          <DetailGlyph
            name="book"
            size={18}
            color={() => c().onSurfaceVariant}
          />
        )}
      </View>

      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: "column",
          gap: 4,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: c().onSurface,
            numberOfLines: 2,
            textOverflow: "ellipsis",
          }}
        >
          {novel()?.title ?? "未命名小说"}
        </Text>
        {seriesTitle().length > 0 ? (
          <View
            accessibilityLabel="查看所属小说系列"
            onPress={() =>
              props.onOpenSeries?.(seriesTitle(), novel()?.seriesId)
            }
            style={{
              alignSelf: "flex-start",
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: c().tertiaryContainer,
            }}
          >
            <DetailGlyph
              name="book"
              size={12}
              color={() => c().onTertiaryContainer}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: c().onTertiaryContainer,
                numberOfLines: 1,
                textOverflow: "ellipsis",
              }}
            >
              {`系列 · 《${seriesTitle()}》`}
            </Text>
          </View>
        ) : null}
        {(novel()?.tags?.length ?? 0) > 0 ? (
          <Text
            style={{
              fontSize: 11,
              color: c().onSurfaceVariant,
              numberOfLines: 1,
              textOverflow: "ellipsis",
            }}
          >
            {(novel()?.tags ?? []).slice(0, 4).join(" · ")}
          </Text>
        ) : null}
      </View>

      <View style={{ flexShrink: 0 }}>
        <DetailGlyph
          name="chevronRight"
          size={16}
          color={() => c().onSurfaceVariant}
        />
      </View>
    </View>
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
