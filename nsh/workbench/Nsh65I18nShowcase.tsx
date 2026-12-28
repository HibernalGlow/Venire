import { mount, Text, View } from "nsh";
import { createFreyaSharedStore, type FreyaBackendAdapter } from "./src/freyaSharedStore";
import { PtiloSettingsPage } from "./pages/PtiloSettingsPage";
import { currentVenireLocale, tr } from "../packages/venire-ui/src/i18n/nsh_i18n";

const savedKv: Record<string, unknown> = {
  "ui.language": "zh",
  "appearance.language": "zh-CN",
  "appearance.locale": "zh-CN",
};

const mockAdapter: FreyaBackendAdapter = {
  exportSettingsSnapshot: async () => ({
    ui: { language: savedKv["ui.language"] },
    appearance: {
      language: savedKv["appearance.language"],
      locale: savedKv["appearance.locale"],
      themeMode: "dark",
    },
  }),
  fetchSetting: async (key) =>
    key in savedKv ? String(savedKv[key]) : null,
  saveSetting: async (key, value) => {
    savedKv[key] = value;
  },
  fetchWorkspaces: async () => ({
    workspaces: [],
    orderedWorkspaces: [],
    activeWorkspaceId: "ptilo",
    categoryOrder: [],
    hiddenSiteKeys: [],
  }),
  switchWorkspace: async () => ({
    workspaces: [],
    orderedWorkspaces: [],
    activeWorkspaceId: "ptilo",
    categoryOrder: [],
    hiddenSiteKeys: [],
  }),
  fetchWorkspaceSession: async () => ({}),
  saveWorkspaceSession: async () => {},
};

const store = createFreyaSharedStore(mockAdapter);
store.applySnapshot({
  ui: { language: "zh" },
  appearance: {
    language: "zh-CN",
    locale: "zh-CN",
    themeMode: "dark",
  },
});

export function Nsh65I18nShowcase() {
  return (
    <View testID="nsh65-i18n-showcase" class="w-full h-full flex-col">
      <View testID="nsh65-i18n-status-bar" class="flex-row items-center gap-[12px] px-[12px] py-[6px]">
        <Text testID="nsh65-active-locale">{`locale:${currentVenireLocale() ?? "system"}`}</Text>
        <Text testID="nsh65-freya-ui-language">{`ui.language:${store.stringValue("ui.language", "")}`}</Text>
        <Text testID="nsh65-tr-settings">{`tr.settings:${tr("common.settings")}`}</Text>
        <Text testID="nsh65-tr-greeting">{tr("common.greeting", { name: "Venire" })}</Text>
      </View>
      <View class="flex-1">
        <PtiloSettingsPage store={store} initialSection="appearance" />
      </View>
    </View>
  );
}

mount(Nsh65I18nShowcase);
