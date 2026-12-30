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
  const displayPath = props.path?.trim() ? props.path : "未配置远端同步目录";

  return (
    <View
      testID="ptilo_sync_settings_path_dialog_trigger"
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        minWidth: 0,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          color: theme().colors.onSurface,
          flexShrink: 1,
          minWidth: 0,
        }}
      >
        {displayPath}
      </Text>
      <Button
        variant="outlined"
        size="extraSmall"
        shape="round"
        accessibilityLabel="编辑远端同步目录路径"
        onPress={() => props.onSave?.(props.path ?? "")}
      >
        编辑路径
      </Button>
    </View>
  );
}

const SYNC_PROVIDER_LABELS: Record<"local" | "webdav" | "s3", string> = {
  local: "本地",
  webdav: "WebDAV",
  s3: "S3",
};

export function Tree__PtiloSyncSettingsPaneState_build(
  props: PtiloSyncSettingsPaneProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const provider = signal<"local" | "webdav" | "s3">(props.provider ?? "webdav");
  const isAutoSync = Boolean(props.autoSync);
  const statusText = props.statusText?.trim()
    ? props.statusText
    : "管理跨设备配置同步、导入与导出";
  const isError =
    statusText.includes("失败") ||
    statusText.includes("错误") ||
    statusText.includes("无效") ||
    statusText.includes("异常");
  const displayRemotePath = props.remotePath?.trim()
    ? props.remotePath
    : "未配置远端同步目录";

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
        minWidth: 0,
      }}
    >
      <View style={{ rowGap: 2, minWidth: 0 }}>
        <Text
          style={{
            fontSize: 16,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          同步与备份
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: isError ? theme().colors.error : theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {statusText}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
        {(["local", "webdav", "s3"] as const).map((item) => {
          const isSelected = provider() === item;
          const label = SYNC_PROVIDER_LABELS[item];
          return (
            <Button
              variant={isSelected ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={`同步服务提供商：${label}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                provider.set(item);
                props.onChangeProvider?.(item);
              }}
            >
              {label}
            </Button>
          );
        })}
      </View>

      <Divider />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          minWidth: 0,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: theme().colors.onSurface,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          自动同步
        </Text>
        <Switch
          checked={isAutoSync}
          accessibilityLabel="自动同步"
          accessibilityState={{ checked: isAutoSync }}
          onChange={(event) => props.onChangeAutoSync?.(event.checked)}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          minWidth: 0,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          {displayRemotePath}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
          <Button
            variant="outlined"
            size="extraSmall"
            shape="round"
            accessibilityLabel="编辑同步目录路径"
            onPress={() => props.onOpenPathDialog?.()}
          >
            路径
          </Button>
          <Button
            variant="filled"
            size="extraSmall"
            shape="round"
            accessibilityLabel="立即同步配置"
            onPress={() => props.onSyncNow?.()}
          >
            立即同步
          </Button>
        </View>
      </View>
    </View>
  );
}
