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
  store.kvCache.set({ "settings.bentoCollapsed": "false" });
  return {transport, store};
}

export function SettingsHarness(props: {capture?: boolean; fromHome?: boolean}) {
  const {transport, store} = testProfile(props.fromHome);
  const top = signal(false);
  return <BoardProfile.Provider value={transport}>
    <BoardSettings.Provider value={store}>
      <View class="flex-1">
        {props.capture ? null : <Button size="extraSmall" testID="test-switch-page" label="Switch" onPress={() => top.update(value => !value)} />}
        {top() ? <PageTopBoard page="discover" /> : <PtiloSettingsPage initialSection={props.fromHome ? undefined : "cards"} store={store}
          previewArtwork={props.capture ? undefined : {id: "test", title: "Blueberries", artistName: "Illustrator",
            cover, bookmarkCount: 4100, artistRelation: "followed", rankBadge: 1,
            tags: [{ name: "blue", kind: "favorite" }]}} />}
      </View>
    </BoardSettings.Provider>
  </BoardProfile.Provider>;
}
