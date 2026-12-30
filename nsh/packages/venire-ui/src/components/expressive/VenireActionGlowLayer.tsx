/**
 * Venire Reactive Action Glow & Hex-Lattice Tap Dots Layer.
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_action_glow_models.dart`
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_action_glow_painter.dart`
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_action_glow_layer.dart`
 *
 * Reuses `expressive_motion` (`useVenireMotion` 4-tier gating), `expressive_theme`
 * (`useVenireExpressiveTheme`), and NSH `<Canvas>` 2D API.
 * - `tier === "off" | "reduced"`: mounts ZERO `<Canvas>` and zero animation timers (static degradation).
 * - `tier === "standard"`: radial blooms / bursts / swells (no particles or ambient sweeps).
 * - `tier === "rich"`: full system with stadium-SDF hex-lattice tap dots, halftone rows,
 *   play gather, hold glow, wait sweep, and directional side/flow sweeps.
 */

import {
  Canvas,
  View,
  cleanup,
  computed,
  context,
  signal,
  type Accessor,
  type CanvasRenderingContext2D,
  type CanvasSize,
  type JSX,
  type PressEvent,
} from "nsh";
import { useVenireMotion } from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";

export * from "./VenireActionGlowPalette";
export * from "./VenireActionGlowPainter";
import {
  NOT_RETIRED,
  VENIRE_ACTION_GLOW_METRICS,
  clamp,
  createVenireGlowPalette,
  getVenireActionGlowDurationMs,
  isAnchorlessKind,
  isPlayModeKind,
  type BurstState,
  type FlowLightState,
  type LineBandState,
  type SideFlowState,
  type VenireActionGlow,
  type VenireActionGlowKind,
  type VenireGlowHoldState,
  type VenireGlowPalette,
  type VenireGlowPoint,
  type VenireGlowRect,
  type VenireTapDotsEvent,
} from "./VenireActionGlowPalette";
import {
  drawBloom,
  paintFlowLight,
  paintGlowWait,
  paintLineBand,
  paintSideFlow,
  paintVenireActionGlow,
  paintVenireTapDots,
  paintVenireTransportBurst,
} from "./VenireActionGlowPainter";

/**
 * Imperative zero-rebuild controller shared across `VenireActionGlowLayer` and descendant triggers.
 */
export class VenireActionGlowController {
  private glows: VenireActionGlow[] = [];
  private tapDots: VenireTapDotsEvent | null = null;
  private burst: BurstState | null = null;
  private sideFlow: SideFlowState | null = null;
  private flowLight: FlowLightState | null = null;
  private lineBand: LineBandState | null = null;
  private hold: VenireGlowHoldState | null = null;
  private playHeld = false;
  private waiting = false;
  private waitArea?: VenireGlowRect;
  private listener: (() => void) | null = null;

  public nowMs(): number {
    return Date.now();
  }

  public setListener(fn: (() => void) | null): void {
    this.listener = fn;
  }

  private notify(): void {
    this.listener?.();
  }

  public fireGlow(
    kind: VenireActionGlowKind,
    anchor?: VenireGlowRect | null,
    options?: { readonly value?: number; readonly targetY?: number; readonly area?: VenireGlowRect },
  ): void {
    const safeAnchor: VenireGlowRect =
      anchor && anchor.width > 0 && anchor.height > 0
        ? anchor
        : isAnchorlessKind(kind)
          ? { left: 0, top: 0, width: 0, height: 0 }
          : { left: 0, top: 0, width: 0, height: 0 };
    if (!anchor && !isAnchorlessKind(kind)) return;

    const now = this.nowMs();
    if (isPlayModeKind(kind) || kind === "translationWave") {
      this.glows = this.glows.map((g) => {
        const sameFamily = isPlayModeKind(kind) ? isPlayModeKind(g.kind) : g.kind === kind;
        return sameFamily && g.retiredMs === NOT_RETIRED ? { ...g, retiredMs: now } : g;
      });
    }
    this.glows.push({
      kind,
      anchor: safeAnchor,
      bornMs: now,
      value: options?.value ?? 0,
      targetY: options?.targetY ?? Number.NaN,
      area: options?.area,
      retiredMs: NOT_RETIRED,
    });
    if (this.glows.length > VENIRE_ACTION_GLOW_METRICS.maxRunningGlows) {
      this.glows.splice(0, this.glows.length - VENIRE_ACTION_GLOW_METRICS.maxRunningGlows);
    }
    this.notify();
  }

  public recordTapDots(bounds: VenireGlowRect, lean = 0): void {
    if (bounds.width <= 0 || bounds.height <= 0) return;
    this.tapDots = { bounds, lean, atMs: this.nowMs() };
    this.notify();
  }

  public firePlayPauseBurst(isPlay: boolean, focal?: VenireGlowPoint): void {
    this.burst = {
      isPlay,
      focal,
      startMs: this.nowMs(),
      durationMs: isPlay ? VENIRE_ACTION_GLOW_METRICS.playBurstMs : VENIRE_ACTION_GLOW_METRICS.pauseBurstMs,
    };
    this.notify();
  }

  public fireSideFlow(fromEnd: boolean): void {
    this.sideFlow = { fromEnd, startMs: this.nowMs() };
    this.notify();
  }

  public fireFlowLight(forward: boolean, area?: VenireGlowRect): void {
    this.flowLight = { forward, area, startMs: this.nowMs() };
    this.notify();
  }

  public recordLineTap(y: number): void {
    this.lineBand = { y, startMs: this.nowMs() };
    this.notify();
  }

  public setPlayHeld(held: boolean): void {
    if (this.playHeld === held) return;
    this.playHeld = held;
    this.notify();
  }

  public setHold(next: VenireGlowHoldState | null): void {
    this.hold = next;
    this.notify();
  }

  public setWaiting(waiting: boolean, area?: VenireGlowRect): void {
    this.waiting = waiting;
    this.waitArea = area;
    this.notify();
  }

  public clear(): void {
    this.glows = [];
    this.tapDots = null;
    this.burst = null;
    this.sideFlow = null;
    this.flowLight = null;
    this.lineBand = null;
    this.hold = null;
    this.playHeld = false;
    this.waiting = false;
    this.notify();
  }

  public hasActive(now: number, enableParticles: boolean, enableAmbient: boolean): boolean {
    if (this.burst && now - this.burst.startMs < this.burst.durationMs) return true;
    if (this.lineBand && now - this.lineBand.startMs < VENIRE_ACTION_GLOW_METRICS.lineBandMs) return true;
    if (enableParticles && this.tapDots && now - this.tapDots.atMs < VENIRE_ACTION_GLOW_METRICS.tapDotsMs) {
      return true;
    }
    if (enableAmbient) {
      if (this.sideFlow && now - this.sideFlow.startMs < VENIRE_ACTION_GLOW_METRICS.sideFlowMs) return true;
      if (this.flowLight && now - this.flowLight.startMs < VENIRE_ACTION_GLOW_METRICS.flowLightMs) return true;
      if (this.playHeld || this.waiting || this.hold) return true;
    }
    return this.glows.some((g) => {
      const dur = getVenireActionGlowDurationMs(g.kind, g.value);
      return (
        now - g.bornMs <= dur &&
        now - g.retiredMs <= VENIRE_ACTION_GLOW_METRICS.handOverMs
      );
    });
  }

  public paint(
    ctx: CanvasRenderingContext2D,
    size: CanvasSize,
    now: number,
    pal: VenireGlowPalette,
    focalFallback: VenireGlowPoint,
    isPlaying: boolean,
    enableParticles: boolean,
    enableAmbient: boolean,
  ): void {
    if (size.width <= 0 || size.height <= 0) return;

    this.glows = this.glows.filter((g) => {
      const dur = getVenireActionGlowDurationMs(g.kind, g.value);
      return now - g.bornMs <= dur && now - g.retiredMs <= VENIRE_ACTION_GLOW_METRICS.handOverMs;
    });

    if (enableAmbient && this.sideFlow) {
      const u = (now - this.sideFlow.startMs) / VENIRE_ACTION_GLOW_METRICS.sideFlowMs;
      if (u >= 0 && u < 1) paintSideFlow(ctx, size, u, this.sideFlow.fromEnd, pal, enableParticles);
      else if (u >= 1) this.sideFlow = null;
    }

    if (enableAmbient && this.flowLight) {
      const u = (now - this.flowLight.startMs) / VENIRE_ACTION_GLOW_METRICS.flowLightMs;
      if (u >= 0 && u < 1) paintFlowLight(ctx, size, this.flowLight.area, u, this.flowLight.forward, pal);
      else if (u >= 1) this.flowLight = null;
    }

    if (this.lineBand) {
      const b = (now - this.lineBand.startMs) / VENIRE_ACTION_GLOW_METRICS.lineBandMs;
      if (b >= 0 && b < 1) paintLineBand(ctx, size, this.lineBand.y, b, pal);
      else if (b >= 1) this.lineBand = null;
    }

    if (enableAmbient && this.playHeld) {
      drawBloom(
        ctx,
        focalFallback.x,
        focalFallback.y,
        size.width * 0.36,
        isPlaying ? pal.pauseTint : pal.playTint,
        pal.pulseCap * 0.85,
      );
    }

    if (this.burst) {
      const u = (now - this.burst.startMs) / this.burst.durationMs;
      if (u >= 0 && u < 1) {
        paintVenireTransportBurst(ctx, size, this.burst.focal ?? focalFallback, u, this.burst.isPlay, pal);
      } else if (u >= 1) {
        this.burst = null;
      }
    }

    if (enableParticles && this.tapDots) {
      const t = (now - this.tapDots.atMs) / VENIRE_ACTION_GLOW_METRICS.tapDotsMs;
      if (t >= 0 && t < 1) {
        paintVenireTapDots(ctx, this.tapDots.bounds, this.tapDots.lean, t, pal.tapDotColor);
      } else if (t >= 1) {
        this.tapDots = null;
      }
    }

    if (enableAmbient && this.hold) {
      const k = pal.cap;
      if (this.hold.kind === "rating") {
        const str = 0.3 + 0.7 * clamp(this.hold.value / VENIRE_ACTION_GLOW_METRICS.fullRatingScale, 0, 1);
        drawBloom(ctx, this.hold.point.x, this.hold.point.y, 70, pal.p, k * 1.3 * str);
      } else {
        drawBloom(ctx, this.hold.point.x, this.hold.point.y, 46, pal.p, k * 1.1);
      }
    }

    if (enableAmbient && this.waiting) {
      paintGlowWait(ctx, size, this.waitArea, now, pal, enableParticles);
    }

    for (const g of this.glows) {
      paintVenireActionGlow(ctx, size, g, now - g.bornMs, pal, enableParticles);
    }
  }
}

export const VenireActionGlowContext = context<Accessor<VenireActionGlowController | null>>(
  () => null,
);

/** Reads the enclosing `VenireActionGlowController` accessor (or `null` when degraded/off). */
export function useVenireActionGlow(): Accessor<VenireActionGlowController | null> {
  return VenireActionGlowContext();
}

export type VenireActionGlowPlacement = "background" | "foreground";

export interface VenireActionGlowLayerProps {
  readonly controller?: VenireActionGlowController;
  readonly isPlaying?: boolean;
  readonly placement?: VenireActionGlowPlacement;
  readonly enabled?: boolean;
  readonly paletteOverride?: VenireGlowPalette;
  readonly neutralFocalFraction?: VenireGlowPoint;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

/**
 * Motion-tier-gated reactive action-glow surface.
 * Respects `useVenireMotion()`: on `off` or `reduced` tier, mounts ZERO `<Canvas>` and zero timers.
 */
export function VenireActionGlowLayer(props: VenireActionGlowLayerProps) {
  const motion = useVenireMotion();
  const theme = useVenireExpressiveTheme();
  const owned = props.controller ?? new VenireActionGlowController();
  const tick = signal(0);
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const active = computed(() => props.enabled !== false && motion().capabilities.enableActionGlow);
  const scopeValue = computed<VenireActionGlowController | null>(() => (active() ? owned : null));

  const palette = computed<VenireGlowPalette>(() => {
    if (props.paletteOverride) return props.paletteOverride;
    const c = theme().colors;
    return createVenireGlowPalette(c.primary, c.secondary, c.tertiary, theme().isDark);
  });

  const stopTimer = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const scheduleNext = () => {
    if (timerId !== null) return;
    if (!active()) return;
    const caps = motion().capabilities;
    if (!owned.hasActive(owned.nowMs(), caps.enableActionGlowParticles, caps.enableActionGlowAmbient)) {
      return;
    }
    timerId = setTimeout(() => {
      timerId = null;
      tick.update((n) => n + 1);
      scheduleNext();
    }, 16);
  };

  owned.setListener(() => {
    if (!active()) return;
    tick.update((n) => n + 1);
    scheduleNext();
  });

  cleanup(() => {
    stopTimer();
    owned.setListener(null);
  });

  const draw = (ctx: CanvasRenderingContext2D, size: CanvasSize) => {
    // Depend on tick so the canvas redraws on every animation frame.
    void tick();
    if (!active()) return;
    const caps = motion().capabilities;
    const frac = props.neutralFocalFraction ?? { x: 0.5, y: 0.62 };
    const focal = { x: size.width * frac.x, y: size.height * frac.y };
    owned.paint(
      ctx,
      size,
      owned.nowMs(),
      palette(),
      focal,
      props.isPlaying === true,
      caps.enableActionGlowParticles,
      caps.enableActionGlowAmbient,
    );
  };

  const placement = props.placement ?? "background";

  return (
    <VenireActionGlowContext.Provider value={scopeValue}>
      <View
        testID={props.testID}
        style={{ position: "relative", flex: 1, minWidth: 0 }}
      >
        {active() && placement === "background" ? (
          <View
            accessibilityElementsHidden
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, pointerEvents: "none" }}
          >
            <Canvas class="w-full h-full" draw={draw} />
          </View>
        ) : null}

        {props.children}

        {active() && placement === "foreground" ? (
          <View
            accessibilityElementsHidden
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, pointerEvents: "none" }}
          >
            <Canvas class="w-full h-full" draw={draw} />
          </View>
        ) : null}
      </View>
    </VenireActionGlowContext.Provider>
  );
}

export interface VenireActionGlowTriggerProps {
  readonly enabled?: boolean;
  readonly glowKind?: VenireActionGlowKind;
  readonly glowValue?: number;
  readonly tapDotsLean?: number;
  readonly isPlayHoldKey?: boolean;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

/**
 * Transparent trigger wrapper that fires reactive action glows and tap dots on press.
 */
export function VenireActionGlowTrigger(props: VenireActionGlowTriggerProps) {
  const controller = useVenireActionGlow();

  const handlePressDown = () => {
    if (props.enabled === false) return;
    if (props.isPlayHoldKey) controller()?.setPlayHeld(true);
  };

  const handlePressUp = () => {
    if (props.isPlayHoldKey) controller()?.setPlayHeld(false);
  };

  const handlePress = (e: PressEvent) => {
    if (props.enabled === false) return;
    const ctrl = controller();
    if (!ctrl) return;
    const px = e.pagePosition?.x ?? e.position?.x ?? 0;
    const py = e.pagePosition?.y ?? e.position?.y ?? 0;
    const anchor: VenireGlowRect = { left: px - 24, top: py - 24, width: 48, height: 48 };
    if (props.tapDotsLean !== undefined) {
      ctrl.recordTapDots(anchor, props.tapDotsLean);
    }
    if (props.glowKind) {
      ctrl.fireGlow(props.glowKind, anchor, { value: props.glowValue ?? 0 });
    }
  };

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? (props.isPlayHoldKey ? "播放控制光效触发区" : props.glowKind ? "操作光效触发区" : undefined)}
      accessibilityState={{ disabled: props.enabled === false }}
      style={{ minWidth: 0 }}
      onPressDown={handlePressDown}
      onPressUp={handlePressUp}
      onPress={handlePress}
    >
      {props.children}
    </View>
  );
}
