import { mount, signal } from "nsh";
import {
  PtiloSettingsPage,
  type PtiloSettingSectionId,
} from "../../../workbench/pages/PtiloSettingsPage";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "../../../workbench/src/freyaSharedStore";
import type {
  WorkspaceRegistryPayload,
  WorkspaceSessionSnapshot,
} from "../../../workbench/src/ptiloBackend";

const EMPTY_WORKSPACES: WorkspaceRegistryPayload = {
  activeWorkspaceId: "ptilo",
  workspaces: [],
  orderedWorkspaces: [],
  categoryOrder: [],
  hiddenSiteKeys: [],
};

/**
 * Simulated `~/.freya/` backend adapter used by the standalone test harness
 * to prove single-source write-back and reload restoration without mutating
 * the user's real `~/.freya/` directory during automated tests.
 */
function createInMemoryFreyaAdapter(initial: Record<string, unknown> = {}) {
  let disk: Record<string, unknown> = { ...initial };
  let writes = 0;

  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() {
      return { ...disk };
    },
    async fetchSetting(key) {
      const val = disk[key];
      return val === undefined ? null : String(val);
    },
    async saveSetting(key, value) {
      disk = { ...disk, [key]: value };
      writes += 1;
    },
    async fetchWorkspaces() {
      return EMPTY_WORKSPACES;
    },
    async switchWorkspace() {
      return EMPTY_WORKSPACES;
    },
    async fetchWorkspaceSession() {
      return {} as WorkspaceSessionSnapshot;
    },
    async saveWorkspaceSession() {},
  };

  return {
    adapter,
    snapshot: () => ({ ...disk }),
    writeCount: () => writes,
  };
}

const seedState: Record<string, unknown> = {
  "appearance.themeMode": "dark",
  "appearance.themePackId": "material_3_expressive",
  "appearance.language": "zh-CN",
  "appearance.motionTier": "rich",
  "appearance.desktopTitleBarMode": "fused",
  "appearance.shapeMorphEnabled": true,
  "appearance.hideSingleArtworkTab": true,
  "appearance.showDetailPlaceholder": true,
  "appearance.danmakuSpamFilter": true,
  "performance.targetHz": 60,
  "settings.bentoCollapsed": true,
  "cards.cardInfoStyle": "overlay",
  "cards.cardCornerRadiusDp": 8,
  "cards.cardBorderWidthDp": 0,
  "cards.cardElevationDp": 1,
  "cards.cardMinWidthDp": 210,
  "cards.cardGridSpacingDp": 12,
  "cards.cardAspectMode": "MASONRY",
  "network.directConnect": true,
  "network.useSecureDns": true,
  "network.desktopProxyType": "DIRECT",
  "network.imageReadTimeoutSeconds": 20,
  "download.concurrent": 3,
  "download.ugoiraFormat": "GIF",
  "download.conflictStrategy": "overwrite",
};

const sharedDisk = createInMemoryFreyaAdapter(seedState);

export function App(props: { initialSection?: PtiloSettingSectionId; compact?: boolean } = {}) {
  const store = createFreyaSharedStore(sharedDisk.adapter);
  const customizerTriggered = signal(false);
  void store.hydrate();

  return (
    <PtiloSettingsPage
      store={store}
      initialSection={props.initialSection}
      compact={props.compact}
      onOpenTopBarCustomizer={() => customizerTriggered.set(true)}
    />
  );
}

mount(App);
