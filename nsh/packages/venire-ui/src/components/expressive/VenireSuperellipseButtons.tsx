/**
 * Continuous-curvature Superellipse button and connected-group adapters for Venire NSH.
 *
 * `nsh-m3@0.3.3` `ButtonGroup` / `Button` / `IconButton` only render circular border radii.
 * These thin adapters layer `VenireSuperellipseSurface` continuous-curvature cubic Bezier
 * contours over `nsh-m3` `ButtonGroup variant="connected"` so buttons and segmented groups
 * match Flutter `RoundedSuperellipseBorder` + `ConnectedButtonGroup` geometry.
 */

import { Canvas, Text, View, type JSX } from "nsh";
import { ButtonGroup, type ButtonGroupProps } from "nsh-m3";
import {
  VENIRE_DEFAULT_CORNER_SMOOTHING,
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
  traceSuperellipsePath,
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
 * Interactive button surface with true continuous-curvature superellipse corners.
 */
export function VenireSuperellipseButton(props: VenireSuperellipseButtonProps) {
  const theme = useVenireExpressiveTheme();
  const radius = () =>
    props.radius ?? (props.selected ? VENIRE_SHAPE_TOKENS.large : VENIRE_SHAPE_TOKENS.extraLarge);
  const fill = () =>
    props.fillColor ??
    (props.selected ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh);

  const draw = (ctx: any, sz: { width: number; height: number }) => {
    const w = sz.width;
    const h = sz.height;
    if (w <= 0 || h <= 0) return;

    const strokeW = Math.max(0, props.borderWidth ?? 0);
    const hasStroke = strokeW > 0 && Boolean(props.borderColor);
    const inset = hasStroke ? strokeW * 0.5 : 0;
    const iw = Math.max(0, w - inset * 2);
    const ih = Math.max(0, h - inset * 2);

    traceSuperellipsePath(
      ctx,
      inset,
      inset,
      iw,
      ih,
      radius(),
      props.smoothing ?? VENIRE_DEFAULT_CORNER_SMOOTHING,
    );

    const bg = fill();
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fill();
    }
    if (hasStroke && props.borderColor) {
      ctx.strokeStyle = props.borderColor;
      ctx.lineWidth = strokeW;
      ctx.stroke();
    }
  };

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
        ...(props.style ?? {}),
      }}
    >
      <Canvas class="absolute inset-0" draw={draw} />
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
 * Connected-group button item that renders true per-item continuous-curvature
 * superellipse corners via `superellipseConnectedCorners(index, count, ...)`.
 *
 * Avoids relying on parent circular `overflow: hidden` clipping or `nsh-m3@0.3.3`
 * `ButtonGroupItem`'s uniform `ShapeToken::Small` corners.
 */
export function VenireSuperellipseConnectedItem(props: VenireSuperellipseConnectedItemProps) {
  const theme = useVenireExpressiveTheme();
  const height = () => props.size ?? 38;
  const hasLabel = () => Boolean(props.label && props.label.length > 0);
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

  return (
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
   * When `true`, renders a plain flex row without `nsh-m3` `ButtonGroup`'s circular
   * `overflow: hidden` clip so child `VenireSuperellipseConnectedItem` nodes keep their
   * per-item continuous-curvature superellipse corners unclipped.
   */
  readonly perItemContours?: boolean;
}

/**
 * Connected button group with continuous-curvature superellipse geometry.
 * - With `perItemContours`: renders children directly inside a spaced flex row so each
 *   `VenireSuperellipseConnectedItem` draws its own `superellipseConnectedCorners(index, count)`.
 * - Without `perItemContours`: preserves backward compatibility by wrapping `nsh-m3`
 *   `ButtonGroup variant="connected"` inside `VenireSuperellipseSurface`.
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
    perItemContours,
    spacing,
    ...groupProps
  } = props;

  if (perItemContours) {
    return (
      <View
        testID={(groupProps as { testID?: string }).testID}
        role="group"
        class={containerClass ?? "flex-row items-center"}
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: spacing ?? 2,
          ...(containerStyle ?? {}),
          ...((groupProps as { style?: Record<string, any> }).style ?? {}),
        }}
      >
        {groupProps.children}
      </View>
    );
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
      <ButtonGroup variant="connected" spacing={spacing ?? 2} {...groupProps} />
    </VenireSuperellipseSurface>
  );
}
