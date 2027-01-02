/**
 * Continuous-curvature Superellipse button and connected-group adapters for Venire NSH.
 *
 * Uses NSH 0.12 native `borderCurve: "continuous"` and `nsh-m3 0.5.0` `Shapes.curve`
 * (zero `<Canvas>` draw overhead) while keeping per-item connected corner geometry
 * aligned with Flutter `RoundedSuperellipseBorder` + `ConnectedButtonGroup`.
 */

import { Text, View, type JSX } from "nsh";
import { ButtonGroup, ButtonGroupItem, type ButtonGroupProps } from "nsh-m3";
import {
  VENIRE_DEFAULT_CORNER_SMOOTHING,
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
  normalizeSuperellipseCorners,
  type VenireCornerInput,
  type VenireSuperellipseCorners,
} from "./VenireSuperellipse";
import { useVenireExpressiveTheme } from "./expressive_theme";

export interface SuperellipseConnectedCornerOptions {
  readonly outerRadius?: number;
  readonly innerRadius?: number;
  readonly selected?: boolean;
  readonly selectedRadius?: number;
  readonly vertical?: boolean;
}

/**
 * Computes continuous-curvature corner radii for an item inside a connected group.
 * - Single item (`count <= 1`): uses `outerRadius` on all 4 corners.
 * - Selected item: morphs to uniform `selectedRadius` (`large` / 16dp by default).
 * - Multi-item unselected: uses `outerRadius` on exposed ends and `innerRadius` on shared seams.
 */
export function superellipseConnectedCorners(
  index: number,
  count: number,
  opts: SuperellipseConnectedCornerOptions = {},
): VenireSuperellipseCorners {
  const outer = opts.outerRadius ?? VENIRE_SHAPE_TOKENS.extraLarge;
  const inner = opts.innerRadius ?? 6;
  const selectedR = opts.selectedRadius ?? VENIRE_SHAPE_TOKENS.large;

  if (count <= 1) {
    const r = opts.selected ? selectedR : outer;
    return { topLeft: r, topRight: r, bottomRight: r, bottomLeft: r };
  }
  if (opts.selected) {
    return {
      topLeft: selectedR,
      topRight: selectedR,
      bottomRight: selectedR,
      bottomLeft: selectedR,
    };
  }

  const isFirst = index <= 0;
  const isLast = index >= count - 1;
  if (opts.vertical) {
    return {
      topLeft: isFirst ? outer : inner,
      topRight: isFirst ? outer : inner,
      bottomRight: isLast ? outer : inner,
      bottomLeft: isLast ? outer : inner,
    };
  }
  return {
    topLeft: isFirst ? outer : inner,
    bottomLeft: isFirst ? outer : inner,
    topRight: isLast ? outer : inner,
    bottomRight: isLast ? outer : inner,
  };
}

export interface VenireSuperellipseButtonProps {
  readonly radius?: VenireCornerInput;
  readonly smoothing?: number;
  readonly fillColor?: string;
  readonly borderColor?: string;
  readonly borderWidth?: number;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly onPress?: (event: import("nsh").PressEvent) => void;
  readonly onContextMenu?: (event: import("nsh").ContextMenuEvent) => void;
  readonly onLongPress?: (event: import("nsh").PressEvent) => void;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly class?: string;
  readonly style?: Record<string, any>;
  readonly children?: JSX.Element;
}

/**
 * Interactive button surface with native continuous-curvature superellipse corners.
 */
export function VenireSuperellipseButton(props: VenireSuperellipseButtonProps) {
  const theme = useVenireExpressiveTheme();
  const radius = () =>
    props.radius ?? (props.selected ? VENIRE_SHAPE_TOKENS.large : VENIRE_SHAPE_TOKENS.extraLarge);
  const corners = () => normalizeSuperellipseCorners(radius());
  const fill = () =>
    props.fillColor ??
    (props.selected ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh);
  const strokeW = () => Math.max(0, props.borderWidth ?? 0);
  const hasStroke = () => strokeW() > 0 && Boolean(props.borderColor);
  const curve = () =>
    (props.smoothing ?? VENIRE_DEFAULT_CORNER_SMOOTHING) > 0 ? "continuous" : "circular";

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{selected: !!props.selected,disabled:!!props.disabled}}
      onPress={props.disabled ? undefined : props.onPress}
      onLongPress={props.disabled ? undefined : props.onLongPress}
      onContextMenu={props.disabled ? undefined : props.onContextMenu}
      class={props.class ?? "items-center justify-center"}
      style={{
        position: "relative",
        minWidth: 0,
        opacity: props.disabled ? 0.38 : 1,
        borderCurve: curve(),
        borderTopLeftRadius: corners().topLeft,
        borderTopRightRadius: corners().topRight,
        borderBottomRightRadius: corners().bottomRight,
        borderBottomLeftRadius: corners().bottomLeft,
        ...(fill() ? { backgroundColor: fill() } : {}),
        ...(hasStroke() ? { borderWidth: strokeW(), borderColor: props.borderColor } : {}),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

export interface VenireSuperellipseConnectedItemProps {
  readonly index: number;
  readonly count: number;
  readonly label?: string;
  readonly leadingIcon?: JSX.Element;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly size?: number;
  readonly outerRadius?: number;
  readonly innerRadius?: number;
  readonly selectedRadius?: number;
  readonly smoothing?: number;
  readonly vertical?: boolean;
  readonly fillColor?: string;
  readonly textColor?: string;
  readonly borderColor?: string;
  readonly borderWidth?: number;
  readonly onPress?: (event: import("nsh").PressEvent) => void;
  readonly onContextMenu?: (event: import("nsh").ContextMenuEvent) => void;
  readonly onLongPress?: (event: import("nsh").PressEvent) => void;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly class?: string;
  readonly style?: Record<string, any>;
}

/**
 * Connected-group button item backed by `nsh-m3 0.5.0` `ButtonGroupItem` (which inherits
 * theme-level `Shapes.curve = "continuous"` and has no circular parent clip).
 *
 * Falls back to the thin `VenireSuperellipseButton` wrapper only when a caller forces
 * explicit `outerRadius`/`innerRadius`/`selectedRadius`/`vertical` overrides, custom
 * fills/borders/text colors, long-press/context-menu handlers, smoothing overrides, or
 * icon-only items (avoiding `ButtonGroupItem`'s empty-label gap).
 */
export function VenireSuperellipseConnectedItem(props: VenireSuperellipseConnectedItemProps) {
  const theme = useVenireExpressiveTheme();
  const height = () => props.size ?? 38;
  const hasLabel = () => Boolean(props.label && props.label.length > 0);
  const needsThinWrapper = () =>
    props.vertical === true ||
    props.outerRadius !== undefined ||
    props.innerRadius !== undefined ||
    props.selectedRadius !== undefined ||
    props.fillColor !== undefined ||
    props.textColor !== undefined ||
    props.borderColor !== undefined ||
    props.borderWidth !== undefined ||
    props.onLongPress !== undefined ||
    props.onContextMenu !== undefined ||
    props.smoothing !== undefined ||
    !hasLabel();

  const corners = () =>
    superellipseConnectedCorners(props.index, props.count, {
      outerRadius: props.outerRadius ?? height() * 0.5,
      innerRadius: props.innerRadius,
      selectedRadius: props.selectedRadius,
      selected: props.selected,
      vertical: props.vertical,
    });
  const fill = () =>
    props.fillColor ??
    (props.selected ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh);
  const fg = () =>
    props.textColor ??
    (props.selected ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant);

  return !needsThinWrapper() ? (
    <ButtonGroupItem
      testID={props.testID}
      label={props.label ?? ""}
      leadingIcon={props.leadingIcon}
      selected={props.selected}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={
        props.onPress
          ? () => props.onPress?.({} as import("nsh").PressEvent)
          : undefined
      }
      class={props.class}
      style={{
        height: height(),
        flexShrink: 0,
        ...(props.style ?? {}),
      }}
    />
  ) : (
    <VenireSuperellipseButton
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      selected={props.selected}
      disabled={props.disabled}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      onContextMenu={props.onContextMenu}
      radius={corners()}
      smoothing={props.smoothing ?? VENIRE_DEFAULT_CORNER_SMOOTHING}
      fillColor={fill()}
      borderColor={props.borderColor}
      borderWidth={props.borderWidth}
      class={props.class ?? "flex-row items-center justify-center"}
      style={{
        height: height(),
        paddingHorizontal: hasLabel() ? 12 : 10,
        columnGap: hasLabel() && props.leadingIcon ? 5 : 0,
        flexShrink: 0,
        ...(props.style ?? {}),
      }}
    >
      {props.leadingIcon ? (
        <View class="items-center justify-center" style={{ flexShrink: 0 }}>
          {props.leadingIcon}
        </View>
      ) : null}
      {hasLabel() ? (
        <Text
          class="line-clamp-1"
          style={{
            fontSize: height() <= 34 ? 12 : 13,
            lineHeight: height() <= 34 ? 16 : 18,
            fontWeight: props.selected ? "700" : "600",
            color: fg(),
          }}
        >
          {props.label}
        </Text>
      ) : null}
    </VenireSuperellipseButton>
  );
}

export interface VenireSuperellipseConnectedGroupProps extends Omit<ButtonGroupProps, "variant"> {
  readonly radius?: VenireCornerInput;
  readonly smoothing?: number;
  readonly fillColor?: string;
  readonly borderColor?: string;
  readonly borderWidth?: number;
  readonly containerClass?: string;
  readonly containerStyle?: Record<string, any>;
  /**
   * Retained for caller compatibility. `nsh-m3 0.5.0` `ButtonGroup` no longer applies
   * circular `overflow: hidden` clipping and inherits theme `Shapes.curve = "continuous"`,
   * so all groups now delegate directly to `<ButtonGroup variant="connected">`.
   */
  readonly perItemContours?: boolean;
}

/**
 * Connected button group delegating directly to `nsh-m3 0.5.0`
 * `<ButtonGroup variant="connected">`, wrapped in `VenireSuperellipseSurface` only
 * when explicit container fill/border/class/style overrides are supplied.
 */
export function VenireSuperellipseConnectedGroup(props: VenireSuperellipseConnectedGroupProps) {
  const {
    radius,
    smoothing,
    fillColor,
    borderColor,
    borderWidth,
    containerClass,
    containerStyle,
    perItemContours: _perItemContours,
    spacing,
    size,
    ...groupProps
  } = props;

  const hasWrapperStyle =
    fillColor !== undefined ||
    borderColor !== undefined ||
    borderWidth !== undefined ||
    containerClass !== undefined ||
    containerStyle !== undefined;

  const groupNode = (
    <ButtonGroup
      variant="connected"
      size={size ?? 38}
      spacing={spacing ?? 2}
      {...groupProps}
    />
  );

  if (!hasWrapperStyle) {
    return groupNode;
  }

  return (
    <VenireSuperellipseSurface
      radius={radius ?? VENIRE_SHAPE_TOKENS.extraLarge}
      smoothing={smoothing ?? VENIRE_DEFAULT_CORNER_SMOOTHING}
      fillColor={fillColor}
      borderColor={borderColor}
      borderWidth={borderWidth}
      class={containerClass}
      style={containerStyle}
    >
      {groupNode}
    </VenireSuperellipseSurface>
  );
}
