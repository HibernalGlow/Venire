/**
 * Shared TypeScript contracts and raw RPC payload types for `searchBackend.ts`.
 * Pure type definitions with zero runtime side effects.
 */

import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
import type {
  SearchErrorKind,
  SearchErrorPresentation,
} from "./searchErrorHelpers";

export type { SearchErrorKind, SearchErrorPresentation };

export interface SmartSearchRoute {
  readonly kind: string;
  readonly id: string;
}

export type SearchHeaderMode = "search" | "local";
export type SearchMediaPill = "all" | "illust" | "manga" | "ugoira" | "novel";
export type SearchCategoryTab = "works" | "artist" | "novel";
export type SearchInputMode = "智能" | "精确" | "画师" | "ID";
export type GroupMode = "grouped" | "timeline";
export type SearchSource = "Pixiv" | "Danbooru" | "Gelbooru" | "Yande.re" | "Konachan";

export interface PresetItem {
  readonly id: string;
  readonly label: string;
  readonly query: string;
  readonly count: string;
  readonly providerId?: string;
  readonly updatedAt?: number;
  readonly unreadCount?: number;
}

export interface PresetGroup {
  readonly category: string;
  readonly icon: "role" | "design" | "hash";
  readonly items: readonly PresetItem[];
}

export interface HistoryItem {
  readonly label: string;
  readonly pinned?: boolean;
  readonly updatedAt?: number;
}

export interface HistoryGroup {
  readonly category: string;
  readonly icon: "role" | "tag";
  readonly items: readonly HistoryItem[];
}

export interface SearchArtistResult {
  readonly id: number;
  readonly name: string;
  readonly account: string;
  readonly avatarUrl: string;
  readonly isFollowed: boolean;
}

export interface SearchNovelResult {
  readonly id: number;
  readonly title: string;
  readonly authorName: string;
  readonly caption: string;
  readonly totalBookmarks: number;
  readonly totalViews: number;
  readonly textLength: number;
  readonly tags: readonly string[];
}

export interface SearchFilterState {
  readonly sortLabel: string;
  readonly usersTier: string;
  readonly minBookmarks: string;
  readonly aiMode: "all" | "hide";
  readonly r18Mode: "all" | "hide";
}

export interface SearchWorksResult {
  readonly items: PtiloOverlayArtworkData[];
  readonly totalCount?: number;
  readonly nextOffset: number | null;
  readonly nextPage: number | null;
  readonly nextCursor?: string | null;
  readonly hasMore: boolean;
  readonly sourceMethod: string;
  readonly smartRoute?: { kind: string; id: string } | null;
  readonly note?: string;
}

export type LocalRankingSortKey = "bookmarks" | "views" | "rate" | "date" | "date_asc" | "formula";
export type LocalRankingTimeRangeKey = "all" | "24h" | "7d" | "1m" | "6m" | "1y";

export interface LocalRankingConfigEnvelope {
  readonly config: import("../../packages/venire-ui/src/components/local_ranking").PtiloLocalRankingConfig;
  readonly rawJsonExtra: Readonly<Record<string, unknown>>;
}

export interface LocalRankingRunStatusSnapshot {
  readonly presetId: string;
  readonly status: string;
  readonly pages: number;
  readonly newWorks: number;
  readonly updatedWorks: number;
  readonly retryAt?: number | null;
  readonly updatedAt?: number | null;
  readonly reason?: string | null;
  readonly error?: string | null;
}

export interface LocalRankingRevisionItem {
  readonly id?: string;
  readonly createdAt?: number;
  readonly archivedAt?: number | null;
}

export interface SearchArtistsResult {
  readonly items: SearchArtistResult[];
  readonly nextOffset: number | null;
  readonly nextCursor?: string | null;
  readonly hasMore: boolean;
  readonly unsupported?: boolean;
  readonly reason?: string;
}

export interface SearchNovelsResult {
  readonly items: SearchNovelResult[];
  readonly nextOffset: number | null;
  readonly nextCursor?: string | null;
  readonly hasMore: boolean;
  readonly unsupported?: boolean;
  readonly reason?: string;
}

export interface HistoryMutationResult {
  readonly ok: boolean;
  readonly error?: string;
}

export interface PresetsLoadResult {
  readonly groups: PresetGroup[];
  readonly lastLocalRankingPresetId: string | null;
  readonly error?: string;
}

export interface HistoryLoadResult {
  readonly groups: HistoryGroup[];
  readonly error?: string;
}

export type SearchRequestChannel =
  | "works"
  | "artists"
  | "novels"
  | "local_ranking"
  | "history"
  | "presets";

export interface SearchRequestGuard {
  /** Issues a new monotonically increasing sequence token for the latest request. */
  readonly next: () => number;
  /** Returns true only when `seq` is still the most recently issued token. */
  readonly isLatest: (seq: number) => boolean;
  /** Invalidates all currently in-flight tokens without issuing a usable request. */
  readonly invalidate: () => number;
  /** Returns the current sequence counter. */
  readonly current: () => number;
}

export interface LatestTaskOutcome<T> {
  readonly stale: boolean;
  readonly seq: number;
  readonly value?: T;
}

export interface RawIllustSummary {
  id?: number | string;
  title?: string;
  authorId?: number | string;
  authorFollowed?: boolean | null;
  authorName?: string;
  width?: number;
  height?: number;
  pageCount?: number;
  totalBookmarks?: number;
  totalViews?: number;
  isAi?: boolean;
  isR18?: boolean;
  tags?: string[];
  tagDetails?: { name?: string; translatedName?: string | null }[];
  previewUrl?: string;
  pageUrls?: string[];
  pagePreviewUrls?: string[];
  seriesId?: number | null;
  seriesTitle?: string | null;
  type?: string;
}

export interface RawBooruPost {
  id?: string | number;
  nativeId?: string | number;
  title?: string;
  author?: string;
  authorName?: string;
  artist?: string;
  originalUrl?: string;
  previewUrl?: string;
  sampleUrl?: string;
  fileUrl?: string;
  width?: number;
  height?: number;
  score?: number;
  totalBookmarks?: number;
  tags?: string[];
  rating?: string;
  isR18?: boolean;
}

export interface AutocompleteTagItem {
  readonly name: string;
  readonly translatedName?: string | null;
}

export interface TagListLoadResult {
  readonly items: AutocompleteTagItem[];
  readonly error?: string;
}

export interface PresetMutationResult {
  readonly ok: boolean;
  readonly error?: string;
}

export interface SaveSearchPresetInput {
  readonly id?: string;
  readonly name: string;
  readonly query: string;
  readonly providerId?: string;
  readonly [key: string]: unknown;
}
