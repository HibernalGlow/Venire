/**
 * Venire Material 3 Expressive Auto-Motion & Cross-Pane Shared Origin Flight
 * (`motion.shared_origin`, `motion.auto_layout`).
 *
 * Flutter sources of truth:
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_shared_origin.dart`
 * - `flutter/packages/venire_design_system/lib/src/motion/venire_auto_layout.dart`
 *
 * Reuses Batch 1 (`expressive_motion`):
 * - `useVenireMotion` / `resolveVenireMotionSpec` (4-tier gating + 12 semantic roles)
 * - `buildVenireLayoutSpring` (critically-damped zero-overshoot `LayoutAnimationConfig`)
 * - `VENIRE_CRITICAL_SPRINGS` / `evaluateVenireSpringCurve`
 */

import {
  cleanup,
  computed,
  context,
  effect,
  LayoutAnimation,
  Overlay,
  signal,
  View,
  type Accessor,
  type JSX,
  type LayoutAnimationAnimation,
  type ViewRef,
} from "nsh";
import {
  buildVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveVenireMotionSpec,
  useVenireMotion,
  VENIRE_CRITICAL_SPRINGS,
  type VenireMotionRole,
  type VenireSpringSpec,
} from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

// ---------------------------------------------------------------------------
// Geometry & Constants
// ---------------------------------------------------------------------------

export interface VenireRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface VenireSharedOriginSnapshot {
  readonly globalRect: VenireRect;
  readonly borderRadius: number;
  readonly aspectRatio?: number;
}

export const VENIRE_AUTO_MOTION_CONSTANTS = {
  minAnchorSizeDp: 12.0,
  excludeCenterThresholdDp: 24.0,
  excludeWidthThresholdDp: 24.0,
  flightMinCenterDistanceDp: 18.0,
  flightMinWidthDiffDp: 18.0,
  flightArcLiftDp: -14.0,
  flightFadeOutStart: 0.82,
  flightDurationMs: 360,
  defaultAnchorRadiusDp: 18.0,
  shadowAlphaStart: 0.22,
  shadowAlphaEnd: 0.04,
  shadowBlurStart: 18.0,
  shadowBlurEnd: 4.0,
  shadowOffsetYStart: 8.0,
  shadowOffsetYEnd: 2.0,
} as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  if (!Number.isFinite(v)) return v > 0 ? 1 : 0;
  return Math.min(1, Math.max(0, v));
}

function rectCenter(r: VenireRect): { x: number; y: number } {
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
}

function distanceBetween(
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Pure frame interpolation matching Flutter `_VenireSharedFlightActor`.
 * Computes rect, parabolic arc lift, border radius, opacity fade-out, and shadow
 * for normalized spring progress `t` in `[0, 1]`.
 */
export interface SharedFlightFrameParams {
  readonly sourceRect: VenireRect;
  readonly targetRect: VenireRect;
  readonly sourceRadius: number;
  readonly targetRadius: number;
}

export interface SharedFlightFrame {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly borderRadius: number;
  readonly opacity: number;
  readonly shadowAlpha: number;
  readonly shadowBlur: number;
  readonly shadowOffsetY: number;
}

export function resolveSharedFlightFrame(
  params: SharedFlightFrameParams,
  rawT: number,
): SharedFlightFrame {
  const t = clamp01(rawT);
  const left = lerp(params.sourceRect.left, params.targetRect.left, t);
  const baseTop = lerp(params.sourceRect.top, params.targetRect.top, t);
  const width = Math.max(1, lerp(params.sourceRect.width, params.targetRect.width, t));
  const height = Math.max(1, lerp(params.sourceRect.height, params.targetRect.height, t));

  const arcLift = VENIRE_AUTO_MOTION_CONSTANTS.flightArcLiftDp * 4.0 * t * (1.0 - t);
  const borderRadius = Math.max(0, lerp(params.sourceRadius, params.targetRadius, t));

  const fadeStart = VENIRE_AUTO_MOTION_CONSTANTS.flightFadeOutStart;
  const opacity = t > fadeStart ? clamp01((1.0 - t) / (1.0 - fadeStart)) : 1.0;

  return {
    left,
    top: baseTop + arcLift,
    width,
    height,
    borderRadius,
    opacity,
    shadowAlpha: lerp(
      VENIRE_AUTO_MOTION_CONSTANTS.shadowAlphaStart,
      VENIRE_AUTO_MOTION_CONSTANTS.shadowAlphaEnd,
      t,
    ),
    shadowBlur: lerp(
      VENIRE_AUTO_MOTION_CONSTANTS.shadowBlurStart,
      VENIRE_AUTO_MOTION_CONSTANTS.shadowBlurEnd,
      t,
    ),
    shadowOffsetY: lerp(
      VENIRE_AUTO_MOTION_CONSTANTS.shadowOffsetYStart,
      VENIRE_AUTO_MOTION_CONSTANTS.shadowOffsetYEnd,
      t,
    ),
  };
}

export function shouldLaunchSharedFlight(
  sourceRect: VenireRect,
  targetRect: VenireRect,
): boolean {
  const cDist = distanceBetween(rectCenter(sourceRect), rectCenter(targetRect));
  const wDiff = Math.abs(sourceRect.width - targetRect.width);
  return (
    cDist >= VENIRE_AUTO_MOTION_CONSTANTS.flightMinCenterDistanceDp ||
    wDiff >= VENIRE_AUTO_MOTION_CONSTANTS.flightMinWidthDiffDp
  );
}

// ---------------------------------------------------------------------------
// Shared Origin Registry & Scope
// ---------------------------------------------------------------------------

export interface SharedOriginEntry {
  readonly measure: () => Promise<VenireSharedOriginSnapshot | null>;
  readonly getSnapshot: () => VenireSharedOriginSnapshot | null;
}

/**
 * Cross-pane / same-screen shared origin registry.
 * Mirrors Flutter `VenireSharedOriginRegistry`: zero idle controllers and zero
 * extra render layers; measures anchor bounds on demand when a flight starts.
 */
export class VenireSharedOriginRegistry {
  private readonly entries = new Map<string, SharedOriginEntry[]>();

  register(tag: string, entry: SharedOriginEntry): void {
    const list = this.entries.get(tag) ?? [];
    const idx = list.indexOf(entry);
    if (idx !== -1) list.splice(idx, 1);
    list.push(entry);
    this.entries.set(tag, list);
  }

  unregister(tag: string, entry: SharedOriginEntry): void {
    const list = this.entries.get(tag);
    if (!list) return;
    const idx = list.indexOf(entry);
    if (idx !== -1) list.splice(idx, 1);
    if (list.length === 0) {
      this.entries.delete(tag);
    }
  }

  private matchesSnapshot(
    snapshot: VenireSharedOriginSnapshot | null,
    excludeRect?: VenireRect,
  ): snapshot is VenireSharedOriginSnapshot {
    if (!snapshot) return false;
    const r = snapshot.globalRect;
    if (
      !Number.isFinite(r.left) ||
      !Number.isFinite(r.top) ||
      r.width < VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp ||
      r.height < VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp
    ) {
      return false;
    }
    if (excludeRect) {
      const cDist = distanceBetween(rectCenter(r), rectCenter(excludeRect));
      const wDiff = Math.abs(r.width - excludeRect.width);
      if (
        cDist < VENIRE_AUTO_MOTION_CONSTANTS.excludeCenterThresholdDp &&
        wDiff < VENIRE_AUTO_MOTION_CONSTANTS.excludeWidthThresholdDp
      ) {
        return false;
      }
    }
    return true;
  }

  /** Synchronous best-effort snapshot from cached layout bounds. */
  peek(tag: string, excludeRect?: VenireRect): VenireSharedOriginSnapshot | null {
    const list = this.entries.get(tag);
    if (!list || list.length === 0) return null;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const snap = list[i].getSnapshot();
      if (this.matchesSnapshot(snap, excludeRect)) {
        return snap;
      }
    }
    return null;
  }

  /** Live async measurement via NSH `ViewRef.measure()`, newest-first. */
  async measure(
    tag: string,
    excludeRect?: VenireRect,
  ): Promise<VenireSharedOriginSnapshot | null> {
    const list = this.entries.get(tag);
    if (!list || list.length === 0) return null;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const snap = await list[i].measure();
      if (this.matchesSnapshot(snap, excludeRect)) {
        return snap;
      }
    }
    return null;
  }
}

export const VenireSharedOriginContext = context<VenireSharedOriginRegistry | null>(
  null,
);

export interface VenireSharedOriginScopeProps {
  readonly registry?: VenireSharedOriginRegistry;
  readonly children?: JSX.Element;
}

/** Provides a `VenireSharedOriginRegistry` to descendant panes and cards. */
export function VenireSharedOriginScope(props: VenireSharedOriginScopeProps) {
  const owned = new VenireSharedOriginRegistry();
  const active = props.registry ?? owned;
  return (
    <VenireSharedOriginContext.Provider value={active}>
      {props.children}
    </VenireSharedOriginContext.Provider>
  );
}

/** Read the nearest `VenireSharedOriginRegistry` (or `null` if unmounted). */
export function useVenireSharedOriginRegistry(): VenireSharedOriginRegistry | null {
  return VenireSharedOriginContext();
}

// ---------------------------------------------------------------------------
// Shared Origin Anchor
// ---------------------------------------------------------------------------

export interface VenireSharedOriginAnchorProps {
  readonly tag: string;
  readonly borderRadius?: number;
  readonly aspectRatio?: number;
  /** Also bind NSH native `sharedElement` key when motion allows spatial transforms. */
  readonly enableNativeSharedElement?: boolean;
  readonly role?: VenireMotionRole;
  readonly children?: JSX.Element;
}

/**
 * Wraps any feed card or thumbnail so its screen geometry is registered with the
 * nearest `VenireSharedOriginScope` at zero idle animation cost.
 */
export function VenireSharedOriginAnchor(props: VenireSharedOriginAnchorProps) {
  const registry = useVenireSharedOriginRegistry();
  const motion = useVenireMotion();
  let viewRef: ViewRef | null = null;
  let lastSnapshot: VenireSharedOriginSnapshot | null = null;

  const entry: SharedOriginEntry = {
    getSnapshot: () => lastSnapshot,
    measure: async () => {
      if (!viewRef) return lastSnapshot;
      const measured = await viewRef.measure();
      if (!measured) return null;
      const snap: VenireSharedOriginSnapshot = {
        globalRect: {
          left: measured.pagePosition.x,
          top: measured.pagePosition.y,
          width: measured.bounds.size.width,
          height: measured.bounds.size.height,
        },
        borderRadius:
          props.borderRadius ?? VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
        aspectRatio: props.aspectRatio,
      };
      lastSnapshot = snap;
      return snap;
    },
  };

  effect(() => {
    const tag = props.tag;
    if (!registry) return;
    registry.register(tag, entry);
    cleanup(() => {
      registry.unregister(tag, entry);
    });
  });

  const sharedTransition = computed<LayoutAnimationAnimation | null>(() => {
    const current = motion();
    const cfg = buildVenireLayoutSpring(
      props.role ?? "mediaStage",
      current.tier,
      current.systemReducedMotion,
    );
    return cfg?.update ?? null;
  });

  const nativeKey = computed<string | undefined>(() => {
    if (!props.enableNativeSharedElement) return undefined;
    const current = motion();
    const spec = resolveVenireMotionSpec(
      props.role ?? "mediaStage",
      current.tier,
      current.systemReducedMotion,
    );
    return spec.enableSharedFlight && !spec.isInstant ? props.tag : undefined;
  });

  return (
    <View
      ref={(node) => {
        viewRef = node;
      }}
      sharedElement={nativeKey()}
      sharedTransition={sharedTransition()}
      onLayout={(e) => {
        if (
          e.bounds.size.width >= VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp &&
          e.bounds.size.height >= VENIRE_AUTO_MOTION_CONSTANTS.minAnchorSizeDp
        ) {
          lastSnapshot = {
            globalRect: {
              left: e.bounds.origin.x,
              top: e.bounds.origin.y,
              width: e.bounds.size.width,
              height: e.bounds.size.height,
            },
            borderRadius:
              props.borderRadius ??
              VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
            aspectRatio: props.aspectRatio,
          };
        }
      }}
    >
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Shared Flight Overlay
// ---------------------------------------------------------------------------

export interface VenireSharedFlightRequest {
  readonly sourceRect: VenireRect;
  readonly targetRect: VenireRect;
  readonly sourceRadius?: number;
  readonly targetRadius?: number;
  readonly spring?: VenireSpringSpec;
  readonly durationMs?: number;
  readonly onArrived?: () => void;
  readonly shuttle: JSX.Element;
}

export interface VenireSharedFlightOverlayProps {
  readonly flight: VenireSharedFlightRequest | null;
  readonly onCancel?: () => void;
}

/**
 * Renders an arc-lifted cross-pane shared flight shuttle inside an NSH `<Overlay>`.
 * Automatically suppressed outside the `rich` motion tier or when endpoints overlap.
 */
export function VenireSharedFlightOverlay(props: VenireSharedFlightOverlayProps) {
  const motion = useVenireMotion();
  const progress = signal(0);
  const active = signal(false);

  let timer: ReturnType<typeof setInterval> | null = null;
  const stopTimer = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  effect(() => {
    const req = props.flight;
    stopTimer();
    if (!req) {
      active.set(false);
      progress.set(0);
      return;
    }

    const current = motion();
    const spec = resolveVenireMotionSpec(
      "mediaStage",
      current.tier,
      current.systemReducedMotion,
    );
    if (
      !spec.enableSharedFlight ||
      spec.isInstant ||
      !shouldLaunchSharedFlight(req.sourceRect, req.targetRect)
    ) {
      active.set(false);
      progress.set(1);
      req.onArrived?.();
      return;
    }

    const spring = req.spring ?? VENIRE_CRITICAL_SPRINGS.sharedFlight;
    const rawDuration = req.durationMs ?? VENIRE_AUTO_MOTION_CONSTANTS.flightDurationMs;
    const durationMs = Math.max(
      1,
      Number.isFinite(rawDuration) ? rawDuration : VENIRE_AUTO_MOTION_CONSTANTS.flightDurationMs,
    );
    const startTs = Date.now();
    progress.set(0);
    active.set(true);

    timer = setInterval(() => {
      const elapsed = Date.now() - startTs;
      const linearT = clamp01(elapsed / durationMs);
      const curved = evaluateVenireSpringCurve(
        spring,
        linearT,
        durationMs / 1000,
      );
      progress.set(curved);
      if (linearT >= 1) {
        stopTimer();
        active.set(false);
        req.onArrived?.();
      }
    }, 16);

    cleanup(stopTimer);
  });

  const frame = computed<SharedFlightFrame | null>(() => {
    const req = props.flight;
    if (!req || !active()) return null;
    return resolveSharedFlightFrame(
      {
        sourceRect: req.sourceRect,
        targetRect: req.targetRect,
        sourceRadius:
          req.sourceRadius ?? VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
        targetRadius:
          req.targetRadius ?? VENIRE_AUTO_MOTION_CONSTANTS.defaultAnchorRadiusDp,
      },
      progress(),
    );
  });

  const currentFrame = () => frame();
  const currentReq = () => props.flight;

  if (!active() || !currentFrame() || !currentReq()) {
    return null;
  }

  return (
    <Overlay
      onCancel={props.onCancel}
      style={{
        pointerEvents: "none",
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      }}
    >
      <View
        style={{
          position: "absolute",
          left: currentFrame()!.left,
          top: currentFrame()!.top,
          width: currentFrame()!.width,
          height: currentFrame()!.height,
          borderRadius: currentFrame()!.borderRadius,
          opacity: currentFrame()!.opacity,
          overflow: "hidden",
          boxShadow: [
            {
              x: 0,
              y: currentFrame()!.shadowOffsetY,
              blur: currentFrame()!.shadowBlur,
              color: `rgba(0, 0, 0, ${currentFrame()!.shadowAlpha.toFixed(3)})`,
            },
          ],
        }}
      >
        {currentReq()!.shuttle}
      </View>
    </Overlay>
  );
}

// ---------------------------------------------------------------------------
// Auto Layout (FLIP Spring Container)
// ---------------------------------------------------------------------------

export type VenireAutoLayoutDirection = "vertical" | "horizontal";
export type VenireAutoLayoutCrossAxis = "stretch" | "start" | "center" | "end";

export interface VenireAutoLayoutProps {
  readonly direction?: VenireAutoLayoutDirection;
  readonly spacing?: number;
  readonly crossAxisAlignment?: VenireAutoLayoutCrossAxis;
  readonly role?: VenireMotionRole;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

function mapCrossAxis(
  align: VenireAutoLayoutCrossAxis,
): "stretch" | "flex-start" | "center" | "flex-end" {
  switch (align) {
    case "start":
      return "flex-start";
    case "center":
      return "center";
    case "end":
      return "flex-end";
    case "stretch":
    default:
      return "stretch";
  }
}

/**
 * Critically-damped FLIP auto-layout container aligned with Flutter `VenireAutoLayout`.
 *
 * Reuses `buildVenireLayoutSpring` from `expressive_motion`. When motion is `off`
 * or `reduced`, renders a plain flex `<View>` with zero layout animation overhead.
 */
export function VenireAutoLayout(props: VenireAutoLayoutProps) {
  const motion = useVenireMotion();
  let containerRef: ViewRef | null = null;
  let lastSize: { width: number; height: number } | null = null;

  const direction = () => props.direction ?? "vertical";
  const spacing = () => props.spacing ?? 0;
  const crossAlign = () => mapCrossAxis(props.crossAxisAlignment ?? "stretch");
  const role = () => props.role ?? "surfaceBento";

  const triggerSpring = () => {
    const current = motion();
    const config = buildVenireLayoutSpring(
      role(),
      current.tier,
      current.systemReducedMotion,
    );
    if (!config || !config.update) return;
    if (containerRef) {
      containerRef.animateLayout(config.update);
    } else {
      LayoutAnimation.configureNext(config);
    }
  };

  return (
    <View
      testID={props.testID}
      ref={(node) => {
        containerRef = node;
      }}
      style={{
        display: "flex",
        flexDirection: direction() === "vertical" ? "column" : "row",
        alignItems: crossAlign(),
        gap: spacing(),
      }}
      onLayout={(e) => {
        const w = e.bounds.size.width;
        const h = e.bounds.size.height;
        if (lastSize && (Math.abs(w - lastSize.width) >= 0.75 || Math.abs(h - lastSize.height) >= 0.75)) {
          triggerSpring();
        }
        lastSize = { width: w, height: h };
      }}
    >
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Auto Size (Smooth Size Morphing Container)
// ---------------------------------------------------------------------------

export interface VenireAutoSizeProps {
  readonly role?: VenireMotionRole;
  readonly clip?: boolean;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

/**
 * Semantic-role-driven size morphing container aligned with Flutter `VenireAutoSize`.
 * Zero overhead pass-through in `off` / `reduced` motion tiers.
 */
export function VenireAutoSize(props: VenireAutoSizeProps) {
  const motion = useVenireMotion();
  let ref: ViewRef | null = null;
  let lastSize: { width: number; height: number } | null = null;

  const isEnabled = (): Accessor<boolean> =>
    computed(() => {
      const current = motion();
      const spec = resolveVenireMotionSpec(
        props.role ?? "surfaceBento",
        current.tier,
        current.systemReducedMotion,
      );
      return spec.enableSpatialTransform && !spec.isInstant;
    });

  const enabled = isEnabled();

  if (!enabled()) {
    return <>{props.children}</>;
  }

  return (
    <View
      testID={props.testID}
      ref={(node) => {
        ref = node;
      }}
      style={{
        overflow: props.clip === false ? "visible" : "hidden",
      }}
      onLayout={(e) => {
        const w = e.bounds.size.width;
        const h = e.bounds.size.height;
        if (
          lastSize &&
          (Math.abs(w - lastSize.width) >= 0.75 || Math.abs(h - lastSize.height) >= 0.75)
        ) {
          const current = motion();
          const cfg = buildVenireLayoutSpring(
            props.role ?? "surfaceBento",
            current.tier,
            current.systemReducedMotion,
          );
          if (cfg?.update && ref) {
            ref.animateLayout(cfg.update);
          }
        }
        lastSize = { width: w, height: h };
      }}
    >
      {props.children}
    </View>
  );
}
