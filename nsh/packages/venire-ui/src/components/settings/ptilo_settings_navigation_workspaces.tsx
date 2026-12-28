/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_navigation_workspaces.dart`.
 *
 * Workspace island options, navigation header, and workspace/entry items.
 */

import { Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface NavigationWorkspaceOption {
  readonly id: string;
  readonly label: string;
  readonly subtitle?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export interface NavigationWorkspacesOptionsProps {
  readonly title?: string;
  readonly options?: readonly NavigationWorkspaceOption[];
}

export function Tree__NavigationWorkspaces__workspaceIslandOptions(
  props: NavigationWorkspacesOptionsProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const options = props.options ?? [
    { id: "ptilo", label: "Ptilo", selected: true },
    { id: "rossi", label: "Rossi", selected: false },
  ];

  return (
    <View style={{ flexDirection: "column", alignItems: "flex-start", rowGap: 6 }}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
        {props.title ?? "工作区岛选项"}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        {options.map((opt) => (
          <Button
            key={opt.id}
            variant={opt.selected ? "filled" : "tonal"}
            size="extraSmall"
            shape="round"
            onPress={opt.onPress}
          >
            {opt.label}
          </Button>
        ))}
      </View>
    </View>
  );
}

export interface NavigationHeaderProps {
  readonly workspaceLabel?: string;
  readonly title?: string;
  readonly showBrand?: boolean;
}

export function Tree__NavigationWorkspaces__navigationHeader(
  props: NavigationHeaderProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View
        style={{
          flex: 3,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: theme().colors.primaryContainer,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onPrimaryContainer }}>
          {props.workspaceLabel ?? "工作区胶囊"}
        </Text>
      </View>
      <View
        style={{
          flex: 2,
          paddingHorizontal: 8,
          paddingVertical: 6,
          borderRadius: 12,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <Text style={{ fontSize: 12, color: theme().colors.onSurface }}>
          {props.title ?? "Ptilo"}
        </Text>
      </View>
    </View>
  );
}

export interface NavigationTargetProps {
  readonly label?: string;
  readonly active?: boolean;
  readonly onPress?: () => void;
}

export function Tree__NavigationWorkspaces__venireTarget(
  props: NavigationTargetProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: props.active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: props.active ? theme().colors.primary : theme().colors.outlineVariant,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
        {props.label ?? "目标槽位"}
      </Text>
    </View>
  );
}

export function Tree__NavigationWorkspaces__workspaceItem(
  props: NavigationTargetProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: props.active
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
        {props.label ?? "工作区"}
      </Text>
    </View>
  );
}

export function Tree__NavigationWorkspaces__venireItem(
  props: NavigationTargetProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: props.active
          ? theme().colors.surfaceContainerHigh
          : theme().colors.surfaceContainerLow,
      }}
    >
      <Text style={{ fontSize: 13, color: theme().colors.onSurface }}>
        {props.label ?? "导航项"}
      </Text>
    </View>
  );
}

export function Tree__NavigationWorkspaces__entryItem(
  props: NavigationTargetProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.label ?? "入口项"}
      </Text>
    </View>
  );
}
