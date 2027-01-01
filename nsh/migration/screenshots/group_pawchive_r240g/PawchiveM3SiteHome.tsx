import { Image, mount, Scroll, signal, Text, View, type ImageAsset } from "nsh";
import {
  AppBar,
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
} from "nsh-m3";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../../../packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard";
import { PtiloSiteGlyph } from "../../../packages/venire-ui/src/components/sites/PtiloSiteGlyph";
import {
  resolveSiteDockLayout,
  resolveSiteHomeTabs,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites/site_archetype_config";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import {
  VENIRE_CALM_SEEDS,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../../packages/venire-ui/src/tokens/venire_theme";
import {
  PAWCHIVE_CORE_PRESET,
  PAWCHIVE_SERVICE_OPTIONS,
  type PawchiveDataState,
  type PawchiveServiceId,
  type PawchiveViewMode,
} from "./pawchive_core_snapshot";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

export type { PawchiveDataState, PawchiveServiceId, PawchiveViewMode };

/**
 * Configuration-driven Pawchive preset mirroring pure Rust Core slice:
 * - `core/venire_state_core/src/domain/pawchive_site.rs`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`
 * - `vendor/ptilo/flutter/lib/features/library/ptilo_pawchive_creators_view.dart`
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_pawchive_account_card.dart`
 * - `vendor/ptilo/flutter/lib/features/search/ptilo_pawchive_favorite_works_sliver.dart`
 *
 * Uses `nsh-m3@0.3.3` components and semantic surface tokens exclusively:
 * zero hardcoded hex literals, zero `numberOfLines`, zero inline `<svg>`.
 */
export const PAWCHIVE_M3_PRESET: SitePresetConfig = {
  canonicalKey: PAWCHIVE_CORE_PRESET.canonicalKey,
  instanceId: PAWCHIVE_CORE_PRESET.instanceId,
  providerId: PAWCHIVE_CORE_PRESET.providerId,
  name: PAWCHIVE_CORE_PRESET.name,
  iconText: PAWCHIVE_CORE_PRESET.iconText,
  subtitle: PAWCHIVE_CORE_PRESET.subtitle,
  archetype: PAWCHIVE_CORE_PRESET.archetype,
  archetypeBadge: PAWCHIVE_CORE_PRESET.archetypeBadge,
  topBarPageId: PAWCHIVE_CORE_PRESET.topBarPageId,
  defaultHomeTabName: PAWCHIVE_CORE_PRESET.defaultHomeTabName,
  accentColor: VENIRE_CALM_SEEDS.ptiloSage,
  homeFeeds: ["latest", "day", "week", "month"],
  sorts: [],
  contentTypes: ["article", "gallery", "video", "attachment"],
  booruTitleMode: PAWCHIVE_CORE_PRESET.booruTitleMode,
  defaultMaxRating: "EXPLICIT",
};

interface PawchiveFeedItem {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly service: Exclude<PawchiveServiceId, "all">;
  readonly serviceBadge: string;
  readonly bookmarkCount: number;
  readonly cover: ImageAsset;
  readonly aspectRatio: number;
  readonly tags: readonly {
    readonly name: string;
    readonly kind?: "favorite" | "blocked" | "normal";
  }[];
}

interface PawchiveCreatorItem {
  readonly handle: string;
  readonly service: Exclude<PawchiveServiceId, "all">;
  readonly serviceLabel: string;
  readonly name: string;
  readonly previewCount: number;
  readonly previews: readonly ImageAsset[];
}

const SERVICE_OPTIONS = PAWCHIVE_SERVICE_OPTIONS;

const SAMPLE_ITEMS: readonly PawchiveFeedItem[] = [
  {
    id: "fanbox:20481:1001",
    title: "Winter Sketchbook & PSD Pack",
    artistName: "Aoi Atelier · Fanbox",
    service: "fanbox",
    serviceBadge: "Fanbox",
    bookmarkCount: 842,
    cover: coverMain,
    aspectRatio: 1.5,
    tags: [
      { name: "fanbox", kind: "favorite" },
      { name: "psd", kind: "normal" },
    ],
  },
  {
    id: "patreon:30912:1002",
    title: "2026-12 Character Sheet (3P)",
    artistName: "Mio Works · Patreon",
    service: "patreon",
    serviceBadge: "Patreon",
    bookmarkCount: 1290,
    cover: coverA,
    aspectRatio: 1.333,
    tags: [
      { name: "patreon", kind: "favorite" },
      { name: "sketch", kind: "normal" },
    ],
  },
  {
    id: "fantia:41822:1003",
    title: "Timelapse Clip + Wallpaper",
    artistName: "Sora Studio · Fantia",
    service: "fantia",
    serviceBadge: "Fantia",
    bookmarkCount: 512,
    cover: coverB,
    aspectRatio: 1.6,
    tags: [
      { name: "animation", kind: "normal" },
      { name: "commission", kind: "normal" },
    ],
  },
  {
    id: "gumroad:52731:1004",
    title: "Brushes & Lighting Study",
    artistName: "Kuro Lab · Gumroad",
    service: "gumroad",
    serviceBadge: "Gumroad",
    bookmarkCount: 964,
    cover: coverC,
    aspectRatio: 1.5,
    tags: [{ name: "brushes", kind: "normal" }],
  },
];

const SAMPLE_CREATORS: readonly PawchiveCreatorItem[] = [
  {
    handle: "booru:pawchive:fanbox:20481",
    service: "fanbox",
    serviceLabel: "Fanbox",
    name: "Aoi Atelier",
    previewCount: 2,
    previews: [coverMain, coverA],
  },
  {
    handle: "booru:pawchive:patreon:30912",
    service: "patreon",
    serviceLabel: "Patreon",
    name: "Mio Works",
    previewCount: 2,
    previews: [coverA, coverB],
  },
  {
    handle: "booru:pawchive:fantia:41822",
    service: "fantia",
    serviceLabel: "Fantia",
    name: "Sora Studio",
    previewCount: 2,
    previews: [coverB, coverC],
  },
];

export function PawchiveM3SiteHome() {
  const isDark = signal(true);
  const isCompact = signal(false);

  const tabs = resolveSiteHomeTabs(PAWCHIVE_M3_PRESET);
  const dock = resolveSiteDockLayout(
    PAWCHIVE_M3_PRESET.canonicalKey,
    PAWCHIVE_M3_PRESET.archetype,
  );

  const selectedTabId = signal(tabs[0]?.id ?? "latest");
  const selectedService = signal<PawchiveServiceId>("all");
  const selectedDate = signal<string | null>(null);
  const activeNavTab = signal(dock.desktopTabs[0]?.id ?? "following");
  const viewMode = signal<PawchiveViewMode>("feed");
  const dataState = signal<PawchiveDataState>("ready");
  const layoutMode = signal<"masonry" | "stream">(
    FREYA_PTILO_DEFAULTS.cards.feedLayoutMode === "masonry" ? "masonry" : "stream",
  );
  const bookmarkedIds = signal<ReadonlySet<string>>(new Set());
  const syncMessage = signal<string>("已连接 · 可同步关注与收藏");

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const palette = () =>
    isDark()
      ? VENIRE_EXPRESSIVE_SURFACES.dark
      : VENIRE_EXPRESSIVE_SURFACES.light;

  const filteredItems = () => {
    if (dataState() !== "ready") return [];
    const svc = selectedService();
    return svc === "all"
      ? SAMPLE_ITEMS
      : SAMPLE_ITEMS.filter((item) => item.service === svc);
  };

  const filteredCreators = () => {
    if (dataState() !== "ready") return [];
    const svc = selectedService();
    return svc === "all"
      ? SAMPLE_CREATORS
      : SAMPLE_CREATORS.filter((c) => c.service === svc);
  };

  const toggleBookmark = (id: string) => {
    const next = new Set(bookmarkedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    bookmarkedIds.set(next);
  };

  const resetFilters = () => {
    selectedService.set("all");
    selectedDate.set(null);
    dataState.set("ready");
    syncMessage.set("已重置筛选");
  };

  const retryLoad = () => {
    dataState.set("ready");
    syncMessage.set("重连成功 · 已恢复归档内容");
  };

  const toOverlayData = (
    item: PawchiveFeedItem,
    idx: number,
    usesRanking: boolean,
  ): PtiloOverlayArtworkData => ({
    id: item.id,
    title: item.title,
    artistName: item.artistName,
    bookmarkCount: item.bookmarkCount,
    cover: item.cover,
    rankBadge: usesRanking ? idx + 1 : undefined,
    metaBadge: item.serviceBadge,
    tags: item.tags,
    maxVisibleTags: 2,
  });

  const spacing = FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp;

  return (
    <ThemeProvider
      seed={palette().primary}
      scheme="expressive"
      style={{ flex: 1, width: "100%", height: "100%" }}
    >
      <View
        testID="pawchive-m3-root"
        accessibilityLabel="Pawchive 创作者归档工作区"
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          flexDirection: isCompact() ? "column" : "row",
          backgroundColor: palette().canvas,
        }}
      >
        {/* Desktop left rail using nsh-m3 NavigationRail */}
        {!isCompact() ? (
          <NavigationRail
            expanded={false}
            accessibilityLabel="Pawchive 侧边导航"
            header={
              <View
                testID="pawchive-workspace-emblem"
                accessibilityLabel="Pawchive 工作区徽标"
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
                <PtiloSiteGlyph
                  siteKey={PAWCHIVE_M3_PRESET.canonicalKey}
                  size={22}
                  color={() => palette().onPrimary}
                  detailColor={() => palette().primaryContainer}
                />
              </View>
            }
          >
            {dock.desktopTabs.map((nav) => (
              <NavigationRailItem
                label={nav.label}
                accessibilityLabel={nav.label}
                selected={activeNavTab() === nav.id}
                onPress={() => {
                  activeNavTab.set(nav.id);
                  if (nav.id === "following") viewMode.set("creators");
                  else viewMode.set("feed");
                }}
              />
            ))}
          </NavigationRail>
        ) : null}

        {/* Main Content Area */}
        <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
          {/* Top bar using nsh-m3 AppBar + Badge + ButtonGroup + Button */}
          <AppBar
            variant="small"
            title={PAWCHIVE_M3_PRESET.name}
            navigation={
              <View
                accessibilityLabel="Pawchive 站点标识与原型徽标"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 6,
                }}
              >
                <PtiloSiteGlyph
                  siteKey={PAWCHIVE_M3_PRESET.canonicalKey}
                  size={20}
                  color={() => palette().primary}
                  detailColor={() => palette().tertiary}
                />
                <Badge inline label={PAWCHIVE_M3_PRESET.archetypeBadge} />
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
              <ButtonGroup variant="connected" size="extraSmall">
                {tabs.map((tab) => (
                  <ButtonGroupItem
                    testID={`site-tab-${tab.id}`}
                    label={tab.label}
                    accessibilityLabel={`切换至${tab.label}`}
                    selected={selectedTabId() === tab.id}
                    onPress={() => selectedTabId.set(tab.id)}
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
                  <ButtonGroup variant="connected" size="extraSmall">
                    <ButtonGroupItem
                      testID="view-feed"
                      label="动态"
                      accessibilityLabel="切换至动态视图"
                      selected={viewMode() === "feed"}
                      onPress={() => viewMode.set("feed")}
                    />
                    <ButtonGroupItem
                      testID="view-creators"
                      label="创作者"
                      accessibilityLabel="切换至创作者视图"
                      selected={viewMode() === "creators"}
                      onPress={() => viewMode.set("creators")}
                    />
                  </ButtonGroup>

                  {activeTabSpec()?.supportsDate ? (
                    <Button
                      testID="site-date-btn"
                      variant={selectedDate() ? "filled" : "tonal"}
                      size="extraSmall"
                      label={selectedDate() ?? "日期"}
                      accessibilityLabel="筛选日期"
                      onPress={() =>
                        selectedDate.set(selectedDate() ? null : "2026-12-27")
                      }
                    />
                  ) : null}

                  <Button
                    testID="site-layout-btn"
                    variant="outlined"
                    size="extraSmall"
                    label={layoutMode() === "masonry" ? "瀑布流" : "信息流"}
                    accessibilityLabel="切换作品布局模式"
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

          {/* Source platform filter strip using nsh-m3 Chips */}
          <View
            testID="pawchive-filter-strip"
            accessibilityLabel="源站平台筛选栏"
            style={{
              paddingHorizontal: isCompact() ? 12 : 16,
              paddingVertical: 6,
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: 6,
              rowGap: 6,
            }}
          >
            {SERVICE_OPTIONS.map((svc) => (
              <Chip
                testID={`service-${svc.id}`}
                variant="filter"
                label={svc.label}
                selected={selectedService() === svc.id}
                accessibilityLabel={`筛选来源平台 ${svc.label}`}
                onPress={() => {
                  selectedService.set(svc.id);
                  if (dataState() === "empty") dataState.set("ready");
                }}
              />
            ))}

            {activeTabSpec()?.supportsDate && selectedDate() ? (
              <Chip
                testID="site-date-chip"
                variant="input"
                label={selectedDate()!}
                selected
                closeable
                accessibilityLabel={`移除日期筛选 ${selectedDate()}`}
                onClose={() => selectedDate.set(null)}
              />
            ) : null}
          </View>

          <Divider />

          {/* Scrollable content body */}
          <Scroll
            class="flex-1"
            style={{
              paddingHorizontal: isCompact() ? 12 : 16,
              paddingTop: 10,
              paddingBottom: isCompact() ? 76 : 20,
            }}
          >
            {/* Account & Import quick action card (replaces raw gen stub) */}
            <Card
              variant="filled"
              testID="pawchive-account-card"
              accessibilityLabel="Pawchive 同步与导入快捷卡片"
              style={{
                padding: 12,
                marginBottom: 12,
                borderRadius: 16,
                backgroundColor: palette().surfaceContainer,
              }}
            >
              <View
                style={{
                  flexDirection: isCompact() ? "column" : "row",
                  alignItems: isCompact() ? "flex-start" : "center",
                  justifyContent: "space-between",
                  rowGap: 8,
                  columnGap: 12,
                }}
              >
                <View style={{ flexDirection: "column", rowGap: 2, flexShrink: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                    <Text
                      style={{
                        color: palette().onSurface,
                        fontSize: 13,
                        fontWeight: "600",
                      }}
                    >
                      {PAWCHIVE_M3_PRESET.subtitle}
                    </Text>
                    <Badge
                      inline
                      label={
                        dataState() === "error"
                          ? "异常"
                          : dataState() === "empty"
                            ? "空态"
                            : "就绪"
                      }
                    />
                  </View>
                  <Text
                    style={{
                      color: palette().onSurfaceVariant,
                      fontSize: 11,
                    }}
                  >
                    {syncMessage()}
                  </Text>
                </View>

                <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
                  <Button
                    testID="sync-follows-btn"
                    variant="tonal"
                    size="extraSmall"
                    label="同步关注"
                    accessibilityLabel="同步 Pawchive 关注创作者"
                    onPress={() => syncMessage.set("已触发关注创作者同步")}
                  />
                  <Button
                    testID="import-favorites-btn"
                    variant="outlined"
                    size="extraSmall"
                    label="导入收藏"
                    accessibilityLabel="导入 Pawchive 收藏作品"
                    onPress={() => syncMessage.set("已加入收藏导入队列")}
                  />
                </View>
              </View>
            </Card>

            {/* Error state */}
            {dataState() === "error" ? (
              <Card
                variant="outlined"
                shape="large"
                containerColor="surfaceContainerLow"
                testID="pawchive-error-state"
                accessibilityLabel="加载失败：Pawchive 归档源站连接失败"
                style={{
                  padding: 24,
                  alignItems: "center",
                  rowGap: 10,
                  borderColor: palette().error,
                }}
              >
                <Text
                  style={{
                    color: palette().error,
                    fontSize: 15,
                    fontWeight: "600",
                  }}
                >
                  加载失败
                </Text>
                <Text
                  style={{
                    color: palette().onSurfaceVariant,
                    fontSize: 12,
                  }}
                >
                  无法读取最新投稿，请检查凭据或稍后重试
                </Text>
                <Button
                  testID="retry-btn"
                  variant="filled"
                  size="small"
                  label="重试"
                  accessibilityLabel="重试加载 Pawchive 归档"
                  onPress={retryLoad}
                />
              </Card>
            ) : dataState() === "empty" ||
              (viewMode() === "feed" && filteredItems().length === 0) ||
              (viewMode() === "creators" && filteredCreators().length === 0) ? (
              /* Empty state */
              <Card
                variant="filled"
                testID="pawchive-empty-state"
                accessibilityLabel="没有匹配的归档内容空态提示"
                style={{
                  padding: 24,
                  alignItems: "center",
                  rowGap: 10,
                  borderRadius: 18,
                  backgroundColor: palette().surfaceContainer,
                }}
              >
                <Text
                  style={{
                    color: palette().onSurface,
                    fontSize: 15,
                    fontWeight: "600",
                  }}
                >
                  没有匹配的归档作品
                </Text>
                <Text
                  style={{
                    color: palette().onSurfaceVariant,
                    fontSize: 12,
                  }}
                >
                  尝试切换来源平台或在画师主页点击关注
                </Text>
                <Button
                  testID="reset-filter-btn"
                  variant="tonal"
                  size="small"
                  label="重置筛选"
                  accessibilityLabel="重置 Pawchive 筛选条件"
                  onPress={resetFilters}
                />
              </Card>
            ) : viewMode() === "creators" ? (
              /* Creators view mirroring PtiloPawchiveCreatorsView */
              <View
                testID="pawchive-creators-grid"
                accessibilityLabel="Pawchive 关注创作者列表"
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  columnGap: spacing,
                  rowGap: spacing,
                }}
              >
                {filteredCreators().map((creator) => (
                  <Card
                    variant="outlined"
                    testID={`creator-card-${creator.service}`}
                    accessibilityLabel={`创作者 ${creator.name} (${creator.serviceLabel})`}
                    style={{
                      width: isCompact() ? "100%" : 284,
                      padding: 12,
                      rowGap: 10,
                      borderRadius: 18,
                      backgroundColor: palette().surfaceContainer,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <View style={{ flexDirection: "column", rowGap: 2 }}>
                        <Text
                          class="line-clamp-1"
                          style={{
                            color: palette().onSurface,
                            fontSize: 14,
                            fontWeight: "600",
                          }}
                        >
                          {creator.name}
                        </Text>
                        <Text
                          style={{
                            color: palette().onSurfaceVariant,
                            fontSize: 11,
                          }}
                        >
                          {`${creator.serviceLabel} · ${creator.previewCount} 件预览作品`}
                        </Text>
                      </View>
                      <Badge inline label={creator.serviceLabel} />
                    </View>

                    <View style={{ flexDirection: "row", columnGap: 6 }}>
                      {creator.previews.map((src) => (
                        <View
                          style={{
                            flex: 1,
                            height: 88,
                            borderRadius: 10,
                            overflow: "hidden",
                            backgroundColor: palette().surfaceHigh,
                          }}
                        >
                          <Image
                            src={src}
                            class="w-full h-full"
                            style={{ objectFit: "cover" }}
                          />
                        </View>
                      ))}
                    </View>
                  </Card>
                ))}
              </View>
            ) : (
              /* Artwork Feed Grid */
              <View
                testID={
                  activeTabSpec()?.usesRankingLayout
                    ? "site-feed-grid-ranking"
                    : "site-feed-grid"
                }
                accessibilityLabel="Pawchive 归档作品列表"
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  columnGap: spacing,
                  rowGap: spacing,
                }}
              >
                {filteredItems().map((item, idx) => {
                  const cardWidth =
                    layoutMode() === "stream"
                      ? isCompact()
                        ? 265
                        : 420
                      : isCompact()
                        ? 265
                        : 196;
                  const cardHeight = Math.max(
                    isCompact() ? 190 : 210,
                    Math.round(cardWidth / item.aspectRatio),
                  );
                  return (
                    <PtiloOverlayArtworkCard
                      artwork={toOverlayData(
                        item,
                        idx,
                        Boolean(activeTabSpec()?.usesRankingLayout),
                      )}
                      bookmarked={() => bookmarkedIds().has(item.id)}
                      onToggleBookmark={() => toggleBookmark(item.id)}
                      width={cardWidth}
                      height={cardHeight}
                      isDark={isDark}
                      testID={`site-card-${item.id}`}
                    />
                  );
                })}
              </View>
            )}
          </Scroll>

          {/* Mobile bottom dock using nsh-m3 NavigationBar */}
          {isCompact() ? (
            <NavigationBar
              layout="horizontal"
              accessibilityLabel="Pawchive 底部导航"
            >
              {dock.mobileTabs.map((nav) => (
                <NavigationBarItem
                  label={nav.label}
                  accessibilityLabel={nav.label}
                  selected={activeNavTab() === nav.id}
                  onPress={() => {
                    activeNavTab.set(nav.id);
                    if (nav.id === "following") viewMode.set("creators");
                    else viewMode.set("feed");
                  }}
                />
              ))}
            </NavigationBar>
          ) : null}
        </View>

        {/* Accessible state-matrix harness controls (for automated verification) */}
        <View
          accessibilityLabel="测试状态切换控制"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            flexDirection: "row",
            flexWrap: "wrap",
            opacity: 0.001,
          }}
        >
          <View
            role="button"
            testID="toggle-theme"
            accessibilityLabel="切换暗亮主题"
            onPress={() => isDark.update((v) => !v)}
          >
            <Text>toggle-theme</Text>
          </View>
          <View
            role="button"
            testID="toggle-compact"
            accessibilityLabel="切换移动端紧凑布局"
            onPress={() => isCompact.update((v) => !v)}
          >
            <Text>toggle-compact</Text>
          </View>
          <View
            role="button"
            testID="toggle-empty"
            accessibilityLabel="切换空态"
            onPress={() =>
              dataState.update((s) => (s === "empty" ? "ready" : "empty"))
            }
          >
            <Text>toggle-empty</Text>
          </View>
          <View
            role="button"
            testID="toggle-error"
            accessibilityLabel="切换错误态"
            onPress={() =>
              dataState.update((s) => (s === "error" ? "ready" : "error"))
            }
          >
            <Text>toggle-error</Text>
          </View>
        </View>
      </View>
    </ThemeProvider>
  );
}

mount(PawchiveM3SiteHome);
