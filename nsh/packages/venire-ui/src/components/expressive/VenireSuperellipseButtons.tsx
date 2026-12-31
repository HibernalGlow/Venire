/**
 * Continuous-curvature Superellipse button and connected-group adapters for Venire NSH.
 *
 * `nsh-m3@0.3.3` `ButtonGroup` / `Button` / `IconButton` only render circular border radii.
 * These thin adapters layer `VenireSuperellipseSurface` continuous-curvature cubic Bezier
 * contours over `nsh-m3` `ButtonGroup variant="connected"` so buttons and segmented groups
 * match Flutter `RoundedSuperellipseBorder` + `ConnectedButtonGroup` geometry.
 */

import { Canvas, View, type JSX } from "nsh";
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
  readonly onPress?: () => void;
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
      onPress={props.disabled ? undefined : props.onPress}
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

export interface VenireSuperellipseConnectedGroupProps extends Omit<ButtonGroupProps, "variant"> {
  readonly radius?: VenireCornerInput;
  readonly smoothing?: number;
  readonly fillColor?: string;
  readonly borderColor?: string;
  readonly borderWidth?: number;
  readonly containerClass?: string;
  readonly containerStyle?: Record<string, any>;
}

/**
 * Connected `nsh-m3` `ButtonGroup` wrapped inside a continuous-curvature superellipse contour.
 * Guarantees both `variant="connected"` semantics and superellipse outer geometry.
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
    spacing,
    ...groupProps
  } = props;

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
