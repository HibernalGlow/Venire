import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  RossiCloudSyncSettingsSection,
  type BreezeSyncConfigPayload,
  type RossiCloudSyncViewSummary,
} from "../../../packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection";
import { setShimIsDark } from "./nsh-m3.shim";

const INITIAL_CONFIG: BreezeSyncConfigPayload = {
  syncSetting: {
    syncServiceType: "webdav",
    encryptionKey: "SAMPLE_E2E_KEY",
    syncSettings: true,
    syncPlugins: true,
    autoSync: true,
    webdavSetting: {
      host: "https://dav.example.test/breeze",
      username: "alice",
      password: "SAMPLE_PASSWORD",
    },
    s3Setting: {
      endpoint: "https://s3.example.test:9000",
      region: "auto",
      bucket: "venire-breeze",
      accessKey: "",
      secretKey: "",
      pathStyle: true,
      useSSL: true,
      port: 9000,
    },
  },
};

const CORE_VIEW: RossiCloudSyncViewSummary = {
  provider: "web_dav",
  endpoint_display: "https://dav.example.test/breeze",
  auto_sync_enabled: true,
  sync_phase: "succeeded",
  last_sync_at_ms: 1735700000000,
  last_merged_records: 12,
  last_sync_message: "同步完成（合并 12 条）",
  backup_phase: "idle",
  last_backup_message: null,
  tracked_setting_timestamps: 4,
};

export function RossiCloudSyncMobile() {
  const isDark = signal(true);
  setShimIsDark(true);
  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View style={{ width: 390, height: 806, padding: 12 }}>
        <RossiCloudSyncSettingsSection
          initialConfig={INITIAL_CONFIG}
          syncView={() => CORE_VIEW}
          onSaveConfig={() => true}
          onTestConnection={async () => ({ ok: true })}
          onRunSync={async () => ({ ok: true, message: "同步完成（合并 12 条）" })}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(RossiCloudSyncMobile);
