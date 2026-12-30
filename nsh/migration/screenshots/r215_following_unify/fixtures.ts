import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../workbench/src/freyaSharedStore";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackend";
import type { PtiloRecommendedArtistCardData } from "../../../workbench/pages/PtiloFollowingPage";
import art0 from "./assets/art_0.jpg";
import art1 from "./assets/art_1.jpg";
import art2 from "./assets/art_2.jpg";
import art3 from "./assets/art_3.jpg";
import art4 from "./assets/art_4.jpg";

export function createFixtureStore(overrides: Record<string, string> = {}) {
  const memoryKv: Record<string, string> = {
    "appearance.themeMode": "dark",
    "appearance.brightness": "dark",
    "appearance.themePackId": "material_3_expressive",
    "appearance.activeThemePresetId": "ptiloSage",
    "appearance.useDynamicColor": "false",
    "appearance.blackTheme": "false",
    "cards.cardGridSpacingDp": "12",
    "cards.cardCornerRadiusDp": "12",
    "cards.cardMinWidthDp": "210",
    "cards.densityOffset": "0",
    "cards.cardAspectMode": "masonry",
    "cards.cardInfoStyle": "overlay",
    "cards.cardShowTags": "true",
    "cards.cardShowAiBadge": "true",
    "cards.masonryMultiImageCarousel": "true",
    ...overrides,
  };

  const inMemoryAdapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() {
      return { ...memoryKv };
    },
    async fetchSetting(key) {
      return key in memoryKv ? memoryKv[key] : null;
    },
    async saveSetting(key, value) {
      memoryKv[key] = typeof value === "string" ? value : JSON.stringify(value);
    },
    async fetchWorkspaces() {
      return { activeWorkspaceId: "ptilo", workspaces: [] };
    },
    async switchWorkspace() {
      return { activeWorkspaceId: "ptilo", workspaces: [] };
    },
    async fetchWorkspaceSession() {
      return {};
    },
    async saveWorkspaceSession() {},
  };

  const store = createFreyaSharedStore(inMemoryAdapter);
  store.kvCache.set({ ...memoryKv });
  return { store, memoryKv };
}

export const FIXTURE_ARTWORKS: readonly LivePtiloArtwork[] = [
  {
    id: "illust:900101",
    illustId: 900101,
    authorId: 1001,
    title: "C109新刊折本《V面包边角料2026冬》样书",
    artistName: "佐藤空気",
    artistRelation: "followed",
    bookmarkCount: 5,
    cover: art0,
    previewUrl: "",
    pageUrls: [art0, art1],
    pagePreviewUrls: [art0, art1],
    pageCount: 4,
    isR18: true,
    width: 1200,
    height: 1920,
    totalViews: 420,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "名探偵光之美少女" }, { name: "森亜露露卡" }],
  },
  {
    id: "illust:900102",
    illustId: 900102,
    authorId: 1002,
    title: "番外：《归处》的一些冷知识",
    artistName: "STOLOTA",
    artistRelation: "followed",
    bookmarkCount: 8,
    cover: art1,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    hasSeries: true,
    width: 1600,
    height: 1000,
    totalViews: 610,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "原创" }, { name: "横图" }],
  },
  {
    id: "illust:900103",
    illustId: 900103,
    authorId: 1003,
    title: "Re:从零开始的异世界生活 爱蜜莉雅",
    artistName: "ATypo",
    artistRelation: "followed",
    bookmarkCount: 128,
    cover: art2,
    previewUrl: "",
    pageUrls: [art2, art3],
    pagePreviewUrls: [art2, art3],
    pageCount: 2,
    isAi: true,
    width: 1200,
    height: 1200,
    totalViews: 3210,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: true,
    tags: [{ name: "Re:Zero" }, { name: "方图" }],
  },
  {
    id: "illust:900104",
    illustId: 900104,
    authorId: 1001,
    title: "冬日咖啡厅速写集",
    artistName: "佐藤空気",
    artistRelation: "followed",
    bookmarkCount: 92,
    cover: art3,
    previewUrl: "",
    pageUrls: [art3, art4],
    pagePreviewUrls: [art3, art4],
    pageCount: 3,
    isAi: true,
    width: 1200,
    height: 1750,
    totalViews: 1540,
    createDate: "2026-12-27",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "速写" }, { name: "AI生成" }],
  },
  {
    id: "illust:900105",
    illustId: 900105,
    authorId: 1005,
    title: "雾港铁道清晨",
    artistName: "白川",
    artistRelation: "followed",
    bookmarkCount: 245,
    cover: art4,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 1,
    width: 1200,
    height: 1500,
    totalViews: 2400,
    createDate: "2026-12-26",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "风景" }],
  },
];

export const FIXTURE_RECOMMENDED: readonly PtiloRecommendedArtistCardData[] = [
  { id: "rec:1", name: "というわけ", followed: false, previews: [art0, art1] },
  { id: "rec:2", name: "肆拾陆46", followed: false, previews: [art2, art3] },
];
