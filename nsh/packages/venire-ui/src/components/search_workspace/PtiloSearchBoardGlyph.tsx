/**
 * Shared vector glyph helper for search board widget adapters.
 */

import { Canvas } from "nsh";

export function BoardGlyph(props: {
  readonly kind: "check" | "more" | "heart" | "bookmark";
  readonly size: number;
  readonly color: () => string;
}) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(cx, sz) => {
        const u = Math.min(sz.width, sz.height) / 24;
        cx.strokeStyle = cx.fillStyle = props.color();
        cx.lineWidth = 2 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        if (props.kind === "check") {
          cx.beginPath();
          cx.moveTo(5 * u, 12.5 * u);
          cx.lineTo(10 * u, 17.5 * u);
          cx.lineTo(19 * u, 7 * u);
          cx.stroke();
        } else if (props.kind === "more") {
          for (const y of [6, 12, 18]) {
            cx.beginPath();
            cx.arc(12 * u, y * u, 1.8 * u, 0, Math.PI * 2);
            cx.fill();
          }
        } else if (props.kind === "heart") {
          cx.beginPath();
          cx.moveTo(12 * u, 19.5 * u);
          cx.lineTo(4.8 * u, 12.5 * u);
          cx.arc(8 * u, 9.2 * u, 4 * u, Math.PI * 0.75, Math.PI * 1.95);
          cx.arc(16 * u, 9.2 * u, 4 * u, Math.PI * 1.05, Math.PI * 0.25);
          cx.closePath();
          cx.fill();
        } else {
          cx.beginPath();
          cx.moveTo(6 * u, 4 * u);
          cx.lineTo(18 * u, 4 * u);
          cx.lineTo(18 * u, 20 * u);
          cx.lineTo(12 * u, 15.5 * u);
          cx.lineTo(6 * u, 20 * u);
          cx.closePath();
          cx.fill();
        }
      }}
    />
  );
}
