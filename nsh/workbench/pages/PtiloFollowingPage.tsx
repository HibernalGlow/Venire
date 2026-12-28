/**
 * [V28-FIX-FOLLOWING-BENTO-R2] Standalone Ptilo "我的动态 / 关注动态 (Following)" Page.
 *
 * Batch 2 & real-data-state integration:
 * - Direct path imports (no `expressive/index.ts` barrel):
 *   - `VenireExpressiveThemeProvider`
 *   - `VenireSuperellipseSurface` / `VENIRE_SHAPE_TOKENS`
 *   - `VenireCoverTintedBentoCard` (stream feed Bento cards with Connected `ButtonGroup`)
 * - Real `nsh-m3@0.3.3` primitives matching `nsh/workbench/.nsh/types/nsh-m3.d.ts`
 * - Explicit data state model: `"live" | "preset" | "walkthrough" | "loading" | "empty" | "error"`
 *   (no silent `.catch(() => {})` swallowing, retryable error card, real `<Image>` covers/previews,
 *   no hardcoded `"99+"` / `"2026-12-27"` assumptions).
 *
 * Retained domain logic (from `vendor/ptilo/flutter/lib/features/library/`):
 * - `extractFollowingActiveArtists` / `groupArtworksByTimeBucket` / `isNovelArtwork`
 * - `FollowingArtworkCard` overlay scrim, R-18 / series / 1/NP badges, `#tag` pills
 * - Recommended artists multi-preview strip, artist-grouped stream, masonry/stream feed
 * - `VenireGlyph` minimal bridge pending verified `nsh-m3/icons/rounded` exports
 */

import { Image, type ImageAsset, Scroll, signal, Text, View } from "nsh";
import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  type ColorOverrides,
  Dialog,
  Divider,
  IconButton,
  LoadingIndicator,
  Switch,
} from "nsh-m3";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../packages/venire-ui/src/tokens/venire_theme";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import {
  dispatchRpc,
  fetchFeed,
  type LivePtiloArtwork,
} from "../src/ptiloBackend";

// ---------------------------------------------------------------------------
// Public Types & Enums (1:1 mirror of Dart contracts)
// ---------------------------------------------------------------------------

export type PtiloFollowingMediaLens = "all" | "illust" | "novel";
/** Minimum cooldown (ms) between consecutive error-retry triggers. */
export const FOLLOWING_RETRY_COOLDOWN_MS = 1500;

export type PtiloFollowingRestrict = "all" | "public" | "private";
export type PtiloFollowingLayoutMode = "masonry" | "stream";
export type PtiloFollowingSortOrder = "newest" | "popular";

export type PtiloFollowingDataStatus =
  | "live"
  | "preset"
  | "walkthrough"
  | "loading"
  | "empty"
  | "error";

export type PtiloFollowingQuickBarMode =
  | "groupAndArtists"
  | "artistsOnly"
  | "restrictTabs"
  | "quickToggles"
  | "none";

export interface PtiloFollowingArtistSummary {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl?: string | ImageAsset;
  readonly count: number;
}

export interface PtiloRecommendedArtistCardData {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl?: string | ImageAsset;
  readonly followed?: boolean;
  readonly previews: readonly (string | ImageAsset)[];
}

export interface PtiloFollowingPageProps {
  /** Optional shared `~/.freya/` store for theme, spacing, and setting persistence. */
  readonly sharedStore?: FreyaSharedStore;
  /** Override dark mode (defaults to `sharedStore.isDark()` or `true`). */
  readonly isDark?: () => boolean;
  /** Optional dynamic theme overrides (defaults to `sharedStore.resolveThemeSeedConfig()` or `system`). */
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  /** Viewport width in logical px (`< 600` activates compact mobile layout). */
  readonly viewportWidth?: () => number;
  /** Optional bottom safe-area inset in logical px (e.g. from native `safe_area().bottom`). */
  readonly safeAreaBottom?: number | (() => number);
  /** Live or fixture following artworks. When omitted, fetches real `feed.following`. */
  readonly items?: readonly LivePtiloArtwork[];
  /** Explicit data origin label when `items` is provided externally (defaults to `"preset"`). */
  readonly dataSource?: "live" | "preset" | "walkthrough";
  /** Optional fixture/live recommended artists strip. */
  readonly recommendedArtists?: readonly PtiloRecommendedArtistCardData[];
  /** Optional fallback cover images when fetching live feed. */
  readonly fallbackCovers?: readonly (string | ImageAsset)[];
  /** External loading state override. */
  readonly loading?: () => boolean;
  /** External error message override (surfaces retryable error state). */
  readonly error?: () => string | null;
  /** Whether the user is authenticated (drives empty state copy). */
  readonly authenticated?: boolean;
  /** Optional account monogram for compact mobile header (derived if omitted). */
  readonly accountInitial?: string;
  /** Optional unread indicator badge text for compact mobile header. */
  readonly unreadCountText?: string;
  /** Optional ISO date anchor (`YYYY-MM-DD`) for deterministic timeline bucketing. */
  readonly nowIso?: string;
  /** Bookmarked artwork IDs. */
  readonly bookmarkedIds?: () => readonly string[];
  /** Active artist IDs with avatars (optional enrichment map). */
  readonly artistAvatars?: Readonly<Record<string, string | ImageAsset>>;
  /** Initial state overrides (useful for deterministic screenshot verification). */
  readonly initialRestrict?: PtiloFollowingRestrict;
  readonly initialMediaLens?: PtiloFollowingMediaLens;
  readonly initialLayoutMode?: PtiloFollowingLayoutMode;
  readonly initialGroupByArtist?: boolean;
  readonly initialHideBookmarked?: boolean;
  readonly initialHideAi?: boolean;
  readonly initialSelectedArtistId?: string | null;
  readonly initialQuickBarMode?: PtiloFollowingQuickBarMode;
  readonly initialFilterSheetOpen?: boolean;
  readonly initialShowRecommended?: boolean;
  /** Callbacks */
  readonly onOpenDetail?: (artwork: LivePtiloArtwork) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (artworkId: string) => void;
  readonly onToggleFollowArtist?: (artistId: string) => void;
  readonly onOpenQuickReview?: () => void;
  readonly onRefresh?: (restrict: PtiloFollowingRestrict) => void;
  readonly onLoadMore?: () => void;
  readonly onOpenRecommendedArtists?: () => void;
  readonly onBack?: () => void;
}

// ---------------------------------------------------------------------------
// Constants & Theme Overrides
// ---------------------------------------------------------------------------

export const K_FOLLOWING_QUICK_BAR_MODE_KEY = "ptilo.following.quick_bar_mode";

const FOLLOWING_M3_COLORS: ColorOverrides = {
  primary: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.primary,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
  },
  onPrimary: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.onPrimary,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimary,
  },
  primaryContainer: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.primaryContainer,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.primaryContainer,
  },
  onPrimaryContainer: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.onPrimaryContainer,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.onPrimaryContainer,
  },
  secondaryContainer: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.secondaryContainer,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.secondaryContainer,
  },
  onSecondaryContainer: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.onSecondaryContainer,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.onSecondaryContainer,
  },
  tertiary: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.tertiary,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.tertiary,
  },
  tertiaryContainer: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.tertiaryContainer,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.tertiaryContainer,
  },
  surface: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.canvas,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.canvas,
  },
  surfaceContainerLow: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.surfaceLow,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceLow,
  },
  surfaceContainer: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.surfaceContainer,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceContainer,
  },
  surfaceContainerHigh: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.surfaceHigh,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHigh,
  },
  surfaceContainerHighest: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.surfaceHighest,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.surfaceHighest,
  },
  onSurface: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.onSurface,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.onSurface,
  },
  onSurfaceVariant: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant,
  },
  outline: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.borderHex,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.borderHex,
  },
  outlineVariant: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.outlineHairline,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.outlineHairline,
  },
  error: {
    light: VENIRE_EXPRESSIVE_SURFACES.light.error,
    dark: VENIRE_EXPRESSIVE_SURFACES.dark.error,
  },
};

const QUICK_BAR_MODE_META: ReadonlyArray<{
  readonly id: PtiloFollowingQuickBarMode;
  readonly label: string;
  readonly description: string;
}> = [
  { id: "groupAndArtists", label: "分组 + 画师", description: "按画师分组与活跃画师头像快捷条" },
  { id: "artistsOnly", label: "仅画师头像", description: "横向展示更多活跃画师头像，单击筛选" },
  { id: "restrictTabs", label: "关注范围", description: "全部 / 公开关注 / 悄悄关注一键切换" },
  { id: "quickToggles", label: "快捷开关", description: "按画师分组、仅看未收藏、隐藏 AI 一键切换" },
  { id: "none", label: "留空极简", description: "隐藏中段快捷栏，仅保留筛选按钮与布局切换" },
];

const RESTRICT_LABELS: Readonly<Record<PtiloFollowingRestrict, string>> = {
  all: "全部",
  public: "公开关注",
  private: "悄悄关注",
};

const DATA_STATUS_META: Readonly<
  Record<
    PtiloFollowingDataStatus,
    {
      readonly label: string;
      readonly container: "primaryContainer" | "secondaryContainer" | "tertiaryContainer" | "surfaceContainerHigh" | "errorContainer";
      readonly content: "onPrimaryContainer" | "onSecondaryContainer" | "onTertiaryContainer" | "onSurfaceVariant" | "onErrorContainer";
    }
  >
> = {
  live: { label: "实时", container: "primaryContainer", content: "onPrimaryContainer" },
  preset: { label: "预置", container: "secondaryContainer", content: "onSecondaryContainer" },
  walkthrough: { label: "游客推荐", container: "tertiaryContainer", content: "onTertiaryContainer" },
  loading: { label: "同步中", container: "surfaceContainerHigh", content: "onSurfaceVariant" },
  empty: { label: "空态", container: "surfaceContainerHigh", content: "onSurfaceVariant" },
  error: { label: "异常", container: "errorContainer", content: "onErrorContainer" },
};

function artistKeyOf(art: LivePtiloArtwork): string {
  return art.authorId > 0 ? String(art.authorId) : art.artistName || "unknown";
}

function isNovelArtwork(art: LivePtiloArtwork): boolean {
  const tags = art.tags ?? [];
  return (
    art.sourceLabel.toLowerCase().includes("novel") ||
    tags.some((t) => t.name === "小说" || t.name.toLowerCase() === "novel")
  );
}

function hasUsableImage(src: string | ImageAsset | undefined | null): src is string | ImageAsset {
  if (!src) return false;
  if (typeof src === "string") return src.trim().length > 0;
  return true;
}

/**
 * Extract active artists sorted descending by work count (mirrors `extractFollowingActiveArtists`).
 */
export function extractFollowingActiveArtists(
  items: readonly LivePtiloArtwork[],
  avatarMap?: Readonly<Record<string, string | ImageAsset>>,
): PtiloFollowingArtistSummary[] {
  const counts = new Map<string, number>();
  const names = new Map<string, string>();
  const fallbackAvatars = new Map<string, string | ImageAsset>();
  for (const art of items) {
    const id = artistKeyOf(art);
    if (!id) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (!names.has(id)) names.set(id, art.artistName || "未知画师");
    if (!fallbackAvatars.has(id)) {
      const mapped = avatarMap?.[id] ?? avatarMap?.[art.artistName];
      fallbackAvatars.set(id, mapped ?? art.cover);
    }
  }
  const out: PtiloFollowingArtistSummary[] = [];
  for (const [id, count] of counts.entries()) {
    out.push({
      id,
      name: names.get(id) ?? "未知画师",
      avatarUrl: fallbackAvatars.get(id),
      count,
    });
  }
  out.sort((a, b) => b.count - a.count);
  return out;
}

/**
 * Group artworks into chronological timeline buckets (`今天` / `昨天` / `本周` / `更早`).
 */
export function groupArtworksByTimeBucket(
  items: readonly LivePtiloArtwork[],
  nowIso?: string,
): ReadonlyArray<{ readonly key: string; readonly label: string; readonly items: readonly LivePtiloArtwork[] }> {
  const buckets: Record<string, { label: string; items: LivePtiloArtwork[] }> = {
    today: { label: "今天", items: [] },
    yesterday: { label: "昨天", items: [] },
    thisWeek: { label: "本周", items: [] },
    earlier: { label: "更早", items: [] },
  };
  const anchor = (nowIso || new Date().toISOString()).slice(0, 10);
  const nowMs = Date.parse(anchor);
  for (const art of items) {
    const dateStr = (art.createDate || "").slice(0, 10);
    const parsed = dateStr ? Date.parse(dateStr) : Number.NaN;
    if (!Number.isFinite(parsed) || !Number.isFinite(nowMs)) {
      buckets.earlier.items.push(art);
      continue;
    }
    const diffDays = Math.floor((nowMs - parsed) / 86_400_000);
    if (diffDays <= 0) buckets.today.items.push(art);
    else if (diffDays === 1) buckets.yesterday.items.push(art);
    else if (diffDays <= 7) buckets.thisWeek.items.push(art);
    else buckets.earlier.items.push(art);
  }
  return (["today", "yesterday", "thisWeek", "earlier"] as const)
    .map((key) => ({ key, label: buckets[key].label, items: buckets[key].items }))
    .filter((b) => b.items.length > 0);
}

// ---------------------------------------------------------------------------
// Sub-components (Batch 2 superellipse + nsh-m3 primitives + Ptilo domain)
// ---------------------------------------------------------------------------

function ArtistAvatarCircle(props: {
  source?: string | ImageAsset;
  name: string;
  size: number;
  tone?: "primary" | "secondary" | "tertiary" | "surface";
}) {
  return (
    <Avatar
      src={hasUsableImage(props.source) ? props.source : null}
      name={props.name}
      size={props.size}
      tone={props.tone ?? "primary"}
      shape="full"
    />
  );
}

function FollowingArtworkCard(props: {
  artwork: LivePtiloArtwork;
  bookmarked: boolean;
  cardWidth: number;
  cardHeight: number;
  isDark: boolean;
  onOpenDetail?: () => void;
  onToggleBookmark?: () => void;
  onOpenArtist?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const pal = props.isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const art = props.artwork;
  const tags = (art.tags ?? []).slice(0, 2);

  return (
    <View
      role="button"
      testID={`following-card-${art.id}`}
      onPress={props.onOpenDetail}
      style={{
        width: props.cardWidth,
        height: props.cardHeight,
      }}
    >
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.large}
        fillColor={theme().colors.surfaceContainerHigh}
        borderColor={pal.outlineHairline}
        borderWidth={1}
        class="w-full h-full overflow-hidden"
        style={{ width: props.cardWidth, height: props.cardHeight }}
      >
        <View class="w-full h-full relative overflow-hidden">
          {hasUsableImage(art.cover) ? (
            <Image
              src={art.cover}
              class="w-full h-full"
              style={{ objectFit: "cover" }}
            />
          ) : null}

          {/* Top-left badges (1/NP, R-18, 系列) */}
          <View class="absolute top-[8px] left-[8px] flex-row items-center gap-[5px]">
            {art.pageCount && art.pageCount > 1 ? (
              <Badge
                inline={true}
                label={`1/${art.pageCount}P`}
                containerColor="inverseSurface"
                contentColor="inverseOnSurface"
              />
            ) : null}
            {art.isR18 ? (
              <Badge
                inline={true}
                label="R-18"
                containerColor="error"
                contentColor="onError"
              />
            ) : null}
            {art.hasSeries ? (
              <Badge
                inline={true}
                label="系列"
                containerColor="primaryContainer"
                contentColor="onPrimaryContainer"
              />
            ) : null}
          </View>

          {/* Bottom gradient info scrim (mirrors PtiloOverlayArtworkCard) */}
          <View
            class="absolute left-0 right-0 bottom-0 p-[9px] gap-[4px] overflow-hidden"
            style={{
              backgroundColor: props.isDark
                ? "rgba(17,20,14,0.82)"
                : "rgba(25,29,22,0.78)",
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-extrabold truncate"
              style={{ color: "rgba(255, 255, 255, 0.96)" }}
            >
              {art.title}
            </Text>

            {tags.length > 0 ? (
              <View class="flex-row flex-wrap gap-[4px]">
                {tags.map((tag) => (
                  <View
                    class="px-[6px] h-[16px] rounded-full items-center justify-center"
                    style={{ backgroundColor: theme().colors.primaryContainer }}
                  >
                    <Text class="text-[9px] font-semibold" style={{ color: theme().colors.onPrimaryContainer }}>
                      {`#${tag.name}`}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View class="flex-row items-center justify-between gap-[6px]">
              <View
                role="button"
                onPress={props.onOpenArtist}
                class="flex-row items-center gap-[4px] px-[6px] h-[20px] rounded-full shrink overflow-hidden"
                style={{ backgroundColor: theme().colors.primaryContainer }}
              >
                <ArtistAvatarCircle name={art.artistName} size={14} tone="primary" />
                <Text
                  class="text-[10px] font-bold truncate"
                  style={{ color: theme().colors.onPrimaryContainer }}
                >
                  {art.artistName}
                </Text>
              </View>

              <View class="flex-row items-center gap-[4px] shrink-0">
                <Text class="text-[10px] font-bold" style={{ color: theme().colors.error }}>
                  {`♥ ${art.bookmarkCount}`}
                </Text>
                <IconButton
                  accessibilityLabel={props.bookmarked ? "取消收藏" : "收藏"}
                  variant={props.bookmarked ? "tonal" : "text"}
                  size={24}
                  selected={props.bookmarked}
                  onPress={props.onToggleBookmark}
                >
                  <VenireGlyph
                    name="heart"
                    size={12}
                    color={() => (props.bookmarked ? theme().colors.error : "rgba(255, 255, 255, 0.88)")}
                  />
                </IconButton>
              </View>
            </View>
          </View>
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}


function FollowingStreamBentoCard(props: {
  artwork: LivePtiloArtwork;
  bookmarked: boolean;
  bucketLabel: string;
  isDark: boolean;
  artistAvatar?: string | ImageAsset;
  onOpenDetail?: () => void;
  onToggleBookmark?: () => void;
  onOpenArtist?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const pal = props.isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const art = props.artwork;
  return (
    <VenireCoverTintedBentoCard
      testID={`following-stream-bento-${art.id}`}
      variant="feedBentoCard"
      title={art.title}
      subtitle={
        (art.tags ?? [])
          .slice(0, 3)
          .map((t) => `#${t.name}`)
          .join("  ") || undefined
      }
      coverSeedColor={
        art.artistRelation === "followed" ? theme().colors.primary : theme().colors.secondary
      }
      coverHeight={220}
      durationBadgeText={
        art.pageCount && art.pageCount > 1 ? `1/${art.pageCount}P` : null
      }
      authorHeader={
        <View
          role="button"
          onPress={props.onOpenArtist}
          class="flex-row items-center gap-[8px]"
        >
          <ArtistAvatarCircle
            source={props.artistAvatar}
            name={art.artistName}
            size={30}
            tone="primary"
          />
          <View>
            <Text class="text-[13px] font-extrabold" style={{ color: pal.onSurface }}>
              {art.artistName}
            </Text>
            <Text class="text-[10px]" style={{ color: pal.onSurfaceVariant }}>
              {art.createDate || props.bucketLabel}
            </Text>
          </View>
        </View>
      }
      cover={
        hasUsableImage(art.cover) ? (
          <Image src={art.cover} class="w-full h-full" style={{ objectFit: "cover" }} />
        ) : (
          <View
            class="w-full h-full items-center justify-center"
            style={{ backgroundColor: theme().colors.surfaceContainerHigh }}
          >
            <Text class="text-[12px] font-bold" style={{ color: pal.onSurfaceVariant }}>
              {art.sourceLabel}
            </Text>
          </View>
        )
      }
      metrics={[`♥ ${art.bookmarkCount}`, `浏览 ${art.totalViews}`]}
      actions={[
        { label: "详情", onPress: props.onOpenDetail },
        { label: props.bookmarked ? "已收藏" : "收藏", selected: props.bookmarked, onPress: props.onToggleBookmark },
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Main Component: PtiloFollowingPage
// ---------------------------------------------------------------------------

export function PtiloFollowingPage(props: PtiloFollowingPageProps) {
  const isDark = () =>
    props.isDark ? props.isDark() : props.sharedStore ? props.sharedStore.isDark() : true;
  const width = () => (props.viewportWidth ? props.viewportWidth() : 1180);
  const isCompact = () => width() < 600;
  const pal = () =>
    isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;

  // Interactive page states (1:1 with `_PtiloFollowingViewState` in Dart)
  const restrict = signal<PtiloFollowingRestrict>(props.initialRestrict ?? "all");
  const mediaLens = signal<PtiloFollowingMediaLens>(props.initialMediaLens ?? "all");
  const layoutMode = signal<PtiloFollowingLayoutMode>(props.initialLayoutMode ?? "masonry");
  const sortOrder = signal<PtiloFollowingSortOrder>("newest");
  const selectedArtistId = signal<string | null>(props.initialSelectedArtistId ?? null);
  const groupByArtist = signal(props.initialGroupByArtist ?? false);
  const hideBookmarked = signal(props.initialHideBookmarked ?? false);
  const hideAi = signal(props.initialHideAi ?? false);
  const quickBarMode = signal<PtiloFollowingQuickBarMode>(
    props.initialQuickBarMode ?? "groupAndArtists",
  );
  const filterSheetOpen = signal(props.initialFilterSheetOpen ?? false);
  const quickBarSheetOpen = signal(false);
  const showRecommended = signal(props.initialShowRecommended ?? true);

  // Explicit backend data states
  const internalLoading = signal(false);
  const internalError = signal<string | null>(null);
  const fetchedItems = signal<readonly LivePtiloArtwork[]>([]);
  const fetchedSource = signal<"live" | "walkthrough" | null>(null);

  const sourceItems = (): readonly LivePtiloArtwork[] =>
    props.items !== undefined ? props.items : fetchedItems();
  const isLoading = () => (props.loading ? props.loading() : internalLoading());
  const errorMessage = () => (props.error ? props.error() : internalError());
  const bookmarkedSet = () => new Set(props.bookmarkedIds ? props.bookmarkedIds() : []);

  let bootedFetch = false;
  const lastRetryAtMs = signal<number>(0);
  const triggerBackendFetch = (nextRestrict: PtiloFollowingRestrict) => {
    if (errorMessage() !== null) {
      const now = Date.now();
      if (now - lastRetryAtMs() < FOLLOWING_RETRY_COOLDOWN_MS) return;
      lastRetryAtMs.set(now);
    }
    if (props.onRefresh) {
      props.onRefresh(nextRestrict);
      return;
    }
    if (props.items !== undefined) return;
    internalLoading.set(true);
    internalError.set(null);

    const run = async () => {
      if (nextRestrict !== "all") {
        const raw = await dispatchRpc<{ items?: Array<Record<string, unknown>> }>(
          "feed.following",
          { restrict: nextRestrict, limit: 24 },
        );
        const list = Array.isArray(raw?.items) ? raw.items : [];
        if (list.length > 0) {
          const fallback = props.fallbackCovers ?? [];
          const res = await fetchFeed(
            "following",
            fallback,
            undefined,
            async () => ({ items: list }) as never,
          );
          fetchedItems.set(res.items);
          fetchedSource.set(res.sourceMethod === "feed.walkthrough" ? "walkthrough" : "live");
          return;
        }
        fetchedItems.set([]);
        fetchedSource.set("live");
        return;
      }
      const res = await fetchFeed("following", props.fallbackCovers ?? []);
      fetchedItems.set(res.items);
      fetchedSource.set(res.sourceMethod === "feed.walkthrough" ? "walkthrough" : "live");
    };

    void run()
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err || "加载关注动态失败");
        internalError.set(msg);
      })
      .finally(() => internalLoading.set(false));
  };

  if (props.items === undefined && !bootedFetch) {
    bootedFetch = true;
    triggerBackendFetch(restrict());
  }

  // Derived lists
  const allItems = () => sourceItems();
  const illustItems = () => allItems().filter((a) => !isNovelArtwork(a));
  const novelItems = () => allItems().filter((a) => isNovelArtwork(a));
  const lensItems = () => {
    const lens = mediaLens();
    if (lens === "novel") return novelItems();
    if (lens === "illust") return illustItems();
    return allItems();
  };

  const activeArtists = () =>
    extractFollowingActiveArtists(lensItems(), props.artistAvatars);

  const filteredItems = () => {
    const selArtist = selectedArtistId();
    const bm = bookmarkedSet();
    const list = lensItems().filter((a) => {
      if (selArtist && artistKeyOf(a) !== selArtist) return false;
      if (hideBookmarked() && bm.has(a.id)) return false;
      if (hideAi() && a.isAi) return false;
      return true;
    });
    if (sortOrder() === "popular") {
      return [...list].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
    }
    return [...list].sort((a, b) => (b.createDate || "").localeCompare(a.createDate || ""));
  };

  const dataStatus = (): PtiloFollowingDataStatus => {
    if (isLoading()) return "loading";
    if (errorMessage()) return "error";
    if (filteredItems().length === 0) return "empty";
    if (props.items !== undefined) return props.dataSource ?? "preset";
    return fetchedSource() ?? "live";
  };

  const timeBuckets = () => groupArtworksByTimeBucket(filteredItems(), props.nowIso);

  const groupedByArtistEntries = () => {
    const map = new Map<string, { id: string; name: string; works: LivePtiloArtwork[] }>();
    for (const art of filteredItems()) {
      const id = artistKeyOf(art);
      const existing = map.get(id);
      if (existing) existing.works.push(art);
      else map.set(id, { id, name: art.artistName || "未知画师", works: [art] });
    }
    return Array.from(map.values());
  };

  const filterSummary = () => {
    const parts: string[] = [RESTRICT_LABELS[restrict()]];
    const sel = selectedArtistId();
    if (sel) {
      const hit = activeArtists().find((a) => a.id === sel);
      if (hit) parts.push(hit.name);
    }
    if (groupByArtist()) parts.push("分组");
    if (hideBookmarked()) parts.push("未收藏");
    if (hideAi()) parts.push("去 AI");
    return parts.join(" · ");
  };

  const hasActiveFilters = () =>
    restrict() !== "all" ||
    selectedArtistId() !== null ||
    groupByArtist() ||
    hideBookmarked() ||
    hideAi();

  const resetAllFilters = () => {
    restrict.set("all");
    selectedArtistId.set(null);
    groupByArtist.set(false);
    hideBookmarked.set(false);
    hideAi.set(false);
  };

  const handleSelectRestrict = (next: PtiloFollowingRestrict) => {
    if (restrict() === next) return;
    restrict.set(next);
    triggerBackendFetch(next);
  };

  const handleSelectQuickBarMode = (mode: PtiloFollowingQuickBarMode) => {
    quickBarMode.set(mode);
    if (props.sharedStore) {
      void props.sharedStore.setSettingValue(K_FOLLOWING_QUICK_BAR_MODE_KEY, mode).catch(() => {});
    }
  };

  const hPad = () => (isCompact() ? 12 : 24);
  const gap = () => (isCompact() ? 8 : 12);
  const colCount = () => {
    const w = width() - hPad() * 2;
    if (isCompact()) return 2;
    if (w >= 960) return 4;
    if (w >= 640) return 3;
    return 2;
  };
  const cardWidth = () => {
    const cols = colCount();
    const usable = Math.max(240, width() - hPad() * 2 - gap() * (cols - 1));
    return Math.floor(usable / cols);
  };
  const cardHeight = () => Math.round(cardWidth() * (isCompact() ? 1.38 : 1.34));
  const recommended = () => props.recommendedArtists ?? [];
  const headerBadgeText = () =>
    props.unreadCountText ?? (activeArtists().length > 0 ? String(activeArtists().length) : null);
  const headerAccountInitial = () =>
    props.accountInitial ?? (props.authenticated === false ? "客" : "PX");

  const renderMediaLensPills = () => (
    <ButtonGroup variant="connected" size="extraSmall">
      <ButtonGroupItem
        testID="following-lens-all"
        label={isCompact() ? "全部" : `全部 ${allItems().length}`}
        selected={mediaLens() === "all"}
        leadingIcon={
          <VenireGlyph
            name="apps"
            size={isCompact() ? 13 : 14}
            color={() =>
              mediaLens() === "all" ? pal().onPrimaryContainer : pal().onSurfaceVariant
            }
          />
        }
        onPress={() => mediaLens.set("all")}
      />
      <ButtonGroupItem
        testID="following-lens-illust"
        label={illustItems().length > 0 && !isCompact() ? `插画 ${illustItems().length}` : "插画"}
        selected={mediaLens() === "illust"}
        leadingIcon={
          <VenireGlyph
            name="sparkle"
            size={isCompact() ? 13 : 14}
            color={() =>
              mediaLens() === "illust" ? pal().onPrimaryContainer : pal().onSurfaceVariant
            }
          />
        }
        onPress={() => mediaLens.set("illust")}
      />
      <ButtonGroupItem
        testID="following-lens-novel"
        label={novelItems().length > 0 && !isCompact() ? `小说 ${novelItems().length}` : "小说"}
        selected={mediaLens() === "novel"}
        leadingIcon={
          <VenireGlyph
            name="bookmark"
            size={isCompact() ? 13 : 14}
            color={() =>
              mediaLens() === "novel" ? pal().onPrimaryContainer : pal().onSurfaceVariant
            }
          />
        }
        onPress={() => mediaLens.set("novel")}
      />
    </ButtonGroup>
  );

  const renderHeaderActions = () => (
    <View class="flex-row items-center shrink-0" style={{ gap: isCompact() ? 4 : 6 }}>
      <Badge
        testID="following-data-status-badge"
        inline={true}
        label={DATA_STATUS_META[dataStatus()].label}
        containerColor={DATA_STATUS_META[dataStatus()].container}
        contentColor={DATA_STATUS_META[dataStatus()].content}
      />
      <IconButton
        testID="following-quick-review-btn"
        accessibilityLabel="快速回顾"
        variant="tonal"
        size={isCompact() ? 30 : 34}
        onPress={props.onOpenQuickReview}
      >
        <VenireGlyph name="play" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
      <IconButton
        testID="following-refresh-btn"
        accessibilityLabel="刷新关注动态"
        variant="tonal"
        size={isCompact() ? 30 : 34}
        onPress={() => triggerBackendFetch(restrict())}
      >
        <VenireGlyph name="refresh" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
      <IconButton
        testID="following-more-btn"
        accessibilityLabel="更多选项"
        variant="tonal"
        size={isCompact() ? 30 : 34}
        onPress={() => filterSheetOpen.set(true)}
      >
        <VenireGlyph name="more" size={isCompact() ? 13 : 15} color={() => pal().onSurface} />
      </IconButton>
    </View>
  );

  const renderFilterSheetContent = () => (
    <View class="gap-[14px]">
      <View class="flex-row items-center justify-between">
        <Text class="text-[17px] font-extrabold" style={{ color: pal().onSurface }}>
          筛选关注动态
        </Text>
        <View class="flex-row items-center gap-[8px]">
          {hasActiveFilters() ? (
            <Button
              testID="following-filter-reset-btn"
              variant="text"
              size="extraSmall"
              accessibilityLabel="重置全部筛选条件"
              label="重置"
              onPress={resetAllFilters}
            />
          ) : null}
          <IconButton
            testID="following-filter-close-btn"
            accessibilityLabel="关闭筛选面板"
            variant="tonal"
            size={30}
            onPress={() => filterSheetOpen.set(false)}
          >
            <VenireGlyph name="close" size={14} color={() => pal().onSurface} />
          </IconButton>
        </View>
      </View>

      <Divider />

      <View class="gap-[8px]">
        <Text class="text-[12px] font-bold" style={{ color: pal().onSurfaceVariant }}>
          关注范围
        </Text>
        <ButtonGroup variant="connected" size="extraSmall">
          <ButtonGroupItem
            testID="following-restrict-all"
            label={RESTRICT_LABELS.all}
            selected={restrict() === "all"}
            onPress={() => handleSelectRestrict("all")}
          />
          <ButtonGroupItem
            testID="following-restrict-public"
            label={RESTRICT_LABELS.public}
            selected={restrict() === "public"}
            onPress={() => handleSelectRestrict("public")}
          />
          <ButtonGroupItem
            testID="following-restrict-private"
            label={RESTRICT_LABELS.private}
            selected={restrict() === "private"}
            onPress={() => handleSelectRestrict("private")}
          />
        </ButtonGroup>
      </View>

      <Divider />

      <View class="gap-[8px]">
        <Text class="text-[12px] font-bold" style={{ color: pal().onSurfaceVariant }}>
          筛选与展示
        </Text>
        {(
          [
            {
              id: "group",
              label: "按画师分组",
              desc: "聚合同一画师的近期投稿",
              value: groupByArtist,
            },
            {
              id: "unbookmarked",
              label: "仅看未收藏",
              desc: "隐藏已收藏作品，专注浏览新图",
              value: hideBookmarked,
            },
            {
              id: "hideAi",
              label: "隐藏 AI 作品",
              desc: "自动过滤标记为 AI 生成的投稿",
              value: hideAi,
            },
          ] as const
        ).map((item) => (
          <View
            class="rounded-[14px] px-[12px] py-[8px] flex-row items-center justify-between gap-[10px]"
            style={{ backgroundColor: pal().surfaceHigh }}
          >
            <View class="gap-[2px] flex-1">
              <Text class="text-[13px] font-bold" style={{ color: pal().onSurface }}>
                {item.label}
              </Text>
              <Text class="text-[11px]" style={{ color: pal().onSurfaceVariant }}>
                {item.desc}
              </Text>
            </View>
            <Switch
              checked={item.value()}
              icons={true}
              accessibilityLabel={item.label}
              onChange={(event) => item.value.set(event.checked)}
            />
          </View>
        ))}
      </View>

      <Divider />

      <View class="gap-[8px]">
        <Text class="text-[12px] font-bold" style={{ color: pal().onSurfaceVariant }}>
          快捷栏内容
        </Text>
        <View class="flex-row flex-wrap gap-[8px]">
          {QUICK_BAR_MODE_META.map((mode) => (
            <Chip
              variant="filter"
              accessibilityLabel={`快捷栏内容：${mode.label}`}
              label={mode.label}
              selected={quickBarMode() === mode.id}
              onPress={() => handleSelectQuickBarMode(mode.id)}
            />
          ))}
        </View>
      </View>
    </View>
  );

  const renderQuickBarSheetContent = () => (
    <View class="gap-[10px]">
      <View class="flex-row items-center justify-between">
        <Text class="text-[15px] font-extrabold" style={{ color: pal().onSurface }}>
          自定义快捷栏
        </Text>
        <IconButton
          accessibilityLabel="关闭快捷栏设置"
          variant="tonal"
          size={28}
          onPress={() => quickBarSheetOpen.set(false)}
        >
          <VenireGlyph name="close" size={14} color={() => pal().onSurface} />
        </IconButton>
      </View>
      <Divider />
      {QUICK_BAR_MODE_META.map((mode) => {
        const sel = quickBarMode() === mode.id;
        return (
          <View
            role="button"
            onPress={() => {
              handleSelectQuickBarMode(mode.id);
              quickBarSheetOpen.set(false);
            }}
            class="rounded-[14px] px-[12px] py-[10px] gap-[2px]"
            style={{
              backgroundColor: sel ? pal().primaryContainer : pal().surfaceHigh,
            }}
          >
            <Text
              class="text-[13px] font-bold"
              style={{ color: sel ? pal().onPrimaryContainer : pal().onSurface }}
            >
              {mode.label}
            </Text>
            <Text
              class="text-[11px]"
              style={{ color: sel ? pal().onPrimaryContainer : pal().onSurfaceVariant }}
            >
              {mode.description}
            </Text>
          </View>
        );
      })}
    </View>
  );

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
      containerColor="surface"
    >
      <View
        testID="ptilo-following-page"
        class="flex-1 relative"
        style={{ backgroundColor: pal().canvas }}
      >
        <Scroll class="flex-1">
          <View
            style={{
              paddingLeft: hPad(),
              paddingRight: hPad(),
              paddingTop: isCompact() ? 42 : 18,
              paddingBottom: isCompact()
                ? resolveMobileBottomPadding(props.safeAreaBottom, { fallback: 108 })
                : 88,
              gap: gap(),
            }}
          >
            {/* 1. Header Row */}
            <View class="flex-col gap-[8px]">
              <View class="flex-row items-center justify-between gap-[8px]">
                <View class="flex-row items-center gap-[8px] shrink">
                  {props.onBack ? (
                    <IconButton
                      accessibilityLabel="返回"
                      variant="tonal"
                      size={32}
                      onPress={props.onBack}
                    >
                      <VenireGlyph name="back" size={16} color={() => pal().onSurface} />
                    </IconButton>
                  ) : null}
                  <View
                    class="w-[30px] h-[30px] rounded-[10px] items-center justify-center shrink-0"
                    style={{ backgroundColor: pal().primary }}
                  >
                    <VenireGlyph name="layers" size={16} color={() => pal().onPrimary} />
                  </View>
                  <Text
                    class={
                      isCompact()
                        ? "text-[20px] leading-[24px] font-extrabold"
                        : "text-[22px] leading-[26px] font-extrabold"
                    }
                    style={{ color: pal().onSurface }}
                  >
                    关注动态
                  </Text>
                  {!isCompact() ? renderMediaLensPills() : null}
                </View>

                {!isCompact() ? (
                  renderHeaderActions()
                ) : (
                  <View class="flex-row items-center gap-[5px] shrink-0">
                    <Avatar name={headerAccountInitial()} size={30} tone="primary" shape="full" />
                    <IconButton
                      accessibilityLabel="关注设置"
                      variant="tonal"
                      size={30}
                      onPress={() => filterSheetOpen.set(true)}
                    >
                      <VenireGlyph name="settings" size={14} color={() => pal().onSurface} />
                    </IconButton>
                    {headerBadgeText() ? (
                      <Badge
                        inline={true}
                        label={headerBadgeText()}
                        containerColor="secondaryContainer"
                        contentColor="onSecondaryContainer"
                      />
                    ) : null}
                  </View>
                )}
              </View>

              {isCompact() ? (
                <View class="flex-row items-center justify-between gap-[6px]">
                  {renderMediaLensPills()}
                  {renderHeaderActions()}
                </View>
              ) : null}
            </View>

            {/* 2. Filter & Layout Switch Toolbar Row */}
            <View class="flex-row items-center justify-between" style={{ gap: isCompact() ? 6 : 8 }}>
              <View
                class="flex-row items-center flex-1 overflow-hidden"
                style={{ gap: isCompact() ? 6 : 8 }}
              >
                <Chip
                  testID="following-filter-button"
                  variant="filter"
                  accessibilityLabel={`打开筛选面板：${filterSummary()}`}
                  label={filterSummary()}
                  selected={hasActiveFilters()}
                  leadingIcon={
                    <VenireGlyph
                      name="sliders"
                      size={isCompact() ? 13 : 14}
                      color={() =>
                        hasActiveFilters() ? pal().onPrimaryContainer : pal().onSurface
                      }
                    />
                  }
                  trailingIcon={
                    <VenireGlyph
                      name="chevronDown"
                      size={12}
                      color={() =>
                        hasActiveFilters() ? pal().onPrimaryContainer : pal().onSurfaceVariant
                      }
                    />
                  }
                  onPress={() => filterSheetOpen.update((v) => !v)}
                />

                {quickBarMode() !== "none" ? (
                  <Scroll horizontal={true} class="flex-1">
                    <View class="flex-row items-center gap-[6px] pr-[6px]">
                      {quickBarMode() === "groupAndArtists" ||
                      quickBarMode() === "quickToggles" ? (
                        <Chip
                          testID="following-quick-group-btn"
                          variant="filter"
                          accessibilityLabel="切换按画师分组"
                          label="按画师分组"
                          selected={groupByArtist()}
                          leadingIcon={
                            <VenireGlyph
                              name="layers"
                              size={13}
                              color={() =>
                                groupByArtist()
                                  ? pal().onPrimaryContainer
                                  : pal().onSurfaceVariant
                              }
                            />
                          }
                          onPress={() => groupByArtist.update((v) => !v)}
                        />
                      ) : null}

                      {quickBarMode() === "quickToggles" ||
                      (!isCompact() && quickBarMode() === "groupAndArtists") ? (
                        <>
                          <Chip
                            testID="following-quick-hide-bookmarked-btn"
                            variant="filter"
                            accessibilityLabel="筛选仅看未收藏"
                            label="仅看未收藏"
                            selected={hideBookmarked()}
                            leadingIcon={
                              <VenireGlyph
                                name="bookmark"
                                size={13}
                                color={() =>
                                  hideBookmarked()
                                    ? pal().onPrimaryContainer
                                    : pal().onSurfaceVariant
                                }
                              />
                            }
                            onPress={() => hideBookmarked.update((v) => !v)}
                          />
                          <Chip
                            testID="following-quick-hide-ai-btn"
                            variant="filter"
                            accessibilityLabel="切换隐藏 AI 作品"
                            label="隐藏 AI"
                            selected={hideAi()}
                            leadingIcon={
                              <VenireGlyph
                                name="sparkle"
                                size={13}
                                color={() =>
                                  hideAi()
                                    ? pal().onPrimaryContainer
                                    : pal().onSurfaceVariant
                                }
                              />
                            }
                            onPress={() => hideAi.update((v) => !v)}
                          />
                        </>
                      ) : null}

                      {quickBarMode() === "restrictTabs"
                        ? (["all", "public", "private"] as const).map((r) => (
                            <Chip
                              variant="filter"
                              accessibilityLabel={`公开范围：${RESTRICT_LABELS[r]}`}
                              label={RESTRICT_LABELS[r]}
                              selected={restrict() === r}
                              onPress={() => handleSelectRestrict(r)}
                            />
                          ))
                        : null}

                      <IconButton
                        testID="following-quick-customize-btn"
                        accessibilityLabel="自定义快捷栏"
                        variant="tonal"
                        size={32}
                        onPress={() => quickBarSheetOpen.update((v) => !v)}
                      >
                        <VenireGlyph
                          name="sliders"
                          size={14}
                          color={() => pal().onSurfaceVariant}
                        />
                      </IconButton>
                    </View>
                  </Scroll>
                ) : null}
              </View>

              <View class="flex-row items-center gap-[6px] shrink-0">
                {!isCompact() ? (
                  <Button
                    testID="following-filter-sheet-btn"
                    variant="tonal"
                    size="extraSmall"
                    label="筛选"
                    leadingIcon={
                      <VenireGlyph name="sliders" size={14} color={() => pal().onSurface} />
                    }
                    onPress={() => filterSheetOpen.set(true)}
                  />
                ) : null}

                {isCompact() ? (
                  <IconButton
                    testID="following-sort-toggle"
                    accessibilityLabel={sortOrder() === "newest" ? "切换热度排序" : "切换最新排序"}
                    variant="tonal"
                    size={34}
                    onPress={() =>
                      sortOrder.update((s) => (s === "newest" ? "popular" : "newest"))
                    }
                  >
                    <VenireGlyph name="leaderboard" size={14} color={() => pal().onSurface} />
                  </IconButton>
                ) : (
                  <Button
                    testID="following-sort-toggle"
                    variant="tonal"
                    size="extraSmall"
                    label={sortOrder() === "newest" ? "排序" : "热度"}
                    leadingIcon={
                      <VenireGlyph name="leaderboard" size={14} color={() => pal().onSurface} />
                    }
                    onPress={() =>
                      sortOrder.update((s) => (s === "newest" ? "popular" : "newest"))
                    }
                  />
                )}

                {isCompact() ? (
                  <IconButton
                    testID="following-layout-mode-toggle"
                    accessibilityLabel={
                      layoutMode() === "masonry" ? "切换到信息流" : "切换到瀑布流"
                    }
                    variant="tonal"
                    size={34}
                    selected={layoutMode() === "stream"}
                    onPress={() =>
                      layoutMode.update((m) => (m === "masonry" ? "stream" : "masonry"))
                    }
                  >
                    <VenireGlyph
                      name={layoutMode() === "masonry" ? "layers" : "apps"}
                      size={15}
                      color={() => pal().onSecondaryContainer}
                    />
                  </IconButton>
                ) : (
                  <Button
                    testID="following-layout-mode-toggle"
                    variant="tonal"
                    size="extraSmall"
                    label={layoutMode() === "masonry" ? "信息流" : "瀑布流"}
                    leadingIcon={
                      <VenireGlyph
                        name={layoutMode() === "masonry" ? "layers" : "apps"}
                        size={15}
                        color={() => pal().onSecondaryContainer}
                      />
                    }
                    onPress={() =>
                      layoutMode.update((m) => (m === "masonry" ? "stream" : "masonry"))
                    }
                  />
                )}
              </View>
            </View>

            {/* 3. Recommended Artists Strip (Superellipse Bento cards) */}
            {recommended().length > 0 ? (
              <View class="gap-[10px]">
                <View class="flex-row items-center justify-between">
                  <View class="flex-row items-center gap-[8px]">
                    <View
                      class="w-[26px] h-[26px] rounded-full items-center justify-center"
                      style={{ backgroundColor: pal().primaryContainer }}
                    >
                      <VenireGlyph
                        name="person"
                        size={14}
                        color={() => pal().onPrimaryContainer}
                      />
                    </View>
                    <Text class="text-[15px] font-extrabold" style={{ color: pal().onSurface }}>
                      推荐画师
                    </Text>
                  </View>

                  <View class="flex-row items-center gap-[6px]">
                    <IconButton
                      accessibilityLabel={showRecommended() ? "收起推荐画师" : "展开推荐画师"}
                      variant="tonal"
                      size={28}
                      onPress={() => showRecommended.update((v) => !v)}
                    >
                      <VenireGlyph
                        name={showRecommended() ? "chevronUp" : "chevronDown"}
                        size={14}
                        color={() => pal().onSurfaceVariant}
                      />
                    </IconButton>
                    <Button
                      variant="tonal"
                      size="extraSmall"
                      label={`${recommended().length} 位 →`}
                      onPress={props.onOpenRecommendedArtists}
                    />
                  </View>
                </View>

                {showRecommended() ? (
                  <Scroll horizontal={true}>
                    <View class="flex-row gap-[10px] pr-[12px]">
                      {recommended().map((artist) => {
                        const p0 = artist.previews[0];
                        const p1 = artist.previews[1];
                        return (
                          <VenireSuperellipseSurface
                            radius={VENIRE_SHAPE_TOKENS.large}
                            fillColor={pal().surfaceContainer}
                            borderColor={pal().outlineHairline}
                            borderWidth={1}
                            class="p-[10px] gap-[8px] shrink-0"
                            style={{ width: isCompact() ? 196 : 272 }}
                          >
                            <View class="flex-row items-center justify-between gap-[6px]">
                              <View
                                role="button"
                                onPress={() => props.onOpenArtist?.(artist.id, artist.name)}
                                class="flex-row items-center gap-[6px] shrink overflow-hidden"
                              >
                                <ArtistAvatarCircle
                                  source={artist.avatarUrl}
                                  name={artist.name}
                                  size={isCompact() ? 26 : 30}
                                  tone="primary"
                                />
                                <Text
                                  class="text-[12px] font-extrabold truncate"
                                  style={{ color: pal().onSurface }}
                                >
                                  {artist.name}
                                </Text>
                              </View>

                              <Button
                                variant={artist.followed ? "tonal" : "filled"}
                                size={24}
                                label={artist.followed ? "已关注" : "+ 关注"}
                                onPress={() => props.onToggleFollowArtist?.(artist.id)}
                              />
                            </View>

                            <View class="flex-row gap-[6px]">
                              <VenireSuperellipseSurface
                                radius={VENIRE_SHAPE_TOKENS.medium}
                                fillColor={pal().surfaceHigh}
                                class="flex-1 overflow-hidden"
                                style={{ height: isCompact() ? 124 : 96 }}
                              >
                                {hasUsableImage(p0) ? (
                                  <Image
                                    src={p0}
                                    class="w-full h-full"
                                    style={{ objectFit: "cover" }}
                                  />
                                ) : null}
                              </VenireSuperellipseSurface>
                              <VenireSuperellipseSurface
                                radius={VENIRE_SHAPE_TOKENS.medium}
                                fillColor={pal().surfaceHighest}
                                class="overflow-hidden"
                                style={{
                                  width: isCompact() ? 64 : 82,
                                  height: isCompact() ? 124 : 96,
                                }}
                              >
                                {hasUsableImage(p1) ? (
                                  <Image
                                    src={p1}
                                    class="w-full h-full"
                                    style={{ objectFit: "cover" }}
                                  />
                                ) : null}
                              </VenireSuperellipseSurface>
                            </View>
                          </VenireSuperellipseSurface>
                        );
                      })}
                    </View>
                  </Scroll>
                ) : null}
              </View>
            ) : null}

            {/* 4. Top Horizontal Followed Artists Avatar Rail */}
            {activeArtists().length > 0 ? (
              <Scroll horizontal={true}>
                <View
                  testID="ptilo-following-user-rail"
                  class="flex-row items-center gap-[6px] pr-[12px]"
                >
                  <Chip
                    testID="following-rail-all"
                    variant="filter"
                    accessibilityLabel={`查看全部 ${activeArtists().length} 位关注画师`}
                    label={isCompact() ? "全部" : `全部 (${activeArtists().length})`}
                    selected={selectedArtistId() === null}
                    onPress={() => selectedArtistId.set(null)}
                  />

                  {activeArtists().map((artist) => {
                    const selected = selectedArtistId() === artist.id;
                    return (
                      <Chip
                        testID={`following-rail-artist-${artist.id}`}
                        variant="filter"
                        accessibilityLabel={`筛选画师：${artist.name}（${artist.count} 件作品）`}
                        label={`${artist.name} ${artist.count}`}
                        selected={selected}
                        leadingIcon={
                          <ArtistAvatarCircle
                            source={artist.avatarUrl}
                            name={artist.name}
                            size={20}
                            tone={selected ? "primary" : "secondary"}
                          />
                        }
                        onPress={() => selectedArtistId.set(selected ? null : artist.id)}
                      />
                    );
                  })}
                </View>
              </Scroll>
            ) : null}

            {/* 5. Main Feed Stream (loading / error / empty / grouped / buckets) */}
            {isLoading() && filteredItems().length === 0 ? (
              <View class="items-center justify-center py-[40px] gap-[10px]">
                <LoadingIndicator size={40} accessibilityLabel="正在加载关注动态" />
                <Text class="text-[12px]" style={{ color: pal().onSurfaceVariant }}>
                  正在同步关注动态…
                </Text>
              </View>
            ) : errorMessage() ? (
              <Card
                testID="following-error-state"
                variant="outlined"
                shape="extraLarge"
                containerColor="surfaceContainer"
              >
                <View class="p-[28px] items-center gap-[10px]">
                  <Text class="text-[16px] font-extrabold" style={{ color: pal().error }}>
                    加载关注动态失败
                  </Text>
                  <Text class="text-[12px] text-center" style={{ color: pal().onSurfaceVariant }}>
                    {errorMessage() ?? ""}
                  </Text>
                  <Button
                    testID="following-error-retry-btn"
                    variant="tonal"
                    size="small"
                    accessibilityLabel="重试加载关注动态"
                    label="重试"
                    onPress={() => triggerBackendFetch(restrict())}
                  />
                </View>
              </Card>
            ) : filteredItems().length === 0 ? (
              <Card
                testID="following-empty-state"
                variant="filled"
                shape="extraLarge"
                containerColor="surfaceContainer"
              >
                <View class="p-[28px] items-center gap-[10px]">
                  <View
                    class="w-[48px] h-[48px] rounded-[16px] items-center justify-center"
                    style={{ backgroundColor: pal().primaryContainer }}
                  >
                    <VenireGlyph
                      name="person"
                      size={22}
                      color={() => pal().onPrimaryContainer}
                    />
                  </View>
                  <Text class="text-[16px] font-extrabold" style={{ color: pal().onSurface }}>
                    {props.authenticated === false
                      ? "登录后查看关注动态"
                      : "暂无符合条件的关注动态"}
                  </Text>
                  <Text class="text-[12px] text-center" style={{ color: pal().onSurfaceVariant }}>
                    {props.authenticated === false
                      ? "登录 Pixiv 账号即可在时间线查看已关注画师的最新插画与小说投稿"
                      : "尝试切换筛选条件，或关注更多创作者以接收最新作品更新"}
                  </Text>
                  <View class="flex-row items-center" style={{ gap: 8 }}>
                    {hasActiveFilters() ? (
                      <Button
                        variant="tonal"
                        size="small"
                        accessibilityLabel="重置关注动态筛选条件"
                        label="重置筛选"
                        onPress={resetAllFilters}
                      />
                    ) : null}
                    <Button
                      variant={hasActiveFilters() ? "outlined" : "tonal"}
                      size="small"
                      accessibilityLabel="刷新关注动态"
                      label="刷新动态"
                      onPress={() => triggerBackendFetch(restrict())}
                    />
                  </View>
                </View>
              </Card>
            ) : groupByArtist() ? (
              <View class="gap-[12px]">
                {groupedByArtistEntries().map((group) => (
                  <VenireSuperellipseSurface
                    testID={`following-grouped-artist-${group.id}`}
                    radius={VENIRE_SHAPE_TOKENS.extraLarge}
                    fillColor={pal().surfaceContainer}
                    borderColor={pal().outlineHairline}
                    borderWidth={1}
                    class="p-[14px] gap-[12px]"
                  >
                    <View
                      role="button"
                      onPress={() => props.onOpenArtist?.(group.id, group.name)}
                      class="flex-row items-center justify-between gap-[10px]"
                    >
                      <View class="flex-row items-center gap-[10px]">
                        <ArtistAvatarCircle
                          source={props.artistAvatars?.[group.id]}
                          name={group.name}
                          size={36}
                          tone="primary"
                        />
                        <View class="gap-[2px]">
                          <Text
                            class="text-[14px] font-extrabold"
                            style={{ color: pal().onSurface }}
                          >
                            {group.name}
                          </Text>
                          <Text class="text-[11px]" style={{ color: pal().onSurfaceVariant }}>
                            {`${group.works.length} 件最新投稿 · 点击进入画师工作空间`}
                          </Text>
                        </View>
                      </View>
                      <VenireGlyph
                        name="chevronRight"
                        size={16}
                        color={() => pal().onSurfaceVariant}
                      />
                    </View>

                    <Divider />

                    <Scroll horizontal={true}>
                      <View class="flex-row gap-[10px]">
                        {group.works.map((art) => (
                          <FollowingArtworkCard
                            artwork={art}
                            bookmarked={bookmarkedSet().has(art.id)}
                            cardWidth={154}
                            cardHeight={184}
                            isDark={isDark()}
                            onOpenDetail={() => props.onOpenDetail?.(art)}
                            onToggleBookmark={() => props.onToggleBookmark?.(art.id)}
                            onOpenArtist={() => props.onOpenArtist?.(group.id, group.name)}
                          />
                        ))}
                      </View>
                    </Scroll>
                  </VenireSuperellipseSurface>
                ))}
              </View>
            ) : (
              <View class="gap-[18px]">
                {timeBuckets().map((bucket) => (
                  <View testID={`following-time-bucket-${bucket.key}`} class="gap-[10px]">
                    <View class="flex-row items-center justify-between">
                      <View class="flex-row items-center gap-[8px]">
                        <View
                          class="w-[4px] h-[16px] rounded-full"
                          style={{ backgroundColor: pal().primary }}
                        />
                        <Text
                          class="text-[15px] font-extrabold"
                          style={{ color: pal().onSurface }}
                        >
                          {bucket.label}
                        </Text>
                        <Badge
                          inline={true}
                          count={bucket.items.length}
                          containerColor="surfaceContainerHigh"
                          contentColor="onSurfaceVariant"
                        />
                      </View>
                      <Text class="text-[11px]" style={{ color: pal().onSurfaceVariant }}>
                        {layoutMode() === "stream" ? "社交信息流" : "瀑布流"}
                      </Text>
                    </View>

                    {layoutMode() === "stream" ? (
                      <View class="flex-row flex-wrap" style={{ gap: gap() }}>
                        {bucket.items.map((art) => {
                          const streamCardW = isCompact()
                            ? width() - hPad() * 2
                            : Math.floor((width() - hPad() * 2 - gap()) / 2);
                          const isBm = bookmarkedSet().has(art.id);
                          return (
                            <View style={{ width: streamCardW }}>
                              <FollowingStreamBentoCard
                                artwork={art}
                                bookmarked={isBm}
                                bucketLabel={bucket.label}
                                isDark={isDark()}
                                artistAvatar={props.artistAvatars?.[artistKeyOf(art)]}
                                onOpenDetail={() => props.onOpenDetail?.(art)}
                                onToggleBookmark={() => props.onToggleBookmark?.(art.id)}
                                onOpenArtist={() =>
                                  props.onOpenArtist?.(artistKeyOf(art), art.artistName)
                                }
                              />
                            </View>
                          );
                        })}
                      </View>
                    ) : (
                      <View class="flex-row flex-wrap" style={{ gap: gap() }}>
                        {bucket.items.map((art, idx) => (
                          <FollowingArtworkCard
                            artwork={art}
                            bookmarked={bookmarkedSet().has(art.id)}
                            cardWidth={cardWidth()}
                            cardHeight={cardHeight() + (idx % 3 === 1 ? 26 : 0)}
                            isDark={isDark()}
                            onOpenDetail={() => props.onOpenDetail?.(art)}
                            onToggleBookmark={() => props.onToggleBookmark?.(art.id)}
                            onOpenArtist={() =>
                              props.onOpenArtist?.(artistKeyOf(art), art.artistName)
                            }
                          />
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* 6. Load More Pill Button */}
            {filteredItems().length > 0 && !errorMessage() ? (
              <View class="items-center pt-[8px]">
                <Button
                  testID="following-load-more-btn"
                  variant="tonal"
                  size="small"
                  loading={isLoading()}
                  label={isLoading() ? "加载中…" : "加载更多插画"}
                  onPress={props.onLoadMore}
                />
              </View>
            ) : null}
          </View>
        </Scroll>

        {/* Advanced Filter Sheet (BottomSheet on compact mobile, Dialog on desktop) */}
        {isCompact() ? (
          <BottomSheet
            testID="following-filter-sheet"
            open={filterSheetOpen()}
            modal={true}
            showHandle={true}
            accessibilityLabel="筛选关注动态"
            onDismiss={() => filterSheetOpen.set(false)}
          >
            <View class="p-[16px] pb-[24px]">{renderFilterSheetContent()}</View>
          </BottomSheet>
        ) : (
          <Dialog
            testID="following-filter-sheet"
            variant="basic"
            open={filterSheetOpen()}
            accessibilityLabel="筛选关注动态"
            closeOnBackdrop={true}
            onDismiss={() => filterSheetOpen.set(false)}
          >
            {renderFilterSheetContent()}
          </Dialog>
        )}

        {/* Quick Bar Customizer Sheet */}
        {isCompact() ? (
          <BottomSheet
            open={quickBarSheetOpen()}
            modal={true}
            showHandle={true}
            accessibilityLabel="自定义快捷栏"
            onDismiss={() => quickBarSheetOpen.set(false)}
          >
            <View class="p-[16px] pb-[24px]">{renderQuickBarSheetContent()}</View>
          </BottomSheet>
        ) : (
          <Dialog
            variant="basic"
            open={quickBarSheetOpen()}
            accessibilityLabel="自定义快捷栏"
            closeOnBackdrop={true}
            onDismiss={() => quickBarSheetOpen.set(false)}
          >
            {renderQuickBarSheetContent()}
          </Dialog>
        )}
      </View>
    </VenireExpressiveThemeProvider>
  );
}
