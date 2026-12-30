import { Image, Scroll, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  type VenireDetailScheme,
  detailHexAlpha,
} from "./detail_tokens";
import {
  LaneBGlyph,
  LaneBMiniPill,
  LaneBSectionHeader,
  LaneBShapedBox,
} from "./DetailLaneBPrimitives";

export interface PtiloArtistNovelItem {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly previewUrl: string;
  readonly seriesId?: number | null;
  readonly seriesTitle?: string | null;
  readonly tags: readonly string[];
}

export interface PtiloArtistNovelSeriesGroup {
  readonly title: string;
  readonly seriesId: number | null;
  readonly chapters: readonly PtiloArtistNovelItem[];
}

export interface PtiloNovelMergeRequest {
  readonly seriesIds: readonly number[];
  readonly initialMode: "merge" | "mergePerSeries";
  readonly items: readonly {
    readonly id: string;
    readonly title: string;
    readonly authorName: string;
    readonly seriesId: number | null;
    readonly seriesTitle: string;
  }[];
}

/** Exact port of `groupPtiloArtistNovelSeries` (`ptilo_artist_novel_series_section.dart:12-25`). */
export function groupPtiloArtistNovelSeries(
  novels: readonly PtiloArtistNovelItem[],
): readonly PtiloArtistNovelSeriesGroup[] {
  const order: string[] = [];
  const buckets = new Map<string, PtiloArtistNovelItem[]>();
  for (const novel of novels) {
    const title = (novel.seriesTitle ?? "").trim();
    if (title.length === 0) continue;
    const sid = novel.seriesId ?? null;
    const key = sid != null ? `id:${sid}` : `title:${title}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.push(novel);
    } else {
      order.push(key);
      buckets.set(key, [novel]);
    }
  }
  return order.map((key) => {
    const chapters = buckets.get(key)!;
    return {
      title: chapters[0]!.seriesTitle!.trim(),
      seriesId: chapters[0]!.seriesId ?? null,
      chapters,
    };
  });
}

/** Exact port of seriesId resolution (`ptilo_artist_novel_series_section.dart:38-39`). */
export function resolveNovelSeriesId(
  chapters: readonly PtiloArtistNovelItem[],
  explicitSeriesId?: number | null,
): number | null {
  if (explicitSeriesId != null) return explicitSeriesId;
  const ids = new Set<number>();
  for (const ch of chapters) {
    if (ch.seriesId != null) ids.add(ch.seriesId);
  }
  return ids.size === 1 ? [...ids][0]! : null;
}

/** First non-empty preview URL (`ptilo_artist_novel_series_section.dart:35-37`). */
export function resolveNovelSeriesCoverUrl(
  chapters: readonly PtiloArtistNovelItem[],
): string {
  for (const ch of chapters) {
    if (ch.previewUrl.length > 0) return ch.previewUrl;
  }
  return "";
}

/** Unique positive `seriesId > 0` across all groups (`ptilo_artist_novel_series_section.dart:72-76`). */
export function collectAllValidNovelSeriesIds(
  groups: readonly PtiloArtistNovelSeriesGroup[],
): readonly number[] {
  const seen = new Set<number>();
  for (const g of groups) {
    for (const ch of g.chapters) {
      if (ch.seriesId != null && ch.seriesId > 0) seen.add(ch.seriesId);
    }
  }
  return [...seen];
}

/** Exact port of same-series filter (`ptilo_artist_novel_series_section.dart:273-289`). */
export function filterSameNovelSeries(
  allNovels: readonly PtiloArtistNovelItem[],
  novel: PtiloArtistNovelItem,
): readonly PtiloArtistNovelItem[] {
  const seriesTitle = (novel.seriesTitle ?? "").trim();
  const same = allNovels.filter((item) =>
    novel.seriesId != null
      ? novel.seriesId === item.seriesId
      : (item.seriesTitle ?? "").trim() === seriesTitle,
  );
  return same.length > 0 ? same : [novel];
}

/** Exact port of `novel.tags.take(4).join(' · ')` (`ptilo_artist_novel_series_section.dart:322`). */
export function formatNovelTileTags(tags: readonly string[]): string {
  if (tags.length === 0) return "";
  return tags.slice(0, 4).join(" · ");
}

/**
 * Independent NSH adapter for `buildPtiloArtistNovelSeriesSlivers`
 * (`vendor/ptilo/flutter/lib/features/detail/ptilo_artist_novel_series_section.dart:61-195`).
 */
export function PtiloArtistNovelSeriesSection(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly artistId: () => string;
  readonly authorName: () => string;
  readonly novels: () => readonly PtiloArtistNovelItem[];
  readonly mergeDisabled?: () => boolean;
  readonly onOpenSeries: (payload: {
    readonly artistId: string;
    readonly authorName: string;
    readonly seriesTitle: string;
    readonly seriesId: number | null;
    readonly coverUrl: string;
    readonly chapters: readonly PtiloArtistNovelItem[];
  }) => void;
  readonly onMergeDownload: (request: PtiloNovelMergeRequest) => void;
}) {
  const groups = () => groupPtiloArtistNovelSeries(props.novels());
  const isMulti = () => groups().length >= 2;

  return (
    <If when={groups().length > 0}>
      <View style={{ flexDirection: "column", alignItems: "stretch" }}>
        <View style={{ paddingTop: 12, paddingLeft: 12, paddingRight: 12, paddingBottom: 6 }}>
          <LaneBSectionHeader
            scheme={props.scheme}
            title={() => "小说系列"}
            trailing={
              <>
                <LaneBMiniPill
                  scheme={props.scheme}
                  label={() => `${groups().length} 个系列`}
                />
                <Button
                  testID="ptilo_artist_cross_series_download_btn"
                  disabled={Boolean(props.mergeDisabled?.())}
                  accessibilityLabel={isMulti() ? "跨系列合并下载" : "合并下载"}
                  accessibilityState={{ disabled: Boolean(props.mergeDisabled?.()) }}
                  onPress={() => {
                    if (props.mergeDisabled?.()) return;
                    const currentGroups = groups();
                    const author = props.authorName();
                    props.onMergeDownload({
                      seriesIds: collectAllValidNovelSeriesIds(currentGroups),
                      initialMode: currentGroups.length >= 2 ? "mergePerSeries" : "merge",
                      items: currentGroups.flatMap((group) =>
                        group.chapters.map((ch) => ({
                          id: ch.id,
                          title: ch.title,
                          authorName: ch.artistName.length > 0 ? ch.artistName : author,
                          seriesId: ch.seriesId ?? null,
                          seriesTitle: group.title,
                        })),
                      ),
                    });
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 5,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: props.scheme().secondaryContainer,
                    opacity: props.mergeDisabled?.() ? 0.56 : 1,
                    flexShrink: 0,
                  }}
                >
                  <LaneBGlyph
                    name={() => "download"}
                    size={15}
                    color={() => props.scheme().onSecondaryContainer}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      lineHeight: 16,
                      fontWeight: "600",
                      color: props.scheme().onSecondaryContainer,
                      flexShrink: 1,
                    }}
                  >
                    {isMulti() ? "跨系列合并下载" : "合并下载"}
                  </Text>
                </Button>
              </>
            }
          />
        </View>
        <View style={{ paddingLeft: 12, paddingRight: 12, paddingBottom: 10 }}>
          <Scroll
            horizontal={true}
            scrollbar={false}
            style={{ height: 112 }}
            contentStyle={{ flexDirection: "row", columnGap: 10, alignItems: "stretch" }}
          >
            <Each
              of={groups()}
              key={(item, idx) => `${item.seriesId ?? item.title}_${idx}`}
            >
              {(group, index) => (
                <Button
                  testID={`ptilo_artist_novel_series_${index()}`}
                  accessibilityLabel={`打开小说系列：${group().title}，共 ${group().chapters.length} 章`}
                  onPress={() => {
                    const g = group();
                    props.onOpenSeries({
                      artistId: props.artistId(),
                      authorName: props.authorName(),
                      seriesTitle: g.title,
                      seriesId: resolveNovelSeriesId(g.chapters),
                      coverUrl: resolveNovelSeriesCoverUrl(g.chapters),
                      chapters: g.chapters,
                    });
                  }}
                  style={{
                    width: 248,
                    height: 112,
                    borderRadius: 16,
                    backgroundColor: props.scheme().surfaceContainer,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    overflow: "hidden",
                  }}
                >
                  <LaneBShapedBox
                    width={42}
                    height={42}
                    color={() => props.scheme().tertiaryContainer}
                    fallbackRadius={12}
                  >
                    <LaneBGlyph
                      name={() => "book"}
                      size={20}
                      filled={() => true}
                      color={() => props.scheme().onTertiaryContainer}
                    />
                  </LaneBShapedBox>
                  <View style={{ width: 10, flexShrink: 0 }} />
                  <View
                    style={{
                      flex: 1,
                      minWidth: 0,
                      flexDirection: "column",
                      alignItems: "flex-start",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        textOverflow: "ellipsis",
                        fontSize: 14,
                        lineHeight: 20,
                        fontWeight: "800",
                        color: props.scheme().onSurface,
                        maxWidth: "100%",
                        flexShrink: 1,
                      }}
                    >
                      {group().title}
                    </Text>
                    <View style={{ height: 6 }} />
                    <LaneBMiniPill
                      scheme={props.scheme}
                      label={() => `共 ${group().chapters.length} 章`}
                      highlighted={() => true}
                    />
                  </View>
                  <LaneBGlyph
                    name={() => "chevronForward"}
                    size={18}
                    color={() => props.scheme().onSurfaceVariant}
                  />
                </Button>
              )}
            </Each>
          </Scroll>
        </View>
      </View>
    </If>
  );
}

/**
 * Independent NSH adapter for `PtiloArtistExpressiveNovelTile`
 * (`vendor/ptilo/flutter/lib/features/detail/ptilo_artist_novel_series_section.dart:198-341`).
 *
 * Uses sibling buttons for the novel title and series pill so pressing the
 * series pill triggers ONLY `onOpenSeries` without bubbling to `onOpenNovel`.
 */
export function PtiloArtistExpressiveNovelTile(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly artistId: () => string;
  readonly authorName: () => string;
  readonly novel: () => PtiloArtistNovelItem;
  readonly allNovels: () => readonly PtiloArtistNovelItem[];
  readonly onOpenNovel: (novel: PtiloArtistNovelItem) => void;
  readonly onOpenSeries: (payload: {
    readonly artistId: string;
    readonly authorName: string;
    readonly seriesTitle: string;
    readonly seriesId: number | null;
    readonly coverUrl: string;
    readonly chapters: readonly PtiloArtistNovelItem[];
  }) => void;
}) {
  const seriesTitle = () => (props.novel().seriesTitle ?? "").trim();
  const tagsText = () => formatNovelTileTags(props.novel().tags);

  return (
    <View
      style={{
        borderRadius: 16,
        backgroundColor: props.scheme().surfaceContainer,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: 40,
          height: 52,
          borderRadius: 12,
          backgroundColor: props.scheme().surfaceContainerHighest,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <If
          when={props.novel().previewUrl.length > 0}
          else={
            <LaneBGlyph
              name={() => "openBook"}
              size={18}
              color={() => props.scheme().onSurfaceVariant}
            />
          }
        >
          <Image
            src={props.novel().previewUrl}
            style={{ width: 40, height: 52, objectFit: "cover" }}
          />
        </If>
      </View>
      <View style={{ width: 12, flexShrink: 0 }} />
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        <Button
          testID={`ptilo_artist_novel_${props.novel().id}`}
          accessibilityLabel={`打开小说：${props.novel().title}`}
          onPress={() => props.onOpenNovel(props.novel())}
          style={{
            alignSelf: "stretch",
            flexDirection: "row",
            alignItems: "center",
            minWidth: 0,
          }}
        >
          <Text
            style={{
              textOverflow: "ellipsis",
              fontSize: 14,
              lineHeight: 20,
              fontWeight: "700",
              color: props.scheme().onSurface,
              flex: 1,
              minWidth: 0,
              flexShrink: 1,
            }}
          >
            {props.novel().title}
          </Text>
        </Button>
        <If when={seriesTitle().length > 0}>
          <View style={{ height: 5 }} />
          <Button
            testID={`ptilo_artist_novel_series_pill_${props.novel().id}`}
            accessibilityLabel={`打开所属系列：${seriesTitle()}`}
            onPress={() => {
              const item = props.novel();
              const title = (item.seriesTitle ?? "").trim();
              const chapters = filterSameNovelSeries(props.allNovels(), item);
              props.onOpenSeries({
                artistId: props.artistId(),
                authorName: props.authorName(),
                seriesTitle: title,
                seriesId: resolveNovelSeriesId(chapters, item.seriesId ?? null),
                coverUrl: resolveNovelSeriesCoverUrl(chapters),
                chapters,
              });
            }}
            style={{
              paddingHorizontal: 9,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: detailHexAlpha(props.scheme().tertiaryContainer, 0.8),
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
              maxWidth: "100%",
              flexShrink: 1,
            }}
          >
            <LaneBGlyph
              name={() => "book"}
              size={12}
              filled={() => true}
              color={() => props.scheme().onTertiaryContainer}
            />
            <Text
              style={{
                textOverflow: "ellipsis",
                fontSize: 11,
                lineHeight: 16,
                fontWeight: "700",
                color: props.scheme().onTertiaryContainer,
                flexShrink: 1,
                minWidth: 0,
              }}
            >
              {`系列 · 《${seriesTitle()}》`}
            </Text>
          </Button>
        </If>
        <If when={tagsText().length > 0}>
          <View style={{ height: 4 }} />
          <Text
            style={{
              textOverflow: "ellipsis",
              fontSize: 11,
              lineHeight: 16,
              color: props.scheme().onSurfaceVariant,
              maxWidth: "100%",
              flexShrink: 1,
            }}
          >
            {tagsText()}
          </Text>
        </If>
      </View>
      <View style={{ width: 8, flexShrink: 0 }} />
      <LaneBGlyph
        name={() => "chevronForward"}
        size={18}
        color={() => props.scheme().onSurfaceVariant}
      />
    </View>
  );
}
