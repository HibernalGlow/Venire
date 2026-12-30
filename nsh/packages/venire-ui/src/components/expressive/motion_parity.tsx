/**
 * 1:1 Flutter→NSH parity exports for `flutter/packages/venire_design_system/lib/src/motion/`.
 * Reuses existing `expressive_motion`, `VenireAutoMotion`, `VenireActionGlowLayer`,
 * `VenireActionGlowPalette`, and `VenireActionGlowPainter` implementations.
 */
import { View, computed, context, signal, type Accessor, type CanvasRenderingContext2D, type JSX } from "nsh";
import {
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_CURVES,
  VENIRE_MOTION_DURATIONS,
  buildVenireTransitionStyle,
  resolveVenireMotionDuration,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionRole as ExpressiveMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireSpringSpec,
} from "./expressive_motion";
import {
  VenireAutoLayout,
  VenireAutoSize,
  VenireSharedFlightOverlay,
  VenireSharedOriginAnchor,
  VenireSharedOriginRegistry,
  VenireSharedOriginScope,
  type VenireRect,
  type VenireSharedOriginSnapshot,
} from "./VenireAutoMotion";
import {
  VenireActionGlowController,
  VenireActionGlowLayer,
  VenireActionGlowTrigger,
  type VenireActionGlowPlacement as GlowPlacementType,
} from "./VenireActionGlowLayer";
import {
  NOT_RETIRED,
  VENIRE_ACTION_GLOW_METRICS,
  clamp,
  type VenireActionGlow,
  type VenireActionGlowKind as GlowKindType,
  type VenireGlowPalette,
  type VenireGlowPoint,
  type VenireGlowRect,
} from "./VenireActionGlowPalette";
import {
  drawBloom,
  paintFlowLight as paintVenireFlowLight,
  paintGlowWait as paintVenireGlowWait,
  paintLineBand as paintVenireLineBand,
  paintSideFlow as paintVenireSideFlow,
  paintVenireActionGlow,
  paintVenireTapDots,
  paintVenireTransportBurst,
} from "./VenireActionGlowPainter";

export {
  VenireActionGlowLayer, VenireActionGlowTrigger, VenireAutoLayout, VenireAutoSize,
  VenireSharedFlightOverlay, VenireSharedOriginAnchor, VenireSharedOriginRegistry, VenireSharedOriginScope,
  paintVenireActionGlow, paintVenireFlowLight, paintVenireGlowWait, paintVenireLineBand,
  paintVenireSideFlow, paintVenireTapDots, paintVenireTransportBurst,
  type VenireActionGlow, type VenireGlowPalette, type VenireMotionSpec, type VenireSharedOriginSnapshot,
};

// ── 1. venire_motion_theme.dart ──

export interface VenireMotionThemeInit {
  readonly tier: VenireMotionTier;
  readonly spatialDurationMs?: number;
  readonly effectsDurationMs?: number;
  readonly spatialCurve?: string;
  readonly effectsCurve?: string;
  readonly pressScale?: number;
}

export class VenireMotionTheme {
  readonly tier: VenireMotionTier;
  readonly spatialDurationMs: number;
  readonly effectsDurationMs: number;
  readonly spatialCurve?: string;
  readonly effectsCurve: string;
  readonly pressScale: number;

  constructor(init: VenireMotionThemeInit) {
    this.tier = init.tier;
    this.spatialDurationMs = init.spatialDurationMs ?? VENIRE_MOTION_DURATIONS.themeSpatial;
    this.effectsDurationMs = init.effectsDurationMs ?? VENIRE_MOTION_DURATIONS.themeEffects;
    this.spatialCurve = init.spatialCurve;
    this.effectsCurve = init.effectsCurve ?? VENIRE_MOTION_CURVES.effectsEaseOut;
    this.pressScale = init.pressScale ?? 0.96;
  }
  get resolvedSpatialCurve(): string { return this.spatialCurve ?? VENIRE_MOTION_CURVES.standardDecelerate; }
  get enableSpatial(): boolean { return this.tier === "standard" || this.tier === "rich"; }
  get enableElasticPress(): boolean { return this.tier === "rich"; }
  effectiveSpatial(disableAnimations = false): number {
    if (this.tier === "off" || disableAnimations) return 0;
    return this.tier === "reduced" ? this.effectsDurationMs : this.spatialDurationMs;
  }
  effectiveEffects(disableAnimations = false): number {
    if (this.tier === "off" || disableAnimations) return 0;
    return resolveVenireMotionDuration(this.tier, this.effectsDurationMs);
  }
  effectiveSpatialCurve(): string { return this.enableSpatial ? this.resolvedSpatialCurve : this.effectsCurve; }
  copyWith(patch: Partial<VenireMotionThemeInit>): VenireMotionTheme {
    return new VenireMotionTheme({
      tier: patch.tier ?? this.tier,
      spatialDurationMs: patch.spatialDurationMs ?? this.spatialDurationMs,
      effectsDurationMs: patch.effectsDurationMs ?? this.effectsDurationMs,
      spatialCurve: patch.spatialCurve ?? this.spatialCurve,
      effectsCurve: patch.effectsCurve ?? this.effectsCurve,
      pressScale: patch.pressScale ?? this.pressScale,
    });
  }
  lerp(other: VenireMotionTheme | null | undefined, t: number): VenireMotionTheme {
    if (!other) return this;
    return t >= 0.5 ? other : this;
  }
  static of(tier: VenireMotionTier = "rich", disableAnimations = false): VenireMotionTheme {
    const base = new VenireMotionTheme({ tier });
    return disableAnimations && tier !== "off" ? base.copyWith({ tier: "off" }) : base;
  }
}

// ── 2. venire_motion_role.dart ──

export const VenireMotionRole = {
  surfaceBento: "surfaceBento", surfaceCard: "surfaceCard", navTab: "navTab",
  navWorkspace: "navWorkspace", overlaySheet: "overlaySheet", overlayDialog: "overlayDialog",
  overlayPopover: "overlayPopover", contentState: "contentState", listItem: "listItem",
  mediaStage: "mediaStage", mediaChrome: "mediaChrome", microEffect: "microEffect",
} as const;
export type VenireMotionRole = ExpressiveMotionRole;

export const VenireMotionRegistry = {
  mediaStageSpring: VENIRE_CRITICAL_SPRINGS.mediaStage as VenireSpringSpec,
  autoLayoutSpring: VENIRE_CRITICAL_SPRINGS.autoLayout as VenireSpringSpec,
  sharedFlightSpring: VENIRE_CRITICAL_SPRINGS.sharedFlight as VenireSpringSpec,
  resolve(role: VenireMotionRole, tier: VenireMotionTier, systemDisableAnimations = false): VenireMotionSpec {
    return resolveVenireMotionSpec(role, tier, systemDisableAnimations);
  },
} as const;

export function venireMotionRole(
  role: VenireMotionRole,
  tier: VenireMotionTier,
  systemDisableAnimations = false,
): VenireMotionSpec {
  return VenireMotionRegistry.resolve(role, tier, systemDisableAnimations);
}

export interface VenireAutoMotionProps {
  readonly role: VenireMotionRole;
  readonly motionKey?: string | number;
  readonly direction?: -1 | 0 | 1;
  readonly axis?: "horizontal" | "vertical";
  readonly staggerIndex?: number;
  readonly clip?: boolean;
  readonly children?: JSX.Element;
}

export function VenireAutoMotion(props: VenireAutoMotionProps) {
  const motion = useVenireMotion();
  const phase = signal<"enter" | "settled">("settled");
  let lastKey: string | number | undefined = props.motionKey;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const spec = computed(() => {
    const m = motion();
    return VenireMotionRegistry.resolve(props.role, m.tier, m.systemReducedMotion);
  });
  if (props.motionKey !== lastKey) {
    lastKey = props.motionKey;
    const s = spec();
    if (!s.isInstant) {
      const delayMs = clamp((props.staggerIndex ?? 0) * s.staggerStepMs, 0, 120);
      phase.set("enter");
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => { phase.set("settled"); timer = null; }, delayMs);
    }
  }
  const s = spec();
  const isEnter = phase() === "enter" && !s.isInstant;
  const dist = s.enableSpatialTransform && isEnter ? clamp(props.direction ?? 1, -1, 1) * s.slideDistance : 0;
  const scale = s.enableSpatialTransform && isEnter ? s.enterScale : 1;
  const transform = props.axis === "vertical" ? `translateY(${dist}px) scale(${scale})` : `translateX(${dist}px) scale(${scale})`;
  const transition = buildVenireTransitionStyle(s, "opacity, transform");
  return (
    <View style={{ overflow: props.clip ? "hidden" : "visible", opacity: isEnter ? 0.06 : 1, transform, ...transition }}>
      {props.children}
    </View>
  );
}

// ── 3. venire_shared_origin.dart ──

export class VenireSharedFlightHandle {
  private disposed = false;
  constructor(private readonly onCancel: () => void) {}
  cancel(): void { if (!this.disposed) { this.disposed = true; this.onCancel(); } }
}

// ── 4. venire_action_glow_models.dart ──

export const VenireActionGlowMetrics = {
  ...VENIRE_ACTION_GLOW_METRICS,
  transportTapValidityMs: 3000,
  playSettleDipWindowMs: 600,
  previousRestartJumpMs: 1000,
  lineTapFingerValidityMs: 1500,
  unknownTapPositionMs: -1,
} as const;

export const VenireActionGlowKind = {
  favoriteOn: "favoriteOn", favoriteOff: "favoriteOff", gatherInto: "gatherInto",
  ratingCommit: "ratingCommit", ratingClear: "ratingClear", shuffleOn: "shuffleOn",
  shuffleOff: "shuffleOff", repeatAll: "repeatAll", repeatOne: "repeatOne",
  repeatOff: "repeatOff", seekRelease: "seekRelease", noteSave: "noteSave",
  noteDelete: "noteDelete", lyricsReveal: "lyricsReveal", translationWave: "translationWave",
  deviceHandoff: "deviceHandoff", roomLift: "roomLift", coverHold: "coverHold", lineGlow: "lineGlow",
} as const;
export type VenireActionGlowKind = GlowKindType;

export const VenireGlowHoldKind = { rating: "rating", scrub: "scrub" } as const;
export type VenireGlowHoldKind = (typeof VenireGlowHoldKind)[keyof typeof VenireGlowHoldKind];

export interface VenireGlowHold {
  readonly kind: VenireGlowHoldKind;
  readonly pointRoot: VenireGlowPoint;
  readonly barRoot: VenireGlowRect;
  readonly value: number;
}

export function addVenireActionGlowHandingOver(glows: VenireActionGlow[], incoming: VenireActionGlow): void {
  const isPlayMode = (k: GlowKindType) =>
    k === "shuffleOn" || k === "shuffleOff" || k === "repeatAll" || k === "repeatOne" || k === "repeatOff";
  if (isPlayMode(incoming.kind) || incoming.kind === "translationWave") {
    for (let i = 0; i < glows.length; i += 1) {
      const g = glows[i];
      const same = isPlayMode(incoming.kind) ? isPlayMode(g.kind) : g.kind === incoming.kind;
      if (same && g.retiredMs === NOT_RETIRED) glows[i] = { ...g, retiredMs: incoming.bornMs };
    }
  }
  glows.push(incoming);
}

export function venireRatingGlowPoint(bar: VenireGlowRect, value: number, vertical: boolean, rtl: boolean): VenireGlowPoint {
  const f = clamp(value / VenireActionGlowMetrics.fullRatingScale, 0, 1);
  if (vertical) return { x: bar.left + bar.width * 0.5, y: bar.top + bar.height - bar.height * f };
  return { x: rtl ? bar.left + bar.width - bar.width * f : bar.left + bar.width * f, y: bar.top + bar.height * 0.5 };
}

export function venireRatingGlowKind(value: number | null | undefined): VenireActionGlowKind {
  return value == null || value <= 0 ? VenireActionGlowKind.ratingClear : VenireActionGlowKind.ratingCommit;
}

export interface VenireTapDots { readonly boundsRoot: VenireGlowRect; readonly lean: number; readonly atUptimeMs: number; }
export interface VenireDirectBurst { readonly isPlay: boolean; readonly atUptimeMs: number; readonly focalRoot?: VenireGlowPoint; }
export interface VenireDirectSideFlow { readonly fromEnd: boolean; readonly atUptimeMs: number; }
export interface VenireDirectFlowLight { readonly forward: boolean; readonly atUptimeMs: number; readonly areaRoot?: VenireGlowRect; }

export function venireArgbToHsl(color: number): [number, number, number] {
  const r = ((color >>> 16) & 0xff) / 255;
  const g = ((color >>> 8) & 0xff) / 255;
  const b = (color & 0xff) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  let h = 0;
  let s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

export class VenirePulseNone { readonly tag = "none" as const; }
export class VenirePulseBurst {
  readonly tag = "burst" as const;
  constructor(readonly isPlay: boolean, readonly focalRoot?: VenireGlowPoint) {}
}
export class VenirePulseFlowLight {
  readonly tag = "flowLight" as const;
  constructor(readonly forward: boolean) {}
}
export class VenirePulseSideFlow {
  readonly tag = "sideFlow" as const;
  constructor(readonly fromEnd: boolean) {}
}
export type VenireTransportPulse = VenirePulseNone | VenirePulseBurst | VenirePulseFlowLight | VenirePulseSideFlow;

export interface VenireTransportPulseKey { readonly songId: unknown; readonly isPlaying: boolean; readonly queueIndex: number; }

export const VenireTransportTapKind = { playPause: "playPause", skipNext: "skipNext", skipPrevious: "skipPrevious" } as const;
export type VenireTransportTapKind = (typeof VenireTransportTapKind)[keyof typeof VenireTransportTapKind];

export class VenireTransportTap {
  readonly centerRoot: VenireGlowPoint;
  readonly uptimeMs: number;
  readonly kind: VenireTransportTapKind;
  readonly songId?: unknown;
  readonly positionMs: number;
  constructor(init: { centerRoot: VenireGlowPoint; uptimeMs: number; kind: VenireTransportTapKind; songId?: unknown; positionMs?: number }) {
    this.centerRoot = init.centerRoot;
    this.uptimeMs = init.uptimeMs;
    this.kind = init.kind;
    this.songId = init.songId;
    this.positionMs = init.positionMs ?? VenireActionGlowMetrics.unknownTapPositionMs;
  }
  restartedInPlace(songId: unknown, positionMs: number): boolean {
    return this.kind === VenireTransportTapKind.skipPrevious && this.songId != null && this.songId === songId &&
      this.positionMs !== VenireActionGlowMetrics.unknownTapPositionMs &&
      positionMs <= this.positionMs - VenireActionGlowMetrics.previousRestartJumpMs;
  }
}

export interface VenireLyricsHandover { readonly fromSongId: unknown; readonly toSongId: unknown; }

export class VenirePlaySettle {
  constructor(readonly songId: unknown, readonly resumeUntilUptimeMs: number, readonly dipUntilUptimeMs: number) {}
  static after(songId: unknown, nowUptimeMs: number, resumeUntilUptimeMs?: number): VenirePlaySettle {
    return new VenirePlaySettle(
      songId,
      resumeUntilUptimeMs ?? nowUptimeMs + VenireActionGlowMetrics.transportTapValidityMs,
      nowUptimeMs + VenireActionGlowMetrics.playSettleDipWindowMs,
    );
  }
  absorbs(songId: unknown, isPlaying: boolean, nowUptimeMs: number): boolean {
    return this.songId === songId && nowUptimeMs <= (isPlaying ? this.resumeUntilUptimeMs : this.dipUntilUptimeMs);
  }
}

export function venireSeekPlaySettle(songId: unknown, playing: boolean, nowUptimeMs: number): VenirePlaySettle | null {
  return songId != null && playing ? VenirePlaySettle.after(songId, nowUptimeMs) : null;
}

export interface VenireTransportPulseDecision {
  readonly pulse: VenireTransportPulse;
  readonly tapUsed: boolean;
  readonly settle: VenirePlaySettle | null;
}

export function resolveVenireTransportPulse(params: {
  previous: VenireTransportPulseKey | null;
  current: VenireTransportPulseKey | null;
  tap: VenireTransportTap | null;
  nowUptimeMs: number;
  lyricsPrimary: boolean;
  handover: VenireLyricsHandover | null;
  settle?: VenirePlaySettle | null;
}): VenireTransportPulseDecision {
  const { previous, current, tap, nowUptimeMs, lyricsPrimary, handover } = params;
  const settle = params.settle ?? null;
  if (!previous || !current || (previous.songId === current.songId && previous.isPlaying === current.isPlaying && previous.queueIndex === current.queueIndex)) {
    return { pulse: new VenirePulseNone(), tapUsed: false, settle };
  }
  const age = tap ? nowUptimeMs - tap.uptimeMs : -1;
  const freshTap = tap && age >= 0 && age <= VenireActionGlowMetrics.transportTapValidityMs ? tap : null;
  const skipTap = freshTap && freshTap.kind !== VenireTransportTapKind.playPause ? freshTap : null;
  if (previous.songId !== current.songId) {
    let pulse: VenireTransportPulse = new VenirePulseNone();
    if (!(lyricsPrimary && handover?.fromSongId === previous.songId && handover?.toSongId === current.songId)) {
      if (lyricsPrimary) pulse = new VenirePulseFlowLight(current.queueIndex >= previous.queueIndex);
      else if (skipTap) pulse = new VenirePulseSideFlow(skipTap.kind === VenireTransportTapKind.skipNext);
    }
    return { pulse, tapUsed: skipTap != null, settle: previous.isPlaying ? VenirePlaySettle.after(current.songId, nowUptimeMs) : null };
  }
  if (previous.isPlaying === current.isPlaying || skipTap != null) return { pulse: new VenirePulseNone(), tapUsed: false, settle };
  const playTap = freshTap && freshTap.kind === VenireTransportTapKind.playPause ? freshTap : null;
  if (!playTap && settle && settle.absorbs(current.songId, current.isPlaying, nowUptimeMs)) {
    return { pulse: new VenirePulseNone(), tapUsed: false, settle: current.isPlaying ? null : settle };
  }
  return { pulse: new VenirePulseBurst(current.isPlaying, playTap?.centerRoot), tapUsed: playTap != null, settle: null };
}

const UPTIME_ORIGIN_MS = Date.now();
export function venireGlowUptimeMs(): number { return Date.now() - UPTIME_ORIGIN_MS; }

export class VenireGlowRectProbe {
  private current: VenireGlowRect | null = null;
  get rect(): VenireGlowRect | null { return this.current && this.current.width > 0 && this.current.height > 0 ? this.current : null; }
  update(rect: VenireGlowRect | null): void { this.current = rect; }
}

export class RenderVenireGlowBounds {
  constructor(public probe: VenireGlowRectProbe) {}
  updateBounds(rect: VenireGlowRect | null): void { this.probe.update(rect); }
  detach(): void { this.probe.update(null); }
}

export class VenireActionGlowSignal {
  private readonly now: () => number;
  readonly controller: VenireActionGlowController;
  readonly playKey = new VenireGlowRectProbe();
  readonly pendingGlows: VenireActionGlow[] = [];
  committedSongId: unknown = null;
  committedPlaying = false;
  playSettle: VenirePlaySettle | null = null;
  lyricsHandover: VenireLyricsHandover | null = null;
  waitAreaRoot?: VenireGlowRect;
  lineTapY = 0;
  private pointerDown: VenireGlowPoint | null = null;
  private pointerDownMs = 0;
  private lastTapState: VenireTransportTap | null = null;
  constructor(clock?: () => number, controller?: VenireActionGlowController) {
    this.now = clock ?? venireGlowUptimeMs;
    this.controller = controller ?? new VenireActionGlowController();
  }
  get nowMs(): number { return this.now(); }
  get lastTap(): VenireTransportTap | null { return this.lastTapState; }
  recordTapDots(boundsRoot: VenireGlowRect | null, lean: number): void {
    if (boundsRoot && boundsRoot.width > 0 && boundsRoot.height > 0) this.controller.recordTapDots(boundsRoot, lean);
  }
  fireGlow(kind: VenireActionGlowKind, anchorRoot: VenireGlowRect | null, opts?: { value?: number; targetY?: number; areaRoot?: VenireGlowRect }): void {
    this.controller.fireGlow(kind, anchorRoot, { value: opts?.value, targetY: opts?.targetY, area: opts?.areaRoot });
  }
  firePlayPauseBurst(isPlay: boolean, focalRoot?: VenireGlowPoint): void { this.controller.firePlayPauseBurst(isPlay, focalRoot); }
  fireSideFlow(fromEnd: boolean): void { this.controller.fireSideFlow(fromEnd); }
  fireFlowLight(forward: boolean, areaRoot?: VenireGlowRect): void { this.controller.fireFlowLight(forward, areaRoot); }
  recordPointerDown(global: VenireGlowPoint): void { this.pointerDown = global; this.pointerDownMs = this.now(); }
  recordLineTap(fallbackY?: number): void {
    if (this.pointerDown && this.now() - this.pointerDownMs <= VenireActionGlowMetrics.lineTapFingerValidityMs) {
      this.lineTapY = this.pointerDown.y; this.controller.recordLineTap(this.lineTapY);
    } else if (fallbackY !== undefined) { this.lineTapY = fallbackY; this.controller.recordLineTap(fallbackY); }
  }
  recordSeek(): void {
    const settle = venireSeekPlaySettle(this.committedSongId, this.committedPlaying, this.now());
    if (settle) this.playSettle = settle;
  }
  recordTap(centerRoot: VenireGlowPoint, kind: VenireTransportTapKind, positionMs = VenireActionGlowMetrics.unknownTapPositionMs): void {
    this.lastTapState = new VenireTransportTap({ centerRoot, uptimeMs: this.now(), kind, songId: this.committedSongId, positionMs });
  }
  spendTap(): void { this.lastTapState = null; }
  observePlayhead(positionMs: number): void {
    const tap = this.lastTapState;
    if (!tap || !tap.restartedInPlace(this.committedSongId, positionMs)) return;
    this.lastTapState = null;
    if (tap.songId != null) this.playSettle = VenirePlaySettle.after(tap.songId, this.now(), tap.uptimeMs + VenireActionGlowMetrics.transportTapValidityMs);
  }
  dispose(): void { this.controller.clear(); this.pendingGlows.length = 0; }
}

// ── 5. venire_action_glow_painter.dart additions ──

export class VenireDotLayers {
  private static readonly BUCKETS = 8;
  private readonly xy: Float32Array[];
  private readonly counts: Int32Array;
  constructor(readonly layers: number) {
    this.xy = Array.from({ length: layers * VenireDotLayers.BUCKETS }, () => new Float32Array(256));
    this.counts = new Int32Array(layers * VenireDotLayers.BUCKETS);
  }
  reset(): void { this.counts.fill(0); }
  get count(): number { let t = 0; for (let i = 0; i < this.counts.length; i += 1) t += this.counts[i]; return t; }
  add(layer: number, x: number, y: number, r: number, rMax: number): void {
    const b = clamp(Math.floor((r / rMax) * VenireDotLayers.BUCKETS), 0, VenireDotLayers.BUCKETS - 1);
    const idx = layer * VenireDotLayers.BUCKETS + b;
    const n = this.counts[idx];
    if (n * 2 + 2 > this.xy[idx].length) {
      const grown = new Float32Array(this.xy[idx].length * 2); grown.set(this.xy[idx]); this.xy[idx] = grown;
    }
    this.xy[idx][n * 2] = x; this.xy[idx][n * 2 + 1] = y; this.counts[idx] = n + 1;
  }
  draw(ctx: CanvasRenderingContext2D, rMax: number, colorOf: (layer: number) => string): void {
    for (let layer = 0; layer < this.layers; layer += 1) {
      ctx.fillStyle = colorOf(layer);
      for (let b = 0; b < VenireDotLayers.BUCKETS; b += 1) {
        const idx = layer * VenireDotLayers.BUCKETS + b;
        const n = this.counts[idx]; if (n === 0) continue;
        const radius = rMax * ((b + 0.5) / VenireDotLayers.BUCKETS);
        const buf = this.xy[idx];
        for (let k = 0; k < n; k += 1) { ctx.beginPath(); ctx.arc(buf[k * 2], buf[k * 2 + 1], radius, 0, Math.PI * 2); ctx.fill(); }
      }
    }
  }
}

export function paintVenirePlayGather(ctx: CanvasRenderingContext2D, width: number, focal: VenireGlowPoint, gather: number, isPlaying: boolean, pal: VenireGlowPalette): void {
  if (gather <= 0.001) return;
  drawBloom(ctx, focal.x, focal.y, width * (0.55 - 0.25 * gather), isPlaying ? pal.pauseTint : pal.playTint, pal.pulseCap * 1.1 * gather);
}

export function paintVenireGlowHold(ctx: CanvasRenderingContext2D, hold: VenireGlowHold, strength: number, pal: VenireGlowPalette): void {
  if (strength <= 0.001) return;
  const k = pal.cap * strength;
  if (hold.kind === VenireGlowHoldKind.rating) {
    drawBloom(ctx, hold.pointRoot.x, hold.pointRoot.y, 70, pal.p, k * 1.3 * (0.3 + 0.7 * clamp(hold.value / VenireActionGlowMetrics.fullRatingScale, 0, 1)));
  } else { drawBloom(ctx, hold.pointRoot.x, hold.pointRoot.y, 46, pal.p, k * 1.1); }
}

// ── 6. venire_action_glow_layer.dart additions ──

export const VenireActionGlowPlacement = { background: "background", foreground: "foreground" } as const;
export type VenireActionGlowPlacement = GlowPlacementType;
export const VenireActionGlowSignalContext = context<Accessor<VenireActionGlowSignal | null>>(() => null);

export function VenireActionGlowScope(props: { signal: VenireActionGlowSignal | null; children?: JSX.Element }) {
  const acc = computed(() => props.signal);
  return <VenireActionGlowSignalContext.Provider value={acc}>{props.children}</VenireActionGlowSignalContext.Provider>;
}

export function venireActionGlow(sig: VenireActionGlowSignal | null): VenireActionGlowSignal | null { return sig; }

export function fireVenireActionGlow(
  sig: VenireActionGlowSignal | null,
  kind: VenireActionGlowKind,
  opts?: { anchorRoot?: VenireGlowRect | null; value?: number; targetY?: number; areaRoot?: VenireGlowRect },
): void {
  sig?.fireGlow(kind, opts?.anchorRoot ?? null, { value: opts?.value, targetY: opts?.targetY, areaRoot: opts?.areaRoot });
}

export function VenireReportGlowBounds(props: { probe: VenireGlowRectProbe; children?: JSX.Element }) {
  return (
    <View onLayout={(e) => {
      const r: VenireRect = { left: e.bounds.origin.x, top: e.bounds.origin.y, width: e.bounds.size.width, height: e.bounds.size.height };
      props.probe.update(r);
    }}>
      {props.children}
    </View>
  );
}
