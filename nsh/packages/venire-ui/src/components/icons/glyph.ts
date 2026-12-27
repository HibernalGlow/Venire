/**
 * Exact 1:1 TypeScript port of Flutter `prism_ui/lib/icons/glyph.dart`.
 *
 * Every geometric primitive operates on the canonical 24×24 glyph grid with
 * default stroke width 1.8, matching FlClash / Rossi / Ptilo `AppGlyphs`.
 */

export type GlyphRole = "body" | "detail" | "line";

export const GLYPH_SIZE = 24.0;
export const GLYPH_STROKE_WIDTH = 1.8;

export interface GlyphPoint {
  readonly x: number;
  readonly y: number;
}

export interface GlyphBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface GlyphVertex {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface GlyphBoxShape {
  readonly kind: "box";
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly radius: number;
  readonly role: GlyphRole;
  readonly solid: false;
}

export interface GlyphCircleShape {
  readonly kind: "circle";
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly role: GlyphRole;
  readonly solid: boolean;
}

export interface GlyphOvalShape {
  readonly kind: "oval";
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly role: GlyphRole;
  readonly solid: false;
}

export interface GlyphArcShape {
  readonly kind: "arc";
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly start: number;
  readonly sweep: number;
  readonly role: GlyphRole;
  readonly solid: false;
}

export interface GlyphLinkShape {
  readonly kind: "link";
  readonly from: GlyphPoint;
  readonly to: GlyphPoint;
  readonly radius: number;
  readonly role: "line";
  readonly solid: false;
}

export interface GlyphPathShape {
  readonly kind: "path";
  readonly data: string;
  readonly role: GlyphRole;
  readonly solid: boolean;
}

export interface GlyphPolylineShape {
  readonly kind: "polyline";
  readonly vertices: readonly GlyphVertex[];
  readonly closed: boolean;
  readonly role: GlyphRole;
  readonly solid: false;
}

export type GlyphShape =
  | GlyphBoxShape
  | GlyphCircleShape
  | GlyphOvalShape
  | GlyphArcShape
  | GlyphLinkShape
  | GlyphPathShape
  | GlyphPolylineShape;

export interface Glyph {
  readonly shapes: readonly GlyphShape[];
  readonly matchTextDirection: boolean;
}

export const Glyph = {
  size: GLYPH_SIZE,
  strokeWidth: GLYPH_STROKE_WIDTH,
};

export function createGlyph(
  shapes: readonly GlyphShape[],
  options?: { matchTextDirection?: boolean },
): Glyph {
  return {
    shapes,
    matchTextDirection: options?.matchTextDirection ?? false,
  };
}

export function glyphBox(
  left: number,
  top: number,
  right: number,
  bottom: number,
  radius: number,
  options?: { role?: GlyphRole },
): GlyphBoxShape {
  return {
    kind: "box",
    left,
    top,
    right,
    bottom,
    radius,
    role: options?.role ?? "body",
    solid: false,
  };
}

export function glyphCircle(
  x: number,
  y: number,
  radius: number,
  options?: { role?: GlyphRole; solid?: boolean },
): GlyphCircleShape {
  return {
    kind: "circle",
    x,
    y,
    radius,
    role: options?.role ?? "body",
    solid: options?.solid ?? false,
  };
}

export function glyphOval(
  left: number,
  top: number,
  right: number,
  bottom: number,
  options?: { role?: GlyphRole },
): GlyphOvalShape {
  return {
    kind: "oval",
    left,
    top,
    right,
    bottom,
    role: options?.role ?? "body",
    solid: false,
  };
}

export function glyphArc(
  x: number,
  y: number,
  radius: number,
  start: number,
  sweep: number,
  options?: { role?: GlyphRole },
): GlyphArcShape {
  return {
    kind: "arc",
    x,
    y,
    radius,
    start,
    sweep,
    role: options?.role ?? "body",
    solid: false,
  };
}

export function glyphLink(
  from: GlyphPoint,
  to: GlyphPoint,
  radius: number,
): GlyphLinkShape {
  return {
    kind: "link",
    from,
    to,
    radius,
    role: "line",
    solid: false,
  };
}

export function glyphPath(
  data: string,
  options?: { role?: GlyphRole; solid?: boolean },
): GlyphPathShape {
  return {
    kind: "path",
    data,
    role: options?.role ?? "body",
    solid: options?.solid ?? false,
  };
}

export function glyphVertex(x: number, y: number, radius = 0): GlyphVertex {
  return { x, y, radius };
}

export function glyphPolyline(
  vertices: readonly GlyphVertex[],
  options?: { closed?: boolean; role?: GlyphRole },
): GlyphPolylineShape {
  return {
    kind: "polyline",
    vertices,
    closed: options?.closed ?? false,
    role: options?.role ?? "body",
    solid: false,
  };
}
