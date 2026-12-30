/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_system_more.dart`.
 *
 * Favorites explorer, backup/restore, and plugin settings panes.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloFavoritesExplorerPaneState_build(
  props: {
    readonly title?: string;
    readonly onBack?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flex: 1,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          {props.title ?? "收藏与标签浏览"}
        </Text>
        {props.onBack ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            accessibilityLabel="返回上一级"
            onPress={props.onBack}
          >
            返回
          </Button>
        ) : null}
      </View>
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        管理各图源的收藏标签与快速过滤面板。
      </Text>
    </View>
  );
}

export function Tree__PtiloBackupRestorePaneState_build(
  props: {
    readonly title?: string;
    readonly subtitle?: string;
    readonly onExport?: () => void;
    readonly onImport?: () => void;
    readonly onBack?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <View style={{ rowGap: 2, flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            {props.title ?? "备份与恢复"}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {props.subtitle ?? "导出或导入本地配置与偏好数据"}
          </Text>
        </View>
        {props.onBack ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            accessibilityLabel="返回上一级"
            onPress={props.onBack}
          >
            返回
          </Button>
        ) : null}
      </View>
      <Divider />
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="导出本地配置备份"
          onPress={props.onExport}
        >
          导出备份
        </Button>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="导入并恢复配置备份"
          onPress={props.onImport}
        >
          导入恢复
        </Button>
      </View>
    </View>
  );
}

export function Tree_PtiloPluginSettingsPane_build(
  props: {
    readonly title?: string;
    readonly pluginCount?: number;
    readonly onManagePlugins?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
        minWidth: 0,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <View style={{ rowGap: 2, flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            {props.title ?? "插件与扩展设置"}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            当前已加载 {props.pluginCount ?? 0} 个扩展
          </Text>
        </View>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="管理插件与扩展"
          onPress={props.onManagePlugins}
        >
          管理扩展
        </Button>
      </View>
    </View>
  );
}
