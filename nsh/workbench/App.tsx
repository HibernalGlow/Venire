/**
 * Ptilo Desktop NSH Workbench (1:1 Visual Parity Replication).
 *
 * Baseline reference:
 * - `vendor/ptilo/flutter/test/failures/ptilo_energy_discover_dark_masterImage.png`
 * - `vendor/ptilo/flutter/test/failures/ptilo_energy_discover_light_masterImage.png`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_navigation_shell.dart`
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import {
  PtiloOverlayArtworkCard,
  PtiloTrendingTagCard,
  PtiloWorkspaceBubbleItem,
  resolveVenirePalette,
  VenireEnergyBadge,
  VenireEnergyRainbowHairline,
  VenireIconActionButton,
  VenirePillButton,
  VenirePopover,
  VenireSectionHeader,
  VenireSidebarItem,
  VenireSurfaceCard,
  type PtiloArtworkCardSpec,
  type PtiloTrendingTagSpec,
  type PtiloWorkspaceBubbleSpec,
  type VenireEnergyAccent,
  type VenireThemeMode,
} from "../packages/venire-ui/src";

type PtiloTabId =
  | "recommend"
  | "discover"
  | "ranking"
  | "search"
  | "following"
  | "library"
  | "quickReview"
  | "stats";

interface NavItemSpec {
  readonly id: PtiloTabId;
  readonly label: string;
  readonly glyph: string;
  readonly group: "探索" | "个人资产";
  readonly accent: VenireEnergyAccent;
}

const NAV_ITEMS: readonly NavItemSpec[] = [
  { id: "recommend", label: "推荐", glyph: "✦", group: "探索", accent: "blue" },
  { id: "discover", label: "发现", glyph: "⊞", group: "探索", accent: "blue" },
  { id: "ranking", label: "榜单", glyph: "▥", group: "探索", accent: "yellow" },
  { id: "search", label: "搜索", glyph: "⌕", group: "探索", accent: "yellow" },
  { id: "following", label: "动态", glyph: "▤", group: "个人资产", accent: "cyan" },
  { id: "library", label: "收藏", glyph: "♥", group: "个人资产", accent: "violet" },
  { id: "quickReview", label: "回顾", glyph: "▶", group: "个人资产", accent: "red" },
  { id: "stats", label: "数据", glyph: "∿", group: "个人资产", accent: "cyan" },
];

const WORKSPACES = [
  { id: "pt", short: "PT", brand: "Ptilo ★", subtitle: "Pixiv 独立空间" },
  { id: "bf", short: "BF", brand: "BooruFlow", subtitle: "Danbooru 聚合空间" },
  { id: "un", short: "UN", brand: "Unified", subtitle: "多源联合空间" },
] as const;

const TRENDING_TAGS: readonly PtiloTrendingTagSpec[] = [
  {
    id: "orig",
    title: "原创",
    subtitle: "#オリジナル",
    stripA: "bg-[#5D9BFF]",
    stripB: "bg-[#80A9FA]",
    stripC: "bg-[#6584C8]",
  },
  {
    id: "scenery",
    title: "#風景",
    subtitle: "风景",
    stripA: "bg-[#22C598]",
    stripB: "bg-[#43C7B0]",
    stripC: "bg-[#2E8F85]",
  },
  {
    id: "girl",
    title: "#女の子",
    subtitle: "女孩子",
    stripA: "bg-[#FF4468]",
    stripB: "bg-[#E65573]",
    stripC: "bg-[#9E3C56]",
  },
  {
    id: "arknights",
    title: "明日方舟",
    subtitle: "#アークナイツ",
    stripA: "bg-[#F8C152]",
    stripB: "bg-[#E4B86D]",
    stripC: "bg-[#A98852]",
  },
];

const HOT_ARTWORKS: readonly PtiloArtworkCardSpec[] = [
  {
    id: "h1",
    title: "抚云间 · 晨雾中的白面鸮",
    artist: "白面...",
    artistInitial: "白",
    artistBadgeHighlighted: true,
    pages: 3,
    likes: 4180,
    bookmarked: false,
    tags: [
      { label: "#白面鸮", favorite: true },
      { label: "#厚涂", favorite: true },
      { label: "#抚云间" },
    ],
    extraTagCount: 1,
    topTone: "bg-[#3E513B]",
    midTone: "bg-[#2C3A29]",
    bottomTone: "bg-[#121712]",
  },
  {
    id: "h2",
    title: "小游戏与雨夜霓虹站台",
    artist: "夜轨",
    artistInitial: "夜",
    pages: 4,
    hasSeriesBadge: true,
    likes: 3300,
    bookmarked: true,
    tags: [{ label: "#风景" }, { label: "#赛博" }, { label: "#雨夜" }],
    extraTagCount: 1,
    topTone: "bg-[#415D1B]",
    midTone: "bg-[#2C4112]",
    bottomTone: "bg-[#101609]",
  },
  {
    id: "h3",
    title: "海岸物语 第4话 漫画特辑",
    artist: "墨叶",
    artistInitial: "墨",
    artistBadgeHighlighted: true,
    pages: 12,
    likes: 5120,
    bookmarked: true,
    tags: [{ label: "#漫画" }, { label: "#日常" }, { label: "#海岸" }],
    topTone: "bg-[#1A585A]",
    midTone: "bg-[#123D40]",
    bottomTone: "bg-[#09181A]",
  },
  {
    id: "h4",
    title: "玻璃花房里的微风与白昼",
    artist: "汐月",
    artistInitial: "汐",
    pages: 2,
    likes: 1850,
    bookmarked: false,
    tags: [{ label: "#厚涂", favorite: true }],
    extraTagCount: 2,
    topTone: "bg-[#4A5B2A]",
    midTone: "bg-[#313E1C]",
    bottomTone: "bg-[#12170C]",
  },
  {
    id: "h5",
    title: "夏きあちゃん · 海风中的白色草帽",
    artist: "街子...",
    artistInitial: "街",
    artistBadgeHighlighted: true,
    pages: 3,
    likes: 2400,
    bookmarked: true,
    tags: [{ label: "#水着" }, { label: "#海辺" }, { label: "#青髪" }],
    topTone: "bg-[#1E5960]",
    midTone: "bg-[#143D44]",
    bottomTone: "bg-[#09181C]",
  },
];

const MONTHLY_ARTWORKS: readonly PtiloArtworkCardSpec[] = [
  {
    id: "m1",
    title: "たまご寿司と朝ごはん",
    artist: "チヨ",
    artistInitial: "チ",
    pages: 1,
    likes: 1620,
    bookmarked: false,
    tags: [{ label: "#原创" }, { label: "#美食" }],
    topTone: "bg-[#555B4A]",
    midTone: "bg-[#383D31]",
    bottomTone: "bg-[#141712]",
  },
  HOT_ARTWORKS[4],
  HOT_ARTWORKS[3],
  HOT_ARTWORKS[2],
  HOT_ARTWORKS[1],
];

const INITIAL_BUBBLES: readonly PtiloWorkspaceBubbleSpec[] = [
  { id: "b1", badge: "书", title: "抚云间设定集", subtitle: "小说 64%" },
  { id: "b2", badge: "白面", title: "白面鸮画师", subtitle: "18 作品" },
];

function App() {
  const themeMode = signal<VenireThemeMode>("energy_dark");
  const activeTab = signal<PtiloTabId>("discover");
  const sidebarExpanded = signal(true);
  const activeWorkspaceId = signal<"pt" | "bf" | "un">("pt");
  const bubbles = signal<readonly PtiloWorkspaceBubbleSpec[]>(INITIAL_BUBBLES);
  const bookmarkedIds = signal<string[]>(["h2", "h3", "h5"]);
  const workspacePopoverOpen = signal(false);
  const searchQuery = signal("白面鸮 #厚涂");

  const p = () => resolveVenirePalette(themeMode());
  const activeNav = () => NAV_ITEMS.find((n) => n.id === activeTab()) ?? NAV_ITEMS[1];
  const activeWorkspace = () =>
    WORKSPACES.find((w) => w.id === activeWorkspaceId()) ?? WORKSPACES[0];

  const toggleBookmark = (id: string) => {
    bookmarkedIds.update((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const dismissBubble = (id: string) => {
    bubbles.update((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <View class={`flex-1 flex-row ${p().shellBg}`}>
      {/* Left VenireSidebar (220px expanded / 64px collapsed) */}
      <View
        class={`${sidebarExpanded() ? "w-[220px]" : "w-[64px]"} px-2.5 pt-2.5 pb-2.5 justify-between`}
      >
        <View class="gap-2">
          {/* Top Workspace Switcher Header Card */}
          <View
            role="button"
            onPress={() => workspacePopoverOpen.update((v) => !v)}
            class={`flex-row items-center ${
              sidebarExpanded() ? "justify-between px-2.5 py-2" : "justify-center py-2"
            } rounded-[14px] border ${p().workspaceCardBg} ${p().workspaceCardBorder}`}
          >
            <View class="flex-row items-center gap-2">
              <VenireEnergyBadge glyph="P" accent="blue" />
              {sidebarExpanded() ? (
                <View class="gap-0.5">
                  <Text class={`text-[13px] font-bold ${p().primaryText}`}>
                    {activeWorkspace().brand}
                  </Text>
                  <Text class={`text-[10px] ${p().muted}`}>
                    {activeWorkspace().subtitle}
                  </Text>
                </View>
              ) : null}
            </View>
            {sidebarExpanded() ? (
              <Text class={`text-xs ${p().muted}`}>↕</Text>
            ) : null}
          </View>

          {/* Grouped Navigation Destinations */}
          <View class="gap-1 pt-1">
            {sidebarExpanded() ? (
              <Text class={`px-2.5 pb-0.5 text-[10px] font-semibold ${p().subtle}`}>
                探索
              </Text>
            ) : null}
            {NAV_ITEMS.filter((i) => i.group === "探索").map((item) => (
              <VenireSidebarItem
                glyph={item.glyph}
                label={item.label}
                active={() => activeTab() === item.id}
                expanded={sidebarExpanded}
                palette={p}
                onPress={() => activeTab.set(item.id)}
              />
            ))}

            {sidebarExpanded() ? (
              <Text class={`px-2.5 pt-2 pb-0.5 text-[10px] font-semibold ${p().subtle}`}>
                个人资产
              </Text>
            ) : null}
            {NAV_ITEMS.filter((i) => i.group === "个人资产").map((item) => (
              <VenireSidebarItem
                glyph={item.glyph}
                label={item.label}
                active={() => activeTab() === item.id}
                expanded={sidebarExpanded}
                palette={p}
                onPress={() => activeTab.set(item.id)}
              />
            ))}
          </View>
        </View>

        {/* Sidebar Footer: Workspace Bubbles + Quick Switcher Strip + Dock/Collapse */}
        <View class="gap-2">
          {sidebarExpanded() ? (
            <View class="gap-1.5">
              <View class={`h-[1px] w-full ${p().divider}`} />
              <Text class={`px-1.5 text-[10px] font-semibold ${p().muted}`}>
                {`工作区气泡 (${bubbles().length})`}
              </Text>
              {bubbles().map((b) => (
                <PtiloWorkspaceBubbleItem
                  bubble={b}
                  palette={p}
                  onSelect={() => activeTab.set("discover")}
                  onDismiss={() => dismissBubble(b.id)}
                />
              ))}

              {/* Quick Workspace Switcher Strip (PT / BF / UN / +) */}
              <View
                class={`flex-row items-center justify-between px-2 py-1.5 rounded-[12px] border ${p().border} ${p().surfaceSoft}`}
              >
                <View class="flex-row items-center gap-1.5">
                  {WORKSPACES.map((ws) => (
                    <View
                      role="button"
                      onPress={() => activeWorkspaceId.set(ws.id)}
                      class={`px-1.5 py-0.5 rounded-full ${
                        activeWorkspaceId() === ws.id
                          ? p().workspaceCardBg
                          : "bg-transparent"
                      }`}
                    >
                      <Text
                        class={`text-[10px] font-bold ${
                          activeWorkspaceId() === ws.id ? p().primaryText : p().muted
                        }`}
                      >
                        {`• ${ws.short}`}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text class={`text-xs font-bold ${p().muted}`}>+</Text>
              </View>
            </View>
          ) : null}

          {/* Footer Controls: Dock Customization + Collapse Toggle */}
          <View class="gap-1 pt-0.5">
            {sidebarExpanded() ? (
              <View
                role="button"
                onPress={() => workspacePopoverOpen.update((v) => !v)}
                class="flex-row items-center gap-2.5 px-2.5 h-8 rounded-[10px]"
              >
                <Text class={`text-xs ${p().muted}`}>≡</Text>
                <Text class={`text-xs font-medium ${p().text}`}>Dock 与导航定制</Text>
              </View>
            ) : null}
            <View
              role="button"
              onPress={() => sidebarExpanded.update((v) => !v)}
              class={`flex-row items-center ${
                sidebarExpanded() ? "gap-2.5 px-2.5" : "justify-center"
              } h-8 rounded-[10px]`}
            >
              <Text class={`text-xs ${p().muted}`}>
                {sidebarExpanded() ? "◧" : "◨"}
              </Text>
              {sidebarExpanded() ? (
                <Text class={`text-xs font-medium ${p().text}`}>收起</Text>
              ) : null}
            </View>
          </View>
        </View>
      </View>

      {/* Right Rounded-24 Main Content Panel */}
      <View class="flex-1 pt-2.5 pr-2.5 pb-2.5">
        <View
          class={`flex-1 rounded-[24px] overflow-hidden ${p().panelBg} border ${p().sectionBorder}`}
        >
          {/* Ptilo Top Bar */}
          <View class="flex-row items-center justify-between px-5 pt-4 pb-3">
            <View class="flex-row items-center gap-2.5">
              <VenireEnergyBadge
                glyph={activeNav().glyph}
                accent={activeNav().accent}
              />
              <Text class={`text-[20px] font-bold ${p().text}`}>
                {activeNav().label}
              </Text>
            </View>

            {/* Connected M3E Top Action Group */}
            <View class="flex-row items-center gap-1.5">
              <VenireIconActionButton
                glyph="☰"
                label="信息流"
                palette={p}
                onPress={() => activeTab.set("discover")}
              />
              <VenireIconActionButton
                glyph={themeMode() === "energy_dark" ? "☀" : "☾"}
                label={themeMode() === "energy_dark" ? "浅色" : "深色"}
                palette={p}
                onPress={() =>
                  themeMode.set(themeMode() === "energy_dark" ? "energy_light" : "energy_dark")
                }
              />
              <VenireIconActionButton
                glyph="⌕"
                active={() => activeTab() === "search"}
                palette={p}
                onPress={() => activeTab.set("search")}
              />
              <VenireIconActionButton
                glyph="↻"
                palette={p}
                onPress={() => {}}
              />
              <VenireIconActionButton
                glyph="⚙"
                palette={p}
                onPress={() => workspacePopoverOpen.update((v) => !v)}
              />
              <VenireIconActionButton
                glyph="⋮"
                palette={p}
                onPress={() => {}}
              />
            </View>
          </View>

          {/* Signature EnergyUI Rainbow Hairline */}
          <VenireEnergyRainbowHairline />

          {/* Optional Anchored Workspace Popover */}
          {workspacePopoverOpen() ? (
            <View class="px-5 pt-3">
              <VenirePopover
                title="Ptilo 工作空间与外观（EnergyUI）"
                closeLabel="完成"
                palette={p}
                onClose={() => workspacePopoverOpen.set(false)}
              >
                <View class="flex-row flex-wrap gap-2">
                  {WORKSPACES.map((ws) => (
                    <VenirePillButton
                      label={`${ws.brand} · ${ws.subtitle}`}
                      active={() => activeWorkspaceId() === ws.id}
                      palette={p}
                      onPress={() => activeWorkspaceId.set(ws.id)}
                    />
                  ))}
                </View>
              </VenirePopover>
            </View>
          ) : null}

          {/* Main Scrollable Content */}
          <Scroll class="flex-1">
            <View class="px-5 py-4 gap-4">
              {activeTab() === "search" ? (
                <VenireSurfaceCard palette={p} class="p-4 gap-3">
                  <VenireSectionHeader
                    title="多源搜索工作台"
                    subtitle={`当前关键词：${searchQuery()} · Pixiv / Danbooru / Yande.re`}
                    glyph="⌕"
                    accent="yellow"
                    palette={p}
                  />
                  <View class="flex-row flex-wrap gap-3">
                    {HOT_ARTWORKS.map((art) => (
                      <PtiloOverlayArtworkCard
                        artwork={art}
                        bookmarked={() => bookmarkedIds().includes(art.id)}
                        onOpen={() => {}}
                        onToggleBookmark={() => toggleBookmark(art.id)}
                      />
                    ))}
                  </View>
                </VenireSurfaceCard>
              ) : (
                <View class="gap-4">
                  {/* Section 1: 热度标签 */}
                  <VenireSurfaceCard palette={p} class="p-4 gap-3">
                    <VenireSectionHeader
                      title="热度标签"
                      subtitle="4 个精选热门标签"
                      glyph="🏷"
                      accent="yellow"
                      palette={p}
                      onAction={() => activeTab.set("search")}
                    />
                    <View class="flex-row flex-wrap gap-3">
                      {TRENDING_TAGS.map((tag) => (
                        <PtiloTrendingTagCard
                          item={tag}
                          palette={p}
                          onPress={() => {
                            searchQuery.set(tag.title);
                            activeTab.set("search");
                          }}
                        />
                      ))}
                    </View>
                  </VenireSurfaceCard>

                  {/* Section 2: 当前最热 */}
                  <VenireSurfaceCard palette={p} class="p-4 gap-3">
                    <VenireSectionHeader
                      title="当前最热"
                      subtitle="实时被大量收藏的人气作品 · 6 张"
                      glyph="♥"
                      accent="red"
                      palette={p}
                      onAction={() => activeTab.set("ranking")}
                    />
                    <View class="flex-row flex-wrap gap-3">
                      {HOT_ARTWORKS.map((art) => (
                        <PtiloOverlayArtworkCard
                          artwork={art}
                          bookmarked={() => bookmarkedIds().includes(art.id)}
                          onOpen={() => {}}
                          onToggleBookmark={() => toggleBookmark(art.id)}
                        />
                      ))}
                    </View>
                  </VenireSurfaceCard>

                  {/* Section 3: 本月收藏 */}
                  <VenireSurfaceCard palette={p} class="p-4 gap-3">
                    <VenireSectionHeader
                      title="本月收藏"
                      subtitle="站长推荐 · 月度高质量精选 · 6 张"
                      glyph="✦"
                      accent="blue"
                      palette={p}
                      onAction={() => activeTab.set("library")}
                    />
                    <View class="flex-row flex-wrap gap-3">
                      {MONTHLY_ARTWORKS.map((art) => (
                        <PtiloOverlayArtworkCard
                          artwork={art}
                          bookmarked={() => bookmarkedIds().includes(art.id)}
                          onOpen={() => {}}
                          onToggleBookmark={() => toggleBookmark(art.id)}
                        />
                      ))}
                    </View>
                  </VenireSurfaceCard>
                </View>
              )}
            </View>
          </Scroll>
        </View>
      </View>
    </View>
  );
}

mount(App);
