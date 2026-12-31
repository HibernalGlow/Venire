import { SiteChrome, SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Unified Rossi Search page (`NSH-96`):
 * - Concurrent multi-plugin aggregate search (Rust bounded concurrency + OpenCC mask filtering).
 * - Grouped and merged results share the recommendation controls and layout.
 * - Single-source search mode with SearchBookmark & SearchSubscription save.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { createRecommendLayout } from "../PtiloRecommendPage";
import { BoardSettings } from "../../src/SettingWidgets";
import { RossiFeed } from "./RossiFeed";
import type { RossiSearchRequest } from "../../src/rossiDetail";
import { cleanup, effect, untracked, signal, Text, View } from "nsh";
import { Button, Chip, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  aggregateSearchBreeze, loadRossiPreferences,
  listInstalledBreezePlugins,
  mutateBookshelf,
  queryBookshelf,
  type AggregateSourceOutcome,
  type BreezeComicSummary,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";

export interface RossiSearchPageProps {
  readonly compact: boolean;
  readonly search?: () => RossiSearchRequest;
  readonly onSearch: (pluginId: string, keyword: string, extern?: Record<string, unknown>) => void;
  readonly maskedKeywords?: readonly string[];
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
}

export function RossiSearchPage(props: RossiSearchPageProps) {
  const prefs = loadRossiPreferences();
  const layout = createRecommendLayout(BoardSettings() ?? undefined);
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const plugins = signal<readonly BreezePluginInfoRecord[]>(
    listInstalledBreezePlugins().filter((p) => p.isEnabled),
  );
  const selectedPluginIds = signal<readonly string[]>([]);
  const query = signal("");
  let route: RossiSearchRequest = {};
  const singleSource = () => selectedPluginIds().length === 1
    ? plugins().find(p => p.uuid === selectedPluginIds()[0]) : undefined;
  const viewLayout = signal<"grouped" | "merged">("grouped");
  const loading = signal(false);
  const errorMsg = signal<string | null>(null);
  const outcomes = signal<readonly AggregateSourceOutcome[]>([]);
  const notice = signal<string | null>(null);

  const page = signal(1);
  const bookmarkRevision = signal(0);
  const bookmarks = () => {
    bookmarkRevision();
    return queryBookshelf("bookmarks.list") as Record<string, unknown>[];
  };
  const invalidate = () => { generation++; loading.set(false); outcomes.set([]); page.set(1); notice.set(null); errorMsg.set(null); };

  const togglePlugin = (uuid: string) => {
    route = {};
    invalidate();
    selectedPluginIds.update((prev) =>
      prev.includes(uuid) ? prev.filter((id) => id !== uuid) : [...prev, uuid],
    );
  };

  let generation = 0;
  cleanup(() => { generation++; });
  const runSearch = async (targetIds?: readonly string[], requested = targetIds ? page() : 1) => {
    const kw = query().trim();
    const ids = targetIds ?? selectedPluginIds();
    if (!kw) return;
    if (ids.length === 0) {
      errorMsg.set(tr("rossi.need_source"));
      return;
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
    }).catch(e => ({ok:false as const, error:String(e)}));
    if (ticket !== generation) return;
    loading.set(false);
    if (!res.ok) {
      errorMsg.set(res.error);
      return;
    }
    page.set(requested);
    if (requested === 1 && ids.length === 1 && res.outcomes[0]?.ok && route.subscription && route.keyword === kw && route.pluginId === ids[0]) {
      mutateBookshelf("subscriptions.read", {uniqueKey: ids[0] + ":" + kw});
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
    const first = outcomes().find(o => o.pluginId === source)?.items[0];
    const anchor = subscription && page() !== 1 ? undefined : first;
    const ok = mutateBookshelf(subscription ? "subscriptions.save" : "bookmarks.save", {
      source, keyword: kw, anchorComicId: anchor?.comicId, anchorTitle: anchor?.title,
      anchorCover: anchor?.raw.cover ?? {}, anchorPage: page(),
    });
    if (ok) bookmarkRevision.update(v => v + 1);
    notice.set(ok ? (subscription ? `已订阅「${kw}」` : `已保存「${kw}」`) : tr("rossi.save_failed"));
  };

  effect(() => {
    const next = props.search?.() ?? {};
    untracked(() => {
      invalidate();
      route = next;
      selectedPluginIds.set(plugins().map(p => p.uuid).filter(id => !next.pluginId || next.pluginId === id));
      query.set(next.keyword ?? "");
      if (next.keyword) void runSearch();
    });
  });

  const firstGroup = () => outcomes().find(o => o.ok && o.items.length > 0);
  const mergedItems = () => outcomes().flatMap((o) => (o.ok ? o.items : []));

  const hasSiteChrome = Boolean(SiteChrome());

  return (
    <View testID="rossi-search-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
      <SiteTitle divider={hasSiteChrome}>
        <View
          class="flex-col py-[12px]"
          style={{
            paddingLeft: hasSiteChrome ? 8 : 16,
            paddingRight: 16,
            rowGap: 10,
            borderBottomWidth: hasSiteChrome ? 0 : 1,
            borderBottomColor: c().outlineVariant,
          }}
        >
          <Text testID="rossi-search-scope" style={{color:c().onSurfaceVariant}}>
            {singleSource() ? tr("rossi.source_search") + " · " + singleSource()!.name : tr("rossi.aggregate_search")}
          </Text>
          <View class="flex-row items-center" style={{ columnGap: 8 }}>
            <View class="flex-1">
              <TextField
                testID="rossi-search-input"
                value={query()}
                onChange={(e) => { route = {}; invalidate(); query.set(e.value); }}
                placeholder={tr("rossi.query")}
                onSubmit={() => void runSearch()}
              />
            </View>
            <Button
              testID="rossi-search-submit-btn"
              variant="filled"
              label={loading() ? tr("rossi.searching") : tr("rossi.search")}
              disabled={loading()}
              onPress={() => void runSearch()}
            />
          </View>

          <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
            <View class="flex-row items-center flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
              {plugins().map((p) => (
                <Chip
                  label={p.name}
                  selected={selectedPluginIds().includes(p.uuid)}
                  onPress={() => togglePlugin(p.uuid)}
                />
              ))}
            </View>
            <View class="flex-row items-center" style={{ columnGap: 6 }}>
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
              {prefs.showSearchBookmark !== false ? <Button variant="text" size="small" testID="rossi-save-bookmark" label={tr("rossi.bookmark")} onPress={() => save(false)} /> : null}
              {prefs.showSearchSubscription !== false ? <Button variant="text" size="small" testID="rossi-save-subscription" label={tr("rossi.subscribe")} onPress={() => save(true)} /> : null}
            </View>
          </View>

          {notice() ? <Text style={{ fontSize: 12, color: c().primary }}>{notice()}</Text> : null}
          {errorMsg() ? <Text style={{ fontSize: 12, color: c().error }}>{errorMsg()}</Text> : null}
        </View>
      </SiteTitle>

      <SiteScroll style={{ flex: 1 }}>
        <View class="flex-col p-[16px]" style={{ rowGap: 16 }}>
          {prefs.showSearchBookmark !== false && outcomes().length === 0 && bookmarks().length > 0 ? (
            <View class="flex-col" style={{ rowGap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                {tr("rossi.bookmarks")}
              </Text>
              <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
                {bookmarks().map((bm, idx) => (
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
                    {plugins().find(p => p.uuid === o.pluginId)?.name ?? o.pluginId}（{o.ok ? `${o.items.length} 条` : tr("rossi.failed")}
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
                  <RossiFeed layout={layout} showHeader={o === firstGroup()} items={o.items} onSearch={props.onSearch} onOpenComic={props.onOpenComic} />
                )}
              </View>
            ))
          ) : !mergedItems().length ? (outcomes().length ? <Text>{tr("rossi.empty")}</Text> : null) : (
            <RossiFeed layout={layout} items={mergedItems()} onSearch={props.onSearch} onOpenComic={props.onOpenComic} />
          )}
          {outcomes().length ? (
            <View class="flex-row justify-center items-center gap-2">
              <Button variant="text" label={tr("rossi.previous")} disabled={loading() || page() <= 1} onPress={() => void runSearch(undefined, page()-1)} />
              <Text style={{color:c().onSurface}}>{tr("rossi.page", {page:page()})}</Text>
              <Button variant="text" testID="rossi-search-next" label={tr("rossi.next")}
                disabled={loading() || !outcomes().some(o => o.items.length || o.filteredCount)} onPress={() => void runSearch(undefined, page()+1)} />
            </View>
          ) : null}
        </View>
      </SiteScroll>
    </View>
  );
}
