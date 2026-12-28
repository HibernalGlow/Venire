/**
 * Standalone Ptilo 「发现 (Discover)」 page component for NSH 0.11 + `nsh-m3@0.3.3` + Batch 2 Expressive.
 *
 * Components used:
 * - `nsh-m3@0.3.3`: `Badge`, `ButtonGroup`, `ButtonGroupItem`, `Chip`, `Icon`, `IconButton`,
 *   `Shape`, `Tab`, `Tabs`
 * - Batch 2 `expressive/`:
 *   - `VenireExpressiveThemeProvider` / `useVenireExpressiveTheme` (wraps `nsh-m3` `ThemeProvider`)
 *   - `VenireSuperellipseSurface` / `VENIRE_SHAPE_TOKENS` (continuous-corner superellipse containers)
 *   - `deriveCoverTintedSurface` / `guardDarkCalmContainer` / `contrastRatio` (0.30 tint + calm/WCAG guardrails)
 *   - `VenireCoverTintedBentoCard` (Cookie12 rank stamp + 0.30 tint + Connected ButtonGroup)
 *
 * Domain-specific Ptilo Discover Bento structures remain aligned with `vendor/ptilo/flutter/lib/features/discover/`.
 */

import { Image, Scroll, signal, Text, View, type CommonProps, type ImageAsset } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
  Shape,
  Tab,
  Tabs,
  type ColorRole,
  type MaterialShape,
} from "nsh-m3";
import {
  APPS,
  ARROW_BACK,
  AUTO_AWESOME,
  BOOKMARK,
  CHECK,
  CHEVRON_RIGHT,
  EXPLORE,
  FAVORITE,
  LAYERS,
  LEADERBOARD,
  MORE_VERT,
  PERSON,
  PLAY_ARROW,
  REFRESH,
  SCHEDULE,
  SEARCH,
  SETTINGS,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  contrastRatio,
  deriveCoverTintedSurface,
  guardDarkCalmContainer,
  useVenireExpressiveTheme,
  VENIRE_SHAPE_TOKENS,
  VenireCoverTintedBentoCard,
  VenireExpressiveThemeProvider,
  VenireSuperellipseSurface,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import type { LivePtiloArtwork, LiveTrendingTag } from "../src/ptiloBackend";

// ---------------------------------------------------------------------------
// Public Types (aligned 1:1 with Dart enums & models)
// ---------------------------------------------------------------------------

export type PtiloDiscoverChannel = "recommend" | "ranking" | "following" | "latest";
export type PtiloDiscoverRankingPeriod = "day" | "week" | "month" | "original" | "rookie";
export type PtiloDiscoverMediaLens = "all" | "illust" | "novel";

export type PtiloShaftRankChannelId =
  | "artistTotal"
  | "artistAvg"
  | "trendingArtist"
  | "mostBookmarked"
  | "series"
  | "era"
  | "tag"
  | "wallpaper"
  | "ai"
  | "ugoira";

export type PtiloDiscoverGlyphName =
  | "sparkle"
  | "leaderboard"
  | "apps"
  | "clock"
  | "person"
  | "heart"
  | "bookmark"
  | "layers"
  | "compass"
  | "play"
  | "check"
  | "sliders"
  | "search"
  | "refresh"
  | "settings"
  | "more"
  | "chevronRight"
  | "back";

export interface PtiloDiscoverSpotlightArticle {
  readonly id: string;
  readonly title: string;
  readonly categoryLabel: string;
  readonly publishDate: string;
  readonly thumbnail: string | ImageAsset;
}

export interface PtiloShaftRankEntry {
  readonly id: PtiloShaftRankChannelId;
  readonly shortLabel: string;
  readonly subtitle: string;
  readonly glyph: PtiloDiscoverGlyphName;
  readonly isArtistRank?: boolean;
}

export interface PtiloShaftArtistRankPreview {
  readonly id: string;
  readonly userId: number;
  readonly name: string;
  readonly account: string;
  readonly metricLabel: string;
  readonly workCount: number;
  readonly covers: readonly (string | ImageAsset)[];
}

export interface PtiloDiscoverPageProps {
  /** Shared ~/.freya/ configuration store (optional for isolated harnesses). */
  readonly sharedStore?: FreyaSharedStore;
  /** Controlled theme override; defaults to sharedStore.isDark() or true (dark). */
  readonly isDark?: () => boolean;
  /** Optional dynamic theme overrides (defaults to `sharedStore.resolveThemeSeedConfig()` or `system`). */
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  /** Controlled viewport width override; falls back to onLayout measurement. */
  readonly viewportWidth?: () => number;
  /** Optional native bottom safe-area inset (px or reactive getter) for mobile dock clearance. */
  readonly safeAreaBottom?: number | (() => number);
  /** Live backend data feeds */
  readonly hotWorks?: () => readonly LivePtiloArtwork[];
  readonly monthlyWorks?: () => readonly LivePtiloArtwork[];
  readonly latestWorks?: () => readonly LivePtiloArtwork[];
  readonly trendingTags?: () => readonly LiveTrendingTag[];
  readonly spotlightArticles?: () => readonly PtiloDiscoverSpotlightArticle[];
  readonly shaftArtists?: () => readonly PtiloShaftArtistRankPreview[];
  readonly bookmarkedIds?: () => readonly string[];
  readonly initialSubChannel?: PtiloDiscoverChannel | null;
  readonly initialEditing?: boolean;
  readonly initialShaftChannel?: PtiloShaftRankChannelId | null;
  /** Callbacks */
  readonly onOpenDetail?: (artwork: LivePtiloArtwork) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onOpenTagSearch?: (tag: string) => void;
  readonly onOpenSearch?: () => void;
  /** Optional direct search callback (with optional query). */
  readonly onSearch?: (query: string) => void;
  readonly onOpenSettings?: () => void;
  /** Optional external loading state to show Bento skeleton placeholders. */
  readonly isLoading?: boolean | (() => boolean);
  /** Optional external error message to display an inline retry banner. */
  readonly errorMessage?: string | null | (() => string | null);
  readonly onRefresh?: () => void | Promise<void>;
  readonly onToggleBookmark?: (artworkId: string) => void;
}

/** Minimum interval (ms) between consecutive Discover refresh triggers. */
export const DISCOVER_REFRESH_THROTTLE_MS = 800;
/** Minimum cooldown (ms) between consecutive error-retry triggers. */
export const DISCOVER_RETRY_COOLDOWN_MS = 1500;

// ---------------------------------------------------------------------------
// Constants aligned with `ptilo_discover_channels.dart` & `ptilo_shaft_rank_models.dart`
// ---------------------------------------------------------------------------

export const PTILO_DISCOVER_CHANNELS: readonly {
  readonly id: PtiloDiscoverChannel;
  readonly label: string;
  readonly glyph: PtiloDiscoverGlyphName;
}[] = [
  { id: "recommend", label: "为你推荐", glyph: "sparkle" },
  { id: "ranking", label: "排行榜", glyph: "leaderboard" },
  { id: "following", label: "关注动态", glyph: "apps" },
  { id: "latest", label: "最新作品", glyph: "clock" },
];

export const PTILO_DISCOVER_RANKING_PERIODS: readonly {
  readonly id: PtiloDiscoverRankingPeriod;
  readonly label: string;
}[] = [
  { id: "day", label: "今日榜" },
  { id: "week", label: "本周榜" },
  { id: "month", label: "本月榜" },
  { id: "original", label: "原创榜" },
  { id: "rookie", label: "新人榜" },
];

export const PTILO_SHAFT_RANK_CHANNELS: readonly PtiloShaftRankEntry[] = [
  { id: "artistTotal", shortLabel: "画师总榜", subtitle: "全站总收藏", glyph: "person", isArtistRank: true },
  { id: "artistAvg", shortLabel: "画师均赞", subtitle: "均收藏精选", glyph: "heart", isArtistRank: true },
  { id: "trendingArtist", shortLabel: "人气画师", subtitle: "近期涨粉", glyph: "sparkle", isArtistRank: true },
  { id: "mostBookmarked", shortLabel: "全站收藏", subtitle: "殿堂级佳作", glyph: "bookmark" },
  { id: "series", shortLabel: "系列榜", subtitle: "连载与合集", glyph: "layers" },
  { id: "era", shortLabel: "年代榜", subtitle: "经典回顾", glyph: "clock" },
  { id: "tag", shortLabel: "标签榜", subtitle: "热门题材", glyph: "apps" },
  { id: "wallpaper", shortLabel: "壁纸榜", subtitle: "高分宽幅", glyph: "compass" },
  { id: "ai", shortLabel: "AI 榜", subtitle: "生成艺术", glyph: "sparkle" },
  { id: "ugoira", shortLabel: "动图榜", subtitle: "精选动图", glyph: "play" },
];

/** Typed `nsh-m3/icons/rounded` URI constants feeding `nsh-m3` `<Icon source={...} />`. */
const DISCOVER_ICON_SVGS: Record<PtiloDiscoverGlyphName, string> = {
  sparkle: AUTO_AWESOME,
  leaderboard: LEADERBOARD,
  apps: APPS,
  clock: SCHEDULE,
  person: PERSON,
  heart: FAVORITE,
  bookmark: BOOKMARK,
  layers: LAYERS,
  compass: EXPLORE,
  play: PLAY_ARROW,
  check: CHECK,
  sliders: TUNE,
  search: SEARCH,
  refresh: REFRESH,
  settings: SETTINGS,
  more: MORE_VERT,
  chevronRight: CHEVRON_RIGHT,
  back: ARROW_BACK,
};

function DiscoverIcon(props: { name: PtiloDiscoverGlyphName; size: number; color?: ColorRole | (string & {}) }) {
  return <Icon source={DISCOVER_ICON_SVGS[props.name]} size={props.size} color={props.color ?? null} />;
}

/**
 * Picks the higher-contrast foreground (`preferredFg` if WCAG >= 4.5, else `#F6F8FA` / `#121417`)
 * using Batch 2 `contrastRatio`.
 */
function pickContrastInk(bgHex: string, preferredFg: string): string {
  if (contrastRatio(preferredFg, bgHex) >= 4.5) return preferredFg;
  return contrastRatio("#F6F8FA", bgHex) >= contrastRatio("#121417", bgHex) ? "#F6F8FA" : "#121417";
}

/**
 * Dynamic semantic palette derived live from `useVenireExpressiveTheme()` and guarded
 * by Batch 2 `guardDarkCalmContainer` and `contrastRatio` readability checks.
 */
function useDiscoverSemanticPalette() {
  const theme = useVenireExpressiveTheme();
  return () => {
    const t = theme();
    const c = t.colors;
    const dark = t.isDark;
    const tealCardBg = t.isEnergy
      ? c.surfaceContainer
      : guardDarkCalmContainer(c.tertiaryContainer, dark);
    const monthlyCardBg = t.isEnergy
      ? c.surfaceContainer
      : guardDarkCalmContainer(c.secondaryContainer, dark);
    return {
      canvas: c.surface,
      surfaceLow: c.surfaceContainerLow,
      surfaceContainer: c.surfaceContainer,
      surfaceHigh: c.surfaceContainerHigh,
      surfaceHighest: c.surfaceContainerHighest,
      onSurface: c.onSurface,
      onSurfaceVariant: c.onSurfaceVariant,
      primary: c.primary,
      onPrimary: c.onPrimary,
      primaryContainer: c.primaryContainer,
      onPrimaryContainer: c.onPrimaryContainer,
      secondaryContainer: c.secondaryContainer,
      onSecondaryContainer: c.onSecondaryContainer,
      outlineHairline: c.outlineVariant,
      error: c.error,
      tealCardBg,
      tealCardFg: t.isEnergy ? c.onSurface : pickContrastInk(tealCardBg, c.onTertiaryContainer),
      tealBadgeBg: t.isEnergy ? c.onSurface : c.tertiary,
      monthlyCardBg,
      monthlyCardFg: t.isEnergy ? c.onSurface : pickContrastInk(monthlyCardBg, c.onSecondaryContainer),
      monthlyBadgeBg: t.isEnergy ? c.surfaceContainerHigh : c.secondary,
      monthlyBadgeFg: t.isEnergy ? c.onSurface : pickContrastInk(c.secondary, c.onSecondary),
      articleCardBg: c.surfaceContainerLow,
    };
  };
}

// ---------------------------------------------------------------------------
// M3E Expressive Shape Badge (backed by `nsh-m3` `<Shape />`)
// ---------------------------------------------------------------------------

function DiscoverShapeBadge(props: {
  size: number;
  shape: MaterialShape;
  containerColor: ColorRole;
  contentColor: ColorRole;
  label?: string;
  glyph?: PtiloDiscoverGlyphName;
}) {
  return (
    <Shape
      shape={props.shape}
      size={props.size}
      containerColor={props.containerColor}
      contentColor={props.contentColor}
    >
      {props.label ? (
        <Text
          style={{
            fontSize: Math.max(10, Math.round(props.size * 0.34)),
            fontWeight: "900",
          }}
        >
          {props.label}
        </Text>
      ) : props.glyph ? (
        <DiscoverIcon name={props.glyph} size={Math.round(props.size * 0.5)} />
      ) : undefined}
    </Shape>
  );
}

// ---------------------------------------------------------------------------
// Connected Action Cluster (backed by `nsh-m3` `<ButtonGroup>` + `<IconButton>`)
// ---------------------------------------------------------------------------

function DiscoverActionCluster(props: {
  compact: boolean;
  isEditing: () => boolean;
  onToggleEdit: () => void;
  onSearch?: () => void;
  onRefresh?: () => void;
  onSettings?: () => void;
}) {
  const iconSize = props.compact ? 17 : 18;
  return (
    <ButtonGroup variant="connected" size="small">
      <IconButton
        accessibilityLabel="定制小组件布局"
        variant={props.isEditing() ? "filled" : "tonal"}
        selected={props.isEditing()}
        onPress={props.onToggleEdit}
      >
        <DiscoverIcon name={props.isEditing() ? "check" : "sliders"} size={iconSize} />
      </IconButton>
      <IconButton accessibilityLabel="搜索" variant="tonal" onPress={props.onSearch}>
        <DiscoverIcon name="search" size={iconSize} />
      </IconButton>
      <IconButton accessibilityLabel="刷新" variant="tonal" onPress={props.onRefresh}>
        <DiscoverIcon name="refresh" size={iconSize} />
      </IconButton>
      {!props.compact ? (
        <IconButton accessibilityLabel="设置" variant="tonal" onPress={props.onSettings}>
          <DiscoverIcon name="settings" size={iconSize} />
        </IconButton>
      ) : null}
      <IconButton accessibilityLabel="更多" variant="tonal">
        <DiscoverIcon name="more" size={iconSize} />
      </IconButton>
    </ButtonGroup>
  );
}

// ---------------------------------------------------------------------------
// Artwork Hero Tile (backed by Batch 2 `VenireSuperellipseSurface`)
// ---------------------------------------------------------------------------

function DiscoverArtworkHeroTile(props: {
  artwork: LivePtiloArtwork;
  radius: number;
  height?: number;
  overlayTopLeft: CommonProps["children"];
  showArtist?: boolean;
  onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      onPress={props.onPress}
      class="flex-1"
      style={{ height: props.height }}
    >
      <VenireSuperellipseSurface
        radius={props.radius}
        fillColor={theme().colors.surfaceContainer}
        class="relative overflow-hidden flex-1 w-full h-full"
        style={{ borderRadius: props.radius, overflow: "hidden" }}
      >
        <Image
          src={props.artwork.cover}
          class="w-full h-full"
          style={{ objectFit: "cover" }}
        />
        <View class="absolute" style={{ top: 10, left: 10 }}>
          {props.overlayTopLeft}
        </View>
        <View
          class="absolute left-0 right-0 bottom-0"
          style={{
            paddingLeft: 12,
            paddingRight: 12,
            paddingTop: 24,
            paddingBottom: 12,
            backgroundColor: "rgba(0,0,0,0.48)",
          }}
        >
          <Text
            class="text-white font-extrabold"
            style={{ fontSize: props.showArtist ? 13 : 12, lineHeight: 16 }}
          >
            {props.artwork.title}
          </Text>
          {props.showArtist ? (
            <Text
              style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: "rgba(255,255,255,0.82)",
                fontWeight: "600",
              }}
            >
              {props.artwork.artistName}
            </Text>
          ) : null}
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bento Section 1: 当前最热 (Batch 2 `VenireCoverTintedBentoCard`: Cookie12 + 0.30 tint + ButtonGroup)
// ---------------------------------------------------------------------------

function DiscoverHottestHeroBento(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  height: number;
  compact: boolean;
  isEditing: boolean;
  bookmarkedIds: () => readonly string[];
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onToggleBookmark?: (id: string) => void;
  onOpenRanking: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const p = useDiscoverSemanticPalette();
  const hero = props.items[0];
  const second = props.items[1];
  const third = props.items[2];
  if (!hero) return null;

  const heroSaved = () => props.bookmarkedIds().includes(hero.id);
  const heroCoverH = Math.max(120, props.height - (props.compact ? 140 : 158));
  const subCoverH = Math.max(66, Math.round((props.height - (props.compact ? 140 : 162)) * 0.48));

  return (
    <View class="relative flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title="当前最热" spanLabel="2×2" /> : null}
      <View class="flex-row" style={{ gap: 10 }}>
        {/* Left #1 Hero using real `VenireCoverTintedBentoCard` (rankHero + Cookie12 + Connected ButtonGroup) */}
        <View style={{ flex: 6 }}>
          <VenireCoverTintedBentoCard
            testID="discover-hot-hero-card"
            variant="rankHero"
            coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.primary}
            rankBadgeText="#1"
            durationBadgeText={(hero.pageCount ?? 1) > 1 ? `${hero.pageCount}P` : "当前最热"}
            title={hero.title}
            subtitle={hero.artistName}
            metrics={[`收藏 ${hero.bookmarkCount}`, hero.isAi ? "AI 作品" : "原画精选"]}
            coverHeight={heroCoverH}
            cover={
              <Image
                src={hero.cover}
                class="w-full h-full"
                style={{ objectFit: "cover" }}
              />
            }
            actions={[
              {
                label: "详情",
                iconSource: DISCOVER_ICON_SVGS.sparkle,
                onPress: () => props.onOpenDetail?.(hero),
                testID: "discover-hot-hero-open",
              },
              {
                label: heroSaved() ? "已收藏" : "收藏",
                iconSource: DISCOVER_ICON_SVGS.heart,
                selected: heroSaved(),
                onPress: () => props.onToggleBookmark?.(hero.id),
                testID: "discover-hot-hero-bookmark",
              },
            ]}
            onPress={() => props.onOpenDetail?.(hero)}
          />
        </View>

        {/* Right #2 / #3 `VenireCoverTintedBentoCard` (rankSubCard) + CTA Pill (flex 4) */}
        <View class="flex-col" style={{ flex: 4, gap: 8 }}>
          {second ? (
            <VenireCoverTintedBentoCard
              testID="discover-hot-sub-card-2"
              variant="rankSubCard"
              coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.secondary}
              rankBadgeText="#2"
              title={second.title}
              subtitle={second.artistName}
              coverHeight={subCoverH}
              cover={
                <Image
                  src={second.cover}
                  class="w-full h-full"
                  style={{ objectFit: "cover" }}
                />
              }
              onPress={() => props.onOpenDetail?.(second)}
            />
          ) : null}
          {third ? (
            <VenireCoverTintedBentoCard
              testID="discover-hot-sub-card-3"
              variant="rankSubCard"
              coverSeedColor={theme().isEnergy ? theme().colors.surfaceContainerHigh : theme().colors.tertiary}
              rankBadgeText="#3"
              title={third.title}
              subtitle={third.artistName}
              coverHeight={subCoverH}
              cover={
                <Image
                  src={third.cover}
                  class="w-full h-full"
                  style={{ objectFit: "cover" }}
                />
              }
              onPress={() => props.onOpenDetail?.(third)}
            />
          ) : null}
          <View
            role="button"
            testID="discover-open-hot-ranking"
            onPress={props.onOpenRanking}
            class="flex-row items-center justify-center rounded-full"
            style={{
              height: props.compact ? 38 : 42,
              backgroundColor: p().primaryContainer,
              gap: 5,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "800", color: p().onPrimaryContainer }}>
              {`热榜 ${Math.max(30, props.items.length)}+`}
            </Text>
            <DiscoverIcon name="chevronRight" size={14} color="onPrimaryContainer" />
          </View>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bento Section 2: 热度标签 (`VenireSuperellipseSurface` 3-image collage cards)
// ---------------------------------------------------------------------------

function DiscoverHotTagsShelf(props: {
  tags: readonly LiveTrendingTag[];
  isDark: () => boolean;
  compact: boolean;
  isEditing: boolean;
  onOpenTag?: (tag: string) => void;
  onOpenAll?: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const cardSize = props.compact ? 116 : 132;

  return (
    <View class="flex-col" style={{ gap: 10 }}>
      {props.isEditing ? <WidgetEditHeader title="热度标签" spanLabel="2×1" /> : null}
      <View class="flex-row items-center justify-between">
        <View class="flex-row items-center" style={{ gap: 8 }}>
          <DiscoverShapeBadge
            size={28}
            shape="cookie6Sided"
            containerColor="tertiary"
            contentColor="onTertiary"
            glyph="bookmark"
          />
          <Text style={{ fontSize: 16, fontWeight: "900", color: p().onSurface }}>
            热度标签
          </Text>
        </View>
        <View
          role="button"
          onPress={props.onOpenAll}
          class="flex-row items-center"
          style={{ gap: 4 }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: p().tealBadgeBg }}>
            {`探索 ${Math.max(40, props.tags.length)} →`}
          </Text>
        </View>
      </View>

      <Scroll horizontal={true}>
        <View class="flex-row" style={{ gap: 10, paddingRight: 10 }}>
          {props.tags.map((tag) => {
            const p0 = tag.previews[0];
            const p1 = tag.previews[1];
            const p2 = tag.previews[2];
            const multi = Boolean(p0 && p1 && p2);
            return (
              <View
                role="button"
                onPress={() => props.onOpenTag?.(tag.jp.replace(/^#/, ""))}
                class="flex-col"
                style={{ width: cardSize, gap: 5 }}
              >
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.large}
                  fillColor={p().surfaceHigh}
                  class="overflow-hidden flex-row"
                  style={{
                    width: cardSize,
                    height: props.compact ? 88 : 112,
                    borderRadius: VENIRE_SHAPE_TOKENS.large,
                    gap: 2,
                    overflow: "hidden",
                  }}
                >
                  {multi ? (
                    <>
                      <Image src={p0} style={{ flex: 2, height: "100%", objectFit: "cover" }} />
                      <View class="flex-col" style={{ flex: 1, gap: 2 }}>
                        <Image src={p1} style={{ flex: 1, width: "100%", objectFit: "cover" }} />
                        <Image src={p2} style={{ flex: 1, width: "100%", objectFit: "cover" }} />
                      </View>
                    </>
                  ) : p0 ? (
                    <Image src={p0} class="w-full h-full" style={{ objectFit: "cover" }} />
                  ) : null}
                </VenireSuperellipseSurface>
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: "800",
                    color: p().onSurface,
                    lineHeight: 16,
                  }}
                >
                  {tag.zh}
                </Text>
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: "500",
                    color: p().onSurfaceVariant,
                    lineHeight: 13,
                  }}
                >
                  {tag.jp}
                </Text>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bento Section 3: 最新投稿 (`VenireSuperellipseSurface` + guarded teal pulse strip)
// ---------------------------------------------------------------------------

function DiscoverLatestPulseStrip(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  compact: boolean;
  isEditing: boolean;
  bookmarkedIds: () => readonly string[];
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onToggleBookmark?: (id: string) => void;
  onOpenLatest: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const stripH = props.compact ? 186 : 216;
  const cardW = props.compact ? 132 : 148;

  return (
    <View class="flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title="最新作品" spanLabel="2×1" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().tealCardBg}
        class="flex-row overflow-hidden"
        style={{
          height: stripH,
          padding: 14,
          gap: 10,
          overflow: "hidden",
        }}
      >
        {/* Left Pulse Anchor Rail */}
        <View
          role="button"
          testID="discover-open-latest"
          onPress={props.onOpenLatest}
          class="flex-col justify-between shrink-0"
          style={{ width: props.compact ? 82 : 90, paddingVertical: 4 }}
        >
          <DiscoverShapeBadge
            size={38}
            shape="verySunny"
            containerColor="tertiary"
            contentColor="onTertiary"
            glyph="sparkle"
          />
          <View class="flex-col" style={{ gap: 2 }}>
            <Text
              style={{
                fontSize: props.compact ? 32 : 36,
                fontWeight: "900",
                lineHeight: props.compact ? 34 : 38,
                color: p().tealCardFg,
              }}
            >
              {`${Math.max(30, props.items.length)}`}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "800",
                color: p().tealCardFg,
              }}
            >
              最新投稿 →
            </Text>
          </View>
        </View>

        {/* Right Horizontal Artwork Strip */}
        <Scroll horizontal={true} class="flex-1">
          <View class="flex-row h-full" style={{ gap: 10, paddingRight: 8 }}>
            {props.items.map((art) => {
              const saved = props.bookmarkedIds().includes(art.id);
              const initial = Array.from(art.artistName)[0] ?? "画";
              return (
                <View
                  role="button"
                  onPress={() => props.onOpenDetail?.(art)}
                  style={{ width: cardW, height: "100%" }}
                >
                  <VenireSuperellipseSurface
                    radius={VENIRE_SHAPE_TOKENS.large}
                    fillColor={p().tealCardBg}
                    class="relative overflow-hidden h-full w-full"
                    style={{ borderRadius: VENIRE_SHAPE_TOKENS.large, overflow: "hidden" }}
                  >
                    <Image
                      src={art.cover}
                      class="w-full h-full"
                      style={{ objectFit: "cover" }}
                    />
                    <View
                      class="absolute flex-row items-center"
                      style={{ top: 8, left: 8, gap: 4 }}
                    >
                      {(art.pageCount ?? 1) > 1 ? (
                        <View
                          class="rounded-full"
                          style={{
                            paddingHorizontal: 7,
                            paddingVertical: 2.5,
                            backgroundColor: "rgba(0,0,0,0.62)",
                          }}
                        >
                          <Text class="text-white font-extrabold" style={{ fontSize: 10 }}>
                            {`${art.pageCount}P`}
                          </Text>
                        </View>
                      ) : null}
                      {art.isAi ? (
                        <View
                          class="rounded-full"
                          style={{
                            paddingHorizontal: 7,
                            paddingVertical: 2.5,
                            backgroundColor: p().tealCardBg,
                          }}
                        >
                          <Text style={{ fontSize: 10, fontWeight: "800", color: p().tealCardFg }}>
                            AI
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View
                      class="absolute left-0 right-0 bottom-0 flex-col"
                      style={{
                        paddingLeft: 9,
                        paddingRight: 9,
                        paddingTop: 18,
                        paddingBottom: 8,
                        backgroundColor: "rgba(0,0,0,0.52)",
                        gap: 4,
                      }}
                    >
                      <Text
                        class="text-white font-extrabold"
                        style={{ fontSize: 12, lineHeight: 15 }}
                      >
                        {art.title}
                      </Text>
                      <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
                        <View class="flex-row items-center flex-1" style={{ gap: 5 }}>
                          <View
                            class="rounded-full items-center justify-center shrink-0"
                            style={{
                              width: 18,
                              height: 18,
                              backgroundColor: p().primaryContainer,
                            }}
                          >
                            <Text style={{ fontSize: 9, fontWeight: "700", color: p().onPrimaryContainer }}>
                              {initial}
                            </Text>
                          </View>
                          <Text
                            style={{
                              fontSize: 10.5,
                              color: "rgba(255,255,255,0.85)",
                              fontWeight: "600",
                            }}
                          >
                            {art.artistName}
                          </Text>
                        </View>
                        <View
                          role="button"
                          onPress={() => props.onToggleBookmark?.(art.id)}
                          class="items-center justify-center shrink-0"
                          style={{ width: 20, height: 20 }}
                        >
                          <DiscoverIcon
                            name="heart"
                            size={14}
                            color={saved ? p().error : "rgba(255,255,255,0.82)"}
                          />
                        </View>
                      </View>
                    </View>
                  </VenireSuperellipseSurface>
                </View>
              );
            })}
          </View>
        </Scroll>
      </VenireSuperellipseSurface>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bento Section 4: 本月收藏 (`VenireSuperellipseSurface` + guarded olive curated Bento)
// ---------------------------------------------------------------------------

function DiscoverMonthlyCuratedBento(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  height: number;
  isEditing: boolean;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenMonthly: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const first = props.items[0];
  const second = props.items[1];
  const third = props.items[2];
  if (!first) return null;

  return (
    <View class="flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title="本月收藏" spanLabel="2×2" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().monthlyCardBg}
        class="flex-col"
        style={{
          height: props.height,
          padding: 16,
          gap: 12,
        }}
      >
        <View class="flex-row items-center justify-between">
          <View class="flex-row items-center" style={{ gap: 8 }}>
            <DiscoverShapeBadge
              size={30}
              shape="cookie7Sided"
              containerColor="secondary"
              contentColor="onSecondary"
              glyph="sparkle"
            />
            <Text style={{ fontSize: 18, fontWeight: "900", color: p().monthlyCardFg }}>
              本月收藏
            </Text>
          </View>
          <View
            role="button"
            onPress={props.onOpenMonthly}
            class="flex-row items-center rounded-full"
            style={{
              paddingHorizontal: 12,
              paddingVertical: 5,
              backgroundColor: p().surfaceHigh,
              gap: 4,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "800", color: p().onSurface }}>
              {`${Math.max(30, props.items.length)} 佳作`}
            </Text>
            <DiscoverIcon name="chevronRight" size={12} color={p().onSurface} />
          </View>
        </View>

        <View class="flex-row flex-1" style={{ gap: 10 }}>
          <View style={{ flex: 5 }}>
            <DiscoverArtworkHeroTile
              artwork={first}
              radius={VENIRE_SHAPE_TOKENS.extraLarge}
              showArtist={true}
              onPress={() => props.onOpenDetail?.(first)}
              overlayTopLeft={
                <View
                  class="flex-row items-center rounded-full"
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    backgroundColor: p().monthlyBadgeBg,
                    gap: 4,
                  }}
                >
                  <DiscoverIcon name="heart" size={11} color={p().monthlyBadgeFg} />
                  <Text style={{ fontSize: 11, fontWeight: "800", color: p().monthlyBadgeFg }}>
                    {`${first.bookmarkCount}`}
                  </Text>
                </View>
              }
            />
          </View>
          <View class="flex-col" style={{ flex: 5, gap: 10 }}>
            {second ? (
              <DiscoverArtworkHeroTile
                artwork={second}
                radius={VENIRE_SHAPE_TOKENS.large}
                onPress={() => props.onOpenDetail?.(second)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: "rgba(0,0,0,0.62)",
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color="rgba(255,255,255,0.95)" />
                    <Text class="text-white font-extrabold" style={{ fontSize: 10.5 }}>
                      {`${second.bookmarkCount}`}
                    </Text>
                  </View>
                }
              />
            ) : null}
            {third ? (
              <DiscoverArtworkHeroTile
                artwork={third}
                radius={VENIRE_SHAPE_TOKENS.large}
                onPress={() => props.onOpenDetail?.(third)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: "rgba(0,0,0,0.62)",
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color="rgba(255,255,255,0.95)" />
                    <Text class="text-white font-extrabold" style={{ fontSize: 10.5 }}>
                      {`${third.bookmarkCount}`}
                    </Text>
                  </View>
                }
              />
            ) : null}
          </View>
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bento Section 5: 精选专题 / Pixivision 特辑 (`VenireSuperellipseSurface` + `deriveCoverTintedSurface`)
// ---------------------------------------------------------------------------

function DiscoverPixivisionShelf(props: {
  articles: readonly PtiloDiscoverSpotlightArticle[];
  isDark: () => boolean;
  height: number;
  isEditing: boolean;
  onOpenArticle?: (article: PtiloDiscoverSpotlightArticle) => void;
}) {
  const theme = useVenireExpressiveTheme();
  if (props.articles.length === 0) return null;

  return (
    <View class="flex-col" style={{ gap: 6 }}>
      {props.isEditing ? <WidgetEditHeader title="特辑 Pixivision" spanLabel="2×2" /> : null}
      <Scroll horizontal={true}>
        <View class="flex-row" style={{ height: props.height, gap: 12, paddingRight: 10 }}>
          {props.articles.map((article, idx) => {
            const isHero = idx === 0;
            const cardW = isHero ? 360 : 196;
            const coverH = Math.round(props.height * (isHero ? 0.65 : 0.44));
            const tint = deriveCoverTintedSurface({
              baseScheme: theme().colors,
              coverSeed: theme().isEnergy
                ? theme().colors.surfaceContainerHigh
                : (isHero ? theme().colors.primary : theme().colors.tertiary),
              isDark: props.isDark(),
              washFraction: theme().isEnergy ? 0 : 0.30,
            });
            return (
              <View
                role="button"
                onPress={() => props.onOpenArticle?.(article)}
                style={{ width: cardW, height: "100%" }}
              >
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.extraLarge}
                  fillColor={tint.surface}
                  borderColor={tint.borderColor}
                  borderWidth={1}
                  class="flex-col overflow-hidden h-full w-full"
                  style={{ borderRadius: VENIRE_SHAPE_TOKENS.extraLarge, overflow: "hidden" }}
                >
                  <View class="relative overflow-hidden" style={{ height: coverH, width: "100%" }}>
                    <Image
                      src={article.thumbnail}
                      class="w-full h-full"
                      style={{ objectFit: "cover" }}
                    />
                    <View
                      class="absolute flex-row items-center"
                      style={{ top: 10, left: 10, gap: 6 }}
                    >
                      {isHero ? (
                        <DiscoverShapeBadge
                          size={28}
                          shape="cookie6Sided"
                          containerColor="primary"
                          contentColor="onPrimary"
                          glyph="bookmark"
                        />
                      ) : null}
                      <Badge
                        inline={true}
                        label={article.categoryLabel}
                        containerColor={isHero ? "primaryContainer" : "tertiaryContainer"}
                        contentColor={isHero ? "onPrimaryContainer" : "onTertiaryContainer"}
                      />
                    </View>
                  </View>

                  <View class="flex-col" style={{ padding: 14, gap: 6 }}>
                    <Text
                      style={{
                        fontSize: isHero ? 15 : 13.5,
                        fontWeight: "800",
                        lineHeight: isHero ? 21 : 19,
                        color: tint.onSurface,
                      }}
                    >
                      {article.title}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: tint.onSurfaceVariant }}>
                      {article.publishDate.split("T")[0]}
                    </Text>
                  </View>
                </VenireSuperellipseSurface>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bento Section 6: Shaft 精选榜单入口 (`VenireSuperellipseSurface` + `deriveCoverTintedSurface`)
// ---------------------------------------------------------------------------

function DiscoverShaftRanksBento(props: {
  isDark: () => boolean;
  isEditing: boolean;
  onOpenChannel: (channel: PtiloShaftRankChannelId) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const p = useDiscoverSemanticPalette();

  return (
    <View class="flex-col" style={{ gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title="Shaft 精选榜单" spanLabel="4×1" /> : null}
      <View class="flex-row items-center justify-between">
        <View class="flex-row items-center" style={{ gap: 8 }}>
          <DiscoverShapeBadge
            size={28}
            shape="clover8Leaf"
            containerColor="primary"
            contentColor="onPrimary"
            glyph="leaderboard"
          />
          <Text style={{ fontSize: 14.5, fontWeight: "900", color: p().onSurface }}>
            Shaft 精选榜单 · 画师 / 系列 / 专题
          </Text>
        </View>
        <Chip
          variant="assist"
          testID="discover-shaft-open-all"
          accessibilityLabel={`查看全部 ${PTILO_SHAFT_RANK_CHANNELS.length} 个精选榜单`}
          label={`全部 ${PTILO_SHAFT_RANK_CHANNELS.length} 榜 →`}
          onPress={() => props.onOpenChannel("artistTotal")}
        />
      </View>

      <Scroll horizontal={true}>
        <View class="flex-row" style={{ gap: 8, paddingRight: 10 }}>
          {PTILO_SHAFT_RANK_CHANNELS.map((ch) => {
            const highlight = Boolean(ch.isArtistRank);
            const tint = deriveCoverTintedSurface({
              baseScheme: theme().colors,
              coverSeed: theme().isEnergy
                ? theme().colors.surfaceContainerHigh
                : (highlight ? theme().colors.primary : theme().colors.secondary),
              isDark: props.isDark(),
              washFraction: theme().isEnergy ? 0 : (highlight ? 0.30 : 0.14),
            });
            return (
              <View
                role="button"
                onPress={() => props.onOpenChannel(ch.id)}
                style={{ width: 132, height: 86 }}
              >
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.large}
                  fillColor={tint.surface}
                  borderColor={tint.borderColor}
                  borderWidth={highlight ? 1.2 : 0.8}
                  class="flex-col justify-between h-full w-full"
                  style={{ paddingHorizontal: 12, paddingVertical: 10 }}
                >
                  <View class="flex-row items-center justify-between">
                    <DiscoverIcon name={ch.glyph} size={17} color={tint.onSurface} />
                    {highlight ? (
                      <Badge
                        inline={true}
                        label="画师"
                        containerColor="primary"
                        contentColor="onPrimary"
                      />
                    ) : null}
                  </View>
                  <View class="flex-col" style={{ gap: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: tint.onSurface }}>
                      {ch.shortLabel}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: tint.onSurfaceVariant }}>
                      {ch.subtitle}
                    </Text>
                  </View>
                </VenireSuperellipseSurface>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Edit Mode Overlay Header (`VenireSuperellipseSurface` + `nsh-m3` `<Chip>`)
// ---------------------------------------------------------------------------

function WidgetEditHeader(props: {
  title: string;
  spanLabel: string;
  isDark?: () => boolean;
}) {
  const p = useDiscoverSemanticPalette();
  return (
    <VenireSuperellipseSurface
      radius={VENIRE_SHAPE_TOKENS.full}
      fillColor={p().surfaceHighest}
      borderColor={p().outlineHairline}
      borderWidth={1}
      class="flex-row items-center justify-between"
      style={{ paddingHorizontal: 10, paddingVertical: 4 }}
    >
      <View class="flex-row items-center" style={{ gap: 6 }}>
        <DiscoverIcon name="apps" size={13} color="primary" />
        <Text style={{ fontSize: 11.5, fontWeight: "800", color: p().onSurface }}>
          {props.title}
        </Text>
      </View>
      <Chip variant="assist" accessibilityLabel={`小组件跨度：${props.spanLabel}`} label={props.spanLabel} />
    </VenireSuperellipseSurface>
  );
}

// ---------------------------------------------------------------------------
// Sub-Channel View (`ptilo_discover_sub_channel.dart` using `nsh-m3` Tabs / ButtonGroup / Chip)
// ---------------------------------------------------------------------------

function DiscoverSubChannelView(props: {
  channel: PtiloDiscoverChannel;
  rankingPeriod: () => PtiloDiscoverRankingPeriod;
  mediaLens: () => PtiloDiscoverMediaLens;
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  compact: boolean;
  onBack: () => void;
  onSelectChannel: (ch: PtiloDiscoverChannel) => void;
  onSelectPeriod: (period: PtiloDiscoverRankingPeriod) => void;
  onSelectLens: (lens: PtiloDiscoverMediaLens) => void;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
}) {
  const p = useDiscoverSemanticPalette();
  const cols = props.compact ? 2 : 4;

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: p().canvas }}>
      <View
        class="flex-col"
        style={{
          paddingHorizontal: props.compact ? 14 : 20,
          paddingTop: 12,
          paddingBottom: 10,
          gap: 10,
        }}
      >
        <View class="flex-row items-center justify-between" style={{ gap: 10 }}>
          <View class="flex-row items-center flex-1" style={{ gap: 8 }}>
            <IconButton
              testID="discover-subchannel-back"
              accessibilityLabel="返回发现"
              variant="tonal"
              size="small"
              onPress={props.onBack}
            >
              <DiscoverIcon name="back" size={18} />
            </IconButton>

            <Scroll horizontal={true} class="flex-1">
              <Tabs variant="secondary" accessibilityLabel="发现频道">
                {PTILO_DISCOVER_CHANNELS.map((ch) => (
                  <Tab
                    label={ch.label}
                    icon={<DiscoverIcon name={ch.glyph} size={15} />}
                    selected={props.channel === ch.id}
                    onPress={() => props.onSelectChannel(ch.id)}
                  />
                ))}
              </Tabs>
            </Scroll>
          </View>

          {!props.compact ? (
            <ButtonGroup variant="connected" size="extraSmall">
              {(
                [
                  { id: "all", label: "全部" },
                  { id: "illust", label: "插画·漫画" },
                  { id: "novel", label: "小说" },
                ] as const
              ).map((lens) => (
                <ButtonGroupItem
                  label={lens.label}
                  selected={props.mediaLens() === lens.id}
                  onPress={() => props.onSelectLens(lens.id)}
                />
              ))}
            </ButtonGroup>
          ) : null}
        </View>

        {props.channel === "ranking" ? (
          <Scroll horizontal={true}>
            <View class="flex-row items-center" style={{ gap: 6 }}>
              {PTILO_DISCOVER_RANKING_PERIODS.map((period) => (
                <Chip
                  variant="filter"
                  accessibilityLabel={`榜单周期：${period.label}`}
                  label={period.label}
                  selected={props.rankingPeriod() === period.id}
                  onPress={() => props.onSelectPeriod(period.id)}
                />
              ))}
            </View>
          </Scroll>
        ) : null}
      </View>

      <Scroll class="flex-1">
        <View
          class="flex-row flex-wrap"
          style={{
            paddingHorizontal: props.compact ? 14 : 20,
            paddingBottom: 32,
            gap: 10,
          }}
        >
          {props.items.map((art, idx) => (
            <View
              role="button"
              onPress={() => props.onOpenDetail?.(art)}
              style={{
                width: props.compact ? "48%" : `${Math.floor(100 / cols) - 1}%`,
                height: props.compact ? 210 : 250,
              }}
            >
              <VenireSuperellipseSurface
                radius={VENIRE_SHAPE_TOKENS.large}
                fillColor={p().surfaceContainer}
                class="relative overflow-hidden w-full h-full"
                style={{ borderRadius: VENIRE_SHAPE_TOKENS.large, overflow: "hidden" }}
              >
                <Image src={art.cover} class="w-full h-full" style={{ objectFit: "cover" }} />
                {props.channel === "ranking" ? (
                  <View class="absolute" style={{ top: 8, left: 8 }}>
                    <Badge
                      inline={true}
                      label={`#${idx + 1}`}
                      containerColor={idx === 0 ? "primary" : "inverseSurface"}
                      contentColor={idx === 0 ? "onPrimary" : "inverseOnSurface"}
                    />
                  </View>
                ) : null}
                <View
                  class="absolute left-0 right-0 bottom-0"
                  style={{
                    paddingHorizontal: 10,
                    paddingTop: 18,
                    paddingBottom: 8,
                    backgroundColor: "rgba(0,0,0,0.52)",
                  }}
                >
                  <Text class="text-white font-extrabold" style={{ fontSize: 12 }}>
                    {art.title}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: "rgba(255,255,255,0.8)" }}>
                    {art.artistName}
                  </Text>
                </View>
              </VenireSuperellipseSurface>
            </View>
          ))}
        </View>
      </Scroll>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Shaft Rankings Board View (`VenireSuperellipseSurface` + `deriveCoverTintedSurface`)
// ---------------------------------------------------------------------------

function DiscoverShaftRankBoardView(props: {
  activeChannel: PtiloShaftRankChannelId;
  artists: readonly PtiloShaftArtistRankPreview[];
  isDark: () => boolean;
  onBack: () => void;
  onSelectChannel: (ch: PtiloShaftRankChannelId) => void;
  onOpenArtist?: (id: string, name: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const p = useDiscoverSemanticPalette();
  const rankBadgeRoles = (rank: number): { container: ColorRole; content: ColorRole } => {
    if (rank === 1) return { container: "primary", content: "onPrimary" };
    if (rank === 2) return { container: "secondary", content: "onSecondary" };
    if (rank === 3) return { container: "tertiary", content: "onTertiary" };
    return { container: "secondaryContainer", content: "onSecondaryContainer" };
  };

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: p().canvas }}>
      <View class="flex-col" style={{ padding: 16, gap: 10 }}>
        <View class="flex-row items-center" style={{ gap: 10 }}>
          <IconButton
            testID="discover-shaft-back"
            accessibilityLabel="返回发现"
            variant="tonal"
            size="small"
            onPress={props.onBack}
          >
            <DiscoverIcon name="back" size={18} />
          </IconButton>
          <Text style={{ fontSize: 19, fontWeight: "900", color: p().onSurface }}>
            Shaft 精选榜单
          </Text>
        </View>
        <Scroll horizontal={true}>
          <View class="flex-row" style={{ gap: 6 }}>
            {PTILO_SHAFT_RANK_CHANNELS.map((ch) => (
              <Chip
                variant="filter"
                accessibilityLabel={`榜单频道：${ch.shortLabel}`}
                label={ch.shortLabel}
                selected={props.activeChannel === ch.id}
                onPress={() => props.onSelectChannel(ch.id)}
              />
            ))}
          </View>
        </Scroll>
      </View>

      <Scroll class="flex-1">
        <View class="flex-col" style={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
          {props.artists.map((artist, idx) => {
            const rank = idx + 1;
            const roles = rankBadgeRoles(rank);
            const tint = deriveCoverTintedSurface({
              baseScheme: theme().colors,
              coverSeed: theme().isEnergy
                ? theme().colors.surfaceContainerHigh
                : (rank === 1 ? theme().colors.primary : theme().colors.secondary),
              isDark: props.isDark(),
              washFraction: theme().isEnergy ? 0 : 0.30,
            });
            return (
              <View
                role="button"
                onPress={() => props.onOpenArtist?.(String(artist.userId), artist.name)}
              >
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.extraLarge}
                  fillColor={tint.surface}
                  borderColor={tint.borderColor}
                  borderWidth={1}
                  class="flex-col"
                  style={{ padding: 14, gap: 10 }}
                >
                  <View class="flex-row items-center justify-between" style={{ gap: 10 }}>
                    <View class="flex-row items-center" style={{ gap: 10 }}>
                      <Badge
                        inline={true}
                        label={`#${rank}`}
                        containerColor={roles.container}
                        contentColor={roles.content}
                      />
                      <View class="flex-col">
                        <Text style={{ fontSize: 15, fontWeight: "800", color: tint.onSurface }}>
                          {artist.name}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: tint.onSurfaceVariant }}>
                          {`@${artist.account}`}
                        </Text>
                      </View>
                    </View>
                    <View class="flex-row items-center" style={{ gap: 6 }}>
                      <Badge
                        inline={true}
                        label={artist.metricLabel}
                        containerColor="primaryContainer"
                        contentColor="onPrimaryContainer"
                      />
                      <Badge
                        inline={true}
                        label={`${artist.workCount} 作`}
                        containerColor="surfaceContainerHigh"
                        contentColor="onSurfaceVariant"
                      />
                    </View>
                  </View>

                  {artist.covers.length > 0 ? (
                    <Scroll horizontal={true}>
                      <View class="flex-row" style={{ gap: 8 }}>
                        {artist.covers.map((c) => (
                          <Image
                            src={c}
                            style={{
                              width: 108,
                              height: 124,
                              borderRadius: VENIRE_SHAPE_TOKENS.medium,
                              objectFit: "cover",
                            }}
                          />
                        ))}
                      </View>
                    </Scroll>
                  ) : null}
                </VenireSuperellipseSurface>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main Export: PtiloDiscoverPage
// ---------------------------------------------------------------------------

function PtiloDiscoverPageInner(props: PtiloDiscoverPageProps) {
  const measuredWidth = signal(1200);
  const subChannel = signal<PtiloDiscoverChannel | null>(props.initialSubChannel ?? null);
  const rankingPeriod = signal<PtiloDiscoverRankingPeriod>("day");
  const mediaLens = signal<PtiloDiscoverMediaLens>("all");
  const isEditing = signal<boolean>(props.initialEditing ?? false);
  const shaftChannel = signal<PtiloShaftRankChannelId | null>(props.initialShaftChannel ?? null);
  const refreshing = signal<boolean>(false);
  const localError = signal<string | null>(null);
  const lastRefreshAtMs = signal<number>(0);
  const lastRetryAtMs = signal<number>(0);

  const resolvedLoading = () =>
    refreshing() ||
    (typeof props.isLoading === "function" ? props.isLoading() : Boolean(props.isLoading));
  const resolvedError = () =>
    localError() ??
    (typeof props.errorMessage === "function"
      ? props.errorMessage()
      : (props.errorMessage ?? null));

  const handleRefresh = async () => {
    const now = Date.now();
    if (resolvedLoading()) return;
    if (resolvedError() !== null) {
      if (now - lastRetryAtMs() < DISCOVER_RETRY_COOLDOWN_MS) return;
      lastRetryAtMs.set(now);
    } else if (now - lastRefreshAtMs() < DISCOVER_REFRESH_THROTTLE_MS) {
      return;
    }
    if (!props.onRefresh) return;
    lastRefreshAtMs.set(now);
    refreshing.set(true);
    localError.set(null);
    try {
      await props.onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      localError.set(msg || "发现页刷新失败");
    } finally {
      refreshing.set(false);
    }
  };

  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const width = () => (props.viewportWidth ? props.viewportWidth() : measuredWidth());
  const isCompact = () => width() < 760;

  const hotWorks = () => props.hotWorks?.() ?? [];
  const monthlyWorks = () => props.monthlyWorks?.() ?? [];
  const latestWorks = () => props.latestWorks?.() ?? [];
  const tags = () => props.trendingTags?.() ?? [];
  const articles = () => props.spotlightArticles?.() ?? [];
  const shaftArtists = () => props.shaftArtists?.() ?? [];
  const bookmarkedIds = () => props.bookmarkedIds?.() ?? [];

  const p = useDiscoverSemanticPalette();

  const activeSubItems = (): readonly LivePtiloArtwork[] => {
    const ch = subChannel();
    if (ch === "ranking") {
      return rankingPeriod() === "month" ? monthlyWorks() : hotWorks();
    }
    if (ch === "latest") return latestWorks();
    return hotWorks().length > 0 ? hotWorks() : latestWorks();
  };

  return (
      <View
        testID="ptilo-discover-page"
        class="flex-1 flex-col"
        style={{ backgroundColor: p().canvas }}
        onLayout={(e) => {
          if (e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - measuredWidth()) > 4) {
            measuredWidth.set(e.bounds.size.width);
          }
        }}
      >
        {shaftChannel() ? (
          <DiscoverShaftRankBoardView
            activeChannel={shaftChannel()!}
            artists={shaftArtists()}
            isDark={isDark}
            onBack={() => shaftChannel.set(null)}
            onSelectChannel={(ch) => shaftChannel.set(ch)}
            onOpenArtist={props.onOpenArtist}
          />
        ) : subChannel() ? (
          <DiscoverSubChannelView
            channel={subChannel()!}
            rankingPeriod={rankingPeriod}
            mediaLens={mediaLens}
            items={activeSubItems()}
            isDark={isDark}
            compact={isCompact()}
            onBack={() => subChannel.set(null)}
            onSelectChannel={(ch) => subChannel.set(ch)}
            onSelectPeriod={(period) => rankingPeriod.set(period)}
            onSelectLens={(lens) => mediaLens.set(lens)}
            onOpenDetail={props.onOpenDetail}
          />
        ) : (
          <Scroll class="flex-1">
            <View
              class="flex-col"
              style={{
                paddingHorizontal: isCompact() ? 14 : 20,
                paddingTop: isCompact() ? 14 : 16,
                paddingBottom: isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28,
                gap: isCompact() ? 14 : 16,
              }}
            >
              {/* Header Bar */}
              {isCompact() ? (
                <View class="flex-col" style={{ gap: 10 }}>
                  <View class="flex-row items-center justify-between">
                    <View class="flex-row items-center" style={{ gap: 10 }}>
                      <DiscoverShapeBadge
                        size={32}
                        shape="cookie4Sided"
                        containerColor="tertiary"
                        contentColor="onTertiary"
                        glyph="apps"
                      />
                      <Text style={{ fontSize: 23, fontWeight: "900", color: p().onSurface }}>
                        发现
                      </Text>
                    </View>
                    <View class="flex-row items-center" style={{ gap: 8 }}>
                      <View
                        class="rounded-full items-center justify-center"
                        style={{ width: 34, height: 34, backgroundColor: p().primaryContainer }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "900", color: p().onPrimaryContainer }}>
                          P
                        </Text>
                      </View>
                      <IconButton
                        accessibilityLabel="设置"
                        variant="tonal"
                        size="extraSmall"
                        onPress={props.onOpenSettings}
                      >
                        <DiscoverIcon name="settings" size={16} />
                      </IconButton>
                    </View>
                  </View>
                  <View class="flex-row justify-end">
                    <DiscoverActionCluster
                      compact={true}
                      isEditing={isEditing}
                      onToggleEdit={() => isEditing.update((v) => !v)}
                      onSearch={props.onOpenSearch}
                      onRefresh={handleRefresh}
                      onSettings={props.onOpenSettings}
                    />
                  </View>
                </View>
              ) : (
                <View class="flex-row items-center justify-between">
                  <View class="flex-row items-center" style={{ gap: 10 }}>
                    <DiscoverShapeBadge
                      size={32}
                      shape="cookie4Sided"
                      containerColor="tertiary"
                      contentColor="onTertiary"
                      glyph="apps"
                    />
                    <Text style={{ fontSize: 24, fontWeight: "900", color: p().onSurface }}>
                      发现
                    </Text>
                  </View>
                  <DiscoverActionCluster
                    compact={false}
                    isEditing={isEditing}
                    onToggleEdit={() => isEditing.update((v) => !v)}
                    onSearch={props.onOpenSearch}
                    onRefresh={handleRefresh}
                    onSettings={props.onOpenSettings}
                  />
                </View>
              )}

              {/* Edit Mode Banner */}
              {isEditing() ? (
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.large}
                  fillColor={p().secondaryContainer}
                  class="flex-row items-center justify-between"
                  style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}
                >
                  <Text
                    class="flex-1"
                    style={{ fontSize: 12, fontWeight: "700", color: p().onSecondaryContainer }}
                  >
                    编辑模式：可自定义小组件顺序、跨度与异形容器
                  </Text>
                  <Chip variant="assist" accessibilityLabel="完成小组件布局编辑" label="完成" onPress={() => isEditing.set(false)} />
                </VenireSuperellipseSurface>
              ) : null}

              {/* Explicit Error Retry Banner (`nsh-m3` Card + Button) */}
              {resolvedError() ? (
                <Card
                  testID="discover-error-banner"
                  variant="outlined"
                  shape="large"
                  containerColor="surfaceContainer"
                >
                  <View
                    class="flex-row items-center justify-between"
                    style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}
                  >
                    <Text
                      class="flex-1"
                      style={{ fontSize: 12.5, fontWeight: "700", color: p().onSurface }}
                    >
                      {`加载异常：${resolvedError()}`}
                    </Text>
                    {props.onRefresh ? (
                      <Button
                        variant="tonal"
                        size="extraSmall"
                        accessibilityLabel="重试加载发现内容"
                        label="重试"
                        onPress={handleRefresh}
                      />
                    ) : null}
                  </View>
                </Card>
              ) : null}

              {/* Bento Skeleton when loading with empty feeds */}
              {resolvedLoading() &&
              hotWorks().length === 0 &&
              monthlyWorks().length === 0 &&
              latestWorks().length === 0 &&
              tags().length === 0 &&
              articles().length === 0 ? (
                <View
                  testID="discover-bento-skeleton"
                  class="flex-col"
                  style={{ gap: 12 }}
                >
                  <View class="flex-row" style={{ gap: 12 }}>
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.extraLarge}
                      fillColor={p().surfaceHigh}
                      style={{ flex: 6, height: isCompact() ? 180 : 280 }}
                    />
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.extraLarge}
                      fillColor={p().surfaceContainer}
                      style={{ flex: 4, height: isCompact() ? 180 : 280 }}
                    />
                  </View>
                  <VenireSuperellipseSurface
                    radius={VENIRE_SHAPE_TOKENS.large}
                    fillColor={p().surfaceContainer}
                    style={{ height: isCompact() ? 110 : 140 }}
                  />
                </View>
              ) : null}

              {/* Empty state when all Discover feeds are empty (`nsh-m3` Card + Button) */}
              {!resolvedLoading() &&
              hotWorks().length === 0 &&
              monthlyWorks().length === 0 &&
              latestWorks().length === 0 &&
              tags().length === 0 &&
              articles().length === 0 ? (
                <Card
                  testID="discover-empty-state"
                  variant="filled"
                  shape="extraLarge"
                  containerColor="surfaceContainer"
                >
                  <View
                    class="flex-col items-center justify-center"
                    style={{ paddingVertical: 40, paddingHorizontal: 24, gap: 12 }}
                  >
                    <DiscoverShapeBadge
                      size={40}
                      shape="cookie6Sided"
                      containerColor="secondaryContainer"
                      contentColor="onSecondaryContainer"
                      glyph="compass"
                    />
                    <Text style={{ fontSize: 15, fontWeight: "800", color: p().onSurface }}>
                      暂无发现内容
                    </Text>
                    <Text style={{ fontSize: 12, color: p().onSurfaceVariant }}>
                      点击刷新以重新获取推荐、热榜与特辑
                    </Text>
                    <View class="flex-row items-center" style={{ gap: 8 }}>
                      {props.onRefresh ? (
                        <Button
                          variant="tonal"
                          size="small"
                          accessibilityLabel="刷新发现内容"
                          label="刷新发现"
                          onPress={handleRefresh}
                        />
                      ) : null}
                      {props.onOpenSearch ? (
                        <Button
                          variant="outlined"
                          size="small"
                          accessibilityLabel="前往搜索探索内容"
                          label="前往搜索"
                          onPress={() => props.onOpenSearch?.()}
                        />
                      ) : null}
                    </View>
                  </View>
                </Card>
              ) : null}

              {/* Main Bento Body: Desktop 2-Column vs Mobile Vertical Stack */}
              {isCompact() ? (
                <View class="flex-col" style={{ gap: 16 }}>
                  <DiscoverHottestHeroBento
                    items={hotWorks()}
                    isDark={isDark}
                    height={280}
                    compact={true}
                    isEditing={isEditing()}
                    bookmarkedIds={bookmarkedIds}
                    onOpenDetail={props.onOpenDetail}
                    onToggleBookmark={props.onToggleBookmark}
                    onOpenRanking={() => {
                      rankingPeriod.set("day");
                      subChannel.set("ranking");
                    }}
                  />
                  <DiscoverHotTagsShelf
                    tags={tags()}
                    isDark={isDark}
                    compact={true}
                    isEditing={isEditing()}
                    onOpenTag={props.onOpenTagSearch}
                    onOpenAll={props.onOpenSearch}
                  />
                  <DiscoverLatestPulseStrip
                    items={latestWorks()}
                    isDark={isDark}
                    compact={true}
                    isEditing={isEditing()}
                    bookmarkedIds={bookmarkedIds}
                    onOpenDetail={props.onOpenDetail}
                    onToggleBookmark={props.onToggleBookmark}
                    onOpenLatest={() => subChannel.set("latest")}
                  />
                  <DiscoverMonthlyCuratedBento
                    items={monthlyWorks()}
                    isDark={isDark}
                    height={290}
                    isEditing={isEditing()}
                    onOpenDetail={props.onOpenDetail}
                    onOpenMonthly={() => {
                      rankingPeriod.set("month");
                      subChannel.set("ranking");
                    }}
                  />
                  <DiscoverPixivisionShelf
                    articles={articles()}
                    isDark={isDark}
                    height={240}
                    isEditing={isEditing()}
                    onOpenArticle={(a) => props.onOpenTagSearch?.(a.title)}
                  />
                  <DiscoverShaftRanksBento
                    isDark={isDark}
                    isEditing={isEditing()}
                    onOpenChannel={(ch) => shaftChannel.set(ch)}
                  />
                </View>
              ) : (
                <View class="flex-col" style={{ gap: 16 }}>
                  {/* Row 1: Hottest Bento (left) + Hot Tags & Latest Pulse Strip (right) */}
                  <View class="flex-row" style={{ gap: 16 }}>
                    <View style={{ flex: 1 }}>
                      <DiscoverHottestHeroBento
                        items={hotWorks()}
                        isDark={isDark}
                        height={420}
                        compact={false}
                        isEditing={isEditing()}
                        bookmarkedIds={bookmarkedIds}
                        onOpenDetail={props.onOpenDetail}
                        onToggleBookmark={props.onToggleBookmark}
                        onOpenRanking={() => {
                          rankingPeriod.set("day");
                          subChannel.set("ranking");
                        }}
                      />
                    </View>
                    <View class="flex-col justify-between" style={{ flex: 1, gap: 14 }}>
                      <DiscoverHotTagsShelf
                        tags={tags()}
                        isDark={isDark}
                        compact={false}
                        isEditing={isEditing()}
                        onOpenTag={props.onOpenTagSearch}
                        onOpenAll={props.onOpenSearch}
                      />
                      <DiscoverLatestPulseStrip
                        items={latestWorks()}
                        isDark={isDark}
                        compact={false}
                        isEditing={isEditing()}
                        bookmarkedIds={bookmarkedIds}
                        onOpenDetail={props.onOpenDetail}
                        onToggleBookmark={props.onToggleBookmark}
                        onOpenLatest={() => subChannel.set("latest")}
                      />
                    </View>
                  </View>

                  {/* Row 2: Monthly Curated Bento (left) + Pixivision Spotlight Articles (right) */}
                  <View class="flex-row" style={{ gap: 16 }}>
                    <View style={{ flex: 1 }}>
                      <DiscoverMonthlyCuratedBento
                        items={monthlyWorks()}
                        isDark={isDark}
                        height={380}
                        isEditing={isEditing()}
                        onOpenDetail={props.onOpenDetail}
                        onOpenMonthly={() => {
                          rankingPeriod.set("month");
                          subChannel.set("ranking");
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <DiscoverPixivisionShelf
                        articles={articles()}
                        isDark={isDark}
                        height={380}
                        isEditing={isEditing()}
                        onOpenArticle={(a) => props.onOpenTagSearch?.(a.title)}
                      />
                    </View>
                  </View>

                  {/* Row 3: Shaft Rankings Entry Strip */}
                  <DiscoverShaftRanksBento
                    isDark={isDark}
                    isEditing={isEditing()}
                    onOpenChannel={(ch) => shaftChannel.set(ch)}
                  />
                </View>
              )}
            </View>
          </Scroll>
        )}
      </View>
  );
}

export function PtiloDiscoverPage(props: PtiloDiscoverPageProps) {
  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const themeCfg = () => props.sharedStore?.resolveThemeSeedConfig() ?? null;
  const resolvedPreset = (): VenirePalettePreset =>
    props.themePreset ?? ((themeCfg()?.preset as VenirePalettePreset | undefined) ?? "system");
  const resolvedCustomSeed = () =>
    props.customSeedColor !== undefined
      ? props.customSeedColor
      : (themeCfg()?.customSeedColor ?? null);
  const resolvedAmoled = () => props.amoledBlack ?? themeCfg()?.amoledBlack ?? false;

  return (
    <VenireExpressiveThemeProvider
      preset={resolvedPreset()}
      customSeedColor={resolvedCustomSeed()}
      amoledBlack={resolvedAmoled()}
      scheme="tonalSpot"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <PtiloDiscoverPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
