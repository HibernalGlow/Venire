/**
 * Assembled Venire / Ptilo NSH Responsive Interactive Demo (Desktop + Mobile).
 *
 * Automatically adapts via `onLayout` viewport width (`< 760px` -> Mobile, `>= 760px` -> Desktop):
 * - Desktop (`>= 760px`): `VenireSidebar` + `VenireSidebarWorkspaceBubbles` + `PtiloTopBar`
 *   + 4-col `PtiloOverlayArtworkCard` feed + `VenireWorkspaceSwitcherPopover`
 * - Mobile (`< 760px`): Compact mobile header + horizontal `PtiloTrendingTagCard` strip
 *   + 2-col responsive `PtiloOverlayArtworkCard` grid + `VenireEnergyFloatingDock` (64dp pill dock
 *   + floating `PT` workspace switcher orb) + full-screen 1:1 `PtiloImageDetailPage`
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import { platform } from "os";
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
import { PtiloSearchBoardView } from "./PtiloSearchBoardView";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../packages/venire-ui/src/components/detail";
import { VenireGlyph } from "../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  VenireEnergyFloatingDock,
  type VenireMobileDockDestination,
} from "../packages/venire-ui/src/components/mobile";
import {
  VenireSidebar,
  type VenireSidebarDestinationSpec,
} from "../packages/venire-ui/src/components/sidebar/VenireSidebar";
import type { VenireSidebarWorkspaceSpec } from "../packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader";
import coverMain from "./assets/art_0.jpg";
import tagA from "./assets/art_1.jpg";
import tagB from "./assets/art_2.jpg";
import tagC from "./assets/art_3.jpg";

type TopTabId = "recommend" | "discover" | "ranking";

const DESTINATIONS: readonly VenireSidebarDestinationSpec[] = [
  { id: "recommend", label: "推荐", glyph: "sparkle", group: "探索", family: "blue" },
  { id: "discover", label: "发现", glyph: "apps", group: "探索", family: "blue" },
  { id: "ranking", label: "榜单", glyph: "leaderboard", group: "探索", family: "yellow" },
  { id: "search", label: "搜索", glyph: "search", group: "探索", family: "yellow" },
  { id: "library", label: "收藏", glyph: "heart", group: "个人资产", family: "violet" },
  { id: "quickReview", label: "回顾", glyph: "play", group: "个人资产", family: "red" },
];

const MOBILE_DOCK_TABS: readonly VenireMobileDockDestination[] = [
  { id: "recommend", label: "推荐", glyph: "sparkle", family: "blue" },
  { id: "discover", label: "发现", glyph: "apps", family: "blue" },
  { id: "ranking", label: "榜单", glyph: "leaderboard", family: "yellow" },
  { id: "library", label: "我的", glyph: "heart", family: "violet" },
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
  { value: "recommend", label: "推荐", glyph: "sparkle", family: "blue" },
  { value: "discover", label: "发现", glyph: "apps", family: "blue" },
  { value: "ranking", label: "榜单", glyph: "leaderboard", family: "yellow" },
];

const TRENDING_TAGS = [
  { id: "orig", zh: "原创", jp: "#オリジナル", previews: [tagA, tagB, tagC], family: "blue" as const },
  { id: "scenery", zh: "风景", jp: "#風景", previews: [tagB, tagC, tagA], family: "green" as const },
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
    tags: (() => {
      const base: Array<{
        label: string;
        tone: "favorite" | "accent" | "normal" | "blocked";
      }> = (art.tags ?? []).map((t) => ({
        label: t.name,
        tone: t.kind === "favorite" ? "favorite" : "normal",
      }));
      const idx = base.findIndex((t) => t.label === "明日方舟");
      if (idx >= 0) {
        base[idx] = { label: "明日方舟", tone: "accent" };
      } else {
        base.push({ label: "明日方舟", tone: "accent" });
      }
      base.push({ label: "AI屏蔽", tone: "blocked" });
      return base;
    })(),
    comments: [
      { id: "c1", author: "夜轨", timestamp: "2小时前", text: "光影层次太舒服了，逆光处理很有空气感！" },
      { id: "c2", author: "墨叶", timestamp: "5小时前", text: "色彩收敛得很耐看，收藏慢慢学习。" },
    ],
  };
}

/**
 * Slim Expressive olive-green desktop rail matching
 * `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`.
 */
function PtiloExpressiveSlimRail(props: {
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

  const items: readonly { id: string; label: string; glyph: "sparkle" | "apps" | "leaderboard" | "search" | "heart" | "sliders" }[] = [
    { id: "recommend", label: "推荐", glyph: "sparkle" },
    { id: "discover", label: "发现", glyph: "apps" },
    { id: "ranking", label: "榜单", glyph: "leaderboard" },
    { id: "search", label: "搜索", glyph: "search" },
    { id: "library", label: "我的", glyph: "heart" },
  ];

  return (
    <View
      class="w-[60px] h-full flex-col items-center justify-between py-[12px] shrink-0"
      style={{
        backgroundColor: railBg(),
        borderRightWidth: 1,
        borderRightColor: railBorder(),
      }}
    >
      {/* Top P emblem + primary nav items */}
      <View class="flex-col items-center gap-[8px]">
        <View
          role="button"
          accessibilityLabel="切换工作区"
          onPress={props.onOpenWorkspaceSwitcher}
          class="w-[38px] h-[38px] rounded-[12px] items-center justify-center mb-[6px]"
          style={{ backgroundColor: pillBg() }}
        >
          <Text class="text-[19px] leading-[22px] font-extrabold" style={{ color: accent() }}>
            P
          </Text>
        </View>

        {items.map((item) => {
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

      {/* Bottom avatar + theme/layout icons */}
      <View class="flex-col items-center gap-[10px]">
        <View
          role="button"
          accessibilityLabel="切换明暗主题"
          onPress={props.onToggleTheme}
          class="w-[36px] h-[36px] rounded-full items-center justify-center"
          style={{ backgroundColor: activeBg(), borderWidth: 1, borderColor: accent() }}
        >
          <Text class="text-[11px] leading-[14px] font-extrabold" style={{ color: accent() }}>
            PT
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
          accessibilityLabel="返回发现页"
          onPress={() => props.onSelect("discover")}
          class="w-[36px] h-[34px] rounded-[10px] items-center justify-center"
        >
          <VenireGlyph name="sidebar" size={16} color={iconIdle} />
        </View>
      </View>
    </View>
  );
}

function App() {
  // Use native OS to pick initial viewport before first onLayout callback
  const isMobileOs = platform() === "ios" || platform() === "android";
  const viewportWidth = signal(isMobileOs ? 390 : 1180);
  const isCompact = () => viewportWidth() < 760;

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
  const surfaceHigh = () => (isDark() ? "#1E2024" : "#E7E9EE");
  const textPrimary = () => (isDark() ? "#F2F3F5" : "#181A1F");
  const textMuted = () => (isDark() ? "#8E939D" : "#5B606B");
  const activeDetailArtwork = () =>
    ARTWORKS.find((a) => a.id === activeDetailId()) ?? null;
  const activeWorkspace = () =>
    POPOVER_WORKSPACES.find((w) => w.id === activeWorkspaceId()) ?? POPOVER_WORKSPACES[0];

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

  const pageTitle = () =>
    selectedNav() === "recommend"
      ? "推荐"
      : selectedNav() === "ranking"
        ? "榜单"
        : selectedNav() === "search"
          ? "搜索"
          : selectedNav() === "library"
            ? "我的"
            : "发现";

  const actions: readonly PtiloTopBarActionItem[] = [
    {
      id: "theme",
      glyph: "settings",
      label: isDark() ? "浅色" : "深色",
      onPress: () => isDark.update((v) => !v),
    },
    {
      id: "workspace",
      glyph: "layers",
      selected: switcherOpen,
      onPress: () => switcherOpen.update((v) => !v),
    },
    {
      id: "search",
      glyph: "search",
      onPress: () => selectedNav.set("search"),
    },
  ];

  const renderSearchWorkspace = (compact: boolean) => (
    <PtiloSearchBoardView
      compact={compact}
      isDark={isDark}
      onToggleTheme={() => isDark.update((v) => !v)}
      onPressBack={() => selectedNav.set("discover")}
      artworks={ARTWORKS}
      bookmarkedIds={bookmarkedIds}
      onToggleBookmark={(id) => toggleIn(bookmarkedIds, id)}
      onOpenDetail={(id) => {
        activeDetailId.set(id);
        detailPage.set(0);
      }}
      mobileCardWidth={mobileCardWidth}
      mobileCardHeight={mobileCardHeight}
    />
  );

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
      {activeDetailArtwork() ? (
        <View class="flex-1" style={{ paddingTop: isCompact() ? 32 : 0 }}>
          <PtiloImageDetailPage
            artwork={toDetailData(activeDetailArtwork()!)}
            activePage={detailPage}
            isBookmarked={() => bookmarkedIds().includes(activeDetailArtwork()!.id)}
            isFollowed={() => followedArtists().includes(activeDetailArtwork()!.artistName)}
            isKept={() => keptIds().includes(activeDetailArtwork()!.id)}
            selectedTags={selectedDetailTags}
            isDark={isDark}
            wideLayout={!isCompact()}
            onSelectPage={(p) => detailPage.set(p)}
            onToggleBookmark={() => toggleIn(bookmarkedIds, activeDetailArtwork()!.id)}
            onToggleFollow={() => toggleIn(followedArtists, activeDetailArtwork()!.artistName)}
            onToggleKeep={() => toggleIn(keptIds, activeDetailArtwork()!.id)}
            onToggleTag={(t) => toggleIn(selectedDetailTags, t)}
            onClose={() => activeDetailId.set(null)}
          />
        </View>
      ) : isCompact() ? (
        /* ============ MOBILE RESPONSIVE SHELL (< 760px) ============ */
        <View class="flex-1 flex-col relative" style={{ backgroundColor: panelBg() }}>
          {selectedNav() === "search" ? (
            <View class="flex-1">
              {renderSearchWorkspace(true)}
            </View>
          ) : (
          <View class="flex-1 flex-col">
          {/* Compact Mobile Header (respects Android status bar inset) */}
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
                  {`${activeWorkspace().name} · ${activeWorkspace().subtitle}`}
                </Text>
              </View>
            </View>

            <View class="flex-row items-center gap-[8px]">
              <View
                role="button"
                onPress={() => isDark.update((v) => !v)}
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
                onPress={() => selectedNav.set("search")}
                class="w-[34px] h-[34px] rounded-full items-center justify-center"
                style={{ backgroundColor: surfaceHigh() }}
              >
                <VenireGlyph name="search" size={16} color={textPrimary} />
              </View>
            </View>
          </View>

          {/* Scrollable Mobile Content Feed */}
          <Scroll class="flex-1">
            <View class="px-[14px] pt-[20px] pb-[106px] gap-[18px]">
              {/* Horizontal Trending Tags */}
              <View class="gap-[10px]">
                <Text
                  class="text-[15px] leading-[20px] font-extrabold"
                  style={{ color: textPrimary() }}
                >
                  热度标签
                </Text>
                <Scroll horizontal={true}>
                  <View class="flex-row gap-[10px] pr-[14px]">
                    {TRENDING_TAGS.map((tag) => (
                      <PtiloTrendingTagCard
                        zh={tag.zh}
                        jp={tag.jp}
                        previews={tag.previews}
                        accentFamily={tag.family}
                        width={168}
                        height={88}
                        isDark={isDark}
                        onPress={() => selectedNav.set("ranking")}
                      />
                    ))}
                  </View>
                </Scroll>
              </View>

              {/* 2-Column Responsive Artwork Grid */}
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
                    轻触打开 1:1 Bento 详情
                  </Text>
                </View>

                <View class="flex-row flex-wrap gap-[10px]">
                  {ARTWORKS.map((art) => (
                    <PtiloOverlayArtworkCard
                      artwork={art}
                      width={mobileCardWidth()}
                      height={mobileCardHeight()}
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

          {/* Signature Floating Pill Bottom Dock (hidden on focused Search route to match live mobile baseline) */}
          {selectedNav() !== "search" ? (
            <VenireEnergyFloatingDock
              destinations={MOBILE_DOCK_TABS}
              activeId={selectedNav}
              onSelect={(id) => {
                selectedNav.set(id);
                if (id === "recommend" || id === "discover" || id === "ranking") {
                  selectedTab.set(id);
                }
              }}
              isDark={isDark}
              workspaceShort={() => activeWorkspace().iconText}
              workspaceAccent={() => activeWorkspace().accentColor}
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
              selectedId={selectedNav}
              onSelect={(id) => {
                selectedNav.set(id);
                if (id === "recommend" || id === "discover" || id === "ranking") {
                  selectedTab.set(id);
                }
              }}
              isDark={isDark}
              onToggleTheme={() => isDark.update((v) => !v)}
              onOpenWorkspaceSwitcher={() => switcherOpen.update((v) => !v)}
            />
          ) : (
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
                } else if (id === "special:search") {
                  selectedNav.set("search");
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
            ) : (
            <View class="flex-1 flex-col overflow-hidden">
            <PtiloTopBar
              title={pageTitle}
              badgeIcon={() =>
                selectedNav() === "search"
                  ? "search"
                  : selectedTab() === "ranking"
                    ? "leaderboard"
                    : "apps"
              }
              badgeFamily={() =>
                selectedNav() === "search" || selectedTab() === "ranking"
                  ? "yellow"
                  : "blue"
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
                  <Text
                    class="text-[15px] leading-[20px] font-extrabold"
                    style={{ color: textPrimary() }}
                  >
                    当前最热
                  </Text>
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
        </View>
      )}

      {/* Workspace Switcher Anchored Popover (shared Desktop & Mobile) */}
      <VenireWorkspaceSwitcherPopover
        workspaces={POPOVER_WORKSPACES}
        activeWorkspaceId={activeWorkspaceId}
        isDark={isDark}
        open={switcherOpen}
        panelWidth={isCompact() ? Math.min(344, Math.max(280, viewportWidth() - 28)) : 336}
        anchorLeft={isCompact() ? 14 : 16}
        anchorTop={isCompact() ? 420 : 56}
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
