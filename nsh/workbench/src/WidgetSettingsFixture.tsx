import { VenireSidebar } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import { VenireExpressiveThemeProvider } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import cover from "../FeedCardsShowcase_cover_main.png";
import { PageTopBoard } from "./FreyaWidgetBoard";
import { Button } from "nsh-m3";
import { signal, View } from "nsh";
import { PtiloSettingsPage } from "../pages/PtiloSettingsPage";
import { createFreyaSharedStore, type FreyaBackendAdapter } from "./freyaSharedStore";
import { BoardProfile, type BoardTransport } from "./widgetBoardBridge";
import { BoardSettings } from "./SettingWidgets";

function testProfile(withNativeTitle = false) {
  let doc: unknown = { widgetBoards: withNativeTitle ? {
    "pageTop.discover": { items: [{ id: "setting:cards.title", presentation: "native", cols: 4, rows: 2 }] },
  } : {} };
  const transport: BoardTransport = {
    read: async () => doc,
    write: async next => { doc = next; },
  };
  const values: Record<string, string> = {};
  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() { return { ...values }; },
    async saveSetting(key, value) { values[key] = JSON.stringify(value); },
    async fetchSetting(key) { return values[key] ?? null; },
    async fetchWorkspaces() { return { activeWorkspaceId: "ptilo", workspaces: [], orderedWorkspaces: [], categoryOrder: [], hiddenSiteKeys: [] }; },
    async switchWorkspace() { return { activeWorkspaceId: "ptilo", workspaces: [], orderedWorkspaces: [], categoryOrder: [], hiddenSiteKeys: [] }; },
    async fetchWorkspaceSession() { return {}; },
    async saveWorkspaceSession() {},
  };
  const store = createFreyaSharedStore(adapter);

  return {transport, store};
}

export function SettingsHarness(props: {capture?: boolean; fromHome?: boolean; withShell?: boolean}) {
  const {transport, store} = testProfile(props.fromHome);
  // Match the reference capture's palette without changing app defaults.
  if (props.withShell) store.snapshot.set({
    appearance: { activeThemePresetId: "ptiloSage", useDynamicColor: false, themeMode: "dark" },
  });
  const desktop = signal(false);
  const expanded = signal(false);
  const top = signal(false);
  const destination = signal("");
  return <BoardProfile.Provider value={transport}>
    <BoardSettings.Provider value={store}>
      <View class="flex-1 flex-row" onLayout={e => desktop.set(Boolean(props.withShell) && e.bounds.size.width >= 760)}>
        {desktop() ? <View style={{width: expanded() ? 220 : 64}}>
          <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
            <VenireSidebar destinations={store.resolveDesktopDestinations(undefined, false)}
              selectedId={() => "settings"} onSelect={id => destination.set(id === "settings" ? "" : id)}
              workspaces={store.sidebarWorkspaces()} activeWorkspaceId={store.activeWorkspaceId}
              onSelectWorkspace={() => destination.set("workspaces")} expanded={expanded}
              onToggleExpand={() => expanded.update(value => !value)} isDark={store.isDark} />
          </VenireExpressiveThemeProvider>
        </View> : null}
        <View class="flex-1 min-w-0">
        {props.capture ? null : <Button size="extraSmall" testID="test-switch-page" label="Switch" onPress={() => top.update(value => !value)} />}
        {destination() ? <Button testID={"fixture-" + destination()} label="Return" onPress={() => destination.set("")} />
          : top() ? <PageTopBoard page="discover" /> : <PtiloSettingsPage initialSection={props.fromHome ? undefined : "cards"} store={store}
          onBack={() => destination.set("back")}
          onOpenProfile={() => destination.set("me")}
          onOpenWorkspaces={() => destination.set("workspaces")}
          onOpenTopBarCustomizer={() => destination.set("customize")}
          diagnosticsRpc={async <T,>(method: string) => {
            if (method === "system.logs") return {entries: [{seq: 1, level: "INFO", timestampMs: 1, target: "fixture", message: "Sample log"}]} as T;
            if (method === "network.layered_probe") return {layers: [{layer: "fixture", ok: true, latencyMs: 17}]} as T;
            throw new Error(method);
          }}
          previewArtwork={props.capture ? undefined : {id: "test", title: "Blueberries", artistName: "Illustrator",
            cover, bookmarkCount: 4100, artistRelation: "followed", rankBadge: 1,
            tags: [{ name: "blue", kind: "favorite" }]}} />}
        </View>
      </View>
    </BoardSettings.Provider>
  </BoardProfile.Provider>;
}
