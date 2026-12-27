/**
 * Canvas-drawn vector icons for Group G adapters (downloads, quick_review, web_media, gesture).
 * Replaces Material Icons / AppGlyphs without raw Unicode/emoji glyphs.
 */

import { Canvas } from "nsh";

export type DownloadGlyphName =
  | "image"
  | "downloading"
  | "done"
  | "error"
  | "history"
  | "speed"
  | "storage"
  | "group"
  | "retry"
  | "cancel"
  | "pause"
  | "play"
  | "open"
  | "trash"
  | "search"
  | "close"
  | "check"
  | "more"
  | "globe"
  | "video"
  | "layers"
  | "sliders"
  | "gesture";

export function DownloadGlyph(props: {
  readonly name: DownloadGlyphName | (() => DownloadGlyphName);
  readonly size?: number;
  readonly color: string | (() => string);
}) {
  const sz = props.size ?? 16;
  const resolveName = () =>
    typeof props.name === "function" ? props.name() : props.name;
  const resolveColor = () =>
    typeof props.color === "function" ? props.color() : props.color;

  return (
    <Canvas
      style={{ width: sz, height: sz }}
      draw={(cx, box) => {
        const w = box.width;
        const h = box.height;
        const c = w / 2;
        const m = h / 2;
        const r = Math.min(w, h) * 0.38;
        const col = resolveColor();
        cx.strokeStyle = col;
        cx.fillStyle = col;
        cx.lineWidth = Math.max(1.4, Math.min(w, h) * 0.11);
        cx.lineCap = "round";
        cx.lineJoin = "round";
        const kind = resolveName();

        if (kind === "image") {
          cx.strokeRect(c - r, m - r * 0.85, r * 2, r * 1.7);
          cx.beginPath();
          cx.moveTo(c - r * 0.7, m + r * 0.6);
          cx.lineTo(c - r * 0.15, m - r * 0.05);
          cx.lineTo(c + r * 0.25, m + r * 0.35);
          cx.lineTo(c + r * 0.55, m + r * 0.05);
          cx.lineTo(c + r * 0.85, m + r * 0.6);
          cx.stroke();
        } else if (kind === "downloading") {
          cx.beginPath();
          cx.arc(c, m, r, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c, m - r * 0.5);
          cx.lineTo(c, m + r * 0.45);
          cx.moveTo(c - r * 0.38, m + r * 0.1);
          cx.lineTo(c, m + r * 0.48);
          cx.lineTo(c + r * 0.38, m + r * 0.1);
          cx.stroke();
        } else if (kind === "done" || kind === "check") {
          cx.beginPath();
          cx.moveTo(c - r * 0.7, m);
          cx.lineTo(c - r * 0.15, m + r * 0.55);
          cx.lineTo(c + r * 0.75, m - r * 0.55);
          cx.stroke();
        } else if (kind === "error") {
          cx.beginPath();
          cx.arc(c, m, r, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c, m - r * 0.45);
          cx.lineTo(c, m + r * 0.15);
          cx.stroke();
          cx.beginPath();
          cx.arc(c, m + r * 0.52, Math.max(1, r * 0.13), 0, Math.PI * 2);
          cx.fill();
        } else if (kind === "history") {
          cx.beginPath();
          cx.arc(c, m, r, -Math.PI * 0.85, Math.PI * 0.9);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c, m - r * 0.5);
          cx.lineTo(c, m + r * 0.05);
          cx.lineTo(c + r * 0.42, m + r * 0.25);
          cx.stroke();
        } else if (kind === "speed") {
          cx.beginPath();
          cx.arc(c, m + r * 0.15, r, Math.PI, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c, m + r * 0.15);
          cx.lineTo(c + r * 0.52, m - r * 0.42);
          cx.stroke();
        } else if (kind === "storage") {
          cx.strokeRect(c - r * 0.8, m - r * 0.9, r * 1.6, r * 1.8);
          cx.beginPath();
          cx.moveTo(c - r * 0.45, m + r * 0.3);
          cx.lineTo(c + r * 0.45, m + r * 0.3);
          cx.stroke();
        } else if (kind === "group" || kind === "layers") {
          cx.beginPath();
          cx.moveTo(c - r * 0.85, m - r * 0.45);
          cx.lineTo(c + r * 0.85, m - r * 0.45);
          cx.moveTo(c - r * 0.85, m);
          cx.lineTo(c + r * 0.85, m);
          cx.moveTo(c - r * 0.85, m + r * 0.45);
          cx.lineTo(c + r * 0.85, m + r * 0.45);
          cx.stroke();
        } else if (kind === "retry") {
          cx.beginPath();
          cx.arc(c, m, r * 0.88, -Math.PI * 0.2, Math.PI * 1.45);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c + r * 0.45, m - r * 0.95);
          cx.lineTo(c + r * 0.72, m - r * 0.45);
          cx.lineTo(c + r * 0.2, m - r * 0.38);
          cx.stroke();
        } else if (kind === "cancel" || kind === "close") {
          cx.beginPath();
          cx.moveTo(c - r * 0.65, m - r * 0.65);
          cx.lineTo(c + r * 0.65, m + r * 0.65);
          cx.moveTo(c + r * 0.65, m - r * 0.65);
          cx.lineTo(c - r * 0.65, m + r * 0.65);
          cx.stroke();
        } else if (kind === "pause") {
          cx.beginPath();
          cx.moveTo(c - r * 0.38, m - r * 0.65);
          cx.lineTo(c - r * 0.38, m + r * 0.65);
          cx.moveTo(c + r * 0.38, m - r * 0.65);
          cx.lineTo(c + r * 0.38, m + r * 0.65);
          cx.stroke();
        } else if (kind === "play") {
          cx.beginPath();
          cx.moveTo(c - r * 0.45, m - r * 0.68);
          cx.lineTo(c + r * 0.72, m);
          cx.lineTo(c - r * 0.45, m + r * 0.68);
          cx.closePath();
          cx.fill();
        } else if (kind === "open") {
          cx.beginPath();
          cx.moveTo(c - r * 0.1, m - r * 0.75);
          cx.lineTo(c - r * 0.75, m - r * 0.75);
          cx.lineTo(c - r * 0.75, m + r * 0.75);
          cx.lineTo(c + r * 0.75, m + r * 0.75);
          cx.lineTo(c + r * 0.75, m + r * 0.1);
          cx.moveTo(c + r * 0.15, m - r * 0.75);
          cx.lineTo(c + r * 0.75, m - r * 0.75);
          cx.lineTo(c + r * 0.75, m - r * 0.15);
          cx.moveTo(c + r * 0.75, m - r * 0.75);
          cx.lineTo(c - r * 0.1, m + r * 0.1);
          cx.stroke();
        } else if (kind === "trash") {
          cx.beginPath();
          cx.moveTo(c - r * 0.75, m - r * 0.5);
          cx.lineTo(c + r * 0.75, m - r * 0.5);
          cx.moveTo(c - r * 0.55, m - r * 0.5);
          cx.lineTo(c - r * 0.45, m + r * 0.8);
          cx.lineTo(c + r * 0.45, m + r * 0.8);
          cx.lineTo(c + r * 0.55, m - r * 0.5);
          cx.stroke();
        } else if (kind === "search") {
          cx.beginPath();
          cx.arc(c - r * 0.15, m - r * 0.15, r * 0.62, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c + r * 0.3, m + r * 0.3);
          cx.lineTo(c + r * 0.85, m + r * 0.85);
          cx.stroke();
        } else if (kind === "more") {
          for (const dx of [-r * 0.6, 0, r * 0.6]) {
            cx.beginPath();
            cx.arc(c + dx, m, Math.max(1.2, r * 0.18), 0, Math.PI * 2);
            cx.fill();
          }
        } else if (kind === "globe") {
          cx.beginPath();
          cx.arc(c, m, r, 0, Math.PI * 2);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c - r, m);
          cx.lineTo(c + r, m);
          cx.moveTo(c, m - r);
          cx.lineTo(c, m + r);
          cx.stroke();
        } else if (kind === "video") {
          cx.strokeRect(c - r * 0.85, m - r * 0.65, r * 1.7, r * 1.3);
          cx.beginPath();
          cx.moveTo(c - r * 0.2, m - r * 0.32);
          cx.lineTo(c + r * 0.42, m);
          cx.lineTo(c - r * 0.2, m + r * 0.32);
          cx.closePath();
          cx.fill();
        } else if (kind === "sliders") {
          cx.beginPath();
          cx.moveTo(c - r * 0.85, m - r * 0.45);
          cx.lineTo(c + r * 0.85, m - r * 0.45);
          cx.moveTo(c - r * 0.85, m + r * 0.45);
          cx.lineTo(c + r * 0.85, m + r * 0.45);
          cx.stroke();
          cx.beginPath();
          cx.arc(c - r * 0.2, m - r * 0.45, r * 0.22, 0, Math.PI * 2);
          cx.arc(c + r * 0.3, m + r * 0.45, r * 0.22, 0, Math.PI * 2);
          cx.fill();
        } else if (kind === "gesture") {
          cx.beginPath();
          cx.arc(c, m, r * 0.82, Math.PI * 0.25, Math.PI * 1.85);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(c + r * 0.5, m - r * 0.55);
          cx.lineTo(c + r * 0.85, m - r * 0.2);
          cx.lineTo(c + r * 0.42, m - r * 0.12);
          cx.stroke();
        }
      }}
    />
  );
}
