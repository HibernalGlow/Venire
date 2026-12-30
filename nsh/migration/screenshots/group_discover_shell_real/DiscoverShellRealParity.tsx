import { mount, signal, Text, View } from "nsh";
import {
  PtiloDiscoverPage,
  type PtiloDiscoverSpotlightArticle,
  type PtiloShaftArtistRankPreview,
} from "../../../workbench/pages/PtiloDiscoverPage";
import type { LivePtiloArtwork, LiveTrendingTag } from "../../../workbench/src/ptiloBackend";
import art0 from "./assets/art_0.jpg";
import art1 from "./assets/art_1.jpg";
import art2 from "./assets/art_2.jpg";
import art3 from "./assets/art_3.jpg";
import art4 from "./assets/art_4.jpg";
import art5 from "./assets/art_5.jpg";

const SAMPLE_HOT: readonly LivePtiloArtwork[] = [
  {
    id: "illust:1001",
    illustId: 1001,
    authorId: 201,
    title: "【創作】合コンに行ったら女がいなかった話８３",
    artistName: "蒼川なな",
    bookmarkCount: 18420,
    cover: art0,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 14,
    width: 1600,
    height: 2200,
    totalViews: 142000,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "創作" }, { name: "漫画" }],
  },
  {
    id: "illust:1002",
    illustId: 1002,
    authorId: 202,
    title: "大切",
    artistName: "白羽工房",
    bookmarkCount: 12190,
    cover: art1,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 4,
    width: 1600,
    height: 1100,
    totalViews: 92000,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: false,
    tags: [{ name: "オリジナル" }],
  },
  {
    id: "illust:1003",
    illustId: 1003,
    authorId: 203,
    title: "メリークリスマス",
    artistName: "雪軌道",
    bookmarkCount: 10940,
    cover: art2,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    width: 1600,
    height: 1100,
    totalViews: 84000,
    createDate: "2026-12-26",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "クリスマス" }],
  },
  {
    id: "illust:1004",
    illustId: 1004,
    authorId: 204,
    title: "冬日玻璃花房",
    artistName: "汐月",
    bookmarkCount: 8740,
    cover: art3,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 6,
    width: 1400,
    height: 1800,
    totalViews: 61000,
    createDate: "2026-12-26",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "風景" }],
  },
];

const SAMPLE_MONTHLY: readonly LivePtiloArtwork[] = [
  {
    id: "illust:2001",
    illustId: 2001,
    authorId: 301,
    title: "Pearl",
    artistName: "ABP_ART",
    bookmarkCount: 11276,
    cover: art3,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 2,
    width: 1500,
    height: 2100,
    totalViews: 120000,
    createDate: "2026-12-18",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: true,
    tags: [{ name: "オリジナル" }],
  },
  {
    id: "illust:2002",
    illustId: 2002,
    authorId: 302,
    title: "ポケモンと人とか色々",
    artistName: "墨叶",
    bookmarkCount: 10688,
    cover: art4,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 8,
    width: 1600,
    height: 1000,
    totalViews: 98000,
    createDate: "2026-12-16",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "ポケモン" }],
  },
  {
    id: "illust:2003",
    illustId: 2003,
    authorId: 303,
    title: "マナミからの挑戦状",
    artistName: "夜轨",
    bookmarkCount: 8709,
    cover: art5,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 3,
    width: 1600,
    height: 1000,
    totalViews: 76000,
    createDate: "2026-12-15",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "漫画" }],
  },
];

const SAMPLE_LATEST: readonly LivePtiloArtwork[] = [
  {
    id: "illust:3001",
    illustId: 3001,
    authorId: 401,
    title: "雪国",
    artistName: "太郎酱",
    bookmarkCount: 412,
    cover: art1,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 7,
    isAi: true,
    width: 1200,
    height: 1600,
    totalViews: 3200,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "風景" }],
  },
  {
    id: "illust:3002",
    illustId: 3002,
    authorId: 402,
    title: "朝仓小夜",
    artistName: "不满福",
    bookmarkCount: 289,
    cover: art2,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 8,
    isAi: true,
    width: 1200,
    height: 1600,
    totalViews: 2400,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: false,
    tags: [{ name: "女の子" }],
  },
  {
    id: "illust:3003",
    illustId: 3003,
    authorId: 403,
    title: "星宫雅美",
    artistName: "sHu",
    bookmarkCount: 356,
    cover: art4,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 4,
    isAi: true,
    width: 1200,
    height: 1600,
    totalViews: 2900,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "オリジナル" }],
  },
  {
    id: "illust:3004",
    illustId: 3004,
    authorId: 404,
    title: "海岸微光",
    artistName: "汐月",
    bookmarkCount: 198,
    cover: art5,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 8,
    isAi: true,
    width: 1200,
    height: 1600,
    totalViews: 1700,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "海" }],
  },
];

const SAMPLE_TAGS: readonly LiveTrendingTag[] = [
  { id: "t1", zh: "光之美少女", jp: "#プリキュア", previewUrl: "", previews: [art0, art1, art2], family: "blue" },
  { id: "t2", zh: "白银城", jp: "#白銀の城", previewUrl: "", previews: [art3], family: "green" },
  { id: "t3", zh: "ブルアカ", jp: "#ブルアカ", previewUrl: "", previews: [art4], family: "red" },
  { id: "t4", zh: "碧蓝档案", jp: "#ブルーアーカイブ", previewUrl: "", previews: [art5, art1, art3], family: "yellow" },
  { id: "t5", zh: "winter", jp: "#冬", previewUrl: "", previews: [art2], family: "blue" },
];

const SAMPLE_ARTICLES: readonly PtiloDiscoverSpotlightArticle[] = [
  {
    id: "a1",
    title: "轻盈飘落的纯白——雪之插画特辑——",
    categoryLabel: "PIXIVISION 特辑",
    publishDate: "2026-12-27",
    thumbnail: art0,
  },
  {
    id: "a2",
    title: "满满的可爱元素♡ -粉色主题插画特辑-",
    categoryLabel: "插画",
    publishDate: "2026-12-27",
    thumbnail: art3,
  },
  {
    id: "a3",
    title: "冬夜霓虹与电车风景特辑",
    categoryLabel: "插画",
    publishDate: "2026-12-26",
    thumbnail: art5,
  },
];

const SAMPLE_SHAFT_ARTISTS: readonly PtiloShaftArtistRankPreview[] = [
  {
    id: "sa1",
    userId: 10001,
    name: "蒼川なな",
    account: "aokawa_nana",
    metricLabel: "总收藏 18.4w",
    workCount: 42,
    covers: [art0, art1, art2],
  },
  {
    id: "sa2",
    userId: 10002,
    name: "ABP_ART",
    account: "abp_art",
    metricLabel: "总收藏 11.2w",
    workCount: 29,
    covers: [art3, art4, art5],
  },
  {
    id: "sa3",
    userId: 10003,
    name: "雪軌道",
    account: "yukikido",
    metricLabel: "总收藏 9.8w",
    workCount: 36,
    covers: [art2, art5, art1],
  },
];

export function DiscoverShellRealParity() {
  const isDark = signal(true);
  const modeTick = signal(0);
  const bookmarked = signal<readonly string[]>(["illust:1002", "illust:2001", "illust:3002"]);

  const toggleTheme = () => {
    isDark.update((v) => !v);
    modeTick.update((n) => n + 1);
  };

  const toggleBookmark = (id: string) => {
    bookmarked.update((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <View style={{ width: 1280, height: 800, position: "relative" }}>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
          zIndex: 99,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="toggle-theme"
          onPress={toggleTheme}
        >
          <Text>{`toggle-theme-${modeTick()}`}</Text>
        </View>
      </View>

      <PtiloDiscoverPage
        isDark={isDark}
        themePreset="ptiloSage"
        viewportWidth={() => 1280}
        hotWorks={() => SAMPLE_HOT}
        monthlyWorks={() => SAMPLE_MONTHLY}
        latestWorks={() => SAMPLE_LATEST}
        trendingTags={() => SAMPLE_TAGS}
        spotlightArticles={() => SAMPLE_ARTICLES}
        shaftArtists={() => SAMPLE_SHAFT_ARTISTS}
        bookmarkedIds={bookmarked}
        onToggleBookmark={toggleBookmark}
      />
    </View>
  );
}

mount(DiscoverShellRealParity);
