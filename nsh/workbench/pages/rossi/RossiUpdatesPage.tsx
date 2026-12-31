import { SiteChrome, SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Independent Rossi Updates (追更 & Search Subscriptions) page (`NSH-95`).
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { cleanup, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeComicSummary, checkBreezeUpdates, subscribeBreezeShelf,
  queryBookshelf,
  type BreezeComicSummary,
} from "../../src/rossiBackend";

export interface RossiUpdatesPageProps {
  readonly compact: boolean;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
  readonly onRunSearch?: (pluginId: string, keyword: string) => void;
}

export function RossiUpdatesPage(props: RossiUpdatesPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const viewMode = signal<"follows" | "subscriptions">("follows");
  const refreshTick = signal(0);

  const busy = signal(false);
  const notice = signal("");
  cleanup(subscribeBreezeShelf(() => refreshTick.update(n => n + 1)));
  const refresh = async () => {
    if (busy()) return;
    busy.set(true);
    notice.set("");
    try {
      const {total, failed} = await checkBreezeUpdates();
      notice.set(`已检查 ${total - failed} 项` + (failed ? `，${failed} 项未能刷新，已保留上次结果` : ""));
    } catch (error) {
      notice.set(String(error));
    } finally { busy.set(false); }
  };

  const follows = () => {
    refreshTick();
    return queryBookshelf("follows.list") as Record<string, unknown>[];
  };
  const subscriptions = () => {
    refreshTick();
    return queryBookshelf("subscriptions.list") as Record<string, unknown>[];
  };

  const hasSiteChrome = Boolean(SiteChrome());

  return (
    <View testID="rossi-updates-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
      <SiteTitle divider={hasSiteChrome}>
        <View
          class="flex-row flex-wrap items-center justify-between py-[12px]"
          style={{
            paddingLeft: hasSiteChrome ? 8 : 16,
            paddingRight: 16,
            borderBottomWidth: hasSiteChrome ? 0 : 1,
            borderBottomColor: c().outlineVariant,
          }}
        >
          <View class="flex-row items-center" style={{ columnGap: 8 }}>
            <Chip
              label={`追更漫画 (${follows().length})`}
              selected={viewMode() === "follows"}
              onPress={() => viewMode.set("follows")}
            />
            <Chip
              testID="rossi-updates-subscriptions"
              label={`搜索订阅 (${subscriptions().length})`}
              selected={viewMode() === "subscriptions"}
              onPress={() => viewMode.set("subscriptions")}
            />
          </View>
          <Button
            variant="tonal"
            size="small"
            testID="rossi-check-updates"
            disabled={busy()}
            label={busy() ? tr("rossi.checking") : tr("rossi.refresh_updates")}
            onPress={() => void refresh()}
          />
        </View>
      </SiteTitle>

      {notice() ? <Text class="px-[16px]" style={{color:c().onSurfaceVariant}}>{notice()}</Text> : null}
      <SiteScroll style={{ flex: 1 }}>
        <View class="flex-col p-[16px]" style={{ rowGap: 10 }}>
          {viewMode() === "follows" ? (
            follows().length === 0 ? (
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                {tr("rossi.no_follows")}
              </Text>
            ) : (
              follows().map((row, idx) => {
                const source = String(row.source ?? "");
                const comic = normalizeComicSummary(source, row);
                const hasUpdate = Boolean(row.hasUpdate);
                const latestTitle = String(row.detectedChapterTitle ?? "");
                return (
                  <View
                    role="button"
                    onPress={() => props.onOpenComic(comic)}
                    class="flex-row items-center justify-between rounded-[14px] px-[14px] py-[12px]"
                    style={{
                      backgroundColor: hasUpdate ? c().primaryContainer : c().surfaceContainerLow,
                      borderWidth: 1,
                      borderColor: c().outlineVariant,
                    }}
                  >
                    <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
                      <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                        {hasUpdate ? tr("rossi.updated") : ""}
                        {comic.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                        {source}
                        {latestTitle ? ` · 最新：${latestTitle}` : ""}
                      </Text>
                    </View>
                    <Button variant="text" size="small" label={tr("rossi.view")} onPress={() => props.onOpenComic(comic)} />
                  </View>
                );
              })
            )
          ) : subscriptions().length === 0 ? (
            <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
              {tr("rossi.no_subs")}
            </Text>
          ) : (
            subscriptions().map((sub, idx) => {
              const source = String(sub.source ?? "");
              const kw = String(sub.keyword ?? "");
              const hasUpdate = Boolean(sub.hasUpdate);
              return (
                <View
                  role="button"
                  onPress={() => props.onRunSearch?.(source, kw)}
                  class="flex-row items-center justify-between rounded-[14px] px-[14px] py-[12px]"
                  style={{
                    backgroundColor: hasUpdate ? c().tertiaryContainer : c().surfaceContainerLow,
                    borderWidth: 1,
                    borderColor: c().outlineVariant,
                  }}
                >
                  <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                      {hasUpdate ? tr("rossi.result") : ""}
                      {kw}
                    </Text>
                    <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                      {source} · {String(sub.detectedFirstComicTitle ?? tr("rossi.waiting"))}
                    </Text>
                  </View>
                  <Button
                    variant="text"
                    size="small"
                    label={tr("rossi.open_search")}
                    onPress={() => props.onRunSearch?.(source, kw)}
                  />
                </View>
              );
            })
          )}
        </View>
      </SiteScroll>
    </View>
  );
}
