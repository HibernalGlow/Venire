import { effect, mount, signal, Text, View } from "nsh";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail";
import type { PtiloDetailSidebarMode } from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { DesktopDetailSidebarHost } from "../../../workbench/src/DesktopDetailSidebarHost";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackendCodec";
import { setShimAppearance } from "./nsh-m3.shim";

const MOCK_ARTWORK: LivePtiloArtwork = {
  id: "illust:12894021",
  illustId: 12894021,
  authorId: 409218,
  title: "晨雾松林与青苔庭院",
  artistName: "明澈",
  artistRelation: "followed",
  bookmarkCount: 14820,
  cover: "",
  previewUrl: "",
  pageUrls: [],
  pagePreviewUrls: [],
  pageCount: 4,
  isAnimatedGif: false,
  isR18: false,
  isAi: false,
  hasSeries: true,
  seriesId: 30219,
  seriesTitle: "四季光影札记",
  tags: [
    { name: "风景" },
    { name: "森林" },
    { name: "晨光" },
    { name: "庭院" },
    { name: "原创" },
  ],
  width: 1200,
  height: 1600,
  totalViews: 96420,
  createDate: "2026-12-18T08:30:00+08:00",
  sourceLabel: "Pixiv",
  isBookmarked: true,
  authorFollowed: true,
};

const MOCK_DETAIL_DATA: PtiloArtworkDetailData = {
  id: MOCK_ARTWORK.id,
  title: MOCK_ARTWORK.title,
  artistName: MOCK_ARTWORK.artistName,
  artistHandle: "ID 409218",
  artistInitial: "明",
  artistAccentHex: "#3186FF",
  pixivUserId: "409218",
  seriesTitle: "四季光影札记",
  seriesId: 30219,
  pageCount: 4,
  likes: 8340,
  bookmarks: 14820,
  views: 96420,
  resolution: "1200×1600",
  publishDate: "2026-12-18",
  sourceLabel: "Pixiv",
  description: "清晨山间的薄雾散开，松影落在青苔石阶上。",
  pageColors: ["#3E513B", "#2C4E5A", "#4A5B2A", "#52463A"],
  tags: [
    { label: "風景", translatedLabel: "风景", tone: "favorite" },
    { label: "森", translatedLabel: "森林", tone: "normal" },
    { label: "朝光", translatedLabel: "晨光", tone: "accent" },
    { label: "庭園", translatedLabel: "庭院", tone: "normal" },
    { label: "オリジナル", translatedLabel: "原创", tone: "normal" },
  ],
  comments: [
    {
      id: "c-1",
      author: "山茶",
      timestamp: "2小时前",
      text: "雾气的层次感很通透，苔青配色真舒服。",
    },
    {
      id: "c-2",
      author: "青岚",
      timestamp: "昨天",
      text: "光束穿过松针的细节处理得特别细腻。",
    },
  ],
  relatedWorks: [
    { id: "r-1", title: "午后竹影", artistName: "明澈", pageCount: 2, tintHex: "#3E513B" },
    { id: "r-2", title: "雨歇石桥", artistName: "青岚", pageCount: 1, tintHex: "#2C4E5A" },
  ],
};

export function DetailShellRealParity() {
  const isDark = signal(true);
  effect(() => {
    setShimAppearance(isDark());
  });
  const mode = signal<PtiloDetailSidebarMode>("dockedLeft");
  const expanded = signal(true);
  const activePage = signal(0);
  const bookmarkedIds = signal<readonly string[]>([MOCK_ARTWORK.id]);
  const followedArtists = signal<readonly string[]>([MOCK_ARTWORK.artistName]);
  const keptIds = signal<readonly string[]>([]);
  const selectedTags = signal<readonly string[]>(["風景"]);

  const toggleTheme = () => {
    isDark.update((v) => !v);
  };

  const toggleMode = () => {
    mode.update((cur) => (cur === "dockedLeft" ? "floatingCenter" : "dockedLeft"));
  };

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        style={{
          width: 1280,
          height: 800,
          position: "relative",
          flexDirection: "row",
          backgroundColor: isDark() ? "#11140E" : "#F8FAF1",
          overflow: "hidden",
        }}
      >
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            opacity: 0.001,
            zIndex: 99,
            flexDirection: "row",
            gap: 4,
          }}
        >
          <View
            role="button"
            testID="toggle-theme"
            accessibilityLabel="toggle-theme"
            onPress={toggleTheme}
          >
            <Text>{`toggle-theme-${isDark() ? "dark" : "light"}`}</Text>
          </View>
          <View
            role="button"
            testID="toggle-mode"
            accessibilityLabel="toggle-mode"
            onPress={toggleMode}
          >
            <Text>{`toggle-mode-${mode()}`}</Text>
          </View>
        </View>

        <DesktopDetailSidebarHost
          artwork={() => MOCK_ARTWORK}
          detailData={() => MOCK_DETAIL_DATA}
          activePage={activePage}
          bookmarkedIds={bookmarkedIds}
          followedArtists={followedArtists}
          keptIds={keptIds}
          selectedTags={selectedTags}
          isDark={isDark}
          viewportWidth={() => 1280}
          viewportHeight={() => 800}
          mode={mode}
          expanded={expanded}
          onChangeMode={(next) => mode.set(next)}
          onToggleExpanded={() => expanded.update((v) => !v)}
          onSelectPage={(page) => activePage.set(page)}
          onToggleBookmark={(id) =>
            bookmarkedIds.update((list) =>
              list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
            )
          }
          onToggleFollow={(art) =>
            followedArtists.update((list) =>
              list.includes(art.artistName)
                ? list.filter((x) => x !== art.artistName)
                : [...list, art.artistName],
            )
          }
          onToggleKeep={(art) =>
            keptIds.update((list) =>
              list.includes(art.id) ? list.filter((x) => x !== art.id) : [...list, art.id],
            )
          }
          onToggleTag={(tag) =>
            selectedTags.update((list) =>
              list.includes(tag) ? list.filter((x) => x !== tag) : [...list, tag],
            )
          }
          onClose={() => {}}
        />

        <View
          style={{
            flex: 1,
            padding: 28,
            gap: 14,
            backgroundColor: isDark() ? "#0C0F0A" : "#F2F5EC",
          }}
        >
          <Text
            style={{
              fontSize: 18,
              fontWeight: "700",
              color: isDark() ? "#E2E4DB" : "#191D17",
            }}
          >
            {`详情侧栏宿主画布 · ${mode() === "dockedLeft" ? "dockedLeft" : "floatingCenter"}`}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: isDark() ? "#C3C8BB" : "#43493E",
            }}
          >
            {`主题：${isDark() ? "Dark" : "Light"} · 作品：${MOCK_ARTWORK.title}`}
          </Text>
        </View>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(DetailShellRealParity);
