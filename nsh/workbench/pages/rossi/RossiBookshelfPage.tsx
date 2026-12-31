/**
 * Unified Rossi Bookshelf page (`NSH-95`):
 * 4 segmented views: Favorites (with folders) / History / Offline Downloads / Cloud Favorites.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiDiscoverPage } from "./RossiDiscoverPage";
import { cleanup, Scroll, signal, Text, View } from "nsh";
import { Button, Chip, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeComicSummary, subscribeBreezeShelf,
  queryBookshelf,
  type BreezeComicSummary,
} from "../../src/rossiBackend";

export type RossiBookshelfTab = "favorites" | "history" | "downloads" | "cloud";

export interface RossiBookshelfPageProps {
  readonly compact: boolean;
  readonly onOpenPlugins: () => void;
  readonly onOpenSearch: (pluginId?: string, keyword?: string) => void;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
}

export function RossiBookshelfPage(props: RossiBookshelfPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const activeTab = signal<RossiBookshelfTab>("favorites");
  const filterText = signal("");
  const folder = signal("");
  const revision = signal(0);
  cleanup(subscribeBreezeShelf(() => revision.update(n => n + 1)));

  const rowsForTab = (tab: RossiBookshelfTab): readonly Record<string, unknown>[] => {
    revision();
    switch (tab) {
      case "favorites":
        return queryBookshelf("favorites.list") as Record<string, unknown>[];
      case "history":
        return queryBookshelf("histories.list", { limit: 120 }) as Record<string, unknown>[];
      case "downloads":
        return [
          ...queryBookshelf("offline.list").filter(item => (item as Record<string, unknown>).status === "completed"),
          ...queryBookshelf("downloads.list"),
        ] as Record<string, unknown>[];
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
    const links = activeTab() === "favorites" && folder()
      ? new Set(queryBookshelf("links.by_folder", { typeData: "favorite", folderSyncId: folder() })
          .map(link => String((link as Record<string, unknown>).comicUniqueKey))) : null;
    return rowsForTab(activeTab()).filter((row) => {
      if (links && !links.has(String(row.uniqueKey))) return false;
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
              label={tr("rossi.favorites")}
              selected={activeTab() === "favorites"}
              onPress={() => activeTab.set("favorites")}
            />
            <Chip
              testID="rossi-shelf-history"
              label={tr("rossi.history")}
              selected={activeTab() === "history"}
              onPress={() => activeTab.set("history")}
            />
            <Chip
              testID="rossi-shelf-downloads"
              label={tr("rossi.downloads")}
              selected={activeTab() === "downloads"}
              onPress={() => activeTab.set("downloads")}
            />
            <Chip
              testID="rossi-shelf-cloud"
              label={tr("rossi.cloud")}
              selected={activeTab() === "cloud"}
              onPress={() => activeTab.set("cloud")}
            />
          </View>
          {activeTab() !== "cloud" ? <View style={{ width: props.compact ? "100%" : 240 }}>
            <TextField
              value={filterText()}
              onChange={(e) => filterText.set(e.value)}
              placeholder={tr("rossi.filter")}
            />
          </View> : null}
        </View>

        {activeTab() === "favorites" && folders().length > 0 ? (
          <Scroll horizontal>
            <View class="flex-row" style={{ columnGap: 8 }}>
              <Chip label={tr("rossi.all")} selected={!folder()} onPress={() => folder.set("")} />
              {folders().map((f) => (
                <Chip
                  label={String(f.name ?? tr("rossi.folders"))}
                  selected={folder() === String(f.syncId)}
                  onPress={() => folder.set(String(f.syncId))}
                />
              ))}
            </View>
          </Scroll>
        ) : null}
      </View>

      {activeTab() === "cloud" ? (
        <RossiDiscoverPage cloud compact={props.compact} onOpenComic={props.onOpenComic}
          onOpenPlugins={props.onOpenPlugins} onOpenSearch={props.onOpenSearch} />
      ) : <Scroll style={{ flex: 1 }}>
        <View class="flex-col p-[16px]" style={{ rowGap: 10 }}>
          {filteredItems().length === 0 ? (
            <View class="p-[24px] items-center">
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                {tr("rossi.empty")}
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
                    label={tr("rossi.details")}
                    onPress={() => props.onOpenComic(comic)}
                  />
                </View>
              );
            })
          )}
        </View>
      </Scroll>}
    </View>
  );
}
