import { Image, mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  ThemeProvider,
  type ColorScheme,
} from "nsh-m3";
import {
  resolveBooruCardTitle,
  resolveSiteHomeTabs,
  type SiteFeedWorkItem,
} from "../../../packages/venire-ui/src/components/sites";
import {
  KonachanDetailPreviewBar,
  KonachanEmptyState,
  KonachanErrorState,
  KonachanGlyphMark,
  KonachanSearchTagBar,
} from "./KonachanComponents";
import {
  buildKonachanDetailRoute,
  computeKonachanGridMetrics,
  filterKonachanItems,
  KONACHAN_DESKTOP_NAV_ITEMS,
  KONACHAN_MOBILE_NAV_ITEMS,
  type KonachanDetailRouteParams,
  type KonachanFeedState,
} from "./konachan_contract";
import { KONACHAN_SITE_PRESET } from "./konachan_preset";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

const SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "375201",
    characters: ["hatsune_miku"],
    copyrights: ["vocaloid"],
    artistName: "ask",
    bookmarkCount: 812,
    cover: coverMain,
    aspectRatio: 1.78,
    ratingBadge: "S",
    tags: [
      { name: "wallpaper", kind: "favorite" },
      { name: "widescreen", kind: "normal" },
    ],
  },
  {
    id: "375202",
    characters: ["frieren"],
    copyrights: ["sousou_no_frieren"],
    artistName: "mika_pikazo",
    bookmarkCount: 1140,
    cover: coverA,
    aspectRatio: 1.6,
    ratingBadge: "S",
    tags: [
      { name: "scenery", kind: "favorite" },
      { name: "highres", kind: "normal" },
    ],
  },
  {
    id: "375203",
    characters: ["violet_evergarden"],
    copyrights: ["violet_evergarden"],
    artistName: "kyoani",
    bookmarkCount: 956,
    cover: coverB,
    aspectRatio: 1.5,
    ratingBadge: "S",
    tags: [{ name: "landscape", kind: "normal" }],
  },
  {
    id: "375204",
    characters: [],
    copyrights: ["original"],
    artistName: "wlop",
    bookmarkCount: 688,
    cover: coverC,
    aspectRatio: 1.78,
    ratingBadge: "S",
    tags: [{ name: "night_sky", kind: "normal" }],
  },
];

function KonachanRealParity() {
  const tabs = resolveSiteHomeTabs(KONACHAN_SITE_PRESET);
  const isDark = signal(true);
  const isCompact = signal(false);
  const selectedTabId = signal<string>(tabs[0]?.id ?? "latest");
  const activeNavTab = signal<string>("recommend");
  const selectedDate = signal<string | null>(null);
  const searchQuery = signal<string>("");
  const activeTag = signal<string | null>(null);
  const feedState = signal<KonachanFeedState>("ready");
  const selectedDetail = signal<KonachanDetailRouteParams | null>(null);

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const visibleItems = () =>
    filterKonachanItems(SAMPLE_ITEMS, searchQuery(), activeTag());

  const resetFilters = () => {
    searchQuery.set("");
    activeTag.set(null);
    feedState.set("ready");
  };

  return (
    <ThemeProvider
      seed={KONACHAN_SITE_PRESET.accentColor}
      scheme="tonalSpot"
      contrast={0}
      containerColor="surface"
      render={(scheme: ColorScheme) => {
        const compact = isCompact();
        const metrics = computeKonachanGridMetrics(compact ? 293 : 960, compact);
        const items = visibleItems();
        const effectiveState: KonachanFeedState =
          feedState() === "error"
            ? "error"
            : items.length === 0
              ? "empty"
              : "ready";

        return (
          <View
            testID="konachan-site-home"
            accessibilityLabel="Konachan 站点工作区"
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
                accessibilityLabel="Konachan 桌面侧边导航轨"
                arrangement="top"
                containerColor="surfaceContainerLow"
                header={
                  <View
                    testID="konachan-glyph-badge"
                    accessibilityLabel="Konachan 站点徽标"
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
                    <KonachanGlyphMark
                      size={22}
                      strokeColor={scheme.onPrimary}
                      detailColor={scheme.primaryContainer}
                    />
                  </View>
                }
              >
                <>
                  {KONACHAN_DESKTOP_NAV_ITEMS.map((nav) => (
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

            {/* Main Content Area */}
            <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
              {/* Top Header Row */}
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
                {/* Brand Anchor + Archetype Badge */}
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
                    <KonachanGlyphMark
                      size={18}
                      strokeColor={scheme.primary}
                      detailColor={scheme.tertiary}
                      accessibilityLabel="Konachan 顶栏图标"
                    />
                  </View>
                  <Text
                    style={{
                      fontSize: compact ? 18 : 20,
                      fontWeight: "800",
                      color: scheme.onSurface,
                    }}
                  >
                    {KONACHAN_SITE_PRESET.name}
                  </Text>
                  <Badge
                    inline
                    label={KONACHAN_SITE_PRESET.archetypeBadge}
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                  />
                  <Badge
                    inline
                    label={KONACHAN_SITE_PRESET.providerId}
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                  />
                </View>

                {/* Declarative 5-tab Connected ButtonGroup (`最新/日榜/周榜/月榜/随机`) */}
                <ButtonGroup
                  testID="site-home-tabs"
                  variant="connected"
                  size={compact ? "extraSmall" : "small"}
                  accessibilityLabel="Konachan 首页分栏切换"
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

                {/* Right Action Strip */}
                {!compact ? (
                  <View
                    testID="site-page-actions"
                    style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}
                  >
                    {activeTabSpec()?.supportsDate ? (
                      <Button
                        testID="site-action-date"
                        variant={selectedDate() ? "filled" : "tonal"}
                        size="extraSmall"
                        label={selectedDate() ?? "日期"}
                        accessibilityLabel="切换热门榜单日期筛选"
                        onPress={() =>
                          selectedDate.set(selectedDate() ? null : "2026-12-27")
                        }
                      />
                    ) : null}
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

              {/* Search & Quick Tag Filter Bar (`nsh-m3` SearchBar + Filter Chips) */}
              <KonachanSearchTagBar
                query={searchQuery()}
                activeTag={activeTag()}
                isCompact={compact}
                onQueryChange={(val) => searchQuery.set(val)}
                onSubmit={(val) => searchQuery.set(val)}
                onClearQuery={() => searchQuery.set("")}
                onToggleTag={(tag) =>
                  activeTag.set(activeTag() === tag ? null : tag)
                }
              />

              {/* Active Date Filter Input Chip */}
              {activeTabSpec()?.supportsDate && selectedDate() ? (
                <View
                  testID="site-date-chip-row"
                  style={{
                    paddingHorizontal: compact ? 12 : 16,
                    paddingBottom: 6,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Chip
                    variant="input"
                    testID="site-date-chip-clear"
                    label={`${selectedDate()} ×`}
                    selected
                    closeable
                    accessibilityLabel={`清除日期筛选 ${selectedDate()}`}
                    onClose={() => selectedDate.set(null)}
                    onPress={() => selectedDate.set(null)}
                  />
                </View>
              ) : null}

              <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

              {/* Main Scrollable Content Area */}
              <Scroll
                style={{ flex: 1, width: "100%" }}
              >
                <View
                  style={{
                    paddingHorizontal: metrics.horizontalPadding,
                    paddingTop: 10,
                    paddingBottom: compact ? 16 : 20,
                    rowGap: 10,
                  }}
                >
                  {/* Detail Navigation Contract Preview Banner */}
                  {selectedDetail() ? (
                    <KonachanDetailPreviewBar
                      scheme={scheme}
                      route={selectedDetail()!}
                      onClose={() => selectedDetail.set(null)}
                    />
                  ) : null}

                  {effectiveState === "error" ? (
                    <KonachanErrorState
                      scheme={scheme}
                      message="Konachan API 暂时不可达（模拟 HTTP 503），请稍后重试。"
                      onRetry={() => feedState.set("ready")}
                      onDismiss={() => feedState.set("ready")}
                    />
                  ) : effectiveState === "empty" ? (
                    <KonachanEmptyState
                      scheme={scheme}
                      query={searchQuery()}
                      activeTag={activeTag()}
                      onReset={resetFilters}
                    />
                  ) : (
                    <View
                      testID={
                        activeTabSpec()?.usesRankingLayout
                          ? "site-feed-grid-ranking"
                          : "site-feed-grid"
                      }
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        columnGap: metrics.spacing,
                        rowGap: metrics.spacing,
                      }}
                    >
                      {items.map((item, idx) => {
                        const title =
                          resolveBooruCardTitle(
                            item.characters,
                            item.copyrights,
                            KONACHAN_SITE_PRESET.booruTitleMode,
                          ) || `#${item.id}`;
                        const ratio = item.aspectRatio ?? 1.6;
                        const imageHeight = Math.max(
                          96,
                          Math.round(metrics.cardWidth / Math.max(1.2, ratio)),
                        );
                        const usesRanking = activeTabSpec()?.usesRankingLayout ?? false;
                        return (
                          <Card
                            testID={`site-feed-card-${item.id}`}
                            variant="filled"
                            shape="medium"
                            containerColor="surfaceContainer"
                            accessibilityLabel={`壁纸 ${title}，画师 ${item.artistName}`}
                            style={{
                              width: metrics.cardWidth,
                              overflow: "hidden",
                            }}
                          >
                            <View
                              role="button"
                              accessibilityLabel={`打开详情 ${title}`}
                              onPress={() =>
                                selectedDetail.set(buildKonachanDetailRoute(item))
                              }
                              style={{ width: "100%" }}
                            >
                              <View style={{ width: "100%", height: imageHeight, overflow: "hidden" }}>
                                <Image
                                  src={item.cover}
                                  style={{ width: "100%", height: imageHeight }}
                                />
                                {usesRanking ? (
                                  <View style={{ position: "absolute", top: 6, left: 6 }}>
                                    <Badge
                                      inline
                                      label={`#${idx + 1}`}
                                      containerColor="primaryContainer"
                                      contentColor="onPrimaryContainer"
                                    />
                                  </View>
                                ) : null}
                              </View>
                              <View style={{ padding: 8, rowGap: 4 }}>
                                <Text
                                  style={{
                                    fontSize: 12.5,
                                    fontWeight: "700",
                                    color: scheme.onSurface,
                                  }}
                                >
                                  {title}
                                </Text>
                                <View
                                  style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    columnGap: 4,
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontSize: 11,
                                      color: scheme.onSurfaceVariant,
                                    }}
                                  >
                                    {item.artistName}
                                  </Text>
                                  <Badge
                                    inline
                                    label={String(item.bookmarkCount)}
                                    containerColor="secondaryContainer"
                                    contentColor="onSecondaryContainer"
                                  />
                                </View>
                              </View>
                            </View>
                          </Card>
                        );
                      })}
                    </View>
                  )}
                </View>
              </Scroll>

              {/* Mobile M3 Expressive NavigationBar (eliminates 293pt overflow) */}
              {compact ? (
                <NavigationBar
                  testID="site-mobile-dock"
                  layout="vertical"
                  accessibilityLabel="Konachan 移动底部导航栏"
                >
                  <>
                    {KONACHAN_MOBILE_NAV_ITEMS.map((nav) => (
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

            {/* Test control switches (accessible via testID) */}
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
              <Chip
                variant="filter"
                testID="toggle-theme"
                label={isDark() ? "dark" : "light"}
                selected={isDark()}
                accessibilityLabel="切换暗亮色主题状态"
                onPress={() => isDark.update((v) => !v)}
              />
              <Chip
                variant="filter"
                testID="toggle-compact"
                label="compact"
                selected={isCompact()}
                accessibilityLabel="切换移动紧凑布局"
                onPress={() => isCompact.update((v) => !v)}
              />
            </View>
          </View>
        );
      }}
    />
  );
}

mount(KonachanRealParity);

export default KonachanRealParity;
