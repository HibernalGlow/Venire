import { PageTopBoard } from "./src/FreyaWidgetBoard";
import { Button } from "nsh-m3";
import { mount, signal, View } from "nsh";
import { PtiloSettingsPage } from "./pages/PtiloSettingsPage";
import { createFreyaSharedStore, type FreyaBackendAdapter } from "./src/freyaSharedStore";
import { BoardProfile, type BoardTransport } from "./src/widgetBoardBridge";
import { BoardSettings } from "./src/SettingWidgets";

function SettingsHarness() {
  let doc: unknown = { widgetBoards: {} };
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
  const top = signal(false);
  store.kvCache.set({ "settings.bentoCollapsed": "false" });
  return <BoardProfile.Provider value={transport}>
    <BoardSettings.Provider value={store}>
      <View class="flex-1">
        <Button size="extraSmall" testID="test-switch-page" label="Switch" onPress={() => top.update(value => !value)} />
        {top() ? <PageTopBoard page="discover" /> : <PtiloSettingsPage initialSection="cards" store={store}
          previewArtwork={{id: "test", title: "Blueberries", artistName: "Illustrator",
            cover: "", bookmarkCount: 415, tags: [{ name: "blue", kind: "favorite" }]}} />}
      </View>
    </BoardSettings.Provider>
  </BoardProfile.Provider>;
}
mount(SettingsHarness);
