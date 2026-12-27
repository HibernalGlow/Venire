/**
 * Assembled Venire / Ptilo NSH Interactive Demo.
 * Wires together ALL verified 1:1 atomic component families:
 * - `chrome/`  (`PtiloTopBar` + `VenireSegmentedBar` + `VenireEnergyHeaderHorizon`)
 * - `sidebar/` (`VenireSidebar`)
 * - `bubbles/` (`VenireSidebarWorkspaceBubbles` + `VenireWorkspaceSwitcherPopover`)
 * - `cards/`   (`PtiloTrendingTagCard` + `PtiloOverlayArtworkCard`)
 * - `detail/`  (`PtiloImageDetailPage` — opens when tapping any artwork card)
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import {
  VenireSidebarWorkspaceBubbles,
  VenireWorkspaceSwitcherPopover,
  type BubbleBarVisualState,
  type VenireSwitcherWorkspaceItem,
  type WorkspaceBubbleItem,
} from "../packages/venire-ui/src/components/bubbles";
import {
  PtiloOverlayArtworkCard,
  PtiloTrendingTagCard,
  type PtiloOverlayArtworkData,
} from "../packages/venire-ui/src/components/cards";
import {
  PtiloTopBar,
  type PtiloTopBarActionItem,
  type VenireSegmentOption,
} from "../packages/venire-ui/src/components/chrome";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../packages/venire-ui/src/components/detail";
import {
  VenireSidebar,
  type VenireSidebarDestinationSpec,
} from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { VenireSidebarWorkspaceSpec } from "../packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader";
import coverMain from "./FeedCardsShowcase_cover_main.png";
import tagA from "./FeedCardsShowcase_tag_a.png";
import tagB from "./FeedCardsShowcase_tag_b.png";
import tagC from "./FeedCardsShowcase_tag_c.png";

type TopTabId = "recommend" | "discover" | "ranking";

const DESTINATIONS: readonly VenireSidebarDestinationSpec[] = [
  { id: "recommend", label: "推荐", glyph: "sparkle", group: "探索", family: "blue" },
  { id: "discover", label: "发现", glyph: "apps", group: "探索", family: "blue" },
  { id: "ranking", label: "榜单", glyph: "leaderboard", group: "探索", family: "yellow" },
  { id: "search", label: "搜索", glyph: "search", group: "探索", family: "yellow" },
  { id: "library", label: "收藏", glyph: "heart", group: "个人资产", family: "violet" },
  { id: "quickReview", label: "回顾", glyph: "play", group: "个人资产", family: "red" },
];

const SIDEBAR_WORKSPACES: readonly VenireSidebarWorkspaceSpec[] = [
  { id: "ptilo", name: "Ptilo", iconText: "PT", subtitle: "Pixiv 独立空间", accentColor: "#3186FF", pinned: true },
  { id: "booruflow", name: "BooruFlow", iconText: "BF", subtitle: "Booru 多图源空间", accentColor: "#00B853" },
  { id: "unified", name: "Unified", iconText: "UN", subtitle: "多源联合空间", accentColor: "#FFCA00" },
];

const POPOVER_WORKSPACES: readonly VenireSwitcherWorkspaceItem[] = [
  { id: "ptilo", name: "Ptilo", iconText: "PT", subtitle: "Pixiv 独立空间", badgeText: "1源", accentColor: "#3186FF", pinned: true },
  { id: "booruflow", name: "BooruFlow", iconText: "BF", subtitle: "Booru 多图源空间", badgeText: "6源", accentColor: "#00B853" },
  { id: "unified", name: "Unified", iconText: "UN", subtitle: "多源联合空间", badgeText: "联合", accentColor: "#FFCA00" },
];

const INITIAL_BUBBLES: readonly WorkspaceBubbleItem[] = [
  { workspaceId: "artist:wlop", displayTitle: "WLOP", kind: "artist", artistId: "wlop", itemCount: 42 },
  { workspaceId: "novel:rezero", displayTitle: "Re:Zero 第八章", kind: "novel", progress: 0.68 },
  { workspaceId: "special:search", displayTitle: "全局搜索", kind: "specialPanel", specialPanelKind: "search" },
];

const TOP_TABS: readonly VenireSegmentOption<TopTabId>[] = [
  { value: "recommend", label: "推荐", icon: "sparkle" },
  { value: "discover", label: "发现", icon: "compass" },
  { value: "ranking", label: "榜单", icon: "ranking" },
];

const TRENDING_TAGS = [
  { id: "orig", zh: "原创", jp: "#オリジナル", previews: [tagA, tagB, tagC], family: "blue" as const },
  { id: "scenery", zh: "风景", jp: "#風景", previews: [tagB, tagC, tagA], family: "cyan" as const },
  { id: "girl", zh: "女孩子", jp: "#女の子", previews: [tagC, tagA, tagB], family: "red" as const },
  { id: "arknights", zh: "明日方舟", jp: "#アークナイツ", previews: [tagA, tagC, tagB], family: "yellow" as const },
];

const ARTWORKS: readonly PtiloOverlayArtworkData[] = [
  {
    id: "illust:124883210",
    title: "晨雾中的白面鸮与玻璃花房",
    artistName: "白面鸮工房",
    artistRelation: "followed",
    bookmarkCount: 4180,
    cover: coverMain,
    pageCount: 3,
    tags: [{ name: "白面鸮", kind: "favorite" }, { name: "厚涂", kind: "favorite" }, { name: "明日方舟" }],
  },
  {
    id: "illust:124883211",
    title: "雨夜霓虹站台与最后一班电车",
    artistName: "夜轨",
    artistRelation: "none",
    bookmarkCount: 3300,
    cover: tagB,
    pageCount: 4,
    hasSeries: true,
    tags: [{ name: "风景" }, { name: "赛博" }, { name: "雨夜" }],
  },
  {
    id: "illust:124883212",
    title: "海岸物语 第4话 漫画特辑",
    artistName: "墨叶",
    artistRelation: "followed",
    bookmarkCount: 5120,
    cover: tagC,
    pageCount: 12,
    tags: [{ name: "漫画" }, { name: "日常" }, { name: "海岸" }],
  },
  {
    id: "illust:124883213",
    title: "玻璃花房里的微风与白昼",
    artistName: "汐月",
    artistRelation: "none",
    bookmarkCount: 1850,
    cover: tagA,
    pageCount: 2,
    tags: [{ name: "厚涂", kind: "favorite" }, { name: "原创" }],
  },
];

function toDetailData(art: PtiloOverlayArtworkData): PtiloArtworkDetailData {
  return {
    id: art.id,
    title: art.title,
    artistName: art.artistName,
    artistHandle: `@${art.artistName.toLowerCase()}`,
    artistInitial: Array.from(art.artistName)[0] ?? "画",
    artistAccentHex: art.artistRelation === "followed" ? "#3186FF" : "#00B853",
    pageCount: art.pageCount ?? 1,
    likes: art.bookmarkCount,
    bookmarks: Math.round(art.bookmarkCount * 0.72),
    views: art.bookmarkCount * 9,
    resolution: "2400×3200",
    publishDate: "12-18",
    sourceLabel: "Pixiv",
    description:
      "清晨五点的玻璃温室里，雾气沿着铁艺拱门缓缓散开。点击底部缩略图切换分页，或轻触标签筛选。",
    pageColors: ["#3E513B", "#2C4E5A", "#4A5B2A"],
    tags: [
      ...(art.tags ?? []).map((t) => ({
        label: t.name,
        tone: (t.kind === "favorite" ? "favorite" : "normal") as "favorite" | "normal",
      })),
      { label: "明日方舟", tone: "accent" as const },
      { label: "AI屏蔽", tone: "blocked" as const },
    ],
    comments: [
      { id: "c1", author: "夜轨", timestamp: "2小时前", text: "光影层次太舒服了，逆光处理很有空气感！" },
      { id: "c2", author: "墨叶", timestamp: "5小时前", text: "色彩收敛得很耐看，收藏慢慢学习。" },
    ],
  };
}

function App() {
  const isDark = signal(true);
  const selectedNav = signal("discover");
  const selectedTab = signal<TopTabId>("discover");
  const sidebarExpanded = signal(true);
  const activeWorkspaceId = signal("ptilo");
  const switcherOpen = signal(false);
  const bubbles = signal<readonly WorkspaceBubbleItem[]>(INITIAL_BUBBLES);
  const activeBubbleId = signal<string | null>("artist:wlop");
  const bubbleBarState = signal<BubbleBarVisualState>("collapsed");
  const bookmarkedIds = signal<readonly string[]>(["illust:124883211", "illust:124883212"]);
  const followedArtists = signal<readonly string[]>(["白面鸮工房", "墨叶"]);
  const keptIds = signal<readonly string[]>([]);
  const activeDetailId = signal<string | null>(null);
  const detailPage = signal(0);
  const selectedDetailTags = signal<readonly string[]>([]);

  const bg = () => (isDark() ? "#000000" : "#FFFFFF");
  const panelBg = () => (isDark() ? "#0D0E10" : "#F7F8FA");
  const textPrimary = () => (isDark() ? "#F2F3F5" : "#181A1F");
  const textMuted = () => (isDark() ? "#8E939D" : "#5B606B");
  const activeDetailArtwork = () =>
    ARTWORKS.find((a) => a.id === activeDetailId()) ?? null;

  const toggleIn = (
    sig: { update(fn: (v: readonly string[]) => readonly string[]): void },
    id: string,
  ) => {
    sig.update((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const actions: readonly PtiloTopBarActionItem[] = [
    {
      id: "theme",
      glyph: "palette",
      label: isDark() ? "浅色" : "深色",
      onPress: () => isDark.update((v) => !v),
    },
    {
      id: "workspace",
      glyph: "workspace",
      selected: switcherOpen,
      onPress: () => switcherOpen.update((v) => !v),
    },
    {
      id: "search",
      glyph: "search",
      onPress: () => selectedNav.set("search"),
    },
  ];

  return (
    <View class="flex-1 flex-row relative" style={{ backgroundColor: bg() }}>
      {/* Left Desktop VenireSidebar + Workspace Bubbles */}
      <View class="flex-col h-full">
        <View class="flex-1">
          <VenireSidebar
            destinations={DESTINATIONS}
            selectedId={selectedNav}
            onSelect={(id) => {
              selectedNav.set(id);
              if (id === "recommend" || id === "discover" || id === "ranking") {
                selectedTab.set(id);
              }
            }}
            workspaces={SIDEBAR_WORKSPACES}
            activeWorkspaceId={activeWorkspaceId}
            onSelectWorkspace={(id) => activeWorkspaceId.set(id)}
            onManageWorkspaces={() => switcherOpen.update((v) => !v)}
            expanded={sidebarExpanded}
            onToggleExpand={() => sidebarExpanded.update((v) => !v)}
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
              activeDetailId.set(ARTWORKS[0].id);
              detailPage.set(0);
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

      {/* Main Content Panel: Either Feed (TopBar + Cards) or 1:1 Bento Image Detail Page */}
      <View
        class="flex-1 flex-col overflow-hidden"
        style={{ backgroundColor: panelBg() }}
      >
        {activeDetailArtwork() ? (
          <PtiloImageDetailPage
            artwork={toDetailData(activeDetailArtwork()!)}
            activePage={detailPage}
            isBookmarked={() => bookmarkedIds().includes(activeDetailArtwork()!.id)}
            isFollowed={() => followedArtists().includes(activeDetailArtwork()!.artistName)}
            isKept={() => keptIds().includes(activeDetailArtwork()!.id)}
            selectedTags={selectedDetailTags}
            isDark={isDark}
            wideLayout={false}
            onSelectPage={(p) => detailPage.set(p)}
            onToggleBookmark={() => toggleIn(bookmarkedIds, activeDetailArtwork()!.id)}
            onToggleFollow={() => toggleIn(followedArtists, activeDetailArtwork()!.artistName)}
            onToggleKeep={() => toggleIn(keptIds, activeDetailArtwork()!.id)}
            onToggleTag={(t) => toggleIn(selectedDetailTags, t)}
            onClose={() => activeDetailId.set(null)}
          />
        ) : (
          <View class="flex-1 flex-col">
            <PtiloTopBar
              title={() =>
                selectedTab() === "recommend"
                  ? "推荐"
                  : selectedTab() === "ranking"
                    ? "榜单"
                    : "发现"
              }
              badgeIcon={() =>
                selectedTab() === "ranking" ? "ranking" : "compass"
              }
              badgeFamily={() =>
                selectedTab() === "ranking" ? "yellow" : "blue"
              }
              isDark={isDark}
              tabs={TOP_TABS}
              selectedTab={selectedTab}
              onSelectTab={(t) => {
                selectedTab.set(t);
                selectedNav.set(t);
              }}
              actions={actions}
            />

            <Scroll class="flex-1">
              <View class="p-[16px] gap-[18px]">
                <View class="gap-[10px]">
                  <Text
                    class="text-[15px] leading-[20px] font-extrabold"
                    style={{ color: textPrimary() }}
                  >
                    热度标签
                  </Text>
                  <View class="flex-row flex-wrap gap-[10px]">
                    {TRENDING_TAGS.map((tag) => (
                      <PtiloTrendingTagCard
                        zh={tag.zh}
                        jp={tag.jp}
                        previews={tag.previews}
                        accentFamily={tag.family}
                        isDark={isDark}
                        onPress={() => selectedNav.set("search")}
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
                    <Text
                      class="text-[12px] leading-[16px]"
                      style={{ color: textMuted() }}
                    >
                      轻触卡片打开 1:1 详情页
                    </Text>
                  </View>
                  <View class="flex-row flex-wrap gap-[12px]">
                    {ARTWORKS.map((art) => (
                      <PtiloOverlayArtworkCard
                        artwork={art}
                        bookmarked={() => bookmarkedIds().includes(art.id)}
                        isDark={isDark}
                        onOpenDetail={() => {
                          activeDetailId.set(art.id);
                          detailPage.set(0);
                        }}
                        onToggleBookmark={() => toggleIn(bookmarkedIds, art.id)}
                      />
                    ))}
                  </View>
                </View>
              </View>
            </Scroll>
          </View>
        )}
      </View>

      {/* Desktop Anchored Workspace Switcher Popover */}
      <VenireWorkspaceSwitcherPopover
        workspaces={POPOVER_WORKSPACES}
        activeWorkspaceId={activeWorkspaceId}
        isDark={isDark}
        open={switcherOpen}
        anchorLeft={16}
        anchorTop={56}
        showScrim={true}
        onSelectWorkspace={(id) => {
          activeWorkspaceId.set(id);
          switcherOpen.set(false);
        }}
        onDismiss={() => switcherOpen.set(false)}
      />
    </View>
  );
}

mount(App);
