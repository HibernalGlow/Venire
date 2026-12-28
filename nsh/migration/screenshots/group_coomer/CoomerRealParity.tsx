import { Canvas, Image, mount, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
  SearchBar,
  Switch,
} from "nsh-m3";
import {
  APPS,
  ATTACH_FILE,
  BOOKMARK,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  DASHBOARD,
  ERROR,
  FAVORITE,
  IMAGE,
  INBOX,
  PERSON,
  REFRESH,
  SEARCH,
  SETTINGS,
  STAR,
  VIDEO_LIBRARY,
} from "nsh-m3/icons/rounded";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Isolated Coomer (creator_archive) parity harness for NSH-17 (R26).
 * Strictly isolated under `nsh/migration/screenshots/group_coomer/`.
 *
 * Generic M3 primitives reused from `nsh-m3@0.3.3`:
 * - `VenireExpressiveThemeProvider` / `useVenireExpressiveTheme` (thin bridge over `nsh-m3` `ThemeProvider`)
 * - `NavigationRail` / `NavigationRailItem` (desktop rail)
 * - `NavigationBar` / `NavigationBarItem` (mobile bottom dock)
 * - `SearchBar` (compact search input with built-in clear button)
 * - `ButtonGroup` / `ButtonGroupItem` (connected home tabs)
 * - `Chip` (`variant="filter"` for service & media filters)
 * - `Card` (`variant="outlined"` / `"filled"` for posts, creators, empty/error states)
 * - `Badge`, `Button`, `IconButton`, `Divider`, `Switch`, `Icon`
 *
 * Zero hardcoded hex colors, zero `rgba(...)`, zero `numberOfLines`, zero inline `<svg>`.
 */

type HomeTabId = "latest" | "day" | "week" | "month";
type ServiceId = "all" | "onlyfans" | "fansly" | "candfans";
type MediaFilterId = "all" | "gallery" | "video" | "attachment";
type SurfaceMode = "home" | "following";

interface ArchivePost {
  readonly id: string;
  readonly service: Exclude<ServiceId, "all">;
  readonly creatorName: string;
  readonly title: string;
  readonly publishedAt: string;
  readonly favCount: number;
  readonly attachmentCount: number;
  readonly mediaKind: Exclude<MediaFilterId, "all">;
  readonly cover: unknown;
  readonly tags: readonly string[];
}

interface FollowedCreator {
  readonly handle: string;
  readonly service: Exclude<ServiceId, "all">;
  readonly name: string;
  readonly postCount: number;
  readonly previews: readonly unknown[];
}

const PAGE_SIZE = 4;

const COOMER_HOME_TABS: readonly { id: HomeTabId; label: string; isRanking: boolean }[] = [
  { id: "latest", label: "最新", isRanking: false },
  { id: "day", label: "日榜", isRanking: true },
  { id: "week", label: "周榜", isRanking: true },
  { id: "month", label: "月榜", isRanking: true },
];

const COOMER_SERVICE_TABS: readonly { id: ServiceId; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "onlyfans", label: "OnlyFans" },
  { id: "fansly", label: "Fansly" },
  { id: "candfans", label: "CandFans" },
];

const COOMER_MEDIA_TABS: readonly { id: MediaFilterId; label: string; icon: string }[] = [
  { id: "all", label: "全部媒体", icon: APPS },
  { id: "gallery", label: "图集", icon: IMAGE },
  { id: "video", label: "视频", icon: VIDEO_LIBRARY },
  { id: "attachment", label: "附件", icon: ATTACH_FILE },
];

const DESKTOP_RAIL_ITEMS = [
  { id: "recommend", label: "首页", surface: "home" as SurfaceMode, icon: DASHBOARD },
  { id: "following", label: "关注创作者", surface: "following" as SurfaceMode, icon: FAVORITE },
  { id: "search", label: "搜索", surface: "home" as SurfaceMode, icon: SEARCH },
  { id: "me", label: "我的", surface: "home" as SurfaceMode, icon: PERSON },
  { id: "settings", label: "设置", surface: "home" as SurfaceMode, icon: SETTINGS },
];

const MOBILE_DOCK_ITEMS = [
  { id: "recommend", label: "首页", surface: "home" as SurfaceMode, icon: DASHBOARD },
  { id: "search", label: "搜索", surface: "home" as SurfaceMode, icon: SEARCH },
  { id: "following", label: "关注创作者", surface: "following" as SurfaceMode, icon: FAVORITE },
  { id: "library", label: "收藏", surface: "home" as SurfaceMode, icon: BOOKMARK },
  { id: "me", label: "我的", surface: "home" as SurfaceMode, icon: PERSON },
];

const SAMPLE_POSTS: readonly ArchivePost[] = [
  {
    id: "onlyfans:studio_aria:901",
    service: "onlyfans",
    creatorName: "studio_aria",
    title: "Winter Editorial Set · High-Res Archive",
    publishedAt: "2026-12-26",
    favCount: 2840,
    attachmentCount: 18,
    mediaKind: "gallery",
    cover: coverMain,
    tags: ["editorial", "highres"],
  },
  {
    id: "fansly:mira_works:412",
    service: "fansly",
    creatorName: "mira_works",
    title: "Behind the Scenes Lighting Reel",
    publishedAt: "2026-12-25",
    favCount: 1920,
    attachmentCount: 4,
    mediaKind: "video",
    cover: coverA,
    tags: ["video", "lighting"],
  },
  {
    id: "candfans:sora_lab:778",
    service: "candfans",
    creatorName: "sora_lab",
    title: "December Supporter Pack (RAW + PSD)",
    publishedAt: "2026-12-24",
    favCount: 1540,
    attachmentCount: 12,
    mediaKind: "attachment",
    cover: coverB,
    tags: ["raw", "archive"],
  },
  {
    id: "onlyfans:kuro_archive:305",
    service: "onlyfans",
    creatorName: "kuro_archive",
    title: "Nocturne Monochrome Series",
    publishedAt: "2026-12-23",
    favCount: 3110,
    attachmentCount: 24,
    mediaKind: "gallery",
    cover: coverC,
    tags: ["monochrome", "set"],
  },
  {
    id: "onlyfans:studio_aria:902",
    service: "onlyfans",
    creatorName: "studio_aria",
    title: "Studio Color Grading Breakdown",
    publishedAt: "2026-12-22",
    favCount: 2150,
    attachmentCount: 6,
    mediaKind: "video",
    cover: coverA,
    tags: ["color", "reel"],
  },
  {
    id: "candfans:sora_lab:779",
    service: "candfans",
    creatorName: "sora_lab",
    title: "Winter Brush & LUT Bundle",
    publishedAt: "2026-12-21",
    favCount: 1290,
    attachmentCount: 9,
    mediaKind: "attachment",
    cover: coverMain,
    tags: ["lut", "bundle"],
  },
];

const SAMPLE_CREATORS: readonly FollowedCreator[] = [
  {
    handle: "booru:coomer:onlyfans:studio_aria",
    service: "onlyfans",
    name: "studio_aria",
    postCount: 128,
    previews: [coverMain, coverC, coverA],
  },
  {
    handle: "booru:coomer:fansly:mira_works",
    service: "fansly",
    name: "mira_works",
    postCount: 64,
    previews: [coverA, coverB],
  },
  {
    handle: "booru:coomer:candfans:sora_lab",
    service: "candfans",
    name: "sora_lab",
    postCount: 42,
    previews: [coverB, coverMain],
  },
];

const SERVICE_LABEL: Readonly<Record<Exclude<ServiceId, "all">, string>> = {
  onlyfans: "OnlyFans",
  fansly: "Fansly",
  candfans: "CandFans",
};

const MEDIA_LABEL: Readonly<Record<ArchivePost["mediaKind"], string>> = {
  gallery: "图集",
  video: "视频",
  attachment: "附件",
};

/**
 * 1:1 port of `_gSiteCoomer` (`ptilo_site_glyphs.dart:347-352`):
 * C-shaped crescent arc + dual creator star dots in a 24x24 viewBox.
 */
function CoomerGlyph(props: { size: number; stroke: string; detail: string }) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(ctx, dim) => {
        const u = Math.min(dim.width, dim.height) / 24;
        ctx.clearRect(0, 0, dim.width, dim.height);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = props.stroke;
        ctx.lineWidth = Math.max(1.5, 2.0 * u);
        ctx.beginPath();
        ctx.arc(12.2 * u, 12.0 * u, 7.6 * u, Math.PI * 0.3, Math.PI * 1.7, false);
        ctx.stroke();
        ctx.fillStyle = props.detail;
        ctx.beginPath();
        ctx.arc(16.4 * u, 12.0 * u, 1.7 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(19.4 * u, 8.0 * u, 1.1 * u, 0, Math.PI * 2);
        ctx.fill();
      }}
    />
  );
}

interface CoomerParityContentProps {
  onToggleTheme: () => void;
  onToggleCompact: () => void;
  onToggleSurface: () => void;
  isCompact: () => boolean;
  surface: () => SurfaceMode;
  setSurface: (next: SurfaceMode) => void;
}

function CoomerParityContent(props: CoomerParityContentProps) {
  const theme = useVenireExpressiveTheme();
  const activeTab = signal<HomeTabId>("latest");
  const activeService = signal<ServiceId>("all");
  const activeMedia = signal<MediaFilterId>("all");
  const searchQuery = signal("");
  const currentPage = signal(1);
  const hasError = signal(false);
  const saveWhileReadingEnabled = signal(FREYA_PTILO_DEFAULTS.download.saveWhileReading.coomer);

  const resetFilters = () => {
    activeService.set("all");
    activeMedia.set("all");
    searchQuery.set("");
    currentPage.set(1);
  };

  const getFilteredPosts = () => {
    const q = searchQuery().trim().toLowerCase();
    const list = SAMPLE_POSTS.filter((post) => {
      if (activeService() !== "all" && post.service !== activeService()) return false;
      if (activeMedia() !== "all" && post.mediaKind !== activeMedia()) return false;
      if (q) {
        const hay = `${post.title} ${post.creatorName} ${post.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (activeTab() !== "latest") {
      return [...list].sort((a, b) => b.favCount - a.favCount);
    }
    return list;
  };

  const getFilteredCreators = () => {
    const q = searchQuery().trim().toLowerCase();
    return SAMPLE_CREATORS.filter((creator) => {
      if (activeService() !== "all" && creator.service !== activeService()) return false;
      if (q && !creator.name.toLowerCase().includes(q)) return false;
      return true;
    });
  };

  const colors = () => theme().colors;

  return (
    <View
      testID="coomer-parity-root"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: colors().surface,
        flexDirection: props.isCompact() ? "column" : "row",
      }}
    >
      {/* Desktop Left Rail (`nsh-m3` NavigationRail) */}
      {!props.isCompact() ? (
        <NavigationRail
          expanded
          arrangement="top"
          containerColor="surfaceContainerLow"
          accessibilityLabel="Coomer 导航栏"
          header={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: colors().primaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CoomerGlyph
                  size={20}
                  stroke={colors().onPrimaryContainer}
                  detail={colors().primary}
                />
              </View>
              <View style={{ flexDirection: "column" }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors().onSurface }}>
                  Coomer
                </Text>
                <Text style={{ fontSize: 10, color: colors().onSurfaceVariant }}>归档</Text>
              </View>
            </View>
          }
        >
          {DESKTOP_RAIL_ITEMS.map((item) => {
            const selected =
              (item.id === "recommend" && props.surface() === "home") ||
              (item.id === "following" && props.surface() === "following");
            return (
              <NavigationRailItem
                testID={`rail-${item.id}`}
                label={item.label}
                icon={<Icon source={item.icon} size={18} />}
                selected={selected}
                accessibilityLabel={item.label}
                onPress={() => {
                  props.setSurface(item.surface);
                  currentPage.set(1);
                }}
              />
            );
          })}
          <View style={{ flex: 1 }} />
          <Card variant="filled" radius={10} containerColor="surfaceContainerHigh">
            <View style={{ padding: 8, gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: colors().onSurface }}>
                  边看边存：{saveWhileReadingEnabled() ? "开启" : "关闭"}
                </Text>
                <Switch
                  testID="save-while-reading-switch"
                  checked={saveWhileReadingEnabled()}
                  icons
                  accessibilityLabel="切换边看边存"
                  onChange={(event) => saveWhileReadingEnabled.set(event.checked)}
                />
              </View>
              <Text style={{ fontSize: 9, color: colors().onSurfaceVariant }}>
                creator_archive · coomer
              </Text>
            </View>
          </Card>
        </NavigationRail>
      ) : null}

      {/* Main Content Area */}
      <View style={{ flex: 1, flexDirection: "column", height: "100%" }}>
        {/* Top Bar (`archiveHome` / `archiveFollowing`) & Filter Toolbar */}
        <View
          style={{
            paddingTop: props.isCompact() ? 10 : 14,
            paddingBottom: 10,
            paddingLeft: props.isCompact() ? 10 : 16,
            paddingRight: props.isCompact() ? 10 : 16,
            backgroundColor: colors().surface,
            gap: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <CoomerGlyph
                size={20}
                stroke={colors().primary}
                detail={colors().primary}
              />
              <Text
                style={{
                  fontSize: props.isCompact() ? 15 : 18,
                  fontWeight: "800",
                  color: colors().onSurface,
                }}
              >
                {props.surface() === "home" ? "Coomer · 归档首页" : "Coomer · 关注创作者"}
              </Text>
              <Badge
                inline
                label="归档"
                containerColor="primaryContainer"
                contentColor="onPrimaryContainer"
              />
            </View>
            {!props.isCompact() ? (
              <Badge
                inline
                label={props.surface() === "home" ? "archiveHome" : "archiveFollowing"}
                containerColor="surfaceContainerHigh"
                contentColor="onSurfaceVariant"
              />
            ) : null}
          </View>

          {/* SearchBar (`nsh-m3`) */}
          <View accessibilityLabel="搜索归档内容或创作者">
            <SearchBar
              testID="coomer-search-bar"
              size="compact"
              value={searchQuery()}
              placeholder={props.surface() === "home" ? "搜索投稿标题或创作者..." : "搜索关注创作者..."}
              clearable
              onChange={(event) => {
                searchQuery.set(event.value);
                currentPage.set(1);
              }}
              onClear={() => {
                searchQuery.set("");
                currentPage.set(1);
              }}
            />
          </View>

          {/* Filter Toolbar: Home Tabs + Service Chips + Media Type Chips */}
          {props.surface() === "home" ? (
            <View style={{ flexDirection: "column", gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <ButtonGroup variant="connected" size="extraSmall">
                  {COOMER_HOME_TABS.map((tab) => (
                    <ButtonGroupItem
                      testID={`site-home-tab-${tab.id}`}
                      label={tab.label}
                      selected={activeTab() === tab.id}
                      accessibilityLabel={`切换至${tab.label}`}
                      onPress={() => {
                        activeTab.set(tab.id);
                        currentPage.set(1);
                      }}
                    />
                  ))}
                </ButtonGroup>

                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  {COOMER_SERVICE_TABS.map((svc) => (
                    <Chip
                      testID={`service-tab-${svc.id}`}
                      variant="filter"
                      label={svc.label}
                      selected={activeService() === svc.id}
                      accessibilityLabel={`筛选来源 ${svc.label}`}
                      onPress={() => {
                        activeService.set(svc.id);
                        currentPage.set(1);
                      }}
                    />
                  ))}
                </View>
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                {COOMER_MEDIA_TABS.map((media) => (
                  <Chip
                    testID={`media-tab-${media.id}`}
                    variant="filter"
                    label={media.label}
                    leadingIcon={<Icon source={media.icon} size={14} />}
                    selected={activeMedia() === media.id}
                    accessibilityLabel={`筛选媒体类型 ${media.label}`}
                    onPress={() => {
                      activeMedia.set(media.id);
                      currentPage.set(1);
                    }}
                  />
                ))}
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {COOMER_SERVICE_TABS.map((svc) => (
                <Chip
                  testID={`creator-service-${svc.id}`}
                  variant="filter"
                  label={svc.label}
                  selected={activeService() === svc.id}
                  accessibilityLabel={`筛选创作者来源 ${svc.label}`}
                  onPress={() => activeService.set(svc.id)}
                />
              ))}
            </View>
          )}
        </View>

        <Divider orientation="horizontal" />

        {/* Content Grid / Creator List / Empty / Error */}
        <View style={{ flex: 1 }}>
          {hasError() ? (
            <View
              testID="coomer-error-state"
              style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}
            >
              <Card variant="filled" shape="large" radius={16} containerColor="surfaceContainerHigh">
                <View style={{ padding: 24, alignItems: "center", gap: 10 }}>
                  <Icon source={ERROR} size={32} color="error" />
                  <Text style={{ fontSize: 15, fontWeight: "700", color: colors().onSurface }}>
                    加载归档内容失败
                  </Text>
                  <Text style={{ fontSize: 12, color: colors().onSurfaceVariant }}>
                    网络波动或归档服务暂不可用，请重试
                  </Text>
                  <Button
                    testID="retry-btn"
                    variant="filled"
                    label="重试"
                    leadingIcon={<Icon source={REFRESH} size={16} />}
                    accessibilityLabel="重试加载归档内容"
                    onPress={() => hasError.set(false)}
                  />
                </View>
              </Card>
            </View>
          ) : props.surface() === "home" ? (
            (() => {
              const filteredPosts = getFilteredPosts();
              if (filteredPosts.length === 0) {
                return (
                  <View
                    testID="coomer-empty-posts"
                    style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}
                  >
                    <Card variant="filled" shape="large" radius={16} containerColor="surfaceContainerHigh">
                      <View style={{ padding: 24, alignItems: "center", gap: 10 }}>
                        <Icon source={INBOX} size={32} color="onSurfaceVariant" />
                        <Text style={{ fontSize: 14, fontWeight: "700", color: colors().onSurface }}>
                          当前筛选暂无归档投稿
                        </Text>
                        <Text style={{ fontSize: 12, color: colors().onSurfaceVariant }}>
                          试试切换来源、媒体类型或清空搜索词
                        </Text>
                        <Button
                          testID="reset-filters-btn"
                          variant="tonal"
                          label="重置筛选"
                          leadingIcon={<Icon source={REFRESH} size={16} />}
                          accessibilityLabel="重置全部筛选条件"
                          onPress={resetFilters}
                        />
                      </View>
                    </Card>
                  </View>
                );
              }
              const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
              const safePage = Math.min(currentPage(), totalPages);
              const startIdx = (safePage - 1) * PAGE_SIZE;
              const pageItems = filteredPosts.slice(startIdx, startIdx + PAGE_SIZE);
              return (
                <View style={{ flex: 1, flexDirection: "column", justifyContent: "space-between" }}>
                  <View
                    style={{
                      padding: props.isCompact() ? 10 : 14,
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: props.isCompact() ? 8 : 12,
                    }}
                  >
                    {pageItems.map((post, idx) => {
                      const isRanking = activeTab() !== "latest";
                      const cardWidth = props.isCompact() ? 130 : 168;
                      const imgHeight = Math.round(cardWidth * 0.78);
                      return (
                        <Card
                          testID={`post-card-${post.service}`}
                          variant="outlined"
                          shape="medium"
                          radius={12}
                          containerColor="surfaceContainer"
                          accessibilityLabel={`${post.title}，${SERVICE_LABEL[post.service]}，${post.creatorName}`}
                        >
                          <View style={{ width: cardWidth, overflow: "hidden" }}>
                            <View style={{ width: cardWidth, height: imgHeight, position: "relative" }}>
                              <Image
                                src={post.cover as never}
                                class="w-full h-full object-cover"
                                style={{ width: cardWidth, height: imgHeight }}
                                accessibilityLabel={`${post.title} 封面`}
                              />
                              {isRanking ? (
                                <View style={{ position: "absolute", top: 6, left: 6 }}>
                                  <Badge
                                    inline
                                    label={`#${startIdx + idx + 1}`}
                                    containerColor="primary"
                                    contentColor="onPrimary"
                                  />
                                </View>
                              ) : null}
                              <View style={{ position: "absolute", top: 6, right: 6 }}>
                                <Badge
                                  inline
                                  label={`${MEDIA_LABEL[post.mediaKind]} · ${post.attachmentCount}`}
                                  containerColor="inverseSurface"
                                  contentColor="inverseOnSurface"
                                />
                              </View>
                            </View>
                            <View style={{ padding: 8, gap: 4 }}>
                              <Text style={{ fontSize: 11, fontWeight: "700", color: colors().onSurface }}>
                                {post.title}
                              </Text>
                              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                                <Badge
                                  inline
                                  label={SERVICE_LABEL[post.service]}
                                  containerColor="primaryContainer"
                                  contentColor="onPrimaryContainer"
                                />
                                <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                                  <Icon source={STAR} size={10} color="onSurfaceVariant" />
                                  <Text style={{ fontSize: 9, color: colors().onSurfaceVariant }}>
                                    {post.favCount}
                                  </Text>
                                </View>
                              </View>
                              <Text style={{ fontSize: 9, color: colors().onSurfaceVariant }}>
                                {post.creatorName} · {post.publishedAt}
                              </Text>
                            </View>
                          </View>
                        </Card>
                      );
                    })}
                  </View>

                  {/* Pagination Toolbar */}
                  <View
                    testID="coomer-pagination"
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingLeft: props.isCompact() ? 10 : 16,
                      paddingRight: props.isCompact() ? 10 : 16,
                      paddingTop: 6,
                      paddingBottom: 8,
                    }}
                  >
                    <Text style={{ fontSize: 11, color: colors().onSurfaceVariant }}>
                      共 {filteredPosts.length} 篇
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <IconButton
                        testID="page-prev"
                        variant="tonal"
                        size="extraSmall"
                        accessibilityLabel="上一页"
                        disabled={safePage <= 1}
                        onPress={() => currentPage.set(Math.max(1, safePage - 1))}
                      >
                        <Icon source={CHEVRON_LEFT} size={16} />
                      </IconButton>
                      <Text
                        testID="page-indicator"
                        style={{ fontSize: 11, fontWeight: "700", color: colors().onSurface }}
                      >
                        第 {safePage} / {totalPages} 页
                      </Text>
                      <IconButton
                        testID="page-next"
                        variant="tonal"
                        size="extraSmall"
                        accessibilityLabel="下一页"
                        disabled={safePage >= totalPages}
                        onPress={() => currentPage.set(Math.min(totalPages, safePage + 1))}
                      >
                        <Icon source={CHEVRON_RIGHT} size={16} />
                      </IconButton>
                    </View>
                  </View>
                </View>
              );
            })()
          ) : (
            (() => {
              const filteredCreators = getFilteredCreators();
              if (filteredCreators.length === 0) {
                return (
                  <View
                    testID="coomer-empty-creators"
                    style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}
                  >
                    <Card variant="filled" shape="large" radius={16} containerColor="surfaceContainerHigh">
                      <View style={{ padding: 24, alignItems: "center", gap: 10 }}>
                        <Icon source={INBOX} size={32} color="onSurfaceVariant" />
                        <Text style={{ fontSize: 14, fontWeight: "700", color: colors().onSurface }}>
                          当前筛选暂无关注创作者
                        </Text>
                        <Button
                          testID="reset-creators-btn"
                          variant="tonal"
                          label="重置筛选"
                          accessibilityLabel="重置创作者筛选条件"
                          onPress={resetFilters}
                        />
                      </View>
                    </Card>
                  </View>
                );
              }
              return (
                <View style={{ padding: props.isCompact() ? 10 : 14, gap: 10 }}>
                  {filteredCreators.map((creator) => (
                    <Card
                      testID={`creator-card-${creator.service}`}
                      variant="outlined"
                      shape="medium"
                      radius={12}
                      containerColor="surfaceContainer"
                      accessibilityLabel={`${creator.name}，${SERVICE_LABEL[creator.service]}，${creator.postCount} 篇投稿`}
                    >
                      <View style={{ padding: 12, gap: 8 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                          <View style={{ gap: 2 }}>
                            <Text style={{ fontSize: 13, fontWeight: "700", color: colors().onSurface }}>
                              {creator.name}
                            </Text>
                            <Text style={{ fontSize: 10, color: colors().onSurfaceVariant }}>
                              {SERVICE_LABEL[creator.service]} · {creator.postCount} 篇投稿
                            </Text>
                          </View>
                          <Badge
                            inline
                            label={SERVICE_LABEL[creator.service]}
                            containerColor="primaryContainer"
                            contentColor="onPrimaryContainer"
                          />
                        </View>
                        <View style={{ flexDirection: "row", gap: 6 }}>
                          {creator.previews.map((img, i) => (
                            <Image
                              src={img as never}
                              class="object-cover"
                              accessibilityLabel={`${creator.name} 预览图 ${i + 1}`}
                              style={{
                                width: props.isCompact() ? 72 : 96,
                                height: props.isCompact() ? 56 : 72,
                                borderRadius: 8,
                              }}
                            />
                          ))}
                        </View>
                      </View>
                    </Card>
                  ))}
                </View>
              );
            })()
          )}
        </View>

        {/* Mobile Floating Bottom Dock (`nsh-m3` NavigationBar) */}
        {props.isCompact() ? (
          <NavigationBar layout="vertical" accessibilityLabel="Coomer 底部导航">
            {MOBILE_DOCK_ITEMS.map((item) => {
              const selected =
                (item.id === "recommend" && props.surface() === "home") ||
                (item.id === "following" && props.surface() === "following");
              return (
                <NavigationBarItem
                  testID={`dock-${item.id}`}
                  label={item.label}
                  icon={<Icon source={item.icon} size={18} />}
                  selected={selected}
                  accessibilityLabel={item.label}
                  onPress={() => {
                    props.setSurface(item.surface);
                    currentPage.set(1);
                  }}
                />
              );
            })}
          </NavigationBar>
        ) : null}
      </View>

      {/* Hidden test controls for theme, responsive, surface & error switching */}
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
          accessibilityLabel="切换明暗主题"
          onPress={props.onToggleTheme}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="toggle-compact"
          accessibilityLabel="切换紧凑移动布局"
          onPress={props.onToggleCompact}
        >
          <Text>toggle-compact</Text>
        </View>
        <View
          role="button"
          testID="toggle-surface"
          accessibilityLabel="切换首页与关注创作者"
          onPress={props.onToggleSurface}
        >
          <Text>toggle-surface</Text>
        </View>
        <View
          role="button"
          testID="toggle-error"
          accessibilityLabel="切换错误状态预览"
          onPress={() => hasError.update((v) => !v)}
        >
          <Text>toggle-error</Text>
        </View>
      </View>
    </View>
  );
}

function CoomerRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);
  const surface = signal<SurfaceMode>("home");

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <CoomerParityContent
        isCompact={isCompact}
        surface={surface}
        setSurface={(next) => surface.set(next)}
        onToggleTheme={() => isDark.update((v) => !v)}
        onToggleCompact={() => isCompact.update((v) => !v)}
        onToggleSurface={() => surface.update((v) => (v === "home" ? "following" : "home"))}
      />
    </VenireExpressiveThemeProvider>
  );
}

export default CoomerRealParity;
mount(CoomerRealParity);
