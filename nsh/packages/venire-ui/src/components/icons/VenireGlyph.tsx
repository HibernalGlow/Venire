/**
 * Atomic `<Canvas>` vector icon renderer matching Flutter `AppGlyphs` (`24×24` stroke icons).
 */

import { Canvas } from "nsh";
import { drawVenireGlyph } from "./drawVenireGlyph";

export type VenireGlyphName =
  | "sparkle"
  | "user"
  | "settings"
  | "apps"
  | "leaderboard"
  | "search"
  | "layers"
  | "heart"
  | "play"
  | "sliders"
  | "sidebar"
  | "unfold"
  | "plus"
  | "close";

export function VenireGlyph(props: {
  name: VenireGlyphName;
  color: () => string;
  size?: number;
}) {
  const dim = props.size ?? 24;
  return (
    <Canvas
      class={`w-[${dim}px] h-[${dim}px]`}
      draw={(cx, size) => {
        const s = Math.min(size.width, size.height);
        const u = s / 24;
        const col = props.color();
        cx.strokeStyle = col;
        cx.fillStyle = col;
        cx.lineWidth = 1.75 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";

        switch (props.name) {
          case "user":
          case "settings":
            drawVenireGlyph(cx, props.name === "user" ? "person" : "settings", s/2, s/2, s, col);
            break;
          case "sparkle": {
            cx.beginPath();
            cx.moveTo(10.5 * u, 4.5 * u);
            cx.quadraticCurveTo(10.5 * u, 11.5 * u, 17.5 * u, 11.5 * u);
            cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 18.5 * u);
            cx.quadraticCurveTo(10.5 * u, 11.5 * u, 3.5 * u, 11.5 * u);
            cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 4.5 * u);
            cx.closePath();
            cx.stroke();
            cx.beginPath();
            cx.moveTo(18 * u, 3.5 * u);
            cx.lineTo(18 * u, 7.5 * u);
            cx.moveTo(16 * u, 5.5 * u);
            cx.lineTo(20 * u, 5.5 * u);
            cx.stroke();
            break;
          }
          case "apps": {
            const coords = [6, 12, 18];
            const r = 1.85 * u;
            for (const y of coords) {
              for (const x of coords) {
                cx.beginPath();
                cx.arc(x * u, y * u, r, 0, Math.PI * 2);
                cx.fill();
              }
            }
            break;
          }
          case "leaderboard": {
            cx.beginPath();
            cx.roundRect(4.5 * u, 10 * u, 4 * u, 9.5 * u, 1.2 * u);
            cx.roundRect(10 * u, 5 * u, 4 * u, 14.5 * u, 1.2 * u);
            cx.roundRect(15.5 * u, 13 * u, 4 * u, 6.5 * u, 1.2 * u);
            cx.stroke();
            break;
          }
          case "search": {
            cx.beginPath();
            cx.arc(10.8 * u, 10.8 * u, 6.2 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(15.4 * u, 15.4 * u);
            cx.lineTo(19.6 * u, 19.6 * u);
            cx.stroke();
            break;
          }
          case "layers": {
            cx.beginPath();
            cx.moveTo(12 * u, 4.5 * u);
            cx.lineTo(19.5 * u, 8.5 * u);
            cx.lineTo(12 * u, 12.5 * u);
            cx.lineTo(4.5 * u, 8.5 * u);
            cx.closePath();
            cx.stroke();
            cx.beginPath();
            cx.moveTo(4.5 * u, 12.3 * u);
            cx.lineTo(12 * u, 16.3 * u);
            cx.lineTo(19.5 * u, 12.3 * u);
            cx.moveTo(4.5 * u, 16 * u);
            cx.lineTo(12 * u, 20 * u);
            cx.lineTo(19.5 * u, 16 * u);
            cx.stroke();
            break;
          }
          case "heart": {
            cx.beginPath();
            cx.moveTo(12 * u, 19.2 * u);
            cx.bezierCurveTo(5.2 * u, 14.4 * u, 4.2 * u, 9.2 * u, 7.2 * u, 6.6 * u);
            cx.bezierCurveTo(9.2 * u, 4.9 * u, 11.4 * u, 6.2 * u, 12 * u, 7.8 * u);
            cx.bezierCurveTo(12.6 * u, 6.2 * u, 14.8 * u, 4.9 * u, 16.8 * u, 6.6 * u);
            cx.bezierCurveTo(19.8 * u, 9.2 * u, 18.8 * u, 14.4 * u, 12 * u, 19.2 * u);
            cx.closePath();
            cx.stroke();
            break;
          }
          case "play": {
            cx.beginPath();
            cx.moveTo(7.5 * u, 5.5 * u);
            cx.lineTo(18.5 * u, 12 * u);
            cx.lineTo(7.5 * u, 18.5 * u);
            cx.closePath();
            cx.stroke();
            break;
          }
          case "sliders": {
            const ys = [6.5, 12, 17.5];
            const knobs = [9, 15.5, 10.5];
            for (let i = 0; i < 3; i++) {
              const y = ys[i] * u;
              const k = knobs[i] * u;
              cx.beginPath();
              cx.moveTo(4.5 * u, y);
              cx.lineTo(k - 2.3 * u, y);
              cx.moveTo(k + 2.3 * u, y);
              cx.lineTo(19.5 * u, y);
              cx.stroke();
              cx.beginPath();
              cx.arc(k, y, 2.2 * u, 0, Math.PI * 2);
              cx.stroke();
            }
            break;
          }
          case "sidebar": {
            cx.beginPath();
            cx.roundRect(4 * u, 5 * u, 16 * u, 14 * u, 3 * u);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(10.5 * u, 5 * u);
            cx.lineTo(10.5 * u, 19 * u);
            cx.moveTo(6.5 * u, 9 * u);
            cx.lineTo(8.3 * u, 9 * u);
            cx.moveTo(6.5 * u, 12 * u);
            cx.lineTo(8.3 * u, 12 * u);
            cx.moveTo(6.5 * u, 15 * u);
            cx.lineTo(8.3 * u, 15 * u);
            cx.stroke();
            break;
          }
          case "unfold": {
            cx.lineWidth = 2.0 * u;
            cx.beginPath();
            cx.moveTo(7.5 * u, 10 * u);
            cx.lineTo(12 * u, 5.5 * u);
            cx.lineTo(16.5 * u, 10 * u);
            cx.moveTo(7.5 * u, 14 * u);
            cx.lineTo(12 * u, 18.5 * u);
            cx.lineTo(16.5 * u, 14 * u);
            cx.stroke();
            break;
          }
          case "plus": {
            cx.lineWidth = 1.9 * u;
            cx.beginPath();
            cx.moveTo(12 * u, 5.5 * u);
            cx.lineTo(12 * u, 18.5 * u);
            cx.moveTo(5.5 * u, 12 * u);
            cx.lineTo(18.5 * u, 12 * u);
            cx.stroke();
            break;
          }
          case "close": {
            cx.lineWidth = 1.9 * u;
            cx.beginPath();
            cx.moveTo(6.5 * u, 6.5 * u);
            cx.lineTo(17.5 * u, 17.5 * u);
            cx.moveTo(17.5 * u, 6.5 * u);
            cx.lineTo(6.5 * u, 17.5 * u);
            cx.stroke();
            break;
          }
        }
      }}
    />
  );
}
