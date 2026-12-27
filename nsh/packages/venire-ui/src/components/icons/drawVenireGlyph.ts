/**
 * Shared 24×24 vector glyph renderer for `@venire/ui` components (`chrome/`,
 * `search_workspace/`, `icons/`). Centralizes path definitions so overlapping
 * glyphs (`search`, `sparkle`, `close`, `heart`, etc.) have a single source of truth.
 */

import type { CanvasRenderingContext2D } from "nsh";

export type SharedGlyphName =
  | "apps"
  | "sparkle"
  | "leaderboard"
  | "layers"
  | "search"
  | "refresh"
  | "settings"
  | "list"
  | "edit"
  | "more"
  | "heart"
  | "play"
  | "tag"
  | "palette"
  | "person"
  | "book"
  | "link"
  | "chevronDown"
  | "close"
  | "tune"
  | "bookmarkAdd"
  | "hub"
  | "globe"
  | "dedupe"
  | "add";

/** Draw crisp 24×24-grid vector glyph centered at `(cxCenter, cyCenter)`. */
export function drawVenireGlyph(
  cx: CanvasRenderingContext2D,
  name: SharedGlyphName,
  cxCenter: number,
  cyCenter: number,
  iconSize: number,
  color: string,
  filled = false,
): void {
  const u = iconSize / 24;
  cx.save();
  cx.translate(cxCenter - iconSize / 2, cyCenter - iconSize / 2);
  cx.strokeStyle = color;
  cx.fillStyle = color;
  cx.lineWidth = 1.8 * u;
  cx.lineCap = "round";
  cx.lineJoin = "round";

  switch (name) {
    case "apps": {
      const coords = [6, 12, 18];
      const r = 1.9 * u;
      for (const y of coords) {
        for (const x of coords) {
          cx.beginPath();
          cx.arc(x * u, y * u, r, 0, Math.PI * 2);
          cx.fill();
        }
      }
      break;
    }
    case "sparkle": {
      cx.beginPath();
      cx.moveTo(10.5 * u, 4.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 17.5 * u, 11.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 18.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 3.5 * u, 11.5 * u);
      cx.quadraticCurveTo(10.5 * u, 11.5 * u, 10.5 * u, 4.5 * u);
      cx.closePath();
      if (filled) cx.fill();
      else cx.stroke();
      cx.beginPath();
      cx.moveTo(18 * u, 3.5 * u);
      cx.lineTo(18 * u, 7.5 * u);
      cx.moveTo(16 * u, 5.5 * u);
      cx.lineTo(20 * u, 5.5 * u);
      cx.stroke();
      break;
    }
    case "leaderboard": {
      cx.beginPath();
      cx.roundRect(4.5 * u, 10 * u, 4 * u, 9.5 * u, 1.2 * u);
      cx.roundRect(10 * u, 5 * u, 4 * u, 14.5 * u, 1.2 * u);
      cx.roundRect(15.5 * u, 13 * u, 4 * u, 6.5 * u, 1.2 * u);
      if (filled) cx.fill();
      else cx.stroke();
      break;
    }
    case "layers": {
      cx.beginPath();
      cx.moveTo(12 * u, 4.5 * u);
      cx.lineTo(19.5 * u, 8.5 * u);
      cx.lineTo(12 * u, 12.5 * u);
      cx.lineTo(4.5 * u, 8.5 * u);
      cx.closePath();
      if (filled) cx.fill();
      else cx.stroke();
      cx.beginPath();
      cx.moveTo(4.5 * u, 12.5 * u);
      cx.lineTo(12 * u, 16.5 * u);
      cx.lineTo(19.5 * u, 12.5 * u);
      cx.moveTo(4.5 * u, 16.2 * u);
      cx.lineTo(12 * u, 20.2 * u);
      cx.lineTo(19.5 * u, 16.2 * u);
      cx.stroke();
      break;
    }
    case "search": {
      cx.beginPath();
      cx.arc(10.8 * u, 10.8 * u, 5.9 * u, 0, Math.PI * 2);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(15.3 * u, 15.3 * u);
      cx.lineTo(19.5 * u, 19.5 * u);
      cx.stroke();
      break;
    }
    case "refresh": {
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 6.8 * u, -Math.PI * 0.78, Math.PI * 0.82);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(15.8 * u, 4.4 * u);
      cx.lineTo(17.6 * u, 7.6 * u);
      cx.lineTo(14.0 * u, 7.8 * u);
      cx.stroke();
      break;
    }
    case "settings": {
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 3.2 * u, 0, Math.PI * 2);
      cx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        cx.beginPath();
        cx.moveTo((12 + Math.cos(a) * 5.2) * u, (12 + Math.sin(a) * 5.2) * u);
        cx.lineTo((12 + Math.cos(a) * 8.2) * u, (12 + Math.sin(a) * 8.2) * u);
        cx.stroke();
      }
      break;
    }
    case "list": {
      for (const y of [7, 12, 17]) {
        cx.beginPath();
        cx.moveTo(5 * u, y * u);
        cx.lineTo(19 * u, y * u);
        cx.stroke();
      }
      break;
    }
    case "edit": {
      cx.beginPath();
      cx.moveTo(5 * u, 19 * u);
      cx.lineTo(8.5 * u, 18.2 * u);
      cx.lineTo(18.5 * u, 8.2 * u);
      cx.lineTo(15.8 * u, 5.5 * u);
      cx.lineTo(5.8 * u, 15.5 * u);
      cx.closePath();
      cx.stroke();
      break;
    }
    case "more": {
      for (const x of [6.5, 12, 17.5]) {
        cx.beginPath();
        cx.arc(x * u, 12 * u, 1.5 * u, 0, Math.PI * 2);
        cx.fill();
      }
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
      if (filled) cx.fill();
      else cx.stroke();
      break;
    }
    case "play": {
      cx.beginPath();
      cx.moveTo(7.5 * u, 5.5 * u);
      cx.lineTo(18.5 * u, 12 * u);
      cx.lineTo(7.5 * u, 18.5 * u);
      cx.closePath();
      if (filled) cx.fill();
      else cx.stroke();
      break;
    }
    case "tag": {
      cx.beginPath();
      cx.moveTo(4.5 * u, 12.2 * u);
      cx.lineTo(12.2 * u, 4.5 * u);
      cx.lineTo(19.5 * u, 4.5 * u);
      cx.lineTo(19.5 * u, 11.8 * u);
      cx.lineTo(11.8 * u, 19.5 * u);
      cx.closePath();
      cx.stroke();
      cx.beginPath();
      cx.arc(15.6 * u, 8.4 * u, 1.3 * u, 0, Math.PI * 2);
      cx.fill();
      break;
    }
    case "palette": {
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 7.2 * u, 0, Math.PI * 2);
      cx.stroke();
      for (const [dx, dy] of [
        [9.2, 10],
        [13.6, 8.8],
        [15.2, 12.8],
      ]) {
        cx.beginPath();
        cx.arc(dx * u, dy * u, 1.15 * u, 0, Math.PI * 2);
        cx.fill();
      }
      break;
    }
    case "person": {
      cx.beginPath();
      cx.arc(12 * u, 8.2 * u, 3.2 * u, 0, Math.PI * 2);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(5.8 * u, 19.2 * u);
      cx.quadraticCurveTo(12 * u, 13.0 * u, 18.2 * u, 19.2 * u);
      cx.stroke();
      break;
    }
    case "book": {
      cx.beginPath();
      cx.roundRect(5.2 * u, 5.0 * u, 13.6 * u, 14.0 * u, 2.0 * u);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(9.2 * u, 5.0 * u);
      cx.lineTo(9.2 * u, 19.0 * u);
      cx.stroke();
      break;
    }
    case "link": {
      cx.beginPath();
      cx.roundRect(4.2 * u, 8.6 * u, 9.0 * u, 6.8 * u, 3.4 * u);
      cx.stroke();
      cx.beginPath();
      cx.roundRect(10.8 * u, 8.6 * u, 9.0 * u, 6.8 * u, 3.4 * u);
      cx.stroke();
      break;
    }
    case "chevronDown": {
      cx.beginPath();
      cx.moveTo(7.2 * u, 9.8 * u);
      cx.lineTo(12 * u, 14.6 * u);
      cx.lineTo(16.8 * u, 9.8 * u);
      cx.stroke();
      break;
    }
    case "close": {
      cx.beginPath();
      cx.moveTo(7.5 * u, 7.5 * u);
      cx.lineTo(16.5 * u, 16.5 * u);
      cx.moveTo(16.5 * u, 7.5 * u);
      cx.lineTo(7.5 * u, 16.5 * u);
      cx.stroke();
      break;
    }
    case "tune": {
      cx.beginPath();
      cx.moveTo(4.5 * u, 8 * u);
      cx.lineTo(19.5 * u, 8 * u);
      cx.moveTo(4.5 * u, 16 * u);
      cx.lineTo(19.5 * u, 16 * u);
      cx.stroke();
      cx.beginPath();
      cx.arc(9.5 * u, 8 * u, 2.2 * u, 0, Math.PI * 2);
      cx.fill();
      cx.beginPath();
      cx.arc(14.5 * u, 16 * u, 2.2 * u, 0, Math.PI * 2);
      cx.fill();
      break;
    }
    case "bookmarkAdd": {
      cx.beginPath();
      cx.moveTo(6.5 * u, 5.0 * u);
      cx.lineTo(17.5 * u, 5.0 * u);
      cx.lineTo(17.5 * u, 19.5 * u);
      cx.lineTo(12 * u, 15.6 * u);
      cx.lineTo(6.5 * u, 19.5 * u);
      cx.closePath();
      cx.stroke();
      cx.beginPath();
      cx.moveTo(12 * u, 8.2 * u);
      cx.lineTo(12 * u, 12.6 * u);
      cx.moveTo(9.8 * u, 10.4 * u);
      cx.lineTo(14.2 * u, 10.4 * u);
      cx.stroke();
      break;
    }
    case "hub": {
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 2.4 * u, 0, Math.PI * 2);
      cx.fill();
      for (const [nx, ny] of [
        [6.5, 7],
        [17.5, 7],
        [12, 18.5],
      ]) {
        cx.beginPath();
        cx.moveTo(12 * u, 12 * u);
        cx.lineTo(nx * u, ny * u);
        cx.stroke();
        cx.beginPath();
        cx.arc(nx * u, ny * u, 1.8 * u, 0, Math.PI * 2);
        cx.fill();
      }
      break;
    }
    case "globe": {
      cx.beginPath();
      cx.arc(12 * u, 12 * u, 7.2 * u, 0, Math.PI * 2);
      cx.stroke();
      cx.beginPath();
      cx.moveTo(4.8 * u, 12 * u);
      cx.lineTo(19.2 * u, 12 * u);
      cx.moveTo(12 * u, 4.8 * u);
      cx.quadraticCurveTo(16.2 * u, 12 * u, 12 * u, 19.2 * u);
      cx.moveTo(12 * u, 4.8 * u);
      cx.quadraticCurveTo(7.8 * u, 12 * u, 12 * u, 19.2 * u);
      cx.stroke();
      break;
    }
    case "dedupe": {
      cx.beginPath();
      cx.roundRect(5 * u, 5 * u, 9.5 * u, 9.5 * u, 2 * u);
      cx.stroke();
      cx.beginPath();
      cx.roundRect(9.5 * u, 9.5 * u, 9.5 * u, 9.5 * u, 2 * u);
      cx.stroke();
      break;
    }
    case "add": {
      cx.beginPath();
      cx.moveTo(12 * u, 5.5 * u);
      cx.lineTo(12 * u, 18.5 * u);
      cx.moveTo(5.5 * u, 12 * u);
      cx.lineTo(18.5 * u, 12 * u);
      cx.stroke();
      break;
    }
  }
  cx.restore();
}
