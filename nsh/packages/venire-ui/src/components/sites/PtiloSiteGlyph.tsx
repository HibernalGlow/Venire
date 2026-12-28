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
  readonly accessibilityLabel?: string;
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

/**
 * `_gSiteX`: closed double-line diagonal ribbon + two crossed strokes
 * ported 1:1 from `ptilo_site_glyphs.dart:589-603`.
 */
function drawXGlyph(
  ctx: CanvasRenderingContext2D,
  size: number,
  strokeColor: string,
) {
  const u = size / 24;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(1.3, 1.8 * u);
  ctx.strokeStyle = strokeColor;

  ctx.beginPath();
  ctx.moveTo(3.8 * u, 4.6 * u);
  ctx.lineTo(8.8 * u, 4.6 * u);
  ctx.lineTo(20.2 * u, 19.4 * u);
  ctx.lineTo(15.2 * u, 19.4 * u);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(4.4 * u, 19.4 * u);
  ctx.lineTo(10.6 * u, 13.4 * u);
  ctx.moveTo(13.4 * u, 10.6 * u);
  ctx.lineTo(19.6 * u, 4.6 * u);
  ctx.stroke();
}

/**
 * `_gSiteRealbooru`: RB two-letter polyline glyph from `ptilo_site_glyphs.dart:240-264`.
 */
function drawRealbooruGlyph(
  ctx: CanvasRenderingContext2D,
  size: number,
  strokeColor: string,
) {
  const u = size / 24;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(1.3, 1.8 * u);
  ctx.strokeStyle = strokeColor;

  // R bowl & stem
  drawRoundedPolyline(
    ctx,
    [
      [4.2, 18.2],
      [4.2, 5.8],
      [9.4, 5.8],
      [9.4, 12.0],
      [4.2, 12.0],
    ],
    u,
    2.2,
  );
  // R leg
  drawRoundedPolyline(
    ctx,
    [
      [7.6, 12.0],
      [10.4, 18.2],
    ],
    u,
    0.4,
  );
  // B upper loop
  drawRoundedPolyline(
    ctx,
    [
      [13.6, 18.2],
      [13.6, 5.8],
      [18.8, 5.8],
      [18.8, 11.6],
      [13.6, 11.6],
    ],
    u,
    2.0,
  );
  // B lower loop
  drawRoundedPolyline(
    ctx,
    [
      [13.6, 11.6],
      [19.6, 11.6],
      [19.6, 18.2],
      [13.6, 18.2],
    ],
    u,
    2.2,
  );
}

/**
 * `_gSiteAibooru`: stacked rounded cards + central 4-point AI star from `ptilo_site_glyphs.dart:99-119`.
 */
function drawAibooruGlyph(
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

  ctx.beginPath();
  ctx.roundRect(3.8 * u, 7.2 * u, (16.0 - 3.8) * u, (19.6 - 7.2) * u, 2.6 * u);
  ctx.stroke();

  drawRoundedPolyline(
    ctx,
    [
      [8.0, 7.2],
      [8.0, 4.4],
      [19.6, 4.4],
      [19.6, 16.0],
      [16.0, 16.0],
    ],
    u,
    2.0,
  );

  ctx.strokeStyle = detailColor;
  ctx.lineWidth = Math.max(1.1, 1.5 * u);
  ctx.beginPath();
  const starPts: readonly [number, number][] = [
    [9.9, 10.2],
    [11.0, 12.3],
    [13.1, 13.4],
    [11.0, 14.5],
    [9.9, 16.6],
    [8.8, 14.5],
    [6.7, 13.4],
    [8.8, 12.3],
  ];
  ctx.moveTo(starPts[0][0] * u, starPts[0][1] * u);
  for (let i = 1; i < starPts.length; i++) {
    ctx.lineTo(starPts[i][0] * u, starPts[i][1] * u);
  }
  ctx.closePath();
  ctx.stroke();
}

export function PtiloSiteGlyph(props: PtiloSiteGlyphProps) {
  const size = props.size ?? 20;
  return (
    <Canvas
      accessibilityLabel={props.accessibilityLabel ?? `${props.siteKey} 站点图标`}
      style={{ width: size, height: size }}
      draw={(ctx, dim) => {
        const s = Math.min(dim.width, dim.height);
        const primary = props.color();
        const detail = props.detailColor ? props.detailColor() : primary;
        if (props.siteKey === "danbooru") {
          drawDanbooruGlyph(ctx, s, primary, detail);
          return;
        }
        if (props.siteKey === "x" || props.siteKey === "twitter") {
          drawXGlyph(ctx, s, primary);
          return;
        }
        if (props.siteKey === "aibooru") {
          drawAibooruGlyph(ctx, s, primary, detail);
          return;
        }
        if (props.siteKey === "realbooru") {
          drawRealbooruGlyph(ctx, s, primary);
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
