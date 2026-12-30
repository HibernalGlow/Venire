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
    <View
      accessibilityLabel={props.title ?? "工作区岛选项"}
      style={{ flexDirection: "column", alignItems: "flex-start", rowGap: 6 }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "600",
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {props.title ?? "工作区岛选项"}
      </Text>
      {options.length === 0 ? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          暂无可选工作区
        </Text>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {options.map((opt) => (
            <Button
              variant={opt.selected ? "filled" : "tonal"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={opt.subtitle ? `${opt.label}，${opt.subtitle}` : opt.label}
              accessibilityState={{ selected: Boolean(opt.selected) }}
              onPress={opt.onPress}
            >
              {opt.label}
            </Button>
          ))}
        </View>
      )}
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
  const workspaceLabel = props.workspaceLabel ?? "工作区胶囊";
  const title = props.title ?? "Ptilo";
  const showBrand = props.showBrand !== false;

  return (
    <View
      accessibilityLabel={`${workspaceLabel}，${title}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}
    >
      <View
        style={{
          flex: 3,
          minWidth: 0,
          flexShrink: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: theme().colors.primaryContainer,
        }}
      >
        {showBrand ? (
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              backgroundColor: theme().colors.primary,
              flexShrink: 0,
            }}
          />
        ) : null}
        <Text
          style={{
            maxLines: 1,
            textOverflow: "ellipsis",
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onPrimaryContainer,
            flexShrink: 1,
          }}
        >
          {workspaceLabel}
        </Text>
      </View>
      <View
        style={{
          flex: 2,
          minWidth: 0,
          flexShrink: 1,
          paddingHorizontal: 8,
          paddingVertical: 6,
          borderRadius: 12,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <Text
          style={{ maxLines: 1, textOverflow: "ellipsis", fontSize: 12, color: theme().colors.onSurface, flexShrink: 1 }}
        >
          {title}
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
  const label = props.label ?? "目标槽位";
  const active = Boolean(props.active);

  return (
    <View
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: active ? theme().colors.primary : theme().colors.outlineVariant,
        flexShrink: 1,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "600",
          color: active ? theme().colors.onSecondaryContainer : theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function Tree__NavigationWorkspaces__workspaceItem(
  props: NavigationTargetProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const label = props.label ?? "工作区";
  const active = Boolean(props.active);

  return (
    <View
      role="button"
      accessibilityLabel={active ? `${label}，当前` : label}
      accessibilityState={{ selected: active }}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: active
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: active ? theme().colors.primary : theme().colors.outlineVariant,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color: active ? theme().colors.onPrimaryContainer : theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
      {active ? (
        <Text
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: theme().colors.onPrimaryContainer,
            flexShrink: 0,
          }}
        >
          当前
        </Text>
      ) : null}
    </View>
  );
}

export function Tree__NavigationWorkspaces__venireItem(
  props: NavigationTargetProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const label = props.label ?? "导航项";
  const active = Boolean(props.active);

  return (
    <View
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: active
          ? theme().colors.surfaceContainerHigh
          : theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: active ? theme().colors.primary : theme().colors.outlineVariant,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: active ? "600" : "400",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function Tree__NavigationWorkspaces__entryItem(
  props: NavigationTargetProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const label = props.label ?? "入口项";
  const active = Boolean(props.active);

  return (
    <View
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: active ? theme().colors.primary : theme().colors.outlineVariant,
        flexShrink: 1,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: active ? "600" : "400",
          color: active ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
