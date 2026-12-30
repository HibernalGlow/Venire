/**
 * [V29-R234-NEON-NSH48] End-to-end contract & UI integration tests for NSH-48:
 * - `ptiloDownloadStorage.ts` thin `nshm` RPC client (`PtiloDownloadFacade`)
 * - `ptiloSyncClient.ts` thin `nshm` RPC client (`PtiloSyncFacade`)
 * - `PtiloMePage` + `PtiloDownloadStoragePanel` optional wiring
 * - `Tree__PtiloSyncSettingsPaneState_build` projection from Rust `sync.status`
 */

import { expect, test } from "nsh/test";
import {
  executeStorageRpcBatchAndRefresh,
  executeStorageRpcRequest,
  fetchLiveDownloadStorage,
  isDownloadStorageFacadeReady,
  type DownloadStorageFacadeTransport,
} from "./src/ptiloDownloadStorage";
import {
  EMPTY_SYNC_STATUS_SNAPSHOT,
  fetchLiveSyncStatus,
  isSyncFacadeReady,
  mapSyncStatusToPaneProps,
  parseSyncStatusPayload,
  saveSyncPreferencePatch,
  triggerSyncNow,
  type SyncFacadeTransport,
} from "./src/ptiloSyncClient";
import {
  createInitialStoragePanelState,
  mapStorageStateToPanelProps,
} from "./src/downloadStorageAdapter";
import { PtiloMePage, type PtiloMePageProps } from "./pages/PtiloMePage";
import {
  Tree__PtiloSyncSettingsPaneState_build,
} from "../packages/venire-ui/src/components/settings/ptilo_sync_settings_pane";

function createMockStorageTransport(calls: string[]): DownloadStorageFacadeTransport {
  const rootsPayload = JSON.stringify({
    ok: true,
    data: {
      deliveryMode: "direct_visible",
      androidUnifiedDownloads: true,
      androidMediaStoreTargets: {
        image: "Pictures/Freya/ptilo",
        document: "Download/Freya/ptilo",
      },
      roots: [
        {
          rootId: "root-default",
          label: "主下载目录",
          kind: "fsPath",
          location: "/Users/demo/Downloads/Freya/ptilo",
          isActive: true,
          permissionOk: true,
        },
        {
          rootId: "root-archive",
          label: "归档盘",
          kind: "fsPath",
          location: "/Volumes/Archive/Freya/ptilo",
          isActive: false,
          permissionOk: true,
        },
      ],
    },
  });
  const nomediaPayload = JSON.stringify({
    ok: true,
    data: {
      entries: [
        {
          role: "app_data",
          path: "/Users/demo/.freya",
          hasNomedia: true,
          locked: true,
        },
        {
          role: "downloads",
          path: "/Users/demo/Downloads/Freya/ptilo",
          hasNomedia: false,
          locked: false,
        },
      ],
    },
  });

  return {
    downloadRootsGet: async () => {
      calls.push("download.roots.get");
      return rootsPayload;
    },
    downloadNomediaList: async () => {
      calls.push("download.nomedia.list");
      return nomediaPayload;
    },
    downloadRootsSetDeliveryMode: async (mode) => {
      calls.push(`download.roots.set_delivery_mode:${mode}`);
      return JSON.stringify({ ok: true, data: { mode } });
    },
    downloadRootsSetAndroidUnified: async (unified) => {
      calls.push(`download.roots.set_android_unified:${unified}`);
      return JSON.stringify({ ok: true, data: { unified } });
    },
    downloadRootsSetActive: async (rootId) => {
      calls.push(`download.roots.set_active:${rootId}`);
      return JSON.stringify({ ok: true, data: { rootId } });
    },
    downloadRootsRegister: async (rootId, location, kind, permissionOk, setActive) => {
      calls.push(`download.roots.register:${rootId}:${kind}:${permissionOk}:${setActive}:${location}`);
      return JSON.stringify({ ok: true, data: { rootId } });
    },
    downloadRootsUpdateHealth: async (rootId, permissionOk) => {
      calls.push(`download.roots.update_health:${rootId}:${permissionOk}`);
      return JSON.stringify({ ok: true, data: { rootId, permissionOk } });
    },
    downloadNomediaSet: async (path, hidden, force) => {
      calls.push(`download.nomedia.set:${path}:${hidden}:${force}`);
      return JSON.stringify({ ok: true, data: { path, hidden } });
    },
  };
}

test("NSH-48: fetchLiveDownloadStorage and executeStorageRpcBatchAndRefresh route through nshm transport", async () => {
  const calls: string[] = [];
  const transport = createMockStorageTransport(calls);

  expect(isDownloadStorageFacadeReady(transport)).toBe(true);
  expect(isDownloadStorageFacadeReady({})).toBe(false);

  const initial = await fetchLiveDownloadStorage(transport);
  expect(initial.snapshot?.deliveryMode).toBe("direct_visible");
  expect(initial.snapshot?.roots.length).toBe(2);
  expect(initial.nomediaEntries.length).toBe(2);
  expect(initial.nomediaEntries[0].locked).toBe(true);
  expect(calls).toEqual(["download.roots.get", "download.nomedia.list"]);

  calls.length = 0;
  await executeStorageRpcRequest(
    {
      method: "download.roots.register",
      params: {
        rootId: "root-custom",
        location: "/Users/demo/Custom",
        kind: "fsPath",
        permissionOk: true,
        setActive: true,
      },
    },
    transport,
  );
  expect(calls).toEqual([
    "download.roots.register:root-custom:fsPath:true:true:/Users/demo/Custom",
  ]);

  calls.length = 0;
  const refreshed = await executeStorageRpcBatchAndRefresh(
    [
      {
        method: "download.roots.set_delivery_mode",
        params: { mode: "private_with_one_way_publish" },
      },
      {
        method: "download.nomedia.set",
        params: { path: "/Users/demo/Downloads/Freya/ptilo", hidden: true, force: false },
      },
    ],
    transport,
  );
  expect(refreshed.snapshot?.roots.length).toBe(2);
  expect(calls).toEqual([
    "download.roots.set_delivery_mode:private_with_one_way_publish",
    "download.nomedia.set:/Users/demo/Downloads/Freya/ptilo:true:false",
    "download.roots.get",
    "download.nomedia.list",
  ]);
});

test("NSH-48: executeStorageRpcRequest surfaces Rust error envelopes without swallowing", async () => {
  const failingTransport: DownloadStorageFacadeTransport = {
    downloadRootsGet: async () => JSON.stringify({ ok: false, error: { message: "Freya root locked" } }),
    downloadNomediaList: async () => JSON.stringify({ ok: true, data: [] }),
  };
  let caught = "";
  try {
    await executeStorageRpcRequest({ method: "download.roots.get", params: {} }, failingTransport);
  } catch (err) {
    caught = err instanceof Error ? err.message : String(err);
  }
  expect(caught).toBe("Freya root locked");
});

test("NSH-48: ptiloSyncClient normalizes sync.status and dispatches sync.now / sync.config.save", async () => {
  const calls: string[] = [];
  let currentAutoSync = false;
  let currentProvider = "webdav";

  const transport: SyncFacadeTransport = {
    syncStatus: async () => {
      calls.push("sync.status");
      return JSON.stringify({
        ok: true,
        data: {
          config: {
            provider: currentProvider,
            autoSync: currentAutoSync,
            remotePath: "/venire/ptilo-sync",
          },
          lastSyncedAt: 1735600000000,
        },
      });
    },
    syncNow: async (paramsJson) => {
      calls.push(`sync.now:${paramsJson}`);
      return JSON.stringify({ ok: true, data: { direction: "NO_OP" } });
    },
    syncConfigSave: async (paramsJson) => {
      calls.push(`sync.config.save:${paramsJson}`);
      const patch = JSON.parse(paramsJson) as { provider?: string; autoSync?: boolean };
      if (patch.provider) currentProvider = patch.provider;
      if (typeof patch.autoSync === "boolean") currentAutoSync = patch.autoSync;
      return JSON.stringify({ ok: true });
    },
  };

  expect(isSyncFacadeReady(transport)).toBe(true);
  expect(isSyncFacadeReady({})).toBe(false);

  const initial = await fetchLiveSyncStatus(transport);
  expect(initial.connected).toBe(true);
  expect(initial.provider).toBe("webdav");
  expect(initial.autoSync).toBe(false);
  expect(initial.remotePath).toBe("/venire/ptilo-sync");

  const updated = await saveSyncPreferencePatch({ provider: "s3", autoSync: true }, transport);
  expect(updated.provider).toBe("s3");
  expect(updated.autoSync).toBe(true);

  const synced = await triggerSyncNow(transport);
  expect(synced.connected).toBe(true);
  expect(calls).toEqual([
    "sync.status",
    'sync.config.save:{"provider":"s3","autoSync":true}',
    "sync.status",
    "sync.now:{}",
    "sync.status",
  ]);

  const parsedBare = parseSyncStatusPayload({ provider: "local", enabled: true, remotePath: "" });
  expect(parsedBare.provider).toBe("local");
  expect(parsedBare.autoSync).toBe(true);

  const paneProps = mapSyncStatusToPaneProps(updated);
  expect(paneProps.provider).toBe("s3");
  expect(paneProps.autoSync).toBe(true);
  expect(typeof Tree__PtiloSyncSettingsPaneState_build).toBe("function");
  expect(EMPTY_SYNC_STATUS_SNAPSHOT.connected).toBe(false);
});

test("NSH-48: PtiloMePage accepts optional downloadStoragePanelProps without breaking existing callers", () => {
  const state = createInitialStoragePanelState({ isAndroid: false, isNarrow: false });
  const panelProps = mapStorageStateToPanelProps(state);
  const mePropsWithStorage: PtiloMePageProps = {
    backendReady: true,
    downloadStoragePanelProps: panelProps,
  };
  const mePropsWithoutStorage: PtiloMePageProps = {
    backendReady: true,
  };

  expect(typeof PtiloMePage).toBe("function");
  expect(mePropsWithStorage.downloadStoragePanelProps?.loading).toBe(false);
  expect(mePropsWithoutStorage.downloadStoragePanelProps).toBeUndefined();
});
