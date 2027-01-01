import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
import { PageTopBoard } from "../src/FreyaWidgetBoard";
/**
 * PtiloLibraryPage — standalone NSH 0.11 page component for Ptilo's
 * 「收藏 / 书库（library）」tab, migrated onto `nsh-m3@0.3.3` Material 3
 * Expressive primitives + Venire Superellipse + `VenireGlyph` + live Rust
 * `mirror.*` / `bookmark.list` / `curation.*` / `history.list` / `tags.*` RPCs.
 */

import { cleanup, effect, signal, Text, untracked, View } from "nsh";
import { Card } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  PTILO_MASONRY_MAX_COLUMNS,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  resolvePtiloWaterfallColumns,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { resolveMeSafeAreaTop } from "../../packages/venire-ui/src/components/me";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  resolveResponsiveBoardMetrics,
  WorkspaceCardMetrics,
  WorkspaceGridBand,
} from "../src/flutter_parity/venire_widget_grid/grid_and_metrics";
import {
  fetchLibraryCuration,
  fetchLibraryHistory,
  fetchLibrarySiteTags,
  fetchMirrorState,
  fetchOnlineBookmarks,
  formatMirrorLastSynced,
  hydrateLibraryArtworkCovers,
  normalizeMirrorStatus,
  queryMirrorBookmarks,
  syncMirrorBookmarks,
} from "../src/ptiloLibraryClient";
// Fixture-only defaults: gated strictly by props.useFixtures === true; production falls back to empty state.
import {
  DEFAULT_BOOKMARKS,
  DEFAULT_FOLDERS,
  DEFAULT_HISTORY,
  DEFAULT_MIRROR_STATS,
  DEFAULT_PRIVATE_BOOKMARKS,
  DEFAULT_SITE_TAGS,
  EMPTY_MIRROR_STATS,
} from "./ptilo_library_page_fixtures";
import { createLibraryExtractedSections } from "./ptilo_library_page_sections";
import { createLibraryPageViews } from "./ptilo_library_page_views";
import {
  collectLibraryTags,
  DEFAULT_LOCAL_KEPT_FIXTURE_IDS,
  filterAndSortLibraryBookmarks,
  filterAndSortLibraryKeepWorks,
  filterLibraryFolders,
  filterLibraryHistory,
  filterLibrarySiteTags,
  formatLibraryMirrorStatusText,
  hasLibraryThemeOverride,
  mergeUniqueIds,
  nextLibrarySortKey,
  removeMatchingLibraryTag,
  resolveLibraryActiveMeta,
  toggleAllIdsInList,
  toggleIdInList,
  type BookmarkRestrictMode,
  type HistoryTimeFilter,
  type HistoryViewMode,
  type LibraryArtworkItem,
  type LibraryCurationFolder,
  type LibraryCurationGroup,
  type LibraryHistoryItem,
  type LibraryMirrorStats,
  type LibrarySectionId,
  type LibrarySortKey,
  type LibraryTagEntry,
  type PtiloLibraryPageProps,
  type SiteTagPanelMode,
} from "./ptilo_library_page_shared";

export type {
  BookmarkRestrictMode,
  HistoryTimeFilter,
  HistoryViewMode,
  LibraryArtworkItem,
  LibraryCurationFolder,
  LibraryCurationGroup,
  LibraryHistoryItem,
  LibraryLoadState,
  LibraryMirrorStats,
  LibrarySectionId,
  LibrarySortKey,
  LibraryTagEntry,
  LibrarySharedStoreLike,
  PtiloLibraryPageProps,
  SiteTagPanelMode,
} from "./ptilo_library_page_shared";

export {
  createLibraryPageViews,
  type LibraryPageViewsCtx,
} from "./ptilo_library_page_views";

// ---------------------------------------------------------------------------
// Main Component: PtiloLibraryPage
// ---------------------------------------------------------------------------

function PtiloLibraryPageInner(props: PtiloLibraryPageProps) {
  const material = SystemMaterial();
  const theme = useVenireExpressiveTheme();
  const isDark = () => theme().isDark;
  const measuredWidth = signal(0);
  const width = () => measuredWidth() || (props.viewportWidth ?? 1280);
  const isCompact = () => props.isCompact ?? width() < 760;
  const contentPadTop = () => (isCompact() ? resolveMeSafeAreaTop(props.safeAreaTop, 6, 4) : 6);
  const contentPadBottom = () =>
    isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 }) : 40;
  const cardRadius = () => (props.sharedStore ? props.sharedStore.cardCornerRadiusDp() : 8);
  const gridGap = () => (props.sharedStore ? Math.max(4, props.sharedStore.cardGridSpacingDp()) : 12);
  const cardMinWidth = () =>
    props.sharedStore?.cardMinWidthDp?.() ?? PTILO_WATERFALL_MIN_WIDTH_DEFAULT;
  const densityOffset = () => props.sharedStore?.cardDensityOffset?.() ?? 0;
  const siteName = () => props.activeSiteName ?? "Pixiv";
  const useFixtures = () => props.useFixtures === true;
  const liveEnabled = () => props.liveBackend === true;

  // Domain state signals
  const activeSection = signal<LibrarySectionId>(props.initialSection ?? "bookmarks");
  const restrictMode = signal<BookmarkRestrictMode>(props.initialRestrict ?? "public");
  const useLocalMirror = signal<boolean>(true);
  const lockToActiveSite = signal<boolean>(true);
  const searchQuery = signal<string>("");
  const sortKey = signal<LibrarySortKey>("recent");
  const selectedTag = signal<string | null>(null);
  const showTagFilterBar = signal<boolean>(false);
  const showOrganizeDrawer = signal<boolean>(false);
  const selecting = signal<boolean>(false);
  const selectedIds = signal<string[]>([]);
  const highlightedId = signal<string | null>(
    props.initialHighlightedId ?? (useFixtures() ? DEFAULT_BOOKMARKS[3].id : null),
  );
  const localRemovedBookmarkIds = signal<string[]>([]);
  const localKeptIds = signal<string[]>(
    useFixtures() ? [...DEFAULT_LOCAL_KEPT_FIXTURE_IDS] : [],
  );
  const statusBanner = signal<string>("");

  // Live Rust backend state (only populated when props.liveBackend === true)
  const livePublicBookmarks = signal<LibraryArtworkItem[]>([]);
  const livePrivateBookmarks = signal<LibraryArtworkItem[]>([]);
  const liveOnlineBookmarks = signal<LibraryArtworkItem[]>([]);
  const liveMirrorStats = signal<LibraryMirrorStats>(EMPTY_MIRROR_STATS);
  const liveMirrorBusy = signal<boolean>(false);
  const liveLoadingInitial = signal<boolean>(false);
  const liveLoadingMore = signal<boolean>(false);
  const liveHasMore = signal<boolean>(false);
  const liveOffset = signal<number>(0);
  const liveNextBookmarkId = signal<number | null>(null);
  const liveCurationGroups = signal<LibraryCurationGroup[]>([]);
  const liveCoverMap = signal<Record<string, string>>({});

  // Curation / Keep / History / Cache state
  const selectedGroupKey = signal<string | null>(null);
  const curationSearch = signal<string>("");
  const customFolders = signal<LibraryCurationFolder[]>([
    ...(props.curationFolders ?? (useFixtures() ? DEFAULT_FOLDERS : [])),
  ]);
  const keepSort = signal<"recent" | "oldest" | "bookmarks">("recent");
  const historySearch = signal<string>("");
  const historyTimeFilter = signal<HistoryTimeFilter>("all");
  const historyViewMode = signal<HistoryViewMode>("grid");
  const localHistory = signal<LibraryHistoryItem[]>([
    ...(props.historyItems ?? (useFixtures() ? DEFAULT_HISTORY : [])),
  ]);
  const tagPanelMode = signal<SiteTagPanelMode>("favorite");
  const tagPanelSite = signal<string>("pixiv");
  const tagInput = signal<string>("");
  const allowRegexMode = signal<boolean>(false);
  const localSiteTags = signal<LibraryTagEntry[]>([
    ...(props.siteTags ?? (useFixtures() ? DEFAULT_SITE_TAGS : [])),
  ]);

  // Live backend loader & sync controller (1:1 port of Flutter PtiloLibraryBookmarks)
  let queryEpoch = 0;
  let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  let syncPollTimer: ReturnType<typeof setInterval> | null = null;
  let autoSyncedKeys = new Set<string>();
  let mounted = true;

  const stopSyncPolling = () => {
    if (syncPollTimer !== null) {
      clearInterval(syncPollTimer);
      syncPollTimer = null;
    }
  };
  cleanup(() => {
    mounted = false;
    queryEpoch++;
    if (searchDebounceTimer !== null) clearTimeout(searchDebounceTimer);
    stopSyncPolling();
  });

  const hydrateCovers = (items: readonly LibraryArtworkItem[], epoch: number) => {
    hydrateLibraryArtworkCovers(
      items,
      (id, localUri) => {
        if (!mounted || epoch !== queryEpoch) return;
        const cur = untracked(liveCoverMap);
        if (cur[id] === localUri) return;
        liveCoverMap.set({ ...cur, [id]: localUri });
      },
      () => mounted && epoch === queryEpoch,
    );
  };

  const applyMirrorState = (
    raw: Awaited<ReturnType<typeof fetchMirrorState>>,
    syncing: boolean,
    failed: boolean,
  ) => {
    const prev = untracked(liveMirrorStats);
    const totalCount =
      typeof raw.totalCount === "number" ? raw.totalCount : prev.totalCount;
    liveMirrorStats.set({
      ...prev,
      status: normalizeMirrorStatus(raw.status, raw.firstCompletedAt, syncing, failed),
      totalCount,
      lastSyncedText: formatMirrorLastSynced(raw.lastSyncedAt),
    });
  };

  const runLiveMirrorSync = async (automatic: boolean) => {
    if (!liveEnabled() || (props.backendReady && !props.backendReady())) return;
    if (untracked(liveMirrorBusy)) return;
    const accId = props.accountId ? props.accountId() : 0;
    const restrict = untracked(restrictMode);
    liveMirrorBusy.set(true);
    liveMirrorStats.set({ ...untracked(liveMirrorStats), status: "SYNCING" });

    stopSyncPolling();
    syncPollTimer = setInterval(() => {
      if (!mounted) {
        stopSyncPolling();
        return;
      }
      void fetchMirrorState(accId, restrict)
        .then((st) => {
          if (mounted) applyMirrorState(st, true, false);
        })
        .catch(() => {});
    }, 500);

    try {
      const res = await syncMirrorBookmarks({ accountId: accId, restrict, automatic });
      if (!mounted) return;
      stopSyncPolling();
      liveMirrorBusy.set(false);
      const st = await fetchMirrorState(accId, restrict).catch(() => ({}));
      if (!mounted) return;
      applyMirrorState(st, false, res.failed);
      if (!res.failed) {
        await loadLiveBookmarks({ reset: true, skipAutoSync: true });
      }
    } catch {
      if (!mounted) return;
      stopSyncPolling();
      liveMirrorBusy.set(false);
      liveMirrorStats.set({ ...untracked(liveMirrorStats), status: "ERROR" });
    }
  };

  const loadLiveBookmarks = async (opts?: { reset?: boolean; skipAutoSync?: boolean }) => {
    if (!liveEnabled()) return;
    if (props.backendReady && !props.backendReady()) return;
    const reset = opts?.reset !== false;
    const accId = props.accountId ? props.accountId() : 0;
    const restrict = untracked(restrictMode);
    const local = untracked(useLocalMirror);
    const keyword = untracked(searchQuery).trim();
    const sort = untracked(sortKey);
    const epoch = reset ? ++queryEpoch : queryEpoch;

    if (reset) {
      const existing = local
        ? restrict === "public"
          ? untracked(livePublicBookmarks)
          : untracked(livePrivateBookmarks)
        : untracked(liveOnlineBookmarks);
      if (existing.length === 0) liveLoadingInitial.set(true);
      liveOffset.set(0);
      liveNextBookmarkId.set(null);
    } else {
      if (untracked(liveLoadingMore) || !untracked(liveHasMore)) return;
      liveLoadingMore.set(true);
    }

    try {
      if (local) {
        const offset = reset ? 0 : untracked(liveOffset);
        const [stRes, qRes] = await Promise.all([
          fetchMirrorState(accId, restrict).catch(() => ({})),
          queryMirrorBookmarks({
            accountId: accId,
            restrict,
            keyword,
            sort,
            offset,
            limit: 120,
          }),
        ]);
        if (!mounted || epoch !== queryEpoch) return;
        applyMirrorState(stRes, untracked(liveMirrorBusy), false);
        const targetSig = restrict === "public" ? livePublicBookmarks : livePrivateBookmarks;
        const merged = reset
          ? qRes.items
          : [...untracked(targetSig), ...qRes.items.filter((x) => !untracked(targetSig).some((p) => p.id === x.id))];
        targetSig.set(merged);
        const nextOffset = offset + qRes.rawRowCount;
        liveOffset.set(nextOffset);
        liveHasMore.set(qRes.rawRowCount > 0 && nextOffset < qRes.totalCount);
        hydrateCovers(qRes.items, epoch);

        // First-visit auto-sync when local mirror is empty (matching Flutter auto-sync)
        const syncKey = `${accId}:${restrict}`;
        if (
          reset &&
          !opts?.skipAutoSync &&
          !keyword &&
          merged.length === 0 &&
          !autoSyncedKeys.has(syncKey)
        ) {
          autoSyncedKeys.add(syncKey);
          void runLiveMirrorSync(true);
        }
      } else {
        const cursor = reset ? null : untracked(liveNextBookmarkId);
        const res = await fetchOnlineBookmarks({
          accountId: accId,
          restrict,
          maxBookmarkId: cursor,
        });
        if (!mounted || epoch !== queryEpoch) return;
        const merged = reset
          ? res.items
          : [...untracked(liveOnlineBookmarks), ...res.items.filter((x) => !untracked(liveOnlineBookmarks).some((p) => p.id === x.id))];
        liveOnlineBookmarks.set(merged);
        liveNextBookmarkId.set(res.nextBookmarkId);
        liveHasMore.set(res.nextBookmarkId !== null && res.rawRowCount > 0);
        liveMirrorStats.set({
          ...untracked(liveMirrorStats),
          onlineCount: merged.length,
        });
        hydrateCovers(res.items, epoch);
      }
    } catch (err) {
      if (!mounted || epoch !== queryEpoch) return;
      const msg = err instanceof Error ? err.message : String(err);
      statusBanner.set(`加载收藏失败：${msg}`);
    } finally {
      if (mounted && epoch === queryEpoch) {
        liveLoadingInitial.set(false);
        liveLoadingMore.set(false);
      }
    }
  };

  const loadLiveSecondarySection = async (sec: LibrarySectionId) => {
    if (!liveEnabled()) return;
    if (props.backendReady && !props.backendReady()) return;
    try {
      if (sec === "curation") {
        const { groups, folders } = await fetchLibraryCuration();
        if (!mounted) return;
        liveCurationGroups.set(groups);
        if (!props.curationFolders) customFolders.set(folders);
      } else if (sec === "history") {
        const items = await fetchLibraryHistory(200);
        if (!mounted) return;
        if (!props.historyItems) localHistory.set(items);
      } else if (sec === "cache") {
        const tags = await fetchLibrarySiteTags();
        if (!mounted) return;
        if (!props.siteTags) localSiteTags.set(tags);
      }
    } catch {
      // Secondary sections degrade gracefully to empty states if backend RPC unavailable.
    }
  };

  // Reactive live-backend reload triggers (no-op when props.liveBackend !== true)
  effect(() => {
    if (!liveEnabled()) return;
    const ready = props.backendReady ? props.backendReady() : true;
    const _acc = props.accountId ? props.accountId() : 0;
    const _restrict = restrictMode();
    const _local = useLocalMirror();
    const _sort = sortKey();
    void _acc;
    void _restrict;
    void _local;
    void _sort;
    if (!ready) return;
    untracked(() => {
      void loadLiveBookmarks({ reset: true });
    });
  });

  // Debounced live mirror keyword query (200ms, matching Flutter)
  effect(() => {
    if (!liveEnabled()) return;
    const q = searchQuery();
    const local = useLocalMirror();
    const ready = props.backendReady ? props.backendReady() : true;
    if (!ready || !local) return;
    if (searchDebounceTimer !== null) clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      if (!mounted) return;
      void loadLiveBookmarks({ reset: true, skipAutoSync: true });
    }, q.trim() ? 200 : 0);
  });

  effect(() => {
    if (!liveEnabled()) return;
    const ready = props.backendReady ? props.backendReady() : true;
    const sec = activeSection();
    if (!ready) return;
    if (sec === "curation" || sec === "history" || sec === "cache") {
      untracked(() => {
        void loadLiveSecondarySection(sec);
      });
    }
  });

  const handleMirrorRefresh = () => {
    const sec = activeSection();
    props.onRefresh?.(sec);
    if (!liveEnabled()) return;
    if (sec === "bookmarks") {
      if (useLocalMirror()) void runLiveMirrorSync(false);
      else void loadLiveBookmarks({ reset: true, skipAutoSync: true });
    } else {
      void loadLiveSecondarySection(sec);
    }
  };

  const mirrorStats = () =>
    props.mirrorStats ??
    (liveEnabled() ? liveMirrorStats() : useFixtures() ? DEFAULT_MIRROR_STATS : EMPTY_MIRROR_STATS);

  // Derived collections (with hydrated local cover URIs when liveBackend is active)
  const applyHydratedCovers = (items: readonly LibraryArtworkItem[]): LibraryArtworkItem[] => {
    const covers = liveCoverMap();
    if (Object.keys(covers).length === 0) return items as LibraryArtworkItem[];
    return items.map((item) => {
      const localUri = covers[item.id];
      return localUri && item.cover !== localUri ? { ...item, cover: localUri } : item;
    });
  };

  const sourceBookmarks = () => {
    const removed = new Set(localRemovedBookmarkIds());
    const base =
      restrictMode() === "public"
        ? (props.bookmarks ??
          (liveEnabled()
            ? useLocalMirror()
              ? livePublicBookmarks()
              : liveOnlineBookmarks()
            : useFixtures()
              ? DEFAULT_BOOKMARKS
              : []))
        : (props.privateBookmarks ??
          (liveEnabled()
            ? useLocalMirror()
              ? livePrivateBookmarks()
              : liveOnlineBookmarks()
            : useFixtures()
              ? DEFAULT_PRIVATE_BOOKMARKS
              : []));
    return applyHydratedCovers(base.filter((a) => !removed.has(a.id)));
  };
  const allTags = () => collectLibraryTags(sourceBookmarks());
  const filteredBookmarks = () =>
    filterAndSortLibraryBookmarks(sourceBookmarks(), searchQuery(), selectedTag(), sortKey());
  const keepWorks = () => {
    const keptSet = new Set(props.keptIds ? props.keptIds() : localKeptIds());
    const base =
      props.keepItems ??
      sourceBookmarks().filter((a) => keptSet.has(a.id));
    return filterAndSortLibraryKeepWorks(base, searchQuery(), keepSort());
  };
  const filteredFolders = () =>
    filterLibraryFolders(customFolders(), selectedGroupKey(), curationSearch());
  const filteredHistory = () =>
    filterLibraryHistory(localHistory(), historySearch(), historyTimeFilter());
  const filteredSiteTags = () =>
    filterLibrarySiteTags(localSiteTags(), tagPanelMode(), tagPanelSite(), tagInput());

  // Actions
  const clearSelection = () => {
    selecting.set(false);
    selectedIds.set([]);
  };
  const switchSection = (next: LibrarySectionId) => {
    activeSection.set(next);
    clearSelection();
    statusBanner.set("");
  };
  const cycleSort = () => sortKey.set(nextLibrarySortKey(sortKey()));
  const toggleSelectId = (id: string) => selectedIds.set(toggleIdInList(selectedIds(), id));
  const toggleSelectAll = () =>
    selectedIds.set(toggleAllIdsInList(filteredBookmarks().map((a) => a.id), selectedIds()));
  const toggleBookmarkItem = (art: LibraryArtworkItem) => {
    props.onToggleBookmark?.(art);
    localRemovedBookmarkIds.set(toggleIdInList(localRemovedBookmarkIds(), art.id));
  };
  const toggleKeepItem = (art: LibraryArtworkItem) => {
    props.onToggleKeep?.(art);
    localKeptIds.set(toggleIdInList(localKeptIds(), art.id));
  };
  const handleBatchKeep = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localKeptIds.set(mergeUniqueIds(localKeptIds(), ids));
    statusBanner.set(tr("library.batch_keep_done", { count: ids.length }));
  };
  const handleBatchMove = (folderId: string) => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    props.onBatchMoveToFolder?.(ids, folderId);
    const target = customFolders().find((f) => f.id === folderId);
    statusBanner.set(
      tr("library.batch_move_done", {
        count: ids.length,
        folder: target?.name ?? tr("library.curation_folder_fallback"),
      }),
    );
    clearSelection();
  };
  const handleBatchRemoveBookmarks = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localRemovedBookmarkIds.set(mergeUniqueIds(localRemovedBookmarkIds(), ids));
    statusBanner.set(tr("library.batch_remove_done", { count: ids.length }));
    clearSelection();
  };
  const handleAddTag = () => {
    const trimmed = tagInput().trim();
    if (!trimmed) return;
    const entry: LibraryTagEntry = {
      sourceId: tagPanelSite(),
      tag: trimmed,
      mode: tagPanelMode(),
      isRegex: tagPanelMode() === "allowlist" && allowRegexMode(),
      enabled: true,
    };
    localSiteTags.set([entry, ...localSiteTags()]);
    props.onAddSiteTag?.(entry);
    tagInput.set("");
  };
  const handleRemoveTag = (entry: LibraryTagEntry) => {
    localSiteTags.set(removeMatchingLibraryTag(localSiteTags(), entry));
    props.onRemoveSiteTag?.(entry);
  };

  const activeMeta = () => resolveLibraryActiveMeta(activeSection());
  const padH = () => (isCompact() ? 10 : 12);
  const contentWidth = () =>
    Math.max(240, width() - (props.showStandaloneShell && !isCompact() ? 64 : 0) - padH() * 2);
  const cols = () =>
    Math.min(
      PTILO_MASONRY_MAX_COLUMNS,
      resolvePtiloWaterfallColumns({
        width: contentWidth(),
        layoutMode: "masonry",
        densityOffset: densityOffset(),
        cardMinWidthDp: cardMinWidth(),
        spacing: gridGap(),
      }),
    );
  const gridBand = () => WorkspaceGridBand.of(contentWidth());
  const boardMetrics = () =>
    resolveResponsiveBoardMetrics({
      availableWidth: contentWidth(),
      preferredColumns: cols(),
      maxColumns: cols(),
      spacing: gridGap(),
      minCellHeight: isCompact() ? 148 : 188,
      maxCellHeight: isCompact() ? 228 : 272,
      targetAspectRatio: 0.72,
    });
  const mirrorStatusText = () => formatLibraryMirrorStatusText(mirrorStats(), useLocalMirror());

  const handleOpenSettings = () => {
    if (props.onOpenSettings) props.onOpenSettings();
    else props.onNavigateTab?.("settings");
  };
  const canOpenSettings = Boolean(props.onOpenSettings || props.onNavigateTab);
  const canOpenQuickSettings = Boolean(props.onOpenQuickSettings || canOpenSettings);
  const handleQuickSettings =
    props.onOpenQuickSettings ?? (canOpenSettings ? handleOpenSettings : undefined);

  const {
    renderLeftRail,
    renderHeader,
    renderFilterChipStrip,
    renderTagFilterBar,
    renderBatchToolbar,
    renderMasonryGrid,
  } = createLibraryPageViews({
    props, theme, isCompact, padH, contentPadTop, contentPadBottom, cardRadius,
    gridGap, cols, boardMetrics, siteName, activeMeta, activeSection, lockToActiveSite,
    showTagFilterBar, showOrganizeDrawer, selecting, selectedIds, highlightedId,
    searchQuery, selectedTag, sortKey, allTags, sourceBookmarks,
    filteredBookmarks, customFolders, localKeptIds, localRemovedBookmarkIds,
    hasMore: liveEnabled() ? () => liveHasMore() : undefined,
    loadingMore: liveEnabled() ? () => liveLoadingMore() : undefined,
    onLoadMore: liveEnabled() ? () => { void loadLiveBookmarks({ reset: false }); } : undefined,
    onMirrorRefresh: handleMirrorRefresh,
    canOpenSettings, canOpenQuickSettings, handleOpenSettings, handleQuickSettings,
    switchSection, cycleSort, clearSelection, toggleSelectId, toggleSelectAll,
    toggleBookmarkItem, toggleKeepItem, handleBatchKeep, handleBatchMove,
    handleBatchRemoveBookmarks,
  });

  const {
    renderBackendStateCard,
    renderMirrorControlCard,
    renderCurationSection,
    renderKeepSection,
    renderHistorySection,
    renderCacheSection,
  } = createLibraryExtractedSections({
    props, theme, isDark, isCompact, padH, contentPadBottom, cardRadius,
    mirrorStats, mirrorStatusText,
    mirrorBusy: liveEnabled() ? () => liveMirrorBusy() : undefined,
    onMirrorRefresh: handleMirrorRefresh,
    liveCurationGroups: liveEnabled() ? () => liveCurationGroups() : undefined,
    siteName, activeSection, useLocalMirror,
    restrictMode, sortKey, selectedTag, showTagFilterBar, selecting,
    selectedIds, searchQuery, curationSearch, selectedGroupKey, customFolders,
    keepSort, historySearch, historyTimeFilter, historyViewMode, localHistory, tagPanelMode,
    tagPanelSite, tagInput, allowRegexMode, statusBanner, filteredFolders,
    keepWorks, filteredHistory, filteredSiteTags, cycleSort, handleAddTag,
    handleRemoveTag, renderMasonryGrid,
  });

  const backendState = () =>
    props.loadState ?? (liveEnabled() && liveLoadingInitial() ? "loading" : undefined);

  return (
    <WorkspaceCardMetrics
      unitHeight={boardMetrics().cellHeight}
      collapsedHeight={44}
      crossAxisCount={boardMetrics().columns}
      band={gridBand()}
    >
      <View
        testID="ptilo-library-page"
        accessibilityLabel={tr("library.page_a11y", { title: activeMeta().headerTitle })}
        class="w-full h-full flex-row"
        style={{ backgroundColor: material.content(theme().colors.surface) }}
        onLayout={({ bounds }) => {
          if (bounds.size.width > 0) measuredWidth.set(bounds.size.width);
        }}
      >
        {props.showStandaloneShell && !isCompact() ? renderLeftRail() : null}
        <View style={{ flex: 1, minWidth: 0, height: "100%" }}>
          <SiteTitle>{renderHeader()}</SiteTitle>
          {statusBanner().length > 0 ? (
            <Card
              variant="filled"
              radius={12}
              containerColor="secondaryContainer"
              accessibilityLabel={tr("library.status_banner_a11y", { message: statusBanner() })}
              style={{
                marginHorizontal: padH(),
                marginBottom: 8,
              }}
            >
              <View style={{ paddingHorizontal: 12, paddingVertical: 7 }}>
                <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSecondaryContainer }}>{statusBanner()}</Text>
              </View>
            </Card>
          ) : null}
          <SiteScroll style={{ flex: 1 }}>
            <PageTopBoard page="library" hideTriggerWhenEmpty={true} />
            {backendState() === "loading" ? renderBackendStateCard("loading") : backendState() === "error" ? renderBackendStateCard("error") : (
              <>
                {activeSection() === "bookmarks" ? (
                  <View>
                    {renderMirrorControlCard()}
                    {renderFilterChipStrip()}
                    {renderTagFilterBar()}
                    {renderBatchToolbar()}
                    {renderMasonryGrid(filteredBookmarks(), tr("library.bookmarks_empty"))}
                  </View>
                ) : null}
                {activeSection() === "curation" ? renderCurationSection() : null}
                {activeSection() === "keep" ? renderKeepSection() : null}
                {activeSection() === "history" ? renderHistorySection() : null}
                {activeSection() === "cache" ? renderCacheSection() : null}
              </>
            )}
          </SiteScroll>
        </View>
      </View>
    </WorkspaceCardMetrics>
  );
}

export function PtiloLibraryPage(props: PtiloLibraryPageProps) {
  if (!hasLibraryThemeOverride(props)) {
    return <PtiloLibraryPageInner {...props} />;
  }
  const dark = () => props.isDark ?? (props.sharedStore ? props.sharedStore.isDark() : true);
  const themeCfg = () => props.sharedStore?.resolveThemeSeedConfig?.() ?? null;
  const resolvedPreset = (): VenirePalettePreset =>
    props.themePreset ?? ((themeCfg()?.preset as VenirePalettePreset | undefined) ?? "system");
  const resolvedCustomSeed = () =>
    props.customSeedColor !== undefined ? props.customSeedColor : (themeCfg()?.customSeedColor ?? null);
  const resolvedAmoled = () => props.amoledBlack ?? themeCfg()?.amoledBlack ?? false;
  return (
    <VenireExpressiveThemeProvider
      preset={resolvedPreset()}
      customSeedColor={resolvedCustomSeed()}
      amoledBlack={resolvedAmoled()}
      scheme="tonalSpot"
      appearanceOverride={dark() ? "dark" : "light"}
      containerColor={null}
    >
      <PtiloLibraryPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}

export default PtiloLibraryPage;
