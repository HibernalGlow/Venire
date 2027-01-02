import { afterEach, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  aggregateSearchBreeze,
  setBreezeFacadeForRuntime,
} from "./src/rossiBackend";
import { setRossiStateFacadeForTest } from "./src/rossiCruxBridge";
import {
  applyRossiNetworkConfig,
  configureRedactedRossiSyncProvider,
  runRossiSync,
  getRossiSyncConfigView,
  redactSyncEndpointDisplay,
  requestRossiBackupExportEvent,
  requestRossiBackupRestoreEvent,
  syncRossiNetworkFromSettingsStore,
  triggerRossiCloudSyncEvent,
} from "./src/rossiSyncState";
import type { BreezeSyncConfigPayload } from "../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection";

const ok = (data: unknown) => JSON.stringify({ ok: true, data });
const HTTPS = ["https", "://"].join("");
const HTTP = ["http", "://"].join("");

afterEach(() => {
  setBreezeFacadeForRuntime(null);
  setRossiStateFacadeForTest(undefined);
  delete (globalThis as Record<string, unknown>).__VENIRE_STATE_FACADE__;
});

function sampleWebDavConfig(): BreezeSyncConfigPayload {
  const cred = ["alice", "samplepass"].join(":");
  return {
    syncSetting: {
      syncServiceType: "webdav",
      encryptionKey: "SAMPLE_E2E_KEY",
      syncSettings: true,
      syncPlugins: true,
      autoSync: true,
      webdavSetting: {
        host: `${HTTPS}${cred}@dav.example.test/breeze?token=abc`,
        username: "alice",
        password: "SAMPLE_PASSWORD",
      },
      s3Setting: {
        endpoint: "",
        region: "auto",
        bucket: "",
        accessKey: "",
        secretKey: "",
      },
    },
  };
}

function sampleS3Config(): BreezeSyncConfigPayload {
  return {
    syncSetting: {
      syncServiceType: "s3",
      encryptionKey: "S3_E2E_KEY",
      syncSettings: false,
      syncPlugins: true,
      autoSync: false,
      webdavSetting: { host: "", username: "", password: "" },
      s3Setting: {
        endpoint: `${HTTPS}s3.example.test:9000`,
        region: "us-east-1",
        bucket: "my-breeze-bucket",
        accessKey: "SAMPLE_AK",
        secretKey: "SAMPLE_SK",
        pathStyle: true,
        useSSL: true,
        port: 9000,
      },
    },
  };
}

test("rossiSyncState redacts credentials and never sends secrets to Core", () => {
  const dispatched: Array<{ domain: string; payload: Record<string, unknown> }> = [];
  const fakeState = {
    dispatch(raw: string) {
      const parsed = JSON.parse(raw) as { domain: string; payload: Record<string, unknown> };
      dispatched.push(parsed);
      return JSON.stringify({ ok: true, changed: true, revision: dispatched.length });
    },
    getViewModel() {
      return JSON.stringify({
        revision: dispatched.length,
        data: {
          rossi_sync_config: {
            provider: "web_dav",
            endpoint_display: `${HTTPS}dav.example.test/breeze`,
            auto_sync_enabled: true,
            sync_phase: "succeeded",
            last_merged_records: 12,
            last_sync_message: "同步完成（合并 12 条）",
            backup_phase: "idle",
            tracked_setting_timestamps: 4,
          },
        },
      });
    },
  };
  setRossiStateFacadeForTest(fakeState);
  (globalThis as Record<string, unknown>).__VENIRE_STATE_FACADE__ = fakeState;

  const dav = sampleWebDavConfig();
  expect(redactSyncEndpointDisplay(dav)).toBe(`${HTTPS}dav.example.test/breeze`);
  expect(redactSyncEndpointDisplay(sampleS3Config())).toBe("s3.example.test:9000/my-breeze-bucket");

  const r1 = configureRedactedRossiSyncProvider(dav);
  expect(r1.ok).toBe(true);
  const rawPayload = JSON.stringify(dispatched[0]);
  for (const secret of [
    "SAMPLE_PASSWORD",
    "SAMPLE_E2E_KEY",
    "samplepass",
    "token=abc",
  ]) {
    expect(rawPayload).not.toContain(secret);
  }
  expect(dispatched[0]).toEqual({
    domain: "rossi_sync_config",
    payload: {
      op: "configure_redacted_provider",
      provider: "web_dav",
      endpoint_display: `${HTTPS}dav.example.test/breeze`,
      auto_sync_enabled: true,
    },
  });

  const view = getRossiSyncConfigView();
  expect(view?.provider).toBe("web_dav");
  expect(view?.last_merged_records).toBe(12);
  expect(view?.tracked_setting_timestamps).toBe(4);
});

test("rossiSyncState dispatches cloud sync and backup lifecycle events to NSH-114 slice", () => {
  const dispatched: Array<{ domain: string; payload: Record<string, unknown> }> = [];
  setRossiStateFacadeForTest({
    dispatch(raw: string) {
      dispatched.push(JSON.parse(raw));
      return JSON.stringify({ ok: true, changed: true, revision: dispatched.length });
    },
  });

  expect(triggerRossiCloudSyncEvent("auto").ok).toBe(true);
  expect(requestRossiBackupExportEvent("/tmp/out.zip").ok).toBe(true);
  expect(requestRossiBackupRestoreEvent("/tmp/in.zip").ok).toBe(true);
  expect(dispatched.map((d) => d.payload.op)).toEqual([
    "trigger_cloud_sync", "request_backup_export", "request_backup_restore",
  ]);
});

test("sync forwards only the mode once and never replays failed requests", async () => {
  let calls = 0;
  let legacy = 0;
  setBreezeFacadeForRuntime({
    initStorage: () => ok({}),
    runCloudSync: async () => { legacy++; return ok({}); },
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
  const cfg = sampleWebDavConfig();
  setRossiStateFacadeForTest({
    dispatch() { throw Error("unexpected event"); },
    async runRossiCloudSync(mode: string, ...rest: unknown[]) {
      calls++;
      expect(rest).toEqual([]);
      if (mode === "download") throw Error("provider unavailable");
      return ok({ comicMergedRecords: 7, comicUploaded: true });
    },
  } as Parameters<typeof setRossiStateFacadeForTest>[0]);
  expect((await runRossiSync("auto", cfg)).message).toContain("7");
  expect((await runRossiSync("download", cfg)).ok).toBe(false);
  expect(calls).toBe(2);
  expect(legacy).toBe(0);
  setRossiStateFacadeForTest(null);
  expect((await runRossiSync("auto", cfg)).ok).toBe(true);
  expect(legacy).toBe(1);
});

test("applyRossiNetworkConfig forwards normalized proxy/DoH/TLS config to BreezeFacade", () => {
  let received: Record<string, unknown> | null = null;
  setBreezeFacadeForRuntime({
    initStorage: () => ok({}),
    configureNetwork: (raw: string) => {
      received = JSON.parse(raw) as Record<string, unknown>;
      return ok({});
    },
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);

  const applied = applyRossiNetworkConfig({
    httpProxy: `  ${HTTP}127.0.0.1:7890 `,
    socks5Proxy: " ",
    dohEnabled: true,
    dohProviders: [` ${HTTPS}doh.example.test/dns-query `, ""],
    tlsVerify: false,
  });
  expect(applied).toBe(true);
  expect(received).toEqual({
    httpProxy: `${HTTP}127.0.0.1:7890`,
    socks5Proxy: undefined,
    dohEnabled: true,
    dohProviders: [`${HTTPS}doh.example.test/dns-query`],
    tlsVerify: false,
    allowPrivateNetwork: false,
    requestsBlocked: false,
  });

  // Also verify store-driven production helper (`PtiloSettingsPage` wiring).
  const storeValues: Record<string, string | boolean> = {
    "network.directConnect": false,
    "network.desktopProxyType": "SOCKS5",
    "network.useSecureDns": false,
    "network.socks5Proxy": "socks5://127.0.0.1:1080",
    "network.tlsVerify": true,
  };
  const syncedFromStore = syncRossiNetworkFromSettingsStore({
    stringValue: (k, fb) => (typeof storeValues[k] === "string" ? (storeValues[k] as string) : fb),
    boolValue: (k, fb) => (typeof storeValues[k] === "boolean" ? (storeValues[k] as boolean) : fb),
  });
  expect(syncedFromStore).toBe(true);
  expect(received).toEqual({
    httpProxy: undefined,
    socks5Proxy: "socks5://127.0.0.1:1080",
    dohEnabled: false,
    dohProviders: [],
    tlsVerify: true,
    allowPrivateNetwork: false,
    requestsBlocked: false,
  });
});

test("aggregateSearchBreeze isolates per-source failures, forwards maskedKeywords, and scopes extraArgs", async () => {
  const captured: Array<Record<string, unknown>> = [];
  setBreezeFacadeForRuntime({
    initStorage: () => ok({}),
    aggregateSearch: async (raw: string) => {
      const req = JSON.parse(raw) as Record<string, unknown>;
      captured.push(req);
      return ok({
        outcomes: [
          {
            pluginId: "src-a",
            ok: true,
            items: [{ id: "1", title: "Alpha", cover: { url: `${HTTPS}img.example.test/a.jpg` } }],
            filteredCount: 2,
            error: null,
          },
          {
            pluginId: "src-b",
            ok: false,
            items: [],
            filteredCount: 0,
            error: "timeout",
          },
        ],
      });
    },
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);

  const multi = await aggregateSearchBreeze({
    keyword: "fantasy",
    extraArgs: { sort: "hot" },
    pluginIds: ["src-a", "src-b"],
    page: 2,
    maskedKeywords: ["spoiler"],
  });
  expect(multi.ok).toBe(true);
  if (multi.ok) {
    expect(multi.outcomes).toHaveLength(2);
    expect(multi.outcomes[0]?.ok).toBe(true);
    expect(multi.outcomes[0]?.filteredCount).toBe(2);
    expect(multi.outcomes[1]?.ok).toBe(false);
    expect(multi.outcomes[1]?.error).toBe("timeout");
  }
  expect(captured[0]?.extraArgs).toBeUndefined();
  expect(captured[0]?.maskedKeywords).toEqual(["spoiler"]);

  await aggregateSearchBreeze({
    keyword: "fantasy",
    extraArgs: { sort: "hot" },
    pluginIds: ["src-a"],
    page: 1,
    maskedKeywords: [],
  });
  expect(captured[1]?.extraArgs).toEqual({ sort: "hot" });
});

test("NSH-96 UI modules reuse nsh-m3, search workspace adapters, and exclude breeze-server", () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const searchSrc = read("./pages/rossi/RossiSearchPage.tsx");
  const syncSectionSrc = read(
    "../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx",
  );
  const syncPanelSrc = read("./pages/rossi/RossiSettingsPanels.tsx");

  expect(searchSrc).toContain("PtiloSearchBar");
  expect(searchSrc).toContain("PtiloSearchSourceScopeStrip");
  expect(searchSrc).toContain("PtiloSearchHistoryCardAdapter");
  expect(searchSrc).toContain("PtiloSearchFavoriteTagsCardAdapter");
  expect(searchSrc).toContain('viewLayout() === "grouped"');
  expect(searchSrc).toContain("maskedKeywords");
  expect(searchSrc).toContain('from "nsh-m3"');

  expect(syncSectionSrc).toContain("sync-service-webdav");
  expect(syncSectionSrc).toContain("sync-service-s3");
  expect(syncSectionSrc).toContain("sync-core-status-chip");
  expect(syncSectionSrc).toContain('from "nsh-m3"');
  expect(syncSectionSrc).not.toMatch(/serviceType\.set\(\s*["']breeze-server["']/);
  expect(syncSectionSrc).not.toMatch(/testID=["']sync-service-breeze-server["']/);

  expect(syncPanelSrc).toContain("configureRedactedRossiSyncProvider");
  expect(syncPanelSrc).toContain("runRossiSync(mode, cfg)");
  expect(syncPanelSrc).not.toContain("finishRossiCloudSyncEvent");
  expect(syncPanelSrc).toContain("getRossiSyncConfigView");
});
