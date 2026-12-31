import { SiteChrome, SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Unified Rossi Bookshelf page (`NSH-95`):
 * 4 segmented views: Favorites (with folders) / History / Offline Downloads / Cloud Favorites.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiDiscoverPage } from "./RossiDiscoverPage";
import { cleanup, computed, Scroll, signal, Text, View } from "nsh";
import { Button, Chip, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  normalizeComicSummary, subscribeBreezeShelf,
  loadRossiPreferences, loadRossiShelf, queryBookshelf,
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
  const prefs = loadRossiPreferences();
  const activeTab = signal<RossiBookshelfTab>(prefs.homePageIndex === 1 ? "history" : prefs.homePageIndex === 2 ? "downloads" : "favorites");
  const visible = signal(40);
  const filterText = signal("");
  const folder = signal("");
  const revision = signal(0);
  cleanup(subscribeBreezeShelf(() => revision.update(n => n + 1)));

  const selectTab = (tab: RossiBookshelfTab) => {
    folder.set("");
    visible.set(40);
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
  const page = computed(() => {
    revision();
    return activeTab() === "cloud" ? {rows:[],count:0,failed:false}
      : loadRossiShelf(activeTab(), folder(), filterText(), visible());
  });

  const hasSiteChrome = Boolean(SiteChrome());

  return (
    <View testID="rossi-bookshelf-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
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
          {page().count > visible() ? <Button variant="text" testID="rossi-shelf-more"
            label={tr("rossi.load_more") + " · " + visible() + " / " + page().count}
            onPress={() => visible.update(n => n + 40)} /> : null}
        </View>
      </SiteScroll>}
    </View>
  );
}
