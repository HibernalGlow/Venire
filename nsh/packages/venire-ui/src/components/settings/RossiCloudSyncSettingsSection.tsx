/**
 * WebDAV / S3 cloud sync settings panel for Rossi (`NSH-96`).
 * Wire-compatible with upstream Breeze; deliberately excludes `breeze-server` remote mode.
 */

import { signal, Text, View } from "nsh";
import { Button, Chip, Switch, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type BreezeSyncServiceType = "none" | "webdav" | "s3";

export interface BreezeSyncConfigPayload {
  readonly syncSetting: {
    readonly syncServiceType: BreezeSyncServiceType;
    readonly encryptionKey: string;
    readonly syncSettings: boolean;
    readonly syncPlugins: boolean;
    readonly autoSync: boolean;
    readonly webdavSetting: {
      readonly host: string;
      readonly username: string;
      readonly password: string;
      readonly path?: string;
    };
    readonly s3Setting: {
      readonly endpoint: string;
      readonly region: string;
      readonly bucket: string;
      readonly accessKey: string;
      readonly secretKey: string;
      readonly prefix?: string;
      readonly pathStyle?: boolean;
      readonly useSSL?: boolean;
      readonly port?: number;
    };
  };
}

export interface RossiCloudSyncViewSummary {
  readonly provider: "none" | "web_dav" | "s3";
  readonly endpoint_display: string;
  readonly auto_sync_enabled: boolean;
  readonly sync_phase: "idle" | "testing" | "syncing" | "succeeded" | "failed";
  readonly last_sync_at_ms?: number | null;
  readonly last_merged_records: number;
  readonly last_sync_message?: string | null;
  readonly backup_phase: "idle" | "exporting" | "restoring" | "succeeded" | "failed";
  readonly last_backup_message?: string | null;
  readonly tracked_setting_timestamps: number;
}

export interface RossiCloudSyncSettingsSectionProps {
  readonly initialConfig?: BreezeSyncConfigPayload;
  readonly syncView?: () => RossiCloudSyncViewSummary | null;
  readonly onSaveConfig?: (cfg: BreezeSyncConfigPayload) => boolean | void;
  readonly onTestConnection: (cfg: BreezeSyncConfigPayload) => Promise<{ ok: boolean; error?: string }>;
  readonly onRunSync: (
    mode: "auto" | "upload" | "download",
    cfg: BreezeSyncConfigPayload,
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
}

const SYNC_PHASE_LABELS: Record<RossiCloudSyncViewSummary["sync_phase"], string> = {
  idle: "空闲",
  testing: "检测中",
  syncing: "同步中",
  succeeded: "已完成",
  failed: "失败",
};

export function RossiCloudSyncSettingsSection(props: RossiCloudSyncSettingsSectionProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const init = props.initialConfig?.syncSetting;
  const coreView = () => props.syncView?.() ?? null;
  const serviceType = signal<BreezeSyncServiceType>(init?.syncServiceType ?? "none");
  const encryptionKey = signal(init?.encryptionKey ?? "");
  const syncSettings = signal(init?.syncSettings ?? false);
  const syncPlugins = signal(init?.syncPlugins ?? true);
  const autoSync = signal(init?.autoSync ?? true);

  const davHost = signal(init?.webdavSetting?.host ?? "");
  const davUser = signal(init?.webdavSetting?.username ?? "");
  const davPass = signal(init?.webdavSetting?.password ?? "");


  const s3Endpoint = signal(init?.s3Setting?.endpoint ?? "");
  const s3Region = signal(init?.s3Setting?.region ?? "auto");
  const s3Bucket = signal(init?.s3Setting?.bucket ?? "");
  const s3AccessKey = signal(init?.s3Setting?.accessKey ?? "");
  const s3SecretKey = signal(init?.s3Setting?.secretKey ?? "");
  const s3PathStyle = signal(init?.s3Setting?.pathStyle ?? false);
  const s3SSL = signal(init?.s3Setting?.useSSL ?? true);
  const s3Port = signal(String(init?.s3Setting?.port || ""));

  const busy = signal(false);
  const statusText = signal<string | null>(null);
  const statusIsError = signal(false);

  const buildPayload = (): BreezeSyncConfigPayload => ({
    syncSetting: {
      ...init,
      syncServiceType: serviceType(),
      encryptionKey: encryptionKey().trim(),
      syncSettings: syncSettings(),
      syncPlugins: syncPlugins(),
      autoSync: autoSync(),
      webdavSetting: {
        ...init?.webdavSetting,
        host: davHost().trim(),
        username: davUser().trim(),
        password: davPass(),

      },
      s3Setting: {
        ...init?.s3Setting,
        endpoint: s3Endpoint().trim(),
        region: s3Region().trim() || "auto",
        bucket: s3Bucket().trim(),
        accessKey: s3AccessKey().trim(),
        secretKey: s3SecretKey(),
        pathStyle: s3PathStyle(), useSSL: s3SSL(), port: Number(s3Port()) || 0,
      },
    },
  });

  const handleTest = async () => {
    busy.set(true);
    statusText.set(null);
    try {
      const res = await props.onTestConnection(buildPayload());
      statusIsError.set(!res.ok);
      statusText.set(res.ok ? "连接测试通过" : `连接失败：${res.error ?? "未知错误"}`);
    } finally {
      busy.set(false);
    }
  };

  const handleSync = async (mode: "auto" | "upload" | "download") => {
    busy.set(true);
    statusText.set(null);
    try {
      const payload = buildPayload();
      if (props.onSaveConfig?.(payload) === false) {
        statusIsError.set(true);
        statusText.set("无法保存同步设置");
        return;
      }
      const res = await props.onRunSync(mode, payload);
      statusIsError.set(!res.ok);
      statusText.set(res.ok ? (res.message ?? "同步完成") : `同步失败：${res.error ?? "未知错误"}`);
    } finally {
      busy.set(false);
    }
  };

  return (
    <View
      testID="rossi-cloud-sync-settings"
      class="flex-col"
      style={{
        rowGap: 12,
        padding: 16,
        borderRadius: 20,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <View class="flex-col" style={{ rowGap: 2 }}>
        <View class="flex-row items-center justify-between flex-wrap" style={{ columnGap: 8, rowGap: 4 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: c().onSurface }}>
            Rossi / Breeze 云同步
          </Text>
          {coreView() ? (
            <Chip
              testID="sync-core-status-chip"
              label={SYNC_PHASE_LABELS[coreView()!.sync_phase]}
              selected={coreView()!.sync_phase === "syncing" || coreView()!.sync_phase === "succeeded"}
            />
          ) : null}
        </View>
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
          使用 Breeze 的同步格式（仅 WebDAV / S3，无 breeze-server 远程模式）。保存设置后可测试连接或手动同步。
        </Text>
        {coreView() ? (
          <Text
            testID="sync-core-summary"
            style={{ fontSize: 11, color: c().onSurfaceVariant }}
          >
            {`Core 脱敏状态：${coreView()!.endpoint_display || "未配置端点"} · 已合并 ${coreView()!.last_merged_records} 条 · LWW 时间戳 ${coreView()!.tracked_setting_timestamps} 项`}
          </Text>
        ) : null}
      </View>

      <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
        <Chip
          testID="sync-service-none"
          label="关闭"
          selected={serviceType() === "none"}
          onPress={() => serviceType.set("none")}
        />
        <Chip
          testID="sync-service-webdav"
          label="WebDAV"
          selected={serviceType() === "webdav"}
          onPress={() => serviceType.set("webdav")}
        />
        <Chip
          testID="sync-service-s3"
          label="S3 对象存储"
          selected={serviceType() === "s3"}
          onPress={() => serviceType.set("s3")}
        />
      </View>

      {serviceType() === "webdav" ? (
        <View class="flex-col" style={{ rowGap: 8 }}>
          <TextField value={davHost()} onChange={(e) => davHost.set(e.value)} placeholder="WebDAV 地址（https://...）" />
          <TextField value={davUser()} onChange={(e) => davUser.set(e.value)} placeholder="用户名" />
          <TextField value={davPass()} onChange={(e) => davPass.set(e.value)} placeholder="密码" masked />

        </View>
      ) : null}

      {serviceType() === "s3" ? (
        <View class="flex-col" style={{ rowGap: 8 }}>
          <TextField value={s3Endpoint()} onChange={(e) => s3Endpoint.set(e.value)} placeholder="S3 Endpoint" />
          <TextField value={s3Region()} onChange={(e) => s3Region.set(e.value)} placeholder="Region（默认 auto）" />
          <TextField value={s3Bucket()} onChange={(e) => s3Bucket.set(e.value)} placeholder="Bucket 名称" />
          <TextField value={s3AccessKey()} onChange={(e) => s3AccessKey.set(e.value)} placeholder="Access Key" />
          <TextField value={s3SecretKey()} onChange={(e) => s3SecretKey.set(e.value)} placeholder="Secret Key" masked />
          <TextField value={s3Port()} onChange={(e) => s3Port.set(e.value)} placeholder="端口（留空使用默认值）" />
          <View class="flex-row items-center justify-between">
            <Text style={{color:c().onSurface}}>使用 HTTPS</Text>
            <Switch checked={s3SSL()} onChange={e => s3SSL.set(e.checked)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text style={{color:c().onSurface}}>路径式访问</Text>
            <Switch checked={s3PathStyle()} onChange={e => s3PathStyle.set(e.checked)} />
          </View>
        </View>
      ) : null}

      {serviceType() !== "none" ? (
        <View class="flex-col" style={{ rowGap: 10 }}>
          <TextField
            value={encryptionKey()}
            onChange={(e) => encryptionKey.set(e.value)}
            placeholder="端到端加密密钥（与上游 Breeze 保持一致）"
            masked
          />
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 13, color: c().onSurface }}>同步插件清单与配置</Text>
            <Switch checked={syncPlugins()} onChange={(e) => syncPlugins.set(e.checked)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 13, color: c().onSurface }}>同步偏好设置</Text>
            <Switch checked={syncSettings()} onChange={(e) => syncSettings.set(e.checked)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 13, color: c().onSurface }}>后台自动同步</Text>
            <Switch checked={autoSync()} onChange={(e) => autoSync.set(e.checked)} />
          </View>
          <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
            <Button
              testID="sync-test-btn"
              variant="outlined"
              size="small"
              label="测试连接"
              disabled={busy()}
              onPress={() => void handleTest()}
            />
            <Button
              testID="sync-auto-btn"
              variant="filled"
              size="small"
              label="立即双向同步"
              disabled={busy()}
              onPress={() => void handleSync("auto")}
            />
            <Button
              variant="tonal"
              size="small"
              label="上传"
              disabled={busy()}
              onPress={() => void handleSync("upload")}
            />
            <Button
              variant="tonal"
              size="small"
              label="下载"
              disabled={busy()}
              onPress={() => void handleSync("download")}
            />
          </View>
        </View>
      ) : null}

      {props.onSaveConfig ? <Button variant="tonal" size="small" label="保存同步设置" disabled={busy()}
        onPress={() => {
          const saved = props.onSaveConfig?.(buildPayload()) !== false;
          statusIsError.set(!saved);
          statusText.set(saved ? "已保存同步设置" : "无法保存同步设置");
        }} /> : null}
      {statusText() ? (
        <Text
          testID="sync-status-text"
          style={{
            fontSize: 12,
            color: statusIsError() ? c().error : c().primary,
          }}
        >
          {statusText()}
        </Text>
      ) : null}
    </View>
  );
}
