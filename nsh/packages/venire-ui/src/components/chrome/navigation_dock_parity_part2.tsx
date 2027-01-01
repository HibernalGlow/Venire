/**
 * 1:1 Flutter -> NSH parity port (part 2: layers, highlight, entries & layout helpers):
 * - `venire_navigation_layers.dart` (`VenireNavigationLayers`, `VenireNavigationLayerBuilder`, `VenireNavigationMark`)
 * - `venire_navigation_highlight.dart` (`VenireNavigationHighlight`, `navigationDockHighlight`, `VenireNavigationSelection`)
 * - `venire_navigation_entries.dart` (`VenireNavigationEntryKind`, `VenireNavigationEntrySpec`,
 *   `VenireNavigationLayoutDraft`, `VenireNavigationLayout`, and all layout/mutation helpers)
 */

import { Canvas, effect, signal, untracked, View, type JSX } from "nsh";
import type { MaterialShape } from "nsh-m3";
import {
  VENIRE_ENERGY_FAMILIES,
  hexToRgba,
  lerpColorHex,
  type VenireEnergyAccentFamily,
} from "./chrome_tokens";
import {
  VENIRE_WIDGET_CONTAINER_POOL,
  assignUniqueRandomShapeTokens,
  resolveExpressiveShape,
} from "../expressive/expressive_shapes";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { traceM3EShapePath, type M3EShapeKind } from "../icons/M3EShapes";

// ---------------------------------------------------------------------------
// 1. VenireNavigationLayers (1:1 from `venire_navigation_layers.dart`)
// ---------------------------------------------------------------------------

export function stableLayerSeed(id: string): number {
  let hash = 17;
  for (let i = 0; i < id.length; i++) {
    hash = (Math.imul(hash, 31) + id.charCodeAt(i)) & 0x7fffffff;
  }
  return hash;
}

function isKnownM3EKind(shape: MaterialShape): shape is M3EShapeKind {
  return (
    shape === "clover4Leaf" ||
    shape === "cookie6Sided" ||
    shape === "softBurst" ||
    shape === "gem" ||
    shape === "flower" ||
    shape === "sunny" ||
    shape === "clamShell" ||
    shape === "puffy"
  );
}

/** Trace a real normalized [0..1]x[0..1] silhouette for any of the 35 M3E shapes. */
export function traceMaterialShapeUnitPath(ctx: any, shape: MaterialShape): void {
  if (isKnownM3EKind(shape)) {
    traceM3EShapePath(ctx, shape);
    return;
  }
  const cx = 0.5;
  const cy = 0.5;
  const r = 0.48;
  const sides =
    shape === "triangle" || shape === "pixelTriangle"
      ? 3
      : shape === "diamond" || shape === "puffyDiamond"
        ? 4
        : shape === "pentagon"
          ? 5
          : shape === "cookie4Sided"
            ? 4
            : shape === "cookie7Sided"
              ? 7
              : shape === "cookie9Sided"
                ? 9
                : shape === "cookie12Sided"
                  ? 12
                  : shape === "clover8Leaf" || shape === "verySunny"
                    ? 8
                    : 24;
  ctx.beginPath();
  if (shape === "arch") {
    ctx.moveTo(0.06, 0.5);
    ctx.arc(0.5, 0.5, 0.44, Math.PI, 0, false);
    ctx.lineTo(0.94, 0.86);
    ctx.quadraticCurveTo(0.94, 0.94, 0.86, 0.94);
    ctx.lineTo(0.14, 0.94);
    ctx.quadraticCurveTo(0.06, 0.94, 0.06, 0.86);
    ctx.closePath();
  } else if (shape === "circle" || shape === "oval" || shape === "pill" || shape === "pixelCircle") {
    const rx = shape === "oval" ? 0.44 : 0.48;
    const ry = shape === "pill" ? 0.36 : 0.48;
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  } else if (shape === "square" || shape === "bun" || shape === "slanted") {
    const skew = shape === "slanted" ? 0.08 : 0;
    ctx.moveTo(0.14 + skew, 0.14);
    ctx.lineTo(0.92, 0.14);
    ctx.lineTo(0.86 - skew, 0.86);
    ctx.lineTo(0.08, 0.86);
    ctx.closePath();
  } else {
    const isStar =
      shape === "burst" ||
      shape === "boom" ||
      shape === "softBoom" ||
      shape === "verySunny" ||
      shape === "clover8Leaf";
    const steps = isStar ? sides * 2 : sides;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2 - Math.PI / 2;
      const rad = isStar && i % 2 === 1 ? r * 0.72 : r;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
}

export function hexLuminance(hex: string): number {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Resolved once per destination. Neither ordering nor localization is a seed. */
export class VenireNavigationLayers {
  readonly back: MaterialShape;
  readonly front: MaterialShape;
  readonly overlap: boolean;
  readonly randomOnSelect: boolean;

  constructor(
    back: MaterialShape,
    front: MaterialShape,
    options: { readonly overlap?: boolean; readonly randomOnSelect?: boolean } = {},
  ) {
    this.back = back;
    this.front = front;
    this.overlap = options.overlap ?? false;
    this.randomOnSelect = options.randomOnSelect ?? false;
  }

  copyWith(patch: {
    readonly back?: MaterialShape;
    readonly front?: MaterialShape;
    readonly overlap?: boolean;
    readonly randomOnSelect?: boolean;
  }): VenireNavigationLayers {
    return new VenireNavigationLayers(patch.back ?? this.back, patch.front ?? this.front, {
      overlap: patch.overlap ?? this.overlap,
      randomOnSelect: patch.randomOnSelect ?? this.randomOnSelect,
    });
  }

  shuffled(id: string): VenireNavigationLayers {
    const rand = Math.floor(Math.random() * (1 << 30));
    const pool = VENIRE_WIDGET_CONTAINER_POOL;
    const assigned = assignUniqueRandomShapeTokens(pool, stableLayerSeed(id) + rand);
    const candidates = Object.values(assigned)
      .map((token) => resolveExpressiveShape(token))
      .filter((k): k is MaterialShape => k !== null);
    const next = candidates.find((kind) => kind !== this.back) ?? this.back;
    const nextFront = this.overlap
      ? (candidates.find((kind) => kind !== next && kind !== this.front) ?? this.front)
      : this.front;
    return this.copyWith({ back: next, front: nextFront });
  }

  static forId(id: string, seed = 0): VenireNavigationLayers {
    const pair = assignUniqueRandomShapeTokens(["back", "front"], stableLayerSeed(id) + seed);
    return new VenireNavigationLayers(
      resolveExpressiveShape(pair.back) ?? "clover4Leaf",
      resolveExpressiveShape(pair.front) ?? "cookie6Sided",
    );
  }

  toJson(): Record<string, boolean | string> {
    return {
      back: this.back,
      front: this.front,
      overlap: this.overlap,
      randomOnSelect: this.randomOnSelect,
    };
  }

  static decode(raw: unknown): Record<string, VenireNavigationLayers> {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const result: Record<string, VenireNavigationLayers> = {};
    for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!id || !value || typeof value !== "object" || Array.isArray(value)) continue;
      const rec = value as Record<string, unknown>;
      const back =
        typeof rec.back === "string"
          ? resolveExpressiveShape(rec.back, { seedKey: `${id}/back` })
          : null;
      const front =
        typeof rec.front === "string"
          ? resolveExpressiveShape(rec.front, { seedKey: `${id}/front` })
          : null;
      if (back && front) {
        result[id] = new VenireNavigationLayers(back, front, {
          overlap: rec.overlap === true,
          randomOnSelect: rec.randomOnSelect === true,
        });
      }
    }
    return result;
  }

  equals(other: VenireNavigationLayers | null | undefined): boolean {
    if (!other) return false;
    return (
      this.back === other.back &&
      this.front === other.front &&
      this.overlap === other.overlap &&
      this.randomOnSelect === other.randomOnSelect
    );
  }

  hashCode(): number {
    return stableLayerSeed(`${this.back}|${this.front}|${this.overlap}|${this.randomOnSelect}`);
  }
}

export interface VenireNavigationLayerBuilderProps {
  readonly layers: Readonly<Record<string, VenireNavigationLayers>>;
  readonly activeId: string;
  readonly workspaceId?: string;
  readonly builder: (resolvedLayers: Record<string, VenireNavigationLayers>) => JSX.Element;
}

/** One random draw per actual destination change; keeps last draw for inactive items. */
export function VenireNavigationLayerBuilder(props: VenireNavigationLayerBuilderProps) {
  const draws = signal<Record<string, VenireNavigationLayers>>({});
  let prevWorkspace = props.workspaceId;
  let prevActiveId = "";

  effect(() => {
    const ws = props.workspaceId;
    const active = props.activeId;
    const configuredMap = props.layers;
    const nextDraws: Record<string, VenireNavigationLayers> = ws !== prevWorkspace ? {} : { ...untracked(draws) };
    if (ws !== prevWorkspace) {
      prevWorkspace = ws;
      prevActiveId = "";
    }
    for (const key of Object.keys(nextDraws)) {
      if (!configuredMap[key] || !nextDraws[key]) delete nextDraws[key];
    }
    if (active !== prevActiveId) {
      prevActiveId = active;
      const cfg = configuredMap[active];
      if (cfg && cfg.randomOnSelect) {
        nextDraws[active] = (nextDraws[active] ?? cfg).shuffled(active);
      }
    }
    draws.set(nextDraws);
  });

  const merged = () => {
    const d = draws();
    if (Object.keys(d).length === 0) return { ...props.layers };
    return { ...props.layers, ...d };
  };

  return <>{props.builder(merged())}</>;
}

export interface VenireNavigationMarkProps {
  readonly layers: VenireNavigationLayers;
  readonly family: VenireEnergyAccentFamily;
  readonly selected: boolean;
  readonly iconBuilder: (size: number, color: string) => JSX.Element;
  readonly progress?: number;
  readonly reduceMotion?: boolean;
  readonly size?: number;
  readonly onPill?: boolean;
}

/** Shared layered shape mark used by dock items, sidebar rows, and the layer picker. */
export function VenireNavigationMark(props: VenireNavigationMarkProps) {
  const theme = useVenireExpressiveTheme();
  const size = props.size ?? 24;
  const t = props.progress !== undefined ? Math.max(0, Math.min(1, props.progress)) : props.selected ? 1 : 0;
  const pulse = props.reduceMotion ? 0 : Math.sin(t * Math.PI);
  const spec = VENIRE_ENERGY_FAMILIES[props.family];
  const dist = 0.135 + t * 0.018 - pulse * 0.065;
  const bleed = 6;
  const canvasDim = size + bleed * 2;
  const frontHex = () => {
    const st = theme();
    if (st.isEnergy) {
      const rest = lerpColorHex(st.colors.surfaceContainerHigh, spec.midColor, 0.36);
      const active = props.onPill ? spec.basePlane : spec.topColor;
      return lerpColorHex(rest, active, t);
    }
    const tone =
      props.family === "blue" || props.family === "cyan"
        ? st.colors.primary
        : props.family === "red" || props.family === "violet"
          ? st.colors.tertiary
          : st.colors.secondary;
    const rest = lerpColorHex(st.colors.surfaceContainerHigh, tone, 0.27);
    return lerpColorHex(rest, props.onPill ? st.colors.surface : tone, t);
  };
  const ink = () => (hexLuminance(frontHex()) > 0.24 ? "#11131A" : "#FFFFFF");

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      <Canvas
        style={{
          position: "absolute",
          left: -bleed,
          top: -bleed,
          width: canvasDim,
          height: canvasDim,
        }}
        draw={(ctx: any, sz: { width: number; height: number }) => {
          const st = theme();
          const backHex = st.isEnergy
            ? lerpColorHex(spec.basePlane, spec.midColor, props.onPill ? t * 0.45 : 0)
            : lerpColorHex(st.colors.primaryContainer, st.colors.tertiary, 0.55);
          const fHex = frontHex();
          const jointHex = st.isEnergy
            ? spec.highlightColor
            : lerpColorHex(st.colors.secondaryContainer, st.colors.primary, 0.5);
          const rearSize = 0.91 + t * 0.08 + pulse * (st.isEnergy ? 0.04 : 0.14);
          const faceSize = 1.0 + t * 0.045 + pulse * 0.055;
          const posBack = () => {
            ctx.translate(-0.2 - pulse * 0.075, -0.18 + pulse * 0.08);
            ctx.rotate(-pulse * (st.isEnergy ? 0.18 : 0.52) - (st.isEnergy ? 0 : t * 0.15));
            ctx.scale(rearSize, rearSize);
            ctx.translate(-0.5, -0.5);
          };
          const posFront = () => {
            ctx.translate(dist, dist * 0.88);
            ctx.rotate(pulse * (st.isEnergy ? 0.1 : 0.32));
            ctx.scale(faceSize, faceSize);
            ctx.translate(-0.5, -0.5);
          };
          ctx.save();
          ctx.translate(sz.width / 2, sz.height / 2);
          ctx.scale(size, size);
          ctx.save();
          posBack();
          traceMaterialShapeUnitPath(ctx, props.layers.back);
          ctx.fillStyle = hexToRgba(backHex, 0.62 + t * 0.38);
          ctx.fill();
          ctx.restore();
          ctx.save();
          posFront();
          traceMaterialShapeUnitPath(ctx, props.layers.front);
          ctx.fillStyle = fHex;
          ctx.fill();
          ctx.restore();
          ctx.save();
          posBack();
          traceMaterialShapeUnitPath(ctx, props.layers.back);
          ctx.clip();
          ctx.translate(0.5, 0.5);
          ctx.scale(1 / rearSize, 1 / rearSize);
          ctx.translate(0.2 + pulse * 0.075, 0.18 - pulse * 0.08);
          posFront();
          traceMaterialShapeUnitPath(ctx, props.layers.front);
          ctx.fillStyle = lerpColorHex(jointHex, fHex, st.isEnergy ? 0.3 : 0.42);
          ctx.fill();
          ctx.restore();
          ctx.restore();
        }}
      />
      <View style={{ marginLeft: dist * size, marginTop: dist * 0.88 * size }}>
        {props.iconBuilder(size * (0.68 + 0.035 * t), ink())}
      </View>
    </View>
  );
}

