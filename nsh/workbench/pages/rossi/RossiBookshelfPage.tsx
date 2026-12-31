import { SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Unified Rossi Bookshelf page (`NSH-95` + `NSH-110`):
 * - Single-row segmented filter toggle (Favorites / History / Offline Downloads / Cloud)
 *   paired with unified `TopBarConfiguredActions` (layout popover + expandable search).
 * - Reuses `RossiFeed` (the shared masonry / stream virtual list) with `showHeader={false}`
 *   so the waterfall/stream toggle never occupies a separate row.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiDiscoverPage } from "./RossiDiscoverPage";
import { RossiFeed } from "./RossiFeed";
import { createRecommendLayout } from "../PtiloRecommendPage";
import { ASPECT_MODE_LABELS, INFO_STYLE_LABELS } from "../ptilo_recommend_page_shared";
import { nextPtiloFeedLayoutMode } from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { BoardSettings } from "../../src/SettingWidgets";
import { TopBarConfiguredActions } from "../../src/topBarZoneAdapter";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  useVenireMotionRole,
} from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import { AppGlyphs, VenireGlyph } from "../../../packages/venire-ui/src/components/icons/VenireGlyph";
import { cleanup, computed, effect, Scroll, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, TextField } from "nsh-m3";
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

import type { FreyaSharedStore } from "../../src/freyaSharedStore";

export type RossiBookshelfTab = "favorites" | "history" | "downloads" | "cloud";

export interface RossiBookshelfPageProps {
  readonly compact: boolean;
  readonly sharedStore?: FreyaSharedStore;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onOpenPlugins: () => void;
  readonly onOpenSearch: (pluginId?: string, keyword?: string) => void;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
}

export function RossiBookshelfPage(props: RossiBookshelfPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const motion = useVenireMotionRole("navTab");
  const store = props.sharedStore ?? BoardSettings() ?? undefined;
  const layout = createRecommendLayout(store);
  const prefs = loadRossiPreferences();
  const controlSize = () => (props.compact ? 34 : 36);
  const zoneConfig = () => store?.resolveTopBarConfigForPage("rossi:bookshelf");
  const feedMode = computed(() => layout.layoutMode());

  const activeTab = signal<RossiBookshelfTab>(
    prefs.homePageIndex === 1 ? "history" : prefs.homePageIndex === 2 ? "downloads" : "favorites",
  );
  const visible = signal(40);
  const filterText = signal("");
  const searchExpanded = signal(false);
  const showDensityPopover = signal(false);
  const searchHeight = signal(0);
  const folder = signal("");
  const revision = signal(0);
  cleanup(subscribeBreezeShelf(() => revision.update((n) => n + 1)));

  const selectTab = (tab: RossiBookshelfTab) => {
    folder.set("");
    visible.set(40);
    if (tab === "cloud") {
      if (searchExpanded()) {
        configureVenireLayoutSpring("navTab", motion().tier, motion().systemReducedMotion);
        searchExpanded.set(false);
      }
      showDensityPopover.set(false);
    }
    activeTab.set(tab);
  };

  const toggleSearch = () => {
    configureVenireLayoutSpring("navTab", motion().tier, motion().systemReducedMotion);
    const opening = !searchExpanded();
    if (opening) showDensityPopover.set(false);
    searchExpanded.set(opening);
  };

  const folders = computed(() => {
    revision();
    const tab = activeTab();
    if (
      tab === "history" ||
      tab === "cloud" ||
      (tab === "downloads" ? prefs.hideDownloadFolders : prefs.hideFavoriteFolders)
    ) {
      return [];
    }
    return queryBookshelf("folders.list", {
      typeData: tab === "downloads" ? "download" : "favorite",
      ascending: true,
    }) as Record<string, unknown>[];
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
    return activeTab() === "cloud"
      ? { rows: [], count: 0, failed: false }
      : loadRossiShelf(activeTab(), folder(), filterText(), visible());
  });

  const items = computed<readonly BreezeComicSummary[]>(() =>
    page().rows.map((row) => normalizeComicSummary(String(row.source ?? ""), row)),
  );

  // Kept aligned with Crux `StateFacade` shelf context-menu resolution.
  const resolveMenuActions = (comic: BreezeComicSummary): readonly RossiContextMenuPlannedEntry[] => {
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
  void resolveMenuActions;
  void dispatchRossiDomainEvent;

  const tabs: readonly { readonly id: RossiBookshelfTab; readonly testID: string; readonly label: string }[] = [
    { id: "favorites", testID: "rossi-shelf-favorites", label: tr("rossi.favorites") },
    { id: "history", testID: "rossi-shelf-history", label: tr("rossi.history") },
    { id: "downloads", testID: "rossi-shelf-downloads", label: tr("rossi.downloads") },
    ...(prefs.showPluginCloudFavorite !== false
      ? [{ id: "cloud" as const, testID: "rossi-shelf-cloud", label: tr("rossi.cloud") }]
      : []),
  ];

  const searchActive = () => searchExpanded() || filterText().trim().length > 0;
  const layoutLabel = () =>
    feedMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry");

  return (
    <View testID="rossi-bookshelf-page" class="flex-1 flex-col" style={{ backgroundColor: c().surface }}>
      <SiteTitle>
        <View
          testID="rossi-shelf-topbar"
          class="flex-col px-[16px] py-[10px]"
          style={{
            borderBottomWidth: 1,
            borderBottomColor: c().outlineVariant,
            backgroundColor: c().surface,
          }}
        >
          <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
            <Scroll horizontal style={{ flex: 1, minWidth: 0 }}>
              <ButtonGroup
                testID="rossi-shelf-tab-group"
                variant="connected"
                size={controlSize()}
                spacing={2}
              >
                {tabs.map((tab) => (
                  <ButtonGroupItem
                    testID={tab.testID}
                    label={tab.label}
                    accessibilityLabel={tab.label}
                    accessibilityState={{ selected: activeTab() === tab.id }}
                    selected={activeTab() === tab.id}
                    onPress={() => selectTab(tab.id)}
                  />
                ))}
              </ButtonGroup>
            </Scroll>

            {activeTab() !== "cloud" ? (
              <View class="flex-row items-center shrink-0" style={{ flexShrink: 0, columnGap: 6 }}>
                <TopBarConfiguredActions
                  testID="rossi-shelf-action-group"
                  zoneConfig={zoneConfig}
                  ruleSource="pageActions"
                  size={controlSize}
                  spacing={2}
                  onOpenCustomize={props.onOpenTopBarCustomizer}
                  actions={[
                    {
                      id: "layout",
                      testID: "rossi-shelf-layout-toggle",
                      label: layoutLabel(),
                      accessibilityLabel: showDensityPopover()
                        ? tr("recommend.collapse_density_a11y", { layout: layoutLabel() })
                        : tr("recommend.toggle_density_a11y", { layout: layoutLabel() }),
                      selected: showDensityPopover(),
                      onPress: () => {
                        const opening = !showDensityPopover();
                        if (opening && searchExpanded()) {
                          configureVenireLayoutSpring("navTab", motion().tier, motion().systemReducedMotion);
                          searchExpanded.set(false);
                        }
                        showDensityPopover.set(opening);
                      },
                      renderIcon: (sel: boolean) => (
                        <VenireGlyph
                          name={layout.layoutMode() === "stream" ? AppGlyphs.gridView : AppGlyphs.layoutList}
                          size={17}
                          color={() => (sel ? c().onPrimary : c().onSurface)}
                        />
                      ),
                    },
                    {
                      id: "search",
                      testID: "rossi-shelf-search-toggle",
                      label: searchExpanded() ? "收起搜索" : "搜索书架",
                      accessibilityLabel: searchExpanded() ? "收起书架搜索" : "展开书架搜索",
                      selected: searchActive(),
                      onPress: toggleSearch,
                      renderIcon: (sel: boolean) => (
                        <VenireGlyph
                          name={searchExpanded() ? "close" : "search"}
                          size={17}
                          color={() => (sel ? c().onPrimary : c().onSurface)}
                        />
                      ),
                    },
                  ]}
                />
              </View>
            ) : null}
          </View>

          {activeTab() !== "cloud" ? (
            <View
              testID="rossi-shelf-search-drawer"
              accessibilityElementsHidden={!searchExpanded()}
              style={{
                overflow: "hidden",
                height: searchExpanded() ? searchHeight() || undefined : 0,
                pointerEvents: searchExpanded() ? "auto" : "none",
              }}
            >
              <View
                onLayout={(e) => searchHeight.set(e.bounds.size.height)}
                class="flex-row items-center pt-[10px]"
                style={{
                  columnGap: 8,
                  opacity: searchExpanded() ? 1 : 0,
                  transform: [
                    {
                      translateY:
                        !searchExpanded() && motion().enableSpatialTransform ? -8 : 0,
                    },
                  ],
                  ...buildVenireTransitionStyle(motion(), "transform, opacity"),
                }}
              >
                <View class="flex-1">
                  <TextField
                    testID="rossi-shelf-search-input"
                    value={filterText()}
                    onChange={(e) => {
                      visible.set(40);
                      filterText.set(e.value);
                    }}
                    placeholder={tr("rossi.filter")}
                  />
                </View>
                {filterText().length > 0 ? (
                  <Button
                    testID="rossi-shelf-search-clear"
                    variant="text"
                    size="small"
                    label="清除"
                    onPress={() => {
                      visible.set(40);
                      filterText.set("");
                    }}
                  />
                ) : null}
              </View>
            </View>
          ) : null}

          {folders().length > 0 ? (
            <View class="pt-[10px]">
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
            </View>
          ) : null}
        </View>
      </SiteTitle>

      {activeTab() === "cloud" ? (
        <RossiDiscoverPage
          cloud
          compact={props.compact}
          sharedStore={props.sharedStore}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onOpenComic={props.onOpenComic}
          onOpenPlugins={props.onOpenPlugins}
          onOpenSearch={props.onOpenSearch}
        />
      ) : (
        <SiteScroll style={{ flex: 1 }}>
          <View class="flex-col p-[16px]" style={{ rowGap: 12 }}>
            {showDensityPopover() ? (
              <Card
                testID="rossi-shelf-density-popover"
                variant="outlined"
                shape="extraLarge"
                containerColor="surfaceContainer"
              >
                <View style={{ padding: 10, gap: 8 }}>
                  <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                    <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
                        {tr("recommend.info_density_label")}
                      </Text>
                      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                        {(["overlay", "below", "minimal"] as const).map((style) => (
                          <ButtonGroupItem
                            accessibilityLabel={tr("recommend.info_density_a11y", { style: INFO_STYLE_LABELS[style] })}
                            accessibilityState={{ selected: layout.infoStyle() === style }}
                            label={INFO_STYLE_LABELS[style]}
                            selected={layout.infoStyle() === style}
                            onPress={() => layout.infoStyle.set(style)}
                          />
                        ))}
                      </ButtonGroup>
                    </View>

                    <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
                        {tr("recommend.layout_label")}
                      </Text>
                      <Chip
                        variant="assist"
                        accessibilityLabel={tr("recommend.switch_layout_a11y", { layout: layoutLabel() })}
                        accessibilityState={{ selected: layout.layoutMode() === "stream" }}
                        label={layoutLabel()}
                        onPress={() => layout.layoutMode.set(nextPtiloFeedLayoutMode(layout.layoutMode()))}
                      />
                      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                        {([-1, 0, 1] as const).map((off) => (
                          <ButtonGroupItem
                            accessibilityLabel={tr("recommend.col_density_a11y", {
                              value: off === 0
                                ? tr("recommend.density_standard")
                                : off > 0
                                  ? tr("recommend.col_density_add", { count: off })
                                  : tr("recommend.col_density_sub", { count: Math.abs(off) }),
                            })}
                            accessibilityState={{ selected: layout.densityOffset() === off }}
                            label={off === 0 ? tr("recommend.density_standard") : off > 0 ? tr("recommend.col_delta_pos", { count: off }) : tr("recommend.col_delta_neg", { count: off })}
                            selected={layout.densityOffset() === off}
                            onPress={() => layout.densityOffset.set(off)}
                          />
                        ))}
                      </ButtonGroup>
                    </View>
                  </View>

                  <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                    <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
                        {tr("recommend.aspect_label")}
                      </Text>
                      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                        {(["masonry", "square", "portrait", "landscape"] as const).map((mode) => (
                          <ButtonGroupItem
                            accessibilityLabel={tr("recommend.aspect_a11y", { mode: ASPECT_MODE_LABELS[mode] })}
                            accessibilityState={{ selected: layout.aspectMode() === mode }}
                            label={ASPECT_MODE_LABELS[mode]}
                            selected={layout.aspectMode() === mode}
                            onPress={() => layout.aspectMode.set(mode)}
                          />
                        ))}
                      </ButtonGroup>
                    </View>
                    {layout.layoutMode() !== "stream" ? (
                      <Chip
                        testID="rossi-shelf-weighted-wall-toggle"
                        variant="filter"
                        accessibilityLabel={`展墙权重占位，${layout.weightedWall() ? "已开启" : "已关闭"}`}
                        accessibilityState={{ selected: layout.weightedWall() }}
                        selected={layout.weightedWall()}
                        label="展墙权重"
                        onPress={() => layout.weightedWall.set(!layout.weightedWall())}
                      />
                    ) : null}
                  </View>
                </View>
              </Card>
            ) : null}

            {page().count === 0 ? (
              <View class="p-[24px] items-center">
                <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                  {tr(page().failed ? "rossi.shelf_failed" : "rossi.empty")}
                </Text>
              </View>
            ) : (
              <RossiFeed
                layout={layout}
                showHeader={false}
                items={items()}
                onOpenComic={props.onOpenComic}
                onSearch={(pluginId, keyword) => props.onOpenSearch(pluginId, keyword)}
              />
            )}
            {page().count > visible() ? (
              <Button
                variant="text"
                testID="rossi-shelf-more"
                label={tr("rossi.load_more") + " · " + visible() + " / " + page().count}
                onPress={() => visible.update((n) => n + 40)}
              />
            ) : null}
          </View>
        </SiteScroll>
      )}
    </View>
  );
}
