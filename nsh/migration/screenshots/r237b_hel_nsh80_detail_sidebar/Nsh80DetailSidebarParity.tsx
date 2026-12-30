import { effect, mount, signal, Text, View } from "nsh";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail";
import type { PtiloDetailSidebarMode } from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { DesktopDetailSidebarHost } from "../../../workbench/src/DesktopDetailSidebarHost";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackendCodec";
import { setShimAppearance } from "./nsh-m3.shim";

const MOCK_ARTWORK: LivePtiloArtwork = {
  id: "illust:153713680",
  illustId: 153713680,
  authorId: 409218,
  title: "红之森",
  artistName: "小行星",
  artistRelation: "followed",
  bookmarkCount: 1926,
  cover: "",
  previewUrl: "",
  pageUrls: [],
  pagePreviewUrls: [],
  pageCount: 8,
  isAnimatedGif: false,
  isR18: false,
  isAi: false,
  hasSeries: false,
  tags: [
    { name: "游戏画面风" },
    { name: "暮色中的村庄遗迹" },
    { name: "水山的头目" },
    { name: "木风之里" },
    { name: "原创" },
    { name: "风景" },
  ],
  width: 3000,
  height: 1379,
  totalViews: 12724,
  createDate: "2026-12-26T08:30:00+08:00",
  sourceLabel: "Pixiv",
  isBookmarked: true,
  authorFollowed: true,
};

const MOCK_DETAIL_DATA: PtiloArtworkDetailData = {
  id: MOCK_ARTWORK.id,
  title: MOCK_ARTWORK.title,
  artistName: MOCK_ARTWORK.artistName,
  artistHandle: "ID 409218",
  artistInitial: "小",
  artistAccentHex: "#6F9E52",
  pixivUserId: "409218",
  pageCount: 8,
  likes: 1240,
  bookmarks: 1926,
  views: 12724,
  resolution: "3000×1379",
  publishDate: "2026-12-26",
  sourceLabel: "Pixiv",
  description: "暮色下的红之森与远方遗迹。",
  pageColors: ["#3E513B", "#2C4E5A", "#4A5B2A", "#52463A"],
  tags: [
    { label: "ゲーム画面風", translatedLabel: "游戏画面风", tone: "favorite" },
    { label: "暮色", translatedLabel: "暮色中的村庄遗迹", tone: "normal" },
    { label: "オリジナル", translatedLabel: "原创", tone: "accent" },
    { label: "風景", translatedLabel: "风景", tone: "normal" },
  ],
  comments: [
    {
      id: "c-1",
      author: "Nao",
      timestamp: "2026-12-26",
      text: "美丽的风景。",
    },
    {
      id: "c-2",
      author: "night",
      timestamp: "2026-12-26",
      text: "无文字内容 · 查看评论",
    },
    {
      id: "c-3",
      author: "文乃屋",
      timestamp: "2026-12-26",
      text: "无文字内容 · 查看评论",
    },
  ],
  relatedWorks: [
    { id: "r-1", title: "森林遗迹", artistName: "小行星", pageCount: 2, tintHex: "#3E513B" },
    { id: "r-2", title: "青苔之径", artistName: "Nao", pageCount: 8, tintHex: "#2C4E5A" },
  ],
};

export function Nsh80DetailSidebarParity() {
  const isDark = signal(true);
  effect(() => {
    setShimAppearance(isDark());
  });
  const mode = signal<PtiloDetailSidebarMode>("dockedRight");
  const expanded = signal(true);
  const vpW = signal(1280);
  const vpH = signal(800);
  const sidebarWidth = signal(401);
  const activePage = signal(0);
  const bookmarkedIds = signal<readonly string[]>([MOCK_ARTWORK.id]);
  const followedArtists = signal<readonly string[]>([MOCK_ARTWORK.artistName]);
  const keptIds = signal<readonly string[]>([]);
  const selectedTags = signal<readonly string[]>(["ゲーム画面風"]);

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        testID="nsh80_parity_root"
        onLayout={(e) => {
          const w = Math.round(e.bounds.size.width);
          const h = Math.round(e.bounds.size.height);
          if (w > 0 && h > 0) {
            vpW.set(w);
            vpH.set(h);
          }
        }}
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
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
            left: 0,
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
            onPress={() => isDark.update((v) => !v)}
          >
            <Text>{`theme-${isDark() ? "dark" : "light"}`}</Text>
          </View>
          <View
            role="button"
            testID="toggle-mode"
            accessibilityLabel="toggle-mode"
            onPress={() =>
              mode.update((cur) => (cur === "dockedRight" ? "floatingCenter" : "dockedRight"))
            }
          >
            <Text>{`mode-${mode()}`}</Text>
          </View>
          <View
            role="button"
            testID="widen-sidebar"
            accessibilityLabel="widen-sidebar"
            onPress={() => sidebarWidth.set(560)}
          >
            <Text>{`width-${sidebarWidth()}`}</Text>
          </View>
        </View>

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
            {`NSH-80 右停靠详情侧栏 · ${mode()} · ${expanded() ? "expanded" : "collapsed"}`}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: isDark() ? "#C3C8BB" : "#43493E",
            }}
          >
            {`主题：${isDark() ? "Dark" : "Light"} · 宽度：${sidebarWidth()}px · 视口：${vpW()}×${vpH()} · 作品：${MOCK_ARTWORK.title}`}
          </Text>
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
          viewportWidth={vpW}
          viewportHeight={vpH}
          mode={mode}
          expanded={expanded}
          sidebarWidth={sidebarWidth}
          onChangeSidebarWidth={(w) => sidebarWidth.set(w)}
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
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(Nsh80DetailSidebarParity);
