/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_permission_center_pane.dart`.
 *
 * Permission center pane with status pills, permission tiles, and request/settings action buttons.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloPermissionStatus = "granted" | "denied" | "restricted" | "unknown";

export interface PtiloPermissionItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly status: PtiloPermissionStatus;
}

/** Semantic status pill for a system permission. */
export function Tree__PtiloPermissionCenterPaneState__statusPill(
  props: { readonly status?: PtiloPermissionStatus } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const status = () => props.status ?? "unknown";
  const label = () => {
    switch (status()) {
      case "granted":
        return "已授权";
      case "denied":
        return "未授权";
      case "restricted":
        return "受限";
      default:
        return "未知";
    }
  };
  const bg = () =>
    status() === "granted"
      ? theme().colors.primaryContainer
      : status() === "denied"
        ? theme().colors.error
        : theme().colors.surfaceContainerHighest;
  const fg = () =>
    status() === "granted"
      ? theme().colors.onPrimaryContainer
      : status() === "denied"
        ? theme().colors.onError
        : theme().colors.onSurfaceVariant;

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: bg(),
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: fg() }}>{label()}</Text>
    </View>
  );
}

/** Action button for requesting or opening settings for a permission. */
export function Tree__PtiloPermissionCenterPaneState_build_statusAction(
  props: {
    readonly status?: PtiloPermissionStatus;
    readonly title?: string;
    readonly onRequest?: () => void;
    readonly onOpenSettings?: () => void;
  } = {},
): JSX.Element | null {
  if (props.status === "granted") return null;

  return (
    <Button
      variant="tonal"
      size="extraSmall"
      shape="round"
      accessibilityLabel={`管理 ${props.title ?? "权限"}`}
      onPress={() => {
        if (props.status === "denied" && props.onOpenSettings) {
          props.onOpenSettings();
        } else {
          props.onRequest?.();
        }
      }}
    >
      {props.status === "denied" ? "前往设置" : "申请授权"}
    </Button>
  );
}

/** Single permission status tile. */
export function Tree__PtiloPermissionCenterPaneState__buildPermissionTile(
  props: {
    readonly item?: PtiloPermissionItem;
    readonly onRequest?: (id: string) => void;
    readonly onOpenSettings?: (id: string) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const item = () =>
    props.item ?? {
      id: "default",
      title: "系统权限",
      description: "用于正常读写缓存与发送通知",
      status: "unknown" as PtiloPermissionStatus,
    };

  return (
    <View
      testID={`ptilo_permission_tile_${item().id}`}
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        rowGap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flexShrink: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
            {item().title}
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {item().description}
          </Text>
        </View>
        <Tree__PtiloPermissionCenterPaneState__statusPill status={item().status} />
      </View>

      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Tree__PtiloPermissionCenterPaneState_build_statusAction
          status={item().status}
          title={item().title}
          onRequest={() => props.onRequest?.(item().id)}
          onOpenSettings={() => props.onOpenSettings?.(item().id)}
        />
      </View>
    </View>
  );
}

/** Complete permission center pane. */
export function Tree__PtiloPermissionCenterPaneState_build(
  props: {
    readonly permissions?: readonly PtiloPermissionItem[];
    readonly onRequest?: (id: string) => void;
    readonly onOpenSettings?: (id: string) => void;
    readonly onRefresh?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const permissions = () => props.permissions ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_permission_center_pane"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
          权限中心
        </Text>
        {props.onRefresh ? (
          <Button variant="text" size="extraSmall" accessibilityLabel="刷新权限状态" onPress={() => props.onRefresh?.()}>
            刷新
          </Button>
        ) : null}
      </View>
      <Divider />
      {permissions().length === 0 ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无需要额外配置的权限
        </Text>
      ) : (
        <View style={{ rowGap: 8 }}>
          <Each items={permissions()} key={(item, idx) => `perm_${item.id}_${idx}`}>
            {(item) => (
              <Tree__PtiloPermissionCenterPaneState__buildPermissionTile
                item={item}
                onRequest={props.onRequest}
                onOpenSettings={props.onOpenSettings}
              />
            )}
          </Each>
        </View>
      )}
    </View>
  );
}
