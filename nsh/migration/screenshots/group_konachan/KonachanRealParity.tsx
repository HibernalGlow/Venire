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
  type ColorScheme,
} from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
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

function truncateKonachanLabel(text: string, maxChars: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  const chars = Array.from(normalized);
  if (chars.length <= maxChars) return normalized;
  return `${chars.slice(0, Math.max(1, maxChars - 1)).join("").trimEnd()}…`;
}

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
    ratingBadge: "Q",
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
    ratingBadge: "E",
    tags: [{ name: "night_sky", kind: "normal" }],
  },
];

function KonachanParityBody(props: {
  readonly isDark: () => boolean;
  readonly isEnergy: () => boolean;
  readonly isCompact: () => boolean;
  readonly onToggleTheme: () => void;
  readonly onToggleEnergy: () => void;
  readonly onToggleCompact: () => void;
}) {
  const expressiveTheme = useVenireExpressiveTheme();
  const tabs = resolveSiteHomeTabs(KONACHAN_SITE_PRESET);
  const selectedTabId = signal<string>(tabs[0]?.id ?? "latest");
  const activeNavTab = signal<string>("recommend");
  const selectedDate = signal<string | null>(null);
  const searchQuery = signal<string>("");
  const activeTag = signal<string | null>(null);
  const feedState = signal<KonachanFeedState>("ready");
  const selectedDetail = signal<KonachanDetailRouteParams | null>(null);
  const currentPage = signal(1);
  const PAGE_SIZE = 3;

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const visibleItems = () =>
    filterKonachanItems(SAMPLE_ITEMS, searchQuery(), activeTag());

  const resetFilters = () => {
    searchQuery.set("");
    activeTag.set(null);
    currentPage.set(1);
    feedState.set("ready");
  };

  const scheme = expressiveTheme().colors as ColorScheme;
  const compact = props.isCompact();
  const metrics = computeKonachanGridMetrics(compact ? 293 : 960, compact);
  const items = visibleItems();
  const effectiveState: KonachanFeedState =
    feedState() === "error"
      ? "error"
      : feedState() === "empty" || items.length === 0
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
                    accessibilityLabel={`站点原型 ${KONACHAN_SITE_PRESET.archetypeBadge}`}
                    label={KONACHAN_SITE_PRESET.archetypeBadge}
                    containerColor="secondaryContainer"
                    contentColor="onSecondaryContainer"
                  />
                  <Badge
                    inline
                    accessibilityLabel={`图源引擎 ${KONACHAN_SITE_PRESET.providerId}`}
                    label={KONACHAN_SITE_PRESET.providerId}
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                  />
                  <Badge
                    inline
                    testID="konachan-theme-badge"
                    accessibilityLabel={`当前主题 ${props.isEnergy() ? "Energy" : "Expressive"} ${props.isDark() ? "暗色" : "亮色"}`}
                    label={`${props.isEnergy() ? "Energy" : "常规"} · ${props.isDark() ? "暗" : "亮"}`}
                    containerColor={props.isEnergy() ? "tertiaryContainer" : "surfaceContainerHigh"}
                    contentColor={props.isEnergy() ? "onTertiaryContainer" : "onSurface"}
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
                        onPress={() => {
                          selectedTabId.set(tab.id);
                          currentPage.set(1);
                        }}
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
                onToggleTag={(tag) => {
                  activeTag.set(activeTag() === tag ? null : tag);
                  currentPage.set(1);
                }}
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
                      {(() => {
                        const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
                        const safePage = Math.min(currentPage(), totalPages);
                        const startIdx = (safePage - 1) * PAGE_SIZE;
                        return items.slice(startIdx, startIdx + PAGE_SIZE).map((item, idx) => {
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
                                      accessibilityLabel={`排名第 ${startIdx + idx + 1}`}
                                      label={`#${startIdx + idx + 1}`}
                                      containerColor="primaryContainer"
                                      contentColor="onPrimaryContainer"
                                    />
                                  </View>
                                ) : null}
                                {item.ratingBadge ? (
                                  <View style={{ position: "absolute", top: 6, right: 6 }}>
                                    <Badge
                                      inline
                                      testID={`konachan-rating-badge-${item.id}`}
                                      accessibilityLabel={
                                        item.ratingBadge === "E"
                                          ? "评级 E 限制级"
                                          : item.ratingBadge === "Q"
                                            ? "评级 Q 敏感"
                                            : "评级 S 全年龄"
                                      }
                                      label={item.ratingBadge}
                                      containerColor={
                                        item.ratingBadge === "E"
                                          ? "errorContainer"
                                          : item.ratingBadge === "Q"
                                            ? "tertiaryContainer"
                                            : "secondaryContainer"
                                      }
                                      contentColor={
                                        item.ratingBadge === "E"
                                          ? "onErrorContainer"
                                          : item.ratingBadge === "Q"
                                            ? "onTertiaryContainer"
                                            : "onSecondaryContainer"
                                      }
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
                                    flexShrink: 1,
                                    minWidth: 0,
                                  }}
                                >
                                  {truncateKonachanLabel(title, compact ? 20 : 34)}
                                </Text>
                                <View
                                  style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    columnGap: 4,
                                    minWidth: 0,
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontSize: 11,
                                      color: scheme.onSurfaceVariant,
                                      flexShrink: 1,
                                      minWidth: 0,
                                    }}
                                  >
                                    {truncateKonachanLabel(item.artistName, compact ? 12 : 20)}
                                  </Text>
                                  <Badge
                                    inline
                                    accessibilityLabel={`收藏数 ${item.bookmarkCount}`}
                                    label={String(item.bookmarkCount)}
                                    containerColor="secondaryContainer"
                                    contentColor="onSecondaryContainer"
                                  />
                                </View>
                              </View>
                            </View>
                          </Card>
                        );
                      }); })()}
                    </View>
                  )}
                  {effectiveState === "ready" ? (() => {
                    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
                    const safePage = Math.min(currentPage(), totalPages);
                    return (
                      <View
                        testID="konachan-pagination"
                        accessibilityLabel="Konachan 分页导航"
                        style={{
                          flexDirection: "row",
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "space-between",
                          rowGap: 6,
                          columnGap: 8,
                          paddingTop: 4,
                        }}
                      >
                        <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>
                          共 {items.length} 篇
                        </Text>
                        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                          <Button
                            testID="konachan-page-prev"
                            variant="tonal"
                            size="extraSmall"
                            label="上一页"
                            accessibilityLabel={safePage <= 1 ? "上一页（已到首页）" : "上一页"}
                            disabled={safePage <= 1}
                            onPress={() => currentPage.set(Math.max(1, safePage - 1))}
                          />
                          <Badge
                            inline
                            testID="konachan-page-indicator"
                            accessibilityLabel={`当前第 ${safePage} 页，共 ${totalPages} 页`}
                            label={`第 ${safePage} / ${totalPages} 页`}
                            containerColor="surfaceContainerHigh"
                            contentColor="onSurface"
                          />
                          <Button
                            testID="konachan-page-next"
                            variant="tonal"
                            size="extraSmall"
                            label="下一页"
                            accessibilityLabel={safePage >= totalPages ? "下一页（已到末页）" : "下一页"}
                            disabled={safePage >= totalPages}
                            onPress={() => currentPage.set(Math.min(totalPages, safePage + 1))}
                          />
                        </View>
                      </View>
                    );
                  })() : null}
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
                label={props.isDark() ? "dark" : "light"}
                selected={props.isDark()}
                accessibilityLabel="切换暗亮色主题状态"
                onPress={props.onToggleTheme}
              />
              <Chip
                variant="filter"
                testID="toggle-energy"
                label={props.isEnergy() ? "energy" : "calm"}
                selected={props.isEnergy()}
                accessibilityLabel="切换 Energy 主题模式"
                onPress={props.onToggleEnergy}
              />
              <Chip
                variant="filter"
                testID="toggle-compact"
                label="compact"
                selected={props.isCompact()}
                accessibilityLabel="切换移动紧凑布局"
                onPress={props.onToggleCompact}
              />
              <Chip
                variant="filter"
                testID="toggle-empty-state"
                label="empty"
                selected={feedState() === "empty"}
                accessibilityLabel="切换空状态预览"
                onPress={() =>
                  feedState.set(feedState() === "empty" ? "ready" : "empty")
                }
              />
            </View>
    </View>
  );
}

function KonachanRealParity() {
  const isDark = signal(true);
  const isEnergy = signal(false);
  const isCompact = signal(false);

  return (
    <VenireExpressiveThemeProvider
      preset={isEnergy() ? "energy" : undefined}
      customSeedColor={isEnergy() ? undefined : KONACHAN_SITE_PRESET.accentColor}
      scheme="expressive"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <KonachanParityBody
        isDark={isDark}
        isEnergy={isEnergy}
        isCompact={isCompact}
        onToggleTheme={() => isDark.update((v) => !v)}
        onToggleEnergy={() => isEnergy.update((v) => !v)}
        onToggleCompact={() => isCompact.update((v) => !v)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(KonachanRealParity);

export default KonachanRealParity;
