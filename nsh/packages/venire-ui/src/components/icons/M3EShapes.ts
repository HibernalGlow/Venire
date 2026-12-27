/**
 * Exact 8 Material 3 Expressive (`M3EShapeKind`) normalized [0..1]x[0..1]
 * polygon silhouettes for Canvas 2D rendering, matching `venire_workspace_emblem.dart`
 * and `venire_navigation_layers.dart`.
 */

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

/**
 * Draws a closed smooth radial/scalloped polar silhouette normalized to [0..1]x[0..1].
 * Caller is responsible for `ctx.save()`, transforms, `ctx.fill()` / `ctx.clip()`.
 */
function tracePolar(
  ctx: any,
  steps: number,
  radiusFn: (angle: number) => number,
  xScale = 1.0,
  yScale = 1.0,
  rotOffset = 0.0,
) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = radiusFn(t + rotOffset);
    const x = 0.5 + Math.cos(t) * r * xScale;
    const y = 0.5 + Math.sin(t) * r * yScale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/**
 * Traces a rounded regular/custom polygon in normalized [0..1]x[0..1] space.
 */
function traceRoundedPolygon(
  ctx: any,
  pts: readonly [number, number][],
  cornerRatio: number,
) {
  const n = pts.length;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const vx1 = prev[0] - curr[0];
    const vy1 = prev[1] - curr[1];
    const vx2 = next[0] - curr[0];
    const vy2 = next[1] - curr[1];
    const p1x = curr[0] + vx1 * cornerRatio;
    const p1y = curr[1] + vy1 * cornerRatio;
    const p2x = curr[0] + vx2 * cornerRatio;
    const p2y = curr[1] + vy2 * cornerRatio;
    if (i === 0) ctx.moveTo(p1x, p1y);
    else ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  ctx.closePath();
}

/**
 * Traces the exact M3E silhouette path in normalized [0..1]x[0..1] coordinates.
 */
export function traceM3EShapePath(ctx: any, kind: M3EShapeKind): void {
  switch (kind) {
    case "clover4Leaf": {
      // 4-leaf clover with rounded lobes at diagonals (45°, 135°, 225°, 315°)
      tracePolar(ctx, 96, (a) => 0.435 + 0.068 * Math.cos(4 * (a - Math.PI / 4)));
      break;
    }
    case "cookie6Sided": {
      // 6-lobed soft scalloped cookie
      tracePolar(ctx, 96, (a) => 0.445 + 0.055 * Math.cos(6 * a));
      break;
    }
    case "softBurst": {
      // 10-point soft burst
      tracePolar(ctx, 120, (a) => 0.435 + 0.065 * Math.cos(10 * a));
      break;
    }
    case "gem": {
      // Rounded 6-sided stretched hexagon (gem)
      const pts: [number, number][] = [
        [0.5, 0.03],
        [0.92, 0.27],
        [0.92, 0.73],
        [0.5, 0.97],
        [0.08, 0.73],
        [0.08, 0.27],
      ];
      traceRoundedPolygon(ctx, pts, 0.24);
      break;
    }
    case "flower": {
      // 8-petal M3E flower
      tracePolar(ctx, 120, (a) => 0.415 + 0.085 * Math.cos(8 * a));
      break;
    }
    case "sunny": {
      // 8-point crisp sunny burst (higher amplitude cosine + harmonic)
      tracePolar(
        ctx,
        128,
        (a) => 0.41 + 0.075 * Math.cos(8 * a) + 0.015 * Math.cos(16 * a),
      );
      break;
    }
    case "clamShell": {
      // Wide scalloped clam shell (horizontal oval with 4 soft lobes)
      tracePolar(ctx, 96, (a) => 0.445 + 0.045 * Math.cos(4 * a), 1.0, 0.88);
      break;
    }
    case "puffy": {
      // Puffy 4-corner squircle / cushion
      tracePolar(ctx, 96, (a) => 0.455 + 0.038 * Math.cos(4 * a));
      break;
    }
  }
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
  // Over/critically damped analytic solution for x(0)=0, x'(0)=0, target=1:
  // m*x'' + c*x' + k*(x - 1) = 0 -> roots r1, r2
  const disc = Math.max(1e-6, c * c - 4 * k);
  const sq = Math.sqrt(disc);
  const r1 = (-c + sq) / 2;
  const r2 = (-c - sq) / 2;
  const evalX = (s: number) =>
    1 - (r2 * Math.exp(r1 * s) - r1 * Math.exp(r2 * s)) / (r2 - r1);
  const residual = 1 - evalX(seconds);
  return Math.min(1, Math.max(0, evalX(t * seconds) + residual * t));
}
