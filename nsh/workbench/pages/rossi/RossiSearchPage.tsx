/**
 * Unified Rossi Search page (`NSH-96`):
 * - Concurrent multi-plugin aggregate search (Rust bounded concurrency + OpenCC mask filtering).
 * - Grouped-by-source horizontal strip view & merged grid toggle + per-source retry.
 * - Single-source search mode with SearchBookmark & SearchSubscription save.
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, Chip, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  aggregateSearchBreeze,
  listInstalledBreezePlugins,
  mutateBookshelf,
  queryBookshelf,
  type AggregateSourceOutcome,
  type BreezeComicSummary,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";

export interface RossiSearchPageProps {
  readonly compact: boolean;
  readonly initialPluginId?: string;
  readonly initialKeyword?: string;
  readonly maskedKeywords?: readonly string[];
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
}

export function RossiSearchPage(props: RossiSearchPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const plugins = signal<readonly BreezePluginInfoRecord[]>(
    listInstalledBreezePlugins().filter((p) => p.isEnabled),
  );
  const selectedPluginIds = signal<readonly string[]>(
    props.initialPluginId
      ? [props.initialPluginId]
      : plugins().map((p) => p.uuid),
  );
  const query = signal(props.initialKeyword ?? "");
  const viewLayout = signal<"grouped" | "merged">("grouped");
  const loading = signal(false);
  const errorMsg = signal<string | null>(null);
  const outcomes = signal<readonly AggregateSourceOutcome[]>([]);
  const notice = signal<string | null>(null);

  const bookmarks = () => queryBookshelf("bookmarks.list") as Record<string, unknown>[];

  const togglePlugin = (uuid: string) => {
    selectedPluginIds.update((prev) =>
      prev.includes(uuid) ? prev.filter((id) => id !== uuid) : [...prev, uuid],
    );
  };

  const runSearch = async (targetIds?: readonly string[]) => {
    const kw = query().trim();
    const ids = targetIds ?? selectedPluginIds();
    if (!kw) return;
    if (ids.length === 0) {
      errorMsg.set("请至少选择一个参与搜索的漫画源");
      return;
    }
    loading.set(true);
    errorMsg.set(null);
    notice.set(null);
    const res = await aggregateSearchBreeze({
      keyword: kw,
      pluginIds: ids,
      maskedKeywords: props.maskedKeywords,
    });
    loading.set(false);
    if (!res.ok) {
      errorMsg.set(res.error);
      return;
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

  const saveBookmark = () => {
    const kw = query().trim();
    const source = selectedPluginIds()[0] ?? "";
    if (!kw || !source) return;
    const ok = mutateBookshelf("bookmarks.put", {
      uniqueKey: `${source}:${kw}`,
      source,
      keyword: kw,
      externJson: {},
      anchorComicId: "",
      anchorTitle: "",
      anchorCover: {},
      anchorPage: 1,
      anchorIndex: 0,
    });
    notice.set(ok ? `已保存搜索书签：${kw}` : "保存搜索书签失败");
  };

  const saveSubscription = () => {
    const kw = query().trim();
    const source = selectedPluginIds()[0] ?? "";
    if (!kw || !source) return;
    const ok = mutateBookshelf("subscriptions.put", {
      uniqueKey: `${source}:${kw}`,
      source,
      keyword: kw,
      externJson: {},
      deleted: false,
      hasUpdate: false,
      schemaVersion: 1,
    });
    notice.set(ok ? `已订阅关键词：${kw}` : "保存订阅失败");
  };

  const mergedItems = () => outcomes().flatMap((o) => (o.ok ? o.items : []));

  return (
    <View testID="rossi-search-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
      <View
        class="flex-col px-[16px] py-[12px]"
        style={{
          rowGap: 10,
          borderBottomWidth: 1,
          borderBottomColor: c().outlineVariant,
        }}
      >
        <View class="flex-row items-center" style={{ columnGap: 8 }}>
          <View class="flex-1">
            <TextField
              value={query()}
              onChange={(e) => query.set(e.value)}
              placeholder="跨插件聚合搜索，或输入漫画 ID 直达…"
              onSubmit={() => void runSearch()}
            />
          </View>
          <Button
            testID="rossi-search-submit-btn"
            variant="filled"
            label={loading() ? "搜索中…" : "搜索"}
            disabled={loading()}
            onPress={() => void runSearch()}
          />
        </View>

        <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
          <View class="flex-row items-center flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
            {plugins().map((p) => (
              <Chip
                key={p.uuid}
                label={p.name}
                selected={selectedPluginIds().includes(p.uuid)}
                onPress={() => togglePlugin(p.uuid)}
              />
            ))}
          </View>
          <View class="flex-row items-center" style={{ columnGap: 6 }}>
            <Chip
              label="按源分组"
              selected={viewLayout() === "grouped"}
              onPress={() => viewLayout.set("grouped")}
            />
            <Chip
              label="合并列表"
              selected={viewLayout() === "merged"}
              onPress={() => viewLayout.set("merged")}
            />
            <Button variant="text" size="small" label="存书签" onPress={saveBookmark} />
            <Button variant="text" size="small" label="订阅" onPress={saveSubscription} />
          </View>
        </View>

        {notice() ? <Text style={{ fontSize: 12, color: c().primary }}>{notice()}</Text> : null}
        {errorMsg() ? <Text style={{ fontSize: 12, color: c().error }}>{errorMsg()}</Text> : null}
      </View>

      <Scroll style={{ flex: 1 }}>
        <View class="flex-col p-[16px]" style={{ rowGap: 16 }}>
          {outcomes().length === 0 && bookmarks().length > 0 ? (
            <View class="flex-col" style={{ rowGap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                搜索书签
              </Text>
              <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
                {bookmarks().map((bm, idx) => (
                  <Chip
                    key={`${String(bm.uniqueKey ?? idx)}`}
                    label={`${String(bm.keyword ?? "")} · ${String(bm.source ?? "")}`}
                    onPress={() => {
                      query.set(String(bm.keyword ?? ""));
                      selectedPluginIds.set([String(bm.source ?? "")]);
                      void runSearch([String(bm.source ?? "")]);
                    }}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {viewLayout() === "grouped" ? (
            outcomes().map((o) => (
              <View
                key={o.pluginId}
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
                    {o.pluginId}（{o.ok ? `${o.items.length} 条` : "失败"}
                    {o.filteredCount > 0 ? `，已屏蔽 ${o.filteredCount}` : ""}）
                  </Text>
                  <Button
                    variant="text"
                    size="small"
                    label={o.ok ? "刷新此源" : "重试此源"}
                    onPress={() => void runSearch([o.pluginId])}
                  />
                </View>
                {!o.ok ? (
                  <Text style={{ fontSize: 12, color: c().error }}>
                    {o.error ?? "请求失败"}
                  </Text>
                ) : (
                  <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
                    {o.items.map((comic) => (
                      <Chip
                        key={`${comic.pluginId}:${comic.comicId}`}
                        label={comic.title}
                        onPress={() => props.onOpenComic(comic)}
                      />
                    ))}
                  </View>
                )}
              </View>
            ))
          ) : (
            <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
              {mergedItems().map((comic) => (
                <Chip
                  key={`${comic.pluginId}:${comic.comicId}`}
                  label={`${comic.title} · ${comic.pluginId}`}
                  onPress={() => props.onOpenComic(comic)}
                />
              ))}
            </View>
          )}
        </View>
      </Scroll>
    </View>
  );
}
