/**
 * Crisp Retina Canvas glyph helper for Bento detail icons not present in `VenireGlyph`.
 */

import { Canvas } from "nsh";

export type DetailGlyphName =
  | "back"
  | "check"
  | "chevronUp"
  | "chevronDown"
  | "chevronRight"
  | "download"
  | "maximize"
  | "heart"
  | "heartFilled"
  | "layers"
  | "sparkle"
  | "translate"
  | "openExternal"
  | "book"
  | "openBook"
  | "clock"
  | "bookmark"
  | "bookmarkFilled"
  | "refresh"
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
          case "chevronDown":
            cx.beginPath();
            cx.moveTo(6 * u, 9 * u);
            cx.lineTo(12 * u, 15 * u);
            cx.lineTo(18 * u, 9 * u);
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
          case "translate":
            cx.beginPath();
            cx.moveTo(4 * u, 6.5 * u);
            cx.lineTo(13.5 * u, 6.5 * u);
            cx.moveTo(8.8 * u, 4 * u);
            cx.lineTo(8.8 * u, 6.5 * u);
            cx.moveTo(11.5 * u, 6.5 * u);
            cx.quadraticCurveTo(9.5 * u, 13 * u, 4.8 * u, 16 * u);
            cx.moveTo(6.2 * u, 9.5 * u);
            cx.quadraticCurveTo(8.8 * u, 13 * u, 12.5 * u, 15.2 * u);
            cx.moveTo(13.2 * u, 19.5 * u);
            cx.lineTo(16.8 * u, 10.5 * u);
            cx.lineTo(20.4 * u, 19.5 * u);
            cx.moveTo(14.5 * u, 16.5 * u);
            cx.lineTo(19.1 * u, 16.5 * u);
            cx.stroke();
            break;
          case "openExternal":
            cx.beginPath();
            cx.moveTo(13.5 * u, 5 * u);
            cx.lineTo(19 * u, 5 * u);
            cx.lineTo(19 * u, 10.5 * u);
            cx.moveTo(19 * u, 5 * u);
            cx.lineTo(11 * u, 13 * u);
            cx.moveTo(10.5 * u, 7 * u);
            cx.lineTo(6.5 * u, 7 * u);
            cx.quadraticCurveTo(5 * u, 7 * u, 5 * u, 8.5 * u);
            cx.lineTo(5 * u, 17.5 * u);
            cx.quadraticCurveTo(5 * u, 19 * u, 6.5 * u, 19 * u);
            cx.lineTo(15.5 * u, 19 * u);
            cx.quadraticCurveTo(17 * u, 19 * u, 17 * u, 17.5 * u);
            cx.lineTo(17 * u, 13.5 * u);
            cx.stroke();
            break;
          case "book":
            cx.beginPath();
            cx.roundRect(5 * u, 4.5 * u, 14 * u, 15 * u, 2 * u);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(9 * u, 4.5 * u);
            cx.lineTo(9 * u, 19.5 * u);
            cx.stroke();
            break;
          case "openBook":
            cx.beginPath();
            cx.moveTo(12 * u, 6.5 * u);
            cx.bezierCurveTo(10 * u, 5 * u, 6.5 * u, 4.8 * u, 3.8 * u, 6 * u);
            cx.lineTo(3.8 * u, 18.2 * u);
            cx.bezierCurveTo(6.5 * u, 17 * u, 10 * u, 17.2 * u, 12 * u, 18.8 * u);
            cx.bezierCurveTo(14 * u, 17.2 * u, 17.5 * u, 17 * u, 20.2 * u, 18.2 * u);
            cx.lineTo(20.2 * u, 6 * u);
            cx.bezierCurveTo(17.5 * u, 4.8 * u, 14 * u, 5 * u, 12 * u, 6.5 * u);
            cx.moveTo(12 * u, 6.5 * u);
            cx.lineTo(12 * u, 18.8 * u);
            cx.stroke();
            break;
          case "clock":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.5 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(12 * u, 7.2 * u);
            cx.lineTo(12 * u, 12.2 * u);
            cx.lineTo(15.6 * u, 14.2 * u);
            cx.stroke();
            break;
          case "bookmark":
          case "bookmarkFilled":
            cx.beginPath();
            cx.moveTo(6.5 * u, 4.5 * u);
            cx.lineTo(17.5 * u, 4.5 * u);
            cx.lineTo(17.5 * u, 20 * u);
            cx.lineTo(12 * u, 15.8 * u);
            cx.lineTo(6.5 * u, 20 * u);
            cx.closePath();
            if (props.name === "bookmarkFilled") {
              cx.fill();
            } else {
              cx.stroke();
            }
            break;
          case "refresh":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 7.2 * u, -0.6, Math.PI * 1.45);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(16.5 * u, 5.2 * u);
            cx.lineTo(18.6 * u, 8.8 * u);
            cx.lineTo(14.6 * u, 9.2 * u);
            cx.stroke();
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
