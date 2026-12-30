/**
 * Crisp Canvas vector glyphs for Ptilo Local Ranking controls.
 */

import { Canvas } from "nsh";

export type PtiloRankingGlyphName =
  | "refresh"
  | "pause"
  | "play"
  | "download"
  | "sort"
  | "calendar"
  | "filter"
  | "chevronDown"
  | "more"
  | "search"
  | "bookmark"
  | "stack"
  | "close";

export function PtiloRankingGlyph(props: {
  name: PtiloRankingGlyphName;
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
          case "refresh": {
            ctx.lineWidth = 2.0 * u;
            ctx.beginPath();
            ctx.arc(12 * u, 12 * u, 6.8 * u, Math.PI * 0.15, Math.PI * 1.75);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(15.2 * u, 5.2 * u);
            ctx.lineTo(18.8 * u, 7.2 * u);
            ctx.lineTo(15.8 * u, 10.2 * u);
            ctx.stroke();
            break;
          }
          case "pause": {
            ctx.fillRect(7.5 * u, 5.5 * u, 3.2 * u, 13 * u);
            ctx.fillRect(13.3 * u, 5.5 * u, 3.2 * u, 13 * u);
            break;
          }
          case "play": {
            ctx.beginPath();
            ctx.moveTo(8 * u, 5.5 * u);
            ctx.lineTo(18.5 * u, 12 * u);
            ctx.lineTo(8 * u, 18.5 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "download": {
            ctx.lineWidth = 2.0 * u;
            ctx.beginPath();
            ctx.moveTo(12 * u, 4.5 * u);
            ctx.lineTo(12 * u, 15.2 * u);
            ctx.moveTo(8 * u, 11.4 * u);
            ctx.lineTo(12 * u, 15.4 * u);
            ctx.lineTo(16 * u, 11.4 * u);
            ctx.moveTo(5.5 * u, 18.8 * u);
            ctx.lineTo(18.5 * u, 18.8 * u);
            ctx.stroke();
            break;
          }
          case "sort": {
            ctx.lineWidth = 2.0 * u;
            ctx.beginPath();
            ctx.moveTo(4.5 * u, 7.2 * u);
            ctx.lineTo(19.5 * u, 7.2 * u);
            ctx.moveTo(4.5 * u, 12 * u);
            ctx.lineTo(15 * u, 12 * u);
            ctx.moveTo(4.5 * u, 16.8 * u);
            ctx.lineTo(10.5 * u, 16.8 * u);
            ctx.stroke();
            break;
          }
          case "calendar": {
            ctx.lineWidth = 1.9 * u;
            ctx.beginPath();
            ctx.roundRect(4.5 * u, 6.2 * u, 15 * u, 13.5 * u, 2.5 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(4.5 * u, 10.6 * u);
            ctx.lineTo(19.5 * u, 10.6 * u);
            ctx.moveTo(8.5 * u, 4.2 * u);
            ctx.lineTo(8.5 * u, 7.5 * u);
            ctx.moveTo(15.5 * u, 4.2 * u);
            ctx.lineTo(15.5 * u, 7.5 * u);
            ctx.stroke();
            break;
          }
          case "filter": {
            ctx.lineWidth = 1.9 * u;
            ctx.beginPath();
            ctx.moveTo(4.5 * u, 6.5 * u);
            ctx.lineTo(19.5 * u, 6.5 * u);
            ctx.lineTo(14 * u, 12.8 * u);
            ctx.lineTo(14 * u, 18.2 * u);
            ctx.lineTo(10 * u, 16.5 * u);
            ctx.lineTo(10 * u, 12.8 * u);
            ctx.closePath();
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
          case "more": {
            for (const x of [6.5, 12, 17.5]) {
              ctx.beginPath();
              ctx.arc(x * u, 12 * u, 1.55 * u, 0, Math.PI * 2);
              ctx.fill();
            }
            break;
          }
          case "search": {
            ctx.lineWidth = 2.0 * u;
            ctx.beginPath();
            ctx.arc(11 * u, 11 * u, 6 * u, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(15.5 * u, 15.5 * u);
            ctx.lineTo(19.5 * u, 19.5 * u);
            ctx.stroke();
            break;
          }
          case "bookmark": {
            ctx.beginPath();
            ctx.moveTo(6.5 * u, 4.5 * u);
            ctx.lineTo(17.5 * u, 4.5 * u);
            ctx.quadraticCurveTo(19 * u, 4.5 * u, 19 * u, 6 * u);
            ctx.lineTo(19 * u, 19.5 * u);
            ctx.lineTo(12 * u, 15.2 * u);
            ctx.lineTo(5 * u, 19.5 * u);
            ctx.lineTo(5 * u, 6 * u);
            ctx.quadraticCurveTo(5 * u, 4.5 * u, 6.5 * u, 4.5 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "stack": {
            ctx.lineWidth = 1.8 * u;
            ctx.beginPath();
            ctx.roundRect(4.5 * u, 5.5 * u, 15 * u, 13 * u, 2.5 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(8 * u, 10 * u);
            ctx.lineTo(16 * u, 10 * u);
            ctx.moveTo(8 * u, 14 * u);
            ctx.lineTo(13 * u, 14 * u);
            ctx.stroke();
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
        }
      }}
    />
  );
}
