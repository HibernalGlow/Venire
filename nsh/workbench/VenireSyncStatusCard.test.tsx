/**
 * NSH-58 Tests: `VenireSyncStatusCard` UI states + unknown JSON field preservation merge display.
 */

import { expect, test } from "nsh/test";
import {
  VENIRE_SYNC_POLICY_OPTIONS,
  formatVenireSyncDirectionLabel,
  formatVenireSyncTimestamp,
  resolveVenireSyncStatusMeta,
} from "../packages/venire-ui/src/components/settings/VenireSyncStatusCard";
import {
  FREYA_SHARED_PATHS,
  mergeSyncSnapshotsCompat,
  normalizeSyncConfig,
  validateSingleFreyaDataRoot,
} from "./src/syncCompat";
import {
  SAMPLE_SYNC_BASE_SNAPSHOT,
  SAMPLE_SYNC_LOCAL_SNAPSHOT,
  SAMPLE_SYNC_REMOTE_SNAPSHOT,
  runUnknownFieldMergeDemo,
} from "./VenireSyncStatusCardShowcase";

test("VenireSyncStatusCard: resolves all WebDAV sync status states cleanly", () => {
  expect(
    resolveVenireSyncStatusMeta({ runState: "unconfigured", provider: "NONE" }),
  ).toEqual({
    state: "unconfigured",
    chipLabel: "未配置",
    title: "尚未配置 WebDAV 同步",
    actionLabel: "立即同步",
    isAccent: false,
    isError: false,
  });

  expect(
    resolveVenireSyncStatusMeta({
      runState: "idle",
      provider: "WEBDAV",
      webDavUrl: "https://dav.example.com/dav",
    }).chipLabel,
  ).toBe("就绪");

  expect(
    resolveVenireSyncStatusMeta({
      runState: "syncing",
      provider: "WEBDAV",
      webDavUrl: "https://dav.example.com/dav",
    }).actionLabel,
  ).toBe("同步中…");

  expect(
    resolveVenireSyncStatusMeta({
      runState: "success",
      provider: "WEBDAV",
      webDavUrl: "https://dav.example.com/dav",
    }).chipLabel,
  ).toBe("已同步");

  const errorMeta = resolveVenireSyncStatusMeta({
    runState: "error",
    provider: "WEBDAV",
    webDavUrl: "https://dav.example.com/dav",
  });
  expect(errorMeta.isError).toBe(true);
  expect(errorMeta.actionLabel).toBe("重试同步");
});

test("VenireSyncStatusCard: policy options & formatters match syncCompat contract", () => {
  expect(VENIRE_SYNC_POLICY_OPTIONS.map((item) => item.value)).toEqual([
    "MERGE_THREE_WAY",
    "PREFER_LOCAL",
    "PREFER_REMOTE",
  ]);
  expect(formatVenireSyncDirectionLabel("MERGE")).toBe("双向合并");
  expect(formatVenireSyncDirectionLabel("PUSH")).toBe("推送本地");
  expect(formatVenireSyncDirectionLabel("PULL")).toBe("拉取远端");
  expect(formatVenireSyncDirectionLabel("NO_OP")).toBe("无变更");
  expect(formatVenireSyncTimestamp(0)).toBe("尚未同步");
  expect(formatVenireSyncTimestamp(Number.NaN)).toBe("尚未同步");
  expect(formatVenireSyncTimestamp(1735307200000).length).toBeGreaterThan(10);
});

test("VenireSyncStatusCardShowcase: unknown JSON fields survive three-way merge and strip credentials", () => {
  const result = runUnknownFieldMergeDemo("MERGE_THREE_WAY");
  expect(result.direction).toBe("MERGE");
  expect(result.preservedUnknownKeys).toEqual([
    "flutterPluginExt",
    "futureFlutterV9Payload",
    "nshExperimentalField",
  ]);
  const settings = result.merged.settings as Record<string, unknown>;
  expect(settings["future.unknownSettingKey"]).toBe("v2");
  expect(settings["localOnly.newSetting"]).toBe(42);
  expect(settings.webDavPassword).toBeUndefined();
  expect(result.merged.flutterPluginExt).toEqual({
    keepA: true,
    localAdded: "hello",
    remoteAdded: "world",
    nested: { x: 10, y: 20 },
  });
  expect(result.merged.nshExperimentalField).toEqual({ beta: true, version: 3 });
  expect(result.merged.futureFlutterV9Payload).toEqual([{ id: "f1", tags: ["compat"] }]);
});

test("VenireSyncStatusCardShowcase: PREFER_LOCAL / PREFER_REMOTE and interval clamping work with normalized config", () => {
  const localWin = mergeSyncSnapshotsCompat({
    base: SAMPLE_SYNC_BASE_SNAPSHOT,
    local: SAMPLE_SYNC_LOCAL_SNAPSHOT,
    remote: SAMPLE_SYNC_REMOTE_SNAPSHOT,
    policy: "PREFER_LOCAL",
    nowMs: 1735310800000,
  });
  expect((localWin.merged.settings as Record<string, unknown>)["future.unknownSettingKey"]).toBe(
    "v1",
  );
  expect(localWin.preservedUnknownKeys).toEqual([
    "flutterPluginExt",
    "futureFlutterV9Payload",
    "nshExperimentalField",
  ]);

  const remoteWin = mergeSyncSnapshotsCompat({
    base: SAMPLE_SYNC_BASE_SNAPSHOT,
    local: SAMPLE_SYNC_LOCAL_SNAPSHOT,
    remote: SAMPLE_SYNC_REMOTE_SNAPSHOT,
    policy: "PREFER_REMOTE",
    nowMs: 1735310800000,
  });
  expect((remoteWin.merged.settings as Record<string, unknown>)["future.unknownSettingKey"]).toBe(
    "v2",
  );

  const clampedLow = normalizeSyncConfig({ intervalMinutes: 5, provider: "WEBDAV" });
  const clampedHigh = normalizeSyncConfig({ intervalMinutes: 999, provider: "WEBDAV" });
  expect(clampedLow.intervalMinutes).toBe(15);
  expect(clampedHigh.intervalMinutes).toBe(360);
  expect(validateSingleFreyaDataRoot(FREYA_SHARED_PATHS.root).valid).toBe(true);
});
