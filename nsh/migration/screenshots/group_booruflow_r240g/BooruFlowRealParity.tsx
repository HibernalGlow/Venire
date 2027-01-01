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
  Toolbar,
} from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  AppGlyphs,
  VenireGlyph,
} from "../../../packages/venire-ui/src/components/icons/VenireGlyph";
import { resolveBooruCardTitle } from "../../../packages/venire-ui/src/components/sites";
import {
  BOORUFLOW_DESKTOP_RAIL_TABS,
  BOORUFLOW_ENABLED_SOURCES,
  BOORUFLOW_FANOUT_STATS,
  BOORUFLOW_MOBILE_DOCK_TABS,
  BOORUFLOW_RATING_FILTERS,
  BOORUFLOW_SITE_PRESET,
  clampAspectRatio,
  dedupeWorksByMd5,
  ratingBadgeMeta,
  type BooruFlowDockTab,
  type BooruFlowRatingFilter,
  type BooruFlowSourceId,
  type BooruFlowThemeMode,
  type BooruFlowWorkItem,
} from "./booruflow_preset";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

const SHARED_DUPLICATE_MD5 = "9f8e7d6c5b4a32109f8e7d6c5b4a3210";

const SAMPLE_ITEMS: readonly BooruFlowWorkItem[] = [
  {
    id: "db-781024",
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    md5: SHARED_DUPLICATE_MD5,
    characters: ["hatsune_miku"],
    copyrights: ["vocaloid"],
    artistName: "redjuice",
    bookmarkCount: 1520,
    cover: coverMain,
    aspectRatio: 0.74,
    rating: "S",
    ratingBadge: "S",
    tags: [
      { name: "highres", kind: "favorite" },
      { name: "scenery", kind: "normal" },
    ],
  },
  {
    id: "yd-1184002",
    sourceId: "yandere",
    sourceDisplayName: "Yande.re",
    md5: SHARED_DUPLICATE_MD5,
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
      { name: "highres", kind: "normal" },
    ],
  },
  {
    id: "gb-9421005",
    sourceId: "gelbooru",
    sourceDisplayName: "Gelbooru",
    md5: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
    characters: ["frieren"],
    copyrights: ["sousou_no_frieren"],
    artistName: "kanon",
    bookmarkCount: 894,
    cover: coverB,
    aspectRatio: 0.25,
    rating: "Q",
    ratingBadge: "Q",
    tags: [
      { name: "landscape", kind: "normal" },
      { name: "highres", kind: "favorite" },
    ],
  },
  {
    id: "wh-k8x9m2",
    sourceId: "wallhaven",
    sourceDisplayName: "Wallhaven",
    md5: "0123456789abcdef0123456789abcdef",
    characters: [],
    copyrights: ["original"],
    artistName: "wlop",
    bookmarkCount: 2310,
    cover: coverC,
    aspectRatio: 2.4,
    rating: "S",
    ratingBadge: "S",
    tags: [
      { name: "wallpaper", kind: "favorite" },
      { name: "absurdres", kind: "normal" },
    ],
  },
  {
    id: "db-781099",
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    md5: "fedcba9876543210fedcba9876543210",
    characters: ["azusa_nakano"],
    copyrights: ["k_on"],
    artistName: "horiguchi_yukiko",
    bookmarkCount: 642,
    cover: coverMain,
    aspectRatio: 0.82,
    rating: "E",
    ratingBadge: "E",
    tags: [{ name: "artbook", kind: "normal" }],
  },
];

type FeedViewState = "normal" | "empty" | "error";

const THEME_ORDER: readonly BooruFlowThemeMode[] = [
  "sage_dark",
  "sage_light",
  "energy_dark",
  "energy_light",
];

function themeModeLabel(mode: BooruFlowThemeMode): string {
  switch (mode) {
    case "sage_light":
      return "Sage 亮";
    case "energy_dark":
      return "Energy 暗";
    case "energy_light":
      return "Energy 亮";
    case "sage_dark":
    default:
      return "Sage 暗";
  }
}

function resolveThemeProviderProps(mode: BooruFlowThemeMode): {
  preset: VenirePalettePreset;
  scheme: "expressive" | "tonalSpot";
  appearanceOverride: "dark" | "light";
} {
  switch (mode) {
    case "sage_light":
      return { preset: "ptiloSage", scheme: "expressive", appearanceOverride: "light" };
    case "energy_dark":
      return { preset: "energy", scheme: "tonalSpot", appearanceOverride: "dark" };
    case "energy_light":
      return { preset: "energy", scheme: "tonalSpot", appearanceOverride: "light" };
    case "sage_dark":
    default:
      return { preset: "ptiloSage", scheme: "expressive", appearanceOverride: "dark" };
  }
}

function dockGlyphFor(id: BooruFlowDockTab["id"]): string {
  switch (id) {
    case "discover":
      return AppGlyphs.sparkle;
    case "search":
      return AppGlyphs.search;
    case "library":
      return AppGlyphs.bookmark;
    case "downloads":
      return AppGlyphs.refresh;
    case "me":
      return AppGlyphs.heart;
    case "settings":
    default:
      return AppGlyphs.sparkle;
  }
}

interface BooruFlowParityBodyProps {
  readonly themeMode: () => BooruFlowThemeMode;
  readonly isCompact: () => boolean;
  readonly onCycleTheme: () => void;
  readonly onSetTheme: (mode: BooruFlowThemeMode) => void;
  readonly onToggleCompact: () => void;
}

function BooruFlowParityBody(props: BooruFlowParityBodyProps) {
  const theme = useVenireExpressiveTheme();

  const activeDockTab = signal<BooruFlowDockTab["id"]>("search");
  const activeSource = signal<BooruFlowSourceId>("all_prisma");
  const md5DedupeEnabled = signal(true);
  const selectedRating = signal<BooruFlowRatingFilter>("ALL");
  const activeTag = signal<string | null>(null);
  const layoutMode = signal<"masonry" | "grid">("masonry");
  const viewState = signal<FeedViewState>("normal");

  const isMultiScope = () => activeSource() === "all_prisma";
  const cardWidth = () => (props.isCompact() ? 131 : layoutMode() === "grid" ? 196 : 210);

  const filteredItems = () => {
    if (viewState() === "empty") return [];
    const scope = activeSource();
    const ratingFilter = selectedRating();
    const tagFilter = activeTag();
    const base = SAMPLE_ITEMS.filter((item) => {
      if (scope !== "all_prisma" && item.sourceId !== scope) return false;
      if (ratingFilter !== "ALL" && item.rating !== ratingFilter) return false;
      if (tagFilter && !item.tags?.some((tag) => tag.name === tagFilter)) return false;
      return true;
    });
    return isMultiScope() ? dedupeWorksByMd5(base, md5DedupeEnabled()) : base;
  };

  const resetFilters = () => {
    activeSource.set("all_prisma");
    selectedRating.set("ALL");
    activeTag.set(null);
    md5DedupeEnabled.set(true);
    viewState.set("normal");
  };

  return (
    <View
      testID="booruflow-workspace-home"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        flexDirection: props.isCompact() ? "column" : "row",
        backgroundColor: theme().colors.surface,
      }}
    >
      {!props.isCompact() && (
        <NavigationRail
          testID="booruflow-nav-rail"
          arrangement="top"
          accessibilityLabel="BooruFlow 多源工作区导航"
          header={
            <View
              testID="booruflow-emblem-badge"
              accessibilityLabel="BooruFlow 多源徽标"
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
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: theme().colors.onPrimary,
                }}
              >
                {BOORUFLOW_SITE_PRESET.iconText}
              </Text>
            </View>
          }
        >
          {BOORUFLOW_DESKTOP_RAIL_TABS.map((tab) => (
            <NavigationRailItem
              testID={`booruflow-dock-${tab.id}`}
              label={tab.label}
              accessibilityLabel={tab.accessibilityLabel}
              selected={activeDockTab() === tab.id}
              icon={
                <VenireGlyph
                  name={dockGlyphFor(tab.id)}
                  size={16}
                  color={() =>
                    activeDockTab() === tab.id
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onSurfaceVariant
                  }
                />
              }
              onPress={() => activeDockTab.set(tab.id)}
            />
          ))}
        </NavigationRail>
      )}

      <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
        {/* Header Bar with single-line Toolbar pill buttons (fixes circular 2-line wrap) */}
        <View
          style={{
            paddingHorizontal: props.isCompact() ? 10 : 20,
            paddingTop: 10,
            paddingBottom: 9,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            backgroundColor: theme().colors.surfaceContainerLow,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 }}>
            {props.isCompact() && (
              <View
                testID="booruflow-emblem-badge-compact"
                accessibilityLabel="BooruFlow 多源徽标"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  borderCurve: "continuous",
                  backgroundColor: theme().colors.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: theme().colors.onPrimary,
                  }}
                >
                  {BOORUFLOW_SITE_PRESET.iconText}
                </Text>
              </View>
            )}
            <View style={{ flexDirection: "column", gap: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text
                  style={{
                    fontSize: props.isCompact() ? 15 : 20,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  {BOORUFLOW_SITE_PRESET.name}
                </Text>
                <Badge
                  inline
                  testID="booruflow-archetype-badge"
                  accessibilityLabel={`工作区类型 ${BOORUFLOW_SITE_PRESET.archetypeBadge}`}
                  label={BOORUFLOW_SITE_PRESET.archetypeBadge}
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
                  {BOORUFLOW_SITE_PRESET.subtitle}
                </Text>
              )}
            </View>
          </View>

          <Toolbar style={{ gap: 6 }}>
            <Button
              testID="booruflow-toggle-layout"
              variant="tonal"
              size="extraSmall"
              label={layoutMode() === "masonry" ? "瀑布" : "网格"}
              accessibilityLabel="切换瀑布流或网格布局"
              onPress={() =>
                layoutMode.update((mode) => (mode === "masonry" ? "grid" : "masonry"))
              }
            />
            <Button
              testID="booruflow-cycle-theme"
              variant="outlined"
              size="extraSmall"
              label={themeModeLabel(props.themeMode())}
              accessibilityLabel="切换主题模式（Sage 暗/亮、Energy 暗/亮）"
              onPress={props.onCycleTheme}
            />
          </Toolbar>
        </View>

        <Divider />

        {/* Scope + Rating + Conditional MD5 Dedupe (wrapping cleanly on 293pt mobile) */}
        <View
          style={{
            paddingHorizontal: props.isCompact() ? 10 : 20,
            paddingTop: 8,
            paddingBottom: 6,
            flexDirection: "column",
            gap: 6,
            backgroundColor: theme().colors.surface,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <View
              testID="booruflow-scope-group"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 4,
              }}
            >
              {BOORUFLOW_ENABLED_SOURCES.map((source) => (
                <Chip
                  testID={`booruflow-scope-${source.id}`}
                  variant="filter"
                  label={props.isCompact() && source.id === "all_prisma" ? "跨源" : source.label}
                  accessibilityLabel={source.accessibilityLabel}
                  selected={activeSource() === source.id}
                  onPress={() => activeSource.set(source.id)}
                />
              ))}
            </View>

            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 5,
              }}
            >
              <ButtonGroup testID="booruflow-rating-filter-group" spacing={2}>
                {BOORUFLOW_RATING_FILTERS.map((filter) => (
                  <ButtonGroupItem
                    testID={`booruflow-rating-${filter.id}`}
                    label={filter.label}
                    accessibilityLabel={filter.accessibilityLabel}
                    selected={selectedRating() === filter.id}
                    onPress={() => selectedRating.set(filter.id)}
                  />
                ))}
              </ButtonGroup>

              {isMultiScope() && (
                <Chip
                  testID="ptilo-search-md5-dedupe-chip"
                  variant="filter"
                  label={md5DedupeEnabled() ? "MD5 去重: 开" : "MD5 去重: 关"}
                  accessibilityLabel="切换跨源 MD5 去重"
                  selected={md5DedupeEnabled()}
                  onPress={() => md5DedupeEnabled.update((v) => !v)}
                />
              )}

              {activeTag() !== null && (
                <Chip
                  testID="booruflow-tag-chip-clear"
                  variant="input"
                  label={`#${activeTag()} ×`}
                  accessibilityLabel={`清除标签筛选 ${activeTag()}`}
                  selected
                  onPress={() => activeTag.set(null)}
                />
              )}
            </View>
          </View>

          {isMultiScope() && (
            <View
              testID="booruflow-fanout-stats"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 5,
              }}
            >
              {BOORUFLOW_FANOUT_STATS.map((stat) => (
                <Chip
                  testID={`booruflow-fanout-${stat.sourceId}`}
                  variant="assist"
                  label={
                    props.isCompact()
                      ? `${stat.displayName} ${stat.resultCount}`
                      : `${stat.displayName} · ${stat.resultCount} · ${stat.elapsedMs}ms${stat.retried ? " (重试)" : ""}`
                  }
                  accessibilityLabel={`${stat.displayName} 扇出结果 ${stat.resultCount} 条，耗时 ${stat.elapsedMs} 毫秒`}
                  onPress={() => activeSource.set(stat.sourceId)}
                />
              ))}
              <Text
                testID="booruflow-result-count"
                accessibilityLabel={`当前显示 ${filteredItems().length} 条结果`}
                style={{
                  fontSize: 10,
                  color: theme().colors.onSurfaceVariant,
                  paddingHorizontal: 3,
                }}
              >
                {`当前 ${filteredItems().length} 条`}
              </Text>
            </View>
          )}
        </View>

        <Scroll style={{ flex: 1 }}>
          {viewState() === "error" ? (
            <View
              testID="booruflow-error-state"
              style={{
                paddingHorizontal: props.isCompact() ? 10 : 20,
                paddingVertical: 24,
              }}
            >
              <Card
                containerColor="surfaceContainerLow"
                style={{ padding: 18, gap: 10 }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: theme().colors.error,
                  }}
                >
                  跨源扇出搜索失败
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  聚合源暂未返回结果，请检查网络后重试。跨源模式下不提供单站验证入口。
                </Text>
                <View style={{ flexDirection: "row", paddingTop: 4 }}>
                  <Button
                    testID="booruflow-error-retry"
                    variant="filled"
                    size="small"
                    label="重试扇出搜索"
                    accessibilityLabel="重试 BooruFlow 跨源扇出搜索"
                    onPress={() => viewState.set("normal")}
                  />
                </View>
              </Card>
            </View>
          ) : filteredItems().length === 0 ? (
            <View
              testID="booruflow-empty-state"
              style={{
                paddingHorizontal: props.isCompact() ? 10 : 20,
                paddingVertical: 24,
              }}
            >
              <Card
                containerColor="surfaceContainerLow"
                style={{ padding: 18, gap: 10 }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  暂无符合条件的聚合作品
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  可切换来源范围、调整评级（全部 / S / Q / E）或清除当前标签筛选。
                </Text>
                <View style={{ flexDirection: "row", paddingTop: 4 }}>
                  <Button
                    testID="booruflow-empty-reset"
                    variant="tonal"
                    size="small"
                    label="重置跨源筛选"
                    accessibilityLabel="重置 BooruFlow 全部跨源筛选条件"
                    onPress={resetFilters}
                  />
                </View>
              </Card>
            </View>
          ) : (
            <View
              style={{
                paddingHorizontal: props.isCompact() ? 10 : 20,
                paddingBottom: props.isCompact() ? 12 : 24,
                paddingTop: 6,
                flexDirection: "row",
                flexWrap: "wrap",
                gap: props.isCompact() ? 8 : 14,
                alignItems: "flex-start",
              }}
            >
              {filteredItems().map((item) => {
                const w = cardWidth();
                const ratio = clampAspectRatio(
                  layoutMode() === "grid" ? 0.78 : item.aspectRatio,
                );
                const imgHeight = Math.min(props.isCompact() ? 186 : 300, Math.round(w / ratio));
                const semanticTitle = resolveBooruCardTitle(
                  item.characters,
                  item.copyrights,
                  BOORUFLOW_SITE_PRESET.booruTitleMode,
                );
                const badgeMeta = ratingBadgeMeta(item.rating);

                return (
                  <Card
                    testID={`booruflow-card-${item.id}`}
                    containerColor="surfaceContainer"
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
                        <View style={{ position: "absolute", top: 6, left: 6 }}>
                          <Badge
                            inline
                            testID={`booruflow-source-badge-${item.id}`}
                            accessibilityLabel={`来源 ${item.sourceDisplayName}`}
                            label={item.sourceDisplayName}
                            containerColor="primary"
                            contentColor="onPrimary"
                          />
                        </View>
                        <View style={{ position: "absolute", top: 6, right: 6 }}>
                          <Badge
                            inline
                            testID={`booruflow-rating-badge-${item.id}`}
                            accessibilityLabel={badgeMeta.accessibilityLabel}
                            label={badgeMeta.label}
                            containerColor={badgeMeta.containerColor}
                            contentColor={badgeMeta.contentColor}
                          />
                        </View>
                      </View>

                      <View
                        style={{
                          paddingHorizontal: props.isCompact() ? 8 : 10,
                          paddingVertical: props.isCompact() ? 6 : 8,
                          gap: 4,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: props.isCompact() ? 11 : 12,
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
                                testID={`booruflow-tag-${item.id}-${tag.name}`}
                                variant={tag.kind === "favorite" ? "filter" : "assist"}
                                label={`#${tag.name}`}
                                accessibilityLabel={`按标签 ${tag.name} 筛选`}
                                selected={activeTag() === tag.name}
                                onPress={() =>
                                  activeTag.set(activeTag() === tag.name ? null : tag.name)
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
                            gap: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 9.5,
                              color: theme().colors.onSurfaceVariant,
                              flexShrink: 1,
                            }}
                          >
                            {props.isCompact()
                              ? `${item.artistName}`
                              : `${item.artistName} [${item.sourceDisplayName}]`}
                          </Text>
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: "600",
                              color: theme().colors.primary,
                              flexShrink: 0,
                            }}
                          >
                            {`♥ ${item.bookmarkCount}`}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </Scroll>
      </View>

      {props.isCompact() && (
        <NavigationBar
          testID="booruflow-mobile-nav-bar"
          layout="vertical"
          accessibilityLabel="BooruFlow 底部导航"
        >
          {BOORUFLOW_MOBILE_DOCK_TABS.map((tab) => (
            <NavigationBarItem
              testID={`booruflow-mobile-dock-${tab.id}`}
              label={tab.label}
              accessibilityLabel={tab.accessibilityLabel}
              selected={activeDockTab() === tab.id}
              icon={
                <VenireGlyph
                  name={dockGlyphFor(tab.id)}
                  size={15}
                  color={() =>
                    activeDockTab() === tab.id
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onSurfaceVariant
                  }
                />
              }
              onPress={() => activeDockTab.set(tab.id)}
            />
          ))}
        </NavigationBar>
      )}

      {/* Hidden test controls for deterministic theme, viewport & state switching */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 280,
          flexDirection: "row",
          flexWrap: "wrap",
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="循环切换主题（测试控制）"
          onPress={props.onCycleTheme}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="set-theme-sage-light"
          accessibilityLabel="切换到 Sage 亮色（测试控制）"
          onPress={() => props.onSetTheme("sage_light")}
        >
          <Text>set-theme-sage-light</Text>
        </View>
        <View
          role="button"
          testID="set-theme-energy-dark"
          accessibilityLabel="切换到 Energy 暗色（测试控制）"
          onPress={() => props.onSetTheme("energy_dark")}
        >
          <Text>set-theme-energy-dark</Text>
        </View>
        <View
          role="button"
          testID="set-theme-energy-light"
          accessibilityLabel="切换到 Energy 亮色（测试控制）"
          onPress={() => props.onSetTheme("energy_light")}
        >
          <Text>set-theme-energy-light</Text>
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

function BooruFlowRealParity() {
  const themeMode = signal<BooruFlowThemeMode>("sage_dark");
  const isCompact = signal(false);

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(themeMode());
    themeMode.set(THEME_ORDER[(idx + 1) % THEME_ORDER.length] ?? "sage_dark");
  };

  const providerProps = () => resolveThemeProviderProps(themeMode());

  return (
    <VenireExpressiveThemeProvider
      preset={providerProps().preset}
      scheme={providerProps().scheme}
      appearanceOverride={providerProps().appearanceOverride}
    >
      <BooruFlowParityBody
        themeMode={themeMode}
        isCompact={isCompact}
        onCycleTheme={cycleTheme}
        onSetTheme={(mode) => themeMode.set(mode)}
        onToggleCompact={() => isCompact.update((v) => !v)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(BooruFlowRealParity);

export default BooruFlowRealParity;
