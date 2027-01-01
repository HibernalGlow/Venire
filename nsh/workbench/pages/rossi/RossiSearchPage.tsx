import { SystemMaterial } from "../../../packages/venire-ui/src/components/chrome/system_material";
import { SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Unified Rossi Search page (`NSH-96`):
 * - Reuses Ptilo's `search_workspace` widget system:
 *   1. `PtiloSearchBar` (capsule search input + type switcher + clear + Energy halo)
 *   2. `PtiloSearchSourceScopeStrip` (source filter dropdown + scope toggle)
 *   3. `PtiloSearchHistoryCardAdapter` (isolated Rossi-only history & pinned terms)
 *   4. `PtiloSearchFavoriteTagsCardAdapter` (favorite tags quick search)
 * - Concurrent multi-plugin aggregate search (Rust bounded concurrency + OpenCC mask filtering).
 * - Grouped and merged results share the recommendation controls and layout.
 * - Single-source search mode with SearchBookmark & SearchSubscription save.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { createRecommendLayout } from "../PtiloRecommendPage";
import { BoardSettings } from "../../src/SettingWidgets";
import { createFeedScroll, type FeedScroll } from "./feedScroll";
import { RossiFeed } from "./RossiFeed";
import type { RossiSearchRequest } from "../../src/rossiDetail";
import type { FreyaSharedStore } from "../../src/freyaSharedStore";
import { cleanup, effect, untracked, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { detailSchemeFromExpressiveColors } from "../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  PtiloSearchBar,
  PtiloSearchSourceScopeStrip,
  type PtiloMediaLensId,
  type PtiloSearchTypeId,
} from "../../../packages/venire-ui/src/components/search_workspace";
import { PtiloSearchHistoryCardAdapter } from "../../../packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters";
import { PtiloSearchFavoriteTagsCardAdapter } from "../../../packages/venire-ui/src/components/search_workspace/PtiloSearchFavoriteTagsCardAdapter";
import {
  aggregateSearchBreeze,
  loadRossiPreferences,
  listInstalledBreezePlugins,
  mutateBookshelf,
  queryBookshelf,
  type AggregateSourceOutcome,
  type BreezeComicSummary,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";
import {
  clearRossiHistoryScope,
  loadRossiFavoriteTags,
  loadRossiHistoryMap,
  loadRossiPinnedMap,
  persistRossiFavoriteTags,
  persistRossiHistoryMap,
  persistRossiPinnedMap,
  recordRossiScopedHistoryTerm,
  removeRossiHistoryTerm,
  resolveRossiSearchScopeKey,
  toggleRossiFavoriteTag,
  toggleRossiPinnedTerm,
} from "./rossiSearchState";

export interface RossiSearchPageProps {
  readonly compact: boolean;
  readonly scroll?: FeedScroll;
  readonly source?: BreezePluginInfoRecord;
  readonly sharedStore?: FreyaSharedStore;
  readonly onCover?: (url: string) => void;
  readonly onQuery?: (title: string) => void;
  readonly search?: () => RossiSearchRequest;
  readonly onSearch: (pluginId: string, keyword: string, extern?: Record<string, unknown>) => void;
  readonly maskedKeywords?: readonly string[];
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
  readonly onOpenReader?: (comic: BreezeComicSummary) => void | Promise<void>;
}

export function RossiSearchPage(props: RossiSearchPageProps) {
  const prefs = loadRossiPreferences();
  const layout = createRecommendLayout(BoardSettings() ?? undefined);
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const material = SystemMaterial();
  const isDark = () => theme().isDark;
  const themeMode = () => (props.sharedStore ? props.sharedStore.uiThemeStyle() : "energy");
  const detailScheme = () => detailSchemeFromExpressiveColors(c(), isDark());

  const plugins = signal<readonly BreezePluginInfoRecord[]>(
    props.source ? [props.source] : listInstalledBreezePlugins().filter((p) => p.isEnabled),
  );
  const selectedPluginIds = signal<readonly string[]>([]);
  const query = signal("");
  const searchType = signal<PtiloSearchTypeId>("keyword");
  const mediaLens = signal<PtiloMediaLensId>("all");
  const showSourceChips = signal(true);
  let route: RossiSearchRequest = {};

  const singleSource = () => selectedPluginIds().length === 1
    ? plugins().find((p) => p.uuid === selectedPluginIds()[0]) : undefined;
  const viewLayout = signal<"grouped" | "merged">("grouped");
  const loading = signal(false);
  const errorMsg = signal<string | null>(null);
  const outcomes = signal<readonly AggregateSourceOutcome[]>([]);
  const notice = signal<string | null>(null);

  // Isolated Rossi-only search history, pinned terms, and favorite tags.
  // Read reactively from `sharedStore` so retained tabs stay in sync.
  const scopeKey = () => resolveRossiSearchScopeKey(props.source?.uuid);
  const localHistoryMap = signal(loadRossiHistoryMap(props.sharedStore));
  const localPinnedMap = signal(loadRossiPinnedMap(props.sharedStore));
  const localFavoriteTags = signal<readonly string[]>(loadRossiFavoriteTags(props.sharedStore));
  const historyMap = () => (props.sharedStore ? loadRossiHistoryMap(props.sharedStore) : localHistoryMap());
  const pinnedMap = () => (props.sharedStore ? loadRossiPinnedMap(props.sharedStore) : localPinnedMap());
  const favoriteTags = () => (props.sharedStore ? loadRossiFavoriteTags(props.sharedStore) : localFavoriteTags());

  const currentHistoryEntries = () => historyMap()[scopeKey()] ?? [];
  const currentHistoryTerms = () => currentHistoryEntries().map((e) => e.term);
  const currentHistoryTimestamps = () => {
    const out: Record<string, number> = {};
    for (const entry of currentHistoryEntries()) out[entry.term] = entry.ts;
    return out;
  };
  const currentPinnedTerms = () => pinnedMap()[scopeKey()] ?? [];

  const recordHistoryTerm = (term: string) => {
    const next = recordRossiScopedHistoryTerm(historyMap(), scopeKey(), term);
    if (props.sharedStore) persistRossiHistoryMap(props.sharedStore, next);
    else localHistoryMap.set(next);
  };
  const removeHistoryTerm = (term: string) => {
    const next = removeRossiHistoryTerm(historyMap(), scopeKey(), term);
    if (props.sharedStore) persistRossiHistoryMap(props.sharedStore, next);
    else localHistoryMap.set(next);
  };
  const clearHistory = () => {
    const next = clearRossiHistoryScope(historyMap(), scopeKey());
    if (props.sharedStore) persistRossiHistoryMap(props.sharedStore, next);
    else localHistoryMap.set(next);
  };
  const togglePin = (term: string) => {
    const next = toggleRossiPinnedTerm(pinnedMap(), scopeKey(), term);
    if (props.sharedStore) persistRossiPinnedMap(props.sharedStore, next);
    else localPinnedMap.set(next);
  };
  const toggleFavorite = (tag: string) => {
    const trimmed = tag.trim();
    if (!trimmed) return;
    const current = favoriteTags();
    const existed = current.includes(trimmed);
    const next = toggleRossiFavoriteTag(current, trimmed);
    if (props.sharedStore) persistRossiFavoriteTags(props.sharedStore, next);
    else localFavoriteTags.set(next);
    notice.set(existed ? `已取消收藏标签「${trimmed}」` : `已收藏标签「${trimmed}」`);
  };

  const position = props.scroll ?? createFeedScroll();
  const page = signal(1);
  const scroll = position.bind(() => !loading() && outcomes().length > 0);
  const bookmarkRevision = signal(0);
  const bookmarks = () => {
    bookmarkRevision();
    const rows = queryBookshelf("bookmarks.list") as Record<string, unknown>[];
    return props.source ? rows.filter((row) => row.source === props.source!.uuid) : rows;
  };
  const invalidate = (restore = false) => {
    if (!restore) position.replace();
    generation++;
    loading.set(false);
    outcomes.set([]);
    page.set(1);
    notice.set(null);
    errorMsg.set(null);
  };

  const togglePlugin = (uuid: string) => {
    route = {};
    invalidate();
    selectedPluginIds.update((prev) =>
      prev.includes(uuid) ? prev.filter((id) => id !== uuid) : [...prev, uuid],
    );
  };

  const handleSelectScopeSource = (id: string) => {
    route = {};
    invalidate();
    if (id === "all_prisma") {
      selectedPluginIds.set(plugins().map((p) => p.uuid));
    } else {
      selectedPluginIds.set([id]);
    }
  };

  const activeScopeId = () => {
    const ids = selectedPluginIds();
    if (ids.length === 1) return ids[0];
    return "all_prisma";
  };

  const scopeDropdownLabel = () => {
    const single = singleSource();
    if (single) return single.name;
    const total = plugins().length;
    const count = selectedPluginIds().length;
    if (count === 0) return "未选源";
    if (total > 0 && count === total) return "全部漫画源";
    return `已选 ${count} 个源`;
  };

  let generation = 0;
  cleanup(() => { generation++; });
  const runSearch = async (targetIds?: readonly string[], requested = targetIds ? page() : 1, restore = false) => {
    const kw = query().trim();
    const ids = targetIds ?? selectedPluginIds();
    if (!kw) return;
    if (ids.length === 0) {
      errorMsg.set(tr("rossi.need_source"));
      return;
    }
    if (!targetIds && !restore && requested === 1) {
      recordHistoryTerm(kw);
    }
    const ticket = ++generation;
    loading.set(true);
    errorMsg.set(null);
    notice.set(null);
    const res = await aggregateSearchBreeze({
      keyword: kw,
      extraArgs: route.pluginId === ids[0] && route.keyword === kw ? route.extern : undefined,
      page: requested,
      pluginIds: ids,
      maskedKeywords: props.maskedKeywords ?? prefs.maskedKeywords ?? [],
    }).catch((e) => ({ ok: false as const, error: String(e) }));
    if (ticket !== generation) return;
    loading.set(false);
    if (!res.ok) {
      errorMsg.set(res.error);
      return;
    }
    page.set(requested);
    if (!targetIds && !restore) {
      if (requested === 1 || kw !== route.keyword) props.onQuery?.(kw);
      position.replace(requested);
    }
    if (requested === 1 && ids.length === 1 && res.outcomes[0]?.ok && route.subscription && route.keyword === kw && route.pluginId === ids[0]) {
      mutateBookshelf("subscriptions.read", { uniqueKey: ids[0] + ":" + kw });
    }
    if (targetIds && targetIds.length === 1) {
      const updated = res.outcomes[0];
      if (updated) {
        outcomes.update((prev) =>
          prev.some((o) => o.pluginId === updated.pluginId)
            ? prev.map((o) => (o.pluginId === updated.pluginId ? updated : o))
            : [...prev, updated],
        );
      }
    } else {
      outcomes.set(res.outcomes);
    }
  };

  const save = (subscription: boolean) => {
    const kw = query().trim();
    const source = selectedPluginIds()[0];
    if (!kw || !source || selectedPluginIds().length !== 1) {
      notice.set(tr("rossi.need_query"));
      return;
    }
    const first = outcomes().find((o) => o.pluginId === source)?.items[0];
    const anchor = subscription && page() !== 1 ? undefined : first;
    const ok = mutateBookshelf(subscription ? "subscriptions.save" : "bookmarks.save", {
      source, keyword: kw, anchorComicId: anchor?.comicId, anchorTitle: anchor?.title,
      anchorCover: anchor?.raw.cover ?? {}, anchorPage: page(),
    });
    if (ok) bookmarkRevision.update((v) => v + 1);
    notice.set(ok ? (subscription ? `已订阅「${kw}」` : `已保存「${kw}」`) : tr("rossi.save_failed"));
  };

  effect(() => {
    const next = props.search?.() ?? {};
    untracked(() => {
      const restore = position.hasCheckpoint() && !!next.keyword;
      invalidate(restore);
      route = next;
      selectedPluginIds.set(plugins().map((p) => p.uuid).filter((id) => !next.pluginId || next.pluginId === id));
      query.set(next.keyword ?? "");
      if (next.keyword) void runSearch(undefined, restore ? position.read().last : 1, restore);
    });
  });

  const firstGroup = () => outcomes().find((o) => o.ok && o.items.length > 0);
  const mergedItems = () => outcomes().flatMap((o) => (o.ok ? o.items : []));
  const externalSourceOptions = () =>
    plugins().map((p) => ({ id: p.uuid, label: p.name, glyph: "globe" as const }));

  const searchWithTerm = (term: string) => {
    route = {};
    invalidate();
    query.set(term);
    void runSearch();
  };

  return (
    <View testID="rossi-search-page" class="flex-1 flex-col" style={{ backgroundColor: material.content(c().surface) }}>
      <SiteTitle>
        <View
          class="flex-col px-[16px] py-[12px]"
          style={{
            rowGap: 10,
            borderBottomWidth: 1,
            borderBottomColor: c().outlineVariant,
          }}
        >
          <Text testID="rossi-search-scope" style={{ fontSize: 13, color: c().onSurfaceVariant }}>
            {singleSource() ? tr("rossi.source_search") + " · " + singleSource()!.name : tr("rossi.aggregate_search")}
          </Text>

          <PtiloSearchBar
            query={query}
            onQueryChange={(val) => {
              route = {};
              invalidate();
              query.set(val);
            }}
            onClear={() => {
              route = {};
              invalidate();
              query.set("");
            }}
            onSubmit={() => void runSearch()}
            searchType={searchType}
            onSelectSearchType={(t) => searchType.set(t)}
            isDark={isDark}
            themeMode={themeMode}
            isLoading={loading}
            compact={props.compact}
            showChipTray={() => false}
          />

          <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8, columnGap: 8 }}>
            {!props.source ? (
              <PtiloSearchSourceScopeStrip
                testID="rossi-search-scope-strip"
                activeSourceId={activeScopeId}
                onSelectSource={handleSelectScopeSource}
                activeMediaLens={mediaLens}
                onSelectMediaLens={(m) => mediaLens.set(m)}
                externalSources={externalSourceOptions}
                hasExternal={() => plugins().length > 0}
                showPixiv={() => false}
                showAllSource={() => true}
                allSourceLabel={() => "全部漫画源"}
                allSourceOptionLabel={() => "全部漫画源（多源聚合）"}
                scopeButtonLabel={() => "多选"}
                customSelectedLabel={scopeDropdownLabel}
                showMediaFilter={() => false}
                showMd5Dedupe={() => false}
                isDark={isDark}
                themeMode={themeMode}
                onOpenScopeSheet={() => showSourceChips.update((v) => !v)}
              />
            ) : null}

            <View class="flex-row flex-wrap items-center" style={{ columnGap: 6, rowGap: 6 }}>
              {!props.source ? (
                <>
                  <Chip
                    label={tr("rossi.group")}
                    selected={viewLayout() === "grouped"}
                    onPress={() => viewLayout.set("grouped")}
                  />
                  <Chip
                    label={tr("rossi.merge")}
                    selected={viewLayout() === "merged"}
                    onPress={() => viewLayout.set("merged")}
                  />
                </>
              ) : null}
              {query().trim().length > 0 ? (
                <Button
                  variant="text"
                  size="small"
                  testID="rossi-favorite-tag-btn"
                  label={favoriteTags().includes(query().trim()) ? "已收藏标签" : "收藏标签"}
                  onPress={() => toggleFavorite(query())}
                />
              ) : null}
              {prefs.showSearchBookmark !== false ? <Button variant="text" size="small" testID="rossi-save-bookmark" label={tr("rossi.bookmark")} onPress={() => save(false)} /> : null}
              {prefs.showSearchSubscription !== false ? <Button variant="text" size="small" testID="rossi-save-subscription" label={tr("rossi.subscribe")} onPress={() => save(true)} /> : null}
            </View>
          </View>

          {!props.source && showSourceChips() ? (
            <View testID="rossi-search-source-chips" class="flex-row items-center flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
              {plugins().map((p) => (
                <Chip
                  label={p.name}
                  selected={selectedPluginIds().includes(p.uuid)}
                  onPress={() => togglePlugin(p.uuid)}
                />
              ))}
            </View>
          ) : null}

          {notice() ? <Text style={{ fontSize: 12, color: c().primary }}>{notice()}</Text> : null}
          {errorMsg() ? <Text style={{ fontSize: 12, color: c().error }}>{errorMsg()}</Text> : null}
        </View>
      </SiteTitle>

      <SiteScroll style={{ flex: 1 }} contentOffset={scroll.contentOffset} scrollRef={scroll.scrollRef}
        onScroll={scroll.onScroll} onLayout={scroll.onLayout} onWheel={scroll.onWheel}
        onScrollDragStart={scroll.onScrollDragStart} onScrollEnd={scroll.onScrollEnd} onMomentumEnd={scroll.onMomentumEnd}>
        <View class="flex-col p-[16px]" ref={scroll.contentRef} onLayout={scroll.onContentLayout} style={{ rowGap: 16 }}>
          {outcomes().length === 0 ? (
            <View class="flex-col" style={{ rowGap: 12 }}>
              <PtiloSearchHistoryCardAdapter
                testID="rossi-search-history-card"
                pinnedKeywords={currentPinnedTerms}
                searchHistory={currentHistoryTerms}
                searchQuery={query}
                timestamps={currentHistoryTimestamps}
                isCompact={() => props.compact}
                initialGroupByCategory={false}
                scheme={detailScheme}
                onSearchTerm={searchWithTerm}
                onTogglePinKeyword={togglePin}
                onRemoveHistoryItem={removeHistoryTerm}
                onClearSearchHistory={clearHistory}
                onOpenVisibilitySettings={() => showSourceChips.update((v) => !v)}
              />

              <PtiloSearchFavoriteTagsCardAdapter
                testID="rossi-search-favorite-tags-card"
                tags={favoriteTags}
                initialGroupByCategory={false}
                scheme={detailScheme}
                onSearchTag={searchWithTerm}
              />

              {prefs.showSearchBookmark !== false && bookmarks().length > 0 ? (
                <View class="flex-col" style={{ rowGap: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                    {tr("rossi.bookmarks")}
                  </Text>
                  <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
                    {bookmarks().map((bm) => (
                      <Chip
                        label={`${String(bm.keyword ?? "")} · ${String(bm.source ?? "")}`}
                        onPress={() => {
                          route = {};
                          query.set(String(bm.keyword ?? ""));
                          selectedPluginIds.set([String(bm.source ?? "")]);
                          void runSearch(undefined, Number(bm.anchorPage) || 1);
                        }}
                      />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {viewLayout() === "grouped" ? (
            outcomes().map((o) => (
              <View
                class="flex-col rounded-[16px] p-[14px]"
                style={{
                  rowGap: 10,
                  backgroundColor: c().surfaceContainerLow,
                  borderWidth: 1,
                  borderColor: o.ok ? c().outlineVariant : c().error,
                }}
              >
                <View class="flex-row items-center justify-between">
                  <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                    {plugins().find((p) => p.uuid === o.pluginId)?.name ?? o.pluginId}（{o.ok ? `${o.items.length} 条` : tr("rossi.failed")}
                    {o.filteredCount > 0 ? `，已屏蔽 ${o.filteredCount}` : ""}）
                  </Text>
                  <Button
                    variant="text"
                    size="small"
                    label={o.ok ? tr("rossi.refresh_source") : tr("rossi.retry_source")}
                    onPress={() => void runSearch([o.pluginId])}
                  />
                </View>
                {!o.ok ? (
                  <Text style={{ fontSize: 12, color: c().error }}>
                    {o.error ?? tr("rossi.request_failed")}
                  </Text>
                ) : !o.items.length ? <Text>{tr("rossi.empty")}</Text> : (
                  <RossiFeed anchorTracker={outcomes().length === 1 ? scroll.tracker : undefined} layout={layout} onCover={props.onCover} showHeader={o === firstGroup()} items={o.items} onSearch={props.onSearch} onOpenComic={props.onOpenComic} onOpenReader={props.onOpenReader} />
                )}
              </View>
            ))
          ) : !mergedItems().length ? (outcomes().length ? <Text>{tr("rossi.empty")}</Text> : null) : (
            <RossiFeed anchorTracker={scroll.tracker} layout={layout} onCover={props.onCover} items={mergedItems()} onSearch={props.onSearch} onOpenComic={props.onOpenComic} onOpenReader={props.onOpenReader} />
          )}

          {outcomes().length ? (
            <View class="flex-row justify-center items-center gap-2">
              <Button variant="text" label={tr("rossi.previous")} disabled={loading() || page() <= 1} onPress={() => void runSearch(undefined, page() - 1)} />
              <Text style={{ color: c().onSurface }}>{tr("rossi.page", { page: page() })}</Text>
              <Button variant="text" testID="rossi-search-next" label={tr("rossi.next")}
                disabled={loading() || !outcomes().some((o) => o.items.length || o.filteredCount)} onPress={() => void runSearch(undefined, page() + 1)} />
            </View>
          ) : null}
        </View>
      </SiteScroll>
    </View>
  );
}
