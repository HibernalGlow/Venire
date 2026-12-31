import { SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Unified Rossi Bookshelf page (`NSH-95` + `NSH-110`):
 * 4 segmented views: Favorites (with folders) / History / Offline Downloads / Cloud Favorites.
 * Context menu layout & shelf mutations are resolved through Crux `StateFacade`.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiDiscoverPage } from "./RossiDiscoverPage";
import { cleanup, computed, effect, Scroll, signal, Text, View } from "nsh";
import { Button, Chip, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeComicSummary, subscribeBreezeShelf,
  loadRossiPreferences, loadRossiShelf, queryBookshelf,
  type BreezeComicSummary,
} from "../../src/rossiBackend";
import {
  dispatchRossiDomainEvent,
  hydrateRossiShelfFolders,
  resolveRossiShelfContextMenu,
  type RossiContextMenuPlannedEntry,
} from "../../src/rossiCruxBridge";

export type RossiBookshelfTab = "favorites" | "history" | "downloads" | "cloud";

export interface RossiBookshelfPageProps {
  readonly compact: boolean;
  readonly onOpenPlugins: () => void;
  readonly onOpenSearch: (pluginId?: string, keyword?: string) => void;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
}

const SHELF_MENU_LABELS: Readonly<Record<string, string>> = {
  open_detail: "打开详情",
  link_folder: "加入分组",
  unlink_folder: "移出分组",
  export_cbz: "导出 CBZ",
  search_author: "搜索作者",
};

export function RossiBookshelfPage(props: RossiBookshelfPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const prefs = loadRossiPreferences();
  const activeTab = signal<RossiBookshelfTab>(prefs.homePageIndex === 1 ? "history" : prefs.homePageIndex === 2 ? "downloads" : "favorites");
  const visible = signal(40);
  const filterText = signal("");
  const folder = signal("");
  const openMenuKey = signal<string | null>(null);
  const revision = signal(0);
  cleanup(subscribeBreezeShelf(() => revision.update(n => n + 1)));

  const selectTab = (tab: RossiBookshelfTab) => {
    folder.set("");
    visible.set(40);
    openMenuKey.set(null);
    activeTab.set(tab);
  };
  const folders = computed(() => {
    revision();
    const tab = activeTab();
    if (tab === "history" || tab === "cloud" ||
        (tab === "downloads" ? prefs.hideDownloadFolders : prefs.hideFavoriteFolders)) return [];
    return queryBookshelf("folders.list", {
      typeData: tab === "downloads" ? "download" : "favorite", ascending:true,
    }) as Record<string,unknown>[];
  });
  effect(() => {
    const list = folders();
    const tab = activeTab();
    if (!list.length) return;
    hydrateRossiShelfFolders(
      list.map((f, idx) => ({
        sync_id: String(f.syncId ?? f.id ?? idx),
        name: String(f.name ?? tr("rossi.folders")),
        folder_type: tab === "downloads" ? "download" : "favorite",
        sort_order: typeof f.sortOrder === "number" ? f.sortOrder : idx,
        item_count: typeof f.itemCount === "number" ? f.itemCount : 0,
      })),
    );
  });
  const page = computed(() => {
    revision();
    return activeTab() === "cloud" ? {rows:[],count:0,failed:false}
      : loadRossiShelf(activeTab(), folder(), filterText(), visible());
  });

  const buildMenuActions = (comic: BreezeComicSummary): readonly RossiContextMenuPlannedEntry[] => {
    const currentFolder = folder();
    const availableFolders = folders();
    const plan = resolveRossiShelfContextMenu({
      scope: `bookshelf_${activeTab()}`,
      supportsIconStrip: true,
      entries: [
        { id: "open_detail", available: true, persistent: true },
        { id: "link_folder", available: availableFolders.length > 0 && !currentFolder, persistent: true },
        { id: "unlink_folder", available: Boolean(currentFolder), persistent: true },
        { id: "export_cbz", available: activeTab() === "downloads", persistent: true },
        { id: "search_author", available: Boolean(comic.author), persistent: false },
      ],
    });
    return [...plan.top_strip, ...plan.top_rows, ...plan.list, ...plan.bottom_rows, ...plan.bottom_strip, ...plan.ephemeral];
  };

  const runMenuAction = (actionId: string, comic: BreezeComicSummary) => {
    openMenuKey.set(null);
    const uniqueKey = `${comic.pluginId}:${comic.comicId}`;
    const currentFolder = folder();
    if (actionId === "open_detail") {
      props.onOpenComic(comic);
    } else if (actionId === "link_folder") {
      const targetFolder = folders()[0];
      const syncId = String(targetFolder?.syncId ?? "");
      if (syncId) {
        dispatchRossiDomainEvent("rossi_shelf", {
          op: "link_comic_to_folder",
          comic_unique_key: uniqueKey,
          folder_sync_id: syncId,
          folder_type: activeTab() === "downloads" ? "download" : "favorite",
        });
      }
    } else if (actionId === "unlink_folder" && currentFolder) {
      dispatchRossiDomainEvent("rossi_shelf", {
        op: "unlink_comic_from_folder",
        comic_unique_key: uniqueKey,
        folder_sync_id: currentFolder,
      });
    } else if (actionId === "export_cbz") {
      dispatchRossiDomainEvent("rossi_shelf", {
        op: "request_comic_export",
        unique_key: uniqueKey,
        destination_path: "",
        format: "cbz",
      });
    } else if (actionId === "search_author" && comic.author) {
      props.onOpenSearch(comic.pluginId, comic.author);
    }
  };

  return (
    <View testID="rossi-bookshelf-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
      <SiteTitle>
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
                onPress={() => selectTab("favorites")}
              />
              <Chip
                testID="rossi-shelf-history"
                label={tr("rossi.history")}
                selected={activeTab() === "history"}
                onPress={() => selectTab("history")}
              />
              <Chip
                testID="rossi-shelf-downloads"
                label={tr("rossi.downloads")}
                selected={activeTab() === "downloads"}
                onPress={() => selectTab("downloads")}
              />
              {prefs.showPluginCloudFavorite !== false ? <Chip
                testID="rossi-shelf-cloud"
                label={tr("rossi.cloud")}
                selected={activeTab() === "cloud"}
                onPress={() => selectTab("cloud")}
              /> : null}
            </View>
            {activeTab() !== "cloud" ? <View style={{ width: props.compact ? "100%" : 240 }}>
              <TextField
                value={filterText()}
                onChange={(e) => { visible.set(40); filterText.set(e.value); }}
                placeholder={tr("rossi.filter")}
              />
            </View> : null}
          </View>

          {folders().length > 0 ? (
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
      </SiteTitle>

      {activeTab() === "cloud" ? (
        <RossiDiscoverPage cloud compact={props.compact} onOpenComic={props.onOpenComic}
          onOpenPlugins={props.onOpenPlugins} onOpenSearch={props.onOpenSearch} />
      ) : <SiteScroll style={{ flex: 1 }}>
        <View class="flex-col p-[16px]" style={{ rowGap: 10 }}>
          {page().count === 0 ? (
            <View class="p-[24px] items-center">
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                {tr(page().failed ? "rossi.shelf_failed" : "rossi.empty")}
              </Text>
            </View>
          ) : (
            page().rows.map((row) => {
              const source = String(row.source ?? "");
              const comic = normalizeComicSummary(source, row);
              const rowKey = `${comic.pluginId}:${comic.comicId}`;
              const chapterTitle = String(row.chapterTitle ?? "");
              const pageIndex = typeof row.pageIndex === "number" ? row.pageIndex : null;
              const menuOpen = openMenuKey() === rowKey;
              return (
                <View class="flex-col" style={{ rowGap: 6 }}>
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
                    <View class="flex-row items-center" style={{ columnGap: 6 }}>
                      <Button
                        variant="tonal"
                        size="small"
                        label={tr("rossi.details")}
                        onPress={() => props.onOpenComic(comic)}
                      />
                      <Button
                        testID={`rossi-shelf-menu-btn-${rowKey}`}
                        variant="text"
                        size="small"
                        label="···"
                        onPress={() => openMenuKey.set(menuOpen ? null : rowKey)}
                      />
                    </View>
                  </View>
                  {menuOpen ? (
                    <View
                      testID={`rossi-shelf-context-menu-${rowKey}`}
                      class="flex-row flex-wrap items-center rounded-[12px] px-[10px] py-[8px]"
                      style={{
                        backgroundColor: c().surfaceContainerHigh,
                        borderWidth: 1,
                        borderColor: c().outlineVariant,
                        columnGap: 6,
                        rowGap: 6,
                      }}
                    >
                      {buildMenuActions(comic).map((entry) => (
                        <Button
                          testID={`rossi-shelf-menu-action-${entry.id}`}
                          variant="tonal"
                          size="small"
                          label={SHELF_MENU_LABELS[entry.id] ?? entry.id}
                          onPress={() => runMenuAction(entry.id, comic)}
                        />
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
          {page().count > visible() ? <Button variant="text" testID="rossi-shelf-more"
            label={tr("rossi.load_more") + " · " + visible() + " / " + page().count}
            onPress={() => visible.update(n => n + 40)} /> : null}
        </View>
      </SiteScroll>}
    </View>
  );
}
