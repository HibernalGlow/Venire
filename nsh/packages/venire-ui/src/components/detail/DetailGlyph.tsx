/**
 * Crisp Retina Canvas glyph helper for Bento detail icons not present in `VenireGlyph`.
 */

import { Canvas } from "nsh";

export type DetailGlyphName =
  | "back"
  | "check"
  | "chevronUp"
  | "chevronRight"
  | "download"
  | "maximize"
  | "heart"
  | "heartFilled"
  | "layers"
  | "sparkle"
  | "close";

export function DetailGlyph(props: {
  name: DetailGlyphName;
  size?: number;
  color: () => string;
}) {
  const dim = props.size ?? 16;
  return (
    <Canvas
      style={{ width: dim, height: dim }}
      draw={(cx, sz) => {
        const s = Math.min(sz.width, sz.height);
        const u = s / 24;
        const col = props.color();
        cx.strokeStyle = col;
        cx.fillStyle = col;
        cx.lineWidth = 2.0 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";

        switch (props.name) {
          case "back":
            cx.beginPath();
            cx.moveTo(15 * u, 6 * u);
            cx.lineTo(9 * u, 12 * u);
            cx.lineTo(15 * u, 18 * u);
            cx.stroke();
            break;
          case "check":
            cx.lineWidth = 2.3 * u;
            cx.beginPath();
            cx.moveTo(5 * u, 12.5 * u);
            cx.lineTo(10 * u, 17.5 * u);
            cx.lineTo(19 * u, 7 * u);
            cx.stroke();
            break;
          case "chevronUp":
            cx.beginPath();
            cx.moveTo(6 * u, 15 * u);
            cx.lineTo(12 * u, 9 * u);
            cx.lineTo(18 * u, 15 * u);
            cx.stroke();
            break;
          case "chevronRight":
            cx.beginPath();
            cx.moveTo(9 * u, 6 * u);
            cx.lineTo(15 * u, 12 * u);
            cx.lineTo(9 * u, 18 * u);
            cx.stroke();
            break;
          case "download":
            cx.beginPath();
            cx.moveTo(12 * u, 4.5 * u);
            cx.lineTo(12 * u, 15 * u);
            cx.moveTo(7.5 * u, 11 * u);
            cx.lineTo(12 * u, 15.5 * u);
            cx.lineTo(16.5 * u, 11 * u);
            cx.moveTo(5 * u, 19 * u);
            cx.lineTo(19 * u, 19 * u);
            cx.stroke();
            break;
          case "maximize":
            cx.beginPath();
            cx.moveTo(4.5 * u, 9.5 * u);
            cx.lineTo(4.5 * u, 4.5 * u);
            cx.lineTo(9.5 * u, 4.5 * u);
            cx.moveTo(14.5 * u, 4.5 * u);
            cx.lineTo(19.5 * u, 4.5 * u);
            cx.lineTo(19.5 * u, 9.5 * u);
            cx.moveTo(19.5 * u, 14.5 * u);
            cx.lineTo(19.5 * u, 19.5 * u);
            cx.lineTo(14.5 * u, 19.5 * u);
            cx.moveTo(9.5 * u, 19.5 * u);
            cx.lineTo(4.5 * u, 19.5 * u);
            cx.lineTo(4.5 * u, 14.5 * u);
            cx.stroke();
            break;
          case "heart":
          case "heartFilled":
            cx.beginPath();
            cx.moveTo(12 * u, 20 * u);
            cx.bezierCurveTo(12 * u, 20 * u, 4 * u, 14.6 * u, 4 * u, 9.2 * u);
            cx.bezierCurveTo(4 * u, 6.2 * u, 6.3 * u, 4.2 * u, 8.9 * u, 4.2 * u);
            cx.bezierCurveTo(10.5 * u, 4.2 * u, 11.5 * u, 5.1 * u, 12 * u, 6.1 * u);
            cx.bezierCurveTo(12.5 * u, 5.1 * u, 13.5 * u, 4.2 * u, 15.1 * u, 4.2 * u);
            cx.bezierCurveTo(17.7 * u, 4.2 * u, 20 * u, 6.2 * u, 20 * u, 9.2 * u);
            cx.bezierCurveTo(20 * u, 14.6 * u, 12 * u, 20 * u, 12 * u, 20 * u);
            cx.closePath();
            if (props.name === "heartFilled") {
              cx.fill();
            } else {
              cx.stroke();
            }
            break;
          case "layers":
            cx.beginPath();
            cx.moveTo(12 * u, 4.5 * u);
            cx.lineTo(20 * u, 9 * u);
            cx.lineTo(12 * u, 13.5 * u);
            cx.lineTo(4 * u, 9 * u);
            cx.closePath();
            cx.stroke();
            cx.beginPath();
            cx.moveTo(4 * u, 13 * u);
            cx.lineTo(12 * u, 17.5 * u);
            cx.lineTo(20 * u, 13 * u);
            cx.stroke();
            break;
          case "sparkle":
            cx.beginPath();
            cx.moveTo(12 * u, 3.5 * u);
            cx.quadraticCurveTo(12.8 * u, 11.2 * u, 20.5 * u, 12 * u);
            cx.quadraticCurveTo(12.8 * u, 12.8 * u, 12 * u, 20.5 * u);
            cx.quadraticCurveTo(11.2 * u, 12.8 * u, 3.5 * u, 12 * u);
            cx.quadraticCurveTo(11.2 * u, 11.2 * u, 12 * u, 3.5 * u);
            cx.closePath();
            cx.fill();
            break;
          case "close":
            cx.beginPath();
            cx.moveTo(6.5 * u, 6.5 * u);
            cx.lineTo(17.5 * u, 17.5 * u);
            cx.moveTo(17.5 * u, 6.5 * u);
            cx.lineTo(6.5 * u, 17.5 * u);
            cx.stroke();
            break;
        }
      }}
    />
  );
}
