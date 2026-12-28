/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_sync_settings_pane.dart`.
 *
 * Sync & backup settings pane with provider selection, remote path dialog trigger, and auto-sync toggle.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSyncSettingsPaneProps {
  readonly provider?: "local" | "webdav" | "s3";
  readonly autoSync?: boolean;
  readonly remotePath?: string;
  readonly statusText?: string;
  readonly onChangeProvider?: (provider: "local" | "webdav" | "s3") => void;
  readonly onChangeAutoSync?: (enabled: boolean) => void;
  readonly onOpenPathDialog?: () => void;
  readonly onSyncNow?: () => void;
  readonly testID?: string;
}

export function Tree__PtiloSyncSettingsPaneState__showPathDialog(
  props: { readonly path?: string; readonly onSave?: (path: string) => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID="ptilo_sync_settings_path_dialog_trigger"
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <Text style={{ fontSize: 13, color: theme().colors.onSurface, flexShrink: 1 }}>
        {props.path ?? "未配置远端同步目录"}
      </Text>
      <Button
        variant="outlined"
        size="extraSmall"
        shape="round"
        onPress={() => props.onSave?.(props.path ?? "")}
      >
        编辑路径
      </Button>
    </View>
  );
}

export function Tree__PtiloSyncSettingsPaneState_build(
  props: PtiloSyncSettingsPaneProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const provider = signal<"local" | "webdav" | "s3">(props.provider ?? "webdav");

  return (
    <View
      testID={props.testID ?? "ptilo_sync_settings_pane"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
          同步与备份
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.statusText ?? "管理跨设备配置同步、导入与导出"}
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 6 }}>
        {(["local", "webdav", "s3"] as const).map((item) => (
          <Button
            variant={provider() === item ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={item.toUpperCase()}
            onPress={() => {
              provider.set(item);
              props.onChangeProvider?.(item);
            }}
          >
            {item === "local" ? "本地" : item === "webdav" ? "WebDAV" : "S3"}
          </Button>
        ))}
      </View>

      <Divider />

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
          自动同步
        </Text>
        <Switch
          checked={Boolean(props.autoSync)}
          accessibilityLabel="自动同步"
          onChange={(event) => props.onChangeAutoSync?.(event.checked)}
        />
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          {props.remotePath ?? "/venire/ptilo-sync"}
        </Text>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Button
            variant="outlined"
            size="extraSmall"
            shape="round"
            onPress={() => props.onOpenPathDialog?.()}
          >
            路径
          </Button>
          <Button
            variant="filled"
            size="extraSmall"
            shape="round"
            onPress={() => props.onSyncNow?.()}
          >
            立即同步
          </Button>
        </View>
      </View>
    </View>
  );
}
