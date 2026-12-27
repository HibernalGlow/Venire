/**
 * Lightweight SVG path data parser for `GlyphPath`, matching Flutter
 * `path_parsing`'s `writeSvgPathDataToPath` (including elliptical arcs
 * converted to cubic Bézier segments) and computing tight bounds for
 * `GlyphPainter` fill/scale operations.
 */

import type { CanvasRenderingContext2D } from "nsh";
import type { GlyphBounds } from "./glyph";

export type PathCommand =
  | { readonly op: "M"; readonly x: number; readonly y: number }
  | { readonly op: "L"; readonly x: number; readonly y: number }
  | {
      readonly op: "C";
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
      readonly x: number;
      readonly y: number;
    }
  | { readonly op: "Z" };

export interface ParsedSvgPath {
  readonly commands: readonly PathCommand[];
  readonly bounds: GlyphBounds;
}

const TOKEN_RE = /[AaCcHhLlMmQqSsTtVvZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const CMD_RE = /^[AaCcHhLlMmQqSsTtVvZz]$/;

const cache = new Map<string, ParsedSvgPath>();

function isCommand(tok: string): boolean {
  return CMD_RE.test(tok);
}

/** Convert an SVG elliptical arc to cubic Bézier commands (W3C SVG 1.1 F.6). */
function arcToCubics(
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  phiDeg: number,
  largeArcFlag: number,
  sweepFlag: number,
  x2: number,
  y2: number,
  out: PathCommand[],
): void {
  if (x1 === x2 && y1 === y2) return;
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) {
    out.push({ op: "L", x: x2, y: y2 });
    return;
  }

  const phi = (phiDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;

  const lambda = x1pSq / rxSq + y1pSq / rySq;
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1pSq - ry2 * x1pSq);
  const den = rx2 * y1pSq + ry2 * x1pSq;
  const factor = den === 0 ? 0 : Math.sqrt(num / den);
  const sign = largeArcFlag === sweepFlag ? -1 : 1;

  const cxp = sign * factor * ((rx * y1p) / ry);
  const cyp = sign * factor * ((-ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const vecAngle = (ux: number, uy: number, vx: number, vy: number): number => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const cos = Math.max(-1, Math.min(1, len === 0 ? 1 : dot / len));
    const ang = Math.acos(cos);
    return ux * vy - uy * vx < 0 ? -ang : ang;
  };

  const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = vecAngle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry,
  );
  if (sweepFlag === 0 && dTheta > 0) dTheta -= Math.PI * 2;
  if (sweepFlag === 1 && dTheta < 0) dTheta += Math.PI * 2;

  const segments = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI / 2)));
  const delta = dTheta / segments;
  const t = (4 / 3) * Math.tan(delta / 4);

  const mapPt = (a: number, b: number): [number, number] => [
    cosPhi * a - sinPhi * b + cx,
    sinPhi * a + cosPhi * b + cy,
  ];

  let curTheta = theta1;
  for (let i = 0; i < segments; i++) {
    const nextTheta = curTheta + delta;
    const cos1 = Math.cos(curTheta);
    const sin1 = Math.sin(curTheta);
    const cos2 = Math.cos(nextTheta);
    const sin2 = Math.sin(nextTheta);

    const [p1x, p1y] = mapPt(rx * (cos1 - t * sin1), ry * (sin1 + t * cos1));
    const [p2x, p2y] = mapPt(rx * (cos2 + t * sin2), ry * (sin2 - t * cos2));
    const [ex, ey] = mapPt(rx * cos2, ry * sin2);

    out.push({ op: "C", x1: p1x, y1: p1y, x2: p2x, y2: p2y, x: ex, y: ey });
    curTheta = nextTheta;
  }
}

export function parseSvgPath(data: string): ParsedSvgPath {
  const cached = cache.get(data);
  if (cached) return cached;

  const tokens = data.match(TOKEN_RE) ?? [];
  const commands: PathCommand[] = [];
  let i = 0;
  let cmd = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCx = 0;
  let lastCy = 0;
  let lastCmd = "";

  const nextNum = (): number => Number(tokens[i++]);
  const hasNum = (): boolean => i < tokens.length && !isCommand(tokens[i]);

  while (i < tokens.length) {
    if (isCommand(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      break;
    }

    const rel = cmd >= "a" && cmd <= "z";
    const upper = cmd.toUpperCase();

    if (upper === "M") {
      let first = true;
      while (hasNum()) {
        const x = (rel ? cx : 0) + nextNum();
        const y = (rel ? cy : 0) + nextNum();
        if (first) {
          commands.push({ op: "M", x, y });
          sx = x;
          sy = y;
          first = false;
        } else {
          commands.push({ op: "L", x, y });
        }
        cx = x;
        cy = y;
      }
      lastCmd = upper;
      cmd = rel ? "l" : "L";
    } else if (upper === "L") {
      while (hasNum()) {
        const x = (rel ? cx : 0) + nextNum();
        const y = (rel ? cy : 0) + nextNum();
        commands.push({ op: "L", x, y });
        cx = x;
        cy = y;
      }
      lastCmd = upper;
    } else if (upper === "H") {
      while (hasNum()) {
        const x = (rel ? cx : 0) + nextNum();
        commands.push({ op: "L", x, y: cy });
        cx = x;
      }
      lastCmd = upper;
    } else if (upper === "V") {
      while (hasNum()) {
        const y = (rel ? cy : 0) + nextNum();
        commands.push({ op: "L", x: cx, y });
        cy = y;
      }
      lastCmd = upper;
    } else if (upper === "C") {
      while (hasNum()) {
        const x1 = (rel ? cx : 0) + nextNum();
        const y1 = (rel ? cy : 0) + nextNum();
        const x2 = (rel ? cx : 0) + nextNum();
        const y2 = (rel ? cy : 0) + nextNum();
        const x = (rel ? cx : 0) + nextNum();
        const y = (rel ? cy : 0) + nextNum();
        commands.push({ op: "C", x1, y1, x2, y2, x, y });
        lastCx = x2;
        lastCy = y2;
        cx = x;
        cy = y;
      }
      lastCmd = upper;
    } else if (upper === "S") {
      while (hasNum()) {
        const x1 = lastCmd === "C" || lastCmd === "S" ? 2 * cx - lastCx : cx;
        const y1 = lastCmd === "C" || lastCmd === "S" ? 2 * cy - lastCy : cy;
        const x2 = (rel ? cx : 0) + nextNum();
        const y2 = (rel ? cy : 0) + nextNum();
        const x = (rel ? cx : 0) + nextNum();
        const y = (rel ? cy : 0) + nextNum();
        commands.push({ op: "C", x1, y1, x2, y2, x, y });
        lastCx = x2;
        lastCy = y2;
        cx = x;
        cy = y;
      }
      lastCmd = upper;
    } else if (upper === "Q") {
      while (hasNum()) {
        const qx = (rel ? cx : 0) + nextNum();
        const qy = (rel ? cy : 0) + nextNum();
        const x = (rel ? cx : 0) + nextNum();
        const y = (rel ? cy : 0) + nextNum();
        const c1x = cx + (2 / 3) * (qx - cx);
        const c1y = cy + (2 / 3) * (qy - cy);
        const c2x = x + (2 / 3) * (qx - x);
        const c2y = y + (2 / 3) * (qy - y);
        commands.push({ op: "C", x1: c1x, y1: c1y, x2: c2x, y2: c2y, x, y });
        lastCx = qx;
        lastCy = qy;
        cx = x;
        cy = y;
      }
      lastCmd = upper;
    } else if (upper === "T") {
      while (hasNum()) {
        const qx = lastCmd === "Q" || lastCmd === "T" ? 2 * cx - lastCx : cx;
        const qy = lastCmd === "Q" || lastCmd === "T" ? 2 * cy - lastCy : cy;
        const x = (rel ? cx : 0) + nextNum();
        const y = (rel ? cy : 0) + nextNum();
        const c1x = cx + (2 / 3) * (qx - cx);
        const c1y = cy + (2 / 3) * (qy - cy);
        const c2x = x + (2 / 3) * (qx - x);
        const c2y = y + (2 / 3) * (qy - y);
        commands.push({ op: "C", x1: c1x, y1: c1y, x2: c2x, y2: c2y, x, y });
        lastCx = qx;
        lastCy = qy;
        cx = x;
        cy = y;
      }
      lastCmd = upper;
    } else if (upper === "A") {
      while (hasNum()) {
        const rx = nextNum();
        const ry = nextNum();
        const rot = nextNum();
        const largeArc = nextNum();
        const sweep = nextNum();
        const x = (rel ? cx : 0) + nextNum();
        const y = (rel ? cy : 0) + nextNum();
        arcToCubics(cx, cy, rx, ry, rot, largeArc, sweep, x, y, commands);
        cx = x;
        cy = y;
      }
      lastCmd = upper;
    } else if (upper === "Z") {
      commands.push({ op: "Z" });
      cx = sx;
      cy = sy;
      lastCmd = upper;
    }
  }

  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  const include = (x: number, y: number) => {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  };
  for (const c of commands) {
    if (c.op === "M" || c.op === "L") {
      include(c.x, c.y);
    } else if (c.op === "C") {
      include(c.x1, c.y1);
      include(c.x2, c.y2);
      include(c.x, c.y);
    }
  }
  if (!Number.isFinite(left)) {
    left = top = right = bottom = 0;
  }

  const parsed: ParsedSvgPath = { commands, bounds: { left, top, right, bottom } };
  cache.set(data, parsed);
  return parsed;
}

export function traceSvgPath(
  cx: CanvasRenderingContext2D,
  parsed: ParsedSvgPath,
): void {
  cx.beginPath();
  for (const c of parsed.commands) {
    switch (c.op) {
      case "M":
        cx.moveTo(c.x, c.y);
        break;
      case "L":
        cx.lineTo(c.x, c.y);
        break;
      case "C":
        cx.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.x, c.y);
        break;
      case "Z":
        cx.closePath();
        break;
    }
  }
}
