/**
 * Shared types, constants, and pure helpers extracted from `PtiloLibraryPage.tsx`
 * ([V29-R72-HEL-SPLIT-LIBRARY-999]) to keep `PtiloLibraryPage.tsx` well below
 * the 1,000-line ceiling (`<= 680` lines) while preserving all public exports.
 */

import type { ImageAsset } from "nsh";
import {
  APPS,
  AUTO_AWESOME,
  LEADERBOARD,
  PERSON,
  SEARCH,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import type { VenirePalettePreset } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  matchesHistoryTime,
  SECTION_META,
  SORT_ORDER,
} from "./ptilo_library_page_fixtures";

// ---------------------------------------------------------------------------
// Shared Contracts (structurally compatible with freyaSharedStore / ptiloBackend)
// ---------------------------------------------------------------------------

/** Structurally compatible with `LibrarySharedStoreLike` (`../src/freyaSharedStore`). */
export interface LibrarySharedStoreLike {
  isDark(): boolean;
  cardCornerRadiusDp(): number;
  cardGridSpacingDp(): number;
  cardMinWidthDp?: () => number;
  cardDensityOffset?: () => number;
  resolveTopBarConfigForPage?: (
    page: string,
  ) => import("../../packages/site-shell/src/shell/ptilo_top_bar_config").PtiloTopBarZoneConfig | null | undefined;
  resolveThemeSeedConfig?: () => {
    readonly preset: string;
    readonly customSeedColor: string | null;
    readonly amoledBlack: boolean;
  };
}

/** Structurally compatible with `LibraryArtworkItem` (`../src/ptiloBackend`). */
export interface LibraryArtworkItem {
  readonly id: string;
  readonly illustId: number;
  readonly authorId: number;
  readonly title: string;
  readonly artistName: string;
  readonly artistRelation?: "followed" | "neutral" | "muted" | string;
  readonly bookmarkCount: number;
  readonly cover: string | ImageAsset;
  readonly previewUrl: string;
  readonly pageUrls: readonly string[];
  readonly pagePreviewUrls: readonly string[];
  readonly pageCount?: number;
  readonly hasSeries?: boolean;
  readonly isR18?: boolean;
  readonly isAi?: boolean;
  readonly tags?: readonly { readonly name: string; readonly kind?: string }[];
  readonly width: number;
  readonly height: number;
  readonly totalViews: number;
  readonly createDate: string;
  readonly seriesTitle?: string;
  readonly sourceLabel: string;
  readonly isBookmarked: boolean;
  readonly authorFollowed: boolean;
}

// ---------------------------------------------------------------------------
// Public Types & Props
// ---------------------------------------------------------------------------

export type LibrarySectionId =
  | "bookmarks"
  | "curation"
  | "keep"
  | "history"
  | "cache";

export type LibraryLoadState = "idle" | "loading" | "ready" | "error";

export type BookmarkRestrictMode = "public" | "private";
export type LibrarySortKey = "recent" | "oldest" | "bookmarks" | "title";
export type LibraryLayoutMode = "masonry" | "grid";
export type HistoryTimeFilter = "all" | "today" | "yesterday" | "week" | "older";
export type HistoryViewMode = "grid" | "list";
export type SiteTagPanelMode = "favorite" | "muted" | "allowlist";

export interface LibraryCurationGroup {
  readonly groupKey: string;
  readonly name: string;
  readonly folderCount: number;
}

export interface LibraryCurationFolder {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly groupKey: string;
  readonly itemCount: number;
  readonly isPinned?: boolean;
  readonly cover?: string | ImageAsset;
}

export interface LibraryHistoryItem {
  readonly workId: string;
  readonly title: string;
  readonly authorName: string;
  readonly sourceId: string;
  readonly pageCount: number;
  readonly visitedAtMs: number;
  readonly tags: readonly string[];
  readonly cover?: string | ImageAsset;
}

export interface LibraryTagEntry {
  readonly sourceId: string;
  readonly tag: string;
  readonly mode: SiteTagPanelMode;
  readonly isRegex?: boolean;
  readonly enabled?: boolean;
}

export interface LibraryMirrorStats {
  readonly status: "READY" | "PARTIAL" | "SYNCING" | "ERROR" | "IDLE";
  readonly totalCount: number;
  readonly lastSyncedText: string;
  readonly onlineCount: number;
  readonly crossSourceCount: number;
}

export interface PtiloLibraryPageProps {
  readonly sharedStore?: LibrarySharedStoreLike;
  readonly viewportWidth?: number;
  /** Optional top safe-area inset in logical px (e.g. from native `safe_area().top`). */
  readonly safeAreaTop?: number | (() => number);
  /** Optional bottom safe-area inset in logical px (e.g. from native `safe_area().bottom`). */
  readonly safeAreaBottom?: number | (() => number);
  readonly isCompact?: boolean;
  readonly isDark?: boolean;
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  readonly initialSection?: LibrarySectionId;
  readonly initialRestrict?: BookmarkRestrictMode;
  readonly initialLayoutMode?: LibraryLayoutMode;
  readonly bookmarks?: readonly LibraryArtworkItem[];
  readonly privateBookmarks?: readonly LibraryArtworkItem[];
  readonly keepItems?: readonly LibraryArtworkItem[];
  readonly curationGroups?: readonly LibraryCurationGroup[];
  readonly curationFolders?: readonly LibraryCurationFolder[];
  readonly historyItems?: readonly LibraryHistoryItem[];
  readonly siteTags?: readonly LibraryTagEntry[];
  readonly mirrorStats?: LibraryMirrorStats;
  readonly activeSiteName?: string;
  readonly initialHighlightedId?: string;
  readonly showStandaloneShell?: boolean;
  /** Explicit fixture preview mode; defaults to false so real empty/loading/error states render. */
  readonly useFixtures?: boolean;
  /** Enable live Rust backend queries (mirror.state, mirror.query, mirror.sync, bookmark.list, curation, history, tags). */
  readonly liveBackend?: boolean;
  readonly accountId?: () => number;
  readonly backendReady?: () => boolean;
  readonly bookmarkedIds?: () => readonly string[];
  readonly keptIds?: () => readonly string[];
  readonly loadState?: LibraryLoadState;
  readonly errorMessage?: string | null;
  readonly onRetry?: (section: LibrarySectionId) => void;
  readonly onBack?: () => void;
  readonly onNavigateTab?: (tab: string) => void;
  readonly onOpenSettings?: () => void;
  readonly topBarBubble?: () => import("nsh").JSX.Element | null;
  readonly onOpenQuickSettings?: () => void;
  readonly onToggleSidebarExpanded?: () => void;
  readonly onOpenMultiWindow?: () => void;
  readonly onOpenDetail?: (artwork: LibraryArtworkItem) => void;
  readonly onOpenReader?: (artwork: LibraryArtworkItem, page?: number) => void;
  readonly onOpenArtist?: (artistId: string | number, artistName: string) => void;
  readonly onOpenTagSearch?: (tag: string) => void;
  readonly onToggleBookmark?: (artwork: LibraryArtworkItem) => void;
  readonly onToggleKeep?: (artwork: LibraryArtworkItem) => void;
  readonly onRefresh?: (section: LibrarySectionId) => void;
  readonly onBatchOrganize?: (ids: readonly string[]) => void;
  readonly onBatchMoveToFolder?: (ids: readonly string[], folderId: string) => void;
  readonly onClearHistory?: () => void;
  readonly onCreateFolder?: (name: string, groupKey: string) => void;
  readonly onAddSiteTag?: (entry: LibraryTagEntry) => void;
  readonly onRemoveSiteTag?: (entry: LibraryTagEntry) => void;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const LIBRARY_RAIL_ITEMS: readonly { id: string; icon: string; label: string }[] = [
  { id: "recommend", icon: AUTO_AWESOME, get label() { return tr("ptilo.tab_recommend"); } },
  { id: "discover", icon: APPS, get label() { return tr("ptilo.tab_discover"); } },
  { id: "ranking", icon: LEADERBOARD, get label() { return tr("ptilo.tab_ranking"); } },
  { id: "search", icon: SEARCH, get label() { return tr("ptilo.tab_search"); } },
  { id: "me", icon: PERSON, get label() { return tr("ptilo.tab_me"); } },
  { id: "settings", icon: SETTINGS, get label() { return tr("ptilo.tab_settings"); } },
];

export const DEFAULT_LOCAL_KEPT_FIXTURE_IDS: readonly string[] = [
  "illust:12400101",
  "illust:12400104",
];

// ---------------------------------------------------------------------------
// Pure Helpers
// ---------------------------------------------------------------------------

export function collectLibraryTags(items: readonly LibraryArtworkItem[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const art of items) {
    for (const t of art.tags ?? []) {
      counts.set(t.name, (counts.get(t.name) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
}

export function filterAndSortLibraryBookmarks(
  items: readonly LibraryArtworkItem[],
  searchQuery: string,
  selectedTag: string | null,
  sortKey: LibrarySortKey,
): LibraryArtworkItem[] {
  const q = searchQuery.trim().toLowerCase();
  let list = items.filter((a) => {
    if (selectedTag && !(a.tags ?? []).some((t) => t.name === selectedTag)) return false;
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.artistName.toLowerCase().includes(q) ||
      String(a.illustId).includes(q) ||
      (a.tags ?? []).some((t) => t.name.toLowerCase().includes(q))
    );
  });
  if (sortKey === "oldest") list = [...list].reverse();
  else if (sortKey === "bookmarks") list = [...list].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
  else if (sortKey === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
  return list;
}

export function filterAndSortLibraryKeepWorks(
  base: readonly LibraryArtworkItem[],
  searchQuery: string,
  keepSort: "recent" | "oldest" | "bookmarks",
): LibraryArtworkItem[] {
  const q = searchQuery.trim().toLowerCase();
  let list = base.filter((a) => {
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.artistName.toLowerCase().includes(q) ||
      (a.tags ?? []).some((t) => t.name.toLowerCase().includes(q))
    );
  });
  if (keepSort === "oldest") list = [...list].reverse();
  else if (keepSort === "bookmarks") list = [...list].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
  return list;
}

export function filterLibraryFolders(
  folders: readonly LibraryCurationFolder[],
  selectedGroupKey: string | null,
  curationSearch: string,
): LibraryCurationFolder[] {
  const q = curationSearch.trim().toLowerCase();
  return folders.filter((f) => {
    if (selectedGroupKey !== null && f.groupKey !== selectedGroupKey) return false;
    if (!q) return true;
    return f.name.toLowerCase().includes(q) || (f.description ?? "").toLowerCase().includes(q);
  });
}

export function filterLibraryHistory(
  history: readonly LibraryHistoryItem[],
  historySearch: string,
  historyTimeFilter: HistoryTimeFilter,
): LibraryHistoryItem[] {
  const q = historySearch.trim().toLowerCase();
  return history.filter((h) => {
    if (!matchesHistoryTime(h.visitedAtMs, historyTimeFilter)) return false;
    if (!q) return true;
    return (
      h.title.toLowerCase().includes(q) ||
      h.authorName.toLowerCase().includes(q) ||
      h.workId.includes(q) ||
      h.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

export function filterLibrarySiteTags(
  siteTags: readonly LibraryTagEntry[],
  mode: SiteTagPanelMode,
  site: string,
  tagInput: string,
): LibraryTagEntry[] {
  const q = tagInput.trim().toLowerCase();
  return siteTags.filter(
    (t) => t.sourceId === site && t.mode === mode && (!q || t.tag.toLowerCase().includes(q)),
  );
}

export function nextLibrarySortKey(current: LibrarySortKey): LibrarySortKey {
  const idx = SORT_ORDER.indexOf(current);
  return SORT_ORDER[(idx + 1) % SORT_ORDER.length];
}

export function toggleIdInList(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function toggleAllIdsInList(
  allIds: readonly string[],
  current: readonly string[],
): string[] {
  const cur = new Set(current);
  return allIds.length > 0 && allIds.every((id) => cur.has(id)) ? [] : [...allIds];
}

export function mergeUniqueIds(
  existing: readonly string[],
  incoming: readonly string[],
): string[] {
  return Array.from(new Set([...existing, ...incoming]));
}

export function removeMatchingLibraryTag(
  tags: readonly LibraryTagEntry[],
  entry: LibraryTagEntry,
): LibraryTagEntry[] {
  return tags.filter(
    (t) => !(t.sourceId === entry.sourceId && t.mode === entry.mode && t.tag === entry.tag),
  );
}

export function resolveLibraryActiveMeta(activeSection: LibrarySectionId) {
  return SECTION_META.find((s) => s.id === activeSection) ?? SECTION_META[0];
}

export function formatLibraryMirrorStatusLabel(
  status: LibraryMirrorStats["status"],
): string {
  if (status === "READY") return tr("library.mirror_status_ready");
  if (status === "SYNCING") return tr("library.mirror_status_syncing");
  if (status === "ERROR") return tr("library.mirror_status_error");
  if (status === "IDLE") return tr("library.mirror_status_idle");
  return tr("library.mirror_status_partial");
}

export function formatLibraryMirrorStatusText(
  stats: LibraryMirrorStats,
  useLocalMirror: boolean,
): string {
  const prefix = formatLibraryMirrorStatusLabel(stats.status);
  return tr("library.mirror_status_text", {
    status: prefix,
    count: useLocalMirror ? stats.totalCount : stats.onlineCount,
  });
}

export function hasLibraryThemeOverride(props: PtiloLibraryPageProps): boolean {
  return (
    props.themePreset !== undefined ||
    props.isDark !== undefined ||
    props.customSeedColor !== undefined ||
    props.amoledBlack !== undefined ||
    props.sharedStore !== undefined
  );
}
