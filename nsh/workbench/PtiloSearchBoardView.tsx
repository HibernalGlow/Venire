/**
 * Ptilo Search Super Board ("搜索小组件看板") — real Rust backend wiring (`searchBackend.ts`).
 * Uses locked `nsh-m3@0.3.3` components for generic inputs, buttons, chips, progress indicators, and dialogs.
 * Zero hardcoded mock presets, zero mock history, zero silent fallback to unrelated recommend feeds.
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, SearchBar } from "nsh-m3";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../packages/venire-ui/src/components/cards";
import { useVenireExpressiveTheme } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  clearHistoryTerms,
  executeArtistsSearch,
  executeLocalRankingSearch,
  executeNovelsSearch,
  executeWorksSearch,
  formatSearchErrorMessage,
  isBackendAvailable,
  loadSearchHistory,
  loadSearchPresets,
  removeHistoryTerm,
  resolveBackendUnavailableMessage,
  SOURCE_OPTIONS,
  togglePinHistoryTerm,
  type GroupMode,
  type HistoryGroup,
  type PresetGroup,
  type SearchArtistResult,
  type SearchCategoryTab,
  type SearchFilterState,
  type SearchHeaderMode,
  type SearchInputMode,
  type SearchMediaPill,
  type SearchNovelResult,
  type SearchSource,
} from "./search/searchBackend";
import { SearchFilterDialog } from "./search/SearchFilterDialog";
import { SearchIcon } from "./search/SearchIcons";
import { SearchResultsPane } from "./search/SearchResultsPane";

export interface PtiloSearchBoardViewProps {
  compact: boolean;
  isDark: () => boolean;
  onToggleTheme: () => void;
  onPressBack?: () => void;
  artworks: () => readonly PtiloOverlayArtworkData[];
  bookmarkedIds: () => readonly string[];
  onToggleBookmark: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onSearchRemote?: (opts: {
    query: string;
    source: string;
    mediaPill: SearchMediaPill;
    sortLabel: string;
  }) => Promise<readonly PtiloOverlayArtworkData[]>;
  mobileCardWidth: () => number;
  mobileCardHeight: () => number;
}

const MEDIA_PILLS: readonly { id: SearchMediaPill; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
];

const CATEGORY_TABS: readonly { id: SearchCategoryTab; label: string }[] = [
  { id: "works", label: "作品" },
  { id: "artist", label: "画师" },
  { id: "novel", label: "小说" },
];

const INPUT_MODES: readonly SearchInputMode[] = ["智能", "精确", "画师", "ID"];

export function PtiloSearchBoardView(props: PtiloSearchBoardViewProps) {
  const headerMode = signal<SearchHeaderMode>("search");
  const sourceIdx = signal(0);
  const mediaPill = signal<SearchMediaPill>("all");
  const categoryTab = signal<SearchCategoryTab>("works");
  const inputModeIdx = signal(0);
  const presetGroupMode = signal<GroupMode>("grouped");
  const historyGroupMode = signal<GroupMode>("grouped");
  const historyHidden = signal(false);
  const filterOpen = signal(false);
  const customizing = signal(false);
  const showResults = signal(false);

  const queryDraft = signal("");
  const activeQuery = signal("");
  const filters = signal<SearchFilterState>({
    sortLabel: "最新",
    usersTier: "不限",
    minBookmarks: "不限",
    aiMode: "all",
    r18Mode: "all",
  });

  // Real presets & history state (zero hardcoded mock items)
  const presetGroups = signal<readonly PresetGroup[]>([]);
  const presetsLoading = signal(false);
  const presetsError = signal<string | null>(null);
  const activeLocalPresetId = signal<string | null>(null);

  const historyGroups = signal<readonly HistoryGroup[]>([]);
  const historyLoading = signal(false);
  const historyError = signal<string | null>(null);

  // Real search results & pagination state
  const workResults = signal<readonly PtiloOverlayArtworkData[]>([]);
  const artistResults = signal<readonly SearchArtistResult[]>([]);
  const novelResults = signal<readonly SearchNovelResult[]>([]);
  const nextOffset = signal<number | null>(null);
  const nextPage = signal<number | null>(null);
  const nextCursor = signal<string | null>(null);
  const hasMore = signal(false);
  const searchSourceMethod = signal<string>("");
  const searchNote = signal<string | null>(null);
  const searchError = signal<string | null>(null);
  const searching = signal(false);
  const loadingMore = signal(false);
  const smartRouteHint = signal<{ kind: string; id: string } | null>(null);
  const previewArtworkId = signal<string | null>(null);

  let searchSeq = 0;
  let historySeq = 0;
  let presetsSeq = 0;
  const hydrated = signal(false);
  const backendStatus = signal<{ ok: boolean; error?: string }>(isBackendAvailable());

  const currentSource = (): SearchSource => SOURCE_OPTIONS[sourceIdx()];

  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const dark = () => props.isDark();
  const rootBg = () => c().surface;
  const sidePaneBg = () => c().surfaceContainerLow;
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

  const refreshPresets = () => {
    const seq = ++presetsSeq;
    presetsLoading.set(true);
    presetsError.set(null);
    void loadSearchPresets()
      .then((res) => {
        if (seq !== presetsSeq) return;
        presetGroups.set(res.groups);
        presetsError.set(res.error ?? null);
        if (res.lastLocalRankingPresetId) {
          activeLocalPresetId.set(res.lastLocalRankingPresetId);
        } else {
          const firstPreset = res.groups[0]?.items[0];
          if (firstPreset) activeLocalPresetId.set(firstPreset.id);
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

  const runSearch = (queryText: string, append = false) => {
    if (append && (!hasMore() || loadingMore() || searching())) return;
    const trimmed = queryText.trim();
    const seq = ++searchSeq;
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
      nextOffset.set(null);
      nextPage.set(null);
      nextCursor.set(null);
      hasMore.set(false);
      searching.set(true);
    } else {
      searchError.set(null);
      loadingMore.set(true);
    }

    const mode = headerMode();
    const source = currentSource();
    const cat = categoryTab();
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
        offset: append ? (nextOffset() ?? 0) : 0,
      })
        .then((res) => {
          if (seq !== searchSeq) return;
          workResults.set(append ? [...workResults(), ...res.items] : res.items);
          nextOffset.set(res.nextOffset);
          nextPage.set(null);
          nextCursor.set(null);
          hasMore.set(res.hasMore);
          searchSourceMethod.set(res.sourceMethod);
        })
        .catch((err) => {
          if (seq !== searchSeq) return;
          searchError.set(formatSearchErrorMessage(err));
        })
        .finally(finish);
      return;
    }

    if (cat === "artist") {
      void executeArtistsSearch({
        query: trimmed,
        source,
        offset: append ? (nextOffset() ?? 0) : 0,
        cursor: append ? nextCursor() : null,
        recordHistory: !append,
      })
        .then((res) => {
          if (seq !== searchSeq) return;
          if (res.unsupported) {
            searchError.set(res.reason ?? "当前图源不支持画师检索。");
            return;
          }
          artistResults.set(append ? [...artistResults(), ...res.items] : res.items);
          nextOffset.set(res.nextOffset);
          nextCursor.set(res.nextCursor ?? null);
          hasMore.set(res.hasMore);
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
      })
        .then((res) => {
          if (seq !== searchSeq) return;
          if (res.unsupported) {
            searchError.set(res.reason ?? "当前图源不支持小说检索。");
            return;
          }
          novelResults.set(append ? [...novelResults(), ...res.items] : res.items);
          nextOffset.set(res.nextOffset);
          nextCursor.set(res.nextCursor ?? null);
          hasMore.set(res.hasMore);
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
    })
      .then((res) => {
        if (seq !== searchSeq) return;
        workResults.set(append ? [...workResults(), ...res.items] : res.items);
        nextOffset.set(res.nextOffset);
        nextPage.set(res.nextPage);
        nextCursor.set(res.nextCursor ?? null);
        hasMore.set(res.hasMore);
        searchSourceMethod.set(res.sourceMethod);
        searchNote.set(res.note ?? null);
        smartRouteHint.set(res.smartRoute ?? null);
        if (!append) refreshHistory(source);
      })
      .catch((err) => {
        if (seq !== searchSeq) return;
        searchError.set(formatSearchErrorMessage(err));
      })
      .finally(finish);
  };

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

  const previewArtwork = () => {
    const id = previewArtworkId();
    if (!id) return null;
    return workResults().find((a) => a.id === id) ?? null;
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
        {/* Top Header */}
        <View
          class={
            props.compact
              ? "px-[14px] pb-[8px] gap-[10px]"
              : "px-[18px] pt-[12px] pb-[10px] gap-[10px]"
          }
          style={{ paddingTop: props.compact ? 42 : 12, backgroundColor: rootBg() }}
        >
          {/* Row 1: Title + Mobile controls */}
          <View class="flex-row items-center justify-between gap-[8px]">
            <View class="flex-row items-center gap-[10px]">
              {props.compact ? (
                <View
                  role="button"
                  onPress={() => {
                    if (showResults() || headerMode() === "local") {
                      showResults.set(false);
                      headerMode.set("search");
                    } else if (props.onPressBack) {
                      props.onPressBack();
                    }
                  }}
                  class="w-[32px] h-[32px] rounded-full items-center justify-center"
                  style={{ backgroundColor: activePillBg() }}
                >
                  <SearchIcon kind="back" color={activePillText()} size={15} />
                </View>
              ) : (
                <SearchIcon kind="clover" color={accentGreen()} size={22} />
              )}
              <Text
                class="text-[20px] leading-[24px] font-extrabold"
                style={{ color: textPrimary() }}
              >
                搜索
              </Text>
            </View>

            {props.compact ? (
              <Button
                variant="tonal"
                size="extraSmall"
                label={dark() ? "浅色" : "深色"}
                onPress={props.onToggleTheme}
              />
            ) : null}
          </View>

          {/* Row 2: Mode Segmented (`搜索`/`本地`) + Filter Button */}
          <View class="flex-row items-center justify-between gap-[8px]">
            <View class="flex-row items-center gap-[6px]">
              <Chip
                variant="filter"
                label="在线搜索"
                selected={headerMode() === "search"}
                onPress={() => switchHeaderMode("search")}
              />
              <Chip
                variant="filter"
                label="本地采集"
                selected={headerMode() === "local"}
                onPress={() => switchHeaderMode("local")}
              />
            </View>

            <View class="flex-row items-center gap-[6px]">
              <Chip
                variant="assist"
                label={`筛选 · ${filters().sortLabel}`}
                selected={filterOpen()}
                onPress={() => filterOpen.update((v) => !v)}
              />
            </View>
          </View>

          {/* Row 3: Single-row Source + Media Lens Strip */}
          <Scroll horizontal={true}>
            <View class="flex-row items-center gap-[7px]">
              <Chip
                variant="assist"
                label="图源"
                onPress={() => filterOpen.set(true)}
              />
              <Chip
                variant="filter"
                label={currentSource()}
                selected={true}
                onPress={() => selectSource((sourceIdx() + 1) % SOURCE_OPTIONS.length)}
              />
              {MEDIA_PILLS.map((item) => (
                <Chip
                  variant="filter"
                  label={item.label}
                  selected={mediaPill() === item.id}
                  onPress={() => selectMediaPill(item.id)}
                />
              ))}
            </View>
          </Scroll>
        </View>

        {/* Scrollable Content */}
        <Scroll class="flex-1">
          <View class="px-[16px] pb-[28px] gap-[14px]">
            {showResults() || headerMode() === "local" ? (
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
                onOpenDetail={props.onOpenDetail}
                onPreview={(id) => previewArtworkId.set(id)}
                onToggleBookmark={props.onToggleBookmark}
              />
            ) : (
              /* ============ SUPER BOARD (`搜索小组件看板`) ============ */
              <View class="flex-col gap-[14px]">
                <View class="flex-row items-center justify-between">
                  <Text
                    class="text-[15px] leading-[20px] font-extrabold"
                    style={{ color: textPrimary() }}
                  >
                    搜索小组件看板
                  </Text>
                  <Button
                    variant="text"
                    size="extraSmall"
                    label={customizing() ? "完成布局" : "定制布局"}
                    onPress={() => customizing.update((v) => !v)}
                  />
                </View>

                {!backendStatus().ok ? (
                  <Card
                    variant="outlined"
                    testID="search-board-offline-banner"
                    style={{
                      backgroundColor: pillBg(),
                      borderColor: pillBorder(),
                      borderRadius: 16,
                      padding: 14,
                      rowGap: 8,
                    }}
                  >
                    <View class="flex-row items-center justify-between gap-[10px]">
                      <View class="flex-col gap-[2px]" style={{ flex: 1, minWidth: 0 }}>
                        <Text class="text-[13px] font-bold" style={{ color: textPrimary() }}>
                          离线降级提示 · Rust 后端暂不可用
                        </Text>
                        <Text class="text-[11.5px]" style={{ color: textSecondary() }}>
                          {resolveBackendUnavailableMessage(backendStatus().error)}
                        </Text>
                      </View>
                      <Button
                        variant="tonal"
                        size="extraSmall"
                        label="重新检测后端"
                        accessibilityLabel="重新检测 Rust 后端连接状态"
                        onPress={recheckBackendAndRefresh}
                      />
                    </View>
                  </Card>
                ) : null}

                {/* Category Tabs (`作品` / `画师` / `小说`) */}
                <View class="flex-row items-center gap-[8px]">
                  {CATEGORY_TABS.map((tab) => (
                    <Chip
                      variant="filter"
                      label={tab.label}
                      selected={categoryTab() === tab.id}
                      onPress={() => selectCategoryTab(tab.id)}
                    />
                  ))}
                </View>

                {/* Main Search Input Card */}
                <View
                  class="rounded-[20px] p-[14px] gap-[10px]"
                  style={{ backgroundColor: searchCardBg() }}
                >
                  <SearchBar
                    value={queryDraft()}
                    placeholder={
                      categoryTab() === "artist"
                        ? "输入画师昵称或 ID..."
                        : categoryTab() === "novel"
                          ? "输入小说标签或标题..."
                          : "输入标签、作品名、画师或作品 ID..."
                    }
                    clearable={true}
                    onChange={(e) => queryDraft.set(e.value)}
                    onSubmit={(e) => runSearch(e.value, false)}
                    onClear={() => queryDraft.set("")}
                  />
                  <View class="flex-row items-center justify-between flex-wrap gap-[8px]">
                    <View class="flex-row items-center gap-[6px] flex-wrap">
                      {INPUT_MODES.map((m, idx) => (
                        <Chip
                          variant="filter"
                          label={m}
                          selected={inputModeIdx() === idx}
                          onPress={() => inputModeIdx.set(idx)}
                        />
                      ))}
                    </View>
                    <Button
                      variant="filled"
                      size="small"
                      label="搜索"
                      onPress={() => runSearch(queryDraft(), false)}
                    />
                  </View>
                </View>

                {/* Local Search Presets Card (real `search.presets.list`) */}
                <View
                  class="rounded-[18px] p-[14px] gap-[10px]"
                  style={{
                    backgroundColor: pillBg(),
                    borderWidth: 1,
                    borderColor: pillBorder(),
                  }}
                >
                  <View class="flex-row items-center justify-between">
                    <Text class="text-[13.5px] font-extrabold" style={{ color: textPrimary() }}>
                      搜索预设
                    </Text>
                    <View class="flex-row items-center gap-[6px]">
                      <Button
                        variant="text"
                        size="extraSmall"
                        label={presetGroupMode() === "grouped" ? "分组" : "时间线"}
                        onPress={() =>
                          presetGroupMode.update((m) => (m === "grouped" ? "timeline" : "grouped"))
                        }
                      />
                      <Button
                        variant="text"
                        size="extraSmall"
                        label="刷新"
                        onPress={refreshPresets}
                      />
                    </View>
                  </View>

                  {presetsLoading() ? (
                    <Text class="text-[12px]" style={{ color: textSecondary() }}>
                      正在读取本地预设...
                    </Text>
                  ) : presetsError() ? (
                    <View class="flex-row items-center justify-between gap-[8px]">
                      <Text class="text-[12px]" style={{ color: textSecondary(), flex: 1, minWidth: 0 }}>
                        读取预设失败：{presetsError()}
                      </Text>
                      <Button
                        variant="text"
                        size="extraSmall"
                        label="重试"
                        accessibilityLabel="重试读取搜索预设"
                        onPress={refreshPresets}
                      />
                    </View>
                  ) : presetGroups().length === 0 ? (
                    <Text class="text-[12px]" style={{ color: textMuted() }}>
                      暂无本地保存的搜索预设（已移除硬编码占位预设）。
                    </Text>
                  ) : (
                    presetGroups().map((group) => (
                      <View class="flex-col gap-[6px]">
                        <Text class="text-[11.5px] font-bold" style={{ color: textSecondary() }}>
                          {group.category}
                        </Text>
                        <View class="flex-row flex-wrap gap-[6px]">
                          {group.items.map((item) => (
                            <Chip
                              variant="suggestion"
                              label={`${item.label} · ${item.count}`}
                              onPress={() => {
                                activeLocalPresetId.set(item.id);
                                runSearch(item.query, false);
                              }}
                            />
                          ))}
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Search History & Pinned Card (real `search.history.list`) */}
                <View
                  class="rounded-[18px] p-[14px] gap-[10px]"
                  style={{ backgroundColor: historyCardBg() }}
                >
                  <View class="flex-row items-center justify-between">
                    <Text class="text-[13.5px] font-extrabold" style={{ color: catTeal() }}>
                      搜索历史与置顶
                    </Text>
                    <View class="flex-row items-center gap-[6px]">
                      <Button
                        variant="text"
                        size="extraSmall"
                        label={historyGroupMode() === "grouped" ? "分组" : "列表"}
                        onPress={() =>
                          historyGroupMode.update((m) => (m === "grouped" ? "timeline" : "grouped"))
                        }
                      />
                      <Button
                        variant="text"
                        size="extraSmall"
                        label={historyHidden() ? "显示" : "隐藏"}
                        onPress={() => historyHidden.update((v) => !v)}
                      />
                      <Button
                        variant="text"
                        size="extraSmall"
                        label="清空"
                        onPress={() => {
                          historyError.set(null);
                          void clearHistoryTerms(currentSource())
                            .then(() => refreshHistory(currentSource()))
                            .catch((err) => historyError.set(formatSearchErrorMessage(err)));
                        }}
                      />
                    </View>
                  </View>

                  {historyHidden() ? (
                    <Text class="text-[12px]" style={{ color: textMuted() }}>
                      搜索历史已隐藏。
                    </Text>
                  ) : historyLoading() ? (
                    <Text class="text-[12px]" style={{ color: textSecondary() }}>
                      正在读取 {currentSource()} 搜索历史...
                    </Text>
                  ) : historyError() ? (
                    <View class="flex-row items-center justify-between gap-[8px]">
                      <Text class="text-[12px]" style={{ color: textSecondary(), flex: 1, minWidth: 0 }}>
                        读取历史失败：{historyError()}
                      </Text>
                      <Button
                        variant="text"
                        size="extraSmall"
                        label="重试"
                        accessibilityLabel="重试读取搜索历史"
                        onPress={() => refreshHistory(currentSource())}
                      />
                    </View>
                  ) : historyGroups().length === 0 ? (
                    <Text class="text-[12px]" style={{ color: textMuted() }}>
                      {currentSource()} 暂无搜索历史（已移除硬编码占位历史）。
                    </Text>
                  ) : (
                    historyGroups().map((group) => (
                      <View class="flex-col gap-[6px]">
                        <Text class="text-[11.5px] font-bold" style={{ color: textSecondary() }}>
                          {group.category}
                        </Text>
                        <View class="flex-row flex-wrap gap-[6px]">
                          {group.items.map((item) => (
                            <View class="flex-row items-center gap-[2px]">
                              <Chip
                                variant="input"
                                label={item.pinned ? `★ ${item.label}` : item.label}
                                selected={Boolean(item.pinned)}
                                closeable={!item.pinned}
                                onPress={() => runSearch(item.label, false)}
                                onClose={() => {
                                  historyError.set(null);
                                  void removeHistoryTerm(currentSource(), item.label)
                                    .then(() => refreshHistory(currentSource()))
                                    .catch((err) =>
                                      historyError.set(formatSearchErrorMessage(err)),
                                    );
                                }}
                              />
                              <Button
                                variant="text"
                                size="extraSmall"
                                label={item.pinned ? "取消" : "置顶"}
                                onPress={() => {
                                  historyError.set(null);
                                  void togglePinHistoryTerm(currentSource(), item.label)
                                    .then(() => refreshHistory(currentSource()))
                                    .catch((err) =>
                                      historyError.set(formatSearchErrorMessage(err)),
                                    );
                                }}
                              />
                            </View>
                          ))}
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}
          </View>
        </Scroll>
      </View>

      {/* ============ DESKTOP PREVIEW PANE ============ */}
      {!props.compact ? (
        <View
          class="w-[290px] p-[18px] flex-col items-center justify-center gap-[12px]"
          style={{
            backgroundColor: sidePaneBg(),
            borderLeftWidth: 1,
            borderLeftColor: pillBorder(),
          }}
        >
          {previewArtwork() ? (
            (() => {
              const art = previewArtwork()!;
              return (
                <View class="w-full flex-col gap-[12px] items-center">
                  <PtiloOverlayArtworkCard
                    artwork={art}
                    width={240}
                    height={300}
                    isDark={dark}
                    bookmarked={() => props.bookmarkedIds().includes(art.id)}
                    onToggleBookmark={() => props.onToggleBookmark(art.id)}
                    onOpenDetail={() => props.onOpenDetail(art.id)}
                  />
                  <Button
                    variant="filled"
                    label="打开作品详情"
                    onPress={() => props.onOpenDetail(art.id)}
                  />
                </View>
              );
            })()
          ) : (
            <View class="items-center gap-[10px]">
              <SearchIcon kind="panel" color={textMuted()} size={28} />
              <Text class="text-[13.5px] font-bold" style={{ color: textPrimary() }}>
                尚未选择作品
              </Text>
              <Text class="text-[11.5px] text-center" style={{ color: textMuted() }}>
                发起真实搜索并点击结果卡片后，可在此快速预览与打开详情。
              </Text>
            </View>
          )}
        </View>
      ) : null}

      <SearchFilterDialog
        open={filterOpen()}
        filters={filters()}
        onChange={(next) => filters.set(next)}
        onClose={() => filterOpen.set(false)}
        onApply={() => {
          filterOpen.set(false);
          runSearch(queryDraft(), false);
        }}
        textPrimary={textPrimary()}
        textSecondary={textSecondary()}
      />
    </View>
  );
}
