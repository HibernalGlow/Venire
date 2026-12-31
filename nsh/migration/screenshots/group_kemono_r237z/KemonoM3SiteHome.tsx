import { mount, Scroll, signal, Text, View } from "nsh";
import {
  AppBar,
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Chip,
  Divider,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  SearchBar,
  ThemeProvider,
  type ColorScheme,
} from "nsh-m3";
import {
  resolveSiteDockLayout,
  resolveSiteHomeTabs,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites/site_archetype_config";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import {
  KemonoCreatorList,
  KemonoEmptyState,
  KemonoErrorState,
  KemonoFoxGlyph,
  KemonoPaginationBar,
  KemonoPostCard,
  KemonoServiceFilterBar,
} from "./KemonoComponents";
import {
  filterKemonoCreators,
  filterKemonoPosts,
  KEMONO_PAGE_SIZE,
  KEMONO_SAMPLE_CREATORS,
  KEMONO_SITE_PRESET,
  paginateKemonoItems,
  resolveKemonoGridMetrics,
  resolveKemonoPalette,
  type KemonoPostItem,
  type KemonoServiceId,
  type KemonoThemeMode,
} from "./kemono_contract";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/** Re-export canonical preset for backward compatibility with existing consumers. */
export const KEMONO_M3_PRESET: SitePresetConfig = KEMONO_SITE_PRESET;

const SAMPLE_POSTS: readonly KemonoPostItem[] = [
  {
    id: "patreon:12345:9001",
    service: "patreon",
    userId: "12345",
    title: "Winter Sketchbook & PSD Pack",
    artistName: "Aoi Atelier · Patreon",
    publishedAt: "2026-12-27",
    bookmarkCount: 642,
    commentCount: 38,
    cover: coverMain,
    aspectRatio: 1.5,
    serviceBadge: "Patreon",
    attachments: [
      { name: "page_01.png", kind: "image" },
      { name: "page_02.png", kind: "image" },
      { name: "winter_sketch.psd", kind: "file" },
    ],
    tags: [
      { name: "psd", kind: "favorite" },
      { name: "highres", kind: "normal" },
    ],
  },
  {
    id: "fanbox:67890:9002",
    service: "fanbox",
    userId: "67890",
    title: "2026-12 Character Sheet (3P)",
    artistName: "Mio Works · Fanbox",
    publishedAt: "2026-12-26",
    bookmarkCount: 1180,
    commentCount: 64,
    cover: coverA,
    aspectRatio: 1.333,
    serviceBadge: "Fanbox",
    attachments: [
      { name: "sheet_01.png", kind: "image" },
      { name: "sheet_02.png", kind: "image" },
      { name: "sheet_03.png", kind: "image", previewOnly: true },
    ],
    tags: [
      { name: "fanbox", kind: "favorite" },
      { name: "sketch", kind: "normal" },
    ],
  },
  {
    id: "fantia:24680:9003",
    service: "fantia",
    userId: "24680",
    title: "Timelapse Clip + Wallpaper",
    artistName: "Sora Studio · Fantia",
    publishedAt: "2026-12-25",
    bookmarkCount: 419,
    commentCount: 19,
    cover: coverB,
    aspectRatio: 1.6,
    serviceBadge: "Fantia",
    attachments: [
      { name: "timelapse.mp4", kind: "video" },
      { name: "wallpaper_4k.png", kind: "image" },
    ],
    tags: [
      { name: "animation", kind: "normal" },
      { name: "commission", kind: "normal" },
    ],
  },
  {
    id: "gumroad:13579:9004",
    service: "gumroad",
    userId: "13579",
    title: "Brushes & Lighting Study",
    artistName: "Kuro Lab · Gumroad",
    publishedAt: "2026-12-24",
    bookmarkCount: 875,
    commentCount: 27,
    cover: coverC,
    aspectRatio: 1.5,
    serviceBadge: "Gumroad",
    attachments: [
      { name: "lighting_pack.zip", kind: "file" },
      { name: "notes.mp3", kind: "audio" },
      { name: "preview_01.png", kind: "image" },
      { name: "preview_02.png", kind: "image" },
    ],
    tags: [
      { name: "psd", kind: "normal" },
      { name: "brush", kind: "normal" },
    ],
  },
];

export function KemonoM3SiteHome() {
  const themeMode = signal<KemonoThemeMode>("dark");
  const isCompact = signal(false);

  const tabs = resolveSiteHomeTabs(KEMONO_M3_PRESET);
  const dock = resolveSiteDockLayout(
    KEMONO_M3_PRESET.canonicalKey,
    KEMONO_M3_PRESET.archetype,
  );

  const selectedTabId = signal(tabs[0]?.id ?? "latest");
  const selectedDate = signal<string | null>(null);
  const activeNavTab = signal(dock.desktopTabs[0]?.id ?? "recommend");
  const layoutMode = signal<"masonry" | "stream">(
    FREYA_PTILO_DEFAULTS.cards.feedLayoutMode === "masonry" ? "masonry" : "stream",
  );
  const searchQuery = signal("");
  const selectedService = signal<KemonoServiceId>("all");
  const selectedCreatorId = signal<string | null>(null);
  const showCreators = signal(true);
  const onlyFollowed = signal(false);
  const currentPage = signal(1);
  const errorMessage = signal<string | null>(null);
  const lastOpenedDetail = signal<string | null>(null);

  const bookmarkedIds = signal<ReadonlySet<string>>(new Set());
  const followedIds = signal<ReadonlySet<string>>(
    new Set(
      KEMONO_SAMPLE_CREATORS.filter((c) => c.followedByDefault).map((c) => c.id),
    ),
  );

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const filteredCreators = () =>
    filterKemonoCreators(KEMONO_SAMPLE_CREATORS, selectedService(), searchQuery());

  const filteredPosts = () =>
    filterKemonoPosts(SAMPLE_POSTS, {
      service: selectedService(),
      rawQuery: searchQuery(),
      selectedCreatorId: selectedCreatorId(),
      onlyFollowed: onlyFollowed(),
      followedCreatorIds: followedIds(),
    });

  const paginated = () =>
    paginateKemonoItems(filteredPosts(), currentPage(), KEMONO_PAGE_SIZE);

  const toggleBookmark = (id: string) => {
    const next = new Set(bookmarkedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    bookmarkedIds.set(next);
  };

  const toggleFollow = (creatorId: string) => {
    const next = new Set(followedIds());
    if (next.has(creatorId)) next.delete(creatorId);
    else next.add(creatorId);
    followedIds.set(next);
  };

  const resetFilters = () => {
    searchQuery.set("");
    selectedService.set("all");
    selectedCreatorId.set(null);
    onlyFollowed.set(false);
    selectedDate.set(null);
    currentPage.set(1);
    errorMessage.set(null);
  };

  const cycleThemeMode = () => {
    themeMode.update((mode) =>
      mode === "dark" ? "light" : mode === "light" ? "energy" : "dark",
    );
  };

  const spacing = FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp;

  return (
    <ThemeProvider
      appearance={themeMode() === "light" ? "light" : "dark"}
      seed={KEMONO_M3_PRESET.accentColor}
      scheme={themeMode() === "energy" ? "neutral" : "expressive"}
      style={{ flex: 1, width: "100%", height: "100%" }}
      render={(scheme: ColorScheme) => {
        const palette = () => resolveKemonoPalette(themeMode(), scheme);
        const gridMetrics = () => resolveKemonoGridMetrics(isCompact(), spacing);

        return (
          <View
            testID="kemono-m3-root"
            accessibilityLabel={`Kemono 创作者归档页面，当前主题 ${themeMode()}`}
            style={{
              flex: 1,
              width: "100%",
              height: "100%",
              flexDirection: isCompact() ? "column" : "row",
              backgroundColor: palette().canvas,
            }}
          >
            {!isCompact() ? (
              <NavigationRail
                expanded={false}
                accessibilityLabel="Kemono 左侧导航栏"
                header={
                  <View
                    testID="site-workspace-emblem"
                    accessibilityLabel="Kemono 站点标识"
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 14,
                      borderCurve: "continuous",
                      backgroundColor: palette().primary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <KemonoFoxGlyph
                      size={22}
                      color={() => palette().onPrimary}
                      detailColor={() => palette().onPrimary}
                    />
                  </View>
                }
              >
                {dock.desktopTabs.map((nav) => (
                  <NavigationRailItem
                    label={nav.label}
                    selected={activeNavTab() === nav.id}
                    accessibilityLabel={`切换导航 ${nav.label}`}
                    onPress={() => activeNavTab.set(nav.id)}
                  />
                ))}
              </NavigationRail>
            ) : null}

            <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
              <AppBar
                variant="small"
                title={KEMONO_M3_PRESET.name}
                accessibilityLabel="Kemono 顶部应用栏"
                navigation={
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: 6,
                    }}
                  >
                    <KemonoFoxGlyph
                      size={20}
                      color={() => palette().primary}
                      detailColor={() => palette().tertiary}
                    />
                    <Badge
                      inline
                      label={KEMONO_M3_PRESET.archetypeBadge}
                      containerColor="secondaryContainer"
                      contentColor="onSecondaryContainer"
                      accessibilityLabel="站点原型：归档"
                    />
                    <Badge
                      inline
                      label={
                        themeMode() === "energy"
                          ? "Energy"
                          : themeMode() === "dark"
                            ? "Dark"
                            : "Light"
                      }
                      containerColor="tertiaryContainer"
                      contentColor="onTertiaryContainer"
                      accessibilityLabel={`主题模式 ${themeMode()}`}
                    />
                  </View>
                }
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 6,
                  }}
                >
                  <ButtonGroup
                    variant="connected"
                    size="extraSmall"
                    accessibilityLabel="Kemono 信息流切换"
                  >
                    {tabs.map((tab) => (
                      <ButtonGroupItem
                        testID={`site-tab-${tab.id}`}
                        label={tab.label}
                        selected={selectedTabId() === tab.id}
                        accessibilityLabel={`切换到 ${tab.label}`}
                        onPress={() => {
                          selectedTabId.set(tab.id);
                          currentPage.set(1);
                        }}
                      />
                    ))}
                  </ButtonGroup>

                  {!isCompact() ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        columnGap: 6,
                      }}
                    >
                      {activeTabSpec()?.supportsDate ? (
                        <Button
                          testID="site-date-btn"
                          variant={selectedDate() ? "filled" : "tonal"}
                          size="extraSmall"
                          label={selectedDate() ?? "日期"}
                          accessibilityLabel="切换日期筛选"
                          onPress={() =>
                            selectedDate.set(selectedDate() ? null : "2026-12-27")
                          }
                        />
                      ) : null}
                      <Button
                        testID="kemono-toggle-creators-btn"
                        variant={showCreators() ? "filled" : "outlined"}
                        size="extraSmall"
                        label="创作者"
                        accessibilityLabel="切换创作者列表显示"
                        onPress={() => showCreators.update((v) => !v)}
                      />
                      <Button
                        testID="site-layout-btn"
                        variant="outlined"
                        size="extraSmall"
                        label={layoutMode() === "masonry" ? "瀑布流" : "信息流"}
                        accessibilityLabel="切换瀑布流与信息流布局"
                        onPress={() =>
                          layoutMode.set(
                            layoutMode() === "masonry" ? "stream" : "masonry",
                          )
                        }
                      />
                    </View>
                  ) : null}
                </View>
              </AppBar>

              {/* Search & platform filter strip */}
              <View
                style={{
                  paddingHorizontal: isCompact() ? 10 : 16,
                  paddingTop: 6,
                  rowGap: 4,
                }}
              >
                <SearchBar
                  testID="kemono-search-bar"
                  size="compact"
                  value={searchQuery()}
                  placeholder="搜索标题、创作者或 tag:psd service:patreon"
                  clearable
                  accessibilityLabel="Kemono 归档搜索栏"
                  onChange={(e) => {
                    searchQuery.set(e.value);
                    currentPage.set(1);
                  }}
                  onSubmit={(e) => {
                    searchQuery.set(e.value);
                    currentPage.set(1);
                  }}
                  onClear={() => {
                    searchQuery.set("");
                    currentPage.set(1);
                  }}
                />
                <View
                  style={{
                    flexDirection: isCompact() ? "column" : "row",
                    alignItems: isCompact() ? "flex-start" : "center",
                    justifyContent: "space-between",
                    columnGap: 6,
                    rowGap: 4,
                  }}
                >
                  <KemonoServiceFilterBar
                    selectedService={selectedService}
                    onSelectService={(service) => {
                      selectedService.set(service);
                      currentPage.set(1);
                    }}
                    isCompact={isCompact}
                  />
                  <Chip
                    testID="kemono-followed-chip"
                    variant="filter"
                    label="仅已关注"
                    selected={onlyFollowed()}
                    accessibilityLabel="仅显示已关注创作者的作品"
                    onPress={() => {
                      onlyFollowed.update((v) => !v);
                      currentPage.set(1);
                    }}
                  />
                </View>
              </View>

              {activeTabSpec()?.supportsDate && selectedDate() ? (
                <View
                  testID="site-date-chip-row"
                  style={{
                    paddingHorizontal: isCompact() ? 10 : 16,
                    paddingVertical: 4,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Chip
                    variant="input"
                    label={selectedDate()!}
                    selected
                    closeable
                    accessibilityLabel={`已选日期 ${selectedDate()}，点击清除`}
                    onClose={() => selectedDate.set(null)}
                  />
                </View>
              ) : null}

              {lastOpenedDetail() ? (
                <View
                  testID="kemono-detail-banner"
                  style={{
                    paddingHorizontal: isCompact() ? 10 : 16,
                    paddingVertical: 4,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      color: palette().tertiary,
                    }}
                  >
                    {`详情路由：${lastOpenedDetail()}`}
                  </Text>
                  <Button
                    testID="kemono-detail-close-btn"
                    variant="text"
                    size="extraSmall"
                    label="收起"
                    accessibilityLabel="收起详情路由提示"
                    onPress={() => lastOpenedDetail.set(null)}
                  />
                </View>
              ) : null}

              <Divider orientation="horizontal" />

              <Scroll
                style={{
                  flex: 1,
                }}
              >
                <View
                  style={{
                    paddingHorizontal: isCompact() ? 10 : 16,
                    paddingTop: 10,
                    paddingBottom: isCompact() ? 80 : 16,
                    rowGap: 12,
                  }}
                >
                  {errorMessage() ? (
                    <KemonoErrorState
                      message={errorMessage()!}
                      onRetry={() => errorMessage.set(null)}
                      onDismiss={() => errorMessage.set(null)}
                      palette={palette}
                    />
                  ) : null}

                  {showCreators() ? (
                    <KemonoCreatorList
                      creators={filteredCreators}
                      selectedCreatorId={selectedCreatorId}
                      followedIds={followedIds}
                      onSelectCreator={(id) => {
                        selectedCreatorId.set(id);
                        currentPage.set(1);
                      }}
                      onToggleFollow={toggleFollow}
                      palette={palette}
                    />
                  ) : null}

                  {!errorMessage() && paginated().items.length === 0 ? (
                    <KemonoEmptyState onReset={resetFilters} palette={palette} />
                  ) : !errorMessage() ? (
                    <View
                      testID={
                        activeTabSpec()?.usesRankingLayout
                          ? "site-feed-grid-ranking"
                          : "site-feed-grid"
                      }
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        columnGap: gridMetrics().gap,
                        rowGap: gridMetrics().gap,
                      }}
                    >
                      {paginated().items.map((item, idx) => {
                        const cardWidth = gridMetrics().cardWidth;
                        const cardHeight = Math.round(cardWidth / item.aspectRatio);
                        return (
                          <KemonoPostCard
                            item={item}
                            rankBadge={
                              activeTabSpec()?.usesRankingLayout
                                ? idx + 1
                                : undefined
                            }
                            width={cardWidth}
                            height={cardHeight}
                            bookmarked={() => bookmarkedIds().has(item.id)}
                            onToggleBookmark={() => toggleBookmark(item.id)}
                            onOpenDetail={(url) => lastOpenedDetail.set(url)}
                            palette={palette}
                          />
                        );
                      })}
                    </View>
                  ) : null}

                  <KemonoPaginationBar
                    page={() => paginated().page}
                    totalPages={() => paginated().totalPages}
                    totalItems={() => paginated().totalItems}
                    pageSize={KEMONO_PAGE_SIZE}
                    onPrev={() => currentPage.update((p) => Math.max(1, p - 1))}
                    onNext={() =>
                      currentPage.update((p) =>
                        Math.min(paginated().totalPages, p + 1),
                      )
                    }
                    palette={palette}
                  />
                </View>
              </Scroll>

              {isCompact() ? (
                <NavigationBar
                  layout="horizontal"
                  accessibilityLabel="Kemono 底部导航栏"
                >
                  {dock.mobileTabs.map((nav) => (
                    <NavigationBarItem
                      label={nav.label}
                      selected={activeNavTab() === nav.id}
                      accessibilityLabel={`底部导航 ${nav.label}`}
                      onPress={() => activeNavTab.set(nav.id)}
                    />
                  ))}
                </NavigationBar>
              ) : null}
            </View>

            {/* Hidden test harness controls for theme, viewport, empty & error state switching */}
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                flexDirection: "row",
                flexWrap: "nowrap",
                justifyContent: "flex-end",
                columnGap: 2,
                opacity: 0.001,
              }}
            >
              <View
                role="button"
                testID="toggle-theme"
                accessibilityLabel="切换暗色亮色与 Energy 主题"
                onPress={cycleThemeMode}
                style={{ paddingHorizontal: 2, paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 6 }}>toggle-theme</Text>
              </View>
              <View
                role="button"
                testID="toggle-energy"
                accessibilityLabel="切换 Energy 主题"
                onPress={() =>
                  themeMode.update((m) => (m === "energy" ? "dark" : "energy"))
                }
                style={{ paddingHorizontal: 2, paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 6 }}>toggle-energy</Text>
              </View>
              <View
                role="button"
                testID="toggle-compact"
                accessibilityLabel="切换桌面与移动端布局"
                onPress={() => isCompact.update((v) => !v)}
                style={{ paddingHorizontal: 2, paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 6 }}>toggle-compact</Text>
              </View>
              <View
                role="button"
                testID="toggle-empty"
                accessibilityLabel="触发空状态测试"
                onPress={() => searchQuery.set("___no_match_kemono___")}
                style={{ paddingHorizontal: 2, paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 6 }}>toggle-empty</Text>
              </View>
              <View
                role="button"
                testID="toggle-error"
                accessibilityLabel="触发错误状态测试"
                onPress={() =>
                  errorMessage.set("模拟上游 Kemono API 超时（HTTP 504），请重试。")
                }
                style={{ paddingHorizontal: 2, paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 6 }}>toggle-error</Text>
              </View>
            </View>
          </View>
        );
      }}
    />
  );
}

mount(KemonoM3SiteHome);
