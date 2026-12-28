/**
 * NSH-58 Showcase: `VenireSyncStatusCard` + live `syncCompat.ts` three-way merge
 * preserving extra unknown top-level & nested JSON fields.
 */

import { ScrollView, Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSyncStatusCard,
  type VenireSyncConflictPolicy,
  type VenireSyncRunState,
} from "../packages/venire-ui/src/components/settings/VenireSyncStatusCard";
import {
  FREYA_SHARED_PATHS,
  mergeSyncSnapshotsCompat,
  normalizeSyncConfig,
  validateSingleFreyaDataRoot,
  type SyncMergeResult,
} from "./src/syncCompat";

export const SAMPLE_SYNC_BASE_SNAPSHOT: Record<string, unknown> = {
  version: 2,
  timestamp: 1735300000000,
  settings: {
    "appearance.themeMode": "dark",
    "future.unknownSettingKey": "v1",
  },
  flutterPluginExt: {
    keepA: true,
    nested: { x: 1, y: 2 },
  },
};

export const SAMPLE_SYNC_LOCAL_SNAPSHOT: Record<string, unknown> = {
  version: 2,
  timestamp: 1735303600000,
  settings: {
    "appearance.themeMode": "dark",
    "future.unknownSettingKey": "v1",
    "localOnly.newSetting": 42,
    webDavPassword: "should-be-stripped",
  },
  flutterPluginExt: {
    keepA: true,
    localAdded: "hello",
    nested: { x: 10, y: 2 },
  },
  nshExperimentalField: { beta: true, version: 3 },
};

export const SAMPLE_SYNC_REMOTE_SNAPSHOT: Record<string, unknown> = {
  version: 2,
  timestamp: 1735307200000,
  settings: {
    "appearance.themeMode": "dark",
    "future.unknownSettingKey": "v2",
  },
  flutterPluginExt: {
    keepA: true,
    remoteAdded: "world",
    nested: { x: 1, y: 20 },
  },
  futureFlutterV9Payload: [{ id: "f1", tags: ["compat"] }],
};

export function runUnknownFieldMergeDemo(policy: VenireSyncConflictPolicy): SyncMergeResult {
  return mergeSyncSnapshotsCompat({
    base: SAMPLE_SYNC_BASE_SNAPSHOT,
    local: SAMPLE_SYNC_LOCAL_SNAPSHOT,
    remote: SAMPLE_SYNC_REMOTE_SNAPSHOT,
    policy,
    nowMs: 1735310800000,
  });
}

export function VenireSyncStatusCardShowcase(): JSX.Element {
  const initialConfig = normalizeSyncConfig(
    {
      provider: "WEBDAV",
      webDavUrl: "https://dav.example.com/dav",
      webDavRemotePath: "/Ptilo/ptilo-sync.json",
      webDavUsername: "glow",
      webDavPassword: "secret-password-stripped",
      conflictPolicy: "MERGE_THREE_WAY",
      autoEnabled: true,
      intervalMinutes: 60,
      lastTimestamp: 1735307200000,
      lastSummary: "已通过 ~/.freya/ 单数据目录校验，等待下次同步。",
    },
    { hasWebDavPassword: true },
  );

  const policy = signal<VenireSyncConflictPolicy>(initialConfig.conflictPolicy);
  const autoEnabled = signal<boolean>(initialConfig.autoEnabled);
  const runState = signal<VenireSyncRunState>("success");
  const lastTimestamp = signal<number>(initialConfig.lastTimestamp);
  const lastSummary = signal<string>(initialConfig.lastSummary);
  const errorMessage = signal<string | undefined>(undefined);
  const mergeResult = signal<SyncMergeResult | null>(
    runUnknownFieldMergeDemo(initialConfig.conflictPolicy),
  );
  const dataRootCheck = validateSingleFreyaDataRoot(FREYA_SHARED_PATHS.root);

  const triggerManualSync = () => {
    runState.set("syncing");
    errorMessage.set(undefined);
    const result = runUnknownFieldMergeDemo(policy());
    mergeResult.set(result);
    lastTimestamp.set(1735310800000);
    lastSummary.set(
      `合并完成（${result.direction}），保留 ${result.preservedUnknownKeys.length} 个未知扩展字段。`,
    );
    runState.set("success");
  };

  return (
    <VenireExpressiveThemeProvider preset="energy" appearanceOverride="dark">
      <ScrollView testID="venire-sync-showcase-root" style={{ flex: 1, padding: 16 }}>
        <View style={{ maxWidth: 640, rowGap: 14 }}>
          <Text style={{ fontSize: 18, fontWeight: "800" }}>
            Venire WebDAV 同步状态与未知 JSON 字段保留合并
          </Text>
          <VenireSyncStatusCard
            provider="WEBDAV"
            runState={runState()}
            webDavUrl={initialConfig.webDavUrl}
            webDavRemotePath={initialConfig.webDavRemotePath}
            webDavUsername={initialConfig.webDavUsername}
            hasWebDavPassword={initialConfig.hasWebDavPassword}
            conflictPolicy={policy()}
            autoEnabled={autoEnabled()}
            intervalMinutes={initialConfig.intervalMinutes}
            lastTimestamp={lastTimestamp()}
            lastSummary={lastSummary()}
            errorMessage={errorMessage()}
            dataRootPath={FREYA_SHARED_PATHS.root}
            dataRootValid={dataRootCheck.valid}
            lastMergeResult={mergeResult()}
            onChangeConflictPolicy={(next) => {
              policy.set(next);
              mergeResult.set(runUnknownFieldMergeDemo(next));
            }}
            onChangeAutoEnabled={(enabled) => autoEnabled.set(enabled)}
            onSyncNow={triggerManualSync}
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button
              testID="showcase-state-idle"
              variant="outlined"
              size="extraSmall"
              shape="round"
              label="就绪态"
              onPress={() => {
                errorMessage.set(undefined);
                runState.set("idle");
              }}
            />
            <Button
              testID="showcase-state-error"
              variant="outlined"
              size="extraSmall"
              shape="round"
              label="错误态"
              onPress={() => {
                errorMessage.set("WebDAV 401：认证失败，请检查凭证或重试。");
                runState.set("error");
              }}
            />
            <Button
              testID="showcase-state-unconfigured"
              variant="outlined"
              size="extraSmall"
              shape="round"
              label="未配置态"
              onPress={() => {
                errorMessage.set(undefined);
                runState.set("unconfigured");
              }}
            />
          </View>
        </View>
      </ScrollView>
    </VenireExpressiveThemeProvider>
  );
}
