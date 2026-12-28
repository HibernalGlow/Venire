/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_direct_test_widgets.dart`.
 *
 * Direct-connect test widgets: tuner tier chip, checkbox row, and target result card.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

/** Selectable tier chip for direct-connect tuning profiles. */
export function Tree__TunerTierChip_build(
  props: {
    readonly label?: string;
    readonly selected?: boolean;
    readonly onPress?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  return (
    <Button
      testID={props.testID ?? "ptilo_tuner_tier_chip"}
      variant={props.selected ? "filled" : "outlined"}
      size="extraSmall"
      shape="round"
      accessibilityLabel={props.label ?? "档位"}
      onPress={() => props.onPress?.()}
    >
      {props.label ?? "档位"}
    </Button>
  );
}

/** Toggleable checkbox row for selecting direct test options. */
export function Tree__DirectTestCheckboxRow_build(
  props: {
    readonly label?: string;
    readonly subtitle?: string;
    readonly checked?: boolean;
    readonly onChange?: (checked: boolean) => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_direct_test_checkbox_row"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 6,
        columnGap: 10,
      }}
    >
      <View style={{ flexShrink: 1, rowGap: 2 }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.label ?? "检测项"}
        </Text>
        {props.subtitle ? (
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        checked={Boolean(props.checked)}
        accessibilityLabel={props.label ?? "检测项"}
        onChange={(event) => props.onChange?.(event.checked)}
      />
    </View>
  );
}

/** Result card summarizing a single direct-connect target probe outcome. */
export function Tree__DirectTargetResultCardState_build(
  props: {
    readonly label?: string;
    readonly host?: string;
    readonly ok?: boolean;
    readonly latencyMs?: number | null;
    readonly detail?: string;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_direct_target_result_card"}
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor:
          props.ok === false
            ? theme().colors.error
            : props.ok === true
              ? theme().colors.primary
              : theme().colors.outlineVariant,
        rowGap: 4,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.label ?? "目标站点"}
        </Text>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color:
              props.ok === false
                ? theme().colors.error
                : props.ok === true
                  ? theme().colors.primary
                  : theme().colors.onSurfaceVariant,
          }}
        >
          {props.latencyMs != null
            ? `${props.latencyMs} ms`
            : props.ok === true
              ? "可达"
              : props.ok === false
                ? "失败"
                : "待测"}
        </Text>
      </View>
      {props.host ? (
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          {props.host}
        </Text>
      ) : null}
      {props.detail ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.detail}
        </Text>
      ) : null}
    </View>
  );
}
