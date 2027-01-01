/**
 * Shared types, constants, theme palette hook, and pure domain helpers for `PtiloFollowingPage`.
 *
 * Extracted from `PtiloFollowingPage.tsx` (R65) to stay well under the 600-line per-file target
 * while preserving 100% identical external exports and runtime behavior.
 */

import type { ImageAsset } from "nsh";
import {
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  buildTimelineSections,
  evaluateTimelineQuery,
  mapLiveArtworkToTimelineQueryItem,
  type TimelineQueryResult,
} from "../src/ptiloTimelineClient";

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
  readonly accountId?: () => number;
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
  readonly onOpenDetail?: (artwork: LivePtiloArtwork, page?: number) => void;
  readonly onOpenReader?: (artwork: LivePtiloArtwork, page?: number) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark?: (artworkId: string) => void;
  readonly onToggleFollowArtist?: (artistId: string) => void;
  readonly onOpenQuickReview?: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenSettings?: () => void;
  readonly topBarBubble?: () => import("nsh").JSX.Element | null;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onRefresh?: (restrict: PtiloFollowingRestrict) => void;
  readonly onLoadMore?: () => void;
  readonly onOpenRecommendedArtists?: () => void;
  readonly onBack?: () => void;
}

// ---------------------------------------------------------------------------
// Constants & Theme Overrides
// ---------------------------------------------------------------------------

export const K_FOLLOWING_QUICK_BAR_MODE_KEY = "ptilo.following.quick_bar_mode";

export async function persistFollowingQuickBarMode(
  sharedStore: Pick<FreyaSharedStore, "setSettingValue"> | undefined,
  mode: PtiloFollowingQuickBarMode,
  onError?: (message: string | null) => void,
): Promise<boolean> {
  onError?.(null);
  if (!sharedStore) return true;
  try {
    await sharedStore.setSettingValue(K_FOLLOWING_QUICK_BAR_MODE_KEY, mode);
    return true;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err || tr("following.unknown_error"));
    const msg = tr("following.quick_bar_save_failed", { detail });
    console.warn("[PtiloFollowingPage]", msg);
    onError?.(msg);
    return false;
  }
}

export interface FollowingPalette {
  readonly canvas: string;
  readonly surfaceLow: string;
  readonly surfaceContainer: string;
  readonly surfaceHigh: string;
  readonly surfaceHighest: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly outlineHairline: string;
  readonly error: string;
}

export function useFollowingPalette(): () => FollowingPalette {
  const theme = useVenireExpressiveTheme();
  return () => {
    const c = theme().colors;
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
    };
  };
}

export const QUICK_BAR_MODE_META: ReadonlyArray<{
  readonly id: PtiloFollowingQuickBarMode;
  readonly label: string;
  readonly description: string;
}> = [
  { id: "groupAndArtists", get label() { return tr("following.quick_bar_group_artists"); }, get description() { return tr("following.quick_bar_group_artists_desc"); } },
  { id: "artistsOnly", get label() { return tr("following.quick_bar_artists_only"); }, get description() { return tr("following.quick_bar_artists_only_desc"); } },
  { id: "restrictTabs", get label() { return tr("following.quick_bar_restrict_tabs"); }, get description() { return tr("following.quick_bar_restrict_tabs_desc"); } },
  { id: "quickToggles", get label() { return tr("following.quick_bar_quick_toggles"); }, get description() { return tr("following.quick_bar_quick_toggles_desc"); } },
  { id: "none", get label() { return tr("following.quick_bar_none"); }, get description() { return tr("following.quick_bar_none_desc"); } },
];

export const RESTRICT_LABELS: Readonly<Record<PtiloFollowingRestrict, string>> = {
  get all() { return tr("common.all"); },
  get public() { return tr("following.restrict_public"); },
  get private() { return tr("following.restrict_private"); },
};

export const DATA_STATUS_META: Readonly<
  Record<
    PtiloFollowingDataStatus,
    {
      readonly label: string;
      readonly container:
        | "primaryContainer"
        | "secondaryContainer"
        | "tertiaryContainer"
        | "surfaceContainerHigh"
        | "error";
      readonly content:
        | "onPrimaryContainer"
        | "onSecondaryContainer"
        | "onTertiaryContainer"
        | "onSurfaceVariant"
        | "onError";
    }
  >
> = {
  live: { get label() { return tr("following.status_live"); }, container: "primaryContainer", content: "onPrimaryContainer" },
  preset: { get label() { return tr("following.status_preset"); }, container: "secondaryContainer", content: "onSecondaryContainer" },
  walkthrough: { get label() { return tr("following.status_walkthrough"); }, container: "tertiaryContainer", content: "onTertiaryContainer" },
  loading: { get label() { return tr("following.status_loading"); }, container: "surfaceContainerHigh", content: "onSurfaceVariant" },
  empty: { get label() { return tr("following.status_empty_content"); }, container: "surfaceContainerHigh", content: "onSurfaceVariant" },
  error: { get label() { return tr("following.status_error"); }, container: "error", content: "onError" },
};

export function artistKeyOf(art: LivePtiloArtwork): string {
  return art.authorId > 0 ? String(art.authorId) : art.artistName || "unknown";
}

export function isNovelArtwork(art: LivePtiloArtwork): boolean {
  const tags = art.tags ?? [];
  return (
    art.sourceLabel.toLowerCase().includes("novel") ||
    tags.some((t) => t.name === "小说" || t.name.toLowerCase() === "novel")
  );
}

export function hasUsableImage(
  src: string | ImageAsset | undefined | null,
): src is string | ImageAsset {
  if (!src) return false;
  if (typeof src === "string") return src.trim().length > 0;
  return true;
}

/**
 * Extract active artists sorted descending by work count via Rust Core `venire_timeline_core` (`NSH-49`).
 */
export function extractFollowingActiveArtists(
  items: readonly LivePtiloArtwork[],
  avatarMap?: Readonly<Record<string, string | ImageAsset>>,
  result?: TimelineQueryResult,
): PtiloFollowingArtistSummary[] {
  if (items.length === 0) return [];
  const fallbackAvatars = new Map<string, string | ImageAsset>();
  for (const art of items) {
    const id = artistKeyOf(art);
    if (id && !fallbackAvatars.has(id)) {
      fallbackAvatars.set(id, avatarMap?.[id] ?? avatarMap?.[art.artistName] ?? art.cover);
    }
  }
  const res = result ?? evaluateTimelineQuery({
    items: items.map((art) => mapLiveArtworkToTimelineQueryItem(art, isNovelArtwork(art))),
    sort: "preserveOrder",
  });
  return res.activeArtists.map((a) => ({
    id: a.artistKey,
    name: a.label || tr("following.unknown_artist"),
    avatarUrl: fallbackAvatars.get(a.artistKey) ?? a.avatarUrl ?? undefined,
    count: a.count,
  }));
}

/**
 * Group artworks into chronological timeline buckets (`今天` / `昨天` / `本周` / `更早`)
 * via Rust Core `venire_timeline_core` (`SmartRelative`), preserving legacy bucket keys.
 */
export function groupArtworksByTimeBucket(
  items: readonly LivePtiloArtwork[],
  nowIso?: string,
  result?: TimelineQueryResult,
): ReadonlyArray<{
  readonly key: string;
  readonly label: string;
  readonly items: readonly LivePtiloArtwork[];
}> {
  if (items.length === 0) return [];
  const anchor = (nowIso || new Date().toISOString()).slice(0, 10);
  const nowMs = Date.parse(`${anchor}T12:00:00Z`);
  const byId = new Map(items.map((art) => [art.id, art]));
  const sections = result?.sections ?? buildTimelineSections(
    items.map((art) => mapLiveArtworkToTimelineQueryItem(art, isNovelArtwork(art))),
    { enabled: true, granularity: "smartRelative", intraSort: "preserveOrder" },
    Number.isFinite(nowMs) ? nowMs : Date.now(),
    0,
  );

  const buckets: Record<"today" | "yesterday" | "thisWeek" | "earlier", LivePtiloArtwork[]> = {
    today: [],
    yesterday: [],
    thisWeek: [],
    earlier: [],
  };

  if (sections.length > 0) {
    for (const sec of sections) {
      const targetKey: "today" | "yesterday" | "thisWeek" | "earlier" =
        sec.bucketKey === "rel:today"
          ? "today"
          : sec.bucketKey === "rel:yesterday"
            ? "yesterday"
            : sec.bucketKey === "rel:this_week"
              ? "thisWeek"
              : "earlier";
      for (const id of sec.itemIds) {
        const art = byId.get(id);
        if (art) buckets[targetKey].push(art);
      }
    }
  } else {
    const fallbackNow = Date.parse(anchor);
    for (const art of items) {
      const dateStr = (art.createDate || "").slice(0, 10);
      const parsed = dateStr ? Date.parse(dateStr) : Number.NaN;
      if (!Number.isFinite(parsed) || !Number.isFinite(fallbackNow)) {
        buckets.earlier.push(art);
        continue;
      }
      const diffDays = Math.floor((fallbackNow - parsed) / 86_400_000);
      if (diffDays <= 0) buckets.today.push(art);
      else if (diffDays === 1) buckets.yesterday.push(art);
      else if (diffDays <= 7) buckets.thisWeek.push(art);
      else buckets.earlier.push(art);
    }
  }

  const labels: Record<"today" | "yesterday" | "thisWeek" | "earlier", string> = {
    today: tr("following.bucket_today"),
    yesterday: tr("following.bucket_yesterday"),
    thisWeek: tr("following.bucket_this_week"),
    earlier: tr("following.bucket_earlier"),
  };
  return (["today", "yesterday", "thisWeek", "earlier"] as const)
    .map((key) => ({ key, label: labels[key], items: buckets[key] }))
    .filter((b) => b.items.length > 0);
}
