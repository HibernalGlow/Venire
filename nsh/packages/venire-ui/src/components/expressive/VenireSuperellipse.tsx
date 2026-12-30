/**
 * Continuous-corner Superellipse (`RoundedSuperellipseBorder`) shape tokens and
 * minimal `<Canvas>` contour adapter matching Flutter `venire_shapes`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_shapes/lib/src/venire_shape_tokens.dart`
 *
 * `nsh-m3@0.3.3` `src/theme/shape.rs` only exposes circular radius tokens (`none..full`).
 * This adapter draws true continuous-curvature corners (cubic Bezier squircle approximation)
 * for surfaces, Bento cards, media frames, and segmented list rows.
 */

import { Canvas, View, type JSX } from "nsh";

/** Minimal 2D canvas drawing subset used for tracing superellipse paths. */
export interface VenireCanvasPathContext {
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number): void;
  closePath(): void;
}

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

/**
 * Magic constant for a circular arc approximated with a cubic Bezier (`4/3 * (sqrt(2) - 1)`).
 * With smoothing > 0, the control-point handles slide outward along the tangent edges
 * so curvature ramps continuously instead of snapping instantaneously at the tangent point.
 */
const CIRCLE_KAPPA = 0.5522847498;

interface Pt {
  readonly x: number;
  readonly y: number;
}

interface CubicSeg {
  readonly c1: Pt;
  readonly c2: Pt;
  readonly to: Pt;
}

interface SuperellipseContour {
  readonly start: Pt;
  readonly segments: readonly (
    | { readonly kind: "line"; readonly to: Pt }
    | ({ readonly kind: "cubic" } & CubicSeg)
  )[];
}

function buildSuperellipseContour(
  x: number,
  y: number,
  width: number,
  height: number,
  corners: VenireSuperellipseCorners,
  smoothing: number,
): SuperellipseContour {
  const c = clampSuperellipseCorners(width, height, corners);
  const s = Math.min(1, Math.max(0, smoothing));
  // Effective handle ratio: smoothly widens from circular (0.5523) toward ~0.88 at smoothing=0.6
  const lead = (r: number, maxAvail: number) => Math.min(maxAvail, r * (1 + s * 0.5));
  const pull = (r: number) => r * (1 - (CIRCLE_KAPPA + s * 0.22));

  const x0 = x;
  const y0 = y;
  const x1 = x + width;
  const y1 = y + height;

  const tlH = lead(c.topLeft, width * 0.5);
  const trH = lead(c.topRight, width * 0.5);
  const brH = lead(c.bottomRight, width * 0.5);
  const blH = lead(c.bottomLeft, width * 0.5);

  const tlV = lead(c.topLeft, height * 0.5);
  const trV = lead(c.topRight, height * 0.5);
  const brV = lead(c.bottomRight, height * 0.5);
  const blV = lead(c.bottomLeft, height * 0.5);

  const segs: (
    | { readonly kind: "line"; readonly to: Pt }
    | ({ readonly kind: "cubic" } & CubicSeg)
  )[] = [];

  // Top edge -> Top-right corner
  segs.push({ kind: "line", to: { x: x1 - trH, y: y0 } });
  if (c.topRight > 0) {
    const p = Math.max(0, pull(c.topRight));
    segs.push({
      kind: "cubic",
      c1: { x: x1 - Math.min(trH, p + c.topRight * s * 0.45), y: y0 },
      c2: { x: x1, y: y0 + Math.min(trV, p + c.topRight * s * 0.45) },
      to: { x: x1, y: y0 + trV },
    });
  }

  // Right edge -> Bottom-right corner
  segs.push({ kind: "line", to: { x: x1, y: y1 - brV } });
  if (c.bottomRight > 0) {
    const p = Math.max(0, pull(c.bottomRight));
    segs.push({
      kind: "cubic",
      c1: { x: x1, y: y1 - Math.min(brV, p + c.bottomRight * s * 0.45) },
      c2: { x: x1 - Math.min(brH, p + c.bottomRight * s * 0.45), y: y1 },
      to: { x: x1 - brH, y: y1 },
    });
  }

  // Bottom edge -> Bottom-left corner
  segs.push({ kind: "line", to: { x: x0 + blH, y: y1 } });
  if (c.bottomLeft > 0) {
    const p = Math.max(0, pull(c.bottomLeft));
    segs.push({
      kind: "cubic",
      c1: { x: x0 + Math.min(blH, p + c.bottomLeft * s * 0.45), y: y1 },
      c2: { x: x0, y: y1 - Math.min(blV, p + c.bottomLeft * s * 0.45) },
      to: { x: x0, y: y1 - blV },
    });
  }

  // Left edge -> Top-left corner
  segs.push({ kind: "line", to: { x: x0, y: y0 + tlV } });
  if (c.topLeft > 0) {
    const p = Math.max(0, pull(c.topLeft));
    segs.push({
      kind: "cubic",
      c1: { x: x0, y: y0 + Math.min(tlV, p + c.topLeft * s * 0.45) },
      c2: { x: x0 + Math.min(tlH, p + c.topLeft * s * 0.45), y: y0 },
      to: { x: x0 + tlH, y: y0 },
    });
  }

  return { start: { x: x0 + tlH, y: y0 }, segments: segs };
}

function fmt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : "0";
}

/** Builds an SVG path string representing a continuous-corner superellipse rectangle. */
export function buildSuperellipseSvgPath(
  width: number,
  height: number,
  radius: VenireCornerInput,
  smoothing: number = VENIRE_DEFAULT_CORNER_SMOOTHING,
): string {
  if (width <= 0 || height <= 0) return "";
  const corners = normalizeSuperellipseCorners(radius);
  const contour = buildSuperellipseContour(0, 0, width, height, corners, smoothing);
  const parts: string[] = [`M ${fmt(contour.start.x)} ${fmt(contour.start.y)}`];
  for (const seg of contour.segments) {
    if (seg.kind === "line") {
      parts.push(`L ${fmt(seg.to.x)} ${fmt(seg.to.y)}`);
    } else {
      parts.push(
        `C ${fmt(seg.c1.x)} ${fmt(seg.c1.y)} ${fmt(seg.c2.x)} ${fmt(seg.c2.y)} ${fmt(seg.to.x)} ${fmt(seg.to.y)}`,
      );
    }
  }
  parts.push("Z");
  return parts.join(" ");
}

/** Traces a continuous-corner superellipse path onto a 2D `<Canvas>` context. */
export function traceSuperellipsePath(
  ctx: VenireCanvasPathContext,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: VenireCornerInput,
  smoothing: number = VENIRE_DEFAULT_CORNER_SMOOTHING,
): void {
  const corners = normalizeSuperellipseCorners(radius);
  const contour = buildSuperellipseContour(x, y, width, height, corners, smoothing);
  ctx.beginPath();
  ctx.moveTo(contour.start.x, contour.start.y);
  for (const seg of contour.segments) {
    if (seg.kind === "line") {
      ctx.lineTo(seg.to.x, seg.to.y);
    } else {
      ctx.bezierCurveTo(seg.c1.x, seg.c1.y, seg.c2.x, seg.c2.y, seg.to.x, seg.to.y);
    }
  }
  ctx.closePath();
}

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
 * Minimal continuous-corner container rendered via `<Canvas>` superellipse geometry.
 * Use for Bento cards, segmented settings rows, media frames, and badges requiring
 * Flutter `RoundedSuperellipseBorder` curvature.
 */
export function VenireSuperellipseSurface(props: VenireSuperellipseSurfaceProps) {
  const draw = (ctx: any, sz: { width: number; height: number }) => {
    const w = sz.width;
    const h = sz.height;
    if (w <= 0 || h <= 0) return;

    const strokeW = Math.max(0, props.borderWidth ?? 0);
    const hasStroke = strokeW > 0 && Boolean(props.borderColor);
    const inset = hasStroke ? strokeW * 0.5 : 0;
    const iw = Math.max(0, w - inset * 2);
    const ih = Math.max(0, h - inset * 2);
    const radius = props.radius ?? VENIRE_SHAPE_TOKENS.large;
    const smoothing = props.smoothing ?? VENIRE_DEFAULT_CORNER_SMOOTHING;

    traceSuperellipsePath(ctx, inset, inset, iw, ih, radius, smoothing);

    if (props.fillColor) {
      ctx.fillStyle = props.fillColor;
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
      class={props.class}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        position: "relative",
        minWidth: 0,
        ...(props.style ?? {}),
      }}
    >
      <Canvas class="absolute inset-0" draw={draw} />
      {props.children}
    </View>
  );
}
