/**
 * Source-rail-driven Rossi Discover page (`NSH-95`, User Decision 1a).
 * - Desktop (`>= 760px`): collapsible secondary source rail (enabled Breeze plugins)
 *   + single content stage with horizontal plugin tabs and in-page breadcrumb stack.
 * - Mobile (`< 760px`): top plugin tabs + floating bottom source-switcher pill.
 * Zero nested multi-split tabs (`PlatTabGroup` retired).
 */

import { Image, Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  BreezeSchemeRenderer,
  type BreezeAction,
} from "../../../packages/venire-ui/src/components/rossi/BreezeSchemeRenderer";
import {
  fetchBreezeHomeTabs,
  listInstalledBreezePlugins,
  normalizeComicSummary,
  type BreezeComicSummary,
  type BreezeHomeTab,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";

export interface RossiDiscoverPageProps {
  readonly compact: boolean;
  readonly onOpenComic: (comic: BreezeComicSummary) => void;
  readonly onOpenPlugins: () => void;
  readonly onOpenSearch: (pluginId?: string, keyword?: string) => void;
}

interface BreadcrumbEntry {
  readonly title: string;
  readonly action: BreezeAction;
}

export function RossiDiscoverPage(props: RossiDiscoverPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const plugins = signal<readonly BreezePluginInfoRecord[]>(
    listInstalledBreezePlugins().filter((p) => p.isEnabled),
  );
  const selectedPluginId = signal<string>(plugins()[0]?.uuid ?? "");
  const railExpanded = signal(true);
  const tabs = signal<readonly BreezeHomeTab[]>([]);
  const activeTabIdx = signal(0);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const breadcrumbs = signal<readonly BreadcrumbEntry[]>([]);
  const sourcePickerOpen = signal(false);

  const loadPluginHome = async (pluginId: string) => {
    if (!pluginId) {
      tabs.set([]);
      return;
    }
    loading.set(true);
    error.set(null);
    breadcrumbs.set([]);
    activeTabIdx.set(0);
    const res = await fetchBreezeHomeTabs(pluginId);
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
    const payload = (action.payload ?? {}) as Record<string, unknown>;
    switch (action.type) {
      case "openComicInfo": {
        const raw = (payload.comic ?? payload) as Record<string, unknown>;
        props.onOpenComic(normalizeComicSummary(pid, raw));
        return;
      }
      case "openSearch": {
        const kw = String(payload.keyword ?? "");
        props.onOpenSearch(pid, kw);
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
        尚未启用任何 Breeze 漫画插件
      </Text>
      <Text style={{ fontSize: 13, color: c().onSurfaceVariant, textAlign: "center" }}>
        前往独立的「插件」管理页导入或启用插件后，即可在此按源浏览推荐、榜单与分类。
      </Text>
      <Button
        testID="rossi-discover-goto-plugins-btn"
        variant="filled"
        label="管理插件"
        onPress={props.onOpenPlugins}
      />
    </View>
  );

  const renderSourceRail = () => (
    <View
      testID="rossi-source-rail"
      class="h-full flex-col justify-between"
      style={{
        width: railExpanded() ? 188 : 56,
        backgroundColor: c().surfaceContainerLow,
        borderRightWidth: 1,
        borderRightColor: c().outlineVariant,
        paddingVertical: 10,
        paddingHorizontal: 8,
      }}
    >
      <View class="flex-1 flex-col" style={{ rowGap: 6 }}>
        <View class="flex-row items-center justify-between px-[4px]">
          {railExpanded() ? (
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
              漫画源
            </Text>
          ) : null}
          <Button
            variant="text"
            size="small"
            label={railExpanded() ? "收起" : "展开"}
            onPress={() => railExpanded.update((v) => !v)}
          />
        </View>
        <Scroll style={{ flex: 1 }}>
          <View class="flex-col" style={{ rowGap: 4 }}>
            {plugins().map((p) => {
              const active = p.uuid === selectedPluginId();
              return (
                <View
                  key={p.uuid}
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
                  {p.iconUrl ? (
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
        label={railExpanded() ? "管理插件" : "插件"}
        onPress={props.onOpenPlugins}
      />
    </View>
  );

  const renderStage = () => {
    const plugin = activePlugin();
    if (!plugin) return renderEmptyPlugins();
    const tab = currentTab();
    const crumbs = breadcrumbs();

    return (
      <View class="flex-1 flex-col relative">
        <View
          class="flex-row items-center justify-between px-[16px] py-[10px]"
          style={{
            columnGap: 10,
            borderBottomWidth: 1,
            borderBottomColor: c().outlineVariant,
            backgroundColor: c().surface,
          }}
        >
          <Scroll horizontal style={{ flex: 1 }}>
            <View class="flex-row items-center" style={{ columnGap: 8 }}>
              {crumbs.length > 0 ? (
                <Button
                  variant="text"
                  size="small"
                  label="← 返回"
                  onPress={() => breadcrumbs.update((prev) => prev.slice(0, -1))}
                />
              ) : null}
              {tabs().map((t, idx) => (
                <Chip
                  key={t.id}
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
            <Button
              variant="outlined"
              size="small"
              label="搜此源"
              onPress={() => props.onOpenSearch(plugin.uuid)}
            />
            <Button
              variant="text"
              size="small"
              label="刷新"
              onPress={() => void loadPluginHome(plugin.uuid)}
            />
          </View>
        </View>

        <Scroll style={{ flex: 1 }}>
          <View class="flex-col p-[16px]" style={{ rowGap: 14 }}>
            {loading() ? (
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                正在加载 {plugin.name} 内容…
              </Text>
            ) : error() ? (
              <View class="flex-col" style={{ rowGap: 8 }}>
                <Text style={{ fontSize: 13, color: c().error }}>
                  加载失败：{error()}
                </Text>
                <Button
                  variant="tonal"
                  size="small"
                  label="重试"
                  onPress={() => void loadPluginHome(plugin.uuid)}
                />
              </View>
            ) : crumbs.length > 0 ? (
              <View class="flex-col" style={{ rowGap: 8 }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
                  {crumbs[crumbs.length - 1].title}
                </Text>
                <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                  子页面视图（源：{plugin.name}），可返回上级 Tab 或通过搜索筛选。
                </Text>
              </View>
            ) : tab ? (
              <BreezeSchemeRenderer
                scheme={tab.pageScheme}
                data={tab.pageData}
                onAction={handleAction}
              />
            ) : (
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                当前插件未返回首页分页。
              </Text>
            )}
          </View>
        </Scroll>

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
                切换漫画源
              </Text>
              <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
                {plugins().map((p) => (
                  <Chip
                    key={p.uuid}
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
    <View testID="rossi-discover-page" class="flex-1 flex-row" style={{ backgroundColor: c().surface }}>
      {!props.compact && plugins().length > 0 ? renderSourceRail() : null}
      {renderStage()}
    </View>
  );
}
