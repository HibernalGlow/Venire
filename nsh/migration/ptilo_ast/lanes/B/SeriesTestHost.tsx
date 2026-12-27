import { colorScheme, keymap, mount, setColorScheme, signal, Text, View } from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  PtiloArtistExpressiveNovelTile,
  PtiloArtistNovelSeriesSection,
  type PtiloArtistNovelItem,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter";
import {
  PtiloArtistMangaSeriesSection,
  type PtiloArtistMangaWorkItem,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter";

const NOVELS: PtiloArtistNovelItem[] = [
  {
    id: "novel:1001",
    title: "第一章 黄昏",
    artistName: "灯塔作者",
    previewUrl: "",
    seriesId: 10,
    seriesTitle: "防波堤物语",
    tags: ["日常", "短篇", "灯塔", "海边", "多余标签"],
  },
  {
    id: "novel:1002",
    title: "第二章 潮汐",
    artistName: "",
    previewUrl: "",
    seriesId: 10,
    seriesTitle: "防波堤物语",
    tags: [],
  },
  {
    id: "novel:2001",
    title: "雨夜番外",
    artistName: "灯塔作者",
    previewUrl: "",
    seriesId: null,
    seriesTitle: "雨夜物语",
    tags: ["雨夜"],
  },
];

const MANGA: PtiloArtistMangaWorkItem[] = [
  {
    id: "5001",
    title: "第 1 话 启程",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "https://offline.invalid/m1.jpg",
    pageCount: 16,
    bookmarkCount: 320,
    mediaType: "manga",
    seriesTitle: "海风连载",
  },
  {
    id: "5002",
    title: "第 2 话 归航",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "",
    pageCount: 20,
    bookmarkCount: 180,
    mediaType: "manga",
    seriesTitle: "海风连载",
  },
  {
    id: "5003",
    title: "无封面短篇",
    artistId: "artist:99",
    artistName: "漫画画师",
    previewUrl: "",
    pageCount: 0,
    bookmarkCount: 50,
    mediaType: "illust",
    seriesTitle: "灯下草稿",
  },
];

function SeriesTestHost() {
  setColorScheme("light");
  const scheme = () => getDetailScheme(colorScheme() === "dark", "energy");
  const empty = signal(false);
  const singleNovel = signal(false);
  const mergeDisabled = signal(false);
  const mangaDisabled = signal(false);
  const mergeLog = signal("");
  const seriesLog = signal("");
  const mangaLog = signal("");
  const novelOpenCount = signal(0);

  keymap.bind({ t: () => setColorScheme(colorScheme() === "dark" ? "light" : "dark") });

  return (
    <View style={{ flex: 1, backgroundColor: scheme().surface, padding: 12, rowGap: 10 }}>
      <View style={{ flexDirection: "row", columnGap: 10 }}>
        <View role="button" testID="toggle_empty" onPress={() => empty.set(!empty())}>
          <Text style={{ color: scheme().onSurface }}>{empty() ? "empty:true" : "empty:false"}</Text>
        </View>
        <View role="button" testID="toggle_single_novel" onPress={() => singleNovel.set(!singleNovel())}>
          <Text style={{ color: scheme().onSurface }}>{singleNovel() ? "single:true" : "single:false"}</Text>
        </View>
        <View role="button" testID="toggle_merge_disabled" onPress={() => mergeDisabled.set(!mergeDisabled())}>
          <Text style={{ color: scheme().onSurface }}>{mergeDisabled() ? "mergeDisabled:true" : "mergeDisabled:false"}</Text>
        </View>
        <View role="button" testID="toggle_manga_disabled" onPress={() => mangaDisabled.set(!mangaDisabled())}>
          <Text style={{ color: scheme().onSurface }}>{mangaDisabled() ? "mangaDisabled:true" : "mangaDisabled:false"}</Text>
        </View>
      </View>
      <PtiloArtistNovelSeriesSection
        scheme={scheme}
        artistId={() => "artist:42"}
        authorName={() => "灯塔作者"}
        novels={() => (empty() ? [] : singleNovel() ? NOVELS.slice(0, 2) : NOVELS)}
        mergeDisabled={mergeDisabled}
        onOpenSeries={(p) =>
          seriesLog.set(`novel:${p.seriesTitle}:${p.seriesId ?? "null"}:${p.chapters.length}`)
        }
        onMergeDownload={(req) =>
          mergeLog.set(`${req.initialMode}:${req.items.length}:${req.seriesIds.join(",")}`)
        }
      />
      <PtiloArtistExpressiveNovelTile
        scheme={scheme}
        artistId={() => "artist:42"}
        authorName={() => "灯塔作者"}
        novel={() => NOVELS[0]!}
        allNovels={() => NOVELS}
        onOpenNovel={() => novelOpenCount.set(novelOpenCount() + 1)}
        onOpenSeries={(p) =>
          seriesLog.set(`novel:${p.seriesTitle}:${p.seriesId ?? "null"}:${p.chapters.length}`)
        }
      />
      <PtiloArtistMangaSeriesSection
        scheme={scheme}
        artistId={() => "artist:99"}
        authorName={() => "漫画画师"}
        works={() => (empty() ? [] : MANGA)}
        disabled={mangaDisabled}
        onOpenSeries={(p) => mangaLog.set(`${p.seriesTitle}:${p.works.length}`)}
      />
      <Text testID="merge_log" style={{ color: scheme().onSurfaceVariant }}>{mergeLog()}</Text>
      <Text testID="series_log" style={{ color: scheme().onSurfaceVariant }}>{seriesLog()}</Text>
      <Text testID="novel_open_count" style={{ color: scheme().onSurfaceVariant }}>{String(novelOpenCount())}</Text>
      <Text testID="manga_log" style={{ color: scheme().onSurfaceVariant }}>{mangaLog()}</Text>
    </View>
  );
}

mount(SeriesTestHost);
