/**
 * Exact 1:1 Canvas 2D port of Flutter `prism_ui/lib/icons/glyph_painter.dart`.
 *
 * Preserves stroke width (`1.8`), filled line weight (`2.2`), body fill
 * transition (`_paintFill`), and detail cutout swap (`_detailSwap = 0.5`).
 */

import type { CanvasRenderingContext2D } from "nsh";
import {
  GLYPH_SIZE,
  GLYPH_STROKE_WIDTH,
  type Glyph,
  type GlyphBounds,
  type GlyphPoint,
  type GlyphShape,
  type GlyphVertex,
} from "./glyph";
import { parseSvgPath, traceSvgPath } from "./svg_path";

const FILL_START = GLYPH_STROKE_WIDTH / 2;
const DETAIL_SWAP = 0.5;
const FILLED_LINE_WIDTH = 2.2;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function dist(dx: number, dy: number): number {
  return Math.hypot(dx, dy);
}

function polylineCorner(
  vertices: readonly GlyphVertex[],
  index: number,
): readonly [GlyphPoint, GlyphPoint] {
  const count = vertices.length;
  const v = vertices[index];
  const prev = vertices[(index - 1 + count) % count];
  const next = vertices[(index + 1) % count];
  const tpx = prev.x - v.x;
  const tpy = prev.y - v.y;
  const tnx = next.x - v.x;
  const tny = next.y - v.y;
  const dp = dist(tpx, tpy);
  const dn = dist(tnx, tny);
  const r = v.radius;
  const enterScale = dp === 0 ? 0 : Math.min(r, dp / 2) / dp;
  const exitScale = dn === 0 ? 0 : Math.min(r, dn / 2) / dn;
  return [
    { x: v.x + tpx * enterScale, y: v.y + tpy * enterScale },
    { x: v.x + tnx * exitScale, y: v.y + tny * exitScale },
  ];
}

function traceShape(cx: CanvasRenderingContext2D, shape: GlyphShape): void {
  switch (shape.kind) {
    case "box": {
      const w = shape.right - shape.left;
      const h = shape.bottom - shape.top;
      const r = Math.max(0, Math.min(shape.radius, w / 2, h / 2));
      cx.beginPath();
      cx.roundRect(shape.left, shape.top, w, h, r);
      break;
    }
    case "circle": {
      cx.beginPath();
      cx.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2);
      break;
    }
    case "oval": {
      const rx = (shape.right - shape.left) / 2;
      const ry = (shape.bottom - shape.top) / 2;
      cx.beginPath();
      cx.ellipse(shape.left + rx, shape.top + ry, rx, ry, 0, 0, Math.PI * 2);
      break;
    }
    case "arc": {
      const end = shape.start + shape.sweep;
      cx.beginPath();
      cx.arc(shape.x, shape.y, shape.radius, shape.start, end, shape.sweep < 0);
      break;
    }
    case "link": {
      const dx = shape.to.x - shape.from.x;
      const dy = shape.to.y - shape.from.y;
      const d = dist(dx, dy);
      if (d === 0) {
        cx.beginPath();
        return;
      }
      const inset = shape.radius + GLYPH_STROKE_WIDTH;
      const sx = shape.from.x + (dx / d) * inset;
      const sy = shape.from.y + (dy / d) * inset;
      const ex = shape.to.x - (dx / d) * inset;
      const ey = shape.to.y - (dy / d) * inset;
      cx.beginPath();
      cx.moveTo(sx, sy);
      cx.lineTo(ex, ey);
      break;
    }
    case "path": {
      traceSvgPath(cx, parseSvgPath(shape.data));
      break;
    }
    case "polyline": {
      const verts = shape.vertices;
      const count = verts.length;
      if (count === 0) {
        cx.beginPath();
        return;
      }
      const first = shape.closed ? polylineCorner(verts, 0)[1] : verts[0];
      cx.beginPath();
      cx.moveTo(first.x, first.y);
      const last = shape.closed ? count : count - 1;
      for (let i = 1; i <= last; i++) {
        const idx = i % count;
        const v = verts[idx];
        if (!shape.closed && i === count - 1) {
          cx.lineTo(v.x, v.y);
          break;
        }
        const [enter, exit] = polylineCorner(verts, idx);
        cx.lineTo(enter.x, enter.y);
        cx.quadraticCurveTo(v.x, v.y, exit.x, exit.y);
      }
      if (shape.closed) {
        cx.closePath();
      }
      break;
    }
  }
}

function getShapeBounds(shape: GlyphShape): GlyphBounds {
  switch (shape.kind) {
    case "box":
    case "oval":
      return {
        left: shape.left,
        top: shape.top,
        right: shape.right,
        bottom: shape.bottom,
      };
    case "circle":
    case "arc":
      return {
        left: shape.x - shape.radius,
        top: shape.y - shape.radius,
        right: shape.x + shape.radius,
        bottom: shape.y + shape.radius,
      };
    case "link":
      return {
        left: Math.min(shape.from.x, shape.to.x),
        top: Math.min(shape.from.y, shape.to.y),
        right: Math.max(shape.from.x, shape.to.x),
        bottom: Math.max(shape.from.y, shape.to.y),
      };
    case "path":
      return parseSvgPath(shape.data).bounds;
    case "polyline": {
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      for (const v of shape.vertices) {
        if (v.x < left) left = v.x;
        if (v.x > right) right = v.x;
        if (v.y < top) top = v.y;
        if (v.y > bottom) bottom = v.y;
      }
      return Number.isFinite(left)
        ? { left, top, right, bottom }
        : { left: 0, top: 0, right: 0, bottom: 0 };
    }
  }
}

function drawScaled(
  cx: CanvasRenderingContext2D,
  shape: GlyphShape,
  scale: number,
): void {
  const b = getShapeBounds(shape);
  const mx = (b.left + b.right) / 2;
  const my = (b.top + b.bottom) / 2;
  cx.save();
  cx.translate(mx, my);
  cx.scale(scale, scale);
  cx.translate(-mx, -my);
  traceShape(cx, shape);
  cx.fill();
  cx.restore();
}

export interface PaintGlyphOptions {
  /** 0 = outline, 1 = filled with detail cutout (matches Flutter `GlyphPainter.fill`). */
  fill?: number;
  /** Center X on the canvas. Default: `size / 2`. */
  cx?: number;
  /** Center Y on the canvas. Default: `size / 2`. */
  cy?: number;
  /**
   * Whether the target canvas is isolated for this glyph (true for standalone
   * `<VenireGlyph>` canvases). When `true`, detail cutouts at `fill > 0.5` use
   * `destination-out` just like Flutter `saveLayer` + `BlendMode.clear`.
   * When `false` (drawing atop a shared canvas), pass `cutoutColor` to paint
   * the cutout without erasing pixels behind the glyph.
   */
  isolated?: boolean;
  /** Optional background color used to paint detail cutouts on shared canvases. */
  cutoutColor?: string;
}

/**
 * Paint a Flutter-exact `Glyph` onto a Canvas 2D context.
 */
export function paintGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: Glyph,
  size: number,
  color: string,
  options?: PaintGlyphOptions,
): void {
  const fill = clamp01(options?.fill ?? 0);
  const centerX = options?.cx ?? size / 2;
  const centerY = options?.cy ?? size / 2;
  const isolated = options?.isolated ?? true;
  const cutoutColor = options?.cutoutColor;

  const lineWidth = lerp(GLYPH_STROKE_WIDTH, FILLED_LINE_WIDTH, fill);
  const cut = fill > DETAIL_SWAP;
  const detailScale = cut
    ? (fill - DETAIL_SWAP) / (1 - DETAIL_SWAP)
    : 1 - fill / DETAIL_SWAP;

  ctx.save();
  ctx.translate(centerX - size / 2, centerY - size / 2);
  ctx.scale(size / GLYPH_SIZE, size / GLYPH_SIZE);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Body fill
  if (fill > 0) {
    for (const shape of glyph.shapes) {
      if (shape.role !== "body") continue;
      if (fill >= 1) {
        traceShape(ctx, shape);
        ctx.fill();
      } else {
        const b = getShapeBounds(shape);
        const depth = Math.min(b.right - b.left, b.bottom - b.top) / 2;
        const reach = FILL_START + (depth - FILL_START) * fill;
        ctx.save();
        traceShape(ctx, shape);
        ctx.clip();
        traceShape(ctx, shape);
        ctx.lineWidth = reach * 2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 2. Detail shapes (stroke thinning -> cutout)
  if (detailScale > 0) {
    for (const shape of glyph.shapes) {
      if (shape.role !== "detail") continue;
      if (cut && !isolated && !cutoutColor) continue;
      ctx.save();
      if (cut) {
        if (isolated && !cutoutColor) {
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = "#000000";
          ctx.strokeStyle = "#000000";
        } else if (cutoutColor) {
          ctx.fillStyle = cutoutColor;
          ctx.strokeStyle = cutoutColor;
        }
      }
      if (!shape.solid) {
        traceShape(ctx, shape);
        ctx.lineWidth = GLYPH_STROKE_WIDTH * detailScale;
        ctx.stroke();
      } else {
        drawScaled(ctx, shape, detailScale);
      }
      ctx.restore();
    }
  }

  // 3. Body & line strokes (and solid non-detail shapes)
  for (const shape of glyph.shapes) {
    if (shape.role === "detail") continue;
    if (shape.role === "line" && shape.solid) {
      drawScaled(ctx, shape, lineWidth / GLYPH_STROKE_WIDTH);
    } else if (shape.solid) {
      traceShape(ctx, shape);
      ctx.fill();
    } else {
      traceShape(ctx, shape);
      ctx.lineWidth = shape.role === "line" ? lineWidth : GLYPH_STROKE_WIDTH;
      ctx.stroke();
    }
  }

  ctx.restore();
}
