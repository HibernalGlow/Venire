/**
 * Shared types, constants, semantic palette, and atomic helpers for `PtiloDiscoverPage`.
 * Split out to keep `PtiloDiscoverPage.tsx` and each module <= 600 lines.
 */

import { Image, Text, View, type CommonProps, type ImageAsset } from "nsh";
import {
  ButtonGroup,
  Chip,
  Icon,
  IconButton,
  Menu,
  MenuDivider,
  MenuItem,
  Shape,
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
  guardDarkCalmContainer,
  useVenireExpressiveTheme,
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive";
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
  readonly articleUrl?: string;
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
  readonly liveAccount?: () => number | null;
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
  readonly onOpenReader?: (artwork: LivePtiloArtwork) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onOpenTagSearch?: (tag: string) => void;
  readonly onOpenSearch?: () => void;
  /** Optional direct search callback (with optional query). */
  readonly onSearch?: (query: string) => void;
  readonly onOpenSettings?: () => void;
  /** Optional callback fired when the Discover 「更多」 menu opens. */
  readonly onOpenMore?: () => void;
  /** Optional external loading state to show Bento skeleton placeholders. */
  readonly isLoading?: boolean | (() => boolean);
  /** Optional external error message to display an inline retry banner. */
  readonly errorMessage?: string | null | (() => string | null);
  readonly onRefresh?: () => void | Promise<void>;
  readonly onToggleBookmark?: (artworkId: string, artwork?: LivePtiloArtwork) => void;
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
export const DISCOVER_ICON_SVGS: Record<PtiloDiscoverGlyphName, string> = {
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

export function DiscoverIcon(props: { name: PtiloDiscoverGlyphName; size: number; color?: ColorRole | (string & {}) }) {
  return <Icon source={DISCOVER_ICON_SVGS[props.name]} size={props.size} color={props.color ?? null} />;
}

const CONTRAST_FALLBACK_LIGHT = "#F6F8FA";
const CONTRAST_FALLBACK_DARK = "#121417";

/**
 * Picks the higher-contrast foreground (`preferredFg` if WCAG >= 4.5, else light/dark fallback ink)
 * using Batch 2 `contrastRatio`.
 */
function pickContrastInk(bgHex: string, preferredFg: string): string {
  if (contrastRatio(preferredFg, bgHex) >= 4.5) return preferredFg;
  return contrastRatio(CONTRAST_FALLBACK_LIGHT, bgHex) >=
    contrastRatio(CONTRAST_FALLBACK_DARK, bgHex)
    ? CONTRAST_FALLBACK_LIGHT
    : CONTRAST_FALLBACK_DARK;
}

/**
 * Dynamic semantic palette derived live from `useVenireExpressiveTheme()` and guarded
 * by Batch 2 `guardDarkCalmContainer` and `contrastRatio` readability checks.
 */
export function useDiscoverSemanticPalette() {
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

export function DiscoverShapeBadge(props: {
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

export function DiscoverActionCluster(props: {
  compact: boolean;
  isEditing: () => boolean;
  isRefreshing?: () => boolean;
  moreOpen?: () => boolean;
  onMoreOpenChange?: (open: boolean) => void;
  onOpenMore?: () => void;
  onToggleEdit: () => void;
  onOpenRanking?: () => void;
  onOpenLatest?: () => void;
  onOpenShaft?: () => void;
  onSearch?: () => void;
  onRefresh?: () => void;
  onSettings?: () => void;
}) {
  const iconSize = props.compact ? 17 : 18;
  const isMoreOpen = () => (props.moreOpen ? props.moreOpen() : false);
  const isRefreshing = () => (props.isRefreshing ? props.isRefreshing() : false);
  const setMoreOpen = (open: boolean) => {
    props.onMoreOpenChange?.(open);
    if (open) props.onOpenMore?.();
  };
  return (
    <ButtonGroup variant="connected" size="small">
      <IconButton
        accessibilityLabel={props.isEditing() ? "完成小组件布局编辑" : "定制小组件布局"}
        accessibilityState={{ selected: props.isEditing() }}
        variant={props.isEditing() ? "filled" : "tonal"}
        selected={props.isEditing()}
        onPress={props.onToggleEdit}
      >
        <DiscoverIcon name={props.isEditing() ? "check" : "sliders"} size={iconSize} />
      </IconButton>
      <IconButton
        accessibilityLabel="搜索发现内容"
        accessibilityState={{ disabled: !props.onSearch }}
        variant="tonal"
        onPress={props.onSearch}
      >
        <DiscoverIcon name="search" size={iconSize} />
      </IconButton>
      <IconButton
        accessibilityLabel={isRefreshing() ? "正在刷新发现内容" : "刷新发现内容"}
        accessibilityState={{ busy: isRefreshing(), disabled: isRefreshing() || !props.onRefresh }}
        variant="tonal"
        onPress={props.onRefresh}
      >
        <DiscoverIcon name="refresh" size={iconSize} />
      </IconButton>
      {!props.compact ? (
        <IconButton
          accessibilityLabel="打开发现设置"
          accessibilityState={{ disabled: !props.onSettings }}
          variant="tonal"
          onPress={props.onSettings}
        >
          <DiscoverIcon name="settings" size={iconSize} />
        </IconButton>
      ) : null}
      <Menu
        open={props.moreOpen ? props.moreOpen() : undefined}
        presentation="popover"
        placement="bottom"
        align="end"
        onOpenChange={(e) => {
          setMoreOpen(e.open);
        }}
        trigger={
          <IconButton
            testID="discover-more-btn"
            accessibilityLabel={isMoreOpen() ? "收起更多发现操作" : "展开更多发现操作"}
            accessibilityState={{ expanded: isMoreOpen() }}
            variant={isMoreOpen() ? "filled" : "tonal"}
            selected={isMoreOpen()}
            onPress={() => setMoreOpen(!isMoreOpen())}
          >
            <DiscoverIcon name="more" size={iconSize} />
          </IconButton>
        }
      >
        <MenuItem
          label={props.isEditing() ? "完成布局编辑" : "定制小组件布局"}
          leadingIcon={<DiscoverIcon name={props.isEditing() ? "check" : "sliders"} size={16} />}
          onSelect={() => {
            props.onMoreOpenChange?.(false);
            props.onToggleEdit();
          }}
        />
        {props.onOpenRanking ? (
          <MenuItem
            label="查看排行榜"
            leadingIcon={<DiscoverIcon name="leaderboard" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onOpenRanking?.();
            }}
          />
        ) : null}
        {props.onOpenLatest ? (
          <MenuItem
            label="浏览最新作品"
            leadingIcon={<DiscoverIcon name="clock" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onOpenLatest?.();
            }}
          />
        ) : null}
        {props.onOpenShaft ? (
          <MenuItem
            label="Shaft 精选榜单"
            leadingIcon={<DiscoverIcon name="apps" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onOpenShaft?.();
            }}
          />
        ) : null}
        <MenuDivider />
        {props.onRefresh ? (
          <MenuItem
            label="刷新发现"
            leadingIcon={<DiscoverIcon name="refresh" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onRefresh?.();
            }}
          />
        ) : null}
        {props.onSearch ? (
          <MenuItem
            label="前往搜索"
            leadingIcon={<DiscoverIcon name="search" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onSearch?.();
            }}
          />
        ) : null}
        {props.onSettings ? (
          <MenuItem
            label="发现设置"
            leadingIcon={<DiscoverIcon name="settings" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onSettings?.();
            }}
          />
        ) : null}
      </Menu>
    </ButtonGroup>
  );
}


// ---------------------------------------------------------------------------
// Artwork Hero Tile (backed by Batch 2 `VenireSuperellipseSurface`)
// ---------------------------------------------------------------------------

export function DiscoverArtworkHeroTile(props: {
  artwork: LivePtiloArtwork;
  radius: number;
  height?: number;
  overlayTopLeft: CommonProps["children"];
  showArtist?: boolean;
  onPress?: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  return (
    <View
      role="button"
      accessibilityLabel={`${props.artwork.title}，画师 ${props.artwork.artistName}`}
      accessibilityState={{ disabled: !props.onPress }}
      onPress={props.onPress}
      class="flex-1"
      style={{ height: props.height, minWidth: 0 }}
    >
      <VenireSuperellipseSurface
        radius={props.radius}
        fillColor={p().surfaceContainer}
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
            paddingTop: 14,
            paddingBottom: 10,
            backgroundColor: p().surfaceHighest,
            minWidth: 0,
          }}
        >
          <Text
            style={{
              fontSize: props.showArtist ? 13 : 12,
              lineHeight: 16,
              fontWeight: "800",
              color: p().onSurface,
            }}
          >
            {props.artwork.title}
          </Text>
          {props.showArtist ? (
            <Text
              style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: p().onSurfaceVariant,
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
// Edit Mode Overlay Header (`VenireSuperellipseSurface` + `nsh-m3` `<Chip>`)
// ---------------------------------------------------------------------------

export function WidgetEditHeader(props: {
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
      style={{ paddingHorizontal: 10, paddingVertical: 4, gap: 8 }}
    >
      <View class="flex-row items-center" style={{ gap: 6, minWidth: 0, flexShrink: 1 }}>
        <DiscoverIcon name="apps" size={13} color="primary" />
        <Text style={{ fontSize: 11.5, fontWeight: "800", color: p().onSurface, minWidth: 0, flexShrink: 1 }}>
          {props.title}
        </Text>
      </View>
      <View style={{ flexShrink: 0 }}>
        <Chip variant="assist" accessibilityLabel={`小组件跨度：${props.spanLabel}`} label={props.spanLabel} />
      </View>
    </VenireSuperellipseSurface>
  );
}

