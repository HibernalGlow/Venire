/**
 * Crisp Canvas vector glyphs for Ptilo Search Workspace controls.
 * Avoids platform font emoji / symbol drift between Flutter and NSH 0.11.
 */

import { Canvas } from "nsh";

export type PtiloSearchGlyphName =
  | "sparkle"
  | "search"
  | "chevronDown"
  | "tune"
  | "close"
  | "arrowRight"
  | "palette"
  | "person"
  | "book"
  | "tag";

export function PtiloSearchGlyph(props: {
  name: PtiloSearchGlyphName;
  size?: number;
  color: () => string;
}) {
  const sz = props.size ?? 16;
  return (
    <Canvas
      style={{ width: sz, height: sz }}
      draw={(ctx, size) => {
        const s = Math.min(size.width, size.height);
        const u = s / 24;
        const c = props.color();
        ctx.clearRect(0, 0, size.width, size.height);
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        switch (props.name) {
          case "search": {
            ctx.lineWidth = 2.0 * u;
            ctx.beginPath();
            ctx.arc(11 * u, 11 * u, 6.2 * u, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(15.6 * u, 15.6 * u);
            ctx.lineTo(19.6 * u, 19.6 * u);
            ctx.stroke();
            break;
          }
          case "chevronDown": {
            ctx.lineWidth = 2.0 * u;
            ctx.beginPath();
            ctx.moveTo(7 * u, 9.5 * u);
            ctx.lineTo(12 * u, 14.5 * u);
            ctx.lineTo(17 * u, 9.5 * u);
            ctx.stroke();
            break;
          }
          case "sparkle": {
            ctx.beginPath();
            ctx.moveTo(12 * u, 3.2 * u);
            ctx.quadraticCurveTo(13.2 * u, 10.8 * u, 20.8 * u, 12 * u);
            ctx.quadraticCurveTo(13.2 * u, 13.2 * u, 12 * u, 20.8 * u);
            ctx.quadraticCurveTo(10.8 * u, 13.2 * u, 3.2 * u, 12 * u);
            ctx.quadraticCurveTo(10.8 * u, 10.8 * u, 12 * u, 3.2 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "tune": {
            ctx.lineWidth = 1.9 * u;
            ctx.beginPath();
            ctx.moveTo(4 * u, 7.5 * u);
            ctx.lineTo(20 * u, 7.5 * u);
            ctx.moveTo(4 * u, 16.5 * u);
            ctx.lineTo(20 * u, 16.5 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(9 * u, 7.5 * u, 2.2 * u, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(15 * u, 16.5 * u, 2.2 * u, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case "close": {
            ctx.lineWidth = 2.0 * u;
            ctx.beginPath();
            ctx.moveTo(7 * u, 7 * u);
            ctx.lineTo(17 * u, 17 * u);
            ctx.moveTo(17 * u, 7 * u);
            ctx.lineTo(7 * u, 17 * u);
            ctx.stroke();
            break;
          }
          case "arrowRight": {
            ctx.lineWidth = 2.1 * u;
            ctx.beginPath();
            ctx.moveTo(5.5 * u, 12 * u);
            ctx.lineTo(18 * u, 12 * u);
            ctx.moveTo(13 * u, 7 * u);
            ctx.lineTo(18 * u, 12 * u);
            ctx.lineTo(13 * u, 17 * u);
            ctx.stroke();
            break;
          }
          case "palette": {
            ctx.lineWidth = 1.9 * u;
            ctx.beginPath();
            ctx.arc(12 * u, 12 * u, 7.5 * u, 0, Math.PI * 2);
            ctx.stroke();
            const dots: [number, number][] = [
              [9 * u, 9.5 * u],
              [14.5 * u, 9 * u],
              [15.5 * u, 13.5 * u],
              [9.5 * u, 14.5 * u],
            ];
            for (const [dx, dy] of dots) {
              ctx.beginPath();
              ctx.arc(dx, dy, 1.3 * u, 0, Math.PI * 2);
              ctx.fill();
            }
            break;
          }
          case "person": {
            ctx.lineWidth = 1.9 * u;
            ctx.beginPath();
            ctx.arc(12 * u, 8.2 * u, 3.2 * u, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(12 * u, 18.8 * u, 6.2 * u, Math.PI * 1.12, Math.PI * 1.88);
            ctx.stroke();
            break;
          }
          case "book": {
            ctx.lineWidth = 1.8 * u;
            ctx.beginPath();
            ctx.moveTo(5 * u, 6.5 * u);
            ctx.lineTo(12 * u, 8 * u);
            ctx.lineTo(19 * u, 6.5 * u);
            ctx.lineTo(19 * u, 18 * u);
            ctx.lineTo(12 * u, 19.5 * u);
            ctx.lineTo(5 * u, 18 * u);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(12 * u, 8 * u);
            ctx.lineTo(12 * u, 19.5 * u);
            ctx.stroke();
            break;
          }
          case "tag": {
            ctx.lineWidth = 1.8 * u;
            ctx.beginPath();
            ctx.moveTo(5 * u, 12.2 * u);
            ctx.lineTo(12.2 * u, 5 * u);
            ctx.lineTo(18.5 * u, 5 * u);
            ctx.lineTo(18.5 * u, 11.3 * u);
            ctx.lineTo(11.3 * u, 18.5 * u);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(15 * u, 8.5 * u, 1.2 * u, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
        }
      }}
    />
  );
}
