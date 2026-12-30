export type Point = { x: number; y: number };
export type Box = Point & { width: number; height: number };
export interface Edge {
  from: Point;
  to: Point;
  horizontal: boolean;
  exitX?: number;
  id: string;
  color: string;
}

/** Intersect the facing edges, even after a node has crossed the preview. */
export function connect(id: string, a: Box, b: Box, color: string): Edge | null {
  if ([a, b].some(r => !(r.width > 0 && r.height > 0))) return null;
  const ax = a.x + a.width / 2, ay = a.y + a.height / 2;
  const bx = b.x + b.width / 2, by = b.y + b.height / 2;
  const gapX = Math.abs(ax - bx) - (a.width + b.width) / 2;
  const gapY = Math.abs(ay - by) - (a.height + b.height) / 2;
  if (gapX < 0 && gapY < 0) return null;
  const dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
  return gapX >= 0
    ? { id, color, horizontal: true, from: { x: ax + dx * a.width / 2, y: ay }, to: { x: bx - dx * b.width / 2, y: by } }
    : { id, color, horizontal: false, from: { x: ax, y: ay + dy * a.height / 2 }, to: { x: bx, y: by - dy * b.height / 2 } };
}

export function fitScene(boxes: readonly Box[], width: number, height: number) {
  if (!boxes.length || width <= 0 || height <= 0) return { x: 0, y: 0, scale: 1 };
  const left = Math.min(...boxes.map(b => b.x)), top = Math.min(...boxes.map(b => b.y));
  const w = Math.max(...boxes.map(b => b.x + b.width)) - left + 32;
  const h = Math.max(...boxes.map(b => b.y + b.height)) - top + 32;
  const scale = Math.min(1, width / w, height / h);
  return { x: (width - w * scale) / 2 + (16 - left) * scale, y: (height - h * scale) / 2 + (16 - top) * scale, scale };
}
