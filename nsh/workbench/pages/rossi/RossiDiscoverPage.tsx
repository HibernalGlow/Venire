import { SiteScroll, SiteTitle, SiteTitleWorkspaceAnchor } from "../../src/MobileSiteChrome";
// A retained Rossi page. Only the bookshelf cloud picker owns a source rail.
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiScene, RossiScheme } from "./RossiScene";
import { computed, Image, Scroll, signal, Text, View } from "nsh";
import { TUNE } from "nsh-m3/icons/rounded";
import { PageAction } from "./RossiPageRail";
import { RossiPluginHome } from "./RossiPluginHome";
import { createDiscoverViewport, type DiscoverViewport } from "./discoverViewport";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { AppGlyphs, VenireGlyph } from "../../../packages/venire-ui/src/components/icons/VenireGlyph";
import { nextPtiloFeedLayoutMode } from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  type BreezeAction,
} from "../../../packages/venire-ui/src/components/rossi/BreezeSchemeRenderer";
import { createRecommendLayout } from "../PtiloRecommendPage";
import { ASPECT_MODE_LABELS, INFO_STYLE_LABELS } from "../ptilo_recommend_page_shared";
import { BoardSettings } from "../../src/SettingWidgets";
import type { FreyaSharedStore } from "../../src/freyaSharedStore";
import { TopBarConfiguredActions, TopBarInlineSearchSlot } from "../../src/topBarZoneAdapter";
import {
  loadRossiPreferences,
  listInstalledBreezePlugins,
  normalizeComicSummary,
  type BreezeComicSummary,
  type BreezeShortcut,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";

export interface RossiDiscoverPageProps {
  readonly compact: boolean;
  readonly cloud?: boolean;
  readonly belowHeader?: () => import("nsh").JSX.Element;
  readonly bubbleSlot?: () => import("nsh").JSX.Element;
  readonly viewport?: DiscoverViewport;
  readonly pages?: import("./rossiPages").RossiPages;
  readonly sources?: readonly BreezePluginInfoRecord[];
  readonly onCover?: (url:string) => void;
  readonly sharedStore?: FreyaSharedStore;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
  readonly onOpenPlugins: () => void;
  readonly onOpenSearch: (pluginId?: string, keyword?: string, extern?: Record<string, unknown>) => void;
}

export function RossiDiscoverPage(props: RossiDiscoverPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const store = props.sharedStore ?? BoardSettings() ?? undefined;
  const layout = createRecommendLayout(store);
  const showDensityPopover = signal(false);
  const showJumpPopover = signal(false);
  const jumpInput = signal("1");
  const jumpError = signal("");
  const pageId = props.cloud ? "rossi:bookshelf" : "rossi:discover";
  const zoneConfig = () => store?.resolveTopBarConfigForPage(pageId);
  // Freya writes share a snapshot. Changing the global sidebar setting must
  // not invalidate the whole stage via its top-bar or card preferences.
  const mergeHeader = computed(() => zoneConfig()?.mergeHeaderRows !== false);
  const feedMode = computed(() => layout.layoutMode());
  const controlSize = () => (props.compact ? 34 : 36);

  const prefs = loadRossiPreferences();
  const side = prefs.tabSide ?? "left";
  const railWidth = Math.min(260, Math.max(68, prefs.tabRailWidth ?? 188));
  const initError = signal("");
  const installed = props.sources ? [] : listInstalledBreezePlugins(msg => initError.set(msg)).filter(p => p.isEnabled);
  const plugins = () => props.sources ?? installed;
  const viewport = props.viewport ?? createDiscoverViewport(props.cloud);
  const {selectedPluginId, railExpanded, tabs, activeTabIdx, loading, error, breadcrumbs, loadPluginHome} = viewport;
  const activePlugin = () => plugins().find(p => p.uuid === selectedPluginId());
  const currentTab = () => tabs()[activeTabIdx()];
  const selectedShortcut = computed(() => {
    const root = breadcrumbs()[0];
    return root && activePlugin()?.shortcuts?.find(entry => entry.id === root.id && entry.title === root.title);
  });
  if (selectedPluginId() && !activePlugin()) viewport.home();
  if (props.cloud && plugins().length && !selectedPluginId()) void loadPluginHome(plugins()[0].uuid);

  const selectPlugin = (uuid: string) => {
    if (selectedPluginId() === uuid && (loading() || tabs().length)) return;
    void loadPluginHome(uuid);
  };

  function handleAction(action: BreezeAction, pluginId = selectedPluginId(), link?: BreezeShortcut) {
    const payload = action.payload ?? action;
    switch (action.type) {
      case "openWeb": {
        const url = String(payload.url ?? "").trim();
        if (url) props.pages?.open(pluginId,link?.title || String(payload.title || url),{kind:"web",url});
        break;
      }
      case "openComicInfo":
        props.onOpenComic(normalizeComicSummary(pluginId, (payload.comic ?? payload) as Record<string, unknown>));
        break;
      case "openSearch": {
        const extra = payload.extern as Record<string, unknown> | undefined;
        props.onOpenSearch(pluginId, String(payload.keyword ?? extra?.keyword ?? ""), extra);
        break;
      }
      case "openCloudFavorite":
      case "openComicList":
      case "openPluginFunction":
        if (props.pages) {
          const scene = payload.scene as Record<string,unknown> | undefined;
          const title = link?.title || payload.title || scene?.title || payload.id ||
            tr(action.type === "openCloudFavorite" ? "rossi.cloud" : "rossi.more");
          props.pages.open(pluginId,String(title),{kind:"shortcut",action:link?.action ?? {type:action.type,payload}});
        }
        else if (link) viewport.openShortcut(pluginId, link);
        else viewport.push({id:String(payload.id ?? ""), title:String(payload.title ?? tr("rossi.more")), action});
        break;
    }
  }
  const openShortcut = (plugin: BreezePluginInfoRecord, link: BreezeShortcut) => {
    handleAction(link.action, plugin.uuid, link);
  };

  const renderEmptyPlugins = () => (
    <View
      testID="rossi-discover-empty"
      class="flex-1 items-center justify-center p-[24px]"
      style={{ rowGap: 12 }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: c().onSurface }}>
        {initError() || tr("rossi.no_plugins")}
      </Text>
      <Text style={{ fontSize: 13, color: c().onSurfaceVariant, textAlign: "center" }}>
        {initError() ? tr("rossi.restart") : tr("rossi.enable_source")}
      </Text>
      <Button
        testID="rossi-discover-goto-plugins-btn"
        variant="filled"
        label={tr("rossi.manage")}
        onPress={props.onOpenPlugins}
      />
    </View>
  );

  const renderSourceRail = () => (
    <View
      testID="rossi-source-rail"
      class="h-full flex-col justify-between"
      style={{
        width: railExpanded() ? railWidth : 56,
        backgroundColor: c().surfaceContainerLow,
        borderRightWidth: side === "left" ? 1 : 0,
        borderLeftWidth: side === "right" ? 1 : 0,
        borderLeftColor: c().outlineVariant,
        borderRightColor: c().outlineVariant,
        paddingVertical: 10,
        paddingHorizontal: 8,
      }}
    >
      <View class="flex-1 flex-col" style={{ rowGap: 6 }}>
        <View class="flex-row items-center justify-between px-[4px]">
          {railExpanded() ? (
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
              {props.cloud ? tr("rossi.cloud") : tr("rossi.sources")}
            </Text>
          ) : null}
          <Button
            variant="text"
            size="small"
            label={railExpanded() ? tr("rossi.collapse") : tr("rossi.expand")}
            onPress={() => railExpanded.update((v) => !v)}
          />
        </View>
        <Scroll style={{ flex: 1 }}>
          <View class="flex-col" style={{ rowGap: 4 }}>
            {plugins().map((p) => {
              const active = p.uuid === selectedPluginId();
              return (
                <View
                  testID={`rossi-source-${p.uuid}`}
                  role="button"
                  accessibilityLabel={p.name}
                  accessibilityState={{ selected: active }}
                  onPress={() => selectPlugin(p.uuid)}
                  class="flex-row items-center rounded-[12px] px-[8px] py-[8px]"
                  style={{
                    columnGap: 8,
                    backgroundColor: active ? c().secondaryContainer : "transparent",
                  }}
                >
                  {prefs.tabIconEnabled === false && railExpanded() ? null : p.iconUrl ? (
                    <Image src={p.iconUrl} style={{ width: 24, height: 24, borderRadius: 6 }} />
                  ) : (
                    <View
                      class="items-center justify-center rounded-[6px]"
                      style={{ width: 24, height: 24, backgroundColor: c().primaryContainer }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "700", color: c().onPrimaryContainer }}>
                        {p.name.slice(0, 1)}
                      </Text>
                    </View>
                  )}
                  {railExpanded() ? (
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        fontWeight: active ? "700" : "500",
                        color: active ? c().onSecondaryContainer : c().onSurface,
                        numberOfLines: 1,
                      }}
                    >
                      {p.name}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Scroll>
      </View>

      <Button
        testID="rossi-source-rail-manage-plugins"
        variant="tonal"
        size="small"
        label={railExpanded() ? tr("rossi.manage") : tr("rossi.plugins")}
        onPress={props.onOpenPlugins}
      />
    </View>
  );

  const renderHorizontalSources = () => (
    <View class="flex-row items-center px-[12px] py-[8px]" style={{ columnGap: 8 }}>
      <Scroll horizontal style={{ flex: 1 }}>
        <View class="flex-row items-center" style={{ columnGap: 6 }}>
          {plugins().map(p => (
            <Chip testID={`rossi-source-${p.uuid}`} label={p.name}
              selected={selectedPluginId() === p.uuid} onPress={() => selectPlugin(p.uuid)} />
          ))}
        </View>
      </Scroll>
      <Button testID="rossi-source-rail-manage-plugins" size="small" variant="tonal"
        label={tr("rossi.manage")} onPress={props.onOpenPlugins} />
    </View>
  );

  const renderStage = () => {
    const plugin = activePlugin();
    if (!plugins().length) return <View class="flex-1">
      {props.pages ? <SiteTitle><View class="flex-row items-center px-[12px]">
        <Text class="flex-1 font-bold" style={{color:c().onSurface}}>{tr("rossi.home")}</Text>
        {props.bubbleSlot?.()}
        {props.onOpenTopBarCustomizer ? <PageAction icon={TUNE} testID="rossi-empty-customize"
          label={tr("rossi.customize_bar")} onPress={props.onOpenTopBarCustomizer} /> : null}
      </View></SiteTitle> : null}
      {props.belowHeader?.()}{renderEmptyPlugins()}
    </View>;
    if (!plugin) return <RossiPluginHome onCustomize={props.onOpenTopBarCustomizer}
      belowHeader={props.belowHeader} bubbleSlot={props.bubbleSlot} plugins={plugins()} compact={props.compact}
      onOpenPlugins={props.onOpenPlugins} onSearch={props.onOpenSearch}
      pages={props.pages}
      onBrowse={item => props.pages ? props.pages.open(item.uuid,item.name,{kind:"bundle"}) : selectPlugin(item.uuid)} onShortcut={openShortcut} />;
    const tab = currentTab();
    const crumbs = breadcrumbs();
    const scene = viewport.scene();
    const offset = {y:viewport.getOffset()};
    const mergeRows = mergeHeader();
    const layoutLabel =
      feedMode() === "stream" ? tr("recommend.layout_stream") : tr("recommend.layout_masonry");
    const headerActions = tab?.headerActions ?? [];
    const canGoBack = crumbs.length > (tabs().length ? 0 : 1);
    const shortcutTabs = !tabs().length && crumbs.length ? (plugin.shortcuts ?? []) : [];

    const navItems: { readonly testID: string; readonly label: string; readonly onPress: () => void }[] = [
      ...(!props.cloud ? [{ testID: "rossi-return-home", label: tr("rossi.home"), onPress: viewport.home }] : []),
      ...(canGoBack ? [{ testID: "rossi-breadcrumb-back", label: tr("rossi.back"), onPress: viewport.back }] : []),
    ];

    const tabsCluster = (
      <View class="flex-row items-center" style={{ flex: mergeRows ? 1 : undefined, minWidth: 0, columnGap: 8 }}>
        {props.compact && !props.cloud ? (
          <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ flexShrink: 0 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", letterSpacing: -0.2, color: c().onSurface }}>
              {"Rossi"}
            </Text>
          </SiteTitleWorkspaceAnchor>
        ) : null}
        {props.pages ? (
          <Text testID="rossi-page-title" class="flex-1 truncate font-bold text-[15px]" style={{color:c().onSurface}}>
            {[plugin.name, crumbs.at(-1)?.title ?? tab?.title].filter(Boolean).join(" · ")}
          </Text>
        ) : <Scroll horizontal style={{ flex: 1 }}>
          <View class="flex-row items-center" style={{ columnGap: 8 }}>
            {navItems.length > 0 ? (
              <ButtonGroup
                testID="rossi-nav-group"
                variant="connected"
                size={controlSize()}
                spacing={2}
              >
                {navItems.map((item) => (
                  <ButtonGroupItem
                    testID={item.testID}
                    label={item.label}
                    accessibilityLabel={item.label}
                    onPress={item.onPress}
                  />
                ))}
              </ButtonGroup>
            ) : null}
            {shortcutTabs.length > 0 ? (
              <ButtonGroup
                testID="rossi-shortcut-tabs-group"
                variant="connected"
                size={controlSize()}
                spacing={2}
              >
                {shortcutTabs.map((entry, index) => {
                  const selected = entry === selectedShortcut();
                  return (
                    <ButtonGroupItem
                      testID={"rossi-shortcut-tab-" + index}
                      label={entry.title}
                      accessibilityLabel={entry.title}
                      accessibilityState={{ selected }}
                      selected={selected}
                      onPress={() => {
                        if (crumbs.length === 1 && selected) return;
                        openShortcut(plugin, entry);
                      }}
                    />
                  );
                })}
              </ButtonGroup>
            ) : null}
            {tabs().length > 0 ? (
              <ButtonGroup
                testID="rossi-home-tabs-group"
                variant="connected"
                size={controlSize()}
                spacing={2}
              >
                {tabs().map((t, idx) => (
                  <ButtonGroupItem
                    testID={`rossi-home-tab-${idx}`}
                    label={t.title}
                    accessibilityLabel={t.title}
                    accessibilityState={{ selected: idx === activeTabIdx() }}
                    selected={idx === activeTabIdx()}
                    onPress={() => {
                      if (idx === activeTabIdx() && !crumbs.length) return;
                      viewport.selectTab(idx);
                    }}
                  />
                ))}
              </ButtonGroup>
            ) : null}
          </View>
        </Scroll>}
      </View>
    );

    const actionsCluster = (
      <View class="flex-row items-center shrink-0" style={{ columnGap: 6, flexShrink: 0 }}>
        {props.bubbleSlot?.()}
        <TopBarInlineSearchSlot
          zoneConfig={zoneConfig}
          hint={tr("rossi.search_source")}
          onOpenSearch={() => props.onOpenSearch(plugin.uuid)}
        />
        {headerActions.length > 0 ? (
          <ButtonGroup
            testID="rossi-plugin-header-actions"
            variant="connected"
            size={controlSize()}
            spacing={2}
          >
            {headerActions.map((entry, idx) => (
              <ButtonGroupItem
                testID={`rossi-plugin-header-action-${idx}`}
                label={String(entry.title ?? entry.label ?? tr("rossi.more"))}
                onPress={() => handleAction((entry.action ?? entry) as BreezeAction)}
              />
            ))}
          </ButtonGroup>
        ) : null}
        <TopBarConfiguredActions
          testID="rossi-action-group"
          zoneConfig={zoneConfig}
          ruleSource="pageActions"
          size={controlSize}
          spacing={2}
          onOpenCustomize={props.onOpenTopBarCustomizer}
          actions={[
            ...(scene?.result()?.isList ? [{
              id: "jump",
              testID: "rossi-jump-page-toggle",
              label: scene.result()?.totalPages
                ? `${scene.page()}/${scene.result()!.totalPages}`
                : tr("rossi.page", { page: scene.page() }),
              accessibilityLabel: scene.result()?.totalPages
                ? `${tr("rossi.jump_page")} · ${tr("rossi.page_of_total", { page: scene.page(), total: scene.result()!.totalPages! })}`
                : `${tr("rossi.jump_page")} · ${tr("rossi.page", { page: scene.page() })}`,
              selected: showJumpPopover(),
              loading: scene.pending(),
              onPress: () => {
                const opening = !showJumpPopover();
                if (opening) {
                  showDensityPopover.set(false);
                  jumpInput.set(String(scene.page()));
                  jumpError.set("");
                }
                showJumpPopover.set(opening);
              },
              renderIcon: (sel: boolean) => (
                <VenireGlyph
                  name={AppGlyphs.book}
                  size={17}
                  color={() => (sel ? c().onPrimary : c().onSurface)}
                />
              ),
            }] : []),
            {
              id: "layout",
              testID: "rossi-layout-toggle",
              label: layoutLabel,
              accessibilityLabel: showDensityPopover()
                ? tr("recommend.collapse_density_a11y", { layout: layoutLabel })
                : tr("recommend.toggle_density_a11y", { layout: layoutLabel }),
              selected: showDensityPopover(),
              onPress: () => {
                const opening = !showDensityPopover();
                if (opening) showJumpPopover.set(false);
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
            ...(zoneConfig()?.showSearchBox ? [] : [{
              id: "search",
              testID: "rossi-search-source",
              label: tr("rossi.search_source"),
              accessibilityLabel: tr("rossi.search_source"),
              onPress: () => props.onOpenSearch(plugin.uuid),
              renderIcon: (sel: boolean) => (
                <VenireGlyph
                  name="search"
                  size={17}
                  color={() => (sel ? c().onPrimary : c().onSurface)}
                />
              ),
            }]),
            {
              id: "refresh",
              testID: "rossi-refresh-current",
              label: tr("rossi.refresh"),
              accessibilityLabel: tr("rossi.refresh"),
              loading: loading(),
              onPress: viewport.refresh,
              renderIcon: (sel: boolean) => (
                <VenireGlyph
                  name="refresh"
                  size={17}
                  color={() => (sel ? c().onPrimary : loading() ? c().onSurfaceVariant : c().onSurface)}
                />
              ),
            },
          ]}
        />
      </View>
    );

    return (
      <View class="flex-1 flex-col relative">
        <SiteTitle>
          <View
            testID="rossi-discover-topbar"
            class={mergeRows ? "flex-row items-center justify-between px-[16px] py-[10px]" : "flex-col px-[16px] py-[10px]"}
            style={{
              columnGap: 10,
              rowGap: mergeRows ? 0 : 8,
              borderBottomWidth: 1,
              borderBottomColor: c().outlineVariant,
              backgroundColor: c().surface,
            }}
          >
            {tabsCluster}
            {mergeRows ? actionsCluster : (
              <View class="flex-row items-center justify-end">
                {actionsCluster}
              </View>
            )}
          </View>
        </SiteTitle>
        {props.belowHeader?.()}

        <SiteScroll style={{ flex: 1 }} contentOffset={offset} onScroll={event => viewport.setOffset(event.offset.y)}>
          <View class="flex-col p-[16px]" style={{ rowGap: 14 }}>
            {showDensityPopover() ? (
              <Card
                testID="rossi-density-popover"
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
                        accessibilityLabel={tr("recommend.switch_layout_a11y", { layout: layoutLabel })}
                        accessibilityState={{ selected: layout.layoutMode() === "stream" }}
                        label={layoutLabel}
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
                        testID="rossi-weighted-wall-toggle"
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
            {showJumpPopover() && scene?.result()?.isList ? (() => {
              const total = scene.result()?.totalPages;
              const current = scene.page();
              const busy = scene.pending();
              const canNext = total != null ? current < total : scene.result()?.more !== false;
              const runJump = (target: number) => {
                viewport.setOffset(0);
                showJumpPopover.set(false);
                jumpError.set("");
                void scene.jumpToPage(target);
              };
              const submitJump = () => {
                const raw = jumpInput().trim();
                if (!/^\d+$/.test(raw)) {
                  jumpError.set(tr("rossi.invalid_page"));
                  return;
                }
                const parsed = Number.parseInt(raw, 10);
                if (!Number.isFinite(parsed) || parsed < 1) {
                  jumpError.set(tr("rossi.invalid_page"));
                  return;
                }
                if (total != null && parsed > total) {
                  jumpError.set(tr("rossi.page_out_of_range", { total }));
                  return;
                }
                runJump(parsed);
              };
              return (
                <Card
                  testID="rossi-jump-page-popover"
                  variant="outlined"
                  shape="extraLarge"
                  containerColor="surfaceContainer"
                >
                  <View style={{ padding: 10, gap: 8 }}>
                    <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
                        {total != null
                          ? tr("rossi.page_of_total", { page: current, total })
                          : tr("rossi.page", { page: current })}
                      </Text>
                      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                        <ButtonGroupItem
                          testID="rossi-jump-prev"
                          label={tr("rossi.previous")}
                          accessibilityLabel={tr("rossi.previous")}
                          disabled={busy || current <= 1}
                          onPress={() => runJump(current - 1)}
                        />
                        <ButtonGroupItem
                          testID="rossi-jump-next"
                          label={tr("rossi.next")}
                          accessibilityLabel={tr("rossi.next")}
                          disabled={busy || !canNext}
                          onPress={() => runJump(current + 1)}
                        />
                      </ButtonGroup>
                    </View>
                    <View class="flex-row items-center" style={{ gap: 8 }}>
                      <View class="flex-1">
                        <TextField
                          testID="rossi-jump-page-input"
                          value={jumpInput()}
                          onChange={(e) => { jumpInput.set(e.value); if (jumpError()) jumpError.set(""); }}
                          placeholder={tr("rossi.page_input_placeholder")}
                          onSubmit={submitJump}
                        />
                      </View>
                      <Button
                        testID="rossi-jump-page-submit"
                        variant="filled"
                        size="small"
                        label={tr("rossi.jump")}
                        disabled={busy}
                        onPress={submitJump}
                      />
                    </View>
                    {jumpError() ? (
                      <Text testID="rossi-jump-page-error" style={{ fontSize: 12, color: c().error }}>
                        {jumpError()}
                      </Text>
                    ) : null}
                  </View>
                </Card>
              );
            })() : null}
            {loading() ? (
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                {tr("rossi.loading_source", {name: plugin.name})}
              </Text>
            ) : error() ? (
              <View class="flex-col" style={{ rowGap: 8 }}>
                <Text style={{ fontSize: 13, color: c().error }}>
                  {tr("rossi.error")} · {error()}
                </Text>
                <Button
                  variant="tonal"
                  size="small"
                  label={tr("rossi.retry")}
                  onPress={viewport.refresh}
                />
              </View>
            ) : scene ? (
              <View class="flex-col" style={{rowGap: 12}}>
                {!props.pages && crumbs.length ? <Text style={{fontSize: 16, fontWeight: "700", color: c().onSurface}}>{crumbs.at(-1)?.title}</Text> : null}
                <RossiScene onCover={props.onCover} pluginId={plugin.uuid} viewport={scene} layout={layout} showFeedHeader={false} onSearch={props.onOpenSearch} onAction={handleAction} onOpenComic={props.onOpenComic} />
              </View>
            ) : tab ? (
              <RossiScheme onCover={props.onCover}
                scheme={tab.pageScheme}
                data={tab.pageData}
                pluginId={plugin.uuid}
                layout={layout}
                showFeedHeader={false}
                onOpenComic={props.onOpenComic}
                onSearch={props.onOpenSearch}
                onAction={handleAction}
              />
            ) : (
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                {tr("rossi.no_tabs")}
              </Text>
            )}
          </View>
        </SiteScroll>

      </View>
    );
  };

  return (
    <View testID="rossi-discover-page" class={side === "top" ? "flex-1 flex-col" : "flex-1 flex-row"} style={{ backgroundColor: c().surface }}>
      {props.cloud && !props.compact && selectedPluginId() && side === "top" ? renderHorizontalSources() : null}
      {props.cloud && !props.compact && selectedPluginId() && side === "left" ? renderSourceRail() : null}
      {renderStage()}
      {props.cloud && !props.compact && selectedPluginId() && side === "right" ? renderSourceRail() : null}
    </View>
  );
}
