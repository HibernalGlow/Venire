/**
 * Three-state filter checkbox (`none` / `include` / `exclude`) reusing
 * `nsh-m3@0.3.3` `<Checkbox>` (never hand-rolling a parallel 2-state checkbox).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/calm/calm_controls.dart` (`CalmTriCheckbox`, `CalmTriState`)
 *
 * State cycle: `none` -> `include` -> `exclude` -> `none`.
 * Visual mapping onto `nsh-m3` `<Checkbox>`:
 * - `none`: `checked={false}`, `indeterminate={false}`, `error={false}`
 * - `include`: `checked={true}`, `indeterminate={false}`, `error={false}`
 * - `exclude`: `checked={false}`, `indeterminate={true}`, `error={true}`
 */

import { Text, View } from "nsh";
import { Checkbox, Icon } from "nsh-m3";
import {
  CHECK,
  CLOSE as REMOVE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "./expressive_theme";

export type VenireTriState = "none" | "include" | "exclude";

/** Advances the tri-state filter in exact Flutter `CalmTriCheckbox._next` order. */
export function nextVenireTriState(current: VenireTriState): VenireTriState {
  switch (current) {
    case "none":
      return "include";
    case "include":
      return "exclude";
    case "exclude":
      return "none";
  }
}

export interface VenireTriCheckboxLabels {
  readonly none?: string;
  readonly include?: string;
  readonly exclude?: string;
}

export const DEFAULT_VENIRE_TRI_STATE_LABELS: Readonly<
  Required<VenireTriCheckboxLabels>
> = {
  none: "忽略",
  include: "包含",
  exclude: "排除",
};

const TRI_STATE_ICONS = {
  include: CHECK,
  exclude: REMOVE,
} as const;

export interface VenireTriCheckboxProps {
  readonly label: string;
  readonly state: VenireTriState;
  readonly onChange: (next: VenireTriState) => void;
  readonly disabled?: boolean;
  readonly compact?: boolean;
  readonly showStateLabel?: boolean;
  readonly labels?: VenireTriCheckboxLabels;
  readonly testID?: string;
}

export function VenireTriCheckbox(props: VenireTriCheckboxProps) {
  const theme = useVenireExpressiveTheme();

  const resolvedStateLabel = () => {
    const table = props.labels;
    switch (props.state) {
      case "include":
        return table?.include ?? DEFAULT_VENIRE_TRI_STATE_LABELS.include;
      case "exclude":
        return table?.exclude ?? DEFAULT_VENIRE_TRI_STATE_LABELS.exclude;
      case "none":
        return table?.none ?? DEFAULT_VENIRE_TRI_STATE_LABELS.none;
    }
  };

  const stateColor = () => {
    const c = theme().colors;
    switch (props.state) {
      case "include":
        return c.primary;
      case "exclude":
        return c.error;
      case "none":
        return c.onSurfaceVariant;
    }
  };

  const handleToggle = () => {
    if (props.disabled) return;
    props.onChange(nextVenireTriState(props.state));
  };

  return (
    <View
      testID={props.testID}
      class="flex-row items-center justify-between"
      accessibilityLabel={`${props.label}（${resolvedStateLabel()}）`}
      accessibilityState={{
        checked: props.state === "include",
        disabled: Boolean(props.disabled),
      }}
      style={{
        paddingHorizontal: props.compact ? 8 : 10,
        paddingVertical: props.compact ? 4 : 6,
        borderRadius: 10,
        backgroundColor: theme().colors.surfaceContainerLowest,
        gap: 8,
        minWidth: 0,
      }}
    >
      <Checkbox
        checked={props.state === "include"}
        indeterminate={props.state === "exclude"}
        error={props.state === "exclude"}
        disabled={Boolean(props.disabled)}
        accessibilityLabel={`${props.label}（${resolvedStateLabel()}）`}
        label={props.label}
        onChange={handleToggle}
        style={{ flex: 1, minWidth: 0 }}
      />

      {props.showStateLabel !== false ? (
        <View class="flex-row items-center" style={{ gap: 4, flexShrink: 0 }}>
          {props.state !== "none" ? (
            <Icon
              source={TRI_STATE_ICONS[props.state]}
              size={13}
              color={stateColor()}
            />
          ) : null}
          <Text
            style={{
              fontSize: props.compact ? 11 : 12,
              color: stateColor(),
              fontWeight: props.state === "none" ? "400" : "600",
            }}
          >
            {resolvedStateLabel()}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
