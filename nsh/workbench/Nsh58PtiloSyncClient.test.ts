/**
 * NSH-58 unit tests for `src/ptiloSyncClient.ts` canonical `sync_config.rs` alignment:
 * - Provider mapping (`NONE | WEBDAV | GITHUB` <-> pane `local | webdav | s3`)
 * - `conflictPolicy`, `autoEnabled`, `intervalMinutes`, `lastTimestamp`, `lastSummary`
 * - Unknown non-sensitive extension fields preserved, credentials stripped
 * - `retrySyncNow` returns retryable error snapshot instead of dropping failure context
 */

import { expect, test } from "nsh/test";
import {
  fromCanonicalSyncProvider,
  parseSyncStatusPayload,
  retrySyncNow,
  saveSyncPreferencePatch,
  toCanonicalSyncProvider,
} from "./src/ptiloSyncClient";

test("NSH-58 ptiloSyncClient #1: canonical provider round-trip mapping", () => {
  expect(toCanonicalSyncProvider("NONE")).toBe("NONE");
  expect(toCanonicalSyncProvider("WEBDAV")).toBe("WEBDAV");
  expect(toCanonicalSyncProvider("GITHUB")).toBe("GITHUB");
  expect(toCanonicalSyncProvider("local")).toBe("NONE");
  expect(toCanonicalSyncProvider("webdav")).toBe("WEBDAV");

  expect(fromCanonicalSyncProvider("NONE")).toEqual({ pane: "local", canonical: "NONE" });
  expect(fromCanonicalSyncProvider("WEBDAV")).toEqual({ pane: "webdav", canonical: "WEBDAV" });
  expect(fromCanonicalSyncProvider("GITHUB")).toEqual({ pane: "webdav", canonical: "GITHUB" });
  expect(fromCanonicalSyncProvider("s3")).toEqual({ pane: "s3", canonical: "WEBDAV" });
});

test("NSH-58 ptiloSyncClient #2: parseSyncStatusPayload prefers canonical keys & preserves unknown extensions", () => {
  const snapshot = parseSyncStatusPayload({
    ok: true,
    data: {
      config: {
        provider: "WEBDAV",
        conflictPolicy: "PREFER_REMOTE",
        autoEnabled: true,
        intervalMinutes: 999,
        webDavRemotePath: "/Ptilo/custom-sync.json",
        lastTimestamp: 1735700000123,
        lastSummary: "merged 4 items",
        webDavPassword: "must-not-leak-in-extras",
        futureCustomFlag: { enabled: true, schema: 5 },
      },
    },
  });

  expect(snapshot.connected).toBe(true);
  expect(snapshot.provider).toBe("webdav");
  expect(snapshot.canonicalProvider).toBe("WEBDAV");
  expect(snapshot.conflictPolicy).toBe("PREFER_REMOTE");
  expect(snapshot.autoSync).toBe(true);
  expect(snapshot.intervalMinutes).toBe(360);
  expect(snapshot.remotePath).toBe("/Ptilo/custom-sync.json");
  expect(snapshot.lastSyncedAt).toBe(1735700000123);
  expect(snapshot.lastSummary).toBe("merged 4 items");
  expect(snapshot.canRetry).toBe(false);
  expect(snapshot.extraFields).toEqual({ futureCustomFlag: { enabled: true, schema: 5 } });
  expect(snapshot.extraFields?.webDavPassword).toBeUndefined();
});

test("NSH-58 ptiloSyncClient #3: saveSyncPreferencePatch sends canonical keys & retrySyncNow surfaces error", async () => {
  let captured = "";
  const saved = await saveSyncPreferencePatch(
    {
      provider: "WEBDAV",
      autoSync: true,
      remotePath: " /Ptilo/ptilo-sync.json ",
      conflictPolicy: "PREFER_LOCAL",
      intervalMinutes: 5,
    },
    {
      syncConfigSave: async (paramsJson: string) => {
        captured = paramsJson;
        return JSON.stringify({ ok: true, data: {} });
      },
      syncStatus: async () =>
        JSON.stringify({
          ok: true,
          data: {
            provider: "WEBDAV",
            autoEnabled: true,
            webDavRemotePath: "/Ptilo/ptilo-sync.json",
            conflictPolicy: "PREFER_LOCAL",
            intervalMinutes: 15,
            lastTimestamp: 1735700000999,
            lastSummary: "saved",
          },
        }),
    },
  );

  expect(JSON.parse(captured)).toEqual({
    provider: "WEBDAV",
    autoEnabled: true,
    webDavRemotePath: "/Ptilo/ptilo-sync.json",
    conflictPolicy: "PREFER_LOCAL",
    intervalMinutes: 15,
  });
  expect(saved.conflictPolicy).toBe("PREFER_LOCAL");
  expect(saved.intervalMinutes).toBe(15);

  const failed = await retrySyncNow({
    syncNow: async () => {
      throw new Error("HTTP 503 Service Unavailable");
    },
    syncStatus: async () => JSON.stringify({ ok: true, data: {} }),
  });
  expect(failed.error).toBe("HTTP 503 Service Unavailable");
  expect(failed.canRetry).toBe(true);
  expect(failed.statusText).toContain("HTTP 503 Service Unavailable");
});
