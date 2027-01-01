/**
 * Shared types, constants, palette mapping, and formatting helpers for `PtiloRecommendPage`.
 */

import type { ImageAsset } from "nsh";
import {
  AUTO_AWESOME,
  BOOKMARK,
  FAVORITE,
  REFRESH,
  SEARCH,
} from "nsh-m3/icons/rounded";
import type {
  MasonryAnchorTracker,
  PtiloCardAspectMode,
  PtiloCardInfoStyle,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import type {
  VenirePalettePreset,
  VenireResolvedColors,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import type { LivePtiloArtwork, LiveTrendingTag } from "../src/ptiloBackend";
import { resolveRecommendFeedState, type RecommendFeedStatus } from "./recommendFeedState";

export { resolveRecommendFeedState, type RecommendFeedStatus };

export type RecommendMediaLens = "all" | "illust" | "novel";

/** Minimum interval (ms) between consecutive Recommend refresh triggers. */
export const RECOMMEND_REFRESH_THROTTLE_MS = 800;
/** Minimum cooldown (ms) between consecutive error-retry triggers. */
export const RECOMMEND_RETRY_COOLDOWN_MS = 1500;

export interface PtiloRecommendBatchInfo {
  readonly id: string;
  readonly label: string;
  readonly createdAt: string;
  readonly count: number;
  readonly pageCount: number;
  readonly complete: boolean;
  readonly source: string;
  readonly previews: readonly (string | ImageAsset)[];
}

export interface PtiloRecommendPageProps {
  /** A source can supply its own scroll container, navigation and paging. */
  readonly embeddedFeed?: boolean;
  readonly anchorTracker?: MasonryAnchorTracker;
  readonly feedLayout?: ReturnType<typeof import("./PtiloRecommendPage").createRecommendLayout>;
  readonly prepareArtwork?: (art: LivePtiloArtwork) => () => LivePtiloArtwork;
  readonly getItemWeight?: (art: LivePtiloArtwork, index: number) => number;
  readonly artworkTestID?: (art: LivePtiloArtwork) => string;
  readonly onArtworkSearch?: (art: LivePtiloArtwork, term: string) => void;
  /** Shared `~/.freya/` store (single source of truth). */
  readonly store?: FreyaSharedStore;
  /** Controlled viewport width (static or reactive getter) for responsive desktop/mobile parity. */
  readonly viewportWidth?: number | (() => number);
  /** Optional native bottom safe-area inset (px or reactive getter) for mobile dock clearance. */
  readonly safeAreaBottom?: number | (() => number);
  /** Optional reactive live works signal from shell `App.tsx`. */
  readonly liveWorks?: () => readonly LivePtiloArtwork[];
  /** Optional reactive live loading signal from shell `appBackendController`. */
  readonly liveLoading?: () => boolean;
  /** Optional reactive live error signal from shell `appBackendController`. */
  readonly liveError?: () => string | null;
  /** Optional reactive live ranking items signal from shell `App.tsx`. */
  readonly liveRankingItems?: () => readonly LivePtiloArtwork[];
  /** Optional reactive live trending tags signal from shell `App.tsx`. */
  readonly liveTrendingTags?: () => readonly LiveTrendingTag[];
  /** Optional reactive bookmarked IDs signal from shell `App.tsx`. */
  readonly liveBookmarkedIds?: () => readonly string[];
  /** Optional external bookmark toggle handler (reuses shell backend action). */
  readonly onToggleBookmark?: (artworkId: string) => void;
  /** Explicit theme override (defaults to `store.isDark()` or `true`). */
  readonly isDark?: () => boolean;
  /** Optional dynamic theme overrides (defaults to `store.resolveThemeSeedConfig()` or `system`). */
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  /** Optional pre-seeded ranking items for the top "今日排行榜" strip. */
  readonly rankingItems?: readonly LivePtiloArtwork[];
  /** Optional pre-seeded recommendation works for deterministic harnesses/tests. */
  readonly initialWorks?: readonly LivePtiloArtwork[];
  /** Optional pre-seeded trending tags for deterministic harnesses/tests. */
  readonly initialTrendingTags?: readonly LiveTrendingTag[];
  /** Optional pre-seeded recommendation batch history cards. */
  readonly initialBatches?: readonly PtiloRecommendBatchInfo[];
  /** Optional fallback covers passed to `ptiloBackend.fetchFeed`. */
  readonly fallbackCovers?: readonly (string | ImageAsset)[];
  /** Optional account ID for `recommendation_history.feed`. */
  readonly accountId?: number;
  /** Show compact embedded chrome (true by default for standalone page). */
  readonly showHeader?: boolean;
  /** Navigation & action callbacks. */
  readonly onOpenDetail?: (artwork: LivePtiloArtwork, page?: number) => void;
  readonly onOpenReader?: (artwork: LivePtiloArtwork, page?: number) => void | Promise<void>;
  readonly showHoverReaderButton?: boolean | ((artwork: LivePtiloArtwork) => boolean);
  readonly onOpenArtist?: (authorId: number, artistName: string) => void;
  readonly onOpenTagSearch?: (tag: string) => void;
  readonly onOpenRanking?: () => void;
  readonly onOpenQuickReview?: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenSettings?: () => void;
  readonly topBarBubble?: () => import("nsh").JSX.Element | null;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onOpenR18?: () => void;
  readonly onLoadMore?: () => Promise<readonly LivePtiloArtwork[] | void> | void;
  readonly onRefresh?: () => Promise<readonly LivePtiloArtwork[] | void> | void;
  readonly testID?: string;
}

export interface SagePalette {
  readonly bg: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly outlineVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondary: string;
  readonly onSecondary: string;
  readonly tertiary: string;
  readonly onTertiary: string;
  readonly text: string;
  readonly textMuted: string;
  readonly heartCoral: string;
  readonly badgeDarkBg: string;
  readonly scrim: string;
  readonly overlayText: string;
  readonly overlayTextMuted: string;
}

/** Converts a `#RGB` / `#RRGGBB` theme color into an `rgba(r, g, b, alpha)` string. */
export function toRgba(hexColor: string, alpha: number): string {
  const hex = hexColor.replace("#", "").trim();
  const normalized =
    hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6);
  const n = Number.parseInt(normalized, 16);
  const clamped = Math.max(0, Math.min(1, alpha));
  if (Number.isNaN(n)) return `rgba(0, 0, 0, ${clamped})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${clamped})`;
}

export function mapThemeColorsToPalette(
  colors: VenireResolvedColors,
  dark: boolean,
): SagePalette {
  const overlayText = dark ? colors.onSurface : colors.inverseOnSurface;
  return {
    bg: colors.surface,
    surfaceContainerLow: colors.surfaceContainerLow,
    surfaceContainer: colors.surfaceContainer,
    surfaceContainerHigh: colors.surfaceContainerHigh,
    surfaceContainerHighest: colors.surfaceContainerHighest,
    outlineVariant: colors.outlineVariant,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    secondary: colors.secondary,
    onSecondary: colors.onSecondary,
    tertiary: colors.tertiary,
    onTertiary: colors.onTertiary,
    text: colors.onSurface,
    textMuted: colors.onSurfaceVariant,
    heartCoral: colors.error,
    badgeDarkBg: colors.surfaceContainerHigh,
    scrim: colors.scrim,
    overlayText,
    overlayTextMuted: toRgba(overlayText, 0.84),
  };
}

/** Typed `nsh-m3/icons/rounded` URI constants rendered via `nsh-m3` `<Icon />`. */
export const M3_ICONS = {
  sparkle: AUTO_AWESOME,
  tag: BOOKMARK,
  refresh: REFRESH,
  search: SEARCH,
  heart: FAVORITE,
} as const;

export function formatCompactCount(count: number): string {
  if (count >= 10000) return `${(count / 10000).toFixed(1)}w`;
  if (count >= 1000) {
    const k = count / 1000;
    return Number.isInteger(k) || Math.abs(k - Math.round(k)) < 0.05
      ? `${Math.round(k)}k`
      : `${k.toFixed(1)}k`;
  }
  return String(count);
}

/** Empty fallback list (SVG data URIs removed; missing covers render themed `<View>` surfaces). */
export const DEFAULT_FALLBACK_COVERS: readonly string[] = [];

export function resolveTagSeedColor(family: string, palette: SagePalette): string {
  switch (family) {
    case "green":
      return palette.primary;
    case "blue":
      return palette.secondary;
    case "red":
      return palette.heartCoral;
    case "yellow":
      return palette.tertiary;
    default:
      return palette.primary;
  }
}

export const INFO_STYLE_LABELS: Readonly<Record<PtiloCardInfoStyle, string>> = {
  get overlay() { return tr("recommend.info_overlay"); },
  get classic() { return tr("recommend.info_classic"); },
  get below() { return tr("recommend.info_below"); },
  get pure() { return tr("recommend.info_minimal"); },
  get minimal() { return tr("recommend.info_minimal"); },
};

export const ASPECT_MODE_LABELS: Readonly<Record<PtiloCardAspectMode, string>> = {
  get masonry() { return tr("recommend.aspect_masonry"); },
  get square() { return tr("recommend.aspect_square"); },
  get portrait() { return tr("recommend.aspect_portrait"); },
  get landscape() { return tr("recommend.aspect_landscape"); },
};

export const LENS_LABELS: Readonly<Record<RecommendMediaLens, string>> = {
  get all() { return tr("common.all"); },
  get illust() { return tr("recommend.lens_illust_manga"); },
  get novel() { return tr("recommend.lens_novel"); },
};

