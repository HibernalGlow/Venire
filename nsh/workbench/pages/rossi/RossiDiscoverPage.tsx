import { SiteScroll, SiteTitle, SiteTitleWorkspaceAnchor } from "../../src/MobileSiteChrome";
/**
 * Source-rail-driven Rossi Discover page (`NSH-95`, User Decision 1a).
 * - Desktop (`>= 760px`): collapsible secondary source rail (enabled Breeze plugins)
 *   + single content stage with horizontal plugin tabs and in-page breadcrumb stack.
 * - Mobile (`< 760px`): top plugin tabs + floating bottom source-switcher pill.
 * Zero nested multi-split tabs (`PlatTabGroup` retired).
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiScene, RossiScheme } from "./RossiScene";
import { cleanup, Image, Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  type BreezeAction,
} from "../../../packages/venire-ui/src/components/rossi/BreezeSchemeRenderer";
import {
  fetchBreezeHomeTabs, loadRossiPreferences,
  listInstalledBreezePlugins,
  normalizeComicSummary,
  type BreezeComicSummary,
  type BreezeHomeTab,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";

export interface RossiDiscoverPageProps {
  readonly compact: boolean;
  readonly cloud?: boolean;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
  readonly onOpenPlugins: () => void;
  readonly onOpenSearch: (pluginId?: string, keyword?: string, extern?: Record<string, unknown>) => void;
}

interface BreadcrumbEntry {
  readonly title: string;
  readonly action: BreezeAction;
}

export function RossiDiscoverPage(props: RossiDiscoverPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const prefs = loadRossiPreferences();
  const side = prefs.tabSide ?? "left";
  const railWidth = Math.min(260, Math.max(68, prefs.tabRailWidth ?? 188));
  const initError = signal("");
  const plugins = signal<readonly BreezePluginInfoRecord[]>(
    listInstalledBreezePlugins(msg => initError.set(msg)).filter((p) => p.isEnabled),
  );
  const selectedPluginId = signal<string>(plugins()[0]?.uuid ?? "");
  const railExpanded = signal(true);
  const tabs = signal<readonly BreezeHomeTab[]>([]);
  const activeTabIdx = signal(0);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const breadcrumbs = signal<readonly BreadcrumbEntry[]>([]);
  const sourcePickerOpen = signal(false);

  let generation = 0;
  cleanup(() => { generation++; });
  const loadPluginHome = async (pluginId: string) => {
    const ticket = ++generation;
    tabs.set([]);
    if (!pluginId) {
      tabs.set([]);
      return;
    }
    loading.set(true);
    error.set(null);
    breadcrumbs.set([]);
    activeTabIdx.set(0);
    const res = await fetchBreezeHomeTabs(pluginId, props.cloud).catch(e => ({ok:false as const, error:String(e)}));
    if (generation !== ticket) return;
    loading.set(false);
    if (!res.ok) {
      error.set(res.error);
      tabs.set([]);
      return;
    }
    tabs.set(res.tabs);
  };

  if (selectedPluginId()) {
    void loadPluginHome(selectedPluginId());
  }

  const selectPlugin = (uuid: string) => {
    sourcePickerOpen.set(false);
    if (selectedPluginId() === uuid) return;
    selectedPluginId.set(uuid);
    void loadPluginHome(uuid);
  };

  const activePlugin = () => plugins().find((p) => p.uuid === selectedPluginId()) ?? null;
  const currentTab = () => tabs()[activeTabIdx()] ?? null;

  const handleAction = (action: BreezeAction) => {
    const pid = selectedPluginId();
    const payload = (action.payload ?? action) as Record<string, unknown>;
    switch (action.type) {
      case "openComicInfo": {
        const raw = (payload.comic ?? payload) as Record<string, unknown>;
        props.onOpenComic(normalizeComicSummary(pid, raw));
        return;
      }
      case "openSearch": {
        const kw = String(payload.keyword ?? "");
        props.onOpenSearch(pid, kw, payload.extern as Record<string, unknown> | undefined);
        return;
      }
      case "openComicList":
      case "openPluginFunction": {
        const title = String(payload.title ?? action.type);
        breadcrumbs.update((prev) => [...prev, { title, action }]);
        return;
      }
      default:
        return;
    }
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
    if (!plugin) return renderEmptyPlugins();
    const tab = currentTab();
    const crumbs = breadcrumbs();
    const action = crumbs.at(-1)?.action;
    const payload = action?.payload ?? action;
    const scene = payload ? (payload.scene ?? payload) as Record<string, unknown> : tab?.scene;

    return (
      <View class="flex-1 flex-col relative">
        <SiteTitle>
          <View
            class="flex-row items-center justify-between px-[16px] py-[10px]"
            style={{
              columnGap: 10,
              borderBottomWidth: 1,
              borderBottomColor: c().outlineVariant,
              backgroundColor: c().surface,
            }}
          >
            {props.compact && !props.cloud ? (
              <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ flexShrink: 0 }}>
                <Text style={{ fontSize: 18, fontWeight: "800", letterSpacing: -0.2, color: c().onSurface }}>
                  {"Rossi"}
                </Text>
              </SiteTitleWorkspaceAnchor>
            ) : null}
            <Scroll horizontal style={{ flex: 1 }}>
              <View class="flex-row items-center" style={{ columnGap: 8 }}>
                {crumbs.length > 0 ? (
                  <Button
                    variant="text"
                    size="small"
                    label={tr("rossi.back")}
                    onPress={() => breadcrumbs.update((prev) => prev.slice(0, -1))}
                  />
                ) : null}
                {tabs().map((t, idx) => (
                  <Chip
                    testID={`rossi-home-tab-${idx}`}
                    label={t.title}
                    selected={idx === activeTabIdx()}
                    onPress={() => {
                      activeTabIdx.set(idx);
                      breadcrumbs.set([]);
                    }}
                  />
                ))}
              </View>
            </Scroll>
            <View class="flex-row items-center" style={{ columnGap: 6 }}>
              {(tab?.headerActions ?? []).map((entry, i) => (
                <Button variant="text" size="small" label={String(entry.title ?? entry.label ?? tr("rossi.more"))}
                  onPress={() => handleAction((entry.action ?? entry) as BreezeAction)} />
              ))}
              <Button
                variant="outlined"
                size="small"
                testID="rossi-search-source"
                label={tr("rossi.search_source")}
                onPress={() => props.onOpenSearch(plugin.uuid)}
              />
              <Button
                variant="text"
                size="small"
                label={tr("rossi.refresh")}
                onPress={() => void loadPluginHome(plugin.uuid)}
              />
            </View>
          </View>
        </SiteTitle>

        <SiteScroll style={{ flex: 1 }}>
          <View class="flex-col p-[16px]" style={{ rowGap: 14 }}>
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
                  onPress={() => void loadPluginHome(plugin.uuid)}
                />
              </View>
            ) : scene ? (
              <View class="flex-col" style={{rowGap: 12}}>
                {action ? <Text style={{fontSize: 16, fontWeight: "700", color: c().onSurface}}>{crumbs.at(-1)?.title}</Text> : null}
                <RossiScene pluginId={plugin.uuid} scene={scene} onSearch={props.onOpenSearch} onAction={handleAction} onOpenComic={props.onOpenComic} />
              </View>
            ) : tab ? (
              <RossiScheme
                scheme={tab.pageScheme}
                data={tab.pageData}
                pluginId={plugin.uuid}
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

        {props.compact && plugins().length > 0 ? (
          <View class="absolute" style={{ right: 16, bottom: 16, zIndex: 20 }}>
            <Button
              testID="rossi-mobile-source-pill"
              variant="filled"
              size="small"
              label={`源：${plugin.name}`}
              onPress={() => sourcePickerOpen.update((v) => !v)}
            />
          </View>
        ) : null}

        {props.compact && sourcePickerOpen() ? (
          <View
            class="absolute inset-0 items-center justify-end p-[16px]"
            style={{ backgroundColor: "rgba(0,0,0,0.45)", zIndex: 40 }}
            onPress={() => sourcePickerOpen.set(false)}
          >
            <View
              class="w-full flex-col rounded-[20px] p-[16px]"
              style={{ rowGap: 8, backgroundColor: c().surfaceContainerHigh }}
            >
              <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                {tr("rossi.switch")}
              </Text>
              <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
                {plugins().map((p) => (
                  <Chip
                    label={p.name}
                    selected={p.uuid === selectedPluginId()}
                    onPress={() => selectPlugin(p.uuid)}
                  />
                ))}
              </View>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View testID="rossi-discover-page" class={side === "top" ? "flex-1 flex-col" : "flex-1 flex-row"} style={{ backgroundColor: c().surface }}>
      {!props.compact && plugins().length > 0 && side === "top" ? renderHorizontalSources() : null}
      {!props.compact && plugins().length > 0 && side === "left" ? renderSourceRail() : null}
      {renderStage()}
      {!props.compact && plugins().length > 0 && side === "right" ? renderSourceRail() : null}
    </View>
  );
}
