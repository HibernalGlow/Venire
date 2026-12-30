/**
 * Independent Rossi Updates (追更 & Search Subscriptions) page (`NSH-95`).
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeComicSummary,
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

  const follows = () => {
    refreshTick();
    return queryBookshelf("follows.list") as Record<string, unknown>[];
  };
  const subscriptions = () => {
    refreshTick();
    return queryBookshelf("subscriptions.list") as Record<string, unknown>[];
  };

  return (
    <View testID="rossi-updates-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
      <View
        class="flex-row items-center justify-between px-[16px] py-[12px]"
        style={{
          borderBottomWidth: 1,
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
            label={`搜索订阅 (${subscriptions().length})`}
            selected={viewMode() === "subscriptions"}
            onPress={() => viewMode.set("subscriptions")}
          />
        </View>
        <Button
          variant="tonal"
          size="small"
          label="刷新动态"
          onPress={() => refreshTick.update((v) => v + 1)}
        />
      </View>

      <Scroll style={{ flex: 1 }}>
        <View class="flex-col p-[16px]" style={{ rowGap: 10 }}>
          {viewMode() === "follows" ? (
            follows().length === 0 ? (
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                暂无追更漫画。在详情页点击「追更」后，新章节动态会汇总至此。
              </Text>
            ) : (
              follows().map((row, idx) => {
                const source = String(row.source ?? "");
                const comic = normalizeComicSummary(source, row);
                const hasUpdate = Boolean(row.hasUpdate);
                const latestTitle = String(row.detectedChapterTitle ?? "");
                return (
                  <View
                    key={`${String(row.uniqueKey ?? comic.comicId)}-${idx}`}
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
                        {hasUpdate ? "[更新] " : ""}
                        {comic.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                        {source}
                        {latestTitle ? ` · 最新：${latestTitle}` : ""}
                      </Text>
                    </View>
                    <Button variant="text" size="small" label="查看" onPress={() => props.onOpenComic(comic)} />
                  </View>
                );
              })
            )
          ) : subscriptions().length === 0 ? (
            <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
              暂无搜索订阅。在「搜索」页保存关键词后可追踪最新更新。
            </Text>
          ) : (
            subscriptions().map((sub, idx) => {
              const source = String(sub.source ?? "");
              const kw = String(sub.keyword ?? "");
              const hasUpdate = Boolean(sub.hasUpdate);
              return (
                <View
                  key={`${String(sub.uniqueKey ?? kw)}-${idx}`}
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
                      {hasUpdate ? "[新结果] " : ""}
                      {kw}
                    </Text>
                    <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                      {source} · {String(sub.detectedFirstComicTitle ?? "等待检测")}
                    </Text>
                  </View>
                  <Button
                    variant="text"
                    size="small"
                    label="打开搜索"
                    onPress={() => props.onRunSearch?.(source, kw)}
                  />
                </View>
              );
            })
          )}
        </View>
      </Scroll>
    </View>
  );
}
