/**
 * Pure Canvas 2D drawing primitives for `VenireActionGlowLayer`,
 * extracted from `VenireActionGlowLayer.tsx` (`V28-BIG-NSH40-SPLIT-NEXT-R33`).
 */

import type { CanvasRenderingContext2D, CanvasSize } from "nsh";
import {
  TAU,
  VENIRE_ACTION_GLOW_METRICS,
  bell,
  clamp,
  dotColor,
  easeOut,
  getVenireActionGlowDurationMs,
  smoothstep,
  softBell,
  swell,
  withAlpha,
  type VenireActionGlow,
  type VenireGlowPalette,
  type VenireGlowPoint,
  type VenireGlowRect,
} from "./VenireActionGlowPalette";

export function drawBloom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  if (radius <= 1 || alpha <= 0.002) return;
  const a = clamp(alpha, 0, 1);
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, withAlpha(color, a));
  grad.addColorStop(0.5, withAlpha(color, a * 0.45));
  grad.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fill();
}

function drawEllipseGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  alpha: number,
): void {
  if (rx <= 1 || ry <= 1 || alpha <= 0.002) return;
  const a = clamp(alpha, 0, 1);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(rx / ry, 1);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
  grad.addColorStop(0, withAlpha(color, a));
  grad.addColorStop(0.55, withAlpha(color, a * 0.35));
  grad.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, ry, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawRingGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha: number,
  width = 0.16,
): void {
  if (radius <= 1 || alpha <= 0.002) return;
  const a = clamp(alpha, 0, 1);
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, "rgba(0, 0, 0, 0)");
  grad.addColorStop(Math.max(0, 1 - width * 2), withAlpha(color, 0));
  grad.addColorStop(1 - width, withAlpha(color, a));
  grad.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fill();
}

function drawDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  if (radius <= 0.15) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function drawDotRow(
  ctx: CanvasRenderingContext2D,
  y: number,
  x0: number,
  x1: number,
  color: string,
  tMs: number,
): void {
  for (let x = x0; x <= x1; x += 6) {
    const n = 0.5 + 0.5 * Math.sin(x * 0.05 + tMs * 0.004);
    drawDot(ctx, x, y, 1.3 * (0.4 + 0.6 * n), color);
  }
}

/** Paints any of the 19 `VenireActionGlowKind` effects at `tMs` into its life. */
export function paintVenireActionGlow(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  glow: VenireActionGlow,
  tMs: number,
  pal: VenireGlowPalette,
  enableParticles = true,
): void {
  const d = getVenireActionGlowDurationMs(glow.kind, glow.value);
  if (tMs < 0 || tMs > d) return;
  const u = tMs / d;
  const since = glow.bornMs + tMs - glow.retiredMs;
  const k =
    pal.cap * (since > 0 ? 1 - clamp(since / VENIRE_ACTION_GLOW_METRICS.handOverMs, 0, 1) : 1);

  const a = glow.anchor;
  const cx = a.left + a.width * 0.5;
  const cy = a.top + a.height * 0.5;
  const w = size.width;
  const h = size.height;
  const inward = cx > w * 0.5 ? -1 : 1;

  switch (glow.kind) {
    case "favoriteOn": {
      const beat = Math.max(bell(tMs / 260), 0.75 * bell((tMs - 300) / 300));
      drawBloom(ctx, cx, cy, 70 + 50 * u, pal.t, k * 1.5 * beat + k * 0.5 * bell(u));
      drawBloom(ctx, cx + inward * 40, cy - 30, 170 * easeOut(Math.min(1, tMs / 700)), pal.p, k * 0.6 * bell(u));
      if (enableParticles && tMs > 120) {
        const r = 30 + 110 * easeOut(Math.min(1, (tMs - 120) / 900));
        for (let i = 0; i < 14; i += 1) {
          const ang = (i / 14) * TAU + 0.2;
          drawDot(
            ctx,
            cx + Math.cos(ang) * r,
            cy + Math.sin(ang) * r * 0.9,
            2.2 * (1 - u) + 0.4,
            dotColor(i % 3 === 0 ? pal.p : pal.t, pal.dark, (1 - u) * 0.9),
          );
        }
      }
      break;
    }
    case "favoriteOff":
      drawBloom(ctx, cx, cy, 110 * (1 - easeOut(u)) + 10, pal.s, k * 0.8 * bell(u));
      break;
    case "gatherInto": {
      const g = Math.min(1, tMs / 700);
      if (enableParticles && g < 1) {
        const r = 140 * (1 - easeOut(g)) + 6;
        for (let i = 0; i < 18; i += 1) {
          const ang = (i / 18) * TAU;
          drawDot(
            ctx,
            cx + Math.cos(ang) * r,
            cy + Math.sin(ang) * r,
            1.8,
            dotColor(i % 2 === 0 ? pal.p : pal.t, pal.dark, 0.85),
          );
        }
      }
      if (tMs > 650) {
        const v = (tMs - 650) / 650;
        drawBloom(ctx, cx, cy, 60 + 60 * easeOut(v), pal.p, k * 1.4 * bell(v));
      }
      break;
    }
    case "ratingCommit": {
      const str = 0.35 + 0.65 * clamp(glow.value / VENIRE_ACTION_GLOW_METRICS.fullRatingScale, 0, 1);
      drawEllipseGlow(
        ctx,
        cx + inward * 160 * easeOut(u),
        cy,
        140 + 260 * easeOut(u),
        60 + 40 * u,
        pal.p,
        k * 1.6 * str * bell(u),
      );
      drawBloom(ctx, cx, cy, 50 + 40 * u, pal.t, k * 1.2 * str * bell(u * 1.4));
      if (enableParticles && glow.value >= VENIRE_ACTION_GLOW_METRICS.fullRating) {
        for (let i = 0; i < 26; i += 1) {
          const sx = cx + inward * (i / 26) * 300 * easeOut(u);
          const sy = cy + Math.sin(i * 1.7 + tMs * 0.006) * 18 * u;
          drawDot(
            ctx,
            sx,
            sy,
            1.8 * (1 - u) + 0.3,
            dotColor(i % 2 === 0 ? pal.p : pal.t, pal.dark, 1 - u),
          );
        }
      }
      break;
    }
    case "ratingClear": {
      const bottom = a.height > a.width ? a.top + a.height : cy;
      const y = cy + (bottom - cy) * easeOut(u);
      drawEllipseGlow(ctx, cx, y, 70, 40, pal.s, k * 0.9 * (1 - u));
      break;
    }
    case "shuffleOn":
    case "repeatAll":
    case "repeatOne":
      drawBloom(ctx, cx, cy, 56 + 34 * easeOut(u), pal.p, k * 0.75 * swell(u));
      break;
    case "shuffleOff":
    case "repeatOff":
      drawBloom(ctx, cx, cy, 72 - 28 * easeOut(u), pal.s, k * 0.45 * swell(u));
      break;
    case "seekRelease":
      drawBloom(ctx, cx, cy, 40 + 50 * u, pal.p, k * 1.3 * bell(u));
      drawEllipseGlow(ctx, cx, cy, 120 + 120 * u, 30, pal.p, k * 0.6 * bell(u));
      break;
    case "noteSave": {
      const ly = Number.isNaN(glow.targetY) ? h * 0.55 : glow.targetY;
      const q = easeOut(Math.min(1, tMs / 650));
      const toX = w * 0.2;
      if (tMs < 800) {
        const fade = tMs < 650 ? 1 : 1 - (tMs - 650) / 150;
        drawBloom(ctx, cx + (toX - cx) * q, cy + (ly - cy) * q, 50, pal.t, k * 1.4 * fade);
      }
      if (tMs > 500) {
        const v = (tMs - 500) / 1200;
        drawEllipseGlow(ctx, w * 0.5, ly, w * 0.9, 36, pal.t, k * 1.3 * bell(v));
        if (enableParticles) {
          drawDotRow(ctx, ly + 18, w * 0.06, w * 0.94, dotColor(pal.t, pal.dark, 0.7 * bell(v)), tMs);
        }
      }
      break;
    }
    case "noteDelete": {
      const ly = Number.isNaN(glow.targetY) ? h * 0.55 : glow.targetY;
      drawEllipseGlow(ctx, w * 0.17 + w * 0.33 * u, ly, w * 0.55 * (1 - u) + 20, 28, pal.s, k * 0.8 * (1 - u));
      break;
    }
    case "lyricsReveal": {
      const area = glow.area ?? { left: 0, top: h * 0.45, width: w, height: h * 0.3 };
      const step = 34;
      let i = 0;
      for (let y = area.top + step * 0.6; y < area.top + area.height && i < 12; y += step, i += 1) {
        const v = (tMs - i * 90) / 700;
        if (v >= 0 && v <= 1) {
          drawEllipseGlow(ctx, area.left + area.width * 0.5, y, area.width * 0.95, 24, pal.p, k * 0.9 * bell(v));
        }
      }
      break;
    }
    case "translationWave": {
      const step = VENIRE_ACTION_GLOW_METRICS.translationWaveBandDp;
      if (h <= 0) break;
      const opening = glow.value >= 0.5;
      const top = clamp(glow.area?.top ?? h * 0.3, 0, h);
      const from = clamp(Number.isNaN(glow.targetY) ? top : glow.targetY, top, h);
      const color = opening ? pal.p : pal.s;
      const strength = opening ? 0.62 : 0.4;
      for (let y = top + step * 0.5; y < h + step; y += step) {
        const delay = Math.abs(y - from) * VENIRE_ACTION_GLOW_METRICS.translationWaveMsPerDp;
        const v = (tMs - delay) / VENIRE_ACTION_GLOW_METRICS.translationWaveBandLifeMs;
        if (v > 0 && v < 1) {
          drawEllipseGlow(ctx, w * 0.5, y, w * 0.9, step * 1.1, color, k * strength * softBell(v));
        }
      }
      break;
    }
    case "deviceHandoff":
      if (tMs < 1100) {
        const v = tMs / 1100;
        const y = cy + 140 * easeOut(v);
        drawBloom(ctx, cx, y, 90 - 30 * v, pal.p, k * 1.4 * bell(v));
        if (enableParticles) {
          drawDotRow(ctx, y + 10, cx - 50, cx + 50, dotColor(pal.p, pal.dark, 0.7 * (1 - v)), tMs);
        }
      }
      if (tMs > 900) {
        const v = (tMs - 900) / 1200;
        drawRingGlow(ctx, w * 0.5, h + 20, 120 + 520 * easeOut(v), pal.p, k * 1.1 * bell(v), 0.1);
      }
      break;
    case "roomLift":
      ctx.fillStyle = pal.dark
        ? withAlpha(pal.p, 0.14 * bell(u))
        : `rgba(255, 255, 255, ${(0.5 * bell(u)).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      break;
    case "coverHold":
      drawRingGlow(ctx, cx, cy, Math.max(a.width, a.height) * 0.72 - 40 * easeOut(u), pal.p, k * 1.1 * bell(u), 0.1);
      break;
    case "lineGlow": {
      const ly = Number.isNaN(glow.targetY) ? cy : glow.targetY;
      drawEllipseGlow(ctx, w * 0.5, ly, w, 40, pal.p, k * 1.1 * bell(u));
      break;
    }
  }
}

/** Draws the stadium-SDF hex-lattice dot ring emitted on transport key taps. */
export function paintVenireTapDots(
  ctx: CanvasRenderingContext2D,
  key: VenireGlowRect,
  lean: number,
  t: number,
  color: string,
): void {
  if (t <= 0 || t >= 1 || key.width <= 0 || key.height <= 0) return;
  const pitch = VENIRE_ACTION_GLOW_METRICS.tapPitch;
  const rowStep = pitch * 0.866;
  const ring = VENIRE_ACTION_GLOW_METRICS.tapReach * (1 - Math.pow(1 - t, 3));
  const width = 9 + 16 * t;
  const amp = Math.pow(1 - t, 1.4);
  const rMax = VENIRE_ACTION_GLOW_METRICS.tapDotRadius;
  const radius = Math.min(key.width, key.height) * 0.5;
  const cx = key.left + key.width * 0.5;
  const cy = key.top + key.height * 0.5;
  const halfStraightX = Math.max(0, key.width * 0.5 - radius);
  const halfStraightY = Math.max(0, key.height * 0.5 - radius);
  const reach = VENIRE_ACTION_GLOW_METRICS.tapReach * 1.75 + width * 2 + 4;
  const left = key.left - reach;
  const top = key.top - reach;
  const right = key.left + key.width + reach;
  const bottom = key.top + key.height + reach;

  ctx.fillStyle = color;
  let j = Math.floor(top / rowStep);
  while (j * rowStep <= bottom) {
    const y = j * rowStep;
    const off = Math.abs(j) % 2 === 1 ? pitch * 0.5 : 0;
    let i = Math.floor((left - off) / pitch);
    while (i * pitch + off <= right) {
      const x = i * pitch + off;
      i += 1;
      const qx = Math.max(0, Math.abs(x - cx) - halfStraightX);
      const qy = Math.max(0, Math.abs(y - cy) - halfStraightY);
      const sd = Math.sqrt(qx * qx + qy * qy) - radius;
      if (sd <= 0) continue;
      const ang = Math.atan2(y - cy, x - cx);
      const leanBy = lean !== 0 ? Math.max(0.2, 1 + 0.75 * lean * Math.cos(ang)) : 1;
      const rr = ring * leanBy + 3 * Math.sin(5 * ang + 9 * t);
      const g = (sd - rr) / width;
      const r = rMax * amp * Math.exp(-g * g);
      if (r >= 0.25) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
    }
    j += 1;
  }
}

export function paintVenireTransportBurst(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  focal: VenireGlowPoint,
  sweep: number,
  isPlay: boolean,
  pal: VenireGlowPalette,
): void {
  if (sweep <= 0 || sweep >= 1) return;
  const h = size.height;
  const env = Math.sin(Math.PI * sweep);
  if (isPlay) {
    const cy = focal.y - h * 0.05 * sweep;
    for (let r = 0; r < 2; r += 1) {
      const radius = h * (0.1 + 0.5 * sweep + 0.13 * r);
      const a = clamp(pal.pulseCap * 1.2 * env * (1 - 0.35 * r), 0, 1);
      drawRingGlow(ctx, focal.x, cy, radius, pal.playTint, a, 0.12);
    }
  } else {
    drawBloom(ctx, focal.x, focal.y + h * 0.05 * sweep, h * (0.42 - 0.22 * sweep), pal.pauseTint, pal.pulseCap * 1.1 * env);
  }
}

export function paintLineBand(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  y: number,
  b: number,
  pal: VenireGlowPalette,
): void {
  if (b <= 0.001 || b >= 1) return;
  const w = size.width;
  const env = Math.pow(Math.sin(Math.PI * b), 1.5);
  const grow = 0.85 + 0.15 * (1 - Math.pow(1 - b, 3));
  const a = (pal.dark ? 0.42 : 0.34) * env;
  const rx = w * 0.36 * 2.6 * grow * grow;
  const ry = w * 0.36 * grow;
  drawEllipseGlow(ctx, w * 0.32, y, rx, ry, pal.p, a);
  drawEllipseGlow(ctx, w * 0.72, y, rx, ry, pal.t, a * 0.8);
}

export function paintSideFlow(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  u: number,
  fromEnd: boolean,
  pal: VenireGlowPalette,
  enableParticles: boolean,
): void {
  if (u <= 0 || u >= 1) return;
  const w = size.width;
  const h = size.height;
  const dir = fromEnd ? 1 : -1;
  const cx = w * 0.5 + dir * w * 0.9 * (1 - easeOut(u));
  const a = pal.cap * 1.25 * Math.min(1, u * 2.2) * (1 - smoothstep((u - 0.55) / 0.45));
  drawBloom(ctx, cx, h * 0.5, Math.max(w * 0.62, 200), pal.p, a);
  if (enableParticles && pal.cap > 0) {
    drawDotRow(
      ctx,
      h * 0.5 + 120,
      cx - 70,
      cx + 70,
      dotColor(pal.p, pal.dark, (0.6 * a) / pal.cap),
      u * VENIRE_ACTION_GLOW_METRICS.sideFlowMs,
    );
  }
}

export function paintFlowLight(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  area: VenireGlowRect | undefined,
  u: number,
  forward: boolean,
  pal: VenireGlowPalette,
): void {
  if (u <= 0 || u >= 1) return;
  const w = size.width;
  const h = size.height;
  const box = area ?? { left: 0, top: h * 0.35, width: w, height: h * 0.45 };
  const start = forward ? box.top + box.height + h * 0.25 : box.top - h * 0.25;
  const end = box.top + box.height * 0.3;
  const move = easeOut(Math.min(1, u / 0.85));
  const y = start + (end - start) * move;
  const rise = easeOut(Math.min(1, u / 0.2));
  const fall = u < 0.85 ? 1 : 1 - smoothstep((u - 0.85) / 0.15);
  drawEllipseGlow(ctx, box.left + box.width * 0.5, y, w * 0.62, h * (0.25 - 0.16 * move), pal.p, pal.cap * 1.3 * rise * fall);
}

export function paintGlowWait(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  area: VenireGlowRect | undefined,
  tMs: number,
  pal: VenireGlowPalette,
  enableParticles: boolean,
): void {
  const w = size.width;
  const box = area ?? { left: 0, top: size.height * 0.45, width: w, height: size.height * 0.3 };
  const y = box.top + 40;
  const x = box.left - 80 + ((tMs / 1400) % 1) * (box.width + 160);
  drawEllipseGlow(ctx, x, y, 160, 70, pal.p, pal.cap * 0.9);
  if (enableParticles) {
    drawDotRow(
      ctx,
      y + 60,
      Math.max(box.left, x - 60),
      Math.min(box.left + box.width, x + 60),
      dotColor(pal.p, pal.dark, 0.55),
      tMs,
    );
  }
}

