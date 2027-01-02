/**
 * Shared types, constants, semantic palette, and atomic helpers for `PtiloDiscoverPage`.
 * Split out to keep `PtiloDiscoverPage.tsx` and each module <= 600 lines.
 */

import { Image, Text, View, type CommonProps, type ImageAsset } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  ButtonGroup,
  ButtonGroupItem,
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
  EDIT,
  EXPLORE,
  FAVORITE,
  LAYERS,
  LEADERBOARD,
  LOCAL_FIRE_DEPARTMENT,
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
  withHexAlpha,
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
  | "fire"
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
  | "edit"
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
  readonly topBarBubble?: () => import("nsh").JSX.Element | null;
  readonly onOpenTopBarCustomizer?: () => void;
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
  { id: "recommend", get label() { return tr("discover.channel_recommend"); }, glyph: "sparkle" },
  { id: "ranking", get label() { return tr("discover.channel_ranking"); }, glyph: "leaderboard" },
  { id: "following", get label() { return tr("following.title"); }, glyph: "apps" },
  { id: "latest", get label() { return tr("discover.channel_latest"); }, glyph: "clock" },
];

export const PTILO_DISCOVER_RANKING_PERIODS: readonly {
  readonly id: PtiloDiscoverRankingPeriod;
  readonly label: string;
}[] = [
  { id: "day", get label() { return tr("discover.period_day"); } },
  { id: "week", get label() { return tr("discover.period_week"); } },
  { id: "month", get label() { return tr("discover.period_month"); } },
  { id: "original", get label() { return tr("discover.period_original"); } },
  { id: "rookie", get label() { return tr("discover.period_rookie"); } },
];

export const PTILO_SHAFT_RANK_CHANNELS: readonly PtiloShaftRankEntry[] = [
  { id: "artistTotal", get shortLabel() { return tr("discover.shaft_artist_total"); }, get subtitle() { return tr("discover.shaft_artist_total_sub"); }, glyph: "person", isArtistRank: true },
  { id: "artistAvg", get shortLabel() { return tr("discover.shaft_artist_avg"); }, get subtitle() { return tr("discover.shaft_artist_avg_sub"); }, glyph: "heart", isArtistRank: true },
  { id: "trendingArtist", get shortLabel() { return tr("discover.shaft_trending_artist"); }, get subtitle() { return tr("discover.shaft_trending_artist_sub"); }, glyph: "sparkle", isArtistRank: true },
  { id: "mostBookmarked", get shortLabel() { return tr("discover.shaft_most_bookmarked"); }, get subtitle() { return tr("discover.shaft_most_bookmarked_sub"); }, glyph: "bookmark" },
  { id: "series", get shortLabel() { return tr("discover.shaft_series"); }, get subtitle() { return tr("discover.shaft_series_sub"); }, glyph: "layers" },
  { id: "era", get shortLabel() { return tr("discover.shaft_era"); }, get subtitle() { return tr("discover.shaft_era_sub"); }, glyph: "clock" },
  { id: "tag", get shortLabel() { return tr("discover.shaft_tag"); }, get subtitle() { return tr("discover.shaft_tag_sub"); }, glyph: "apps" },
  { id: "wallpaper", get shortLabel() { return tr("discover.shaft_wallpaper"); }, get subtitle() { return tr("discover.shaft_wallpaper_sub"); }, glyph: "compass" },
  { id: "ai", get shortLabel() { return tr("discover.shaft_ai"); }, get subtitle() { return tr("discover.shaft_ai_sub"); }, glyph: "sparkle" },
  { id: "ugoira", get shortLabel() { return tr("discover.shaft_ugoira"); }, get subtitle() { return tr("discover.shaft_ugoira_sub"); }, glyph: "play" },
];

/** Typed `nsh-m3/icons/rounded` URI constants feeding `nsh-m3` `<Icon source={...} />`. */
export const DISCOVER_ICON_SVGS: Record<PtiloDiscoverGlyphName, string> = {
  fire: LOCAL_FIRE_DEPARTMENT,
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
  edit: EDIT,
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

/**
 * Picks the higher-contrast foreground (`preferredFg` if WCAG >= 4.5, else active theme's
 * higher-contrast ink) using Batch 2 `contrastRatio`.
 */
function pickContrastInk(
  bgHex: string,
  preferredFg: string,
  lightInk: string,
  darkInk: string,
): string {
  if (contrastRatio(preferredFg, bgHex) >= 4.5) return preferredFg;
  return contrastRatio(lightInk, bgHex) >= contrastRatio(darkInk, bgHex)
    ? lightInk
    : darkInk;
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
    const lightInk = dark ? c.onSurface : c.surfaceContainerLowest;
    const darkInk = dark ? c.surfaceContainerLowest : c.onSurface;
    const tealCardBg = t.isEnergy
      ? c.surfaceContainer
      : guardDarkCalmContainer(c.tertiaryContainer, dark);
    const monthlyCardBg = t.isEnergy
      ? c.surfaceContainer
      : guardDarkCalmContainer(c.secondaryContainer, dark);
    const scrimBase = c.scrim ?? darkInk;
    const onScrim = pickContrastInk(scrimBase, lightInk, lightInk, darkInk);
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
      tertiaryContainer: c.tertiaryContainer,
      onTertiaryContainer: c.onTertiaryContainer,
      outlineHairline: c.outlineVariant,
      error: c.error,
      scrimBg: withHexAlpha(scrimBase, 0.72),
      scrimPillBg: withHexAlpha(scrimBase, 0.58),
      onScrim,
      onScrimSub: withHexAlpha(onScrim, 0.82),
      tealCardBg,
      tealCardFg: t.isEnergy ? c.onSurface : pickContrastInk(tealCardBg, c.onTertiaryContainer, lightInk, darkInk),
      tealBadgeBg: t.isEnergy ? c.onSurface : c.tertiary,
      monthlyCardBg,
      monthlyCardFg: t.isEnergy ? c.onSurface : pickContrastInk(monthlyCardBg, c.onSecondaryContainer, lightInk, darkInk),
      monthlyBadgeBg: t.isEnergy ? c.surfaceContainerHigh : c.secondary,
      monthlyBadgeFg: t.isEnergy ? c.onSurface : pickContrastInk(c.secondary, c.onSecondary, lightInk, darkInk),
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
  onOpenTopBarCustomizer?: () => void;
}) {
  const iconSize = props.compact ? 17 : 18;
  const isMoreOpen = () => (props.moreOpen ? props.moreOpen() : false);
  const isRefreshing = () => (props.isRefreshing ? props.isRefreshing() : false);
  const setMoreOpen = (open: boolean) => {
    props.onMoreOpenChange?.(open);
    if (open) props.onOpenMore?.();
  };
  const itemSize = props.compact ? 34 : 36;
  return (
    <View class="flex-row items-center" style={{ gap: 2 }}>
    <ButtonGroup variant="connected" size={itemSize} spacing={2}>
      <ButtonGroupItem
        label=""
        accessibilityLabel={props.isEditing() ? tr("discover.edit_done_a11y") : tr("discover.edit_layout_a11y")}
        accessibilityState={{ selected: props.isEditing() }}
        selected={props.isEditing()}
        style={{ width: itemSize, paddingHorizontal: 0 }}
        leadingIcon={<DiscoverIcon name={props.isEditing() ? "check" : "edit"} size={iconSize} />}
        onPress={props.onToggleEdit}
      />
      <ButtonGroupItem
        label=""
        accessibilityLabel={tr("discover.search_content_a11y")}
        accessibilityState={{ disabled: !props.onSearch }}
        disabled={!props.onSearch}
        style={{ width: itemSize, paddingHorizontal: 0 }}
        leadingIcon={<DiscoverIcon name="search" size={iconSize} />}
        onPress={props.onSearch}
      />
      <ButtonGroupItem
        label=""
        accessibilityLabel={isRefreshing() ? tr("discover.refreshing_a11y") : tr("discover.refresh_content_a11y")}
        accessibilityState={{ busy: isRefreshing(), disabled: isRefreshing() || !props.onRefresh }}
        disabled={isRefreshing() || !props.onRefresh}
        style={{ width: itemSize, paddingHorizontal: 0 }}
        leadingIcon={<DiscoverIcon name="refresh" size={iconSize} />}
        onPress={props.onRefresh}
      />
      {!props.compact ? (
        <ButtonGroupItem
          label=""
          accessibilityLabel={tr("discover.open_settings_a11y")}
          accessibilityState={{ disabled: !props.onSettings }}
          disabled={!props.onSettings}
          style={{ width: itemSize, paddingHorizontal: 0 }}
          leadingIcon={<DiscoverIcon name="settings" size={iconSize} />}
          onPress={props.onSettings}
        />
      ) : null}
    </ButtonGroup>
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
            accessibilityLabel={isMoreOpen() ? tr("discover.more_collapse_a11y") : tr("discover.more_expand_a11y")}
            accessibilityState={{ expanded: isMoreOpen() }}
            variant={isMoreOpen() ? "filled" : "tonal"}
            selected={isMoreOpen()}
          >
            <DiscoverIcon name="more" size={iconSize} />
          </IconButton>
        }
      >
        {props.onOpenTopBarCustomizer ? (
          <MenuItem
            testID="discover-menu-customize-topbar"
            label="自定义顶部功能区"
            leadingIcon={<DiscoverIcon name="sliders" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onOpenTopBarCustomizer?.();
            }}
          />
        ) : null}
        <MenuItem
          testID="discover-menu-edit"
          label={props.isEditing() ? tr("discover.edit_layout_done") : tr("discover.edit_layout_a11y")}
          leadingIcon={<DiscoverIcon name={props.isEditing() ? "check" : "edit"} size={16} />}
          onSelect={() => {
            props.onMoreOpenChange?.(false);
            props.onToggleEdit();
          }}
        />
        {props.onOpenRanking ? (
          <MenuItem
            testID="discover-menu-ranking"
            label={tr("discover.menu_view_ranking")}
            leadingIcon={<DiscoverIcon name="leaderboard" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onOpenRanking?.();
            }}
          />
        ) : null}
        {props.onOpenLatest ? (
          <MenuItem
            testID="discover-menu-latest"
            label={tr("discover.menu_browse_latest")}
            leadingIcon={<DiscoverIcon name="clock" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onOpenLatest?.();
            }}
          />
        ) : null}
        {props.onOpenShaft ? (
          <MenuItem
            testID="discover-menu-shaft"
            label={tr("discover.menu_shaft_ranks")}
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
            label={tr("discover.refresh_discover")}
            leadingIcon={<DiscoverIcon name="refresh" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onRefresh?.();
            }}
          />
        ) : null}
        {props.onSearch ? (
          <MenuItem
            label={tr("recommend.go_search")}
            leadingIcon={<DiscoverIcon name="search" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onSearch?.();
            }}
          />
        ) : null}
        {props.onSettings ? (
          <MenuItem
            label={tr("discover.menu_settings")}
            leadingIcon={<DiscoverIcon name="settings" size={16} />}
            onSelect={() => {
              props.onMoreOpenChange?.(false);
              props.onSettings?.();
            }}
          />
        ) : null}
      </Menu>
    </View>
  );
}


// ---------------------------------------------------------------------------
// Artwork Hero Tile (backed by Batch 2 `VenireSuperellipseSurface`)
// ---------------------------------------------------------------------------

export function DiscoverArtworkHeroTile(props: {
  testID?: string;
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
      testID={props.testID}
      role="button"
      accessibilityLabel={tr("discover.artwork_a11y", { title: props.artwork.title, artist: props.artwork.artistName })}
      accessibilityState={{ disabled: !props.onPress }}
      onPress={props.onPress}
      class="flex-1"
      style={{ height: props.height, minWidth: 0, minHeight: 0 }}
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
        <View class="absolute" style={{ top: 8, left: 8 }}>
          {props.overlayTopLeft}
        </View>
        <View
          class="absolute left-0 right-0 bottom-0"
          style={{
            paddingLeft: 10,
            paddingRight: 10,
            paddingTop: 10,
            paddingBottom: 8,
            backgroundColor: p().scrimBg,
            minWidth: 0,
          }}
        >
          <Text
            class="line-clamp-1"
            style={{
              fontSize: props.showArtist ? 12.5 : 12,
              lineHeight: 16,
              fontWeight: "800",
              color: p().onScrim,
            }}
          >
            {props.artwork.title}
          </Text>
          {props.showArtist ? (
            <Text
              class="line-clamp-1"
              style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: p().onScrimSub,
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
        <Chip variant="assist" accessibilityLabel={tr("discover.widget_span_a11y", { span: props.spanLabel })} label={props.spanLabel} />
      </View>
    </VenireSuperellipseSurface>
  );
}

