/**
 * Thin Venire adapter over `nsh-m3` (`0.5.0`) `ButtonGroup`, `ButtonGroupItem`,
 * `Button`, and `Icon`.
 *
 * Horizontal standard connected groups render directly via official `nsh-m3`
 * `<ButtonGroup variant="connected">` + `<ButtonGroupItem>` (inheriting theme
 * `Shapes.curve = "continuous"` and `MotionConfig`).
 * Retains only Venire/Ptilo domain-specific thin adapter features:
 * - `maxVisibleItems` slicing + `⋯` overflow menu popover
 * - `direction="vertical"` fallback (wrapping `nsh-m3` `Button`; `ButtonGroup` has no `axis` prop)
 * - `equalWidth` flex distribution & `collapseLabelsOnOverflow` + `availableWidth`
 * - `outlined` / custom corner overrides / icon-only items (avoiding `ButtonGroupItem` empty-label gap)
 * - `PtiloConnectedPillGroup` preset wrapper
 */

import { signal, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Icon,
  type ButtonSize,
} from "nsh-m3";
import {
  CHECK,
  APPS as CROP_SQUARE,
  APPS as DASHBOARD,
  EXPLORE,
  EXPLORE as HOME,
  MORE_VERT as MORE_HORIZ,
  PERSON,
  SEARCH,
  SETTINGS,
  LAYERS as VIEW_AGENDA,
} from "nsh-m3/icons/rounded";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../expressive/VenireSuperellipse";
import {
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";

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

const M3_SIZE_MAP: Readonly<Record<ConnectedButtonSizeName, ButtonSize>> = {
  xs: "extraSmall",
  s: 36,
  m: "small",
  l: 48,
  xl: "medium",
};

/** `nsh-m3/icons/rounded` URI constants for legacy shorthand glyph strings. */
const LEGACY_GLYPH_SVGS: Readonly<Record<string, string>> = {
  "⌂": HOME,
  "◇": EXPLORE,
  "⌕": SEARCH,
  "☺": PERSON,
  "⚙": SETTINGS,
  "⋯": MORE_HORIZ,
  "✓": CHECK,
  "▤": VIEW_AGENDA,
  "▣": DASHBOARD,
  "□": CROP_SQUARE,
};

function renderIconNode(icon: string | undefined, size: number) {
  if (!icon) return undefined;
  const svg = icon.trimStart().startsWith("<svg")
    ? icon
    : LEGACY_GLYPH_SVGS[icon];
  if (svg) {
    return <Icon source={svg} size={size} />;
  }
  return <Text style={{ fontSize: size, lineHeight: size + 2 }}>{icon}</Text>;
}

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
  readonly collapseLabelsOnOverflow?: boolean;
  readonly availableWidth?: number;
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

function estimateExpandedGroupWidth(
  items: readonly ConnectedButtonItem[],
  hasOverflow: boolean,
  spec: ConnectedButtonSizeSpec,
  spacing: number,
  effectiveHeight: number,
): number {
  const iconPad = Math.max(8, Math.min(14, (effectiveHeight - spec.iconSize) / 2));
  let total = 0;
  for (const item of items) {
    const labelLen = item.label ? item.label.length : 0;
    if (labelLen > 0) {
      total +=
        spec.horizontalPadding * 2 +
        (item.icon ? spec.iconSize + 6 : 0) +
        labelLen * spec.fontSize +
        2;
    } else {
      total += iconPad * 2 + spec.iconSize;
    }
  }
  if (hasOverflow) {
    total += iconPad * 2 + spec.iconSize;
  }
  const slotCount = items.length + (hasOverflow ? 1 : 0);
  if (slotCount > 1) {
    total += (slotCount - 1) * spacing;
  }
  return total;
}

export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  const direction = () => props.direction ?? "horizontal";
  const sizeKey = () => props.size ?? "m";
  const spec = () => CONNECTED_BUTTON_SIZES[sizeKey()];
  const style = () => props.style ?? "tonal";
  const baseDisplay = () => props.displayMode ?? "expanded";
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

  const effectiveDisplay = (): ConnectedButtonDisplayMode => {
    const mode = baseDisplay();
    if (
      props.collapseLabelsOnOverflow === false ||
      direction() !== "horizontal" ||
      mode === "iconOnly" ||
      props.availableWidth === undefined
    ) {
      return mode;
    }
    const vis = visibleItems();
    const canCollapse =
      vis.some((it) => !!it.label) &&
      vis.every((it) => !it.label || !!it.icon);
    if (!canCollapse) return mode;
    const est = estimateExpandedGroupWidth(
      vis,
      hasOverflow(),
      spec(),
      spacing(),
      props.height ?? spec().height,
    );
    return est > props.availableWidth ? "iconOnly" : mode;
  };

  const renderOverflowMenu = () =>
    overflowOpen() && hasOverflow() ? (
      <View
        testID="connected-overflow-menu"
        accessibilityLabel="更多操作菜单"
        style={{
          alignSelf: direction() === "horizontal" ? "flex-end" : "stretch",
          minWidth: 120,
          maxWidth: "100%",
          rowGap: 4,
          paddingHorizontal: 12,
          paddingVertical: 8,
          backgroundColor: palette().surfaceHighest,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: palette().outlineHairline,
        }}
      >
        {hiddenItems().map((item) => (
          <Text
            style={{
              fontSize: spec().fontSize,
              color: palette().onSurface,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {item.overflowLabel ?? item.tooltip ?? item.label ?? item.id}
          </Text>
        ))}
      </View>
    ) : null;

  // Vertical fallback: `nsh-m3@0.3.3` ButtonGroup has no `axis` prop.
  // Wrap `nsh-m3` <Button> items in a column container with resolved radii.
  if (direction() === "vertical") {
    const m3Variant =
      style() === "filled" ? "filled" : style() === "outlined" ? "outlined" : "tonal";
    return (
      <VenireSuperellipseSurface
        testID={props.testID ?? "connected-button-group"}
        radius={outerCorner() >= 999 ? VENIRE_SHAPE_TOKENS.extraLarge : outerCorner()}
        style={{
          flexDirection: "column",
          alignItems: "stretch",
          rowGap: spacing(),
        }}
      >
        {visibleItems().map((item, index) => {
          const enabled = item.enabled !== false;
          const corners =
            item.cornersOverride ??
            resolveConnectedButtonCorners({
              position: resolveConnectedButtonPosition(index, renderedCount()),
              direction: "vertical",
              outerCorner: outerCorner(),
              innerCorner: innerCorner(),
              selectedCorner: selectedCorner(),
              pressedInnerCorner: pressedInnerCorner(),
              pressedOuterCorner: pressedOuterCorner(),
              selected: !!item.selected,
              pressed: false,
            });
          const leadingGlyph =
            props.showSelectedCheckmark && item.selected && !item.icon ? "✓" : item.icon;
          const a11yBase = item.tooltip ?? item.label ?? item.id;
          const a11yLabel = `${a11yBase}${item.selected ? "，已选中" : ""}${!enabled ? "，已禁用" : ""}`;
          return (
            <Button
              testID={`connected-segment-${item.id}`}
              variant={item.selected ? "tonal" : m3Variant}
              size={props.height ?? M3_SIZE_MAP[sizeKey()]}
              disabled={!enabled}
              label={item.label}
              accessibilityLabel={a11yLabel}
              leadingIcon={renderIconNode(leadingGlyph, spec().iconSize)}
              onPress={() => {
                if (enabled) {
                  item.onPress?.();
                  props.onSelect?.(item.id);
                }
              }}
              style={{
                borderTopLeftRadius: corners.topLeft,
                borderTopRightRadius: corners.topRight,
                borderBottomLeftRadius: corners.bottomLeft,
                borderBottomRightRadius: corners.bottomRight,
              }}
            />
          );
        })}
        {hasOverflow() ? (() => {
          const overflowCorners = resolveConnectedButtonCorners({
            position: resolveConnectedButtonPosition(visibleItems().length, renderedCount()),
            direction: "vertical",
            outerCorner: outerCorner(),
            innerCorner: innerCorner(),
            selectedCorner: selectedCorner(),
            pressedInnerCorner: pressedInnerCorner(),
            pressedOuterCorner: pressedOuterCorner(),
            selected: overflowOpen(),
            pressed: false,
          });
          const overflowLabel = props.overflowTooltip ?? "更多";
          return (
            <Button
              testID="connected-segment-__overflow__"
              variant={overflowOpen() ? "tonal" : m3Variant}
              size={props.height ?? M3_SIZE_MAP[sizeKey()]}
              label={overflowLabel}
              accessibilityLabel={`${overflowLabel}，${overflowOpen() ? "已展开" : "已收起"}`}
              leadingIcon={renderIconNode("⋯", spec().iconSize)}
              onPress={() => overflowOpen.set(!overflowOpen())}
              style={{
                borderTopLeftRadius: overflowCorners.topLeft,
                borderTopRightRadius: overflowCorners.topRight,
                borderBottomLeftRadius: overflowCorners.bottomLeft,
                borderBottomRightRadius: overflowCorners.bottomRight,
              }}
            />
          );
        })() : null}
        {renderOverflowMenu()}
      </VenireSuperellipseSurface>
    );
  }

  // Horizontal connected group using official `nsh-m3 0.5.0` `<ButtonGroup variant="connected">`.
  // Standard labeled items delegate directly to `<ButtonGroupItem>`; icon-only, outlined, or
  // explicit corner-override items fall back cleanly to `VenireSuperellipseConnectedItem`.
  const totalCount = () => visibleItems().length + (hasOverflow() ? 1 : 0);
  const itemHeight = () => props.height ?? spec().height;
  const resolvedOuter = () =>
    outerCorner() >= 999 ? itemHeight() * 0.5 : outerCorner();
  const resolvedSelected = () =>
    selectedCorner() >= 999 ? itemHeight() * 0.5 : selectedCorner();
  const hasCustomCorners = () =>
    props.outerCorner !== undefined ||
    props.innerCorner !== undefined ||
    props.selectedCorner !== undefined ||
    props.pressedInnerCorner !== undefined ||
    props.pressedOuterCorner !== undefined;

  return (
    <View style={{ rowGap: 6, minWidth: 0 }}>
      <ButtonGroup
        testID={props.testID ?? "connected-button-group"}
        variant="connected"
        size={props.height ?? M3_SIZE_MAP[sizeKey()]}
        spacing={spacing()}
        style={{ minWidth: 0 }}
      >
        <>
          {visibleItems().map((item, idx) => {
            const enabled = item.enabled !== false;
            const leadingGlyph =
              props.showSelectedCheckmark && item.selected && !item.icon ? "✓" : item.icon;
            const mode = effectiveDisplay();
            const showLabel =
              mode === "expanded" ||
              (mode === "selectedLabel" && !!item.selected) ||
              (mode !== "iconOnly" && !leadingGlyph);
            const effectiveLabel = showLabel && item.label ? item.label : "";
            const a11yBase = item.tooltip ?? item.label ?? item.id;
            const a11yLabel = `${a11yBase}${item.selected ? "，已选中" : ""}${!enabled ? "，已禁用" : ""}`;
            const handleItemPress = () => {
              if (enabled) {
                item.onPress?.();
                props.onSelect?.(item.id);
              }
            };
            const useOfficialItem =
              !hasCustomCorners() &&
              style() !== "outlined" &&
              !item.cornersOverride &&
              effectiveLabel.length > 0;
            if (useOfficialItem) {
              return (
                <ButtonGroupItem
                  testID={`connected-segment-${item.id}`}
                  label={effectiveLabel}
                  accessibilityLabel={a11yLabel}
                  leadingIcon={renderIconNode(leadingGlyph, spec().iconSize)}
                  selected={!!item.selected}
                  disabled={!enabled}
                  style={props.equalWidth ? { flex: 1, minWidth: 0 } : undefined}
                  onPress={handleItemPress}
                />
              );
            }
            return (
              <VenireSuperellipseConnectedItem
                index={idx}
                count={totalCount()}
                size={itemHeight()}
                outerRadius={resolvedOuter()}
                innerRadius={innerCorner()}
                selectedRadius={resolvedSelected()}
                testID={`connected-segment-${item.id}`}
                label={effectiveLabel}
                accessibilityLabel={a11yLabel}
                leadingIcon={renderIconNode(leadingGlyph, spec().iconSize)}
                selected={!!item.selected}
                disabled={!enabled}
                style={props.equalWidth ? { flex: 1, minWidth: 0 } : undefined}
                onPress={handleItemPress}
              />
            );
          })}
          {hasOverflow() ? (
            <VenireSuperellipseConnectedItem
              index={visibleItems().length}
              count={totalCount()}
              size={itemHeight()}
              outerRadius={resolvedOuter()}
              innerRadius={innerCorner()}
              selectedRadius={resolvedSelected()}
              testID="connected-segment-__overflow__"
              label=""
              leadingIcon={renderIconNode("⋯", spec().iconSize)}
              accessibilityLabel={`${props.overflowTooltip ?? "更多"}，${overflowOpen() ? "已展开" : "已收起"}`}
              style={{ width: itemHeight(), paddingHorizontal: 0 }}
              onPress={() => overflowOpen.set(!overflowOpen())}
            />
          ) : null}
        </>
      </ButtonGroup>
      {renderOverflowMenu()}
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
  readonly displayMode?: ConnectedButtonDisplayMode;
  readonly availableWidth?: number;
  readonly size?: ConnectedButtonSizeName;
  readonly isDark?: () => boolean;
  readonly testID?: string;
}

/**
 * Thin Ptilo wrapper delegating unconditionally to `ConnectedButtonGroup`
 * (`nsh-m3` `ButtonGroup variant="connected"`).
 */
export function PtiloConnectedPillGroup<T extends string = string>(
  props: PtiloConnectedPillGroupProps<T>,
) {
  const expand = props.expand ?? true;
  return (
    <ConnectedButtonGroup
      testID={props.testID ?? "ptilo-connected-pill-group"}
      size={props.size ?? "s"}
      equalWidth={expand}
      displayMode={props.displayMode}
      availableWidth={props.availableWidth}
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
