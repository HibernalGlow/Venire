import { Path2D, type CanvasRenderingContext2D } from "nsh";
import type { MaterialShape } from "nsh-m3";
import { MATERIAL_SHAPE_CURVES } from "./material_shape_curves";

/** The workspace emblem uses a subset of the full navigation catalog. */
export type M3EShapeKind =
  | "clover4Leaf"
  | "cookie6Sided"
  | "softBurst"
  | "gem"
  | "flower"
  | "sunny"
  | "clamShell"
  | "puffy";

export const K_VENIRE_WORKSPACE_EMBLEM_SHAPES: readonly M3EShapeKind[] = [
  "clover4Leaf",
  "cookie6Sided",
  "softBurst",
  "gem",
  "flower",
  "sunny",
  "clamShell",
  "puffy",
];

/** Exact port of `resolveWorkspaceShapeKind(String id, int index)`. */
export function resolveWorkspaceShapeKind(id: string, index: number): M3EShapeKind {
  let hash = index * 31;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 37 + id.charCodeAt(i)) & 0x7fffffff;
  }
  return K_VENIRE_WORKSPACE_EMBLEM_SHAPES[hash % K_VENIRE_WORKSPACE_EMBLEM_SHAPES.length];
}

/** Trace Flutter's unit path for navigation highlights and workspace emblems. */
export function traceM3EShapePath(
  ctx: Pick<CanvasRenderingContext2D, "moveTo" | "bezierCurveTo" | "closePath"> & { beginPath?(): void },
  kind: MaterialShape,
): void {
  const p = MATERIAL_SHAPE_CURVES[kind];
  ctx.beginPath?.();
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 6) {
    ctx.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  }
  ctx.closePath();
}

// At most 35 immutable unit paths. The current Canvas transform supplies
// the translation, pulse and scale, including for overlap clipping.
const shapePaths = new Map<MaterialShape, Path2D>();

export function materialShapePath(kind: MaterialShape): Path2D {
  let path = shapePaths.get(kind);
  if (!path) {
    path = new Path2D();
    traceM3EShapePath(path, kind);
    shapePaths.set(kind, path);
  }
  return path;
}

/**
 * Critically damped spring curve matching `VenireMotion.standardSpatialCurve`
 * (`SpringDescription(mass: 1.0, stiffness: 380.0, damping: 39.0)`, `seconds: 0.55`).
 */
export function venireStandardSpatialCurve(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const seconds = 0.55;
  const k = 380.0;
  const c = 39.0;
  const disc = Math.max(1e-6, c * c - 4 * k);
  const sq = Math.sqrt(disc);
  const r1 = (-c + sq) / 2;
  const r2 = (-c - sq) / 2;
  const evalX = (s: number) =>
    1 - (r2 * Math.exp(r1 * s) - r1 * Math.exp(r2 * s)) / (r2 - r1);
  const residual = 1 - evalX(seconds);
  return Math.min(1, Math.max(0, evalX(t * seconds) + residual * t));
}
