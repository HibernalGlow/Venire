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

function resolvePermissionStatusLabel(status: PtiloPermissionStatus): string {
  switch (status) {
    case "granted":
      return "已授权";
    case "denied":
      return "未授权";
    case "restricted":
      return "受限";
    default:
      return "未知";
  }
}

/** Semantic status pill for a system permission. */
export function Tree__PtiloPermissionCenterPaneState__statusPill(
  props: { readonly status?: PtiloPermissionStatus } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const status = () => props.status ?? "unknown";
  const label = () => resolvePermissionStatusLabel(status());
  const bg = () =>
    status() === "granted"
      ? theme().colors.primaryContainer
      : status() === "denied"
        ? theme().colors.error
        : status() === "restricted"
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHighest;
  const fg = () =>
    status() === "granted"
      ? theme().colors.onPrimaryContainer
      : status() === "denied"
        ? theme().colors.onError
        : status() === "restricted"
          ? theme().colors.onSecondaryContainer
          : theme().colors.onSurfaceVariant;

  return (
    <View
      accessibilityLabel={`权限状态：${label()}`}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: bg(),
        flexShrink: 0,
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
  const title = () => props.title ?? "权限";
  const isDenied = () => props.status === "denied";

  return (
    <Button
      variant="tonal"
      size="extraSmall"
      shape="round"
      accessibilityLabel={
        isDenied() ? `前往系统设置管理${title()}` : `申请${title()}授权`
      }
      accessibilityState={{ disabled: false }}
      onPress={() => {
        if (isDenied() && props.onOpenSettings) {
          props.onOpenSettings();
        } else {
          props.onRequest?.();
        }
      }}
    >
      {isDenied() ? "前往设置" : "申请授权"}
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
      accessibilityLabel={`${item().title}，${resolvePermissionStatusLabel(item().status)}`}
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        rowGap: 8,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, flexShrink: 1, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            {item().title}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {item().description}
          </Text>
        </View>
        <Tree__PtiloPermissionCenterPaneState__statusPill status={item().status} />
      </View>

      {item().status !== "granted" ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <Tree__PtiloPermissionCenterPaneState_build_statusAction
            status={item().status}
            title={item().title}
            onRequest={() => props.onRequest?.(item().id)}
            onOpenSettings={() => props.onOpenSettings?.(item().id)}
          />
        </View>
      ) : null}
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
  const grantedCount = () =>
    permissions().filter((item) => item.status === "granted").length;

  return (
    <View
      testID={props.testID ?? "ptilo_permission_center_pane"}
      accessibilityLabel="权限中心面板"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, flexShrink: 1, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            权限中心
          </Text>
          {permissions().length > 0 ? (
            <Text
              accessibilityLabel={`已授权 ${grantedCount()} 项，共 ${permissions().length} 项`}
              style={{
                fontSize: 12,
                color: theme().colors.onSurfaceVariant,
                flexShrink: 1,
              }}
            >
              {`已授权 ${grantedCount()} / ${permissions().length} 项`}
            </Text>
          ) : null}
        </View>
        {props.onRefresh ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="刷新权限状态"
            accessibilityState={{ disabled: false }}
            onPress={() => props.onRefresh?.()}
          >
            刷新
          </Button>
        ) : null}
      </View>
      <Divider />
      {permissions().length === 0 ? (
        <View
          accessibilityLabel="暂无需要额外配置的权限"
          style={{
            padding: 14,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainerHigh,
            alignItems: "center",
            rowGap: 4,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "600",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            暂无需要额外配置的权限
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            系统权限将在相关功能使用时按需申请
          </Text>
        </View>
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
