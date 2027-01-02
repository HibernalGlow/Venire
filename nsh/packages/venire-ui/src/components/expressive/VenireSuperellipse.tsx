/**
 * Continuous-corner Superellipse (`RoundedSuperellipseBorder`) shape tokens and
 * native `borderCurve: "continuous"` surface adapter matching Flutter `venire_shapes`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_shapes/lib/src/venire_shape_tokens.dart`
 *
 * NSH 0.12 provides native `borderCurve: "continuous"` on `<View>` and `nsh-m3 0.5.0`
 * exposes `Shapes.curve = "continuous"`. `VenireSuperellipseSurface` renders directly
 * with native continuous corners (zero `<Canvas>` overhead).
 */

import { View, type JSX } from "nsh";

/** Canonical corner-radius scale aligned with Flutter `VenireShapeTokens`. */
export const VENIRE_SHAPE_TOKENS = {
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 24,
  extraLargeIncreased: 28,
  sheetTop: 32,
  full: 999,
} as const;

export interface VenireSuperellipseCorners {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomRight: number;
  readonly bottomLeft: number;
}

export function superellipseAll(radius: number): VenireSuperellipseCorners {
  const r = Math.max(0, radius);
  return { topLeft: r, topRight: r, bottomRight: r, bottomLeft: r };
}

export function superellipseVerticalTop(radius: number): VenireSuperellipseCorners {
  const r = Math.max(0, radius);
  return { topLeft: r, topRight: r, bottomRight: 0, bottomLeft: 0 };
}

export const VENIRE_SUPERELLIPSE_PRESETS = {
  island: superellipseAll(VENIRE_SHAPE_TOKENS.extraLarge),
  card: superellipseAll(VENIRE_SHAPE_TOKENS.large),
  stackCard: superellipseAll(VENIRE_SHAPE_TOKENS.extraLarge),
  pill: superellipseAll(VENIRE_SHAPE_TOKENS.full),
  topListItem: {
    topLeft: VENIRE_SHAPE_TOKENS.large,
    topRight: VENIRE_SHAPE_TOKENS.large,
    bottomRight: VENIRE_SHAPE_TOKENS.extraSmall,
    bottomLeft: VENIRE_SHAPE_TOKENS.extraSmall,
  } satisfies VenireSuperellipseCorners,
  middleListItem: superellipseAll(VENIRE_SHAPE_TOKENS.extraSmall),
  bottomListItem: {
    topLeft: VENIRE_SHAPE_TOKENS.extraSmall,
    topRight: VENIRE_SHAPE_TOKENS.extraSmall,
    bottomRight: VENIRE_SHAPE_TOKENS.large,
    bottomLeft: VENIRE_SHAPE_TOKENS.large,
  } satisfies VenireSuperellipseCorners,
  singleListItem: superellipseAll(VENIRE_SHAPE_TOKENS.large),
} as const;

export type VenireCornerInput = number | VenireSuperellipseCorners;

export function normalizeSuperellipseCorners(input: VenireCornerInput): VenireSuperellipseCorners {
  if (typeof input === "number") return superellipseAll(input);
  return {
    topLeft: Math.max(0, input.topLeft),
    topRight: Math.max(0, input.topRight),
    bottomRight: Math.max(0, input.bottomRight),
    bottomLeft: Math.max(0, input.bottomLeft),
  };
}

/**
 * Clamps corner radii so neighboring corners never overlap on compact rectangles.
 * Uses the CSS Backgrounds & Borders uniform scale factor.
 */
export function clampSuperellipseCorners(
  width: number,
  height: number,
  corners: VenireSuperellipseCorners,
): VenireSuperellipseCorners {
  const w = Math.max(0, width);
  const h = Math.max(0, height);
  if (w === 0 || h === 0) return superellipseAll(0);

  const topSum = corners.topLeft + corners.topRight;
  const bottomSum = corners.bottomLeft + corners.bottomRight;
  const leftSum = corners.topLeft + corners.bottomLeft;
  const rightSum = corners.topRight + corners.bottomRight;

  let factor = 1;
  if (topSum > w) factor = Math.min(factor, w / topSum);
  if (bottomSum > w) factor = Math.min(factor, w / bottomSum);
  if (leftSum > h) factor = Math.min(factor, h / leftSum);
  if (rightSum > h) factor = Math.min(factor, h / rightSum);

  return {
    topLeft: corners.topLeft * factor,
    topRight: corners.topRight * factor,
    bottomRight: corners.bottomRight * factor,
    bottomLeft: corners.bottomLeft * factor,
  };
}

/**
 * Default continuous-corner smoothing factor.
 * `0.0` approximates a standard circular arc; `0.6` matches iOS / Flutter superellipse curvature.
 */
export const VENIRE_DEFAULT_CORNER_SMOOTHING = 0.6;

export interface VenireSuperellipseSurfaceProps {
  readonly radius?: VenireCornerInput;
  readonly smoothing?: number;
  readonly fillColor?: string;
  readonly borderColor?: string;
  readonly borderWidth?: number;
  readonly style?: Record<string, any>;
  readonly class?: string;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

/**
 * Minimal continuous-corner container rendered via NSH 0.12 native `borderCurve: "continuous"`.
 * Use for Bento cards, segmented settings rows, media frames, and badges requiring
 * Flutter `RoundedSuperellipseBorder` curvature without `<Canvas>` draw overhead.
 */
export function VenireSuperellipseSurface(props: VenireSuperellipseSurfaceProps) {
  const corners = () => normalizeSuperellipseCorners(props.radius ?? VENIRE_SHAPE_TOKENS.large);
  const strokeW = () => Math.max(0, props.borderWidth ?? 0);
  const hasStroke = () => strokeW() > 0 && Boolean(props.borderColor);
  const curve = () =>
    (props.smoothing ?? VENIRE_DEFAULT_CORNER_SMOOTHING) > 0 ? "continuous" : "circular";

  return (
    <View
      testID={props.testID}
      class={props.class}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        position: "relative",
        minWidth: 0,
        borderCurve: curve(),
        borderTopLeftRadius: corners().topLeft,
        borderTopRightRadius: corners().topRight,
        borderBottomRightRadius: corners().bottomRight,
        borderBottomLeftRadius: corners().bottomLeft,
        ...(props.fillColor ? { backgroundColor: props.fillColor } : {}),
        ...(hasStroke() ? { borderWidth: strokeW(), borderColor: props.borderColor } : {}),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}
