/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart`.
 *
 * Reusable settings section primitives: jump pill, segmented tile, pane header, group card,
 * section heading, connected pill group, wrap pill item, and segmented switch tile.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree_PtiloSettingSectionJumpPill_build(
  props: { readonly label?: string; readonly active?: boolean; readonly onPress?: () => void } = {},
): JSX.Element {
  return (
    <Button
      variant={props.active ? "filled" : "outlined"}
      size="extraSmall"
      shape="round"
      onPress={() => props.onPress?.()}
    >
      {props.label ?? "分节"}
    </Button>
  );
}

export function Tree_PtiloSegmentedTile_build(
  props: {
    readonly title?: string;
    readonly subtitle?: string;
    readonly trailing?: JSX.Element;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_segmented_tile"}
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: theme().colors.surfaceContainerLow,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <View style={{ flexShrink: 1, rowGap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.title ?? "设置项"}
        </Text>
        {props.subtitle ? (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {props.trailing ?? null}
    </View>
  );
}

export function Tree_PtiloSettingsPaneHeader_build(
  props: { readonly title?: string; readonly subtitle?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View testID="ptilo_settings_pane_header" style={{ rowGap: 3 }}>
      <Text style={{ fontSize: 20, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "设置"}
      </Text>
      {props.subtitle ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          {props.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree_PtiloSettingsGroupCard_build(
  props: { readonly children?: JSX.Element; readonly testID?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_settings_group_card"}
      style={{
        padding: 12,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      {props.children ?? null}
    </View>
  );
}

export function Tree_PtiloSettingsSectionHeading_build(
  props: { readonly title?: string; readonly subtitle?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View style={{ rowGap: 2 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.primary }}>
        {props.title ?? "分组"}
      </Text>
      {props.subtitle ? (
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          {props.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree_PtiloConnectedPillGroup_build(
  props: {
    readonly items?: readonly string[];
    readonly selected?: string;
    readonly onSelect?: (item: string) => void;
  } = {},
): JSX.Element {
  const items = props.items ?? [];

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
      <Each items={items}>
        {(item) => (
          <Button
            variant={props.selected === item ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            onPress={() => props.onSelect?.(item)}
          >
            {item}
          </Button>
        )}
      </Each>
    </View>
  );
}

export function Tree__PtiloWrapPillItemState_build(
  props: { readonly label?: string; readonly selected?: boolean; readonly onPress?: () => void } = {},
): JSX.Element {
  return (
    <Button
      variant={props.selected ? "tonal" : "outlined"}
      size="extraSmall"
      shape="round"
      onPress={() => props.onPress?.()}
    >
      {props.label ?? "选项"}
    </Button>
  );
}

export function Tree_PtiloSegmentedSwitchTile_build(
  props: {
    readonly title?: string;
    readonly subtitle?: string;
    readonly checked?: boolean;
    readonly onChange?: (checked: boolean) => void;
  } = {},
): JSX.Element {
  return (
    <Tree_PtiloSegmentedTile_build
      title={props.title}
      subtitle={props.subtitle}
      trailing={
        <Switch
          checked={Boolean(props.checked)}
          accessibilityLabel={props.title ?? "开关"}
          onChange={(event) => props.onChange?.(event.checked)}
        />
      }
    />
  );
}
