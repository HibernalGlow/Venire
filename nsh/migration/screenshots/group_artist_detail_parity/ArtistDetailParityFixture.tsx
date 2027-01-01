import { signal, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloArtistWorkspace,
  type ArtistWorkspaceTabId,
} from "../../../packages/venire-ui/src/components/detail/ptilo_artist_workspace";
import {
  ArtistWorkGrid,
  type ArtistGridWorkItem,
} from "../../../packages/venire-ui/src/components/detail/ptilo_artist_workspace_grid";
import type { ArtistMangaSeriesGroup } from "../../../packages/venire-ui/src/components/detail/ptilo_artist_manga_series_section";
import type {
  ArtistNovelItem,
  ArtistNovelSeriesGroup,
} from "../../../packages/venire-ui/src/components/detail/ptilo_artist_novel_series_section";
import type { PtiloArtistProfileData } from "../../../packages/venire-ui/src/components/detail/ptilo_artist_workspace_profile";

const FIXTURE_PROFILE: PtiloArtistProfileData = {
  id: 42,
  name: "River Artist",
  account: "river",
  region: "Tokyo, Japan",
  comment:
    "插画与漫画创作者 · 专注光影氛围与海风叙事。\n欢迎关注与收藏，约稿请见个人主页链接。",
  isPremium: true,
  totalIllusts: 48,
  totalManga: 6,
  totalNovels: 4,
  totalFollowUsers: 128,
  totalIllustBookmarksPublic: 312,
  twitterAccount: "river_art",
  webpage: "https://river.art",
};

const FIXTURE_WORKS: readonly ArtistGridWorkItem[] = [
  {
    id: "101",
    title: "海风中的白色草帽",
    artistName: "River Artist",
    width: 1200,
    height: 1600,
    pageCount: 3,
    totalBookmarks: 2480,
    tags: ["海边", "少女", "原创"],
  },
  {
    id: "102",
    title: "晨雾中的白面鸮",
    artistName: "River Artist",
    width: 1400,
    height: 1000,
    pageCount: 1,
    totalBookmarks: 1860,
    tags: ["厚涂", "风景", "晨雾"],
  },
  {
    id: "103",
    title: "星海纪行 · 第一话",
    artistName: "River Artist",
    width: 1000,
    height: 1400,
    pageCount: 12,
    totalBookmarks: 3120,
    tags: ["漫画", "星海"],
  },
  {
    id: "104",
    title: "星海纪行 · 第二话",
    artistName: "River Artist",
    width: 1000,
    height: 1400,
    pageCount: 14,
    totalBookmarks: 2940,
    tags: ["漫画", "星海"],
  },
];

const FIXTURE_MANGA_SERIES: readonly ArtistMangaSeriesGroup[] = [
  {
    seriesId: 501,
    title: "星海纪行",
    workCount: 2,
    totalPages: 26,
  },
];

const FIXTURE_NOVEL_SERIES: readonly ArtistNovelSeriesGroup[] = [
  {
    seriesId: 601,
    title: "白夜手记",
    chapterCount: 2,
  },
];

const FIXTURE_NOVELS: readonly ArtistNovelItem[] = [
  {
    id: "201",
    title: "白夜手记 · 序章",
    seriesId: 601,
    seriesTitle: "白夜手记",
    tags: ["治愈", "日常"],
  },
  {
    id: "202",
    title: "白夜手记 · 潮汐",
    seriesId: 601,
    seriesTitle: "白夜手记",
    tags: ["治愈", "海风"],
  },
];

export function ArtistDetailParityScene(props: {
  readonly appearance: "dark" | "light";
  readonly initialTab: ArtistWorkspaceTabId;
  readonly columns: number;
}) {
  const activeTab = signal<ArtistWorkspaceTabId>(props.initialTab);
  const isFollowing = signal(true);
  const isMuted = signal(false);

  return (
    <ThemeProvider appearance={props.appearance}>
      <VenireExpressiveThemeProvider
        preset="ptiloSage"
        appearanceOverride={props.appearance}
      >
        <View class="flex-1 w-full h-full">
          <PtiloArtistWorkspace
            artistId="artist:42"
            artistName="River Artist"
            profile={FIXTURE_PROFILE}
            isFollowing={isFollowing()}
            isMuted={isMuted()}
            activeTab={activeTab()}
            mangaSeries={FIXTURE_MANGA_SERIES}
            novelSeries={FIXTURE_NOVEL_SERIES}
            novels={FIXTURE_NOVELS}
            hasMoreWorks={true}
            onSelectTab={(t) => activeTab.set(t)}
            onToggleFollow={() => isFollowing.set(!isFollowing())}
            onToggleMute={(v) => isMuted.set(v)}
            onCycleLayout={() => {}}
            onToggleFilter={() => {}}
            onQuickReview={() => {}}
            onToggleSelect={() => {}}
            onScopedSearch={() => {}}
            onOpenRelated={() => {}}
            onOpenExternal={() => {}}
            onLoadMoreWorks={() => {}}
            onRefresh={() => {}}
            onBack={() => {}}
            onClose={() => {}}
          >
            <ArtistWorkGrid works={FIXTURE_WORKS} columns={props.columns} />
          </PtiloArtistWorkspace>
        </View>
      </VenireExpressiveThemeProvider>
    </ThemeProvider>
  );
}
