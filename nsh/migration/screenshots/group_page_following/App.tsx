import { mount, signal, View } from "nsh";
import {
  PtiloFollowingPage,
  type PtiloRecommendedArtistCardData,
} from "../../../workbench/pages/PtiloFollowingPage";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackend";

const FIXTURE_ARTWORKS: readonly LivePtiloArtwork[] = [
  {
    id: "illust:900101",
    illustId: 900101,
    authorId: 1001,
    title: "C109新刊折本《V面包边角料2026冬》样书",
    artistName: "佐藤空気",
    artistRelation: "followed",
    bookmarkCount: 5,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 4,
    isR18: true,
    width: 1200,
    height: 1680,
    totalViews: 420,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [
      { name: "名探偵光之美少女" },
      { name: "森亜露露卡" },
    ],
  },
  {
    id: "illust:900102",
    illustId: 900102,
    authorId: 1002,
    title: "番外：《归处》的一些冷知识",
    artistName: "STOLOTA",
    artistRelation: "followed",
    bookmarkCount: 8,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    hasSeries: true,
    width: 1200,
    height: 1500,
    totalViews: 610,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "原创" }, { name: "系列" }],
  },
  {
    id: "illust:900103",
    illustId: 900103,
    authorId: 1003,
    title: "Re:从零开始的异世界生活 爱蜜莉雅",
    artistName: "ATypo",
    artistRelation: "followed",
    bookmarkCount: 128,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 2,
    isAi: false,
    width: 1400,
    height: 1960,
    totalViews: 3210,
    createDate: "2026-12-26",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: true,
    tags: [{ name: "Re:Zero" }, { name: "夏装" }],
  },
  {
    id: "illust:900104",
    illustId: 900104,
    authorId: 1001,
    title: "冬日咖啡厅速写集",
    artistName: "佐藤空気",
    artistRelation: "followed",
    bookmarkCount: 92,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 3,
    isAi: true,
    width: 1200,
    height: 1600,
    totalViews: 1540,
    createDate: "2026-12-25",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "速写" }, { name: "AI生成" }],
  },
  {
    id: "novel:900201",
    illustId: 900201,
    authorId: 1004,
    title: "星夜铁道第八章：雾港来信",
    artistName: "アイズキラー",
    artistRelation: "followed",
    bookmarkCount: 310,
    cover: "",
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    hasSeries: true,
    width: 1200,
    height: 1600,
    totalViews: 4800,
    createDate: "2026-12-24",
    sourceLabel: "Pixiv Novel",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "小说" }, { name: "科幻" }],
  },
];

const FIXTURE_RECOMMENDED: readonly PtiloRecommendedArtistCardData[] = [
  { id: "rec:1", name: "というわけ", followed: false, previews: [] },
  { id: "rec:2", name: "肆拾陆46", followed: false, previews: [] },
  { id: "rec:3", name: "Ice", followed: true, previews: [] },
];

export function App() {
  const viewportWidth = signal(960);
  const bookmarkedIds = signal<readonly string[]>(["illust:900103"]);

  return (
    <View
      class="flex-1"
      onLayout={(e) => {
        if (e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - viewportWidth()) > 4) {
          viewportWidth.set(e.bounds.size.width);
        }
      }}
    >
      <PtiloFollowingPage
        viewportWidth={viewportWidth}
        isDark={() => true}
        items={FIXTURE_ARTWORKS}
        dataSource="preset"
        nowIso="2026-12-27"
        recommendedArtists={FIXTURE_RECOMMENDED}
        bookmarkedIds={bookmarkedIds}
        onToggleBookmark={(id) =>
          bookmarkedIds.update((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
          )
        }
      />
    </View>
  );
}

mount(App);
