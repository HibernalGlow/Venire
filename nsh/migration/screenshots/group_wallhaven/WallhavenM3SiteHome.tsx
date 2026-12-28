import { Image, mount, signal, Text, View, type ImageAsset } from "nsh";
import {
  AppBar,
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  Shape,
} from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { withHexAlpha } from "../../../packages/venire-ui/src/components/expressive/VenireSurfaceTint";
import { PtiloSiteGlyph } from "../../../packages/venire-ui/src/components/sites/PtiloSiteGlyph";
import {
  resolveSiteDockLayout,
  resolveSiteHomeTabs,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites/site_archetype_config";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Isolated Wallhaven preset mirroring:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (L318-327)
 * Built exclusively with `nsh-m3@0.3.3` chrome primitives and dynamic semantic tokens.
 */
export const WALLHAVEN_M3_PRESET: SitePresetConfig = {
  canonicalKey: "wallhaven",
  instanceId: "booru.wallhaven",
  providerId: "wallhaven",
  name: "Wallhaven",
  iconText: "WH",
  subtitle: "高分辨率桌面壁纸",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "LATEST",
  accentColor: "#2B6CB0",
  homeFeeds: ["latest", "day", "week", "month"],
  sorts: ["toplist", "views", "favorites", "random"],
  contentTypes: ["image"],
  booruTitleMode: "HIDDEN",
  defaultMaxRating: "GENERAL",
};

export type WallhavenColorKey =
  | "cobalt"
  | "crimson"
  | "forest"
  | "amber"
  | "violet"
  | "slate";

interface WallhavenColorOption {
  readonly key: WallhavenColorKey;
  readonly label: string;
  readonly swatchRole: "primary" | "error" | "tertiary" | "secondary" | "outline";
}

export const WALLHAVEN_COLOR_FILTERS: readonly WallhavenColorOption[] = [
  { key: "cobalt", label: "深海蓝", swatchRole: "primary" },
  { key: "crimson", label: "绯红", swatchRole: "error" },
  { key: "forest", label: "松林绿", swatchRole: "tertiary" },
  { key: "amber", label: "琥珀金", swatchRole: "secondary" },
  { key: "slate", label: "极简灰", swatchRole: "outline" },
];

export interface WallhavenWallpaperItem {
  readonly id: string;
  readonly title: string;
  readonly uploader: string;
  readonly bookmarkCount: number;
  readonly cover: string | ImageAsset;
  readonly aspectRatio: number;
  readonly ratioLabel: string;
  readonly resolutionLabel: string;
  readonly resolutionBadge: "2K" | "4K" | "5K" | "21:9";
  readonly purity: "SFW" | "Sketchy";
  readonly colorKey: WallhavenColorKey;
  readonly tags: readonly string[];
}

const SAMPLE_WALLPAPERS: readonly WallhavenWallpaperItem[] = [
  {
    id: "wh:6oxk1q",
    title: "3840×2160 · Alpine Twilight",
    uploader: "wh_landscape",
    bookmarkCount: 1842,
    cover: coverMain,
    aspectRatio: 1.778,
    ratioLabel: "16:9",
    resolutionLabel: "3840×2160",
    resolutionBadge: "4K",
    purity: "SFW",
    colorKey: "cobalt",
    tags: ["landscape", "mountains"],
  },
  {
    id: "wh:9mjoy1",
    title: "2560×1440 · Minimal Architecture",
    uploader: "wh_mono",
    bookmarkCount: 930,
    cover: coverA,
    aspectRatio: 1.778,
    ratioLabel: "16:9",
    resolutionLabel: "2560×1440",
    resolutionBadge: "2K",
    purity: "SFW",
    colorKey: "slate",
    tags: ["minimalism", "architecture"],
  },
  {
    id: "wh:p9grze",
    title: "3440×1440 · Neon Rain Ultrawide",
    uploader: "wh_cyber",
    bookmarkCount: 2410,
    cover: coverB,
    aspectRatio: 2.388,
    ratioLabel: "21:9",
    resolutionLabel: "3440×1440",
    resolutionBadge: "21:9",
    purity: "SFW",
    colorKey: "forest",
    tags: ["ultrawide", "night"],
  },
  {
    id: "wh:l8y5xy",
    title: "5120×2880 · Coastal Mist 5K",
    uploader: "wh_scenery",
    bookmarkCount: 1205,
    cover: coverC,
    aspectRatio: 1.778,
    ratioLabel: "16:9",
    resolutionLabel: "5120×2880",
    resolutionBadge: "5K",
    purity: "Sketchy",
    colorKey: "amber",
    tags: ["nature", "ocean"],
  },
];

function resolveSwatchColor(
  colors: ReturnType<ReturnType<typeof useVenireExpressiveTheme>>["colors"],
  role: WallhavenColorOption["swatchRole"],
): string {
  switch (role) {
    case "primary":
      return colors.primary;
    case "error":
      return colors.error;
    case "tertiary":
      return colors.tertiary;
    case "secondary":
      return colors.secondary;
    case "outline":
    default:
      return colors.outline;
  }
}

interface WallhavenWallpaperCardProps {
  readonly item: WallhavenWallpaperItem;
  readonly rank?: number;
  readonly bookmarked: boolean;
  readonly onToggleBookmark: () => void;
  readonly width: number;
  readonly height: number;
}

function WallhavenWallpaperCard(props: WallhavenWallpaperCardProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const { item } = props;

  return (
    <Card
      testID={`site-card-${item.id}`}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`${item.title}，${item.resolutionBadge} ${item.ratioLabel}，${item.purity}，上传者 ${item.uploader}`}
      style={{
        width: props.width,
        overflow: "hidden",
        flexDirection: "column",
      }}
    >
      {/* Cover image with resolution/aspect-ratio and rank badges */}
      <View
        style={{
          width: props.width,
          height: props.height,
          position: "relative",
          backgroundColor: c().surfaceContainerHigh,
        }}
      >
        <Image
          src={item.cover}
          accessibilityLabel={item.title}
          style={{
            width: props.width,
            height: props.height,
            objectFit: "cover",
          }}
        />

        {/* Top-left rank & purity badges */}
        <View
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 4,
          }}
        >
          {props.rank ? (
            <Badge
              testID={`site-rank-badge-${item.id}`}
              inline
              label={`#${props.rank}`}
              containerColor="primary"
              contentColor="onPrimary"
              accessibilityLabel={`榜单第 ${props.rank} 名`}
            />
          ) : null}
          {item.purity !== "SFW" ? (
            <Badge
              testID={`site-purity-badge-${item.id}`}
              inline
              label={item.purity}
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
              accessibilityLabel={`分级 ${item.purity}`}
            />
          ) : null}
        </View>

        {/* Top-right resolution & aspect ratio corner badge */}
        <View
          style={{
            position: "absolute",
            top: 8,
            right: 8,
          }}
        >
          <Badge
            testID={`site-res-badge-${item.id}`}
            inline
            label={`${item.resolutionBadge} · ${item.ratioLabel}`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
            accessibilityLabel={`分辨率 ${item.resolutionLabel}，比例 ${item.ratioLabel}`}
          />
        </View>
      </View>

      {/* Metadata footer */}
      <View
        style={{
          paddingHorizontal: 10,
          paddingVertical: 8,
          flexDirection: "column",
          rowGap: 4,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              class="line-clamp-1"
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: c().onSurface,
              }}
            >
              {item.title}
            </Text>
          </View>
          <Button
            testID={`site-bookmark-btn-${item.id}`}
            variant={props.bookmarked ? "filled" : "tonal"}
            size="extraSmall"
            label={props.bookmarked ? "已收藏" : "收藏"}
            accessibilityLabel={props.bookmarked ? `取消收藏 ${item.title}` : `收藏 ${item.title}`}
            onPress={props.onToggleBookmark}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 6,
          }}
        >
          <Text
            class="line-clamp-1"
            style={{
              fontSize: 11,
              color: c().onSurfaceVariant,
            }}
          >
            {`@${item.uploader} · ${item.tags.slice(0, 2).join(" / ")}`}
          </Text>
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: c().primary,
            }}
          >
            {`★ ${item.bookmarkCount}`}
          </Text>
        </View>
      </View>
    </Card>
  );
}

interface WallhavenShellProps {
  readonly isDark: () => boolean;
  readonly isCompact: () => boolean;
  readonly onToggleTheme: () => void;
  readonly onToggleCompact: () => void;
  readonly errorMessage: () => string | null;
  readonly onSetError: (msg: string | null) => void;
}

function WallhavenM3Shell(props: WallhavenShellProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const tabs = resolveSiteHomeTabs(WALLHAVEN_M3_PRESET);
  const dock = resolveSiteDockLayout(
    WALLHAVEN_M3_PRESET.canonicalKey,
    WALLHAVEN_M3_PRESET.archetype,
  );

  const selectedTabId = signal(tabs[0]?.id ?? "latest");
  const activeSort = signal<"toplist" | "views" | "favorites">("toplist");
  const purityFilter = signal<"SFW" | "ALL">("SFW");
  const minResolution = signal<string | null>(null);
  const selectedColorKey = signal<WallhavenColorKey | null>(null);
  const activeNavTab = signal(dock.desktopTabs[0]?.id ?? "recommend");
  const layoutMode = signal<"masonry" | "stream">(
    FREYA_PTILO_DEFAULTS.cards.feedLayoutMode === "masonry" ? "masonry" : "stream",
  );
  const bookmarkedIds = signal<ReadonlySet<string>>(new Set());

  const activeTabSpec = () =>
    tabs.find((t) => t.id === selectedTabId()) ?? tabs[0];

  const resetAllFilters = () => {
    purityFilter.set("SFW");
    minResolution.set(null);
    selectedColorKey.set(null);
  };

  const visibleItems = () =>
    SAMPLE_WALLPAPERS.filter((item) => {
      if (purityFilter() === "SFW" && item.purity !== "SFW") return false;
      if (minResolution() === "4K" && !["4K", "5K"].includes(item.resolutionBadge))
        return false;
      if (selectedColorKey() && item.colorKey !== selectedColorKey())
        return false;
      return true;
    });

  const toggleBookmark = (id: string) => {
    const next = new Set(bookmarkedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    bookmarkedIds.set(next);
  };

  const spacing = FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp;

  return (
    <View
      testID="wallhaven-m3-root"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        flexDirection: props.isCompact() ? "column" : "row",
        backgroundColor: c().surface,
      }}
    >
      {/* Desktop left rail via nsh-m3 NavigationRail */}
      {!props.isCompact() ? (
        <NavigationRail
          expanded={false}
          accessibilityLabel="Wallhaven 侧栏导航"
          header={
            <View
              testID="site-workspace-emblem"
              accessibilityLabel="Wallhaven 工作区徽章"
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                borderCurve: "continuous",
                backgroundColor: c().primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <PtiloSiteGlyph
                siteKey={WALLHAVEN_M3_PRESET.canonicalKey}
                size={22}
                color={() => c().onPrimary}
                detailColor={() => withHexAlpha(c().onPrimary, 0.85)}
              />
            </View>
          }
        >
          {dock.desktopTabs.map((nav) => (
            <NavigationRailItem
              label={nav.label}
              accessibilityLabel={`切换到 ${nav.label}`}
              selected={activeNavTab() === nav.id}
              onPress={() => activeNavTab.set(nav.id)}
            />
          ))}
        </NavigationRail>
      ) : null}

      {/* Main Content Area */}
      <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
        {/* Top bar via nsh-m3 AppBar + Badge + ButtonGroup + Button */}
        <AppBar
          variant="small"
          title={WALLHAVEN_M3_PRESET.name}
          accessibilityLabel="Wallhaven 顶栏"
          navigation={
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
              }}
            >
              <PtiloSiteGlyph
                siteKey={WALLHAVEN_M3_PRESET.canonicalKey}
                size={20}
                color={() => c().primary}
                detailColor={() => c().tertiary}
              />
              <Badge
                inline
                label={WALLHAVEN_M3_PRESET.archetypeBadge}
                accessibilityLabel="站点原型 Booru"
              />
            </View>
          }
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
            }}
          >
            <ButtonGroup variant="connected" size="extraSmall" accessibilityLabel="壁纸频道切换">
              {tabs.map((tab) => (
                <ButtonGroupItem
                  testID={`site-tab-${tab.id}`}
                  label={tab.label}
                  accessibilityLabel={`切换频道 ${tab.label}`}
                  selected={selectedTabId() === tab.id}
                  onPress={() => selectedTabId.set(tab.id)}
                />
              ))}
            </ButtonGroup>

            {!props.isCompact() ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 6,
                }}
              >
                <Button
                  testID="site-purity-btn"
                  variant={purityFilter() === "SFW" ? "tonal" : "filled"}
                  size="extraSmall"
                  label={purityFilter() === "SFW" ? "SFW" : "全部"}
                  accessibilityLabel={purityFilter() === "SFW" ? "当前仅显示 SFW，点击切换为全部" : "当前显示全部内容，点击切换为仅 SFW"}
                  onPress={() =>
                    purityFilter.set(purityFilter() === "SFW" ? "ALL" : "SFW")
                  }
                />
                <Button
                  testID="site-res-btn"
                  variant={minResolution() ? "filled" : "tonal"}
                  size="extraSmall"
                  label={minResolution() ?? "分辨率"}
                  accessibilityLabel={minResolution() ? `已筛选最小分辨率 ${minResolution()}，点击清除` : "筛选 4K 及以上分辨率"}
                  onPress={() =>
                    minResolution.set(minResolution() ? null : "4K")
                  }
                />
                <Button
                  testID="site-sort-btn"
                  variant="outlined"
                  size="extraSmall"
                  label={
                    activeSort() === "toplist"
                      ? "榜单"
                      : activeSort() === "views"
                        ? "浏览"
                        : "收藏"
                  }
                  accessibilityLabel={`切换排序方式，当前 ${activeSort() === "toplist" ? "榜单" : activeSort() === "views" ? "浏览" : "收藏"}`}
                  onPress={() =>
                    activeSort.set(
                      activeSort() === "toplist"
                        ? "views"
                        : activeSort() === "views"
                          ? "favorites"
                          : "toplist",
                    )
                  }
                />
                <Button
                  testID="site-layout-btn"
                  variant="outlined"
                  size="extraSmall"
                  label={layoutMode() === "masonry" ? "瀑布流" : "信息流"}
                  accessibilityLabel={`切换布局，当前 ${layoutMode() === "masonry" ? "瀑布流" : "信息流"}`}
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

        {/* Color-palette filter Chips bar (nsh-m3 Chip) */}
        <View
          testID="site-color-filter-row"
          accessibilityLabel="色板筛选栏"
          style={{
            paddingHorizontal: props.isCompact() ? 12 : 16,
            paddingTop: 6,
            paddingBottom: 4,
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 6,
            rowGap: 6,
          }}
        >
          {WALLHAVEN_COLOR_FILTERS.map((opt) => {
            const active = selectedColorKey() === opt.key;
            return (
              <Chip
                testID={`site-color-chip-${opt.key}`}
                variant="filter"
                label={opt.label}
                selected={active}
                accessibilityLabel={active ? `取消色板筛选 ${opt.label}` : `按色板 ${opt.label} 筛选`}
                leadingIcon={
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: resolveSwatchColor(c(), opt.swatchRole),
                    }}
                  />
                }
                onPress={() =>
                  selectedColorKey.set(active ? null : opt.key)
                }
              />
            );
          })}
        </View>

        {/* Active filter removable chips */}
        {minResolution() || purityFilter() !== "SFW" ? (
          <View
            testID="site-filter-chip-row"
            accessibilityLabel="已启用筛选条件"
            style={{
              paddingHorizontal: props.isCompact() ? 12 : 16,
              paddingVertical: 4,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
            }}
          >
            {minResolution() ? (
              <Chip
                testID="site-active-res-chip"
                variant="input"
                label={`≥ ${minResolution()}`}
                selected
                closeable
                accessibilityLabel={`移除分辨率筛选 ${minResolution()}`}
                onClose={() => minResolution.set(null)}
              />
            ) : null}
            {purityFilter() !== "SFW" ? (
              <Chip
                testID="site-active-purity-chip"
                variant="input"
                label="含 Sketchy"
                selected
                closeable
                accessibilityLabel="移除含 Sketchy 筛选"
                onClose={() => purityFilter.set("SFW")}
              />
            ) : null}
          </View>
        ) : null}

        {/* Content body: Error state / Empty state / Wallpaper waterfall grid */}
        {props.errorMessage() ? (
          <View
            testID="site-error-state"
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 24,
              paddingBottom: props.isCompact() ? 76 : 16,
            }}
          >
            <Card
              variant="outlined"
              shape="extraLarge"
              containerColor="surfaceContainerLow"
              accessibilityLabel={`加载失败：${props.errorMessage()}`}
              style={{
                maxWidth: 380,
                padding: 20,
                alignItems: "center",
                rowGap: 10,
                borderColor: c().error,
              }}
            >
              <Shape
                shape="cookie9Sided"
                size={48}
                containerColor="errorContainer"
                contentColor="onErrorContainer"
              >
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "800",
                    color: c().onSurface,
                  }}
                >
                  !
                </Text>
              </Shape>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: c().onSurface,
                }}
              >
                壁纸加载失败
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: c().onSurfaceVariant,
                }}
              >
                {props.errorMessage()}
              </Text>
              <Button
                testID="site-retry-btn"
                variant="filled"
                size="small"
                label="重试"
                accessibilityLabel="重试加载 Wallhaven 壁纸"
                onPress={() => props.onSetError(null)}
              />
            </Card>
          </View>
        ) : visibleItems().length === 0 ? (
          <View
            testID="site-empty-state"
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 24,
              paddingBottom: props.isCompact() ? 76 : 16,
            }}
          >
            <Card
              variant="outlined"
              shape="extraLarge"
              containerColor="surfaceContainerLow"
              accessibilityLabel="没有符合当前筛选条件的壁纸"
              style={{
                maxWidth: 380,
                padding: 20,
                alignItems: "center",
                rowGap: 10,
                borderColor: c().outlineVariant,
              }}
            >
              <Shape
                shape="clover4Leaf"
                size={48}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "800",
                    color: c().onSecondaryContainer,
                  }}
                >
                  0
                </Text>
              </Shape>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: c().onSurface,
                }}
              >
                暂无匹配壁纸
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: c().onSurfaceVariant,
                }}
              >
                当前分辨率、分级或色板筛选下没有结果，可重置条件恢复全部推荐。
              </Text>
              <Button
                testID="site-reset-filters-btn"
                variant="tonal"
                size="small"
                label="重置筛选"
                accessibilityLabel="重置全部筛选条件"
                onPress={resetAllFilters}
              />
            </Card>
          </View>
        ) : (
          <View
            testID={
              activeTabSpec()?.usesRankingLayout
                ? "site-feed-grid-ranking"
                : "site-feed-grid"
            }
            style={{
              flex: 1,
              paddingHorizontal: 12,
              paddingTop: 8,
              paddingBottom: props.isCompact() ? 76 : 16,
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: spacing,
              rowGap: spacing,
            }}
          >
            {visibleItems().map((item, idx) => {
              const cardWidth = props.isCompact() ? 268 : 228;
              const cardHeight = Math.round(
                cardWidth / Math.min(item.aspectRatio, 2.1),
              );
              return (
                <WallhavenWallpaperCard
                  item={item}
                  rank={activeTabSpec()?.usesRankingLayout ? idx + 1 : undefined}
                  bookmarked={bookmarkedIds().has(item.id)}
                  onToggleBookmark={() => toggleBookmark(item.id)}
                  width={cardWidth}
                  height={cardHeight}
                />
              );
            })}
          </View>
        )}

        {/* Mobile bottom dock via nsh-m3 NavigationBar */}
        {props.isCompact() ? (
          <NavigationBar
            layout="horizontal"
            accessibilityLabel="Wallhaven 底部导航"
          >
            {dock.mobileTabs.map((nav) => (
              <NavigationBarItem
                label={nav.label}
                accessibilityLabel={`切换到 ${nav.label}`}
                selected={activeNavTab() === nav.id}
                onPress={() => activeNavTab.set(nav.id)}
              />
            ))}
          </NavigationBar>
        ) : null}
      </View>

      {/* Hidden test controls */}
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
          accessibilityLabel="切换暗亮主题"
          onPress={props.onToggleTheme}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          accessibilityLabel="切换桌面移动布局"
          onPress={props.onToggleCompact}
        >
          <Text>toggle-compact</Text>
        </View>
        <View
          role="button"
          testID="toggle-error"
          accessibilityLabel="切换错误态预览"
          onPress={() =>
            props.onSetError(
              props.errorMessage()
                ? null
                : "Wallhaven API 请求超时（HTTP 504），请稍后重试。",
            )
          }
        >
          <Text>toggle-error</Text>
        </View>
      </View>
    </View>
  );
}

export function WallhavenM3SiteHome() {
  const isDark = signal(true);
  const isCompact = signal(false);
  const errorMessage = signal<string | null>(null);

  return (
    <VenireExpressiveThemeProvider
      customSeedColor={WALLHAVEN_M3_PRESET.accentColor}
      scheme="tonalSpot"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <WallhavenM3Shell
        isDark={isDark}
        isCompact={isCompact}
        onToggleTheme={() => isDark.update((v) => !v)}
        onToggleCompact={() => isCompact.update((v) => !v)}
        errorMessage={errorMessage}
        onSetError={(msg) => errorMessage.set(msg)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(WallhavenM3SiteHome);
