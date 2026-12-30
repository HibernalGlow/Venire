import { cleanup, mount, Scroll, signal, Text, View } from "nsh";
import {
  SharedDownloadSiteRegistry,
  SharedDownloadSiteTask,
  type SharedDownloadSiteProvider,
} from "../../../packages/venire-ui/src/components/downloads/shared_download_parity";
import type { PtiloDownloadTaskSummary } from "../../../packages/venire-ui/src/components/me";
import { PtiloMePage } from "../../../workbench/pages/PtiloMePage";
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

const MOCK_SHARED_PROVIDER: SharedDownloadSiteProvider = {
  siteId: "rossi",
  displayName: "Rossi",
  tasks: [
    new SharedDownloadSiteTask({
      siteId: "rossi",
      siteDisplayName: "Rossi",
      taskId: "rossi:mock-1",
      nativeTaskKey: "mock-1",
      workId: "1001",
      title: "Rossi 共享画集 #1",
      status: "downloading",
      progress: 0.65,
      completedUnits: 13,
      totalUnits: 20,
    }),
    new SharedDownloadSiteTask({
      siteId: "rossi",
      siteDisplayName: "Rossi",
      taskId: "rossi:mock-2",
      nativeTaskKey: "mock-2",
      workId: "1002",
      title: "Rossi 共享画集 #2",
      status: "completed",
      progress: 1.0,
      completedUnits: 12,
      totalUnits: 12,
    }),
  ],
  async pauseTask() {},
  async resumeTask() {},
  async retryTask() {},
  async cancelTask() {},
};

const MOCK_DOWNLOAD_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    id: "dl-1",
    title: "晨雾与山谷",
    status: "downloading",
    progress: 0.72,
    completedPages: 18,
    totalPages: 25,
  },
  {
    id: "dl-2",
    title: "夏日海风",
    status: "completed",
    progress: 1.0,
    completedPages: 10,
    totalPages: 10,
  },
];

export function MeSuiteR216b() {
  const modeTick = signal(0);

  SharedDownloadSiteRegistry.instance.registerProvider(MOCK_SHARED_PROVIDER);
  cleanup(() => {
    SharedDownloadSiteRegistry.instance.unregisterProvider(MOCK_SHARED_PROVIDER.siteId);
  });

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
    <View style={{ flex: 1, width: "100%", height: "100%", position: "relative" }}>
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

      <Scroll style={{ flex: 1, width: "100%", height: "100%" }}>
        <PtiloMePage
          store={sharedStore}
          authAuthenticated={true}
          backendReady={true}
          activeAccount={{
            userId: 102488,
            userName: "明澈",
            userAccount: "hibernalglow",
            isPremium: true,
          }}
          bookmarkCount={128}
          keepCount={24}
          watchLaterCount={16}
          historyCount={342}
          downloadCount={48}
          followingArtistCount={36}
          downloadTasks={MOCK_DOWNLOAD_TASKS}
          onNavigateTab={() => {}}
          onOpenAuth={() => {}}
          onOpenProfile={() => {}}
          onRefreshDownloads={() => {}}
        />
      </Scroll>
    </View>
  );
}

mount(MeSuiteR216b);
