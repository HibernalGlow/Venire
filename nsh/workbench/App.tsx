/**
 * Assembled Venire / Ptilo NSH Responsive Desktop & Mobile Shell.
 *
 * Connected directly to Venire's original Rust backend (`ptilo-engine` /
 * `libptilo_uniffi.dylib`) via `venire-ptilo-native` + `src/ptiloBackend.ts`
 * and `src/freyaSharedStore.ts` (single source of truth for `~/.freya/`).
 *
 * Automatically adapts via `onLayout` viewport width (`< 760px` -> Mobile, `>= 760px` -> Desktop):
 * - Desktop (`>= 760px`): `VenireSidebar` + `VenireSidebarWorkspaceBubbles` + `PtiloTopBar`
 *   + responsive `PtiloOverlayArtworkCard` feed + `VenireWorkspaceSwitcherPopover`
 * - Mobile (`< 760px`): Compact mobile header + horizontal `PtiloTrendingTagCard` strip
 *   + 2-col responsive `PtiloOverlayArtworkCard` grid + `VenireEnergyFloatingDock`
 *   + full-screen 1:1 `PtiloImageDetailPage`
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import { platform } from "os";
import {
  VenireSidebarWorkspaceBubbles,
  VenireWorkspaceSwitcherPopover,
  type BubbleBarVisualState,
  type WorkspaceBubbleItem,
} from "../packages/venire-ui/src/components/bubbles";
import {
  PtiloOverlayArtworkCard,
  PtiloTrendingTagCard,
} from "../packages/venire-ui/src/components/cards";
import {
  PtiloTopBar,
  type PtiloTopBarActionItem,
} from "../packages/venire-ui/src/components/chrome";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../packages/venire-ui/src/components/detail";
import { VenireGlyph } from "../packages/venire-ui/src/components/icons/VenireGlyph";
import { VenireEnergyFloatingDock } from "../packages/venire-ui/src/components/mobile";
import {
  VenireSidebar,
  type VenireSidebarDestinationSpec,
} from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
import { PtiloSearchBoardView } from "./PtiloSearchBoardView";
import { WulfperlSkwirTabView } from "./WulfperlSkwirTabView";
import { createFreyaSharedStore, type PtiloNavTabId } from "./src/freyaSharedStore";
import {
  buildBaseDetailData,
  fetchArtworkDetail,
  fetchAuthStatus,
  fetchAuxiliaryRecommendations,
  fetchFeed,
  fetchTrendingTags,
  getBackendStatus,
  prefetchRemoteImages,
  resolveCachedImageUrl,
  searchWorks,
  setBookmark,
  setFollow,
  toggleKeep,
  type FeedTabKey,
  type LivePtiloArtwork,
  type LiveTrendingTag,
} from "./src/ptiloBackend";
import coverMain from "./assets/art_0.jpg";
import tagA from "./assets/art_1.jpg";
import tagB from "./assets/art_2.jpg";
import tagC from "./assets/art_3.jpg";

const FALLBACK_COVERS = [coverMain, tagA, tagB, tagC] as const;

const INITIAL_BUBBLES: readonly WorkspaceBubbleItem[] = [
  { workspaceId: "artist:wlop", displayTitle: "WLOP", kind: "artist", artistId: "wlop", itemCount: 42 },
  { workspaceId: "novel:rezero", displayTitle: "Re:Zero 第八章", kind: "novel", progress: 0.68 },
  { workspaceId: "special:search", displayTitle: "全局搜索", kind: "specialPanel", specialPanelKind: "search" },
];

const FALLBACK_TRENDING_TAGS: readonly LiveTrendingTag[] = [
  { id: "orig", zh: "原创", jp: "#オリジナル", previewUrl: "", previews: [tagA, tagB, tagC], family: "blue" },
  { id: "scenery", zh: "风景", jp: "#風景", previewUrl: "", previews: [tagB, tagC, tagA], family: "green" },
  { id: "girl", zh: "女孩子", jp: "#女の子", previewUrl: "", previews: [tagC, tagA, tagB], family: "red" },
  { id: "arknights", zh: "明日方舟", jp: "#アークナイツ", previewUrl: "", previews: [tagA, tagC, tagB], family: "yellow" },
];

const FALLBACK_ARTWORKS: readonly LivePtiloArtwork[] = [
  {
    id: "illust:124883210",
    illustId: 124883210,
    authorId: 0,
    title: "晨雾中的白面鸮与玻璃花房",
    artistName: "白面鸮工房",
    artistRelation: "followed",
    bookmarkCount: 4180,
    cover: coverMain,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 3,
    width: 2400,
    height: 3200,
    totalViews: 37620,
    createDate: "2026-12-18",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: true,
    tags: [{ name: "白面鸮", kind: "favorite" }, { name: "厚涂", kind: "favorite" }, { name: "明日方舟" }],
  },
  {
    id: "illust:124883211",
    illustId: 124883211,
    authorId: 0,
    title: "雨夜霓虹站台与最后一班电车",
    artistName: "夜轨",
    bookmarkCount: 3300,
    cover: tagB,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 4,
    hasSeries: true,
    width: 2400,
    height: 3200,
    totalViews: 29700,
    createDate: "2026-12-18",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: false,
    tags: [{ name: "风景" }, { name: "赛博" }, { name: "雨夜" }],
  },
  {
    id: "illust:124883212",
    illustId: 124883212,
    authorId: 0,
    title: "海岸物语 第4话 漫画特辑",
    artistName: "墨叶",
    artistRelation: "followed",
    bookmarkCount: 5120,
    cover: tagC,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 12,
    width: 2400,
    height: 3200,
    totalViews: 46080,
    createDate: "2026-12-18",
    sourceLabel: "Pixiv",
    isBookmarked: true,
    authorFollowed: true,
    tags: [{ name: "漫画" }, { name: "日常" }, { name: "海岸" }],
  },
  {
    id: "illust:124883213",
    illustId: 124883213,
    authorId: 0,
    title: "玻璃花房里的微风与白昼",
    artistName: "汐月",
    bookmarkCount: 1850,
    cover: tagA,
    previewUrl: "",
    pageUrls: [],
    pagePreviewUrls: [],
    pageCount: 2,
    width: 2400,
    height: 3200,
    totalViews: 16650,
    createDate: "2026-12-18",
    sourceLabel: "Pixiv",
    isBookmarked: false,
    authorFollowed: false,
    tags: [{ name: "厚涂", kind: "favorite" }, { name: "原创" }],
  },
];

/**
 * Slim Expressive olive-green desktop rail driven dynamically by `~/.freya/`
 * navigation destinations (`sharedStore.resolveDesktopDestinations()`).
 */
function PtiloExpressiveSlimRail(props: {
  destinations: readonly VenireSidebarDestinationSpec[];
  workspaceIcon: () => string;
  selectedId: () => string;
  onSelect: (id: string) => void;
  isDark: () => boolean;
  onToggleTheme: () => void;
  onOpenWorkspaceSwitcher: () => void;
}) {
  const dark = () => props.isDark();
  const railBg = () => (dark() ? "#10130E" : "#EEF2E9");
  const railBorder = () => (dark() ? "#1F251C" : "#D6DFCF");
  const pillBg = () => (dark() ? "#1F261B" : "#DFE8D7");
  const activeBg = () => (dark() ? "#2E3D21" : "#CBE3B2");
  const accent = () => (dark() ? "#A7D37C" : "#2E5B12");
  const iconIdle = () => (dark() ? "#9DA696" : "#4E5947");
  const iconActive = () => (dark() ? "#E8F5DA" : "#1B3B08");

  return (
    <View
      class="w-[60px] h-full flex-col items-center justify-between py-[12px] shrink-0"
      style={{
        backgroundColor: railBg(),
        borderRightWidth: 1,
        borderRightColor: railBorder(),
      }}
    >
      <View class="flex-col items-center gap-[8px]">
        <View
          role="button"
          accessibilityLabel="切换工作区"
          onPress={props.onOpenWorkspaceSwitcher}
          class="w-[38px] h-[38px] rounded-[12px] items-center justify-center mb-[6px]"
          style={{ backgroundColor: pillBg() }}
        >
          <Text class="text-[16px] leading-[20px] font-extrabold" style={{ color: accent() }}>
            {props.workspaceIcon().slice(0, 2)}
          </Text>
        </View>

        {props.destinations.map((item) => {
          const active = props.selectedId() === item.id;
          return (
            <View
              role="button"
              accessibilityLabel={item.label}
              onPress={() => props.onSelect(item.id)}
              class="w-[46px] h-[38px] rounded-[12px] flex-row items-center justify-center relative"
              style={{ backgroundColor: active ? activeBg() : "transparent" }}
            >
              {active ? (
                <View
                  class="absolute left-[2px] w-[3px] h-[16px] rounded-full"
                  style={{ backgroundColor: accent() }}
                />
              ) : null}
              <VenireGlyph
                name={item.glyph}
                size={18}
                color={() => (active ? iconActive() : iconIdle())}
              />
            </View>
          );
        })}
      </View>

      <View class="flex-col items-center gap-[10px]">
        <View
          role="button"
          accessibilityLabel="切换明暗主题"
          onPress={props.onToggleTheme}
          class="w-[36px] h-[36px] rounded-full items-center justify-center"
          style={{ backgroundColor: activeBg(), borderWidth: 1, borderColor: accent() }}
        >
          <Text class="text-[11px] leading-[14px] font-extrabold" style={{ color: accent() }}>
            {props.workspaceIcon().slice(0, 2)}
          </Text>
        </View>
        <View
          role="button"
          accessibilityLabel="外观设置"
          onPress={props.onToggleTheme}
          class="w-[36px] h-[34px] rounded-[10px] items-center justify-center"
        >
          <VenireGlyph name="sliders" size={16} color={iconIdle} />
        </View>
        <View
          role="button"
          accessibilityLabel="返回首页"
          onPress={() => props.onSelect(props.destinations[0]?.id ?? "recommend")}
          class="w-[36px] h-[34px] rounded-[10px] items-center justify-center"
        >
          <VenireGlyph name="sidebar" size={16} color={iconIdle} />
        </View>
      </View>
    </View>
  );
}

function toFeedTabKey(navId: string): FeedTabKey | null {
  if (
    navId === "recommend" ||
    navId === "discover" ||
    navId === "following" ||
    navId === "ranking" ||
    navId === "library"
  ) {
    return navId;
  }
  if (navId === "me") return "library";
  return null;
}

export function App() {
  const isMobileOs = platform() === "ios" || platform() === "android";
  const viewportWidth = signal(isMobileOs ? 390 : 1180);
  const isCompact = () => viewportWidth() < 760;

  // Single-source-of-truth shared ~/.freya/ config store (live Rust RPCs)
  const sharedStore = createFreyaSharedStore();
  const isDark = () => sharedStore.isDark();
  const sidebarExpanded = () => sharedStore.sidebarExpanded();
  const activeWorkspaceId = () => sharedStore.activeWorkspaceId();
  const activeWorkspace = () => sharedStore.activeWorkspace();

  const initialTab = sharedStore.resolveStartupTab();
  const selectedNav = signal<string>(initialTab);
  const selectedTab = signal<string>(initialTab);
  const switcherOpen = signal(false);
  const bubbles = signal<readonly WorkspaceBubbleItem[]>(INITIAL_BUBBLES);
  const activeBubbleId = signal<string | null>("artist:wlop");
  const bubbleBarState = signal<BubbleBarVisualState>("collapsed");

  // Live Rust backend state
  const artworks = signal<readonly LivePtiloArtwork[]>(FALLBACK_ARTWORKS);
  const searchArtworksCache = signal<readonly LivePtiloArtwork[]>([]);
  const trendingTags = signal<readonly LiveTrendingTag[]>(FALLBACK_TRENDING_TAGS);
  const backendReady = signal(false);
  const activeAccountId = signal(0);
  const authLabel = signal("连接 Rust 原版后端…");
  const feedLoading = signal(false);
  const feedError = signal<string | null>(null);
  const feedSourceBadge = signal("");
  const recommendBatchId = signal<string | null>(null);
  const recommendHasLoaded = signal(false);

  const bookmarkedIds = signal<readonly string[]>(["illust:124883211", "illust:124883212"]);
  const followedArtists = signal<readonly string[]>(["白面鸮工房", "墨叶"]);
  const keptIds = signal<readonly string[]>([]);
  const activeDetailId = signal<string | null>(null);
  const detailDataOverride = signal<PtiloArtworkDetailData | null>(null);
  const detailPage = signal(0);
  const selectedDetailTags = signal<readonly string[]>([]);

  let feedSeq = 0;
  let detailSeq = 0;
  let booted = false;
  let userSelectedTab = false;

  const bg = () => (isDark() ? "#000000" : "#FFFFFF");
  const panelBg = () => (isDark() ? "#0D0E10" : "#F7F8FA");
  const surfaceHigh = () => (isDark() ? "#1E2024" : "#E7E9EE");
  const textPrimary = () => (isDark() ? "#F2F3F5" : "#181A1F");
  const textMuted = () => (isDark() ? "#8E939D" : "#5B606B");

  const desktopDestinations = () => sharedStore.resolveDesktopDestinations();
  const mobileDockTabs = () => sharedStore.resolveMobileDockTabs();
  const topTabs = () => sharedStore.resolveTopBarTabs();
  const topBarConfig = () => sharedStore.resolveTopBarConfigForPage(selectedNav());
  const sidebarWorkspaces = () => sharedStore.sidebarWorkspaces();
  const popoverWorkspaces = () => sharedStore.popoverWorkspaces();

  const findArtworkById = (id: string | null): LivePtiloArtwork | null => {
    if (!id) return null;
    return (
      artworks().find((a) => a.id === id) ??
      searchArtworksCache().find((a) => a.id === id) ??
      null
    );
  };

  const activeDetailArtwork = () => findArtworkById(activeDetailId());

  const mobileCardWidth = () =>
    Math.max(150, Math.floor((Math.max(320, viewportWidth()) - 28 - 10) / 2));
  const mobileCardHeight = () => Math.round(mobileCardWidth() * 1.38);

  const toggleIn = (
    sig: { update(fn: (v: readonly string[]) => readonly string[]): void },
    id: string,
  ) => {
    sig.update((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleToggleDarkMode = () => {
    const next = !sharedStore.isDark();
    void sharedStore.setDarkMode(next).catch(() => {});
  };

  const handleToggleSidebarExpanded = () => {
    const next = !sharedStore.sidebarExpanded();
    void sharedStore.setSidebarExpanded(next).catch(() => {});
  };

  const hydrateArtworkCovers = (
    items: readonly LivePtiloArtwork[],
    targetSignal: { update(fn: (v: readonly LivePtiloArtwork[]) => readonly LivePtiloArtwork[]): void },
    seqGuard?: () => boolean,
  ) => {
    const urls = items.map((i) => i.previewUrl).filter((u) => u.startsWith("http"));
    prefetchRemoteImages(urls, 16);

    for (const item of items) {
      if (!item.previewUrl || !item.previewUrl.startsWith("http")) continue;
      const sourceId = item.sourceLabel === "Pixiv" ? undefined : item.sourceLabel.toLowerCase();
      void resolveCachedImageUrl(item.previewUrl, sourceId).then((localUri) => {
        if (!localUri || (seqGuard && !seqGuard())) return;
        targetSignal.update((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, cover: localUri } : entry,
          ),
        );
      });
    }
  };

  const hydrateTrendingCovers = (items: readonly LiveTrendingTag[]) => {
    const urls = items.map((t) => t.previewUrl).filter((u) => u.startsWith("http"));
    prefetchRemoteImages(urls, 8);
    for (const tag of items) {
      if (!tag.previewUrl || !tag.previewUrl.startsWith("http")) continue;
      void resolveCachedImageUrl(tag.previewUrl).then((localUri) => {
        if (!localUri) return;
        trendingTags.update((prev) =>
          prev.map((entry) =>
            entry.id === tag.id
              ? { ...entry, previews: [localUri, entry.previews[1], entry.previews[2]] }
              : entry,
          ),
        );
      });
    }
  };

  const loadFeed = (
    tab: FeedTabKey,
    opts?: { refresh?: boolean; restore?: boolean; onEnter?: boolean },
  ) => {
    if (!backendReady()) return;
    const seq = ++feedSeq;
    feedLoading.set(true);
    feedError.set(null);

    const isRecommend = tab === "recommend";
    const refresh = Boolean(opts?.refresh);
    const restore = Boolean(opts?.restore);
    const onEnter = Boolean(opts?.onEnter) && sharedStore.recommendRefreshOnEnter();

    void fetchFeed(tab, FALLBACK_COVERS, {
      accountId: activeAccountId(),
      refresh,
      restore,
      onEnter,
      batchId: isRecommend && !refresh ? (recommendBatchId() ?? undefined) : undefined,
    })
      .then((res) => {
        if (seq !== feedSeq) return;
        if (isRecommend) {
          if (res.batchId) recommendBatchId.set(res.batchId);
          recommendHasLoaded.set(true);
        }
        if (res.items.length > 0) {
          artworks.set(res.items);
          feedSourceBadge.set(`${res.sourceMethod} · ${res.items.length} 项`);
          const bm = res.items.filter((i) => i.isBookmarked).map((i) => i.id);
          if (bm.length > 0) {
            bookmarkedIds.update((prev) => Array.from(new Set([...prev, ...bm])));
          }
          const fl = res.items.filter((i) => i.authorFollowed).map((i) => i.artistName);
          if (fl.length > 0) {
            followedArtists.update((prev) => Array.from(new Set([...prev, ...fl])));
          }
          hydrateArtworkCovers(res.items, artworks, () => seq === feedSeq);
        }
      })
      .catch((err) => {
        if (seq !== feedSeq) return;
        feedError.set(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (seq === feedSeq) feedLoading.set(false);
      });
  };

  const triggerTabFeed = (
    tabId: string,
    opts?: { refresh?: boolean; restore?: boolean; onEnter?: boolean },
  ) => {
    const feedKey = toFeedTabKey(tabId);
    if (feedKey) {
      loadFeed(feedKey, opts);
    }
    if (tabId === "following" && backendReady() && activeAccountId() > 0) {
      void fetchAuxiliaryRecommendations("artist", {
        accountId: activeAccountId(),
        onEnter: sharedStore.recommendedArtistsRefreshOnEnter(),
      }).catch(() => {});
    }
  };

  const bootOriginalRustBackend = () => {
    if (booted) return;
    booted = true;
    const status = getBackendStatus();
    if (!status.available) {
      backendReady.set(false);
      authLabel.set("离线演示模式");
      return;
    }

    backendReady.set(true);
    authLabel.set("Rust 原版后端 · 已连接");

    void Promise.all([
      fetchAuthStatus().catch(() => ({
        authenticated: false,
        activeAccount: null,
        totalAccounts: 0,
      })),
      sharedStore.hydrate().catch(() => ({
        workspace: sharedStore.activeWorkspace(),
        session: {},
        startupTab: sharedStore.resolveStartupTab(),
      })),
    ]).then(([auth, hydratedState]) => {
      if (auth.authenticated && auth.activeAccount) {
        activeAccountId.set(auth.activeAccount.userId);
        authLabel.set(`Rust 原版后端 · ${auth.activeAccount.userName}`);
      } else {
        activeAccountId.set(0);
        authLabel.set("Rust 原版后端 · 游客模式");
      }

      const startupTab: PtiloNavTabId = userSelectedTab
        ? (selectedNav() as PtiloNavTabId)
        : hydratedState.startupTab;

      if (!userSelectedTab) {
        selectedNav.set(startupTab);
        const browseTabs = sharedStore.resolveTopBarTabs();
        if (browseTabs.some((t) => t.value === startupTab)) {
          selectedTab.set(startupTab);
        }
      }

      triggerTabFeed(startupTab, {
        restore: startupTab === "recommend",
        onEnter: true,
      });
    });

    void fetchTrendingTags(FALLBACK_COVERS)
      .then((tags) => {
        if (tags.length > 0) {
          trendingTags.set(tags);
          hydrateTrendingCovers(tags);
        }
      })
      .catch(() => {});
  };

  bootOriginalRustBackend();

  const openDetail = (id: string) => {
    activeDetailId.set(id);
    detailPage.set(0);
    detailDataOverride.set(null);
    const art = findArtworkById(id);
    if (!art || !backendReady() || art.illustId <= 0) return;
    const seq = ++detailSeq;
    void fetchArtworkDetail(art)
      .then((full) => {
        if (seq !== detailSeq || activeDetailId() !== id) return;
        detailDataOverride.set(full.data);
      })
      .catch(() => {});
  };

  const handleToggleBookmark = (id: string) => {
    const next = !bookmarkedIds().includes(id);
    toggleIn(bookmarkedIds, id);
    const art = findArtworkById(id);
    if (backendReady() && art && art.illustId > 0) {
      void setBookmark(art.illustId, next).catch(() => {
        toggleIn(bookmarkedIds, id);
      });
    }
  };

  const handleToggleFollow = (art: LivePtiloArtwork) => {
    const next = !followedArtists().includes(art.artistName);
    toggleIn(followedArtists, art.artistName);
    if (backendReady() && art.authorId > 0) {
      void setFollow(art.authorId, next).catch(() => {
        toggleIn(followedArtists, art.artistName);
      });
    }
  };

  const handleToggleKeep = (art: LivePtiloArtwork) => {
    toggleIn(keptIds, art.id);
    if (backendReady() && art.illustId > 0) {
      void toggleKeep(art.illustId).catch(() => {
        toggleIn(keptIds, art.id);
      });
    }
  };

  const handleSelectNav = (id: string) => {
    userSelectedTab = true;
    const isChanging = selectedNav() !== id;
    selectedNav.set(id);
    if (topTabs().some((t) => t.value === id)) {
      selectedTab.set(id);
    }
    if (backendReady()) {
      void sharedStore
        .saveSession(sharedStore.activeWorkspaceId(), { activeTab: id })
        .catch(() => {});
    }
    if (isChanging) {
      triggerTabFeed(id, {
        restore: id === "recommend" && !recommendHasLoaded(),
        onEnter: true,
      });
    }
  };

  const handleSwitchWorkspace = (targetWorkspaceId: string) => {
    switcherOpen.set(false);
    void sharedStore
      .switchActiveWorkspace(targetWorkspaceId, { activeTab: selectedNav() })
      .then((res) => {
        selectedNav.set(res.targetTab);
        if (topTabs().some((t) => t.value === res.targetTab)) {
          selectedTab.set(res.targetTab);
        }
      })
      .catch(() => {});
  };

  const pageTitle = () => {
    const nav = selectedNav();
    const match = desktopDestinations().find((d) => d.id === nav);
    if (match) return match.id === "wulfperl" ? "Wulfperl / Skwir" : match.label;
    switch (nav) {
      case "recommend":
        return "推荐";
      case "discover":
        return "发现";
      case "following":
        return "动态";
      case "ranking":
        return "榜单";
      case "search":
        return "搜索";
      case "library":
        return "收藏";
      case "me":
        return "我的";
      case "settings":
        return "设置";
      case "wulfperl":
        return "Wulfperl / Skwir";
      default:
        return "推荐";
    }
  };

  const actions = (): readonly PtiloTopBarActionItem[] => {
    const cfg = topBarConfig();
    const hiddenIds = new Set(
      cfg.topBarActions.filter((r) => r.placement === "hidden").map((r) => r.id),
    );
    const items: PtiloTopBarActionItem[] = [
      {
        id: "theme",
        glyph: "settings",
        label: isDark() ? "浅色" : "深色",
        onPress: handleToggleDarkMode,
      },
      {
        id: "workspace",
        glyph: "layers",
        selected: switcherOpen,
        onPress: () => switcherOpen.update((v) => !v),
      },
    ];
    if (!hiddenIds.has("search") || cfg.showSearchBox) {
      items.push({
        id: "search",
        glyph: "search",
        onPress: () => handleSelectNav("search"),
      });
    }
    return items;
  };

  const renderSearchWorkspace = (compact: boolean) => (
    <PtiloSearchBoardView
      compact={compact}
      isDark={isDark}
      onToggleTheme={handleToggleDarkMode}
      onPressBack={() => handleSelectNav(sharedStore.resolveStartupTab())}
      artworks={artworks}
      bookmarkedIds={bookmarkedIds}
      onToggleBookmark={handleToggleBookmark}
      onOpenDetail={openDetail}
      onSearchRemote={
        backendReady()
          ? async (opts) => {
              const items = await searchWorks(opts, FALLBACK_COVERS);
              searchArtworksCache.set(items);
              hydrateArtworkCovers(items, searchArtworksCache);
              return items;
            }
          : undefined
      }
      mobileCardWidth={mobileCardWidth}
      mobileCardHeight={mobileCardHeight}
    />
  );

  const currentDetailData = (): PtiloArtworkDetailData | null => {
    const art = activeDetailArtwork();
    if (!art) return null;
    const override = detailDataOverride();
    if (override && override.id === art.id) return override;
    return buildBaseDetailData(art);
  };

  return (
    <View
      class="flex-1 relative"
      style={{ backgroundColor: bg() }}
      onLayout={(e) => {
        if (e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - viewportWidth()) > 4) {
          viewportWidth.set(e.bounds.size.width);
        }
      }}
    >
      {/* Full-screen 1:1 Bento Image Detail Page (both Mobile & Desktop) */}
      {currentDetailData() && activeDetailArtwork() ? (
        <View class="flex-1" style={{ paddingTop: isCompact() ? 32 : 0 }}>
          <PtiloImageDetailPage
            artwork={currentDetailData()!}
            activePage={detailPage}
            isBookmarked={() => bookmarkedIds().includes(activeDetailArtwork()!.id)}
            isFollowed={() => followedArtists().includes(activeDetailArtwork()!.artistName)}
            isKept={() => keptIds().includes(activeDetailArtwork()!.id)}
            selectedTags={selectedDetailTags}
            isDark={isDark}
            wideLayout={!isCompact()}
            onSelectPage={(p) => detailPage.set(p)}
            onToggleBookmark={() => handleToggleBookmark(activeDetailArtwork()!.id)}
            onToggleFollow={() => handleToggleFollow(activeDetailArtwork()!)}
            onToggleKeep={() => handleToggleKeep(activeDetailArtwork()!)}
            onToggleTag={(t) => toggleIn(selectedDetailTags, t)}
            onClose={() => {
              activeDetailId.set(null);
              detailDataOverride.set(null);
            }}
          />
        </View>
      ) : isCompact() ? (
        /* ============ MOBILE RESPONSIVE SHELL (< 760px) ============ */
        <View class="flex-1 flex-col relative" style={{ backgroundColor: panelBg() }}>
          {selectedNav() === "search" ? (
            <View class="flex-1">
              {renderSearchWorkspace(true)}
            </View>
          ) : selectedNav() === "wulfperl" ? (
            <View class="flex-1 pb-[88px]">
              <WulfperlSkwirTabView
                compact={true}
                isDark={isDark}
                onToggleTheme={handleToggleDarkMode}
              />
            </View>
          ) : (
            <View class="flex-1 flex-col">
              <View
                class="px-[14px] pb-[10px] flex-row items-center justify-between"
                style={{
                  paddingTop: 42,
                  backgroundColor: bg(),
                  borderBottomWidth: 1,
                  borderBottomColor: isDark() ? "rgba(255,255,255,0.08)" : "rgba(24,26,31,0.08)",
                }}
              >
                <View class="flex-row items-center gap-[10px]">
                  <View
                    class="w-[32px] h-[32px] rounded-[11px] items-center justify-center"
                    style={{
                      backgroundColor: isDark() ? "rgba(49,134,255,0.22)" : "rgba(49,134,255,0.14)",
                    }}
                  >
                    <VenireGlyph
                      name="sparkle"
                      size={17}
                      color={() => (isDark() ? "#8AAEFF" : "#2B6BE6")}
                    />
                  </View>
                  <View class="flex-col">
                    <Text
                      class="text-[19px] leading-[22px] font-extrabold"
                      style={{ color: textPrimary() }}
                    >
                      {pageTitle()}
                    </Text>
                    <Text
                      class="text-[11px] leading-[14px]"
                      style={{ color: textMuted() }}
                    >
                      {`${activeWorkspace().name} · ${authLabel()}`}
                    </Text>
                  </View>
                </View>

                <View class="flex-row items-center gap-[8px]">
                  <View
                    role="button"
                    onPress={handleToggleDarkMode}
                    class="h-[34px] px-[11px] rounded-full items-center justify-center"
                    style={{ backgroundColor: surfaceHigh() }}
                  >
                    <Text
                      class="text-[12px] leading-[16px] font-bold"
                      style={{ color: textPrimary() }}
                    >
                      {isDark() ? "浅色" : "深色"}
                    </Text>
                  </View>
                  <View
                    role="button"
                    testID="mobile-search-btn"
                    accessibilityLabel="搜索"
                    onPress={() => handleSelectNav("search")}
                    class="w-[34px] h-[34px] rounded-full items-center justify-center"
                    style={{ backgroundColor: surfaceHigh() }}
                  >
                    <VenireGlyph name="search" size={16} color={textPrimary} />
                  </View>
                </View>
              </View>

              <Scroll class="flex-1">
                <View class="px-[14px] pt-[20px] pb-[106px] gap-[18px]">
                  <View class="gap-[10px]">
                    <Text
                      class="text-[15px] leading-[20px] font-extrabold"
                      style={{ color: textPrimary() }}
                    >
                      热度标签
                    </Text>
                    <Scroll horizontal={true}>
                      <View class="flex-row gap-[10px] pr-[14px]">
                        {trendingTags().map((tag) => (
                          <PtiloTrendingTagCard
                            zh={tag.zh}
                            jp={tag.jp}
                            previews={tag.previews}
                            accentFamily={tag.family}
                            width={168}
                            height={88}
                            isDark={isDark}
                            onPress={() => handleSelectNav("search")}
                          />
                        ))}
                      </View>
                    </Scroll>
                  </View>

                  <View class="gap-[10px]">
                    <View class="flex-row items-center justify-between">
                      <Text
                        class="text-[15px] leading-[20px] font-extrabold"
                        style={{ color: textPrimary() }}
                      >
                        当前最热
                      </Text>
                      <Text
                        class="text-[11px] leading-[15px]"
                        style={{ color: textMuted() }}
                      >
                        {feedLoading()
                          ? "正在拉取原版后端…"
                          : feedError()
                            ? `已回退演示数据`
                            : feedSourceBadge() || "轻触打开 1:1 Bento 详情"}
                      </Text>
                    </View>

                    <View class="flex-row flex-wrap gap-[10px]">
                      {artworks().map((art) => (
                        <PtiloOverlayArtworkCard
                          artwork={art}
                          width={mobileCardWidth()}
                          height={mobileCardHeight()}
                          bookmarked={() => bookmarkedIds().includes(art.id)}
                          isDark={isDark}
                          onOpenDetail={() => openDetail(art.id)}
                          onToggleBookmark={() => handleToggleBookmark(art.id)}
                        />
                      ))}
                    </View>
                  </View>
                </View>
              </Scroll>
            </View>
          )}

          {selectedNav() !== "search" ? (
            <VenireEnergyFloatingDock
              destinations={mobileDockTabs()}
              activeId={selectedNav}
              onSelect={handleSelectNav}
              isDark={isDark}
              workspaceShort={() => activeWorkspace().icon}
              workspaceAccent={() => activeWorkspace().accentColorHex}
              onPressWorkspace={() => switcherOpen.update((v) => !v)}
              bottomInset={20}
            />
          ) : null}
        </View>
      ) : (
        /* ============ DESKTOP SHELL (>= 760px) ============ */
        <View class="flex-1 flex-row">
          {selectedNav() === "search" ? (
            <PtiloExpressiveSlimRail
              destinations={desktopDestinations()}
              workspaceIcon={() => activeWorkspace().icon}
              selectedId={selectedNav}
              onSelect={handleSelectNav}
              isDark={isDark}
              onToggleTheme={handleToggleDarkMode}
              onOpenWorkspaceSwitcher={() => switcherOpen.update((v) => !v)}
            />
          ) : (
            <View class="flex-col h-full">
              <View class="flex-1">
                <VenireSidebar
                  destinations={desktopDestinations()}
                  selectedId={selectedNav}
                  onSelect={handleSelectNav}
                  workspaces={sidebarWorkspaces()}
                  activeWorkspaceId={activeWorkspaceId}
                  onSelectWorkspace={handleSwitchWorkspace}
                  onManageWorkspaces={() => switcherOpen.update((v) => !v)}
                  expanded={sidebarExpanded}
                  onToggleExpand={handleToggleSidebarExpanded}
                  isDark={isDark}
                />
              </View>

              <VenireSidebarWorkspaceBubbles
                items={bubbles()}
                activeWorkspaceId={activeBubbleId}
                barState={bubbleBarState}
                sidebarExpanded={sidebarExpanded}
                isDark={isDark}
                onSelectWorkspace={(id) => {
                  activeBubbleId.set(id);
                  if (id === "artist:wlop") {
                    const first = artworks()[0];
                    if (first) openDetail(first.id);
                  } else if (id === "special:search") {
                    handleSelectNav("search");
                  }
                }}
                onDismissWorkspace={(id) =>
                  bubbles.update((prev) => prev.filter((b) => b.workspaceId !== id))
                }
                onToggleExpandedBar={() =>
                  bubbleBarState.update((s) => (s === "expanded" ? "collapsed" : "expanded"))
                }
              />
            </View>
          )}

          <View class="flex-1 flex-col overflow-hidden" style={{ backgroundColor: panelBg() }}>
            {selectedNav() === "search" ? (
              renderSearchWorkspace(false)
            ) : selectedNav() === "wulfperl" ? (
              <WulfperlSkwirTabView
                compact={false}
                isDark={isDark}
                onToggleTheme={handleToggleDarkMode}
              />
            ) : (
              <View class="flex-1 flex-col overflow-hidden">
                <PtiloTopBar
                  title={pageTitle}
                  badgeIcon={() =>
                    selectedNav() === "search"
                      ? "search"
                      : selectedTab() === "ranking"
                        ? "leaderboard"
                        : selectedTab() === "recommend"
                          ? "sparkle"
                          : "apps"
                  }
                  badgeFamily={() =>
                    selectedNav() === "search" || selectedTab() === "ranking"
                      ? "yellow"
                      : "blue"
                  }
                  isDark={isDark}
                  tabs={topTabs()}
                  selectedTab={selectedTab}
                  onSelectTab={(t) => handleSelectNav(t)}
                  actions={actions()}
                />

                <Scroll class="flex-1">
                  <View class="p-[16px] gap-[18px]">
                    {/* Compact Rust backend status bar */}
                    <View class="flex-row items-center justify-between gap-[8px]">
                      <View class="flex-row items-center gap-[8px]">
                        <View
                          class="w-[8px] h-[8px] rounded-full"
                          style={{ backgroundColor: backendReady() ? "#00B853" : "#FFCA00" }}
                        />
                        <Text
                          class="text-[12px] leading-[16px] font-semibold"
                          style={{ color: textMuted() }}
                        >
                          {authLabel()}
                        </Text>
                        {feedSourceBadge() ? (
                          <Text
                            class="text-[11px] leading-[15px]"
                            style={{ color: textMuted() }}
                          >
                            {`· ${feedSourceBadge()}`}
                          </Text>
                        ) : null}
                      </View>
                      <View
                        role="button"
                        onPress={() => {
                          const feedKey = toFeedTabKey(selectedNav()) ?? "recommend";
                          loadFeed(feedKey, { refresh: true });
                        }}
                        class="h-[26px] px-[10px] rounded-full items-center justify-center"
                        style={{ backgroundColor: surfaceHigh() }}
                      >
                        <Text
                          class="text-[11px] leading-[14px] font-bold"
                          style={{ color: textPrimary() }}
                        >
                          {feedLoading() ? "刷新中…" : "刷新"}
                        </Text>
                      </View>
                    </View>

                    <View class="gap-[10px]">
                      <Text
                        class="text-[15px] leading-[20px] font-extrabold"
                        style={{ color: textPrimary() }}
                      >
                        热度标签
                      </Text>
                      <View class="flex-row flex-wrap gap-[10px]">
                        {trendingTags().map((tag) => (
                          <PtiloTrendingTagCard
                            zh={tag.zh}
                            jp={tag.jp}
                            previews={tag.previews}
                            accentFamily={tag.family}
                            isDark={isDark}
                            onPress={() => handleSelectNav("search")}
                          />
                        ))}
                      </View>
                    </View>

                    <View class="gap-[10px]">
                      <View class="flex-row items-center justify-between">
                        <Text
                          class="text-[15px] leading-[20px] font-extrabold"
                          style={{ color: textPrimary() }}
                        >
                          当前最热
                        </Text>
                        {feedError() ? (
                          <Text
                            class="text-[11px] leading-[15px]"
                            style={{ color: "#FF8A80" }}
                          >
                            {`后端提示: ${feedError()}`}
                          </Text>
                        ) : null}
                      </View>
                      <View
                        class="flex-row flex-wrap"
                        style={{ gap: sharedStore.cardGridSpacingDp() }}
                      >
                        {artworks().map((art) => (
                          <PtiloOverlayArtworkCard
                            artwork={art}
                            bookmarked={() => bookmarkedIds().includes(art.id)}
                            isDark={isDark}
                            onOpenDetail={() => openDetail(art.id)}
                            onToggleBookmark={() => handleToggleBookmark(art.id)}
                          />
                        ))}
                      </View>
                    </View>
                  </View>
                </Scroll>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Workspace Switcher Anchored Popover (shared Desktop & Mobile) */}
      <VenireWorkspaceSwitcherPopover
        workspaces={popoverWorkspaces()}
        activeWorkspaceId={activeWorkspaceId}
        isDark={isDark}
        open={switcherOpen}
        panelWidth={isCompact() ? Math.min(344, Math.max(280, viewportWidth() - 28)) : 336}
        anchorLeft={isCompact() ? 14 : 16}
        anchorTop={isCompact() ? 420 : 56}
        showScrim={true}
        onSelectWorkspace={handleSwitchWorkspace}
        onDismiss={() => switcherOpen.set(false)}
      />
    </View>
  );
}

mount(App);
