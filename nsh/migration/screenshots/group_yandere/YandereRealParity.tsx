import { Canvas, Image, mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  IconButton,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  Toolbar,
} from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  resolveBooruCardTitle,
  resolveSiteDockLayout,
  resolveSiteHomeTabs,
  type SiteFeedWorkItem,
} from "../../../packages/venire-ui/src/components/sites";
import {
  clampAspectRatio,
  ratingBadgeMeta,
  YANDERE_RATING_FILTERS,
  YANDERE_SITE_PRESET,
  type YandereRating,
  type YandereRatingFilter,
} from "./yandere_preset";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

interface YandereWorkItem extends SiteFeedWorkItem {
  readonly rating: YandereRating;
}

/**
 * 1:1 port of `_gSiteYandere` from `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:150-161`:
 * Stylized Y letterform + center ribbon dot (uses theme tokens only, zero hardcoded hex).
 */
function YandereGlyphPreview(props: {
  readonly size: number;
  readonly strokeColor: () => string;
  readonly dotColor: () => string;
}) {
  const s = props.size;
  return (
    <Canvas
      accessibilityLabel="Yande.re 站点图标"
      style={{ width: s, height: s }}
      draw={(ctx, dim) => {
        const u = Math.min(dim.width, dim.height) / 24;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(1.3, 1.8 * u);
        ctx.strokeStyle = props.strokeColor();
        ctx.beginPath();
        ctx.moveTo(5.2 * u, 4.8 * u);
        ctx.lineTo(12.0 * u, 12.2 * u);
        ctx.lineTo(18.8 * u, 4.8 * u);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(12.0 * u, 12.2 * u);
        ctx.lineTo(12.0 * u, 19.6 * u);
        ctx.stroke();

        ctx.fillStyle = props.dotColor();
        ctx.beginPath();
        ctx.arc(12.0 * u, 5.2 * u, 1.3 * u, 0, Math.PI * 2);
        ctx.fill();
      }}
    />
  );
}

const SAMPLE_ITEMS: readonly YandereWorkItem[] = [
  {
    id: "1184001",
    characters: ["azusa_nakano", "yui_hirasawa"],
    copyrights: ["k_on"],
    artistName: "horiguchi_yukiko",
    bookmarkCount: 642,
    cover: coverMain,
    aspectRatio: 0.72,
    rating: "S",
    ratingBadge: "S",
    tags: [
      { name: "highres", kind: "favorite" },
      { name: "scan", kind: "normal" },
    ],
  },
  {
    id: "1184002",
    characters: ["hatsune_miku"],
    copyrights: ["vocaloid"],
    artistName: "redjuice",
    bookmarkCount: 1280,
    cover: coverA,
    aspectRatio: 0.78,
    rating: "S",
    ratingBadge: "S",
    tags: [
      { name: "wallpaper", kind: "favorite" },
      { name: "absurdres", kind: "normal" },
    ],
  },
  {
    id: "1184003",
    characters: ["frieren"],
    copyrights: ["sousou_no_frieren"],
    artistName: "kanon",
    bookmarkCount: 894,
    cover: coverB,
    // Intentionally extreme ratio to exercise clampAspectRatio guard
    aspectRatio: 0.25,
    rating: "Q",
    ratingBadge: "Q",
    tags: [
      { name: "landscape", kind: "normal" },
      { name: "highres", kind: "favorite" },
    ],
  },
  {
    id: "1184004",
    characters: [],
    copyrights: ["original"],
    artistName: "tony_taka",
    bookmarkCount: 510,
    cover: coverC,
    aspectRatio: 2.4,
    rating: "E",
    ratingBadge: "E",
    tags: [{ name: "artbook", kind: "normal" }],
  },
];

const DEFAULT_RANKING_DATE = "2026-12-27";

type FeedViewState = "normal" | "empty" | "error";

interface YandereParityBodyProps {
  readonly isDark: () => boolean;
  readonly isCompact: () => boolean;
  readonly onToggleTheme: () => void;
  readonly onToggleCompact: () => void;
}

function YandereParityBody(props: YandereParityBodyProps) {
  const theme = useVenireExpressiveTheme();
  const homeTabs = resolveSiteHomeTabs(YANDERE_SITE_PRESET);
  const dockLayout = resolveSiteDockLayout(
    YANDERE_SITE_PRESET.canonicalKey,
    YANDERE_SITE_PRESET.archetype,
  );

  const activeDockTab = signal("recommend");
  const activeFeedTab = signal(homeTabs[0]?.id ?? "latest");
  const selectedDate = signal<string | null>(null);
  const selectedRating = signal<YandereRatingFilter>("ALL");
  const activeTag = signal<string | null>(null);
  const layoutMode = signal<"masonry" | "grid">("masonry");
  const viewState = signal<FeedViewState>("normal");
  const currentPage = signal(1);
  const PAGE_SIZE = 3;

  const currentTabSpec = () =>
    homeTabs.find((tab) => tab.id === activeFeedTab()) ?? homeTabs[0];

  const cardWidth = () => (props.isCompact() ? 132 : layoutMode() === "grid" ? 196 : 210);

  const filteredItems = () => {
    if (viewState() === "empty") return [];
    const ratingFilter = selectedRating();
    const tagFilter = activeTag();
    return SAMPLE_ITEMS.filter((item) => {
      if (ratingFilter !== "ALL" && item.rating !== ratingFilter) return false;
      if (tagFilter && !item.tags?.some((tag) => tag.name === tagFilter)) return false;
      return true;
    });
  };

  const resetFilters = () => {
    selectedRating.set("ALL");
    activeTag.set(null);
    selectedDate.set(null);
    currentPage.set(1);
    viewState.set("normal");
  };

  const totalPages = () => Math.max(1, Math.ceil(filteredItems().length / PAGE_SIZE));
  const safePage = () => Math.min(currentPage(), totalPages());
  const pagedItems = () => {
    const start = (safePage() - 1) * PAGE_SIZE;
    return filteredItems().slice(start, start + PAGE_SIZE);
  };

  return (
    <View
      testID="yandere-site-home"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        flexDirection: props.isCompact() ? "column" : "row",
        backgroundColor: theme().colors.surface,
      }}
    >
      {/* Desktop: nsh-m3 NavigationRail */}
      {!props.isCompact() && (
        <NavigationRail
          testID="yandere-nav-rail"
          arrangement="top"
          accessibilityLabel="Yande.re 站点导航"
          header={
            <View
              testID="yandere-glyph-badge"
              accessibilityLabel="Yande.re 站点徽标"
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                borderCurve: "continuous",
                backgroundColor: theme().colors.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <YandereGlyphPreview
                size={22}
                strokeColor={() => theme().colors.onPrimary}
                dotColor={() => theme().colors.primaryContainer}
              />
            </View>
          }
        >
          {dockLayout.desktopTabs.map((tab) => (
            <NavigationRailItem
              testID={`site-dock-${tab.id}`}
              label={tab.label}
              accessibilityLabel={`切换到${tab.label}`}
              selected={activeDockTab() === tab.id}
              onPress={() => activeDockTab.set(tab.id)}
            />
          ))}
        </NavigationRail>
      )}

      {/* Main Content Area */}
      <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
        {/* Header Bar with nsh-m3 Toolbar */}
        <View
          style={{
            paddingHorizontal: props.isCompact() ? 12 : 20,
            paddingTop: 14,
            paddingBottom: 10,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            backgroundColor: theme().colors.surfaceContainerLow,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            {props.isCompact() && (
              <View
                testID="yandere-glyph-badge-compact"
                accessibilityLabel="Yande.re 站点徽标"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  borderCurve: "continuous",
                  backgroundColor: theme().colors.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <YandereGlyphPreview
                  size={18}
                  strokeColor={() => theme().colors.onPrimary}
                  dotColor={() => theme().colors.primaryContainer}
                />
              </View>
            )}
            <View style={{ flexDirection: "column", gap: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text
                  style={{
                    fontSize: props.isCompact() ? 17 : 20,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  {YANDERE_SITE_PRESET.name}
                </Text>
                <Badge
                  inline
                  accessibilityLabel={`站点原型 ${YANDERE_SITE_PRESET.archetypeBadge}`}
                  label={YANDERE_SITE_PRESET.archetypeBadge}
                  containerColor="primaryContainer"
                  contentColor="onPrimaryContainer"
                />
              </View>
              {!props.isCompact() && (
                <Text
                  style={{
                    fontSize: 12,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  {YANDERE_SITE_PRESET.subtitle}
                </Text>
              )}
            </View>
          </View>

          <Toolbar
            testID="yandere-toolbar"
            variant="floating"
            color="standard"
            accessibilityLabel="Yande.re 视图工具栏"
          >
            <IconButton
              testID="toggle-layout"
              accessibilityLabel="切换布局模式"
              variant={layoutMode() === "grid" ? "tonal" : "outlined"}
              size="small"
              selected={layoutMode() === "grid"}
              onPress={() =>
                layoutMode.update((mode) => (mode === "masonry" ? "grid" : "masonry"))
              }
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: theme().colors.onSurface,
                }}
              >
                {layoutMode() === "masonry" ? "瀑布" : "网格"}
              </Text>
            </IconButton>

            <IconButton
              testID="toggle-theme-btn"
              accessibilityLabel="切换深浅色主题"
              variant="outlined"
              size="small"
              onPress={props.onToggleTheme}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: theme().colors.onSurface,
                }}
              >
                {props.isDark() ? "暗" : "亮"}
              </Text>
            </IconButton>
          </Toolbar>
        </View>

        <Divider inset="fullWidth" />

        {/* Declarative Feed Tabs + Rating Filters + Active Filter Chips */}
        <View
          style={{
            paddingHorizontal: props.isCompact() ? 10 : 20,
            paddingVertical: 10,
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            backgroundColor: theme().colors.surface,
          }}
        >
          <ButtonGroup
            variant="connected"
            size="small"
            accessibilityLabel="Yande.re 内容分区切换"
          >
            {homeTabs.map((tab) => (
              <ButtonGroupItem
                testID={`site-home-tab-${tab.id}`}
                label={tab.label}
                accessibilityLabel={`切换到${tab.label}`}
                selected={activeFeedTab() === tab.id}
                onPress={() => {
                  activeFeedTab.set(tab.id);
                  if (!tab.supportsDate) {
                    selectedDate.set(null);
                  }
                }}
              />
            ))}
          </ButtonGroup>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 6,
            }}
          >
            <ButtonGroup
              testID="yandere-rating-filter-group"
              variant="connected"
              size="extraSmall"
              accessibilityLabel="Yande.re 评级筛选"
            >
              {YANDERE_RATING_FILTERS.map((filter) => (
                <ButtonGroupItem
                  testID={`rating-filter-${filter.id}`}
                  label={filter.label}
                  accessibilityLabel={filter.accessibilityLabel}
                  selected={selectedRating() === filter.id}
                  onPress={() => selectedRating.set(filter.id)}
                />
              ))}
            </ButtonGroup>

            {currentTabSpec()?.supportsDate && (
              <Chip
                testID="site-action-date"
                variant="filter"
                label="日期"
                accessibilityLabel="按日期筛选热门榜单"
                selected={selectedDate() !== null}
                onPress={() => selectedDate.set(DEFAULT_RANKING_DATE)}
              />
            )}

            {selectedDate() !== null && (
              <Chip
                testID="site-date-chip-clear"
                variant="input"
                label={`${selectedDate()} ×`}
                accessibilityLabel={`清除日期筛选 ${selectedDate()}`}
                selected
                closeable
                onPress={() => selectedDate.set(null)}
                onClose={() => selectedDate.set(null)}
              />
            )}

            {activeTag() !== null && (
              <Chip
                testID="site-tag-chip-clear"
                variant="input"
                label={`#${activeTag()} ×`}
                accessibilityLabel={`清除标签筛选 ${activeTag()}`}
                selected
                closeable
                onPress={() => activeTag.set(null)}
                onClose={() => activeTag.set(null)}
              />
            )}
          </View>
        </View>

        {/* Body: Error State / Empty State / Feed Grid */}
        <Scroll style={{ flex: 1 }}>
          {viewState() === "error" ? (
            <View
              testID="yandere-error-state"
              style={{
                paddingHorizontal: props.isCompact() ? 12 : 20,
                paddingVertical: 28,
              }}
            >
              <Card
                variant="outlined"
                shape="large"
                containerColor="surfaceContainerLow"
                accessibilityLabel="加载失败状态卡片"
                style={{ padding: 20, gap: 10 }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: theme().colors.error,
                  }}
                >
                  Yande.re 图源加载失败
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  请检查网络连接或稍后重试（Moebooru API 暂不可达）。
                </Text>
                <View style={{ flexDirection: "row", paddingTop: 4 }}>
                  <Button
                    testID="yandere-error-retry"
                    variant="filled"
                    size="small"
                    label="重试加载"
                    accessibilityLabel="重试加载 Yande.re 作品列表"
                    onPress={() => viewState.set("normal")}
                  />
                </View>
              </Card>
            </View>
          ) : filteredItems().length === 0 ? (
            <View
              testID="yandere-empty-state"
              style={{
                paddingHorizontal: props.isCompact() ? 12 : 20,
                paddingVertical: 28,
              }}
            >
              <Card
                variant="outlined"
                shape="large"
                containerColor="surfaceContainerLow"
                accessibilityLabel="空结果状态卡片"
                style={{ padding: 20, gap: 10 }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  暂无符合条件的 Yande.re 作品
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  可切换评级筛选（全部 / S / Q / E）或清除当前标签与日期条件。
                </Text>
                <View style={{ flexDirection: "row", paddingTop: 4 }}>
                  <Button
                    testID="yandere-empty-reset"
                    variant="tonal"
                    size="small"
                    label="重置筛选"
                    accessibilityLabel="重置 Yande.re 全部筛选条件"
                    onPress={resetFilters}
                  />
                </View>
              </Card>
            </View>
          ) : (
            <>
            <View
              style={{
                paddingHorizontal: props.isCompact() ? 10 : 20,
                paddingBottom: props.isCompact() ? 14 : 24,
                flexDirection: "row",
                flexWrap: "wrap",
                gap: props.isCompact() ? 10 : 14,
                alignItems: "flex-start",
              }}
            >
              {pagedItems().map((item, idx) => {
                const w = cardWidth();
                const ratio = clampAspectRatio(
                  layoutMode() === "grid" ? 0.78 : item.aspectRatio,
                );
                const imgHeight = Math.round(w / ratio);
                const semanticTitle = resolveBooruCardTitle(
                  item.characters,
                  item.copyrights,
                  YANDERE_SITE_PRESET.booruTitleMode,
                );
                const badgeMeta = ratingBadgeMeta(item.rating);

                return (
                  <Card
                    testID={`yandere-card-${item.id}`}
                    accessibilityLabel={`${semanticTitle}，画师 ${item.artistName}，${badgeMeta.accessibilityLabel}`}
                    variant="filled"
                    shape="large"
                    style={{
                      width: w,
                      overflow: "hidden",
                    }}
                  >
                    <View style={{ flexDirection: "column" }}>
                      <View style={{ width: w, height: imgHeight, position: "relative" }}>
                        <Image
                          src={item.cover}
                          accessibilityLabel={`${semanticTitle} 封面图`}
                          style={{ width: w, height: imgHeight, objectFit: "cover" }}
                        />
                        {currentTabSpec()?.usesRankingLayout && (
                          <View
                            style={{
                              position: "absolute",
                              top: 8,
                              left: 8,
                            }}
                          >
                            <Badge
                              inline
                              accessibilityLabel={`排名第 ${(safePage() - 1) * PAGE_SIZE + idx + 1}`}
                              label={`#${(safePage() - 1) * PAGE_SIZE + idx + 1}`}
                              containerColor="primary"
                              contentColor="onPrimary"
                            />
                          </View>
                        )}
                        <View
                          style={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                          }}
                        >
                          <Badge
                            inline
                            testID={`yandere-rating-badge-${item.id}`}
                            accessibilityLabel={badgeMeta.accessibilityLabel}
                            label={badgeMeta.label}
                            containerColor={badgeMeta.containerColor}
                            contentColor={badgeMeta.contentColor}
                          />
                        </View>
                      </View>

                      <View
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 8,
                          gap: 4,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "600",
                            color: theme().colors.onSurface,
                          }}
                        >
                          {semanticTitle}
                        </Text>

                        {!props.isCompact() && item.tags && item.tags.length > 0 && (
                          <View
                            style={{
                              flexDirection: "row",
                              flexWrap: "wrap",
                              gap: 4,
                            }}
                          >
                            {item.tags.slice(0, 2).map((tag) => (
                              <Chip
                                testID={`yandere-tag-${item.id}-${tag.name}`}
                                variant={tag.kind === "favorite" ? "filter" : "assist"}
                                label={`#${tag.name}`}
                                accessibilityLabel={`按标签 ${tag.name} 筛选`}
                                selected={activeTag() === tag.name}
                                onPress={() =>
                                  activeTag.set(
                                    activeTag() === tag.name ? null : tag.name,
                                  )
                                }
                              />
                            ))}
                          </View>
                        )}

                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              color: theme().colors.onSurfaceVariant,
                            }}
                          >
                            {item.artistName}
                          </Text>
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: "600",
                              color: theme().colors.primary,
                            }}
                          >
                            ♥ {item.bookmarkCount}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
            <View
              testID="yandere-pagination"
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: props.isCompact() ? 10 : 20,
                paddingBottom: props.isCompact() ? 14 : 20,
              }}
            >
              <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                共 {filteredItems().length} 篇
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Button
                  testID="yandere-page-prev"
                  variant="tonal"
                  size="extraSmall"
                  label="上一页"
                  accessibilityLabel={safePage() <= 1 ? "上一页（已到首页）" : "上一页"}
                  disabled={safePage() <= 1}
                  onPress={() => currentPage.set(Math.max(1, safePage() - 1))}
                />
                <Text
                  testID="yandere-page-indicator"
                  style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}
                >
                  第 {safePage()} / {totalPages()} 页
                </Text>
                <Button
                  testID="yandere-page-next"
                  variant="tonal"
                  size="extraSmall"
                  label="下一页"
                  accessibilityLabel={safePage() >= totalPages() ? "下一页（已到末页）" : "下一页"}
                  disabled={safePage() >= totalPages()}
                  onPress={() => currentPage.set(Math.min(totalPages(), safePage() + 1))}
                />
              </View>
            </View>
            </>
          )}
        </Scroll>
      </View>

      {/* Mobile: nsh-m3 NavigationBar (5 destinations, zero overflow at 293pt) */}
      {props.isCompact() && (
        <NavigationBar
          testID="yandere-mobile-nav-bar"
          layout="vertical"
          accessibilityLabel="Yande.re 底部导航"
        >
          {dockLayout.mobileTabs.map((tab) => (
            <NavigationBarItem
              testID={`site-mobile-dock-${tab.id}`}
              label={tab.label}
              accessibilityLabel={`切换到${tab.label}`}
              selected={activeDockTab() === tab.id}
              onPress={() => activeDockTab.set(tab.id)}
            />
          ))}
        </NavigationBar>
      )}

      {/* Hidden test controls for theme, responsive & state switching */}
      <View
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          flexDirection: "row",
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="切换主题（测试控制）"
          onPress={props.onToggleTheme}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          accessibilityLabel="切换移动紧凑布局（测试控制）"
          onPress={props.onToggleCompact}
        >
          <Text>toggle-compact</Text>
        </View>
        <View
          role="button"
          testID="toggle-empty"
          accessibilityLabel="切换空态预览（测试控制）"
          onPress={() =>
            viewState.update((state) => (state === "empty" ? "normal" : "empty"))
          }
        >
          <Text>toggle-empty</Text>
        </View>
        <View
          role="button"
          testID="toggle-error"
          accessibilityLabel="切换错误态预览（测试控制）"
          onPress={() =>
            viewState.update((state) => (state === "error" ? "normal" : "error"))
          }
        >
          <Text>toggle-error</Text>
        </View>
      </View>
    </View>
  );
}

function YandereRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);

  return (
    <VenireExpressiveThemeProvider
      customSeedColor={YANDERE_SITE_PRESET.accentColor}
      scheme="expressive"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <YandereParityBody
        isDark={isDark}
        isCompact={isCompact}
        onToggleTheme={() => isDark.update((v) => !v)}
        onToggleCompact={() => isCompact.update((v) => !v)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(YandereRealParity);

export default YandereRealParity;
