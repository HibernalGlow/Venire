/**
 * Compact vector icons dedicated to `PtiloSearchBoardView`.
 */

import { Canvas } from "nsh";

export type SearchIconKind =
  | "clover"
  | "search"
  | "local"
  | "listLocal"
  | "translate"
  | "chevron"
  | "user"
  | "sliders"
  | "grid"
  | "dashboard"
  | "moreH"
  | "moreV"
  | "back"
  | "image"
  | "palette"
  | "book"
  | "bolt"
  | "sparkle"
  | "tune"
  | "globe"
  | "bookmark"
  | "bookmarkFilled"
  | "category"
  | "timeline"
  | "refresh"
  | "check"
  | "close"
  | "eyeOff"
  | "hash"
  | "role"
  | "design"
  | "tag"
  | "panel";

export function SearchIcon(props: {
  kind: SearchIconKind;
  color: string;
  size?: number;
}) {
  const s = () => props.size ?? 16;
  return (
    <Canvas
      style={{ width: s(), height: s() }}
      draw={(ctx: any, sz: { width: number; height: number }) => {
        const w = sz.width;
        const h = sz.height;
        ctx.strokeStyle = props.color;
        ctx.fillStyle = props.color;
        ctx.lineWidth = Math.max(1.4, w * 0.105);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const cx = w / 2;
        const cy = h / 2;
        const k = props.kind;

        if (k === "clover") {
          const r = w * 0.22;
          const d = w * 0.17;
          ctx.beginPath();
          ctx.arc(cx, cy - d, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy + d, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx - d, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + d, cy, r, 0, Math.PI * 2);
          ctx.fill();
          return;
        }
        if (k === "search") {
          ctx.beginPath();
          ctx.arc(w * 0.44, h * 0.44, w * 0.26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w * 0.64, h * 0.64);
          ctx.lineTo(w * 0.84, h * 0.84);
          ctx.stroke();
          return;
        }
        if (k === "listLocal") {
          for (const y of [0.28, 0.5, 0.72]) {
            ctx.beginPath();
            ctx.moveTo(w * 0.2, h * y);
            ctx.lineTo(w * 0.8, h * y);
            ctx.stroke();
          }
          return;
        }
        if (k === "local") {
          ctx.beginPath();
          ctx.arc(cx, h * 0.42, w * 0.24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, h * 0.42, w * 0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.66);
          ctx.lineTo(cx, h * 0.86);
          ctx.stroke();
          return;
        }
        if (k === "bolt") {
          ctx.beginPath();
          ctx.moveTo(w * 0.56, h * 0.14);
          ctx.lineTo(w * 0.26, h * 0.54);
          ctx.lineTo(w * 0.5, h * 0.54);
          ctx.lineTo(w * 0.44, h * 0.86);
          ctx.lineTo(w * 0.74, h * 0.46);
          ctx.lineTo(w * 0.5, h * 0.46);
          ctx.closePath();
          ctx.fill();
          return;
        }
        if (k === "palette" || k === "image") {
          ctx.beginPath();
          ctx.roundRect(w * 0.16, h * 0.18, w * 0.68, h * 0.64, w * 0.12);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w * 0.36, h * 0.38, w * 0.07, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(w * 0.24, h * 0.72);
          ctx.lineTo(w * 0.46, h * 0.5);
          ctx.lineTo(w * 0.6, h * 0.62);
          ctx.lineTo(w * 0.74, h * 0.46);
          ctx.lineTo(w * 0.82, h * 0.72);
          ctx.stroke();
          return;
        }
        if (k === "book") {
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.24);
          ctx.lineTo(w * 0.18, h * 0.2);
          ctx.lineTo(w * 0.18, h * 0.76);
          ctx.lineTo(cx, h * 0.82);
          ctx.lineTo(w * 0.82, h * 0.76);
          ctx.lineTo(w * 0.82, h * 0.2);
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.24);
          ctx.lineTo(cx, h * 0.82);
          ctx.stroke();
          return;
        }
        if (k === "category") {
          const r = w * 0.14;
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.18);
          ctx.lineTo(w * 0.66, h * 0.44);
          ctx.lineTo(w * 0.34, h * 0.44);
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w * 0.32, h * 0.7, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeRect(w * 0.56, h * 0.56, w * 0.26, h * 0.26);
          return;
        }
        if (k === "timeline") {
          ctx.beginPath();
          ctx.moveTo(w * 0.16, h * 0.74);
          ctx.lineTo(w * 0.38, h * 0.52);
          ctx.lineTo(w * 0.56, h * 0.62);
          ctx.lineTo(w * 0.84, h * 0.28);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w * 0.66, h * 0.28);
          ctx.lineTo(w * 0.84, h * 0.28);
          ctx.lineTo(w * 0.84, h * 0.46);
          ctx.stroke();
          return;
        }
        if (k === "chevron") {
          ctx.beginPath();
          ctx.moveTo(w * 0.25, h * 0.36);
          ctx.lineTo(cx, h * 0.66);
          ctx.lineTo(w * 0.75, h * 0.36);
          ctx.stroke();
          return;
        }
        if (k === "back") {
          ctx.beginPath();
          ctx.moveTo(w * 0.78, cy);
          ctx.lineTo(w * 0.22, cy);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w * 0.46, h * 0.26);
          ctx.lineTo(w * 0.22, cy);
          ctx.lineTo(w * 0.46, h * 0.74);
          ctx.stroke();
          return;
        }
        if (k === "check") {
          ctx.beginPath();
          ctx.moveTo(w * 0.22, h * 0.52);
          ctx.lineTo(w * 0.42, h * 0.72);
          ctx.lineTo(w * 0.8, h * 0.28);
          ctx.stroke();
          return;
        }
        if (k === "close") {
          ctx.beginPath();
          ctx.moveTo(w * 0.26, h * 0.26);
          ctx.lineTo(w * 0.74, h * 0.74);
          ctx.moveTo(w * 0.74, h * 0.26);
          ctx.lineTo(w * 0.26, h * 0.74);
          ctx.stroke();
          return;
        }
        if (k === "refresh") {
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.28, Math.PI * 0.25, Math.PI * 1.85);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w * 0.68, h * 0.2);
          ctx.lineTo(w * 0.78, h * 0.34);
          ctx.lineTo(w * 0.6, h * 0.36);
          ctx.stroke();
          return;
        }
        if (k === "sliders" || k === "tune") {
          for (const [y, x] of [
            [0.3, 0.36],
            [0.5, 0.66],
            [0.7, 0.42],
          ]) {
            ctx.beginPath();
            ctx.moveTo(w * 0.16, h * y);
            ctx.lineTo(w * 0.84, h * y);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(w * x, h * y, w * 0.08, 0, Math.PI * 2);
            ctx.fill();
          }
          return;
        }
        if (k === "bookmark" || k === "bookmarkFilled") {
          ctx.beginPath();
          ctx.moveTo(w * 0.28, h * 0.18);
          ctx.lineTo(w * 0.72, h * 0.18);
          ctx.lineTo(w * 0.72, h * 0.84);
          ctx.lineTo(cx, h * 0.64);
          ctx.lineTo(w * 0.28, h * 0.84);
          ctx.closePath();
          if (k === "bookmarkFilled") ctx.fill();
          else ctx.stroke();
          return;
        }
        if (k === "hash") {
          ctx.beginPath();
          ctx.moveTo(w * 0.22, h * 0.38);
          ctx.lineTo(w * 0.78, h * 0.38);
          ctx.moveTo(w * 0.2, h * 0.64);
          ctx.lineTo(w * 0.76, h * 0.64);
          ctx.moveTo(w * 0.42, h * 0.18);
          ctx.lineTo(w * 0.34, h * 0.82);
          ctx.moveTo(w * 0.68, h * 0.18);
          ctx.lineTo(w * 0.6, h * 0.82);
          ctx.stroke();
          return;
        }
        if (k === "role" || k === "user") {
          ctx.beginPath();
          ctx.arc(cx, h * 0.34, w * 0.16, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, h * 0.84, w * 0.28, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
          return;
        }
        if (k === "grid" || k === "dashboard") {
          const pad = w * 0.18;
          const box = w * 0.26;
          ctx.strokeRect(pad, pad, box, box);
          ctx.strokeRect(w - pad - box, pad, box, box);
          ctx.strokeRect(pad, h - pad - box, box, box);
          ctx.strokeRect(w - pad - box, h - pad - box, box, box);
          return;
        }
        if (k === "moreH") {
          for (const x of [0.24, 0.5, 0.76]) {
            ctx.beginPath();
            ctx.arc(w * x, cy, w * 0.08, 0, Math.PI * 2);
            ctx.fill();
          }
          return;
        }
        if (k === "moreV") {
          for (const y of [0.24, 0.5, 0.76]) {
            ctx.beginPath();
            ctx.arc(cx, h * y, w * 0.08, 0, Math.PI * 2);
            ctx.fill();
          }
          return;
        }
        if (k === "eyeOff") {
          ctx.beginPath();
          ctx.moveTo(w * 0.2, h * 0.2);
          ctx.lineTo(w * 0.8, h * 0.8);
          ctx.moveTo(w * 0.18, cy);
          ctx.quadraticCurveTo(cx, h * 0.24, w * 0.82, cy);
          ctx.stroke();
          return;
        }
        if (k === "panel") {
          ctx.strokeRect(w * 0.16, h * 0.18, w * 0.68, h * 0.64);
          ctx.beginPath();
          ctx.moveTo(w * 0.42, h * 0.18);
          ctx.lineTo(w * 0.42, h * 0.82);
          ctx.stroke();
          return;
        }
        if (k === "globe") {
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w * 0.16, cy);
          ctx.lineTo(w * 0.84, cy);
          ctx.stroke();
          return;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, w * 0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, w * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }}
    />
  );
}
