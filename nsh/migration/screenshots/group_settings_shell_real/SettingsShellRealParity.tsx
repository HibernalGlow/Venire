import { mount, signal, Text, View } from "nsh";
import { PtiloSettingsPage } from "../../../workbench/pages/PtiloSettingsPage";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../workbench/src/freyaSharedStore";

const memoryKv: Record<string, string> = {
  "appearance.themeMode": "dark",
  "appearance.brightness": "dark",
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

export function SettingsShellRealParity() {
  const modeTick = signal(0);

  const toggleTheme = () => {
    const next = sharedStore.isDark() ? "light" : "dark";
    sharedStore.kvCache.update((prev) => ({
      ...prev,
      "appearance.themeMode": next,
      "appearance.brightness": next,
    }));
    void sharedStore.setSettingValue("appearance.themeMode", next);
    void sharedStore.setSettingValue("appearance.brightness", next);
    modeTick.update((n) => n + 1);
  };

  return (
    <View style={{ width: 1280, height: 800, position: "relative" }}>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
          zIndex: 99,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="toggle-theme"
          onPress={toggleTheme}
        >
          <Text>{`toggle-theme-${modeTick()}`}</Text>
        </View>
      </View>

      <PtiloSettingsPage
        store={sharedStore}
        initialSection="appearance"
        testID="ptilo-settings-page-real"
      />
    </View>
  );
}

mount(SettingsShellRealParity);
