/**
 * Press-coordinated M3E Segmented Settings Toggle List.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/expressive_settings_list.dart` (`VenireSettingsToggleList`)
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_segmented_list.dart`
 *
 * Why this adapter exists beyond `nsh-m3@0.3.3` `<List variant="segmented">`:
 * - `nsh-m3` `ListItem` supports resting outer=16 / inner=4 and selected=16 morphing,
 *   but does NOT coordinate pressed-row + immediate-neighbor (`pressed-1` / `pressed+1`)
 *   corner radii (`12dp`) when pressing a toggle row.
 * - Reuses `nsh-m3` `<Switch>` for the trailing toggle and `nsh/base` `Button` for row semantics.
 */

import { signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Switch } from "nsh-m3";
import { configureVenireLayoutSpring, useVenireMotion } from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";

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
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const pressedIndex = signal<number | null>(null);

  const setPressed = (idx: number | null) => {
    if (pressedIndex() === idx) return;
    configureVenireLayoutSpring("listItem", motion().tier, motion().systemReducedMotion);
    pressedIndex.set(idx);
  };

  const outerRadius = () => props.outerRadius ?? theme().tokens.listGroupOuterRadius;
  const innerRadius = () => props.innerRadius ?? theme().tokens.listGroupInnerRadius;
  const neighborRadius = () => props.neighborRadius ?? 12;
  const rowGap = () => props.gap ?? theme().tokens.listGroupGap;

  return (
    <View
      testID={props.testID ?? "venire-settings-toggle-list"}
      accessibilityLabel="设置开关列表"
      style={{ flexDirection: "column", width: "100%", minWidth: 0, rowGap: rowGap() }}
    >
      {props.items.map((item, index) => {
        const enabled = item.enabled !== false;
        const corners = () =>
          resolveSegmentedListCorners({
            index,
            count: props.items.length,
            pressedIndex: pressedIndex(),
            outerRadius: outerRadius(),
            innerRadius: innerRadius(),
            neighborRadius: neighborRadius(),
          });
        const bg = () => {
          const t = theme();
          const c = t.colors;
          if (t.capabilities.usesTintedRooms) {
            if (pressedIndex() === index && enabled) return c.surfaceContainerHighest;
            return t.isDark ? c.surfaceContainerHigh : c.surfaceContainer;
          }
          if (pressedIndex() === index && enabled) return c.surfaceContainerHigh;
          return c.surfaceContainerLow;
        };

        return (
          <View
            testID={`toggle-row-card-${item.id}`}
            style={{
              borderTopLeftRadius: corners().topLeft,
              borderTopRightRadius: corners().topRight,
              borderBottomLeftRadius: corners().bottomLeft,
              borderBottomRightRadius: corners().bottomRight,
              backgroundColor: bg(),
              overflow: "hidden",
              opacity: enabled ? 1 : 0.56,
            }}
          >
            <Button
              testID={`toggle-row-${item.id}`}
              accessibilityLabel={item.description ? `${item.title}，${item.description}` : item.title}
              accessibilityState={{ checked: item.value, disabled: !enabled }}
              disabled={!enabled}
              onPressDown={() => {
                if (enabled) setPressed(index);
              }}
              onPressUp={() => setPressed(null)}
              onPress={() => {
                setPressed(null);
                if (enabled) item.onChange(!item.value);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                width: "100%",
                minHeight: 56,
                paddingHorizontal: 16,
                paddingVertical: 10,
                columnGap: 14,
              }}
            >
              {item.leading ? <View style={{ flexShrink: 0 }}>{item.leading}</View> : null}
              <View style={{ flex: 1, minWidth: 0, flexDirection: "column", rowGap: 2 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: theme().colors.onSurface,
                    flexShrink: 1,
                  }}
                >
                  {item.title}
                </Text>
                {item.description ? (
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme().colors.onSurfaceVariant,
                      flexShrink: 1,
                    }}
                  >
                    {item.description}
                  </Text>
                ) : null}
              </View>
              <View style={{ flexShrink: 0 }}>
                <Switch
                  checked={item.value}
                  disabled={!enabled}
                  accessibilityLabel={item.title}
                  accessibilityState={{ checked: item.value, disabled: !enabled }}
                  onChange={(e) => {
                    if (enabled) item.onChange(e.checked);
                  }}
                />
              </View>
            </Button>
          </View>
        );
      })}
    </View>
  );
}
