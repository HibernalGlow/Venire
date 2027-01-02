import { SystemMaterial } from "../packages/venire-ui/src/components/chrome/system_material";
import { SiteScroll, SiteTitle } from "./src/MobileSiteChrome";
import { downloadArtwork, hydrateArtworkCoverUrls, resolveCachedImageUrl } from "./src/ptiloBackend";
import type { LivePtiloArtwork } from "./src/ptiloBackendCodec";
import { PageTopBoard } from "./src/FreyaWidgetBoard";
/**
 * Ptilo Search Super Board ("搜索小组件看板") — real Rust backend wiring (`searchBackend.ts`).
 * Uses locked `nsh-m3@0.3.3` components for generic inputs, buttons, chips, progress indicators, and dialogs.
 * Zero hardcoded mock presets, zero mock history, zero silent fallback to unrelated recommend feeds.
 */

import { signal, View } from "nsh";
import { type PtiloOverlayArtworkData } from "../packages/venire-ui/src/components/cards";
import { useVenireExpressiveTheme } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  countActiveSearchFilters,
  DEFAULT_SEARCH_FILTER_CRITERIA,
} from "../packages/venire-ui/src/components/search_workspace/search_filter_helpers";
import {
  clearHistoryTerms,
  clearLocalRanking,
  collectLocalRanking,
  controlLocalRankingRun,
  deleteSearchPreset,
  executeArtistsSearch,
  executeLocalRankingSearch,
  executeNovelsSearch,
  executeWorksSearch,
  fetchSearchAutocomplete,
  formatSearchErrorMessage,
  getLocalRankingRunStatus,
  isBackendAvailable,
  listLocalRankingRevisions,
  loadSearchHistory,
  loadSearchPresets,
  markSearchPresetRead,
  removeHistoryTerm,
  reorderSearchPresets,
  resolveBackendUnavailableMessage,
  saveSearchPreset,
  SOURCE_OPTIONS,
  sourceToProviderId,
  togglePinHistoryTerm,
  type AutocompleteTagItem,
  type GroupMode,
  type HistoryGroup,
  type LocalRankingRevisionItem,
  type LocalRankingRunStatusSnapshot,
  type LocalRankingSortKey,
  type LocalRankingTimeRangeKey,
  type PresetGroup,
  type SearchArtistResult,
  type SearchCategoryTab,
  type SearchFilterState,
  type SearchHeaderMode,
  type SearchMediaPill,
  type SearchNovelResult,
  type SearchSource,
} from "./search/searchBackend";
import {
  createInitialTimelineCursor,
  mergeTimelinePage,
  resetTimelineCursor,
  type TimelinePaginationCursor,
  type TimelineQueryItem,
} from "./src/ptiloTimelineClient";
import { LocalRankingBoardPane } from "./search/LocalRankingBoardPane";
import { SearchFilterDialog } from "./search/SearchFilterDialog";
import { SearchResultsPane } from "./search/SearchResultsPane";
import {
  INPUT_MODES,
  SearchBoardHeader,
  SearchBoardMainContent,
  SearchBoardPreviewPane,
} from "./src/PtiloSearchBoardSections";

export interface PtiloSearchBoardViewProps {
  initialQuery?: string;
  initialHeaderMode?: SearchHeaderMode;
  onInitialQueryUsed?: () => void;
  compact: boolean;
  isDark: () => boolean;
  sharedStore?: import("./src/freyaSharedStore").FreyaSharedStore;
  onToggleTheme: () => void;
  onPressBack?: () => void;
  onOpenSettings?: () => void;
  topBarBubble?: () => import("nsh").JSX.Element | null;
  onOpenTopBarCustomizer?: () => void;
  artworks: () => readonly PtiloOverlayArtworkData[];
  bookmarkedIds: () => readonly string[];
  onToggleBookmark: (id: string) => void;
  onOpenArtist?: (id: number, name: string, avatarUrl?: string) => void;
  onOpenNovel?: (workspaceId: string, title: string) => void;
  onOpenDetail: (id: string, item?:LivePtiloArtwork, page?: number) => void;
  onOpenReader?: (art: LivePtiloArtwork, page?: number) => void;
  onSearchRemote?: (opts: {
    query: string;
    source: string;
    mediaPill: SearchMediaPill;
    sortLabel: string;
  }) => Promise<readonly PtiloOverlayArtworkData[]>;
  mobileCardWidth: () => number;
  mobileCardHeight: () => number;
}

export function PtiloSearchBoardView(props: PtiloSearchBoardViewProps) {
  const material = SystemMaterial();
  const headerMode = signal<SearchHeaderMode>(props.initialHeaderMode ?? "search");
  const sourceIdx = signal(0);
  const mediaPill = signal<SearchMediaPill>("all");
  const categoryTab = signal<SearchCategoryTab>("works");
  const inputModeIdx = signal(0);
  const presetGroupMode = signal<GroupMode>("grouped");
  const historyGroupMode = signal<GroupMode>("grouped");
  const historyHidden = signal(false);
  const filterOpen = signal(false);
  const customizing = signal(false);
  const showResults = signal(props.initialHeaderMode === "local");
  const localSortKey = signal<LocalRankingSortKey>("bookmarks");
  const localTimeRange = signal<LocalRankingTimeRangeKey>("all");
  const localTotalCount = signal(0);
  const localRunStatus = signal<LocalRankingRunStatusSnapshot | null>(null);
  const localCollecting = signal(false);
  const localRevisions = signal<readonly LocalRankingRevisionItem[]>([]);

  const queryDraft = signal("");
  const activeQuery = signal("");
  const filters = signal<SearchFilterState>({
    sortLabel: "最新",
    usersTier: "不限",
    minBookmarks: "不限",
    aiMode: "all",
    r18Mode: "all",
  });
  const activeFilterCount = () => {
    const f = filters();
    return countActiveSearchFilters({
      sortLabel:
        f.sortLabel === "最新" ? DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel : f.sortLabel === DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel ? "最新" : f.sortLabel,
      usersTier: f.usersTier,
      minBookmarks: f.minBookmarks === "不限" ? "" : f.minBookmarks,
      aiMode: f.aiMode,
      r18Mode: f.r18Mode,
    });
  };
  const resetFilters = () => {
    filters.set({
      sortLabel: "最新",
      usersTier: "不限",
      minBookmarks: "不限",
      aiMode: "all",
      r18Mode: "all",
    });
    runSearch(queryDraft(), false);
  };

  // Real presets & history state (zero hardcoded mock items)
  const presetGroups = signal<readonly PresetGroup[]>([]);
  const presetsLoading = signal(false);
  const presetsError = signal<string | null>(null);
  const activeLocalPresetId = signal<string | null>(null);

  const historyGroups = signal<readonly HistoryGroup[]>([]);
  const historyLoading = signal(false);
  const historyError = signal<string | null>(null);

  // Real search results & Rust-Core unified pagination cursor state (`NSH-49`)
  const workResults = signal<readonly PtiloOverlayArtworkData[]>([]);
  const artistResults = signal<readonly SearchArtistResult[]>([]);
  const novelResults = signal<readonly SearchNovelResult[]>([]);
  const paginationCursor = signal<TimelinePaginationCursor>(createInitialTimelineCursor("pixiv", 0));
  const nextOffset = () => paginationCursor().offset ?? null;
  const nextPage = () => paginationCursor().page ?? null;
  const nextCursor = () => paginationCursor().opaqueCursor ?? null;
  const hasMore = () => paginationCursor().hasMore;
  const searchSourceMethod = signal<string>("");
  const searchNote = signal<string | null>(null);
  const searchError = signal<string | null>(null);
  const searching = signal(false);
  const loadingMore = signal(false);
  const smartRouteHint = signal<{ kind: string; id: string } | null>(null);
  const autocompleteItems = signal<readonly AutocompleteTagItem[]>([]);

  let searchSeq = 0;
  let historySeq = 0;
  let presetsSeq = 0;
  let autocompleteSeq = 0;
  const hydrated = signal(false);

  const handleQueryDraftChange = (val: string) => {
    queryDraft.set(val);
    const trimmed = val.trim();
    const seq = ++autocompleteSeq;
    if (!trimmed || !backendStatus().ok) {
      autocompleteItems.set([]);
      return;
    }
    void fetchSearchAutocomplete(trimmed, currentSource(), 8)
      .then((items) => {
        if (seq === autocompleteSeq) autocompleteItems.set(items);
      })
      .catch(() => {
        if (seq === autocompleteSeq) autocompleteItems.set([]);
      });
  };
  const backendStatus = signal<{ ok: boolean; error?: string }>(isBackendAvailable());

  const currentSource = (): SearchSource => SOURCE_OPTIONS[sourceIdx()];

  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const dark = () => props.isDark();
  const rootBg = () => material.content(c().surface);
  const pillBg = () => c().surfaceContainer;
  const pillBorder = () => c().outlineVariant;
  const activePillBg = () => c().secondaryContainer;
  const activePillText = () => c().onSecondaryContainer;
  const searchCardBg = () => c().primaryContainer;
  const historyCardBg = () => c().tertiaryContainer;
  const textPrimary = () => c().onSurface;
  const textSecondary = () => c().onSurfaceVariant;
  const textMuted = () => c().onSurfaceVariant;
  const accentGreen = () => c().primary;
  const catTeal = () => c().onTertiaryContainer;

  const hydrateWorkCovers = (items: readonly PtiloOverlayArtworkData[], seq: number, sourceId: string) => {
    hydrateArtworkCoverUrls(items, {
      sourceId,
      isActive: () => seq === searchSeq,
      onBatch: (resolved) => {
        workResults.update((prev) =>
          prev.map((w) => {
            const cached = resolved.get(w.id);
            return cached && cached !== w.cover ? { ...w, cover: cached } : w;
          }),
        );
      },
    });
  };

  const refreshPresets = () => {
    const seq = ++presetsSeq;
    presetsLoading.set(true);
    presetsError.set(null);
    void loadSearchPresets()
      .then((res) => {
        if (seq !== presetsSeq) return;
        presetGroups.set(res.groups);
        presetsError.set(res.error ?? null);
        const currentId = activeLocalPresetId();
        const stillExists =
          Boolean(currentId) &&
          res.groups.some((g) => g.items.some((item) => item.id === currentId));
        const nextId =
          res.lastLocalRankingPresetId ??
          res.groups[0]?.items[0]?.id ??
          null;
        if (!stillExists && nextId) {
          activeLocalPresetId.set(nextId);
        }
        if (headerMode() === "local" && activeLocalPresetId() && workResults().length === 0 && !searching()) {
          runSearch(queryDraft(), false);
        }
      })
      .finally(() => {
        if (seq === presetsSeq) presetsLoading.set(false);
      });
  };

  const refreshHistory = (source: SearchSource) => {
    const seq = ++historySeq;
    historyLoading.set(true);
    historyError.set(null);
    void loadSearchHistory(source)
      .then((res) => {
        if (seq !== historySeq) return;
        historyGroups.set(res.groups);
        historyError.set(res.error ?? null);
      })
      .finally(() => {
        if (seq === historySeq) historyLoading.set(false);
      });
  };

  if (!hydrated()) {
    hydrated.set(true);
    if (backendStatus().ok) {
      refreshPresets();
      refreshHistory(currentSource());
    }
  }

  const toWorkQueryItems = (items: readonly PtiloOverlayArtworkData[]): TimelineQueryItem[] =>
    items.map((item) => ({
      id: item.id,
      artistKey: item.artistName,
      artistLabel: item.artistName,
      popularity: item.bookmarkCount,
      title: item.title,
      tags: (item.tags ?? []).map((t) => t.name),
      isAi: Boolean(item.isAi),
      isNovel: false,
    }));

  const mergeWorkPageInRust = (
    append: boolean,
    sourceKind: string,
    incoming: readonly PtiloOverlayArtworkData[],
    meta: {
      nextOffset: number | null;
      nextPage: number | null;
      nextCursor?: string | null;
      hasMore: boolean;
    },
  ) => {
    const existing = append ? workResults() : [];
    const baseCursor = append
      ? paginationCursor()
      : resetTimelineCursor(paginationCursor(), sourceKind);
    const merged = mergeTimelinePage({
      existingItems: toWorkQueryItems(existing),
      newItems: toWorkQueryItems(incoming),
      cursor: baseCursor,
      advance: {
        rawCount: incoming.length,
        nextOffset: meta.nextOffset,
        nextPage: meta.nextPage,
        nextCursor: meta.nextCursor ?? null,
        hasMore: meta.hasMore,
      },
    });
    const byId = new Map<string, PtiloOverlayArtworkData>();
    for (const item of existing) byId.set(item.id, item);
    for (const item of incoming) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    const ordered = merged.mergedIds
      .map((id) => byId.get(id))
      .filter((item): item is PtiloOverlayArtworkData => Boolean(item));
    workResults.set(ordered);
    paginationCursor.set(merged.cursor);
  };

  const runSearch = (queryText: string, append = false) => {
    if (append && (!hasMore() || loadingMore() || searching())) return;
    const trimmed = queryText.trim();
    const seq = ++searchSeq;
    const mode = headerMode();
    const source = currentSource();
    const cat = categoryTab();
    const sourceKind = mode === "local" ? "local_ranking" : source === "Pixiv" ? "pixiv" : "booru";
    if (!append) {
      queryDraft.set(trimmed);
      activeQuery.set(trimmed);
      showResults.set(true);
      searchError.set(null);
      searchNote.set(null);
      smartRouteHint.set(null);
      workResults.set([]);
      artistResults.set([]);
      novelResults.set([]);
      paginationCursor.set({ ...resetTimelineCursor(paginationCursor(), sourceKind), hasMore: false });
      searching.set(true);
    } else {
      searchError.set(null);
      loadingMore.set(true);
    }

    const avail = isBackendAvailable();

    const finish = () => {
      if (seq === searchSeq) {
        searching.set(false);
        loadingMore.set(false);
      }
    };

    if (!avail.ok) {
      backendStatus.set(avail);
      searchError.set(resolveBackendUnavailableMessage(avail.error));
      finish();
      return;
    }
    backendStatus.set({ ok: true });

    if (mode === "local") {
      const presetId = activeLocalPresetId();
      if (!presetId) {
        searchError.set("当前无可用的本地搜索预设，请先在客户端保存至少一个采集预设。");
        finish();
        return;
      }
      void executeLocalRankingSearch({
        presetId,
        keyword: trimmed,
        filters: filters(),
        mediaPill: mediaPill(),
        sortKey: localSortKey(),
        timeRange: localTimeRange(),
        offset: append ? (nextOffset() ?? 0) : 0,
      })
        .then((res) => {
          if (seq !== searchSeq) return;
          mergeWorkPageInRust(append, "local_ranking", res.items, {
            nextOffset: res.nextOffset,
            nextPage: null,
            nextCursor: null,
            hasMore: res.hasMore,
          });
          if (typeof res.totalCount === "number") {
            localTotalCount.set(res.totalCount);
          } else if (!append) {
            localTotalCount.set(res.items.length);
          }
          searchSourceMethod.set(res.sourceMethod);
          hydrateWorkCovers(res.items, seq, "pixiv");
        })
        .catch((err) => {
          if (seq !== searchSeq) return;
          searchError.set(formatSearchErrorMessage(err));
        })
        .finally(finish);
      void getLocalRankingRunStatus(presetId).then((st) => {
        if (seq !== searchSeq) return;
        localRunStatus.set(st);
        localCollecting.set(
          Boolean(
            st &&
              (st.status === "DISCOVERING" ||
                st.status === "UPDATING" ||
                st.status === "QUEUED"),
          ),
        );
      });
      return;
    }

    if (cat === "artist") {
      void executeArtistsSearch({
        query: trimmed,
        source,
        offset: append ? (nextOffset() ?? 0) : 0,
        cursor: append ? nextCursor() : null,
        recordHistory: !append,
        onHistoryError: (err) => historyError.set(err),
      })
        .then((res) => {
          if (seq !== searchSeq) return;
          if (res.unsupported) {
            searchError.set(res.reason ?? "当前图源不支持画师检索。");
            return;
          }
          artistResults.set(append ? [...artistResults(), ...res.items] : res.items);
          paginationCursor.set({
            ...paginationCursor(),
            offset: res.nextOffset,
            opaqueCursor: res.nextCursor ?? null,
            hasMore: res.hasMore,
          });
          searchSourceMethod.set("search.users");
          if (!append) refreshHistory(source);
        })
        .catch((err) => {
          if (seq !== searchSeq) return;
          searchError.set(formatSearchErrorMessage(err));
        })
        .finally(finish);
      return;
    }

    if (cat === "novel") {
      void executeNovelsSearch({
        query: trimmed,
        source,
        filters: filters(),
        offset: append ? (nextOffset() ?? 0) : 0,
        cursor: append ? nextCursor() : null,
        recordHistory: !append,
        onHistoryError: (err) => historyError.set(err),
      })
        .then((res) => {
          if (seq !== searchSeq) return;
          if (res.unsupported) {
            searchError.set(res.reason ?? "当前图源不支持小说检索。");
            return;
          }
          novelResults.set(append ? [...novelResults(), ...res.items] : res.items);
          paginationCursor.set({
            ...paginationCursor(),
            offset: res.nextOffset,
            opaqueCursor: res.nextCursor ?? null,
            hasMore: res.hasMore,
          });
          searchSourceMethod.set("search.novels");
          if (!append) refreshHistory(source);
        })
        .catch((err) => {
          if (seq !== searchSeq) return;
          searchError.set(formatSearchErrorMessage(err));
        })
        .finally(finish);
      return;
    }

    void executeWorksSearch({
      query: trimmed,
      source,
      mediaPill: mediaPill(),
      inputMode: INPUT_MODES[inputModeIdx()],
      filters: filters(),
      offset: append ? (nextOffset() ?? 0) : 0,
      page: append ? (nextPage() ?? 1) : 1,
      cursor: append ? nextCursor() : null,
      recordHistory: !append,
      onHistoryError: (err) => historyError.set(err),
    })
      .then((res) => {
        if (seq !== searchSeq) return;
        mergeWorkPageInRust(append, sourceKind, res.items, {
          nextOffset: res.nextOffset,
          nextPage: res.nextPage,
          nextCursor: res.nextCursor ?? null,
          hasMore: res.hasMore,
        });
        searchSourceMethod.set(res.sourceMethod);
        searchNote.set(res.note ?? null);
        smartRouteHint.set(res.smartRoute ?? null);
        hydrateWorkCovers(res.items, seq, sourceToProviderId(source));
        if (!append) refreshHistory(source);
      })
      .catch((err) => {
        if (seq !== searchSeq) return;
        searchError.set(formatSearchErrorMessage(err));
      })
      .finally(finish);
  };

  if (props.initialQuery?.trim()) {
    runSearch(props.initialQuery, false);
    props.onInitialQueryUsed?.();
  }

  const recheckBackendAndRefresh = () => {
    const avail = isBackendAvailable();
    backendStatus.set(avail);
    if (avail.ok) {
      refreshPresets();
      refreshHistory(currentSource());
      if (showResults() || headerMode() === "local") {
        runSearch(activeQuery(), false);
      }
    } else if (showResults() || headerMode() === "local") {
      searchError.set(resolveBackendUnavailableMessage(avail.error));
    }
  };

  const openResult = (id:string, page?: number) => {
    const match = workResults().find(item=>item.id===id);
    const live = match && "pageUrls" in match && "sourceLabel" in match ? match as LivePtiloArtwork : undefined;
    props.onOpenDetail(id, live, page);
  };

  const openReader = (id: string, page?: number) => {
    const match = workResults().find(item => item.id === id);
    const live = match && "pageUrls" in match && "sourceLabel" in match ? match as LivePtiloArtwork : undefined;
    if (live && props.onOpenReader) {
      props.onOpenReader(live, page);
      return;
    }
    props.onOpenDetail(id, live, page);
  };

  const selectSource = (nextIdx: number) => {
    sourceIdx.set(nextIdx);
    const src = SOURCE_OPTIONS[nextIdx];
    refreshHistory(src);
    if (showResults() && headerMode() === "search") {
      runSearch(activeQuery(), false);
    }
  };

  const selectMediaPill = (id: SearchMediaPill) => {
    mediaPill.set(id);
    if (id === "novel") {
      categoryTab.set("novel");
    } else if (categoryTab() === "novel") {
      categoryTab.set("works");
    }
    if (showResults()) {
      runSearch(activeQuery(), false);
    }
  };

  const selectCategoryTab = (id: SearchCategoryTab) => {
    categoryTab.set(id);
    if (id === "novel") {
      mediaPill.set("novel");
    } else if (mediaPill() === "novel") {
      mediaPill.set("all");
    }
    if (showResults()) {
      runSearch(activeQuery(), false);
    }
  };

  const switchHeaderMode = (mode: SearchHeaderMode) => {
    headerMode.set(mode);
    if (mode === "local") {
      showResults.set(true);
      runSearch(queryDraft(), false);
    }
  };

  return (
    <View class="flex-1 flex-row relative" style={{ backgroundColor: rootBg() }}>
      {/* ============ MAIN SEARCH COLUMN ============ */}
      <View class="flex-1 flex-col overflow-hidden">
        <SiteTitle>
          <SearchBoardHeader
            compact={props.compact}
            isDark={dark()}
            headerMode={headerMode()}
            source={currentSource()}
            mediaPill={mediaPill()}
            sortLabel={filters().sortLabel}
            activeFilterCount={activeFilterCount()}
            filterOpen={filterOpen()}
            rootBg={rootBg()}
            activePillBg={activePillBg()}
            activePillText={activePillText()}
            textPrimary={textPrimary()}
            accentGreen={accentGreen()}
            onPressBack={() => {
              if (showResults() || headerMode() === "local") {
                showResults.set(false);
                headerMode.set("search");
              } else if (props.onPressBack) {
                props.onPressBack();
              }
            }}
            customizing={customizing()}
            zoneConfig={() => props.sharedStore?.resolveTopBarConfigForPage("search")}
            topBarBubble={props.topBarBubble}
            onOpenSettings={props.onOpenSettings}
            onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
            onToggleCustomizing={() => customizing.update((v) => !v)}
            onToggleTheme={props.onToggleTheme}
            onRefreshBoard={recheckBackendAndRefresh}
            onSwitchHeaderMode={switchHeaderMode}
            onToggleFilter={() => filterOpen.update((v) => !v)}
            onOpenFilter={() => filterOpen.set(true)}
            onCycleSource={() => selectSource((sourceIdx() + 1) % SOURCE_OPTIONS.length)}
            onSelectMediaPill={selectMediaPill}
          />
        </SiteTitle>

        {/* Scrollable Content */}
        <SiteScroll class="flex-1">
          <PageTopBoard page="search" hideTriggerWhenEmpty={true} />
          <View class="px-[16px] pb-[28px] gap-[14px]">
            {headerMode() === "local" ? (
              <LocalRankingBoardPane
                compact={props.compact}
                isDark={dark}
                presetGroups={presetGroups()}
                activePresetId={activeLocalPresetId()}
                totalCount={localTotalCount()}
                queryDraft={queryDraft()}
                sortKey={localSortKey()}
                timeRange={localTimeRange()}
                activeFilterCount={activeFilterCount()}
                searching={searching()}
                loadingMore={loadingMore()}
                searchError={searchError()}
                hasMore={hasMore()}
                workResults={workResults()}
                runStatus={localRunStatus()}
                collecting={localCollecting()}
                revisions={localRevisions()}
                bookmarkedIds={props.bookmarkedIds}
                mobileCardWidth={props.mobileCardWidth}
                mobileCardHeight={props.mobileCardHeight}
                cardMinWidthDp={props.sharedStore?.cardMinWidthDp()}
                gridSpacing={props.sharedStore?.cardGridSpacingDp()}
                densityOffset={props.sharedStore?.cardDensityOffset()}
                onSelectPreset={(presetId) => {
                  activeLocalPresetId.set(presetId);
                  void markSearchPresetRead(presetId);
                  runSearch(queryDraft(), false);
                }}
                onCollectPrimary={() => {
                  const presetId = activeLocalPresetId();
                  if (!presetId) {
                    searchError.set("当前无可用的本地搜索预设，请先在客户端保存至少一个采集预设。");
                    return;
                  }
                  const isActiveStatus = (status?: string | null) =>
                    status === "DISCOVERING" || status === "UPDATING" || status === "QUEUED";
                  const syncRunStatus = () =>
                    getLocalRankingRunStatus(presetId).then((st) => {
                      localRunStatus.set(st);
                      localCollecting.set(Boolean(st && isActiveStatus(st.status)));
                      return st;
                    });
                  searchError.set(null);
                  if (localCollecting()) {
                    void controlLocalRankingRun(presetId, "pause")
                      .then(() => syncRunStatus())
                      .catch((err) => {
                        searchError.set(formatSearchErrorMessage(err));
                      });
                  } else if (localRunStatus()?.status === "PAUSED") {
                    localCollecting.set(true);
                    void controlLocalRankingRun(presetId, "resume")
                      .then(() => syncRunStatus())
                      .then(() => {
                        refreshPresets();
                        runSearch(queryDraft(), false);
                      })
                      .catch((err) => {
                        localCollecting.set(false);
                        searchError.set(formatSearchErrorMessage(err));
                      });
                  } else {
                    localCollecting.set(true);
                    void collectLocalRanking({ presetId, mode: "incremental" })
                      .then(() => syncRunStatus())
                      .then(() => {
                        refreshPresets();
                        runSearch(queryDraft(), false);
                      })
                      .catch((err) => {
                        localCollecting.set(false);
                        searchError.set(formatSearchErrorMessage(err));
                      });
                  }
                }}
                onCancelRun={() => {
                  const presetId = activeLocalPresetId();
                  if (!presetId) {
                    searchError.set("当前无可用的本地搜索预设，请先在客户端保存至少一个采集预设。");
                    return;
                  }
                  searchError.set(null);
                  void controlLocalRankingRun(presetId, "cancel")
                    .then(() => getLocalRankingRunStatus(presetId))
                    .then((st) => {
                      localRunStatus.set(st);
                      localCollecting.set(false);
                    })
                    .catch((err) => {
                      searchError.set(formatSearchErrorMessage(err));
                    });
                }}
                onClearLocalRanking={() => {
                  const presetId = activeLocalPresetId();
                  if (!presetId) {
                    searchError.set("当前无可用的本地搜索预设，请先在客户端保存至少一个采集预设。");
                    return;
                  }
                  searchError.set(null);
                  void clearLocalRanking(presetId)
                    .then(() => {
                      workResults.set([]);
                      localTotalCount.set(0);
                      refreshPresets();
                    })
                    .catch((err) => {
                      searchError.set(formatSearchErrorMessage(err));
                    });
                }}
                onLoadRevisions={() => {
                  const presetId = activeLocalPresetId();
                  if (!presetId) {
                    searchError.set("当前无可用的本地搜索预设，请先在客户端保存至少一个采集预设。");
                    return;
                  }
                  searchError.set(null);
                  void listLocalRankingRevisions(presetId)
                    .then((revs) => {
                      localRevisions.set(revs);
                    })
                    .catch((err) => {
                      searchError.set(formatSearchErrorMessage(err));
                    });
                }}
                onBackToBoard={() => {
                  showResults.set(false);
                  headerMode.set("search");
                }}
                onRefresh={recheckBackendAndRefresh}
                onDraftChange={(v) => queryDraft.set(v)}
                onSubmit={(v) => runSearch(v, false)}
                onClearQuery={() => {
                  queryDraft.set("");
                  activeQuery.set("");
                  runSearch("", false);
                }}
                onSelectSort={(sort) => {
                  localSortKey.set(sort);
                  runSearch(queryDraft(), false);
                }}
                onSelectTimeRange={(range) => {
                  localTimeRange.set(range);
                  runSearch(queryDraft(), false);
                }}
                onOpenFilter={() => filterOpen.set(true)}
                onResetFilters={() => {
                  localTimeRange.set("all");
                  queryDraft.set("");
                  activeQuery.set("");
                  resetFilters();
                }}
                onLoadMore={() => runSearch(activeQuery(), true)}
                onOpenArtist={props.onOpenArtist}
                onOpenDetail={openResult}
                onOpenReader={openReader}
                onPreview={openResult}
                onToggleBookmark={props.onToggleBookmark}
                onQuickDownload={(art) => {
                  if ("pageUrls" in art && "sourceLabel" in art) {
                    void downloadArtwork(art as LivePtiloArtwork);
                  }
                }}
              />
            ) : showResults() ? (
              <SearchResultsPane
                compact={props.compact}
                isDark={dark}
                headerMode={headerMode()}
                categoryTab={categoryTab()}
                source={currentSource()}
                activeQuery={activeQuery()}
                queryDraft={queryDraft()}
                activeLocalPresetId={activeLocalPresetId()}
                searchSourceMethod={searchSourceMethod()}
                searchNote={searchNote()}
                smartRouteHint={smartRouteHint()}
                searching={searching()}
                loadingMore={loadingMore()}
                searchError={searchError()}
                hasMore={hasMore()}
                workResults={workResults()}
                artistResults={artistResults()}
                novelResults={novelResults()}
                bookmarkedIds={props.bookmarkedIds}
                mobileCardWidth={props.mobileCardWidth}
                mobileCardHeight={props.mobileCardHeight}
                cardMinWidthDp={props.sharedStore?.cardMinWidthDp()}
                gridSpacing={props.sharedStore?.cardGridSpacingDp()}
                densityOffset={props.sharedStore?.cardDensityOffset()}
                colors={{
                  pillBg: pillBg(),
                  pillBorder: pillBorder(),
                  activePillBg: activePillBg(),
                  activePillText: activePillText(),
                  textPrimary: textPrimary(),
                  textSecondary: textSecondary(),
                  textMuted: textMuted(),
                  accentGreen: accentGreen(),
                }}
                onBackToBoard={() => {
                  showResults.set(false);
                  headerMode.set("search");
                }}
                onRefresh={recheckBackendAndRefresh}
                onDraftChange={(v) => queryDraft.set(v)}
                onSubmit={(v) => runSearch(v, false)}
                onClear={() => {
                  queryDraft.set("");
                  activeQuery.set("");
                }}
                onLoadMore={() => runSearch(activeQuery(), true)}
                activeFilterCount={activeFilterCount()}
                onResetFilters={resetFilters}
                onOpenArtist={props.onOpenArtist} onOpenNovel={props.onOpenNovel}
                onOpenDetail={openResult}
                onOpenReader={openReader}
                onPreview={openResult}
                onToggleBookmark={props.onToggleBookmark}
                resolvePreview={resolveCachedImageUrl}
              />
            ) : (
              <SearchBoardMainContent
                compact={props.compact}
                customizing={customizing()}
                backendStatus={backendStatus()}
                categoryTab={categoryTab()}
                queryDraft={queryDraft()}
                inputModeIdx={inputModeIdx()}
                currentSource={currentSource()}
                filters={filters()}
                activeFilterCount={activeFilterCount()}
                autocompleteItems={autocompleteItems()}
                presetGroupMode={presetGroupMode()}
                presetsLoading={presetsLoading()}
                presetsError={presetsError()}
                presetGroups={presetGroups()}
                activePresetId={activeLocalPresetId()}
                historyGroupMode={historyGroupMode()}
                historyHidden={historyHidden()}
                historyLoading={historyLoading()}
                historyError={historyError()}
                historyGroups={historyGroups()}
                colors={{
                  pillBg: pillBg(),
                  pillBorder: pillBorder(),
                  activePillBg: activePillBg(),
                  activePillText: activePillText(),
                  searchCardBg: searchCardBg(),
                  historyCardBg: historyCardBg(),
                  textPrimary: textPrimary(),
                  textSecondary: textSecondary(),
                  textMuted: textMuted(),
                  accentGreen: accentGreen(),
                  catTeal: catTeal(),
                }}
                onToggleCustomizing={() => customizing.update((v) => !v)}
                onRecheckBackend={recheckBackendAndRefresh}
                onSelectCategoryTab={selectCategoryTab}
                onQueryDraftChange={handleQueryDraftChange}
                onRunSearch={(v) => {
                  autocompleteItems.set([]);
                  runSearch(v, false);
                }}
                onSelectInputMode={(idx) => inputModeIdx.set(idx)}
                onResetFilters={resetFilters}
                onOpenFilter={() => filterOpen.set(true)}
                onTogglePresetGroupMode={() =>
                  presetGroupMode.update((m) => (m === "grouped" ? "timeline" : "grouped"))
                }
                onRefreshPresets={refreshPresets}
                onSaveCurrentPreset={() => {
                  const q = queryDraft().trim() || activeQuery().trim();
                  if (!q) {
                    presetsError.set("请先输入搜索关键词再保存预设。");
                    return;
                  }
                  presetsError.set(null);
                  void saveSearchPreset({
                    name: q,
                    query: q,
                    providerId: sourceToProviderId(currentSource()),
                  })
                    .then((res) => {
                      if (!res.ok) {
                        presetsError.set(res.error ?? "保存预设失败。");
                        return;
                      }
                      refreshPresets();
                    })
                    .catch((err) => presetsError.set(formatSearchErrorMessage(err)));
                }}
                onDeletePreset={(id) => {
                  presetsError.set(null);
                  void deleteSearchPreset(id)
                    .then((res) => {
                      if (!res.ok) {
                        presetsError.set(res.error ?? "删除预设失败。");
                        return;
                      }
                      if (activeLocalPresetId() === id) activeLocalPresetId.set(null);
                      refreshPresets();
                    })
                    .catch((err) => presetsError.set(formatSearchErrorMessage(err)));
                }}
                onReorderPreset={(id, direction) => {
                  const orderedIds = presetGroups()
                    .reduce<string[]>((acc, g) => acc.concat(g.items.map((it) => it.id)), []);
                  const idx = orderedIds.indexOf(id);
                  if (idx < 0) return;
                  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
                  if (targetIdx < 0 || targetIdx >= orderedIds.length) return;
                  const nextIds = [...orderedIds];
                  const [moved] = nextIds.splice(idx, 1);
                  nextIds.splice(targetIdx, 0, moved);
                  presetsError.set(null);
                  void reorderSearchPresets(nextIds)
                    .then((res) => {
                      if (!res.ok) {
                        presetsError.set(res.error ?? "调整预设顺序失败。");
                        return;
                      }
                      refreshPresets();
                    })
                    .catch((err) => presetsError.set(formatSearchErrorMessage(err)));
                }}
                onSelectPreset={(id, query) => {
                  activeLocalPresetId.set(id);
                  void markSearchPresetRead(id).then((res) => {
                    if (res.ok) refreshPresets();
                  });
                  runSearch(query, false);
                }}
                onToggleHistoryGroupMode={() =>
                  historyGroupMode.update((m) => (m === "grouped" ? "timeline" : "grouped"))
                }
                onToggleHistoryHidden={() => historyHidden.update((v) => !v)}
                onClearHistory={() => {
                  historyError.set(null);
                  void clearHistoryTerms(currentSource())
                    .then(() => refreshHistory(currentSource()))
                    .catch((err) => historyError.set(formatSearchErrorMessage(err)));
                }}
                onRefreshHistory={() => refreshHistory(currentSource())}
                onRemoveHistoryTerm={(label) => {
                  historyError.set(null);
                  void removeHistoryTerm(currentSource(), label)
                    .then(() => refreshHistory(currentSource()))
                    .catch((err) => historyError.set(formatSearchErrorMessage(err)));
                }}
                onTogglePinHistoryTerm={(label) => {
                  historyError.set(null);
                  void togglePinHistoryTerm(currentSource(), label)
                    .then(() => refreshHistory(currentSource()))
                    .catch((err) => historyError.set(formatSearchErrorMessage(err)));
                }}
              />
            )}
          </View>
        </SiteScroll>
      </View>

      {!props.compact && headerMode() !== "local" ? (
        <SearchBoardPreviewPane artwork={null} activePage={0} onPreview={(id, page) => openResult(id, page)} isDark={dark} bookmarkedIds={props.bookmarkedIds} sidePaneBg={c().surfaceContainerLow} pillBorder={pillBorder()} textPrimary={textPrimary()} textMuted={textMuted()} onToggleBookmark={props.onToggleBookmark} onOpenDetail={(id, page) => openResult(id, page)} />
      ) : null}
      {filterOpen() ? (
        <SearchFilterDialog open={filterOpen()} filters={filters()} onChange={(next) => filters.set(next)} onClose={() => filterOpen.set(false)} onApply={() => { filterOpen.set(false); runSearch(queryDraft(), false); }} textPrimary={textPrimary()} textSecondary={textSecondary()} />
      ) : null}
    </View>
  );
}
