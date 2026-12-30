import { Image, Scroll, Text, View } from "nsh";
import { Button } from "nsh/base";
import type { VenireDetailScheme } from "./detail_tokens";
import {
  LaneBGlyph,
  LaneBMiniPill,
  LaneBSectionHeader,
  LaneBShapedBox,
} from "./DetailLaneBPrimitives";

export interface PtiloArtistMangaWorkItem {
  readonly id: string;
  readonly title: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly previewUrl: string;
  readonly pageCount: number;
  readonly bookmarkCount: number;
  readonly mediaType: "illust" | "manga" | "ugoira" | "novel";
  readonly seriesId?: number | null;
  readonly seriesTitle?: string | null;
}

export interface PtiloArtistMangaSeriesGroup {
  readonly title: string;
  readonly coverUrl: string;
  readonly totalPages: number;
  readonly works: readonly PtiloArtistMangaWorkItem[];
}

/** Exact port of `groupPtiloArtistMangaSeries` (`ptilo_artist_manga_series_section.dart:11-23`). */
export function groupPtiloArtistMangaSeries(
  works: readonly PtiloArtistMangaWorkItem[],
): readonly PtiloArtistMangaSeriesGroup[] {
  const order: string[] = [];
  const buckets = new Map<string, PtiloArtistMangaWorkItem[]>();
  for (const work of works) {
    if (work.mediaType === "novel") continue;
    const title = (work.seriesTitle ?? "").trim();
    if (title.length === 0) continue;
    const existing = buckets.get(title);
    if (existing) {
      existing.push(work);
    } else {
      order.push(title);
      buckets.set(title, [work]);
    }
  }
  return order.map((title) => {
    const list = buckets.get(title)!;
    let coverUrl = "";
    let totalPages = 0;
    for (const w of list) {
      if (coverUrl.length === 0 && w.previewUrl.length > 0) coverUrl = w.previewUrl;
      totalPages += w.pageCount;
    }
    return { title, coverUrl, totalPages, works: list };
  });
}

/**
 * Independent NSH adapter for `buildPtiloArtistMangaSeriesSlivers`
 * (`vendor/ptilo/flutter/lib/features/detail/ptilo_artist_manga_series_section.dart:25-163`).
 */
export function PtiloArtistMangaSeriesSection(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly artistId: () => string;
  readonly authorName: () => string;
  readonly works: () => readonly PtiloArtistMangaWorkItem[];
  readonly disabled?: () => boolean;
  readonly onOpenSeries: (payload: {
    readonly seriesTitle: string;
    readonly artistId: string;
    readonly authorName: string;
    readonly coverUrl: string;
    readonly works: readonly PtiloArtistMangaWorkItem[];
  }) => void;
}) {
  const groups = () => groupPtiloArtistMangaSeries(props.works());

  return (
    <If when={groups().length > 0}>
      <View style={{ flexDirection: "column", alignItems: "stretch" }}>
        <View style={{ paddingTop: 10, paddingLeft: 12, paddingRight: 12, paddingBottom: 6 }}>
          <LaneBSectionHeader
            scheme={props.scheme}
            title={() => "漫画系列"}
            trailing={
              <LaneBMiniPill
                scheme={props.scheme}
                label={() => `${groups().length} 个系列`}
              />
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
            <Each of={groups()} key={(item, idx) => `${item.title}_${idx}`}>
              {(group, index) => (
                <Button
                  testID={`ptilo_artist_manga_series_${index()}`}
                  disabled={Boolean(props.disabled?.())}
                  accessibilityLabel={`打开漫画系列：${group().title}，共 ${group().works.length} 话${group().totalPages > 0 ? `，${group().totalPages} 页` : ""}`}
                  accessibilityState={{ disabled: Boolean(props.disabled?.()) }}
                  onPress={() => {
                    if (props.disabled?.()) return;
                    const g = group();
                    props.onOpenSeries({
                      seriesTitle: g.title,
                      artistId: props.artistId(),
                      authorName: props.authorName(),
                      coverUrl: g.coverUrl,
                      works: g.works,
                    });
                  }}
                  style={{
                    width: 262,
                    height: 112,
                    borderRadius: 16,
                    backgroundColor: props.scheme().surfaceContainer,
                    padding: 10,
                    flexDirection: "row",
                    alignItems: "center",
                    overflow: "hidden",
                    opacity: props.disabled?.() ? 0.56 : 1,
                  }}
                >
                  <If
                    when={group().coverUrl.length > 0}
                    else={
                      <LaneBShapedBox
                        testID={`ptilo_artist_manga_badge_${index()}`}
                        width={44}
                        height={44}
                        color={() => props.scheme().secondaryContainer}
                        fallbackRadius={12}
                      >
                        <LaneBGlyph
                          name={() => "openBook"}
                          size={20}
                          filled={() => true}
                          color={() => props.scheme().onSecondaryContainer}
                        />
                      </LaneBShapedBox>
                    }
                  >
                    <View
                      testID={`ptilo_artist_manga_cover_${index()}`}
                      style={{
                        width: 58,
                        height: 82,
                        borderRadius: 12,
                        backgroundColor: props.scheme().surfaceContainerHighest,
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      <Image
                        src={group().coverUrl}
                        style={{ width: 58, height: 82, objectFit: "cover" }}
                      />
                    </View>
                  </If>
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
                    <View
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        columnGap: 5,
                        rowGap: 4,
                        maxWidth: "100%",
                        flexShrink: 1,
                      }}
                    >
                      <LaneBMiniPill
                        scheme={props.scheme}
                        label={() => `共 ${group().works.length} 话`}
                        highlighted={() => true}
                      />
                      <If when={group().totalPages > 0}>
                        <LaneBMiniPill
                          scheme={props.scheme}
                          label={() => `${group().totalPages} 页`}
                        />
                      </If>
                    </View>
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
