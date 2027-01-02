import { computed, mount, signal, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { DARK_MODE, HOME, MENU_BOOK } from "nsh-m3/icons/rounded";
import { VenireExpressiveThemeProvider, useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { RossiPageRail } from "../../../workbench/pages/rossi/RossiPageRail";
import type { RossiPage, RossiPages } from "../../../workbench/pages/rossi/rossiPages";
import type { BreezePluginInfoRecord } from "../../../workbench/src/rossiBackend";

const MOCK_PLUGINS: ReadonlyMap<string, BreezePluginInfoRecord> = new Map([
  ["pica", {
    uuid: "pica", version: "1.0.0", isEnabled: true, name: "哔咔漫画",
    description: "Pica", iconUrl: "",
  }],
  ["jm", {
    uuid: "jm", version: "1.0.0", isEnabled: true, name: "禁漫天堂",
    description: "JM", iconUrl: "",
  }],
  ["eh", {
    uuid: "eh", version: "1.0.0", isEnabled: true, name: "E-Hentai",
    description: "EH", iconUrl: "",
  }],
]);

const INITIAL_TABS: RossiPage[] = [
  { id: "t1", pluginId: "pica", title: "本周排行", badge: "ranking", cover: "", detached: false },
  { id: "t2", pluginId: "jm", title: "最新更新 · 长标题测试展示效果", badge: "latest", cover: "", detached: false },
  { id: "t3", pluginId: "eh", title: "收藏合集", badge: "favorite", cover: "", detached: false },
  { id: "t4", pluginId: "pica", title: "最近浏览", badge: "recent", cover: "", detached: false },
  { id: "t5", pluginId: "jm", title: "搜索: 原神", badge: "search", cover: "", detached: false },
];

function createMockRossiPages(): RossiPages {
  const tabs = signal<RossiPage[]>(INITIAL_TABS);
  const active = signal<string | null>("t1");
  const readerActive = signal(false);
  const bubbles = signal<string[]>(["b1"]);
  const width = signal<number | undefined>(168);
  const expanded = signal<boolean | undefined>(undefined);
  const view = computed(() => ({
    active: active(),
    tabs: tabs(),
    bubbles: bubbles(),
    mounted: tabs().map(t => t.id),
    floating: null as string | null,
    readerTitle: "阅读器 · 第 1 话",
  }));
  return {
    view,
    width,
    expanded,
    home: () => {
      readerActive.set(false);
      active.set(null);
    },
    reader: {
      active: readerActive,
      resume: () => readerActive.set(true),
    },
    send: (cmd: { op: string; id?: string; step?: number; target?: string; after?: boolean }) => {
      if (cmd.op === "select" && cmd.id) {
        readerActive.set(false);
        active.set(cmd.id);
      } else if (cmd.op === "close" && cmd.id) {
        const next = tabs().filter(t => t.id !== cmd.id);
        tabs.set(next);
        if (active() === cmd.id) active.set(next[0]?.id ?? null);
      } else if (cmd.op === "detach" && cmd.id) {
        bubbles.set([...bubbles(), cmd.id]);
        const next = tabs().filter(t => t.id !== cmd.id);
        tabs.set(next);
        if (active() === cmd.id) active.set(next[0]?.id ?? null);
      } else if (cmd.op === "cycleTabs" && cmd.step) {
        const list = tabs();
        if (!list.length) return;
        const idx = list.findIndex(t => t.id === active());
        const nextIdx = (idx + cmd.step + list.length) % list.length;
        active.set(list[nextIdx].id);
      }
    },
  } as unknown as RossiPages;
}

function StageContent(props: {
  pages: RossiPages;
  edge: () => "left" | "top";
  expanded: () => boolean;
  onToggleExpanded: () => void;
  onToggleTheme: () => void;
  onToggleEdge: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const horizontal = () => props.edge() === "top";
  const activeTab = computed(() => {
    const id = props.pages.view().active;
    return props.pages.view().tabs.find(t => t.id === id);
  });
  const activeTitle = () =>
    props.pages.reader.active()
      ? "阅读器 · 第 1 话 (第 12 / 48 页)"
      : activeTab()?.title ?? "发现首页 · 选择站点或栏目";

  const rail = () => (
    <RossiPageRail
      pages={props.pages}
      plugins={MOCK_PLUGINS}
      horizontal={horizontal()}
      icons={true}
      width={props.expanded() ? 168 : 60}
      edge={props.edge()}
      shelfCover={horizontal() ? 88 : undefined}
      expanded={props.expanded()}
      onToggle={props.onToggleExpanded}
      hidden={false}
      showSelectedClose={props.expanded()}
    />
  );

  return (
    <View
      testID="nsh115-stage"
      class="flex-1"
      style={{
        flexDirection: horizontal() ? "column" : "row",
        backgroundColor: c().surface,
        width: "100%",
        height: "100%",
      }}>
      {horizontal() ? rail() : null}
      {!horizontal() ? (
        <View style={{ width: props.expanded() ? 168 : 60, height: "100%", flexShrink: 0, borderRightWidth: 1, borderRightColor: c().outlineVariant }}>
          {rail()}
        </View>
      ) : null}
      <View class="flex-1 flex-col" style={{ padding: 20, gap: 16, minWidth: 0, minHeight: 0 }}>
        <View class="flex-row items-center" style={{ gap: 10 }}>
          <View class="flex-1 flex-col" style={{ gap: 2 }}>
            <Text testID="nsh115-active-title" style={{ fontSize: 20, fontWeight: "700", color: c().onSurface }}>
              {activeTitle()}
            </Text>
            <Text testID="nsh115-status" style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              {`EDGE:${props.edge()}|EXPANDED:${props.expanded()}|TABS:${props.pages.view().tabs.length}|BUBBLES:${props.pages.view().bubbles.length}`}
            </Text>
          </View>
          <View testID="nsh115-toggle-edge" onPress={props.onToggleEdge}
            class="px-[12px] py-[6px] rounded-[12px]"
            style={{ backgroundColor: c().secondaryContainer }}>
            <Text style={{ fontSize: 12, color: c().onSecondaryContainer }}>{horizontal() ? "切到左侧" : "切到顶部"}</Text>
          </View>
          <View testID="nsh115-toggle-theme" onPress={props.onToggleTheme}
            class="px-[12px] py-[6px] rounded-[12px] flex-row items-center"
            style={{ gap: 6, backgroundColor: c().primaryContainer }}>
            <Icon source={DARK_MODE} size={14} color="onPrimaryContainer" />
            <Text style={{ fontSize: 12, color: c().onPrimaryContainer }}>主题</Text>
          </View>
        </View>

        <View class="flex-row flex-wrap" style={{ gap: 12 }}>
          {["热门榜单", "最新更新", "我的收藏", "聚合搜索"].map((label, idx) => (
            <View key={label} style={{
              width: horizontal() ? 160 : 210,
              height: 112,
              borderRadius: 16,
              padding: 14,
              backgroundColor: idx === 0 ? c().primaryContainer : c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: idx === 0 ? c().primary : c().outlineVariant,
              justifyContent: "space-between",
            }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: idx === 0 ? c().onPrimaryContainer : c().onSurface }}>
                {label}
              </Text>
              <Text style={{ fontSize: 11, color: idx === 0 ? c().onPrimaryContainer : c().onSurfaceVariant }}>
                {"点击独立打开新标签 · 支持转气泡"}
              </Text>
            </View>
          ))}
        </View>

        <View class="flex-row items-center" style={{ gap: 8, paddingTop: 8 }}>
          <View class="flex-row items-center px-[10px] py-[6px] rounded-full"
            style={{ gap: 6, backgroundColor: c().surfaceContainerHigh }}>
            <Icon source={HOME} size={14} color="onSurfaceVariant" />
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>首页固定不可关闭</Text>
          </View>
          <View class="flex-row items-center px-[10px] py-[6px] rounded-full"
            style={{ gap: 6, backgroundColor: c().surfaceContainerHigh }}>
            <Icon source={MENU_BOOK} size={14} color="onSurfaceVariant" />
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>Reader 保活切换</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export function Nsh115RossiDiscoverParity() {
  const dark = signal(true);
  const edge = signal<"left" | "top">("left");
  const expanded = signal<boolean>(false);
  const pages = createMockRossiPages();

  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride={dark() ? "dark" : "light"}>
      <StageContent
        pages={pages}
        edge={edge}
        expanded={expanded}
        onToggleExpanded={() => expanded.set(!expanded())}
        onToggleTheme={() => dark.set(!dark())}
        onToggleEdge={() => edge.set(edge() === "left" ? "top" : "left")}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(Nsh115RossiDiscoverParity);
