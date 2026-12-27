/**
 * Vector site glyph renderer (`24x24` coordinate space) ported 1:1 from
 * `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart`.
 */

import { Canvas, type CanvasRenderingContext2D } from "nsh";

export interface PtiloSiteGlyphProps {
  readonly siteKey: string;
  readonly size?: number;
  readonly color: () => string;
  readonly detailColor?: () => string;
}

function drawRoundedPolyline(
  ctx: CanvasRenderingContext2D,
  pts: readonly [number, number][],
  u: number,
  radius: number,
) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * u, pts[0][1] * u);
  for (let i = 1; i < pts.length - 1; i++) {
    ctx.arcTo(
      pts[i][0] * u,
      pts[i][1] * u,
      pts[i + 1][0] * u,
      pts[i + 1][1] * u,
      radius * u,
    );
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0] * u, last[1] * u);
  ctx.stroke();
}

/**
 * `_gSiteDanbooru`: three stacked rounded cards from `ptilo_site_glyphs.dart:81-96`.
 */
function drawDanbooruGlyph(
  ctx: CanvasRenderingContext2D,
  size: number,
  strokeColor: string,
  detailColor: string,
) {
  const u = size / 24;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(1.3, 1.8 * u);
  ctx.strokeStyle = strokeColor;

  // Front rounded box: (3.8, 7.4) -> (15.8, 19.6), r=2.6
  ctx.beginPath();
  ctx.roundRect(3.8 * u, 7.4 * u, (15.8 - 3.8) * u, (19.6 - 7.4) * u, 2.6 * u);
  ctx.stroke();

  // Middle stacked card outline
  drawRoundedPolyline(
    ctx,
    [
      [7.4, 7.4],
      [7.4, 5.2],
      [18.6, 5.2],
      [18.6, 16.4],
      [15.8, 16.4],
    ],
    u,
    1.8,
  );

  // Back stacked card detail outline
  ctx.strokeStyle = detailColor;
  ctx.lineWidth = Math.max(1.1, 1.5 * u);
  drawRoundedPolyline(
    ctx,
    [
      [11.0, 5.2],
      [11.0, 3.6],
      [20.4, 3.6],
      [20.4, 13.0],
      [18.6, 13.0],
    ],
    u,
    1.4,
  );
}

export function PtiloSiteGlyph(props: PtiloSiteGlyphProps) {
  const size = props.size ?? 20;
  return (
    <Canvas
      style={{ width: size, height: size }}
      draw={(ctx, dim) => {
        const s = Math.min(dim.width, dim.height);
        const primary = props.color();
        const detail = props.detailColor ? props.detailColor() : primary;
        if (props.siteKey === "danbooru") {
          drawDanbooruGlyph(ctx, s, primary, detail);
          return;
        }
        // Generic rounded badge fallback for other archetypes
        const u = s / 24;
        ctx.strokeStyle = primary;
        ctx.lineWidth = Math.max(1.3, 1.8 * u);
        ctx.beginPath();
        ctx.roundRect(4 * u, 4 * u, 16 * u, 16 * u, 4 * u);
        ctx.stroke();
      }}
    />
  );
}
