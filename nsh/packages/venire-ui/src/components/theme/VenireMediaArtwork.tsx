/**
 * Reusable media-artwork, score-badge, service-avatar, and release-mark
 * primitives shared across Yoin, M3E, EnergyUI, and any `VenireThemePack`.
 *
 * Uses `nsh-m3` `<Shape>` when filled with a semantic `ColorRole` (e.g.
 * `VenireScoreCookie`), and pure Canvas 2D expressive silhouettes when filled
 * with arbitrary cover-derived HSL or brand colors (`VenireBackdropArtwork`,
 * `VenireServiceAvatar`) so zero `nsh-m3` role warnings are emitted.
 */

import { Canvas, Text, View, type JSX } from "nsh";
import { Shape, type MaterialShape } from "nsh-m3";
import { toneBackdropColors } from "../../tokens/theme_packs";
import { useVenireTheme } from "./venire_theme_provider";

export type VenireBackdropKind = "album" | "song" | "playlist" | "artist" | "hoverMorph";
export type VenireMemoryMark = "solid" | "ring" | "dash";
export type VenireMusicService = "navidrome" | "apple_music" | "spotify";

function rgbaHex(raw: string, alpha: number): string {
  const s = raw.trim();
  const h = /^#[0-9a-fA-F]{8}$/.test(s) ? s.slice(0, 7) : s;
  if (!/^#[0-9a-fA-F]{6}$/.test(h)) return raw;
  const r = Number.parseInt(h.slice(1, 3), 16);
  const g = Number.parseInt(h.slice(3, 5), 16);
  const b = Number.parseInt(h.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function shapeForKind(kind: VenireBackdropKind): MaterialShape {
  switch (kind) {
    case "album":
      return "bun";
    case "song":
      return "circle";
    case "playlist":
      return "ghostish";
    case "hoverMorph":
      return "triangle";
    case "artist":
    default:
      return "circle";
  }
}

/** Draws clean M3 Expressive silhouettes on Canvas 2D for arbitrary hex fills. */
function drawCustomShape(
  cx: Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0],
  shape: MaterialShape,
  w: number,
  h: number,
  fill: string,
): void {
  const mx = w / 2;
  const my = h / 2;
  const r = Math.min(w, h) * 0.48;
  cx.clearRect(0, 0, w, h);
  cx.fillStyle = fill;
  cx.beginPath();

  if (shape === "bun") {
    // Two stacked horizontal rounded capsules with pinched waist (M3E Bun).
    const rw = w * 0.94;
    const rh = h * 0.54;
    const x = (w - rw) / 2;
    const cr = rh * 0.48;
    cx.roundRect(x, h * 0.04, rw, rh, cr);
    cx.roundRect(x, h * 0.42, rw, rh, cr);
    cx.fill();
    return;
  }

  if (shape === "ghostish") {
    // Soft dome top + gently squared rounded bottom (M3E Ghostish).
    const left = w * 0.06;
    const right = w * 0.94;
    const top = h * 0.06;
    const bottom = h * 0.94;
    cx.moveTo(left, my);
    cx.quadraticCurveTo(left, top, mx, top);
    cx.quadraticCurveTo(right, top, right, my);
    cx.lineTo(right, bottom - h * 0.16);
    cx.quadraticCurveTo(right, bottom, right - w * 0.18, bottom);
    cx.lineTo(left + w * 0.18, bottom);
    cx.quadraticCurveTo(left, bottom, left, bottom - h * 0.16);
    cx.closePath();
    cx.fill();
    return;
  }

  if (shape === "triangle") {
    // Rounded equilateral triangle (M3E hover morph target).
    const pts = [
      [mx, h * 0.07],
      [w * 0.93, h * 0.87],
      [w * 0.07, h * 0.87],
    ] as const;
    const round = 0.24;
    for (let i = 0; i < 3; i++) {
      const prev = pts[(i + 2) % 3];
      const curr = pts[i];
      const next = pts[(i + 1) % 3];
      const sx = curr[0] + (prev[0] - curr[0]) * round;
      const sy = curr[1] + (prev[1] - curr[1]) * round;
      const ex = curr[0] + (next[0] - curr[0]) * round;
      const ey = curr[1] + (next[1] - curr[1]) * round;
      if (i === 0) cx.moveTo(sx, sy);
      else cx.lineTo(sx, sy);
      cx.quadraticCurveTo(curr[0], curr[1], ex, ey);
    }
    cx.closePath();
    cx.fill();
    return;
  }

  if (shape === "gem") {
    // Soft 6-sided gem / hexagon (Navidrome avatar identity).
    const sides = 6;
    const pts: [number, number][] = [];
    for (let i = 0; i < sides; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / sides;
      pts.push([mx + Math.cos(ang) * r, my + Math.sin(ang) * r]);
    }
    const round = 0.22;
    for (let i = 0; i < sides; i++) {
      const prev = pts[(i + sides - 1) % sides];
      const curr = pts[i];
      const next = pts[(i + 1) % sides];
      const sx = curr[0] + (prev[0] - curr[0]) * round;
      const sy = curr[1] + (prev[1] - curr[1]) * round;
      const ex = curr[0] + (next[0] - curr[0]) * round;
      const ey = curr[1] + (next[1] - curr[1]) * round;
      if (i === 0) cx.moveTo(sx, sy);
      else cx.lineTo(sx, sy);
      cx.quadraticCurveTo(curr[0], curr[1], ex, ey);
    }
    cx.closePath();
    cx.fill();
    return;
  }

  if (shape === "cookie4Sided") {
    // Soft 4-lobed clover/cookie (Spotify avatar identity).
    const steps = 96;
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const rad = r * (0.86 + 0.14 * Math.cos(ang * 4));
      const x = mx + Math.cos(ang) * rad;
      const y = my + Math.sin(ang) * rad;
      if (i === 0) cx.moveTo(x, y);
      else cx.lineTo(x, y);
    }
    cx.closePath();
    cx.fill();
    return;
  }

  // Default: circle
  cx.arc(mx, my, r, 0, Math.PI * 2);
  cx.fill();
}

function letterToneIndex(letter: string): number {
  const code = letter.charCodeAt(0) || 0;
  return Math.abs(code) % 4;
}

export function formatScoreLabel(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(score)) return "";
  const tenths = Math.round(Math.max(0, Math.min(10, score)) * 10);
  if (tenths >= 100) return "10";
  return `${Math.floor(tenths / 10)}.${tenths % 10}`;
}

export interface VenireBackdropArtworkProps {
  readonly kind: VenireBackdropKind;
  readonly size?: number;
  readonly seedColor?: string;
  readonly cover?: JSX.Element;
  readonly letterName?: string;
  readonly memoryMark?: VenireMemoryMark | null;
  readonly testID?: string;
}

export function VenireBackdropArtwork(props: VenireBackdropArtworkProps): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const size = () => props.size ?? 88;
  const coverSize = () => Math.round(size() * 0.72);
  const coverRadius = () => Math.max(6, Math.round(size() * 0.1));
  const markSize = () => Math.max(11, Math.round(size() * 0.16));

  const monogram = () => {
    const raw = (props.letterName ?? "").trim();
    return raw.length > 0 ? raw[0].toUpperCase() : "";
  };

  const letterColors = () => {
    const idx = letterToneIndex(monogram());
    if (idx === 1) return { face: c().primaryContainer, ink: c().onPrimaryContainer, backdrop: c().tertiaryContainer };
    if (idx === 2) return { face: c().tertiaryContainer, ink: c().onTertiaryContainer, backdrop: c().secondaryContainer };
    if (idx === 3) return { face: c().secondaryContainer, ink: c().onSecondaryContainer, backdrop: c().primaryContainer };
    return { face: c().secondaryContainer, ink: c().onSecondaryContainer, backdrop: c().secondaryContainer };
  };

  const backdropColor = () => {
    if (props.letterName && !props.cover) return letterColors().backdrop;
    if (props.seedColor) return toneBackdropColors(props.seedColor).base;
    return c().secondaryContainer;
  };

  if (props.kind === "artist") {
    return (
      <View
        testID={props.testID}
        style={{
          width: size(),
          height: size(),
          borderRadius: 999,
          overflow: "hidden",
          backgroundColor: backdropColor(),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {props.cover ? (
          props.cover
        ) : (
          <Text style={{ fontSize: Math.round(size() * 0.36), fontWeight: "700", color: c().onPrimaryContainer }}>
            {monogram() || "A"}
          </Text>
        )}
      </View>
    );
  }

  return (
    <View
      testID={props.testID}
      style={{
        width: size(),
        height: size(),
        position: "relative",
      }}
    >
      <Canvas
        style={{ width: size(), height: size(), position: "absolute", left: 0, top: 0 }}
        draw={(cx, { width: w, height: h }) => {
          drawCustomShape(cx, shapeForKind(props.kind), w, h, backdropColor());
        }}
      />
      <View
        style={{
          position: "absolute",
          right: 0,
          bottom: 0,
          width: coverSize(),
          height: coverSize(),
          borderRadius: coverRadius(),
          overflow: "hidden",
          backgroundColor: props.cover ? c().surfaceContainerHigh : letterColors().face,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {props.cover ? (
          props.cover
        ) : (
          <Text
            style={{
              fontSize: Math.round(coverSize() * 0.48),
              fontWeight: "600",
              color: letterColors().ink,
            }}
          >
            {monogram() || "♪"}
          </Text>
        )}
      </View>
      {props.memoryMark ? (
        <View
          style={{
            position: "absolute",
            right: -3,
            top: Math.round(size() - coverSize()) - 5,
            width: markSize(),
            height: markSize(),
          }}
        >
          {props.memoryMark === "solid" ? (
            <View
              style={{
                width: markSize(),
                height: markSize(),
                borderRadius: 999,
                backgroundColor: backdropColor(),
                borderWidth: 2,
                borderColor: c().surface,
              }}
            />
          ) : props.memoryMark === "ring" ? (
            <View
              style={{
                width: markSize(),
                height: markSize(),
                borderRadius: 999,
                backgroundColor: c().surface,
                borderWidth: 2.5,
                borderColor: backdropColor(),
              }}
            />
          ) : (
            <Canvas
              style={{ width: markSize(), height: markSize() }}
              draw={(cx, { width: w, height: h }) => {
                const r = Math.min(w, h) / 2 - 1.5;
                cx.clearRect(0, 0, w, h);
                cx.fillStyle = rgbaHex(c().surface, 0.9);
                cx.beginPath();
                cx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
                cx.fill();
                cx.setLineDash([2.5, 2.2]);
                cx.strokeStyle = c().outline;
                cx.lineWidth = 1.5;
                cx.beginPath();
                cx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
                cx.stroke();
              }}
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

export interface VenireScoreCookieProps {
  readonly score?: number | null;
  readonly size?: number;
  readonly average?: boolean;
  readonly testID?: string;
}

export function VenireScoreCookie(props: VenireScoreCookieProps): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const size = () => props.size ?? 36;
  const label = () => formatScoreLabel(props.score);

  if (props.score === null || props.score === undefined) {
    return (
      <View
        testID={props.testID}
        style={{ width: size(), height: size(), alignItems: "center", justifyContent: "center" }}
      >
        <Canvas
          style={{ width: size(), height: size() }}
          draw={(cx, { width: w, height: h }) => {
            cx.clearRect(0, 0, w, h);
            cx.setLineDash([3.2, 3.0]);
            cx.strokeStyle = rgbaHex(c().onSurfaceVariant, 0.62);
            cx.lineWidth = 1.5;
            cx.beginPath();
            cx.arc(w / 2, h / 2, Math.min(w, h) / 2.35, 0, Math.PI * 2);
            cx.stroke();
          }}
        />
      </View>
    );
  }

  return (
    <View testID={props.testID} style={{ width: size(), height: size() }}>
      <Shape
        shape="cookie12Sided"
        size={size()}
        containerColor={props.average ? "secondaryContainer" : "primaryContainer"}
        contentColor={props.average ? "onSecondaryContainer" : "onPrimaryContainer"}
      >
        <Text
          style={{
            fontSize: Math.max(10, Math.round(size() * 0.34)),
            fontWeight: "700",
          }}
        >
          {label()}
        </Text>
      </Shape>
    </View>
  );
}

export interface VenireScoreSealProps {
  readonly score: number;
  readonly prefix?: string;
  readonly size?: number;
  readonly tintColor?: string;
}

/** Concentric vinyl-groove scalloped seal (`album-overview` / `memories-card`). */
export function VenireScoreSeal(props: VenireScoreSealProps): JSX.Element {
  const size = () => props.size ?? 68;
  const tint = () => props.tintColor ?? toneBackdropColors("#C67C52").base;

  return (
    <View
      style={{
        width: size(),
        height: size(),
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Canvas
        style={{ width: size(), height: size(), position: "absolute", left: 0, top: 0 }}
        draw={(cx, { width: w, height: h }) => {
          const midX = w / 2;
          const midY = h / 2;
          const outer = Math.min(w, h) / 2 - 2;
          const base = tint();
          cx.clearRect(0, 0, w, h);

          const lobes = 18;
          cx.beginPath();
          const steps = 144;
          for (let i = 0; i <= steps; i++) {
            const ang = (i / steps) * Math.PI * 2;
            const r = outer * (0.955 + 0.04 * Math.cos(ang * lobes));
            const x = midX + Math.cos(ang) * r;
            const y = midY + Math.sin(ang) * r;
            if (i === 0) cx.moveTo(x, y);
            else cx.lineTo(x, y);
          }
          cx.closePath();
          cx.fillStyle = base;
          cx.fill();

          const rings = [0.85, 0.74, 0.63];
          for (let idx = 0; idx < rings.length; idx++) {
            cx.strokeStyle = rgbaHex("#1C120E", 0.34 - idx * 0.05);
            cx.lineWidth = 1.1;
            cx.beginPath();
            cx.arc(midX, midY, outer * rings[idx], 0, Math.PI * 2);
            cx.stroke();
          }

          cx.beginPath();
          cx.arc(midX, midY, outer * 0.54, 0, Math.PI * 2);
          cx.strokeStyle = rgbaHex("#FFFFFF", 0.25);
          cx.lineWidth = 1;
          cx.stroke();
        }}
      />
      <View style={{ alignItems: "center", justifyContent: "center" }}>
        {props.prefix ? (
          <Text style={{ fontSize: Math.max(8, Math.round(size() * 0.13)), fontWeight: "600", color: "#FFF4EC" }}>
            {props.prefix}
          </Text>
        ) : null}
        <Text style={{ fontSize: Math.max(12, Math.round(size() * 0.24)), fontWeight: "800", color: "#FFF8F2" }}>
          {formatScoreLabel(props.score)}
        </Text>
      </View>
    </View>
  );
}

const SERVICE_IDENTITY: Readonly<
  Record<VenireMusicService, { readonly shape: MaterialShape; readonly bg: string; readonly fg: string }>
> = {
  // Exact brand service identities from `ref/Yoin/.../shell/TitleRow.kt`.
  navidrome: { shape: "gem", bg: "#A1C9FF", fg: "#0E487C" },
  apple_music: { shape: "ghostish", bg: "#FFB2BC", fg: "#7D293B" },
  spotify: { shape: "cookie4Sided", bg: "#A6E3B0", fg: "#0D5224" },
};

export interface VenireServiceAvatarProps {
  readonly service: VenireMusicService;
  readonly initial: string;
  readonly size?: number;
  readonly showCornerSubBadge?: boolean;
}

export function VenireServiceAvatar(props: VenireServiceAvatarProps): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const spec = () => SERVICE_IDENTITY[props.service];
  const size = () => props.size ?? 34;
  const badgeSize = () => Math.max(14, Math.round(size() * 0.42));

  return (
    <View
      style={{
        width: size(),
        height: size(),
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Canvas
        style={{ width: size(), height: size(), position: "absolute", left: 0, top: 0 }}
        draw={(cx, { width: w, height: h }) => {
          drawCustomShape(cx, spec().shape, w, h, spec().bg);
        }}
      />
      <Text style={{ fontSize: Math.max(10, Math.round(size() * 0.38)), fontWeight: "700", color: spec().fg }}>
        {props.initial.slice(0, 1).toUpperCase()}
      </Text>
      {props.showCornerSubBadge ? (
        <View
          style={{
            position: "absolute",
            right: -2,
            bottom: -2,
            width: badgeSize(),
            height: badgeSize(),
            borderRadius: 999,
            backgroundColor: c().surfaceContainerHighest,
            borderWidth: 1.5,
            borderColor: c().surfaceContainerLow,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: Math.max(7, Math.round(badgeSize() * 0.54)), fontWeight: "700", color: c().onSurface }}>
            {props.initial.slice(0, 1).toUpperCase()}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function VenireExplicitBadge(props: { readonly size?: number; readonly color?: string }): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const side = () => props.size ?? 14;
  return (
    <View
      style={{
        width: side(),
        height: side(),
        borderRadius: Math.max(2, Math.round(side() * 0.22)),
        backgroundColor: props.color ?? c().onSurfaceVariant,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: Math.max(8, Math.round(side() * 0.68)),
          fontWeight: "800",
          color: c().surface,
          lineHeight: side(),
        }}
      >
        E
      </Text>
    </View>
  );
}

export function VenireReleaseLabel(props: {
  readonly labels: readonly string[];
  readonly color?: string;
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <Text
      style={{
        fontSize: 10,
        fontWeight: "500",
        color: rgbaHex(props.color ?? c().onSurfaceVariant, 0.78),
      }}
    >
      {props.labels.join(" · ")}
    </Text>
  );
}
