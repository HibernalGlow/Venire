import { Canvas, Image, mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  IconButton,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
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
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

export type AnimePicturesFeedState = "ready" | "empty" | "error";

export const ANIME_PICTURES_PAGE_SIZE = 4;

/**
 * Local isolated preset for NSH-27 verification without touching shared
 * `site_archetype_config.ts` while parallel multi-site groups are active.
 * Grounded 1:1 in `ptilo_qjs_anime_pictures.dart:3` and `workspace_and_query.rs:359`.
 * Color tokens are resolved strictly from `VenireExpressiveThemeProvider`.
 */
export const ANIME_PICTURES_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "anime_pictures",
  instanceId: "booru.anime_pictures",
  providerId: "anime_pictures",
  name: "Anime-Pictures",
  iconText: "AP",
  subtitle: "Anime-Pictures API v3",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: "",
  homeFeeds: ["latest"],
  sorts: ["date_desc", "date_asc", "score_desc"],
  contentTypes: ["illustration"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "GENERAL",
};

/**
 * Minimal vector brand mark for Anime-Pictures (cat-ear silhouette + smile arc).
 * Brand glyphs are domain-specific and intentionally kept outside Material Symbols.
 * Uses theme `onPrimary` token directly (no hardcoded hex).
 */
function AnimePicturesGlyphPreview(props: {
  readonly size: number;
  readonly strokeColor: () => string;
}) {
  const s = props.size;
  return (
    <Canvas
      accessibilityLabel="Anime-Pictures 站点徽标"
      style={{ width: s, height: s }}
      draw={(ctx, dim) => {
        const u = Math.min(dim.width, dim.height) / 24;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(1.3, 1.7 * u);
        ctx.strokeStyle = props.strokeColor();
        ctx.beginPath();
        ctx.moveTo(5.2 * u, 16.5 * u);
        ctx.lineTo(5.8 * u, 6.8 * u);
        ctx.lineTo(9.4 * u, 10.4 * u);
        ctx.lineTo(14.6 * u, 10.4 * u);
        ctx.lineTo(18.2 * u, 6.8 * u);
        ctx.lineTo(18.8 * u, 16.5 * u);
        ctx.closePath();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(12.0 * u, 13.8 * u, 2.2 * u, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }}
    />
  );
}

const QUICK_FILTER_TAGS: readonly { readonly id: string; readonly label: string }[] = [
  { id: "all", label: "全部" },
  { id: "ptilopsis", label: "ptilopsis" },
  { id: "landscape", label: "landscape" },
  { id: "hatsune_miku", label: "hatsune_miku" },
];

export const ANIME_PICTURES_SAMPLE_ITEMS: readonly SiteFeedWorkItem[] = [
  {
    id: "ap-834153",
    characters: [],
    copyrights: [],
    fallbackTitle:
      "ptilopsis arknights solo ultra_detailed twilight_library_architecture_study",
    artistName: "",
    bookmarkCount: 412,
    cover: coverMain,
    aspectRatio: 0.75,
    ratingBadge: "G",
    tags: [
      { name: "ptilopsis", kind: "favorite" },
      { name: "arknights", kind: "normal" },
    ],
  },
  {
    id: "ap-834154",
    characters: [],
    copyrights: [],
    fallbackTitle: "hatsune_miku vocaloid twilight",
    artistName: "",
    bookmarkCount: 980,
    cover: coverA,
    aspectRatio: 0.8,
    ratingBadge: "S",
    tags: [
      { name: "hatsune_miku", kind: "favorite" },
      { name: "twilight", kind: "normal" },
    ],
  },
  {
    id: "ap-834155",
    characters: [],
    copyrights: [],
    fallbackTitle: "landscape sunset clouds",
    artistName: "",
    bookmarkCount: 645,
    cover: coverB,
    aspectRatio: 0.72,
    ratingBadge: "G",
    tags: [{ name: "landscape", kind: "normal" }],
  },
  {
    id: "ap-834156",
    characters: [],
    copyrights: [],
    fallbackTitle: "original silver_hair ribbons",
    artistName: "",
    bookmarkCount: 318,
    cover: coverC,
    aspectRatio: 0.78,
    ratingBadge: "G",
    tags: [{ name: "original", kind: "normal" }],
  },
  {
    id: "ap-834157",
    characters: [],
    copyrights: [],
    fallbackTitle:
      "landscape morning_mist mountain_shrine reflection_in_quiet_autumn_lake",
    artistName: "",
    bookmarkCount: 527,
    cover: coverB,
    aspectRatio: 0.76,
    ratingBadge: "G",
    tags: [{ name: "landscape", kind: "normal" }],
  },
  {
    id: "ap-834158",
    characters: [],
    copyrights: [],
    fallbackTitle: "ptilopsis white_coat owl_feathers night",
    artistName: "",
    bookmarkCount: 744,
    cover: coverMain,
    aspectRatio: 0.74,
    ratingBadge: "G",
    tags: [
      { name: "ptilopsis", kind: "favorite" },
      { name: "arknights", kind: "normal" },
    ],
  },
  {
    id: "ap-834159",
    characters: [],
    copyrights: [],
    fallbackTitle: "hatsune_miku starlight concert stage",
    artistName: "",
    bookmarkCount: 1120,
    cover: coverA,
    aspectRatio: 0.79,
    ratingBadge: "S",
    tags: [{ name: "hatsune_miku", kind: "favorite" }],
  },
  {
    id: "ap-834160",
    characters: [],
    copyrights: [],
    fallbackTitle: "original monochrome_cloak rain",
    artistName: "",
    bookmarkCount: 289,
    cover: coverC,
    aspectRatio: 0.75,
    ratingBadge: "G",
    tags: [{ name: "original", kind: "normal" }],
  },
];

export function resolveAnimePicturesCardTitle(item: SiteFeedWorkItem): string {
  return (
    resolveBooruCardTitle(
      item.characters,
      item.copyrights,
      ANIME_PICTURES_SITE_PRESET.booruTitleMode,
    ) ||
    item.fallbackTitle ||
    item.id
  );
}

interface AnimePicturesParityBodyProps {
  readonly isDark: () => boolean;
  readonly isEnergy: () => boolean;
  readonly isCompact: () => boolean;
  readonly feedState: () => AnimePicturesFeedState;
  readonly onToggleTheme: () => void;
  readonly onToggleEnergy: () => void;
  readonly onToggleCompact: () => void;
  readonly onSetFeedState: (state: AnimePicturesFeedState) => void;
}

function AnimePicturesParityBody(props: AnimePicturesParityBodyProps) {
  const theme = useVenireExpressiveTheme();
  const homeTabs = resolveSiteHomeTabs(ANIME_PICTURES_SITE_PRESET);
  const dockLayout = resolveSiteDockLayout(
    ANIME_PICTURES_SITE_PRESET.canonicalKey,
    ANIME_PICTURES_SITE_PRESET.archetype,
  );

  const activeDockTab = signal("recommend");
  const activeFeedTab = signal(homeTabs[0]?.id ?? "latest");
  const activeTag = signal("all");
  const layoutMode = signal<"masonry" | "grid">("masonry");
  const page = signal(1);

  const currentTabSpec = () =>
    homeTabs.find((tab) => tab.id === activeFeedTab()) ?? homeTabs[0];

  const filteredItems = () => {
    const tag = activeTag();
    const base =
      tag === "all"
        ? ANIME_PICTURES_SAMPLE_ITEMS
        : ANIME_PICTURES_SAMPLE_ITEMS.filter((item) =>
            (item.tags ?? []).some((t) => t.name === tag),
          );
    if (currentTabSpec()?.usesRankingLayout) {
      return [...base].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
    }
    return base;
  };

  const visibleItems = () =>
    filteredItems().slice(0, page() * ANIME_PICTURES_PAGE_SIZE);

  const hasMore = () => visibleItems().length < filteredItems().length;

  const cardWidth = () =>
    props.isCompact() ? 174 : layoutMode() === "grid" ? 196 : 210;

  const handleSelectTag = (tagId: string) => {
    activeTag.set(tagId);
    page.set(1);
    if (props.feedState() !== "ready") {
      props.onSetFeedState("ready");
    }
  };

  const handleResetFilters = () => {
    activeTag.set("all");
    page.set(1);
    props.onSetFeedState("ready");
  };

  const handleLoadMore = () => {
    if (hasMore()) {
      page.update((p) => p + 1);
    }
  };

  return (
    <View
      testID="anime-pictures-site-home"
      accessibilityLabel="Anime-Pictures 站点主页"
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
          testID="anime-pictures-nav-rail"
          arrangement="top"
          accessibilityLabel="Anime-Pictures 站点导航"
          header={
            <View
              testID="anime-pictures-glyph-badge"
              accessibilityLabel="Anime-Pictures 品牌标识"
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
              <AnimePicturesGlyphPreview
                size={22}
                strokeColor={() => theme().colors.onPrimary}
              />
            </View>
          }
        >
          {dockLayout.desktopTabs.map((tab) => (
            <NavigationRailItem
              testID={`site-dock-${tab.id}`}
              accessibilityLabel={`切换到${tab.label}`}
              label={tab.label}
              selected={activeDockTab() === tab.id}
              onPress={() => activeDockTab.set(tab.id)}
            />
          ))}
        </NavigationRail>
      )}

      {/* Main Content Area */}
      <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
        {/* Header Bar */}
        <View
          style={{
            paddingHorizontal: props.isCompact() ? 14 : 20,
            paddingTop: 14,
            paddingBottom: 10,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            backgroundColor: theme().colors.surfaceContainerLow,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {props.isCompact() && (
              <View
                testID="anime-pictures-glyph-badge-compact"
                accessibilityLabel="Anime-Pictures 品牌标识"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  borderCurve: "continuous",
                  backgroundColor: theme().colors.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AnimePicturesGlyphPreview
                  size={18}
                  strokeColor={() => theme().colors.onPrimary}
                />
              </View>
            )}
            <View style={{ flexDirection: "column", gap: 1, minWidth: 0 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text
                  class="line-clamp-1"
                  style={{
                    fontSize: props.isCompact() ? 18 : 20,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                    textOverflow: "ellipsis",
                    overflow: "hidden",
                  }}
                >
                  {ANIME_PICTURES_SITE_PRESET.name}
                </Text>
                <Badge
                  inline
                  accessibilityLabel="站点原型：Booru"
                  label={ANIME_PICTURES_SITE_PRESET.archetypeBadge}
                  containerColor="primaryContainer"
                  contentColor="onPrimaryContainer"
                />
              </View>
              {!props.isCompact() && (
                <Text
                  class="line-clamp-1"
                  style={{
                    fontSize: 12,
                    color: theme().colors.onSurfaceVariant,
                    textOverflow: "ellipsis",
                    overflow: "hidden",
                  }}
                >
                  {ANIME_PICTURES_SITE_PRESET.subtitle}
                </Text>
              )}
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <IconButton
              testID="toggle-layout"
              accessibilityLabel={
                layoutMode() === "masonry" ? "切换为网格布局" : "切换为瀑布布局"
              }
              variant={layoutMode() === "grid" ? "tonal" : "outlined"}
              size="small"
              selected={layoutMode() === "grid"}
              onPress={() =>
                layoutMode.update((mode) =>
                  mode === "masonry" ? "grid" : "masonry",
                )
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
              testID="toggle-energy-btn"
              accessibilityLabel={
                props.isEnergy() ? "切换为 Expressive 主题" : "切换为 Energy 主题"
              }
              variant={props.isEnergy() ? "tonal" : "outlined"}
              size="small"
              selected={props.isEnergy()}
              onPress={props.onToggleEnergy}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: theme().colors.onSurface,
                }}
              >
                {props.isEnergy() ? "Energy" : "常规"}
              </Text>
            </IconButton>

            <IconButton
              testID="toggle-theme-btn"
              accessibilityLabel={props.isDark() ? "切换为浅色模式" : "切换为深色模式"}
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
          </View>
        </View>

        {/* Declarative Feed Tabs: strictly [最新, 最高分], NO date button + Tag Filter Chips */}
        <View
          style={{
            paddingHorizontal: props.isCompact() ? 14 : 20,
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
            accessibilityLabel="Anime-Pictures 榜单与信息流切换"
          >
            {homeTabs.map((tab) => (
              <ButtonGroupItem
                testID={`site-home-tab-${tab.id}`}
                accessibilityLabel={`切换到${tab.label}`}
                label={tab.label}
                selected={activeFeedTab() === tab.id}
                onPress={() => {
                  activeFeedTab.set(tab.id);
                  page.set(1);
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
            {QUICK_FILTER_TAGS.map((tag) => (
              <Chip
                testID={`filter-chip-${tag.id}`}
                accessibilityLabel={`按标签 ${tag.label} 筛选`}
                variant="filter"
                label={tag.label}
                selected={activeTag() === tag.id}
                onPress={() => handleSelectTag(tag.id)}
              />
            ))}
          </View>
        </View>

        {/* Scrollable Content: Ready / Empty / Error / Pagination */}
        <Scroll style={{ flex: 1 }} accessibilityLabel="Anime-Pictures 作品列表">
          <View
            style={{
              paddingHorizontal: props.isCompact() ? 14 : 20,
              paddingBottom: props.isCompact() ? 18 : 28,
              flexDirection: "column",
              gap: 16,
            }}
          >
            {props.feedState() === "error" ? (
              <Card
                testID="anime-pictures-error-state"
                accessibilityLabel="加载失败状态"
                variant="outlined"
                shape="large"
                containerColor="errorContainer"
                style={{ padding: 20, gap: 10 }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: theme().colors.error,
                  }}
                >
                  加载失败
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  Anime-Pictures API v3 响应超时，请稍后重试。
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button
                    testID="btn-error-retry"
                    accessibilityLabel="重试加载 Anime-Pictures 作品"
                    variant="filled"
                    size="small"
                    label="重试"
                    onPress={() => props.onSetFeedState("ready")}
                  />
                </View>
              </Card>
            ) : props.feedState() === "empty" || visibleItems().length === 0 ? (
              <Card
                testID="anime-pictures-empty-state"
                accessibilityLabel="暂无匹配作品空状态"
                variant="outlined"
                shape="large"
                style={{ padding: 20, gap: 10 }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  暂无匹配作品
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  当前筛选条件下没有可展示的插画条目。
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button
                    testID="btn-empty-reset"
                    accessibilityLabel="清除筛选并恢复示例数据"
                    variant="tonal"
                    size="small"
                    label="恢复示例"
                    onPress={handleResetFilters}
                  />
                </View>
              </Card>
            ) : (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: props.isCompact() ? 12 : 14,
                    alignItems: "flex-start",
                  }}
                >
                  {visibleItems().map((item, idx) => {
                    const w = cardWidth();
                    const ratio =
                      layoutMode() === "grid" ? 0.78 : (item.aspectRatio ?? 0.75);
                    const imgHeight = Math.round(w / ratio);
                    const semanticTitle = resolveAnimePicturesCardTitle(item);

                    return (
                      <Card
                        testID={`anime-pictures-card-${item.id}`}
                        accessibilityLabel={`作品 ${semanticTitle}，收藏 ${item.bookmarkCount}`}
                        variant="filled"
                        shape="large"
                        style={{
                          width: w,
                          overflow: "hidden",
                        }}
                      >
                        <View style={{ flexDirection: "column", width: w }}>
                          <View
                            style={{
                              width: w,
                              height: imgHeight,
                              position: "relative",
                            }}
                          >
                            <Image
                              src={item.cover}
                              accessibilityLabel={`作品封面 ${semanticTitle}`}
                              style={{
                                width: w,
                                height: imgHeight,
                                objectFit: "cover",
                              }}
                            />
                            {currentTabSpec()?.usesRankingLayout && (
                              <View
                                style={{ position: "absolute", top: 8, left: 8 }}
                              >
                                <Badge
                                  inline
                                  accessibilityLabel={`排名第 ${idx + 1} 名`}
                                  label={`#${idx + 1}`}
                                  containerColor="primary"
                                  contentColor="onPrimary"
                                />
                              </View>
                            )}
                            <View
                              style={{ position: "absolute", top: 8, right: 8 }}
                            >
                              <Badge
                                inline
                                accessibilityLabel={`分级 ${item.ratingBadge}`}
                                label={item.ratingBadge}
                                containerColor="secondaryContainer"
                                contentColor="onSecondaryContainer"
                              />
                            </View>
                          </View>

                          <View
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 8,
                              gap: 4,
                              minWidth: 0,
                            }}
                          >
                            <Text
                              testID={`anime-pictures-title-${item.id}`}
                              class="line-clamp-1"
                              style={{
                                fontSize: 12,
                                fontWeight: "600",
                                color: theme().colors.onSurface,
                                textOverflow: "ellipsis",
                                overflow: "hidden",
                                maxWidth: w - 20,
                              }}
                            >
                              {semanticTitle}
                            </Text>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 4,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  color: theme().colors.onSurfaceVariant,
                                }}
                              >
                                {item.id}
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

                {/* Pagination Boundary Footer */}
                <View
                  testID="anime-pictures-pagination"
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    paddingTop: 4,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme().colors.onSurfaceVariant,
                    }}
                  >
                    {`已显示 ${visibleItems().length} / ${filteredItems().length} 项`}
                  </Text>
                  {hasMore() ? (
                    <Button
                      testID="btn-load-more"
                      accessibilityLabel="加载更多 Anime-Pictures 作品"
                      variant="tonal"
                      size="small"
                      label="加载更多"
                      onPress={handleLoadMore}
                    />
                  ) : (
                    <Button
                      testID="btn-pagination-end"
                      accessibilityLabel="已显示全部作品"
                      variant="outlined"
                      size="small"
                      disabled
                      label="已显示全部"
                    />
                  )}
                </View>
              </>
            )}
          </View>
        </Scroll>
      </View>

      {/* Mobile: nsh-m3 NavigationBar */}
      {props.isCompact() && (
        <NavigationBar
          testID="anime-pictures-mobile-nav-bar"
          layout="vertical"
          accessibilityLabel="Anime-Pictures 底部导航"
        >
          {dockLayout.mobileTabs.map((tab) => (
            <NavigationBarItem
              testID={`site-mobile-dock-${tab.id}`}
              accessibilityLabel={`切换到${tab.label}`}
              label={tab.label}
              selected={activeDockTab() === tab.id}
              onPress={() => activeDockTab.set(tab.id)}
            />
          ))}
        </NavigationBar>
      )}

      {/* Hidden test triggers for theme, Energy, responsive & boundary states */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          flexDirection: "row",
          flexWrap: "wrap",
          maxWidth: 380,
          opacity: 0.01,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="切换深浅色主题"
          onPress={props.onToggleTheme}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-energy"
          accessibilityLabel="切换 Energy 主题"
          onPress={props.onToggleEnergy}
        >
          <Text>toggle-energy</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          accessibilityLabel="切换桌面或移动布局"
          onPress={props.onToggleCompact}
        >
          <Text>toggle-compact</Text>
        </View>
        <View
          role="button"
          testID="toggle-state-empty"
          accessibilityLabel="切换至空状态"
          onPress={() => props.onSetFeedState("empty")}
        >
          <Text>toggle-state-empty</Text>
        </View>
        <View
          role="button"
          testID="toggle-state-error"
          accessibilityLabel="切换至错误状态"
          onPress={() => props.onSetFeedState("error")}
        >
          <Text>toggle-state-error</Text>
        </View>
        <View
          role="button"
          testID="toggle-state-ready"
          accessibilityLabel="恢复正常列表状态"
          onPress={() => props.onSetFeedState("ready")}
        >
          <Text>toggle-state-ready</Text>
        </View>
      </View>
    </View>
  );
}

function AnimePicturesRealParity() {
  const isDark = signal(true);
  const isEnergy = signal(false);
  const isCompact = signal(false);
  const feedState = signal<AnimePicturesFeedState>("ready");

  return (
    <VenireExpressiveThemeProvider
      preset={isEnergy() ? "energy" : "indigoNight"}
      scheme="expressive"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <AnimePicturesParityBody
        isDark={isDark}
        isEnergy={isEnergy}
        isCompact={isCompact}
        feedState={feedState}
        onToggleTheme={() => isDark.update((v) => !v)}
        onToggleEnergy={() => isEnergy.update((v) => !v)}
        onToggleCompact={() => isCompact.update((v) => !v)}
        onSetFeedState={(next) => feedState.set(next)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(AnimePicturesRealParity);

export default AnimePicturesRealParity;
