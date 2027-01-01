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
  SafebooruEmptyState,
  SafebooruErrorState,
  SafebooruGalleryCard,
  SafebooruGlyphMark,
  SafebooruPaginationBar,
  SafebooruSearchAndFilterBar,
} from "./SafebooruComponents";
import { SafebooruSearchParityView } from "./SafebooruSearchParityView";
import {
  computeSafebooruGridMetrics,
  filterSafebooruItems,
  paginateSafebooruItems,
  resolveSafebooruThemeConfig,
  SAFEBOORU_DESKTOP_NAV_ITEMS,
  SAFEBOORU_MOBILE_NAV_ITEMS,
  SAFEBOORU_SITE_PRESET,
  type SafebooruFeedState,
  type SafebooruTagCategoryFilter,
  type SafebooruThemeVariant,
} from "./safebooru_contract";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

export { SAFEBOORU_SITE_PRESET };

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "sb-5201841",
    characters: ["summer_breeze"],
    copyrights: ["original"],
    artistName: "safe_artist_01",
    bookmarkCount: 412,
    cover: coverMain,
    aspectRatio: 0.78,
    ratingBadge: "G",
    tags: [
      { name: "summer_breeze", kind: "favorite" },
      { name: "original", kind: "normal" },
    ],
  },
  {
    id: "sb-5201798",
    characters: ["coastal_station"],
    copyrights: ["scenery"],
    artistName: "safe_artist_02",
    bookmarkCount: 896,
    cover: coverA,
    aspectRatio: 0.85,
    ratingBadge: "G",
    tags: [
      { name: "scenery", kind: "favorite" },
      { name: "ocean", kind: "normal" },
    ],
  },
  {
    id: "sb-5201750",
    characters: ["tea_time"],
    copyrights: ["portrait"],
    artistName: "safe_artist_03",
    bookmarkCount: 274,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "G",
    tags: [{ name: "portrait", kind: "normal" }],
  },
  {
    id: "sb-5201712",
    characters: [],
    copyrights: ["original"],
    artistName: "safe_artist_04",
    bookmarkCount: 530,
    cover: coverC,
    aspectRatio: 0.8,
    ratingBadge: "G",
    tags: [{ name: "original", kind: "normal" }],
  },
  {
    id: "sb-5201680",
    characters: ["autumn_park"],
    copyrights: ["scenery"],
    artistName: "safe_artist_05",
    bookmarkCount: 645,
    cover: coverMain,
    aspectRatio: 0.82,
    ratingBadge: "G",
    tags: [{ name: "scenery", kind: "normal" }],
  },
  {
    id: "sb-5201644",
    characters: ["botanical_sketch"],
    copyrights: ["original"],
    artistName: "safe_artist_06",
    bookmarkCount: 389,
    cover: coverB,
    aspectRatio: 0.76,
    ratingBadge: "G",
    tags: [{ name: "original", kind: "normal" }],
  },
];

export default function SafebooruRealParity() {
  const tabs = resolveSiteHomeTabs(SAFEBOORU_SITE_PRESET);
  const themeVariant = signal<SafebooruThemeVariant>("dark");
  const isCompact = signal(false);
  const selectedTabId = signal<string>(tabs[0]?.id ?? "latest");
  const activeNavTab = signal<string>("recommend");
  const layoutMode = signal<"masonry" | "stream">("masonry");
  const searchQuery = signal<string>("");
  const category = signal<SafebooruTagCategoryFilter>("all");
  const currentPage = signal<number>(1);
  const feedState = signal<SafebooruFeedState>("ready");
  const parityEmptyMode = signal<boolean>(false);

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const filteredItems = () =>
    filterSafebooruItems(SAMPLE_ITEMS, searchQuery(), category());

  const resetFilters = () => {
    searchQuery.set("");
    category.set("all");
    currentPage.set(1);
    feedState.set("ready");
  };

  const themeConfig = () => resolveSafebooruThemeConfig(themeVariant());

  return (
    <ThemeProvider
      seed={SAFEBOORU_SITE_PRESET.accentColor}
      scheme={themeConfig().scheme}
      contrast={themeConfig().contrast}
      appearance={themeConfig().isDark ? "dark" : "light"}
      containerColor="surface"
      render={(scheme: ColorScheme) => {
        const compact = isCompact();
        const metrics = computeSafebooruGridMetrics(compact ? 390 : 960, compact);
        const filtered = filteredItems();
        const paged = paginateSafebooruItems(filtered, currentPage(), 4);
        const effectiveState: SafebooruFeedState =
          feedState() === "error"
            ? "error"
            : filtered.length === 0
              ? "empty"
              : "ready";

        return (
          <View
            testID="safebooru-site-home"
            accessibilityLabel="Safebooru 站点工作区"
            style={{
              flex: 1,
              width: "100%",
              height: "100%",
              flexDirection: compact ? "column" : "row",
              backgroundColor: scheme.surface,
            }}
          >
            {parityEmptyMode() ? (
              <SafebooruSearchParityView
                scheme={scheme}
                isCompact={compact}
                onExitParity={() => parityEmptyMode.set(false)}
              />
            ) : (
            <>
            {/* Desktop M3 Expressive NavigationRail */}
            {!compact ? (
              <NavigationRail
                testID="safebooru-desktop-rail"
                accessibilityLabel="Safebooru 桌面侧边导航轨"
                arrangement="top"
                containerColor="surfaceContainerLow"
                header={
                  <View
                    testID="safebooru-glyph-badge"
                    accessibilityLabel="Safebooru 盾徽站点徽标"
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
                    <SafebooruGlyphMark size={22} color={scheme.onPrimary} />
                  </View>
                }
              >
                <>
                  {SAFEBOORU_DESKTOP_NAV_ITEMS.map((nav) => (
                    <NavigationRailItem
                      testID={`safebooru-rail-tab-${nav.id}`}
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
                testID="safebooru-top-bar"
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
                    <SafebooruGlyphMark
                      size={18}
                      color={scheme.primary}
                      accessibilityLabel="Safebooru 顶栏盾徽"
                    />
                  </View>
                  <Text style={{ fontSize: compact ? 18 : 20, fontWeight: "800", color: scheme.onSurface }}>
                    {SAFEBOORU_SITE_PRESET.name}
                  </Text>
                  <Badge
                    inline
                    accessibilityLabel={`站点原型 ${SAFEBOORU_SITE_PRESET.archetypeBadge}`}
                    label={SAFEBOORU_SITE_PRESET.archetypeBadge}
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                  />
                  <Badge
                    inline
                    accessibilityLabel="分级限制 General 全年龄"
                    label="General"
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                  />
                </View>

                {/* Connected ButtonGroup: 最新 / 最高分 */}
                <ButtonGroup
                  testID="safebooru-home-tabs"
                  variant="connected"
                  size={compact ? "extraSmall" : "small"}
                  accessibilityLabel="Safebooru 首页分栏切换"
                >
                  <>
                    {tabs.map((tab) => (
                      <ButtonGroupItem
                        testID={`safebooru-home-tab-${tab.id}`}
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
                      testID="safebooru-action-layout"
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

              {/* Tag Search + Category Filter Bar */}
              <SafebooruSearchAndFilterBar
                query={searchQuery()}
                category={category()}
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
                onSelectCategory={(nextCat) => {
                  category.set(nextCat);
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
                    <SafebooruErrorState
                      scheme={scheme}
                      message="Safebooru DAPI 暂时不可达（模拟 HTTP 503），请稍后重试。"
                      onRetry={() => feedState.set("ready")}
                      onDismiss={() => feedState.set("ready")}
                    />
                  ) : effectiveState === "empty" ? (
                    <SafebooruEmptyState
                      scheme={scheme}
                      query={searchQuery()}
                      category={category()}
                      onReset={resetFilters}
                    />
                  ) : (
                    <>
                      <View
                        testID={
                          activeTabSpec()?.usesRankingLayout
                            ? "safebooru-feed-grid-ranking"
                            : "safebooru-feed-grid"
                        }
                        style={{
                          flexDirection: layoutMode() === "stream" ? "column" : "row",
                          flexWrap: layoutMode() === "stream" ? "nowrap" : "wrap",
                          columnGap: metrics.spacing,
                          rowGap: metrics.spacing,
                        }}
                      >
                        {paged.slice.map((item, idx) => (
                          <SafebooruGalleryCard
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

                      <SafebooruPaginationBar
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
                  testID="safebooru-mobile-dock"
                  layout="vertical"
                  accessibilityLabel="Safebooru 移动底部导航栏"
                >
                  <>
                    {SAFEBOORU_MOBILE_NAV_ITEMS.map((nav) => (
                      <NavigationBarItem
                        testID={`safebooru-mobile-tab-${nav.id}`}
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
            </>
            )}

            {/* Hidden `nsh-m3@0.3.3` state controls for Dark/Light/Energy & Desktop/Mobile testing */}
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
                testID="safebooru-theme-indicator"
                accessibilityLabel={`当前主题 ${themeConfig().label}`}
                label={themeConfig().label}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
              />
              <ButtonGroup
                variant="connected"
                size="extraSmall"
                accessibilityLabel="Safebooru 主题与布局测试切换"
              >
                <ButtonGroupItem
                  testID="toggle-theme-dark"
                  label="深色"
                  selected={themeVariant() === "dark"}
                  accessibilityLabel="切换深色主题"
                  onPress={() => themeVariant.set("dark")}
                />
                <ButtonGroupItem
                  testID="toggle-theme-light"
                  label="浅色"
                  selected={themeVariant() === "light"}
                  accessibilityLabel="切换浅色主题"
                  onPress={() => themeVariant.set("light")}
                />
                <ButtonGroupItem
                  testID="toggle-theme-energy"
                  label="Energy"
                  selected={themeVariant() === "energy"}
                  accessibilityLabel="切换 Energy 动态主题"
                  onPress={() => themeVariant.set("energy")}
                />
                <ButtonGroupItem
                  testID="toggle-compact"
                  label={isCompact() ? "移动" : "桌面"}
                  selected={isCompact()}
                  accessibilityLabel="切换移动紧凑布局"
                  onPress={() => isCompact.update((v) => !v)}
                />
                <ButtonGroupItem
                  testID="toggle-parity-empty"
                  label="空态对齐"
                  selected={parityEmptyMode()}
                  accessibilityLabel="切换 Flutter 搜索空态对齐视图"
                  onPress={() => parityEmptyMode.update((v) => !v)}
                />
              </ButtonGroup>
              <Button
                testID="harness-reset-state"
                variant="text"
                size="extraSmall"
                label="重置"
                accessibilityLabel="重置测试状态"
                onPress={() => {
                  themeVariant.set("dark");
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

mount(SafebooruRealParity);
