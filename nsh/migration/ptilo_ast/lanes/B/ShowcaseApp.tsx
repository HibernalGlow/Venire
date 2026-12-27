import { colorScheme, keymap, mount, setColorScheme, signal, View } from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import { PtiloNovelExternalOpenButton } from "../../../../packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter";
import {
  PtiloArtistExpressiveNovelTile,
  PtiloArtistNovelSeriesSection,
  type PtiloArtistNovelItem,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistNovelSeriesSectionAdapter";
import {
  PtiloArtistMangaSeriesSection,
  type PtiloArtistMangaWorkItem,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistMangaSeriesSectionAdapter";
import { PtiloMangaSeriesWorkspaceHost } from "../../../../packages/venire-ui/src/components/detail/PtiloMangaSeriesWorkspaceAdapter";
import {
  PtiloArtistWorkspaceProfile,
  type PtiloArtistProfileData,
} from "../../../../packages/venire-ui/src/components/detail/PtiloArtistWorkspaceProfileAdapter";

const NOVELS: PtiloArtistNovelItem[] = [
  {
    id: "novel:1001",
    title: "第一章 黄昏的防波堤与旧灯塔",
    artistName: "灯塔作者",
    previewUrl: "",
    seriesId: 10,
    seriesTitle: "防波堤物语",
    tags: ["日常", "短篇", "灯塔", "海边"],
  },
  {
    id: "novel:1002",
    title: "第二章 潮汐退去的石阶",
    artistName: "灯塔作者",
    previewUrl: "",
    seriesId: 10,
    seriesTitle: "防波堤物语",
    tags: ["海风"],
  },
  {
    id: "novel:2001",
    title: "雨夜电车番外篇",
    artistName: "灯塔作者",
    previewUrl: "",
    seriesId: 12,
    seriesTitle: "雨夜物语",
    tags: ["雨夜", "电车"],
  },
];

const MANGA_WORKS: PtiloArtistMangaWorkItem[] = [
  {
    id: "5001",
    title: "第 1 话 启程",
    artistId: "artist:99",
    artistName: "海风画师",
    previewUrl: "",
    pageCount: 16,
    bookmarkCount: 320,
    mediaType: "manga",
    seriesId: 42,
    seriesTitle: "海风连载",
  },
  {
    id: "5002",
    title: "第 2 话 归航",
    artistId: "artist:99",
    artistName: "海风画师",
    previewUrl: "",
    pageCount: 20,
    bookmarkCount: 410,
    mediaType: "manga",
    seriesId: 42,
    seriesTitle: "海风连载",
  },
  {
    id: "5003",
    title: "灯下草稿集",
    artistId: "artist:99",
    artistName: "海风画师",
    previewUrl: "",
    pageCount: 0,
    bookmarkCount: 88,
    mediaType: "illust",
    seriesId: 45,
    seriesTitle: "灯下草稿",
  },
];

const PROFILE: PtiloArtistProfileData = {
  id: 99,
  name: "海风画师",
  account: "umikaze",
  comment:
    "喜欢描绘黄昏时的海港、旧灯塔与缓慢驶过的电车。\n每周五更新短篇漫画连载与设定草稿。\n感谢每一份收藏与留言。\n欢迎通过下方链接关注最新动态。\n第五行示例简介文本。\n第六行示例简介文本。\n第七行折叠后隐藏。",
  region: "Tokyo",
  twitterAccount: "@umikaze_art",
  webpage: "https://example.invalid/umikaze",
  avatarUrl: "",
  backgroundImageUrl: "",
  isPremium: true,
  totalIllusts: 120,
  totalManga: 8,
  totalNovels: 3,
  totalFollowUsers: 50,
  totalIllustBookmarksPublic: 4200,
};

function ShowcaseApp() {
  setColorScheme("light");
  const mode = signal<"1" | "2" | "3" | "4" | "5" | "6">("1");
  const muted = signal(false);
  const scheme = () => getDetailScheme(colorScheme() === "dark", "calm_m3e", "ptilo_sage");

  keymap.bind({
    t: () => setColorScheme(colorScheme() === "dark" ? "light" : "dark"),
    "1": () => mode.set("1"),
    "2": () => mode.set("2"),
    "3": () => mode.set("3"),
    "4": () => mode.set("4"),
    "5": () => mode.set("5"),
    "6": () => mode.set("6"),
  });

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: scheme().surface,
        padding: mode() === "1" || mode() === "2" ? 16 : 8,
      }}
    >
      <If when={mode() === "1"}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", paddingRight: 16 }}>
          <PtiloNovelExternalOpenButton
            scheme={scheme}
            novel={() => ({
              id: "novel:8801",
              title: "防波堤夜话",
              artistName: "灯塔作者",
              seriesTitle: "防波堤物语",
            })}
            supportsCustomProgram={() => true}
            savedProgramPath={() => "/Applications/TextEdit.app"}
            preloadedText={() => "海风吹过旧堤岸。"}
            fileLauncher={async () => ({ ok: true })}
          />
        </View>
      </If>

      <If when={mode() === "2"}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", paddingRight: 16 }}>
          <PtiloNovelExternalOpenButton
            scheme={scheme}
            novel={() => ({
              id: "novel:8801",
              title: "防波堤夜话",
              artistName: "灯塔作者",
              seriesTitle: "防波堤物语",
            })}
            supportsCustomProgram={() => false}
            preloadedText={() => "海风吹过旧堤岸。"}
            fileLauncher={async () => ({ ok: true })}
          />
        </View>
      </If>

      <If when={mode() === "3"}>
        <View style={{ flexDirection: "column", rowGap: 10 }}>
          <PtiloArtistNovelSeriesSection
            scheme={scheme}
            artistId={() => "artist:42"}
            authorName={() => "灯塔作者"}
            novels={() => NOVELS}
            onOpenSeries={() => {}}
            onMergeDownload={() => {}}
          />
          <View style={{ paddingHorizontal: 12 }}>
            <PtiloArtistExpressiveNovelTile
              scheme={scheme}
              artistId={() => "artist:42"}
              authorName={() => "灯塔作者"}
              novel={() => NOVELS[0]!}
              allNovels={() => NOVELS}
              onOpenNovel={() => {}}
              onOpenSeries={() => {}}
            />
          </View>
        </View>
      </If>

      <If when={mode() === "4"}>
        <PtiloArtistMangaSeriesSection
          scheme={scheme}
          artistId={() => "artist:99"}
          authorName={() => "海风画师"}
          works={() => MANGA_WORKS}
          onOpenSeries={() => {}}
        />
      </If>

      <If when={mode() === "5"}>
        <PtiloMangaSeriesWorkspaceHost
          scheme={scheme}
          seriesTitle={() => "海风连载"}
          seriesId={() => "42"}
          artistId={() => "artist:99"}
          authorName={() => "海风画师"}
          currentArtworkId={() => "5001"}
          initialWorks={() => MANGA_WORKS.slice(0, 2)}
          onOpenArtist={() => {}}
          onOpenWork={() => {}}
          onHandoffWorks={() => {}}
          onBatchDownload={() => {}}
          onRefreshRemote={() => {}}
        />
      </If>

      <If when={mode() === "6"}>
        <PtiloArtistWorkspaceProfile
          scheme={scheme}
          profile={() => PROFILE}
          artistId={() => "artist:99"}
          displayName={() => "海风画师"}
          isLiveBackend={() => true}
          muted={muted}
          onToggleMute={(next) => muted.set(next)}
        />
      </If>
    </View>
  );
}

mount(ShowcaseApp);
