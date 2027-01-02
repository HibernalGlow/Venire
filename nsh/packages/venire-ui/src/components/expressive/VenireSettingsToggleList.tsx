/**
 * M3E Segmented Settings Toggle List built on `nsh-m3 0.5.0`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/expressive_settings_list.dart` (`VenireSettingsToggleList`)
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_segmented_list.dart`
 *
 * Composes `nsh-m3 0.5.0` `<List variant="segmented">` + `<ListItem role="switch" ...>`
 * + `<Switch interactive={false} />` so each row owns press, focus, and accessibility
 * once while the indicator still animates in place. Keyed `<Each>` prevents `ListItem`
 * mount-time index drift across toggles.
 *
 * Pure neighbor-press corner helpers (`resolveSegmentedListCorners`) stay exported for
 * Venire-specific tests and parity layers per upstream issue #15.
 */

import { type JSX } from "nsh";
import { List, ListItem, Switch } from "nsh-m3";

export type SegmentedListPosition = "single" | "first" | "middle" | "last";

export function resolveSegmentedListPosition(index: number, count: number): SegmentedListPosition {
  if (count <= 1) return "single";
  if (index <= 0) return "first";
  if (index >= count - 1) return "last";
  return "middle";
}

export interface SegmentedListCorners {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomLeft: number;
  readonly bottomRight: number;
}

/**
 * Exact port of Flutter `_VenireSettingsToggleListState._borderRadiusFor`:
 * - Resting: outer=16, inner=4.
 * - Pressed or selected row: all 4 corners = outer (16).
 * - Immediate neighbor above (`index === pressedIndex - 1`): bottom corners = neighborRadius (12).
 * - Immediate neighbor below (`index === pressedIndex + 1`): top corners = neighborRadius (12).
 */
export function resolveSegmentedListCorners(options: {
  readonly index: number;
  readonly count: number;
  readonly pressedIndex?: number | null;
  readonly selectedIndex?: number | null;
  readonly outerRadius?: number;
  readonly innerRadius?: number;
  readonly neighborRadius?: number;
}): SegmentedListCorners {
  const outer = options.outerRadius ?? 16;
  const inner = options.innerRadius ?? 4;
  const neighbor = options.neighborRadius ?? 12;
  const pos = resolveSegmentedListPosition(options.index, options.count);

  const resting: SegmentedListCorners =
    pos === "single"
      ? { topLeft: outer, topRight: outer, bottomLeft: outer, bottomRight: outer }
      : pos === "first"
        ? { topLeft: outer, topRight: outer, bottomLeft: inner, bottomRight: inner }
        : pos === "last"
          ? { topLeft: inner, topRight: inner, bottomLeft: outer, bottomRight: outer }
          : { topLeft: inner, topRight: inner, bottomLeft: inner, bottomRight: inner };

  if (options.selectedIndex === options.index || options.pressedIndex === options.index) {
    return { topLeft: outer, topRight: outer, bottomLeft: outer, bottomRight: outer };
  }
  if (options.pressedIndex !== null && options.pressedIndex !== undefined) {
    if (options.index === options.pressedIndex - 1) {
      return { ...resting, bottomLeft: neighbor, bottomRight: neighbor };
    }
    if (options.index === options.pressedIndex + 1) {
      return { ...resting, topLeft: neighbor, topRight: neighbor };
    }
  }
  return resting;
}

export interface VenireSettingToggleItem {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly leading?: JSX.Element;
  readonly value: boolean;
  readonly enabled?: boolean;
  readonly onChange: (next: boolean) => void;
}

export interface VenireSettingsToggleListProps {
  readonly items: readonly VenireSettingToggleItem[];
  readonly outerRadius?: number;
  readonly innerRadius?: number;
  readonly neighborRadius?: number;
  readonly gap?: number;
  readonly testID?: string;
}

export function VenireSettingsToggleList(props: VenireSettingsToggleListProps) {
  return (
    <List
      testID={props.testID ?? "venire-settings-toggle-list"}
      variant="segmented"
      accessibilityLabel="设置开关列表"
    >
      <Each of={props.items} key={(item) => item.id}>
        {(item) => {
          const enabled = () => item().enabled !== false;
          return (
            <ListItem
              testID={`toggle-row-${item().id}`}
              headline={item().title}
              supportingText={item().description ?? null}
              leading={item().leading}
              role="switch"
              accessibilityState={{ checked: item().value, disabled: !enabled() }}
              disabled={!enabled()}
              onPress={() => {
                const current = item();
                if (current.enabled !== false) current.onChange(!current.value);
              }}
              trailing={
                <Switch
                  checked={item().value}
                  disabled={!enabled()}
                  interactive={false}
                />
              }
            />
          );
        }}
      </Each>
    </List>
  );
}
