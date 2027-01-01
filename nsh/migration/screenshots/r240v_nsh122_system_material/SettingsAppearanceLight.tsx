import { mount, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import { PtiloSettingsPage } from "../../../workbench/pages/PtiloSettingsPage";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../workbench/src/freyaSharedStore";

const memoryKv: Record<string, string> = {
  "appearance.themeMode": "light",
  "appearance.brightness": "light",
  "appearance.themePackId": "material_3_expressive",
  "appearance.activeThemePresetId": "ptiloSage",
  "appearance.useDynamicColor": "false",
  "appearance.blackTheme": "false",
};

const inMemoryAdapter: FreyaBackendAdapter = {
  async exportSettingsSnapshot() {
    return { ...memoryKv };
  },
  async fetchSetting(key) {
    return key in memoryKv ? memoryKv[key] : null;
  },
  async saveSetting(key, value) {
    memoryKv[key] = typeof value === "string" ? value : JSON.stringify(value);
  },
  async fetchWorkspaces() {
    return { activeWorkspaceId: "ptilo", workspaces: [] };
  },
  async switchWorkspace() {
    return { activeWorkspaceId: "ptilo", workspaces: [] };
  },
  async fetchWorkspaceSession() {
    return {};
  },
  async saveWorkspaceSession() {},
};

const sharedStore = createFreyaSharedStore(inMemoryAdapter);

export function SettingsAppearanceLight() {
  return (
    <ThemeProvider appearance="light" style={{ flex: 1 }}>
      <View style={{ flex: 1, width: "100%", height: "100%" }}>
        <PtiloSettingsPage
          store={sharedStore}
          initialSection="appearance"
          testID="ptilo-settings-appearance-light-r240v"
        />
      </View>
    </ThemeProvider>
  );
}

mount(SettingsAppearanceLight);
