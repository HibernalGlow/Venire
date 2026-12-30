/**
 * Unified Rossi Bookshelf page (`NSH-95`):
 * 4 segmented views: Favorites (with folders) / History / Offline Downloads / Cloud Favorites.
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, Chip, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeComicSummary,
  queryBookshelf,
  type BreezeComicSummary,
} from "../../src/rossiBackend";

export type RossiBookshelfTab = "favorites" | "history" | "downloads" | "cloud";

export interface RossiBookshelfPageProps {
  readonly compact: boolean;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
}

export function RossiBookshelfPage(props: RossiBookshelfPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const activeTab = signal<RossiBookshelfTab>("favorites");
  const filterText = signal("");

  const rowsForTab = (tab: RossiBookshelfTab): readonly Record<string, unknown>[] => {
    switch (tab) {
      case "favorites":
        return queryBookshelf("favorites.list") as Record<string, unknown>[];
      case "history":
        return queryBookshelf("histories.list", { limit: 120 }) as Record<string, unknown>[];
      case "downloads":
        return queryBookshelf("downloads.list") as Record<string, unknown>[];
      case "cloud":
        return [];
    }
  };

  const folders = () =>
    queryBookshelf("folders.list", {
      typeData: activeTab() === "history" ? "history" : "favorite",
      ascending: true,
    }) as Record<string, unknown>[];

  const filteredItems = () => {
    const q = filterText().trim().toLowerCase();
    return rowsForTab(activeTab()).filter((row) => {
      if (!q) return true;
      const title = String(row.title ?? "").toLowerCase();
      const source = String(row.source ?? "").toLowerCase();
      return title.includes(q) || source.includes(q);
    });
  };

  return (
    <View testID="rossi-bookshelf-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
      <View
        class="flex-col px-[16px] py-[12px]"
        style={{
          rowGap: 10,
          borderBottomWidth: 1,
          borderBottomColor: c().outlineVariant,
        }}
      >
        <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
          <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
            <Chip
              testID="rossi-shelf-favorites"
              label="收藏"
              selected={activeTab() === "favorites"}
              onPress={() => activeTab.set("favorites")}
            />
            <Chip
              testID="rossi-shelf-history"
              label="历史"
              selected={activeTab() === "history"}
              onPress={() => activeTab.set("history")}
            />
            <Chip
              testID="rossi-shelf-downloads"
              label="离线下载"
              selected={activeTab() === "downloads"}
              onPress={() => activeTab.set("downloads")}
            />
            <Chip
              testID="rossi-shelf-cloud"
              label="云收藏"
              selected={activeTab() === "cloud"}
              onPress={() => activeTab.set("cloud")}
            />
          </View>
          <View style={{ width: props.compact ? "100%" : 240 }}>
            <TextField
              value={filterText()}
              onChange={(e) => filterText.set(e.value)}
              placeholder="筛书架标题 / 来源…"
            />
          </View>
        </View>

        {activeTab() === "favorites" && folders().length > 0 ? (
          <Scroll horizontal>
            <View class="flex-row" style={{ columnGap: 8 }}>
              {folders().map((f) => (
                <Chip
                  key={String(f.syncId ?? f.id)}
                  label={String(f.name ?? "文件夹")}
                  onPress={() => {}}
                />
              ))}
            </View>
          </Scroll>
        ) : null}
      </View>

      <Scroll style={{ flex: 1 }}>
        <View class="flex-col p-[16px]" style={{ rowGap: 10 }}>
          {activeTab() === "cloud" ? (
            <View
              class="rounded-[16px] p-[20px] flex-col"
              style={{ rowGap: 6, backgroundColor: c().surfaceContainerLow }}
            >
              <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                插件云收藏
              </Text>
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                登录后将拉取各已启用 Breeze 插件的云端收藏夹（已合并入书架，不单占一级侧栏）。
              </Text>
            </View>
          ) : filteredItems().length === 0 ? (
            <View class="p-[24px] items-center">
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                暂无记录
              </Text>
            </View>
          ) : (
            filteredItems().map((row, idx) => {
              const source = String(row.source ?? "");
              const comic = normalizeComicSummary(source, row);
              const chapterTitle = String(row.chapterTitle ?? "");
              const pageIndex = typeof row.pageIndex === "number" ? row.pageIndex : null;
              return (
                <View
                  key={`${String(row.uniqueKey ?? comic.comicId)}-${idx}`}
                  role="button"
                  onPress={() => props.onOpenComic(comic)}
                  class="flex-row items-center justify-between rounded-[14px] px-[14px] py-[12px]"
                  style={{
                    backgroundColor: c().surfaceContainerLow,
                    borderWidth: 1,
                    borderColor: c().outlineVariant,
                    columnGap: 10,
                  }}
                >
                  <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface, numberOfLines: 1 }}>
                      {comic.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: c().onSurfaceVariant, numberOfLines: 1 }}>
                      {source}
                      {chapterTitle ? ` · ${chapterTitle}` : ""}
                      {pageIndex !== null ? ` · P.${pageIndex + 1}` : ""}
                    </Text>
                  </View>
                  <Button
                    variant="tonal"
                    size="small"
                    label="详情"
                    onPress={() => props.onOpenComic(comic)}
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
