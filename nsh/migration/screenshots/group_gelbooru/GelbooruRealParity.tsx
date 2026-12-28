import { mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Divider,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  ThemeProvider,
  type ColorScheme,
} from "nsh-m3";
import {
  resolveSiteHomeTabs,
  type SiteFeedWorkItem,
} from "../../../packages/venire-ui/src/components/sites";
import {
  GelbooruEmptyState,
  GelbooruErrorState,
  GelbooruGalleryCard,
  GelbooruGlyphMark,
  GelbooruPaginationBar,
  GelbooruSearchAndRatingBar,
} from "./GelbooruComponents";
import {
  computeGelbooruGridMetrics,
  filterGelbooruItems,
  GELBOORU_DESKTOP_NAV_ITEMS,
  GELBOORU_MOBILE_NAV_ITEMS,
  GELBOORU_SITE_PRESET,
  paginateGelbooruItems,
  type GelbooruFeedState,
  type GelbooruRatingFilter,
} from "./gelbooru_contract";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

export { GELBOORU_SITE_PRESET };

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "gb-10428191",
    characters: ["moonlight_study"],
    copyrights: ["original"],
    artistName: "gel_artist_01",
    bookmarkCount: 684,
    cover: coverMain,
    aspectRatio: 0.78,
    ratingBadge: "G",
    tags: [
      { name: "moonlight_study", kind: "favorite" },
      { name: "night_sky", kind: "normal" },
    ],
  },
  {
    id: "gb-10428154",
    characters: ["rainy_alley"],
    copyrights: ["scenery"],
    artistName: "gel_artist_02",
    bookmarkCount: 1240,
    cover: coverA,
    aspectRatio: 0.85,
    ratingBadge: "S",
    tags: [
      { name: "rainy_alley", kind: "favorite" },
      { name: "reflection", kind: "normal" },
    ],
  },
  {
    id: "gb-10428098",
    characters: ["alpine_horizon"],
    copyrights: ["landscape"],
    artistName: "gel_artist_03",
    bookmarkCount: 512,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "Q",
    tags: [{ name: "landscape", kind: "normal" }],
  },
  {
    id: "gb-10428012",
    characters: [],
    copyrights: ["concept_art"],
    artistName: "gel_artist_04",
    bookmarkCount: 319,
    cover: coverC,
    aspectRatio: 0.8,
    ratingBadge: "G",
    tags: [{ name: "concept_art", kind: "normal" }],
  },
  {
    id: "gb-10427988",
    characters: ["harbor_dusk"],
    copyrights: ["original"],
    artistName: "gel_artist_05",
    bookmarkCount: 448,
    cover: coverMain,
    aspectRatio: 0.82,
    ratingBadge: "S",
    tags: [{ name: "sunset", kind: "normal" }],
  },
  {
    id: "gb-10427940",
    characters: ["winter_cabin"],
    copyrights: ["scenery"],
    artistName: "gel_artist_06",
    bookmarkCount: 721,
    cover: coverB,
    aspectRatio: 0.76,
    ratingBadge: "G",
    tags: [{ name: "snow", kind: "normal" }],
  },
];

export default function GelbooruRealParity() {
  const tabs = resolveSiteHomeTabs(GELBOORU_SITE_PRESET);
  const isDark = signal(true);
  const isCompact = signal(false);
  const selectedTabId = signal<string>(tabs[0]?.id ?? "latest");
  const activeNavTab = signal<string>("recommend");
  const layoutMode = signal<"masonry" | "stream">("masonry");
  const searchQuery = signal<string>("");
  const ratingFilter = signal<GelbooruRatingFilter>("all");
  const currentPage = signal<number>(1);
  const feedState = signal<GelbooruFeedState>("ready");

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const filteredItems = () =>
    filterGelbooruItems(SAMPLE_ITEMS, searchQuery(), ratingFilter());

  const resetFilters = () => {
    searchQuery.set("");
    ratingFilter.set("all");
    currentPage.set(1);
    feedState.set("ready");
  };

  return (
    <ThemeProvider
      seed={GELBOORU_SITE_PRESET.accentColor}
      scheme="tonalSpot"
      contrast={0}
      containerColor="surface"
      render={(scheme: ColorScheme) => {
        const compact = isCompact();
        const metrics = computeGelbooruGridMetrics(compact ? 390 : 960, compact);
        const filtered = filteredItems();
        const paged = paginateGelbooruItems(filtered, currentPage(), 4);
        const effectiveState: GelbooruFeedState =
          feedState() === "error"
            ? "error"
            : filtered.length === 0
              ? "empty"
              : "ready";

        return (
          <View
            testID="gelbooru-site-home"
            accessibilityLabel="Gelbooru 站点工作区"
            style={{
              flex: 1,
              width: "100%",
              height: "100%",
              flexDirection: compact ? "column" : "row",
              backgroundColor: scheme.surface,
            }}
          >
            {/* Desktop M3 Expressive NavigationRail */}
            {!compact ? (
              <NavigationRail
                testID="site-desktop-rail"
                accessibilityLabel="Gelbooru 桌面侧边导航轨"
                arrangement="top"
                containerColor="surfaceContainerLow"
                header={
                  <View
                    testID="gelbooru-glyph-badge"
                    accessibilityLabel="Gelbooru 站点徽标"
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 14,
                      borderCurve: "continuous",
                      backgroundColor: scheme.primary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <GelbooruGlyphMark size={22} color={scheme.onPrimary} />
                  </View>
                }
              >
                <>
                  {GELBOORU_DESKTOP_NAV_ITEMS.map((nav) => (
                    <NavigationRailItem
                      testID={`site-rail-tab-${nav.id}`}
                      label={nav.label}
                      selected={activeNavTab() === nav.id}
                      accessibilityLabel={nav.accessibilityLabel}
                      onPress={() => activeNavTab.set(nav.id)}
                    />
                  ))}
                </>
              </NavigationRail>
            ) : null}

            {/* Main Content */}
            <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
              {/* Top Header */}
              <View
                testID="site-top-bar"
                style={{
                  paddingHorizontal: compact ? 12 : 16,
                  paddingTop: compact ? 10 : 12,
                  paddingBottom: 8,
                  flexDirection: compact ? "column" : "row",
                  alignItems: compact ? "stretch" : "center",
                  justifyContent: "space-between",
                  rowGap: 8,
                  columnGap: 12,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 9,
                      borderCurve: "continuous",
                      backgroundColor: scheme.surfaceContainerHigh,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <GelbooruGlyphMark
                      size={18}
                      color={scheme.primary}
                      accessibilityLabel="Gelbooru 顶栏图标"
                    />
                  </View>
                  <Text style={{ fontSize: compact ? 18 : 20, fontWeight: "800", color: scheme.onSurface }}>
                    {GELBOORU_SITE_PRESET.name}
                  </Text>
                  <Badge
                    inline
                    label={GELBOORU_SITE_PRESET.archetypeBadge}
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                  />
                </View>

                {/* Declarative 3-tab Connected ButtonGroup: 最新 / 最高分 / 随机 */}
                <ButtonGroup
                  testID="site-home-tabs"
                  variant="connected"
                  size={compact ? "extraSmall" : "small"}
                  accessibilityLabel="Gelbooru 首页分栏切换"
                >
                  <>
                    {tabs.map((tab) => (
                      <ButtonGroupItem
                        testID={`site-home-tab-${tab.id}`}
                        label={tab.label}
                        selected={selectedTabId() === tab.id}
                        accessibilityLabel={`切换至 ${tab.label}`}
                        onPress={() => selectedTabId.set(tab.id)}
                      />
                    ))}
                  </>
                </ButtonGroup>

                {!compact ? (
                  <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                    <Button
                      testID="site-action-layout"
                      variant="tonal"
                      size="extraSmall"
                      label={layoutMode() === "masonry" ? "瀑布流" : "信息流"}
                      accessibilityLabel="切换瀑布流或信息流布局"
                      onPress={() =>
                        layoutMode.set(layoutMode() === "masonry" ? "stream" : "masonry")
                      }
                    />
                    <Button
                      testID="toggle-error-state"
                      variant={feedState() === "error" ? "filled" : "outlined"}
                      size="extraSmall"
                      label={feedState() === "error" ? "恢复列表" : "模拟错误"}
                      accessibilityLabel="切换错误状态预览"
                      onPress={() =>
                        feedState.set(feedState() === "error" ? "ready" : "error")
                      }
                    />
                  </View>
                ) : null}
              </View>

              {/* Tag Search + Rating Filter Bar */}
              <GelbooruSearchAndRatingBar
                query={searchQuery()}
                ratingFilter={ratingFilter()}
                isCompact={compact}
                onQueryChange={(val) => {
                  searchQuery.set(val);
                  currentPage.set(1);
                }}
                onSubmit={(val) => {
                  searchQuery.set(val);
                  currentPage.set(1);
                }}
                onClearQuery={() => {
                  searchQuery.set("");
                  currentPage.set(1);
                }}
                onSelectRating={(rating) => {
                  ratingFilter.set(rating);
                  currentPage.set(1);
                }}
              />

              <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

              {/* Feed Body + Pagination */}
              <Scroll style={{ flex: 1, width: "100%" }}>
                <View
                  style={{
                    paddingHorizontal: metrics.horizontalPadding,
                    paddingTop: 10,
                    paddingBottom: compact ? 16 : 20,
                    rowGap: 10,
                  }}
                >
                  {effectiveState === "error" ? (
                    <GelbooruErrorState
                      scheme={scheme}
                      message="Gelbooru DAPI 暂时不可达（模拟 HTTP 503），请稍后重试。"
                      onRetry={() => feedState.set("ready")}
                      onDismiss={() => feedState.set("ready")}
                    />
                  ) : effectiveState === "empty" ? (
                    <GelbooruEmptyState
                      scheme={scheme}
                      query={searchQuery()}
                      ratingFilter={ratingFilter()}
                      onReset={resetFilters}
                    />
                  ) : (
                    <>
                      <View
                        testID={
                          activeTabSpec()?.usesRankingLayout
                            ? "site-feed-grid-ranking"
                            : "site-feed-grid"
                        }
                        style={{
                          flexDirection: layoutMode() === "stream" ? "column" : "row",
                          flexWrap: layoutMode() === "stream" ? "nowrap" : "wrap",
                          columnGap: metrics.spacing,
                          rowGap: metrics.spacing,
                        }}
                      >
                        {paged.slice.map((item, idx) => (
                          <GelbooruGalleryCard
                            scheme={scheme}
                            item={item}
                            width={metrics.cardWidth}
                            rankIndex={
                              activeTabSpec()?.usesRankingLayout
                                ? (paged.page - 1) * 4 + idx
                                : undefined
                            }
                            layoutMode={layoutMode()}
                          />
                        ))}
                      </View>

                      <GelbooruPaginationBar
                        page={paged.page}
                        totalPages={paged.totalPages}
                        hasPrev={paged.hasPrev}
                        hasNext={paged.hasNext}
                        apiPageSize={paged.pageSize}
                        onPrev={() => currentPage.update((p) => Math.max(1, p - 1))}
                        onNext={() =>
                          currentPage.update((p) => Math.min(paged.totalPages, p + 1))
                        }
                      />
                    </>
                  )}
                </View>
              </Scroll>

              {/* Mobile M3 Expressive NavigationBar */}
              {compact ? (
                <NavigationBar
                  testID="site-mobile-dock"
                  layout="vertical"
                  accessibilityLabel="Gelbooru 移动底部导航栏"
                >
                  <>
                    {GELBOORU_MOBILE_NAV_ITEMS.map((nav) => (
                      <NavigationBarItem
                        testID={`site-mobile-tab-${nav.id}`}
                        label={nav.label}
                        selected={activeNavTab() === nav.id}
                        accessibilityLabel={nav.accessibilityLabel}
                        onPress={() => activeNavTab.set(nav.id)}
                      />
                    ))}
                  </>
                </NavigationBar>
              ) : null}
            </View>

            {/* Hidden `nsh-m3@0.3.3` state controls for automated theme & responsive switching */}
            <View
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                opacity: 0.001,
              }}
            >
              <Badge
                inline
                label={isDark() ? "dark" : "light"}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
              />
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  testID="toggle-theme"
                  label={isDark() ? "深色" : "浅色"}
                  selected={isDark()}
                  accessibilityLabel="切换暗亮色主题"
                  onPress={() => isDark.update((v) => !v)}
                />
                <ButtonGroupItem
                  testID="toggle-compact"
                  label={isCompact() ? "移动" : "桌面"}
                  selected={isCompact()}
                  accessibilityLabel="切换移动紧凑布局"
                  onPress={() => isCompact.update((v) => !v)}
                />
              </ButtonGroup>
              <Button
                testID="harness-reset-state"
                variant="text"
                size="extraSmall"
                label="重置"
                accessibilityLabel="重置测试状态"
                onPress={() => {
                  isDark.set(true);
                  isCompact.set(false);
                  resetFilters();
                }}
              />
            </View>
          </View>
        );
      }}
    />
  );
}

mount(GelbooruRealParity);
