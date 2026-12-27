/**
 * Material 3 Expressive Connected Button Group — 1:1 port of
 * `flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart`
 * and `venire_connected_button_models.dart`, plus `PtiloConnectedPillGroup` from
 * `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart:495-566`.
 *
 * Automatically derives `single / leading / middle / trailing` topology and
 * resolves four independent corner radii (pressed > selected/hovered > rest).
 * Independent adapter: does not modify shared barrels or generated files.
 */

import { signal, Text, View } from "nsh";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";

export type ConnectedButtonPosition = "single" | "leading" | "middle" | "trailing";
export type ConnectedButtonDirection = "horizontal" | "vertical";
export type ConnectedButtonSizeName = "xs" | "s" | "m" | "l" | "xl";
export type ConnectedButtonStyleName = "filled" | "tonal" | "outlined";
export type ConnectedButtonDisplayMode = "expanded" | "iconOnly" | "selectedLabel";

export interface ConnectedButtonSizeSpec {
  readonly height: number;
  readonly horizontalPadding: number;
  readonly iconSize: number;
  readonly fontSize: number;
  readonly innerCorner: number;
  readonly pressedCorner: number;
}

export const CONNECTED_BUTTON_SIZES: Readonly<
  Record<ConnectedButtonSizeName, ConnectedButtonSizeSpec>
> = {
  xs: { height: 32, horizontalPadding: 10, iconSize: 15, fontSize: 12, innerCorner: 6, pressedCorner: 4 },
  s: { height: 36, horizontalPadding: 12, iconSize: 16, fontSize: 13, innerCorner: 8, pressedCorner: 4 },
  m: { height: 40, horizontalPadding: 16, iconSize: 18, fontSize: 14, innerCorner: 8, pressedCorner: 4 },
  l: { height: 48, horizontalPadding: 20, iconSize: 20, fontSize: 15, innerCorner: 10, pressedCorner: 6 },
  xl: { height: 56, horizontalPadding: 24, iconSize: 22, fontSize: 16, innerCorner: 12, pressedCorner: 6 },
};

export interface ConnectedButtonCorners {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomLeft: number;
  readonly bottomRight: number;
}

export function resolveConnectedButtonPosition(
  index: number,
  count: number,
): ConnectedButtonPosition {
  if (count <= 1) return "single";
  if (index <= 0) return "leading";
  if (index >= count - 1) return "trailing";
  return "middle";
}

function cornersForPosition(
  position: ConnectedButtonPosition,
  direction: ConnectedButtonDirection,
  outer: number,
  inner: number,
): ConnectedButtonCorners {
  if (position === "single") {
    return { topLeft: outer, topRight: outer, bottomLeft: outer, bottomRight: outer };
  }
  if (direction === "horizontal") {
    return position === "leading"
      ? { topLeft: outer, topRight: inner, bottomLeft: outer, bottomRight: inner }
      : position === "trailing"
        ? { topLeft: inner, topRight: outer, bottomLeft: inner, bottomRight: outer }
        : { topLeft: inner, topRight: inner, bottomLeft: inner, bottomRight: inner };
  }
  return position === "leading"
    ? { topLeft: outer, topRight: outer, bottomLeft: inner, bottomRight: inner }
    : position === "trailing"
      ? { topLeft: inner, topRight: inner, bottomLeft: outer, bottomRight: outer }
      : { topLeft: inner, topRight: inner, bottomLeft: inner, bottomRight: inner };
}

export function resolveConnectedButtonCorners(options: {
  readonly position: ConnectedButtonPosition;
  readonly direction: ConnectedButtonDirection;
  readonly outerCorner: number;
  readonly innerCorner: number;
  readonly selectedCorner: number;
  readonly pressedInnerCorner: number;
  readonly pressedOuterCorner: number;
  readonly selected: boolean;
  readonly pressed: boolean;
  readonly hovered?: boolean;
}): ConnectedButtonCorners {
  const { position, direction, outerCorner, innerCorner, selectedCorner, selected, pressed } = options;
  if (pressed) {
    return cornersForPosition(
      position,
      direction,
      options.pressedOuterCorner,
      options.pressedInnerCorner,
    );
  }
  if (selected || options.hovered) {
    return {
      topLeft: selectedCorner,
      topRight: selectedCorner,
      bottomLeft: selectedCorner,
      bottomRight: selectedCorner,
    };
  }
  return cornersForPosition(position, direction, outerCorner, innerCorner);
}

export interface ConnectedButtonItem {
  readonly id: string;
  readonly label?: string;
  readonly icon?: string;
  readonly tooltip?: string;
  readonly overflowLabel?: string;
  readonly selected?: boolean;
  readonly enabled?: boolean;
  readonly onPress?: () => void;
  readonly cornersOverride?: ConnectedButtonCorners;
}

export interface ConnectedButtonGroupProps {
  readonly items: readonly ConnectedButtonItem[];
  readonly direction?: ConnectedButtonDirection;
  readonly size?: ConnectedButtonSizeName;
  readonly style?: ConnectedButtonStyleName;
  readonly displayMode?: ConnectedButtonDisplayMode;
  readonly equalWidth?: boolean;
  readonly spacing?: number;
  readonly height?: number;
  readonly outerCorner?: number;
  readonly innerCorner?: number;
  readonly selectedCorner?: number;
  readonly pressedInnerCorner?: number;
  readonly pressedOuterCorner?: number;
  readonly showSelectedCheckmark?: boolean;
  readonly maxVisibleItems?: number;
  readonly overflowTooltip?: string;
  readonly isDark?: () => boolean;
  readonly onSelect?: (id: string) => void;
  readonly testID?: string;
}

export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  const direction = () => props.direction ?? "horizontal";
  const sizeKey = () => props.size ?? "m";
  const spec = () => CONNECTED_BUTTON_SIZES[sizeKey()];
  const style = () => props.style ?? "tonal";
  const display = () => props.displayMode ?? "expanded";
  const spacing = () => props.spacing ?? 2;
  const outerCorner = () => props.outerCorner ?? 999;
  const innerCorner = () => props.innerCorner ?? spec().innerCorner;
  const selectedCorner = () => props.selectedCorner ?? 999;
  const pressedInnerCorner = () => props.pressedInnerCorner ?? spec().pressedCorner;
  const pressedOuterCorner = () => props.pressedOuterCorner ?? 12;
  const isDark = () => (props.isDark ? props.isDark() : false);
  const palette = () =>
    isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const overflowOpen = signal(false);

  const maxVisible = () => props.maxVisibleItems ?? props.items.length;
  const visibleItems = () => props.items.slice(0, maxVisible());
  const hiddenItems = () => props.items.slice(maxVisible());
  const hasOverflow = () => hiddenItems().length > 0;
  const renderedCount = () => visibleItems().length + (hasOverflow() ? 1 : 0);

  const colorsFor = (item: ConnectedButtonItem) => {
    const p = palette();
    const selected = !!item.selected;
    const enabled = item.enabled !== false;
    if (!enabled) {
      return {
        bg: isDark() ? "rgba(226,227,216,0.08)" : "rgba(25,29,22,0.08)",
        fg: isDark() ? "rgba(226,227,216,0.38)" : "rgba(25,29,22,0.38)",
        border: "transparent",
      };
    }
    if (style() === "filled") {
      return selected
        ? { bg: p.primary, fg: p.onPrimary, border: "transparent" }
        : { bg: p.surfaceHigh, fg: p.onSurfaceVariant, border: "transparent" };
    }
    if (style() === "outlined") {
      return selected
        ? {
            bg: p.secondaryContainer,
            fg: p.onSecondaryContainer,
            border: isDark() ? "rgba(142,146,133,0.45)" : "rgba(116,120,109,0.45)",
          }
        : { bg: "transparent", fg: p.onSurfaceVariant, border: p.outlineHairline };
    }
    return selected
      ? { bg: p.secondaryContainer, fg: p.onSecondaryContainer, border: "transparent" }
      : { bg: p.surfaceHigh, fg: p.onSurfaceVariant, border: "transparent" };
  };

  const cornersForItem = (item: ConnectedButtonItem, index: number) => {
    if (item.cornersOverride) return item.cornersOverride;
    return resolveConnectedButtonCorners({
      position: resolveConnectedButtonPosition(index, renderedCount()),
      direction: direction(),
      outerCorner: outerCorner(),
      innerCorner: innerCorner(),
      selectedCorner: selectedCorner(),
      pressedInnerCorner: pressedInnerCorner(),
      pressedOuterCorner: pressedOuterCorner(),
      selected: !!item.selected,
      pressed: false,
    });
  };

  const renderSegment = (item: ConnectedButtonItem, index: number) => {
    const enabled = item.enabled !== false;
    const c = colorsFor(item);
    const corners = cornersForItem(item, index);
    const effectiveHeight = props.height ?? spec().height;
    const leadingIcon =
      props.showSelectedCheckmark && item.selected && !item.icon
        ? "✓"
        : item.icon;
    const showLabel =
      display() === "expanded" ||
      (display() === "selectedLabel" && !!item.selected) ||
      (display() !== "iconOnly" && !leadingIcon);
    const effectiveShowLabel = showLabel && !!item.label;
    const isIconOnly = !effectiveShowLabel && !!leadingIcon;
    const rawIconPad = (effectiveHeight - spec().iconSize) / 2;
    const horizontalPadding = isIconOnly
      ? Math.max(8, Math.min(14, rawIconPad))
      : spec().horizontalPadding;
    return (
      <View
        role="button"
        disabled={!enabled}
        testID={`connected-segment-${item.id}`}
        onPress={() => {
          if (enabled) {
            item.onPress?.();
            props.onSelect?.(item.id);
          }
        }}
        style={{
          height: effectiveHeight,
          minWidth: props.equalWidth && direction() === "horizontal" ? 56 : undefined,
          flex: props.equalWidth && direction() === "horizontal" ? 1 : undefined,
          paddingHorizontal: horizontalPadding,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          columnGap: 6,
          backgroundColor: c.bg,
          borderWidth: c.border === "transparent" ? 0 : 1,
          borderColor: c.border,
          borderTopLeftRadius: corners.topLeft,
          borderTopRightRadius: corners.topRight,
          borderBottomLeftRadius: corners.bottomLeft,
          borderBottomRightRadius: corners.bottomRight,
          cursor: enabled ? "pointer" : "default",
        }}
      >
        {leadingIcon ? (
          <Text
            style={{ fontSize: spec().iconSize, color: c.fg, lineHeight: spec().iconSize + 2 }}
          >
            {leadingIcon}
          </Text>
        ) : null}
        {effectiveShowLabel && item.label ? (
          <Text
            style={{
              fontSize: spec().fontSize,
              fontWeight: item.selected ? "700" : "600",
              color: c.fg,
            }}
          >
            {item.label}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <View
      testID={props.testID ?? "connected-button-group"}
      style={{
        flexDirection: direction() === "horizontal" ? "row" : "column",
        alignItems: direction() === "horizontal" ? "center" : "stretch",
        columnGap: direction() === "horizontal" ? spacing() : 0,
        rowGap: direction() === "vertical" ? spacing() : 0,
      }}
    >
      {visibleItems().map((item, index) => renderSegment(item, index))}
      {hasOverflow()
        ? renderSegment(
            {
              id: "__overflow__",
              icon: "⋯",
              label: display() === "expanded" ? "更多" : undefined,
              tooltip: props.overflowTooltip ?? "更多",
              onPress: () => overflowOpen.set(!overflowOpen()),
            },
            visibleItems().length,
          )
        : null}
      {overflowOpen() && hasOverflow() ? (
        <View
          testID="connected-overflow-menu"
          style={{
            paddingHorizontal: 12,
            paddingVertical: 8,
            backgroundColor: palette().surfaceHighest,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: palette().outlineHairline,
          }}
        >
          {hiddenItems().map((item) => (
            <Text style={{ fontSize: spec().fontSize, color: palette().onSurface }}>
              {item.overflowLabel ?? item.tooltip ?? item.label ?? item.id}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloConnectedPillOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: string;
  readonly enabled?: boolean;
}

export interface PtiloConnectedPillGroupProps<T extends string = string> {
  readonly options: readonly PtiloConnectedPillOption<T>[];
  readonly selectedValue: T;
  readonly onSelected: (value: T) => void;
  readonly expand?: boolean;
  readonly size?: ConnectedButtonSizeName;
  readonly isDark?: () => boolean;
  readonly testID?: string;
}

/**
 * 1:1 NSH port of `PtiloConnectedPillGroup`
 * (`vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart:495-566`).
 */
export function PtiloConnectedPillGroup<T extends string = string>(
  props: PtiloConnectedPillGroupProps<T>,
) {
  const expand = props.expand ?? true;
  const isDark = () => (props.isDark ? props.isDark() : false);
  const palette = () =>
    isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;

  if (expand) {
    return (
      <ConnectedButtonGroup
        testID={props.testID ?? "ptilo-connected-pill-group"}
        size={props.size ?? "s"}
        equalWidth
        isDark={props.isDark}
        items={props.options.map((opt) => ({
          id: opt.value,
          label: opt.label,
          icon: opt.icon,
          selected: opt.value === props.selectedValue,
          enabled: opt.enabled,
          onPress: () => props.onSelected(opt.value),
        }))}
      />
    );
  }

  return (
    <View
      testID={props.testID ?? "ptilo-connected-pill-group"}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        columnGap: 6,
        rowGap: 6,
      }}
    >
      {props.options.map((opt, index) => {
        const selected = opt.value === props.selectedValue;
        const enabled = opt.enabled !== false;
        const count = props.options.length;
        const corners = resolveConnectedButtonCorners({
          position: resolveConnectedButtonPosition(index, count),
          direction: "horizontal",
          outerCorner: 20,
          innerCorner: 8,
          selectedCorner: 999,
          pressedInnerCorner: 10,
          pressedOuterCorner: 10,
          selected,
          pressed: false,
        });
        const p = palette();
        const bg = !enabled
          ? isDark()
            ? "rgba(226,227,216,0.08)"
            : "rgba(25,29,22,0.08)"
          : selected
            ? p.secondaryContainer
            : p.surfaceHigh;
        const fg = !enabled
          ? isDark()
            ? "rgba(226,227,216,0.38)"
            : "rgba(25,29,22,0.38)"
          : selected
            ? p.onSecondaryContainer
            : p.onSurfaceVariant;
        return (
          <View
            role="button"
            disabled={!enabled}
            testID={`ptilo-pill-${opt.value}`}
            onPress={() => {
              if (enabled) props.onSelected(opt.value);
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              columnGap: 5,
              backgroundColor: bg,
              borderTopLeftRadius: corners.topLeft,
              borderTopRightRadius: corners.topRight,
              borderBottomLeftRadius: corners.bottomLeft,
              borderBottomRightRadius: corners.bottomRight,
              cursor: enabled ? "pointer" : "default",
            }}
          >
            {opt.icon ? (
              <Text style={{ fontSize: 15, color: fg }}>{opt.icon}</Text>
            ) : null}
            <Text
              style={{
                fontSize: 12,
                fontWeight: selected ? "800" : "600",
                color: fg,
              }}
            >
              {opt.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
