import { mount, signal, Text, View } from "nsh";
import {
  PtiloFollowingPage,
  type PtiloRecommendedArtistCardData,
} from "../../../workbench/pages/PtiloFollowingPage";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../workbench/src/freyaSharedStore";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackend";
import art0 from "./assets/art_0.jpg";
import art1 from "./assets/art_1.jpg";
import art2 from "./assets/art_2.jpg";
import art3 from "./assets/art_3.jpg";
import art4 from "./assets/art_4.jpg";

const memoryKv: Record<string, string> = {
  "appearance.themeMode": "dark",
  "appearance.brightness": "dark",
  "appearance.themePackId": "material_3_expressive",
  "appearance.activeThemePresetId": "ptiloSage",
  "appearance.useDynamicColor": "false",
  "appearance.blackTheme": "false",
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

const sharedStore = createFreyaSharedStore(inMemoryAdapter);

const FIXTURE_ARTWORKS: readonly LivePtiloArtwork[] = [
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
    cover: art2,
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
    cover: art3,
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
    cover: art4,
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
  { id: "rec:1", name: "というわけ", followed: false, previews: [art0, art1] },
  { id: "rec:2", name: "肆拾陆46", followed: false, previews: [art2, art3] },
  { id: "rec:3", name: "Ice", followed: true, previews: [art4, art0] },
];

export function FollowingTopbarMobileParity() {
  const modeTick = signal(0);
  const bookmarkedIds = signal<readonly string[]>(["illust:900103"]);

  const toggleTheme = () => {
    const next = sharedStore.isDark() ? "light" : "dark";
    sharedStore.kvCache.update((prev) => ({
      ...prev,
      "appearance.themeMode": next,
      "appearance.brightness": next,
    }));
    void sharedStore.setSettingValue("appearance.themeMode", next);
    void sharedStore.setSettingValue("appearance.brightness", next);
    modeTick.update((n) => n + 1);
  };

  return (
    <View style={{ width: 390, height: 806, position: "relative" }}>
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

      <PtiloFollowingPage
        sharedStore={sharedStore}
        viewportWidth={() => 390}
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

mount(FollowingTopbarMobileParity);
